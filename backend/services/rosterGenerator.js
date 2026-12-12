
const dateKey = (year, month, day) =>
  `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

const getWeekday = date =>
  new Date(`${date}T00:00:00.000Z`).getUTCDay();

const getId = value => String(value?._id || value || "");

const hasApprovedLeave = (employee, date) =>
  (employee.leaves || []).some(
    leave => leave.date === date && leave.status === "APPROVED"
  );

const isWeeklyOff = (employee, weekday) =>
  (employee.weeklyOffs || []).some(day => Number(day) === weekday);

export function generateRoster({
  employees,
  brands,
  holidays = [],
  month,
  year,
  manualAssignments = []
}) {
  const daysInMonth = new Date(year, month, 0).getDate();

  const entries = [];
  const conflicts = [];
  const entryByEmployeeDate = new Map();

  const holidayByDate = new Map(
    holidays.map(holiday => [
      holiday.date,
      holiday.name || "Public Holiday"
    ])
  );

  const assignmentCounts = new Map();

  employees.forEach(employee => {
    assignmentCounts.set(String(employee._id), 0);
  });

  // STEP 1: Create each employee's entry for every date.
  // Approved leave and weekly off take priority over normal working status.
  for (let day = 1; day <= daysInMonth; day++) {
    const date = dateKey(year, month, day);
    const weekday = getWeekday(date);
    const holidayName = holidayByDate.get(date) || "";

    for (const employee of employees) {
      const approvedLeave = (employee.leaves || []).find(
        leave =>
          leave.date === date &&
          leave.status === "APPROVED"
      );

      const weeklyOff = isWeeklyOff(employee, weekday);

      let status = "WORKING";

      if (approvedLeave?.type === "COMP_OFF") {
        status = "COMP_OFF";
      } else if (approvedLeave) {
        status = "LEAVE";
      } else if (weeklyOff) {
        status = "WEEKLY_OFF";
      }

      const entry = {
        date,
        employee: employee._id,
        status,
        holidayName,
        assignments: []
      };

      entries.push(entry);
      entryByEmployeeDate.set(
        `${String(employee._id)}-${date}`,
        entry
      );
    }
  }

  // STEP 2: Apply date-specific manual allocations first.
  // They are accepted only when the employee is free and the process is open.
  for (const manual of manualAssignments) {
    const employeeId = getId(manual.employee);
    const brandId = getId(manual.brand);

    const employee = employees.find(
      item => String(item._id) === employeeId
    );

    const brand = brands.find(
      item => String(item._id) === brandId
    );

    const entry = entryByEmployeeDate.get(
      `${employeeId}-${manual.date}`
    );

    if (
      !employee ||
      employee.active === false ||
      !brand ||
      brand.active === false ||
      !entry ||
      entry.status !== "WORKING" ||
      entry.assignments.length > 0
    ) {
      continue;
    }

    const process = (brand.processes || []).find(
      item => item.name === manual.processName
    );

    if (!process) continue;

    const weekday = getWeekday(manual.date);

    if (!(process.operatesOn || []).map(Number).includes(weekday)) {
      continue;
    }

    const isPublicHoliday = holidayByDate.has(manual.date);

    if (isPublicHoliday && process.holidaysOff === true) {
      continue;
    }

    // A manual assignment cannot bypass weekly off or approved leave.
    if (
      isWeeklyOff(employee, weekday) ||
      hasApprovedLeave(employee, manual.date)
    ) {
      continue;
    }

    entry.assignments.push({
      brand: brand._id,
      brandName: brand.name,
      processName: process.name
    });

    assignmentCounts.set(
      employeeId,
      (assignmentCounts.get(employeeId) || 0) + 1
    );
  }

  // STEP 3: Automatically allocate qualified employees to remaining demand.
  for (let day = 1; day <= daysInMonth; day++) {
    const date = dateKey(year, month, day);
    const weekday = getWeekday(date);
    const isPublicHoliday = holidayByDate.has(date);

    for (const brand of brands) {
      if (brand.active === false) continue;

      for (const process of brand.processes || []) {
        if (!(process.operatesOn || []).map(Number).includes(weekday)) {
          continue;
        }

        if (isPublicHoliday && process.holidaysOff === true) {
          continue;
        }

        const requiredStaff = Math.max(
          1,
          Number(process.minStaff) || 1
        );

        // Count employees already assigned to this exact brand/process.
        const alreadyAssigned = entries.filter(entry =>
          entry.date === date &&
          (entry.assignments || []).some(assignment =>
            getId(assignment.brand) === String(brand._id) &&
            assignment.processName === process.name
          )
        ).length;

        const remainingStaff = Math.max(
          0,
          requiredStaff - alreadyAssigned
        );

        const candidates = employees.filter(employee =>
          employee.active !== false &&
          (employee.assignments || []).some(assignment =>
            getId(assignment.brand) === String(brand._id) &&
            (assignment.processes || []).includes(process.name)
          )
        );

        // One employee may have only one process assignment per date.
        // Weekly offs and approved leave are excluded by the entry status.
        const available = candidates.filter(employee => {
          const entry = entryByEmployeeDate.get(
            `${String(employee._id)}-${date}`
          );

          return (
            entry?.status === "WORKING" &&
            entry.assignments.length === 0 &&
            !isWeeklyOff(employee, weekday) &&
            !hasApprovedLeave(employee, date)
          );
        });

        const rotationOffset =
          employees.length > 0 ? day % employees.length : 0;

        const employeeOrder = new Map(
          employees.map((employee, index) => [
            String(employee._id),
            (index - rotationOffset + employees.length) % employees.length
          ])
        );

        available.sort((a, b) => {
          const countA = assignmentCounts.get(String(a._id)) || 0;
          const countB = assignmentCounts.get(String(b._id)) || 0;

          if (countA !== countB) return countA - countB;

          return (
            employeeOrder.get(String(a._id)) -
            employeeOrder.get(String(b._id))
          );
        });

        const selected = available.slice(0, remainingStaff);

        for (const employee of selected) {
          const entry = entryByEmployeeDate.get(
            `${String(employee._id)}-${date}`
          );

          // Recheck immediately before adding an assignment.
          if (
            !entry ||
            entry.status !== "WORKING" ||
            entry.assignments.length > 0 ||
            isWeeklyOff(employee, weekday) ||
            hasApprovedLeave(employee, date)
          ) {
            continue;
          }

          entry.assignments.push({
            brand: brand._id,
            brandName: brand.name,
            processName: process.name
          });

          assignmentCounts.set(
            String(employee._id),
            (assignmentCounts.get(String(employee._id)) || 0) + 1
          );
        }

        const assignedNow = entries.filter(entry =>
          entry.date === date &&
          (entry.assignments || []).some(assignment =>
            getId(assignment.brand) === String(brand._id) &&
            assignment.processName === process.name
          )
        ).length;

        if (assignedNow < requiredStaff) {
          conflicts.push({
            date,
            brand: brand._id,
            brandName: brand.name,
            processName: process.name,
            required: requiredStaff,
            available: assignedNow,
            message:
              `${brand.name} / ${process.name}: requires ` +
              `${requiredStaff} employee(s), but only ` +
              `${assignedNow} employee(s) are assigned on ${date}.`,
            severity: "HIGH"
          });
        }
      }
    }

    // STEP 4: Mark remaining, unassigned working employees as public holiday.
    // Employees assigned to a process open on the holiday remain WORKING.
    if (isPublicHoliday) {
      for (const employee of employees) {
        const entry = entryByEmployeeDate.get(
          `${String(employee._id)}-${date}`
        );

        if (
          entry &&
          entry.status === "WORKING" &&
          entry.assignments.length === 0
        ) {
          entry.status = "PUBLIC_HOLIDAY";
        }
      }
    }
  }

  return { entries, conflicts };
}
