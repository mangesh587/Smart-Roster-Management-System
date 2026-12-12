
import express from "express";
import mongoose from "mongoose";
import Employee from "../models/Employee.js";
import Brand from "../models/Brand.js";
import Roster from "../models/Roster.js";
import Holiday from "../models/Holiday.js";
import { generateRoster } from "../services/rosterGenerator.js";

const router = express.Router();

const MANUAL_STATUSES = [
  "WORKING",
  "WEEKLY_OFF",
  "LEAVE",
  "COMP_OFF"
];

// ================= GET LATEST ROSTER =================

router.get("/latest", async (req, res, next) => {
  try {
    const roster = await Roster.findOne()
      .sort({ year: -1, month: -1 })
      .populate("entries.employee", "name email pod")
      .populate("manualAssignments.employee", "name email")
      .populate("manualAssignments.brand", "name");

    res.json(roster || null);
  } catch (err) {
    next(err);
  }
});

// ================= GET ROSTER BY MONTH =================

router.get("/:year/:month", async (req, res, next) => {
  try {
    const year = Number(req.params.year);
    const month = Number(req.params.month);

    if (
      !Number.isInteger(year) ||
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12
    ) {
      return res.status(400).json({
        message: "Invalid year or month."
      });
    }

    const roster = await Roster.findOne({ year, month })
      .populate("entries.employee", "name email pod")
      .populate("manualAssignments.employee", "name email")
      .populate("manualAssignments.brand", "name");

    if (!roster) {
      return res.status(404).json({
        message: "Roster not found for this month."
      });
    }

    res.json(roster);
  } catch (err) {
    next(err);
  }
});

// ================= GENERATE MONTHLY ROSTER =================

router.post("/generate", async (req, res, next) => {
  try {
    const month = Number(req.body.month);
    const year = Number(req.body.year);

    if (
      !Number.isInteger(month) ||
      month < 1 ||
      month > 12 ||
      !Number.isInteger(year)
    ) {
      return res.status(400).json({
        message: "Provide a valid month (1-12) and year."
      });
    }

    const [employees, brands, holidays, existingRoster] =
      await Promise.all([
        Employee.find({ active: true }),
        Brand.find({ active: true }),
        Holiday.find(),
        Roster.findOne({ month, year })
      ]);

    const manualAssignments =
      existingRoster?.manualAssignments || [];

    const result = generateRoster({
      employees,
      brands,
      holidays,
      manualAssignments,
      month,
      year
    });

    const roster = await Roster.findOneAndUpdate(
      { month, year },
      {
        month,
        year,
        entries: result.entries,
        conflicts: result.conflicts,
        manualAssignments,
        generatedAt: new Date()
      },
      {
        new: true,
        upsert: true,
        runValidators: true
      }
    )
      .populate("entries.employee", "name email pod")
      .populate("manualAssignments.employee", "name email")
      .populate("manualAssignments.brand", "name");

    res.json({
      message: "Roster generated and validated.",
      employeeCount: employees.length,
      brandCount: brands.length,
      ...roster.toObject()
    });
  } catch (err) {
    next(err);
  }
});

// ================= RESOLVE COVERAGE CONFLICT =================

