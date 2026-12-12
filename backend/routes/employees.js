
import express from "express";
import Employee from "../models/Employee.js";
import Brand from "../models/Brand.js";

const router = express.Router();

// GET ALL EMPLOYEES
router.get("/", async (req, res, next) => {
  try {
    const employees = await Employee.find()
      .populate("assignments.brand", "name");

    res.json(employees);
  } catch (err) {
    next(err);
  }
});

// ADD EMPLOYEE
router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      email,
      pod,
      role,
      weeklyOffs,
      assignments
    } = req.body;

    if (!name || !email) {
      return res.status(400).json({
        message: "Name and email are required."
      });
    }

    const employee = await Employee.create({
      name,
      email,
      pod,
      role,
      weeklyOffs,
      assignments
    });

    res.status(201).json(employee);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({
        message: "An employee with this email already exists."
      });
    }

    next(err);
  }
});

// UPDATE EMPLOYEE
router.put("/:id", async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndUpdate(
      req.params.id,
      req.body,
      {
        new: true,
        runValidators: true
      }
    ).populate("assignments.brand", "name");

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found."
      });
    }

    res.json(employee);
  } catch (err) {
    next(err);
  }
});

// DELETE EMPLOYEE
router.delete("/:id", async (req, res, next) => {
  try {
    const employee = await Employee.findByIdAndDelete(
      req.params.id
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found."
      });
    }

    res.json({
      message: "Employee deleted."
    });
  } catch (err) {
    next(err);
  }
});

// ADD LEAVE REQUEST
router.post("/:id/leaves", async (req, res, next) => {
  try {
    const {
      date,
      type = "LEAVE"
    } = req.body;

    if (!date) {
      return res.status(400).json({
        message: "Date is required in YYYY-MM-DD format."
      });
    }

    if (!["LEAVE", "COMP_OFF"].includes(type)) {
      return res.status(400).json({
        message: "Invalid leave type."
      });
    }

    const employee = await Employee.findById(
      req.params.id
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found."
      });
    }

    const duplicate = employee.leaves.some(
      leave => leave.date === date && leave.type === type
    );

    if (duplicate) {
      return res.status(409).json({
        message: "A leave request of this type already exists for this date."
      });
    }

    employee.leaves.push({
      date,
      type,
      status: "PENDING"
    });

    await employee.save();

    res.status(201).json({
      message: "Leave request submitted successfully.",
      employee
    });
  } catch (err) {
    next(err);
  }
});

// APPROVE OR REJECT LEAVE REQUEST
router.patch("/:id/leaves/:leaveIndex", async (req, res, next) => {
  try {
    const { status } = req.body;
    const leaveIndex = Number(req.params.leaveIndex);

    if (!["APPROVED", "REJECTED"].includes(status)) {
      return res.status(400).json({
        message: "Status must be APPROVED or REJECTED."
      });
    }

    const employee = await Employee.findById(
      req.params.id
    );

    if (!employee) {
      return res.status(404).json({
        message: "Employee not found."
      });
    }

    if (
      !Number.isInteger(leaveIndex) ||
      leaveIndex < 0 ||
      leaveIndex >= employee.leaves.length
    ) {
      return res.status(404).json({
        message: "Leave request not found."
      });
    }

    employee.leaves[leaveIndex].status = status;

    await employee.save();

    res.json({
      message: `Leave request ${status.toLowerCase()} successfully.`,
      employee
    });
  } catch (err) {
    next(err);
  }
});

export default router;