router.post("/resolve-conflict", async (req, res, next) => {
  try {
    const {
      month,
      year,
      date,
      brandName,
      processName,
      employeeId
    } = req.body;

    const selectedMonth = Number(month);
    const selectedYear = Number(year);

    if (
      !Number.isInteger(selectedMonth) ||
      selectedMonth < 1 ||
      selectedMonth > 12 ||
      !Number.isInteger(selectedYear) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date || "") ||
      !brandName ||
      !processName ||
      !employeeId ||
      !mongoose.Types.ObjectId.isValid(employeeId)
    ) {
      return res.status(400).json({
        message: "Missing or invalid conflict resolution details."
      });
    }

    const expectedDate = new Date(`${date}T00:00:00.000Z`);

    if (
      Number.isNaN(expectedDate.getTime()) ||
      expectedDate.toISOString().slice(0, 10) !== date ||
      expectedDate.getUTCFullYear() !== selectedYear ||
      expectedDate.getUTCMonth() + 1 !== selectedMonth
    ) {
      return res.status(400).json({
        message: "The selected date does not match the roster month."
      });
    }

    const roster = await Roster.findOne({
      month: selectedMonth,
      year: selectedYear
    });

    if (!roster) {
      return res.status(404).json({
        message: "Generate the roster first."
      });
    }

    roster.manualAssignments = roster.manualAssignments || [];

    const conflictExists = (roster.conflicts || []).some(conflict =>
      conflict.date === date &&
      conflict.brandName === brandName &&
      conflict.processName === processName
    );

    if (!conflictExists) {
      return res.status(409).json({
        message: "This coverage issue no longer exists. Refresh the roster."
      });
    }

    const [employee, brand, holidays] = await Promise.all([
      Employee.findOne({ _id: employeeId, active: true }),
      Brand.findOne({ name: brandName, active: true }),
      Holiday.find()
    ]);

    if (!employee || !brand) {
      return res.status(404).json({
        message: "Employee or brand was not found or is inactive."
      });
    }

    const process = (brand.processes || []).find(
      item => item.name === processName
    );

    if (!process) {
      return res.status(404).json({
        message: "Process was not found for this brand."
      });
    }

    const weekday = expectedDate.getUTCDay();

    if (!(process.operatesOn || []).map(Number).includes(weekday)) {
      return res.status(400).json({
        message: "This process does not operate on the selected date."
      });
    }

    const isPublicHoliday = holidays.some(
      holiday => holiday.date === date
    );

    if (isPublicHoliday && process.holidaysOff === true) {
      return res.status(400).json({
        message: "This process is closed on the selected public holiday."
      });
    }

    // Always enforce the employee's configured weekly off.
    const isWeeklyOff = (employee.weeklyOffs || []).some(
      day => Number(day) === weekday
    );

    if (isWeeklyOff) {
      return res.status(400).json({
        message: "This employee has a weekly off on the selected date."
      });
    }

    // Only approved LEAVE or COMP_OFF blocks allocation.
    const hasApprovedLeave = (employee.leaves || []).some(
      leave =>
        leave.date === date &&
        leave.status === "APPROVED"
    );

    if (hasApprovedLeave) {
      return res.status(400).json({
        message: "This employee has approved leave or comp-off on the selected date."
      });
    }

    const employeeEntry = roster.entries.find(entry =>
      entry.date === date &&
      String(entry.employee?._id || entry.employee) === String(employeeId)
    );

    // PUBLIC_HOLIDAY is eligible only when the process operates that day.
    const statusAllowsWork =
      employeeEntry?.status === "WORKING" ||
      (
        employeeEntry?.status === "PUBLIC_HOLIDAY" &&
        isPublicHoliday &&
        process.holidaysOff !== true
      );

    if (!employeeEntry || !statusAllowsWork) {
      return res.status(400).json({
        message: "This employee is not available on the selected date."
      });
    }

    if ((employeeEntry.assignments || []).length > 0) {
      return res.status(400).json({
        message: "This employee already has a process assignment on this date."
      });
    }

    const alreadyManuallyAssigned = roster.manualAssignments.some(
      assignment =>
        assignment.date === date &&
        String(assignment.employee?._id || assignment.employee) ===
          String(employeeId)
    );

    if (alreadyManuallyAssigned) {
      return res.status(409).json({
        message: "This employee already has a manual assignment on this date."
      });
    }

    // Add the qualification permanently after all checks pass.
    employee.assignments = employee.assignments || [];

    let qualification = employee.assignments.find(
      assignment =>
        String(assignment.brand?._id || assignment.brand) ===
        String(brand._id)
    );

    if (!qualification) {
      employee.assignments.push({
        brand: brand._id,
        processes: [processName]
      });
    } else {
      qualification.processes = qualification.processes || [];

      if (!qualification.processes.includes(processName)) {
        qualification.processes.push(processName);
      }
    }

    await employee.save();

    // Store the date-specific manual allocation.
    roster.manualAssignments.push({
      date,
      employee: employee._id,
      brand: brand._id,
      brandName: brand.name,
      processName
    });

    const employees = await Employee.find({ active: true });
    const brands = await Brand.find({ active: true });

    const result = generateRoster({
      employees,
      brands,
      holidays,
      manualAssignments: roster.manualAssignments,
      month: selectedMonth,
      year: selectedYear
    });

    roster.entries = result.entries;
    roster.conflicts = result.conflicts;
    roster.markModified("manualAssignments");

    await roster.save();

    const updatedRoster = await Roster.findById(roster._id)
      .populate("entries.employee", "name email pod")
      .populate("manualAssignments.employee", "name email")
      .populate("manualAssignments.brand", "name");

    return res.json({
      message:
        `${employee.name} was allocated to ${brand.name} / ${processName} ` +
        `on ${date}. Their qualification was also saved to their profile.`,
      roster: updatedRoster
    });
  } catch (err) {
    next(err);
  }
});

// ================= UPDATE EMPLOYEE ROSTER STATUS =================

router.patch("/entry", async (req, res, next) => {
  try {
    const {
      month,
      year,
      date,
      employeeId,
      status
    } = req.body;

    const selectedMonth = Number(month);
    const selectedYear = Number(year);

    if (
      !Number.isInteger(selectedMonth) ||
      selectedMonth < 1 ||
      selectedMonth > 12 ||
      !Number.isInteger(selectedYear) ||
      !date ||
      !employeeId ||
      !mongoose.Types.ObjectId.isValid(employeeId) ||
      !MANUAL_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        message: "Invalid roster status update details."
      });
    }

    const roster = await Roster.findOne({
      month: selectedMonth,
      year: selectedYear
    });

    if (!roster) {
      return res.status(404).json({
        message: "Generate the roster first."
      });
    }

    const entry = roster.entries.find(e =>
      e.date === date &&
      String(e.employee?._id || e.employee) === String(employeeId)
    );

    if (!entry) {
      return res.status(404).json({
        message: "Roster entry not found."
      });
    }

    const [employees, brands, holidays] = await Promise.all([
      Employee.find({ active: true }),
      Brand.find({ active: true }),
      Holiday.find()
    ]);

    roster.manualAssignments = roster.manualAssignments || [];

    // Remove manual assignments if employee is no longer working.
    if (status !== "WORKING") {
      roster.manualAssignments = roster.manualAssignments.filter(
        assignment =>
          !(
            assignment.date === date &&
            String(assignment.employee?._id || assignment.employee) ===
              String(employeeId)
          )
      );
    }

    const recalculated = generateRoster({
      employees,
      brands,
      holidays,
      manualAssignments: roster.manualAssignments,
      month: selectedMonth,
      year: selectedYear
    });

    const changed = recalculated.entries.find(e =>
      e.date === date &&
      String(e.employee) === String(employeeId)
    );

    if (changed) {
      changed.status = status;

      if (status !== "WORKING") {
        changed.assignments = [];
      }
    }

    roster.entries = recalculated.entries;
    roster.conflicts = recalculated.conflicts;

    await roster.save();

    const updatedRoster = await Roster.findById(roster._id)
      .populate("entries.employee", "name email pod")
      .populate("manualAssignments.employee", "name email")
      .populate("manualAssignments.brand", "name");

    res.json({
      message: "Roster revalidated.",
      roster: updatedRoster
    });
  } catch (err) {
    next(err);
  }
});

export default router;
