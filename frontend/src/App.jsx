
import { useEffect, useMemo, useState } from "react";
import "./App.css";
import {
  Activity, AlertTriangle, ArrowUpRight, Building2, CalendarDays, CheckCircle2,
  ChevronDown, CircleHelp, Clock3, LayoutDashboard, Menu, PanelLeftClose,
  Plus, RefreshCw, Search, Settings2, ShieldCheck, Users, X
} from "lucide-react";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis
} from "recharts";
import {
  getEmployees,
  addEmployee,
  updateEmployee,
  deleteEmployee,
  getBrands,
  addBrand,
  updateBrand,
  deleteBrand,
  getRosterByMonth,
  generateRoster,
  updateEntry,
  resolveRosterConflict,
  addLeave,
  updateLeaveStatus,
  getHolidays,
  addHoliday,
  updateHoliday,
  deleteHoliday
} from "./api";


const navItems = [
  ["Home", LayoutDashboard],
  ["Employees", Users],
  ["Brands & Processes", Building2],
  ["Monthly Roster", CalendarDays],
  ["Leave Management", Clock3],
  ["Public Holidays", CalendarDays]
];

const emptyEmployeeForm = {
  name: "",
  email: "",
  pod: "Alpha",
  weeklyOffs: [0],
  assignments: []
};

function App() {
  const [page, setPage] = useState("Home");

  // Navigation states
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [desktopSidebarCollapsed, setDesktopSidebarCollapsed] = useState(false);

  const [employees, setEmployees] = useState([]);
  const [brands, setBrands] = useState([]);
  const [roster, setRoster] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [year, setYear] = useState(new Date().getFullYear());

  const [search, setSearch] = useState("");
  const [brandSearch, setBrandSearch] = useState("");
  const [modal, setModal] = useState("");
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [editingBrand, setEditingBrand] = useState(null);

  const [employeeForm, setEmployeeForm] = useState(emptyEmployeeForm);

  const emptyBrandForm = {
    name: "",
    pod: "Alpha",
    processes: [
      {
        name: "Customer Support",
        operatesOn: [0, 1, 2, 3, 4, 5, 6],
        holidaysOff: false,
        minStaff: 1
      }
    ]
  };

  const [brandForm, setBrandForm] = useState(emptyBrandForm);

  const [leaveForm, setLeaveForm] = useState({
    employeeId: "",
    date: "",
    type: "LEAVE"
  });

  const [holidays, setHolidays] = useState([]);

const [holidayForm, setHolidayForm] = useState({
  name: "",
  date: "",
  description: ""
});

const [editingHoliday, setEditingHoliday] = useState(null);

function closeModal() {
  setModal("");
}

async function refresh() {
  setError("");

  try {
    // Get the current month and year
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    // Fetch workspace data and current month's roster
    const [e, b, r, h] = await Promise.all([
      getEmployees(),
      getBrands(),
      getRosterByMonth(currentMonth, currentYear),
      getHolidays()
    ]);

    // Update application state
    setEmployees(e);
    setBrands(b);
    setRoster(r);
    setHolidays(h);

    // Keep the selectors on the current month
    setMonth(currentMonth);
    setYear(currentYear);

  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Cannot connect to the API. Check that the backend is running."
    );
  } finally {
    setLoading(false);
  }
}

useEffect(() => {
  refresh();
}, []);


  // CREATE EMPLOYEE
  async function onAddEmployee(e) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await addEmployee(employeeForm);

      closeModal();
      setEmployeeForm({ ...emptyEmployeeForm });

      await refresh();

      setNotice("Employee added successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not add employee."
      );
    } finally {
      setBusy(false);
    }
  }


  async function onGenerate() {
  setBusy(true);
  setError("");
  setNotice("");

  try {
    const result = await generateRoster(month, year);

    setRoster(result);

    setNotice(
      `Roster generated for ${monthName(month)} ${year}. ${result.conflicts.length} coverage issue(s) found.`
    );
  } catch (err) {
    setError(
      err.response?.data?.message || "Roster generation failed."
    );
  } finally {
    setBusy(false);
  }
}

  // OPEN EDIT EMPLOYEE FORM
  function openEditEmployee(employee) {
    setEditingEmployee(employee);

    setEmployeeForm({
      name: employee.name || "",
      email: employee.email || "",
      pod: employee.pod || "Alpha",
      weeklyOffs: employee.weeklyOffs?.length
        ? employee.weeklyOffs
        : [0],
      assignments: (employee.assignments || []).map(assignment => ({
        brand: assignment.brand?._id || assignment.brand,
        processes: [...(assignment.processes || [])]
      }))
    });

    setModal("editEmployee");
  }

  // UPDATE EMPLOYEE
  async function onUpdateEmployee(e) {
    e.preventDefault();

    if (!editingEmployee?._id) {
      setError("Employee ID is missing.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await updateEmployee(editingEmployee._id, employeeForm);

      closeModal();
      setEmployeeForm({ ...emptyEmployeeForm });

      await refresh();

      setNotice("Employee updated successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not update employee."
      );
    } finally {
      setBusy(false);
    }
  }

  // UPDATE AN EMPLOYEE'S BRAND / PROCESS ASSIGNMENTS
  function toggleEmployeeProcess(brandId, processName, checked) {
    setEmployeeForm(current => {
      const existing = current.assignments.find(
        assignment => String(assignment.brand) === String(brandId)
      );

      let assignments;

      if (existing) {
        assignments = current.assignments.map(assignment => {
          if (String(assignment.brand) !== String(brandId)) return assignment;

          const processes = checked
            ? [...new Set([...(assignment.processes || []), processName])]
            : (assignment.processes || []).filter(name => name !== processName);

          return { ...assignment, processes };
        });
      } else {
        assignments = checked
          ? [...current.assignments, { brand: brandId, processes: [processName] }]
          : current.assignments;
      }

      return {
        ...current,
        assignments: assignments.filter(
          assignment => assignment.processes?.length
        )
      };
    });
  }

  // DELETE EMPLOYEE
  async function onDeleteEmployee(employee) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${employee.name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await deleteEmployee(employee._id);

      await refresh();

      setNotice(`${employee.name} deleted successfully.`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not delete employee."
      );
    } finally {
      setBusy(false);
    }
  }

  function openAddBrand() {
    setEditingBrand(null);
    setBrandForm({
      ...emptyBrandForm,
      processes: [{ ...emptyBrandForm.processes[0] }]
    });
    setModal("brand");
  }

  function openEditBrand(brand) {
    setEditingBrand(brand);
    const firstProcess = brand.processes?.[0] || emptyBrandForm.processes[0];

    setBrandForm({
      name: brand.name || "",
      pod: brand.pod || "General",
      processes: (brand.processes?.length ? brand.processes : [firstProcess]).map(process => ({
        name: process.name || "Customer Support",
        operatesOn: Array.isArray(process.operatesOn)
          ? [...process.operatesOn]
          : [0, 1, 2, 3, 4, 5, 6],
        holidaysOff: Boolean(process.holidaysOff),
        minStaff: Number(process.minStaff) || 1
      }))
    });
    setModal("editBrand");
  }

  async function onAddBrand(e) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await addBrand(brandForm);
      closeModal();
      await refresh();
      setNotice("Brand added successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not add brand.");
    } finally {
      setBusy(false);
    }
  }

  async function onUpdateBrand(e) {
    e.preventDefault();

    if (!editingBrand?._id) {
      setError("Brand ID is missing.");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await updateBrand(editingBrand._id, brandForm);
      closeModal();
      await refresh();
      setNotice("Brand updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Could not update brand.");
    } finally {
      setBusy(false);
    }
  }

  async function onDeleteBrand(brand) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${brand.name}? This action cannot be undone.`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await deleteBrand(brand._id);
      await refresh();
      setNotice(`${brand.name} deleted successfully.`);
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete brand.");
    } finally {
      setBusy(false);
    }
  }

  function updateBrandProcess(changes) {
    setBrandForm(current => ({
      ...current,
      processes: [
        {
          ...(current.processes[0] || emptyBrandForm.processes[0]),
          ...changes
        },
        ...current.processes.slice(1)
      ]
    }));
  }

  
async function onAddLeave(e) {
  e.preventDefault();

  setBusy(true);
  setError("");

  try {
    await addLeave(leaveForm.employeeId, {
      date: leaveForm.date,
      type: leaveForm.type
    });

    closeModal();
    await refresh();

    setNotice(
      "Leave request submitted. Waiting for approval."
    );

    setLeaveForm({
      employeeId: "",
      date: "",
      type: "LEAVE"
    });
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not submit leave request."
    );
  } finally {
    setBusy(false);
  }
}


async function onUpdateLeaveStatus(employeeId, leaveIndex, status) {
  setBusy(true);
  setError("");

  try {
    await updateLeaveStatus(employeeId, leaveIndex, status);

    await refresh();

    setNotice(
      `Leave request ${status.toLowerCase()} successfully.`
    );
  } catch (err) {
    setError(
      err.response?.data?.message || "Could not update leave status."
    );
  } finally {
    setBusy(false);
  }
}


  // ADD OR UPDATE PUBLIC HOLIDAY
 // ADD OR UPDATE PUBLIC HOLIDAY
async function onSaveHoliday(e) {
  e.preventDefault();

  setBusy(true);
  setError("");
  setNotice("");

  try {
    if (editingHoliday) {
      await updateHoliday(editingHoliday._id, holidayForm);
    } else {
      await addHoliday(holidayForm);
    }

    setHolidayForm({
      name: "",
      date: "",
      description: ""
    });

    setEditingHoliday(null);

    await refresh();

    setNotice(
      editingHoliday
        ? "Public holiday updated successfully."
        : "Public holiday added successfully."
    );
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Could not save public holiday."
    );
  } finally {
    setBusy(false);
  }
}

  // EDIT PUBLIC HOLIDAY
  function onEditHoliday(holiday) {
    setEditingHoliday(holiday);

    setHolidayForm({
      name: holiday.name || "",
      date: holiday.date || "",
      description: holiday.description || ""
    });

    window.scrollTo({
      top: 0,
      behavior: "smooth"
    });
  }

  // DELETE PUBLIC HOLIDAY
  async function onDeleteHoliday(holiday) {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${holiday.name}?`
    );

    if (!confirmed) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await deleteHoliday(holiday._id);

      if (editingHoliday?._id === holiday._id) {
        setEditingHoliday(null);
        setHolidayForm({
          name: "",
          date: "",
          description: ""
        });
      }

      await refresh();

      setNotice("Public holiday deleted successfully.");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Could not delete public holiday."
      );
    } finally {
      setBusy(false);
    }
  }

  // CANCEL HOLIDAY EDIT
  function cancelHolidayEdit() {
    setEditingHoliday(null);
    setHolidayForm({
      name: "",
      date: "",
      description: ""
    });
  }

async function changeStatus(entry, status) {
  if (!entry || !roster) return;

  setBusy(true);
  setError("");
  setNotice("");

  try {
    const result = await updateEntry({
      month: roster.month,
      year: roster.year,
      date: entry.date,
      employeeId: entry.employee?._id || entry.employee,
      status
    });

    setRoster(result.roster || result);
    setNotice("Roster status updated and coverage revalidated.");
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Could not update the employee's roster status."
    );
  } finally {
    setBusy(false);
  }
}

// PASTE THE NEW FUNCTION HERE
async function onResolveCoverageIssue(payload) {
  if (!roster) return false;

  setBusy(true);
  setError("");
  setNotice("");

  try {
    const result = await resolveRosterConflict({
      month: roster.month,
      year: roster.year,
      ...payload
    });

    setRoster(result.roster);
    setNotice(result.message || "Coverage issue resolved.");

    return true;
  } catch (err) {
    setError(
      err.response?.data?.message ||
      "Could not resolve the coverage issue."
    );

    return false;
  } finally {
    setBusy(false);
  }
}


  const workingToday = useMemo(() => {
    if (!roster) return 0;

    const today = new Date().toISOString().slice(0, 10);

    return roster.entries.filter(
      e => e.date === today && e.status === "WORKING"
    ).length;
  }, [roster]);

  // SEARCH EMPLOYEES
  const filteredEmployees = employees.filter(e =>
    `${e.name} ${e.email} ${e.pod} ${e.role || ""}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const filteredBrands = brands.filter(b =>
    `${b.name || ""} ${b.pod || ""} ${(b.processes || []).map(p => p.name).join(" ")}`
      .toLowerCase()
      .includes(brandSearch.toLowerCase())
  );

  const chartData = useMemo(() => {
    const counts = {};

    employees.forEach(e => {
      const pod = e.pod || "Unassigned";
      counts[pod] = (counts[pod] || 0) + 1;
    });

    return Object.entries(counts).map(([pod, count]) => ({
      pod,
      employees: count
    }));
  }, [employees]);

  const rosterEntries = roster?.entries || [];
  const rosterDays = [...new Set(rosterEntries.map(e => e.date))];

  const visibleRoster = rosterEntries.filter(e =>
    e.date.startsWith(
      `${roster?.year}-${String(roster?.month).padStart(2, "0")}`
    )
  );

  const rosterPeople = [
    ...new Map(
      visibleRoster.map(e => [
        e.employee?._id || e.employee,
        e.employee
      ])
    ).values()
  ];

  const dayEntry = (person, date) =>
    visibleRoster.find(e =>
      (e.employee?._id || e.employee) ===
        (person?._id || person) &&
      e.date === date
    );

  return (
  <div
    className={`app-shell ${
      desktopSidebarCollapsed ? "sidebar-collapsed" : ""
    } ${mobileMenuOpen ? "mobile-menu-open" : ""}`}
  >
    <aside className={`sidebar ${mobileMenuOpen ? "mobile-open" : ""}`}>
        <div className="brand-lockup">
  <div className="brand-mark">S</div>

  <div className="brand-text">
    <strong>SMART ROSTER</strong>
    <span>MANAGEMENT SYSTEM</span>
  </div>

  <button
    type="button"
    className="mobile-sidebar-close"
    onClick={() => setMobileMenuOpen(false)}
    aria-label="Close navigation"
  >
    <X size={22} />
  </button>
</div>

        <div className="workspace-label">WORKSPACE</div>

        <nav>
          {navItems.map(([label, Icon]) => (
            <button
              key={label}
              className={`nav-link ${page === label ? "active" : ""}`}
              onClick={() => {
                  setPage(label);
                  setMobileMenuOpen(false);
                }}
            >
              <Icon size={18} />
              <span>{label}</span>
              {label === "Monthly Roster" && <span className="nav-dot" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">

          <div className="profile">
            <div className="avatar">A</div>
            <div>
              <strong>ADMIN</strong>
              <span>Administrator</span>
            </div>
            <ChevronDown size={15} />
          </div>
        </div>
    </aside>

{mobileMenuOpen && (
  <button
    type="button"
    className="sidebar-backdrop"
    onClick={() => setMobileMenuOpen(false)}
    aria-label="Close navigation"
  />
)}

<main className="main-area">

        <header className="topbar">
          <button
  type="button"
  className="mobile-menu-button"
  onClick={() => setMobileMenuOpen(true)}
  aria-label="Open navigation"
>
  <Menu size={22} />
</button>

<button
  type="button"
  className="desktop-menu-button"
  onClick={() => setDesktopSidebarCollapsed(prev => !prev)}
  aria-label="Toggle desktop sidebar"
>
  <Menu size={20} />
</button>

          <div className="breadcrumb">
            Workspace <span>/</span> <strong>{page}</strong>
          </div>

          <div className="top-actions">
            <span className="system-status">
              <i /> System Operational
            </span>

            <button
              className="icon-button"
              onClick={refresh}
              title="Refresh"
            >
              <RefreshCw size={17} />
            </button>

            <div className="avatar small">A</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">ROSTER OPERATIONS MANAGEMENT</div>
              <h1>{page}</h1>
              <p>{pageDescription(page)}</p>
            </div>

            <div className="heading-actions">
              {page === "Employees" && (
                <button
                  className="button primary"
                  onClick={() => {
                    setEmployeeForm({ ...emptyEmployeeForm });
                    setModal("employee");
                  }}
                >
                  <Plus size={16} />
                  Add employee
                </button>
              )}

              {page === "Brands & Processes" && (
                <button
                  className="button primary"
                  onClick={openAddBrand}
                >
                  <Plus size={16} />
                  Add brand
                </button>
              )}

              {page === "Leave Management" && (
                <button
                  className="button primary"
                  onClick={() => setModal("leave")}
                >
                  <Plus size={16} />
                  Add leave
                </button>
              )}

              {page === "Monthly Roster" && (
                <button
                  className="button primary"
                  onClick={onGenerate}
                  disabled={busy}
                >
                  <RefreshCw size={16} />
                  {busy ? "Generating..." : "Generate roster"}
                </button>
              )}
            </div>
          </div>

          {error && (
            <div className="alert error">
              <AlertTriangle size={17} />
              {error}
              <button onClick={() => setError("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {notice && (
            <div className="alert success">
              <CheckCircle2 size={17} />
              {notice}
              <button onClick={() => setNotice("")}>
                <X size={15} />
              </button>
            </div>
          )}

          {loading ? (
            <div className="loading-panel">
              Loading workspace data...
            </div>
          ) : (
            <>
              {page === "Home" && (
                <Home
                  employees={employees}
                  brands={brands}
                  roster={roster}
                  conflicts={roster?.conflicts || []}
                  chartData={chartData}
                  onGo={setPage}
                  workingToday={workingToday}
                />
              )}

              {page === "Employees" && (
                <section className="panel">
                  <div className="panel-toolbar">
                    <div>
                      <h2>Employee Details</h2>
                      <p>
                        {employees.length} employees across all operational pods
                      </p>
                    </div>

                    <div className="searchbox">
                      <Search size={16} />
                      <input
                        placeholder="Search employees..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  <EmployeeTable
                    employees={filteredEmployees}
                    brands={brands}
                    onEdit={openEditEmployee}
                    onDelete={onDeleteEmployee}
                    busy={busy}
                  />
                </section>
              )}

              {page === "Brands & Processes" && (
                <section className="panel">
                  <div className="panel-toolbar">
                    <div>
                      <h2>Brands and Process Details</h2>
                      <p>
                        {brands.length} brands · Manage client calendars and staffing requirements
                      </p>
                    </div>
                    <div className="searchbox">
                      <Search size={16} />
                      <input
                        placeholder="Search brands or processes..."
                        value={brandSearch}
                        onChange={e => setBrandSearch(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="brand-grid">
                    {filteredBrands.map(b => (
                      <div className="brand-card" key={b._id}>
                        <div className="brand-card-top">
                          <div className="brand-symbol">
                            {(b.name || "B").slice(0, 1).toUpperCase()}
                          </div>
                          <span className={`tag ${b.active === false ? "orange" : "green"}`}>
                            {b.active === false ? "Inactive" : "Active"}
                          </span>
                        </div>

                        <h3>{b.name}</h3>
                        <p>{b.pod || "General"} pod</p>

                        <div className="process-list">
                          {(b.processes || []).map((p, index) => (
                            <div key={`${p.name}-${index}`}>
                              <span>{p.name}</span>
                              <small>
                                {p.minStaff} required · {(p.operatesOn || []).length} days/week
                                {p.holidaysOff ? " · Holidays off" : ""}
                              </small>
                            </div>
                          ))}
                          {!b.processes?.length && (
                            <small>No process rules configured.</small>
                          )}
                        </div>

                        <div className="employee-actions" style={{ marginTop: 16 }}>
                          <button
                            type="button"
                            className="button secondary"
                            onClick={() => openEditBrand(b)}
                            disabled={busy}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="button danger"
                            onClick={() => onDeleteBrand(b)}
                            disabled={busy}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {!filteredBrands.length && (
                    <div className="empty-state">
                      {brands.length
                        ? "No brands match your search."
                        : "No brands added yet. Use Add brand to create one."}
                    </div>
                  )}
                </section>
              )}

              {page === "Monthly Roster" && (
                <RosterView
                  month={month}
                  year={year}
                  setMonth={setMonth}
                  setYear={setYear}
                  roster={roster}
                  people={rosterPeople}
                  days={rosterDays}
                  dayEntry={dayEntry}
                  changeStatus={changeStatus}
                  busy={busy}
                  employees={employees}
                  brands={brands}
                  onResolveCoverageIssue={onResolveCoverageIssue}
                />
              )}

           {page === "Leave Management" && (
  <LeaveView
    employees={employees}
    onUpdateLeaveStatus={onUpdateLeaveStatus}
    busy={busy}
  />
)}


{page === "Public Holidays" && (
  <HolidayView
    holidays={holidays}
    holidayForm={holidayForm}
    setHolidayForm={setHolidayForm}
    editingHoliday={editingHoliday}
    onSaveHoliday={onSaveHoliday}
    onEditHoliday={onEditHoliday}
    onDeleteHoliday={onDeleteHoliday}
    onCancelEdit={cancelHolidayEdit}
    busy={busy}
  />
)}


            </>
          )}
        </div>
      </main>

      {/* MODALS */}
      {modal && (
        <div
          className="modal-backdrop"
          onClick={closeModal}
        >
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
          >
            <div className="modal-head">
              <div>
                <h2>
                  {modal === "employee"
                    ? "Add employee"
                    : modal === "editEmployee"
                    ? "Edit employee"
                    : modal === "brand"
                    ? "Add brand"
                    : modal === "editBrand"
                    ? "Edit brand"
                    : "Submit leave request"}
                </h2>

                <p>
                  Enter the details below to update your workspace.
                </p>
              </div>

              <button
                className="icon-button"
                onClick={closeModal}
              >
                <X size={18} />
              </button>
            </div>

            {/* ADD EMPLOYEE FORM */}
            {modal === "employee" && (
              <form
                onSubmit={onAddEmployee}
                className="form-grid"
              >
                <label>
                  Full name
                  <input
                    required
                    minLength="2"
                    maxLength="100"
                    value={employeeForm.name}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        name: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Email address
                  <input
                    required
                    type="email"
                    value={employeeForm.email}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        email: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Operational pod
                  <select
                    value={employeeForm.pod}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        pod: e.target.value
                      })
                    }
                  >
                    {["Alpha", "Beta", "Gamma", "Delta", "Omega"].map(p => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Weekly off
                  <select
                    value={employeeForm.weeklyOffs[0] ?? 0}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        weeklyOffs: [Number(e.target.value)]
                      })
                    }
                  >
                    {[
                      "Sunday",
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday"
                    ].map((d, i) => (
                      <option value={i} key={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <AssignmentEditor
                  brands={brands}
                  assignments={employeeForm.assignments || []}
                  onToggle={toggleEmployeeProcess}
                />

                <button
                  className="button primary full"
                  disabled={busy}
                >
                  {busy ? "Saving..." : "Save employee"}
                </button>
              </form>
            )}

            {/* EDIT EMPLOYEE FORM */}
            {modal === "editEmployee" && (
              <form
                onSubmit={onUpdateEmployee}
                className="form-grid"
              >
                <label>
                  Full name
                  <input
                    required
                    minLength="2"
                    maxLength="100"
                    value={employeeForm.name}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        name: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Email address
                  <input
                    required
                    type="email"
                    value={employeeForm.email}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        email: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Operational pod
                  <select
                    value={employeeForm.pod}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        pod: e.target.value
                      })
                    }
                  >
                    {["General", "Alpha", "Beta", "Gamma", "Delta", "Omega"].map(p => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Weekly off
                  <select
                    value={employeeForm.weeklyOffs[0] ?? 0}
                    onChange={e =>
                      setEmployeeForm({
                        ...employeeForm,
                        weeklyOffs: [Number(e.target.value)]
                      })
                    }
                  >
                    {[
                      "Sunday",
                      "Monday",
                      "Tuesday",
                      "Wednesday",
                      "Thursday",
                      "Friday",
                      "Saturday"
                    ].map((d, i) => (
                      <option value={i} key={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </label>

                <AssignmentEditor
                  brands={brands}
                  assignments={employeeForm.assignments || []}
                  onToggle={toggleEmployeeProcess}
                />

                <div className="form-note">
                  Changes to employee details and assignments are saved together.
                </div>

                <button
                  className="button primary full"
                  disabled={busy}
                >
                  {busy ? "Updating..." : "Update employee"}
                </button>
              </form>
            )}

            {/* ADD / EDIT BRAND FORM */}
            {(modal === "brand" || modal === "editBrand") && (
              <form
                onSubmit={modal === "editBrand" ? onUpdateBrand : onAddBrand}
                className="form-grid"
              >
                <label>
                  Brand name
                  <input
                    required
                    minLength="2"
                    maxLength="100"
                    value={brandForm.name}
                    onChange={e =>
                      setBrandForm(current => ({
                        ...current,
                        name: e.target.value
                      }))
                    }
                  />
                </label>

                <label>
                  Pod
                  <select
                    value={brandForm.pod}
                    onChange={e =>
                      setBrandForm(current => ({
                        ...current,
                        pod: e.target.value
                      }))
                    }
                  >
                    {["Alpha", "Beta", "Gamma", "Delta", "Omega"].map(p => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>

                <label>
                  Process name
                  <input
                    required
                    value={brandForm.processes[0].name}
                    onChange={e => updateBrandProcess({ name: e.target.value })}
                  />
                </label>

                <label>
                  Minimum employees
                  <input
                    required
                    type="number"
                    min="1"
                    max="100"
                    value={brandForm.processes[0].minStaff}
                    onChange={e =>
                      updateBrandProcess({ minStaff: Math.max(1, Number(e.target.value)) })
                    }
                  />
                </label>

                <div className="form-note">
                  Operating days
                </div>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
                    gap: 10
                  }}
                >
                  {["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"].map((day, index) => (
                    <label
                      key={day}
                      className="check-label"
                      style={{ display: "flex", alignItems: "center", gap: 6 }}
                    >
                      <input
                        type="checkbox"
                        checked={brandForm.processes[0].operatesOn.includes(index)}
                        onChange={e => {
                          const currentDays = brandForm.processes[0].operatesOn;
                          const nextDays = e.target.checked
                            ? [...currentDays, index].sort((a, b) => a - b)
                            : currentDays.filter(dayNumber => dayNumber !== index);
                          updateBrandProcess({ operatesOn: nextDays });
                        }}
                      />
                      {day}
                    </label>
                  ))}
                </div>

               <label className="check-label">
                  <input
                    type="checkbox"
                    checked={Boolean(brandForm.processes[0].holidaysOff)}
                    onChange={e =>
                      updateBrandProcess({
                        holidaysOff: e.target.checked
                      })
                    }
                  />
                  Public holidays off
                </label>

                <button
                  className="button primary full"
                  disabled={busy || brandForm.processes[0].operatesOn.length === 0}
                >
                  {busy
                    ? "Saving..."
                    : modal === "editBrand"
                    ? "Update brand"
                    : "Save brand"}
                </button>
              </form>
            )}

            {/* ADD LEAVE FORM */}
            {modal === "leave" && (
              <form
                onSubmit={onAddLeave}
                className="form-grid"
              >
                <label>
                  Employee
                  <select
                    required
                    value={leaveForm.employeeId}
                    onChange={e =>
                      setLeaveForm({
                        ...leaveForm,
                        employeeId: e.target.value
                      })
                    }
                  >
                    <option value="">Select employee</option>

                    {employees.map(e => (
                      <option value={e._id} key={e._id}>
                        {e.name}
                      </option>
                    ))}
                  </select>
                </label>

                <label>
                  Date
                  <input
                    required
                    type="date"
                    value={leaveForm.date}
                    onChange={e =>
                      setLeaveForm({
                        ...leaveForm,
                        date: e.target.value
                      })
                    }
                  />
                </label>

                <label>
                  Type
                  <select
                    value={leaveForm.type}
                    onChange={e =>
                      setLeaveForm({
                        ...leaveForm,
                        type: e.target.value
                      })
                    }
                  >
                    <option value="LEAVE">Planned leave</option>
                    <option value="COMP_OFF">Comp-off</option>
                  </select>
                </label>

                <div className="form-note">
                  Your leave request will be submitted for administrator approval.
                </div>

                <button
                  className="button primary full"
                  disabled={busy}
                >
                  {busy ? "Submitting..." : "Submit request"}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Home
function Home({
  employees,
  brands,
  roster,
  conflicts,
  chartData,
  onGo,
  workingToday
}) {
  const totalAssignments = employees.reduce(
    (n, e) => n + (e.assignments || []).length,
    0
  );

  const coverage = roster?.entries?.length
    ? Math.max(
        0,
        100 - Math.round(
          (conflicts.length / Math.max(1, roster.entries.length)) * 100
        )
      )
    : 0;

  return (
    <>
      <div className="welcome-strip">
        <div>
          <span className="welcome-label">WORKFORCE</span>
          <h2>Good operations start with a clear roster.</h2>
          
        </div>

        <div className="welcome-icon">
          <Activity size={34} />
        </div>
      </div>

      <div className="stats-grid">
        <Stat
          icon={Users}
          label="Total employees"
          value={employees.length}
          sub="Across all operational pods"
          color="blue"
        />

        <Stat
          icon={Building2}
          label="Active brands"
          value={brands.length}
          sub={`${totalAssignments} employee-brand links`}
          color="purple"
        />

        <Stat
          icon={CalendarDays}
          label="Working today"
          value={workingToday}
          sub={roster ? "From latest generated roster" : "Generate a roster to populate"}
          color="green"
        />

        <Stat
          icon={AlertTriangle}
          label="Coverage conflicts"
          value={conflicts.length}
          sub={conflicts.length ? "Requires operations review" : "No detected issues"}
          color="orange"
        />
      </div>

      <div className="content-grid">
        <section className="panel chart-panel">
          <div className="panel-title">
            <div>
              <h2>Team distribution</h2>
              <p>Employees grouped by operational pod</p>
            </div>
            <span className="subtle-tag">LIVE DATA</span>
          </div>

          <div className="chart-wrap">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 12, right: 12, left: -20, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#253248"
                  vertical={false}
                />
                <XAxis
                  dataKey="pod"
                  stroke="#8290a6"
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  stroke="#8290a6"
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: "#111c2e",
                    border: "1px solid #2b3a52",
                    borderRadius: 10,
                    color: "#fff"
                  }}
                />
                <Bar
                  dataKey="employees"
                  fill="#648cf5"
                  radius={[5, 5, 0, 0]}
                  barSize={34}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="panel health-panel">
          <div className="panel-title">
            <div>
              <h2>Roster health</h2>
              <p>Latest schedule validation</p>
            </div>
            <ShieldCheck size={19} className="muted-icon" />
          </div>

          <div className="health-score">
            <div className="score-ring">
              <strong>
                {roster ? coverage : "—"}
                <small>{roster ? "%" : ""}</small>
              </strong>
            </div>

            <div>
              <strong>
                {roster
                  ? conflicts.length
                    ? "Needs attention"
                    : "Looking good"
                  : "Not generated"}
              </strong>

              <span>
                {roster
                  ? `${conflicts.length} coverage issue(s) detected`
                  : "Generate a monthly roster to validate coverage."}
              </span>
            </div>
          </div>

          <div className="health-footer">
            <span>Latest roster</span>
            <strong>
              {roster
                ? `${monthName(roster.month)} ${roster.year}`
                : "No roster yet"}
            </strong>
          </div>

          <button
            className="button secondary full"
            onClick={() => onGo("Monthly Roster")}
          >
            Open monthly roster <ArrowUpRight size={15} />
          </button>
        </section>
      </div>

      <section className="panel quick-panel">
        <div className="panel-title">
          <div>
            <h2>Quick actions</h2>
            <p>Common workforce management tasks</p>
          </div>
        </div>

        <div className="quick-actions">
          <button onClick={() => onGo("Employees")}>
            <Users />
            <span>
              <b>Manage employees</b>
              <small>View and add team members</small>
            </span>
            <ArrowUpRight />
          </button>

          <button onClick={() => onGo("Brands & Processes")}>
            <Building2 />
            <span>
              <b>Manage brands</b>
              <small>Configure client processes</small>
            </span>
            <ArrowUpRight />
          </button>

          <button onClick={() => onGo("Monthly Roster")}>
            <CalendarDays />
            <span>
              <b>Plan monthly roster</b>
              <small>Generate and validate schedules</small>
            </span>
            <ArrowUpRight />
          </button>
        </div>
      </section>
    </>
  );
}

function Stat({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${color}`}>
        <Icon size={19} />
      </div>
      <span className="stat-label">{label}</span>
      <strong>{value}</strong>
      <small>{sub}</small>
    </div>
  );
}

// BRAND / PROCESS ASSIGNMENT EDITOR
function AssignmentEditor({ brands, assignments, onToggle }) {
  const activeBrands = (brands || []).filter(brand => brand.active !== false);

  return (
    <div className="assignment-editor">
      <div className="assignment-editor-heading">
        <strong>Brand and process assignments</strong>
        <span>Select every process this employee can handle.</span>
      </div>

      {!activeBrands.length ? (
        <div className="form-note">
          Add an active brand and its processes in Brands & Processes first.
        </div>
      ) : (
        <div className="assignment-brand-list">
          {activeBrands.map(brand => {
            const selectedAssignment = (assignments || []).find(
              assignment => String(assignment.brand?._id || assignment.brand) === String(brand._id)
            );
            const processes = Array.isArray(brand.processes) ? brand.processes : [];

            return (
              <section className="assignment-brand" key={brand._id}>
                <div className="assignment-brand-name">{brand.name}</div>
                {processes.length ? (
                  <div className="assignment-process-grid">
                    {processes.map((process, index) => {
                      const processName = typeof process === "string" ? process : process.name;
                      if (!processName) return null;
                      const checked = (selectedAssignment?.processes || []).includes(processName);

                      return (
                        <label className="assignment-process-option" key={`${brand._id}-${processName}-${index}`}>
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={event => onToggle(brand._id, processName, event.target.checked)}
                          />
                          <span>{processName}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <small className="muted-text">No processes configured for this brand.</small>
                )}
              </section>
            );
          })}
        </div>
      )}
      <div className="form-note">
        Only selected brand/process combinations will be used when generating this employee's roster.
      </div>
    </div>
  );
}

// Resolve a brand name whether the assignment brand is populated or an ID.
function brandsNameFromAssignments(brandValue, brands = []) {
  const brandId = String(brandValue?._id || brandValue || "");
  return brands.find(brand => String(brand._id) === brandId)?.name || "Brand";
}

// EMPLOYEE TABLE
function EmployeeTable({ employees, brands, onEdit, onDelete, busy }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>EMPLOYEE</th>
            <th>EMAIL</th>
            <th>POD</th>
            <th>ROLE</th>
            <th>BRAND ASSIGNMENTS</th>
            <th>WEEKLY OFF</th>
            <th>STATUS</th>
            <th>ACTION</th>
          </tr>
        </thead>

        <tbody>
          {employees.map(e => (
            <tr key={e._id}>
              <td>
                <div className="person-cell">
                  <div className="avatar">
                    {e.name
                      .split(" ")
                      .map(x => x[0])
                      .slice(0, 2)
                      .join("")}
                  </div>
                  <strong>{e.name}</strong>
                </div>
              </td>

              <td>{e.email}</td>

              <td>
                <span className="tag blue">{e.pod}</span>
              </td>

              <td>{e.role || "—"}</td>

              <td>
                <div className="employee-assignment-list">
                  {(e.assignments || []).length ? (
                    e.assignments.map((assignment, index) => {
                      const brandName = assignment.brand?.name ||
                        brandsNameFromAssignments(assignment.brand, brands);
                      return (
                        <div className="employee-assignment-item" key={`${e._id}-${index}`}>
                          <strong>{brandName}</strong>
                          <small>{(assignment.processes || []).join(", ") || "No processes selected"}</small>
                        </div>
                      );
                    })
                  ) : (
                    <span className="muted-text">Not assigned</span>
                  )}
                </div>
              </td>

              <td>
                {(e.weeklyOffs || []).map(dayName).join(", ") || "Not set"}
              </td>

              <td>
                <span className="status-dot">
                  <i /> Active
                </span>
              </td>

              <td>
                <div className="employee-actions">
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => onEdit(e)}
                    disabled={busy}
                  >
                    Edit
                  </button>

                  <button
                    type="button"
                    className="button danger"
                    onClick={() => onDelete(e)}
                    disabled={busy}
                  >
                    Delete
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {!employees.length && (
        <div className="empty-state">
          No employees match your search.
        </div>
      )}
    </div>
  );
}

// MONTHLY ROSTER

function RosterView({
  month,
  year,
  setMonth,
  setYear,
  roster,
  people,
  days,
  dayEntry,
  changeStatus,
  busy,
  employees,
  brands,
  onResolveCoverageIssue
}) {
  const [viewMode, setViewMode] = useState("company");
  const [selectedPod, setSelectedPod] = useState("All");
  const [selectedBrandId, setSelectedBrandId] = useState("");
  const [selectedProcess, setSelectedProcess] = useState("");
  const [selectedEmployeeId, setSelectedEmployeeId] = useState("");
  const [openStatusCell, setOpenStatusCell] = useState(null);
  const [selectedConflict, setSelectedConflict] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState("");

  const activeBrands = (brands || []).filter(brand => brand.active !== false);
  const selectedBrand = activeBrands.find(
    brand => String(brand._id) === String(selectedBrandId)
  ) || activeBrands[0] || null;
  const processList = selectedBrand?.processes || [];
  const processNames = processList.map(process =>
    typeof process === "string" ? process : process.name
  ).filter(Boolean);

  function openResolveModal(conflict) {
    setSelectedConflict(conflict);
    setSelectedEmployee("");
  }

  function closeResolveModal() {
    setSelectedConflict(null);
    setSelectedEmployee("");
  }

  const conflictBrand = selectedConflict
    ? brands.find(brand => selectedConflict.brand
        ? String(brand._id) === String(selectedConflict.brand?._id || selectedConflict.brand)
        : brand.name === selectedConflict.brandName)
    : null;

  const conflictProcess = conflictBrand
    ? (conflictBrand.processes || []).find(process =>
        (typeof process === "string" ? process : process.name) === selectedConflict?.processName)
    : null;

  const selectedWeekday = selectedConflict
    ? new Date(`${selectedConflict.date}T00:00:00.000Z`).getUTCDay()
    : null;

  const availableEmployees = selectedConflict && conflictProcess
    ? employees.filter(employee => {
        if (employee.active === false) return false;
        if ((employee.weeklyOffs || []).some(day => Number(day) === selectedWeekday)) return false;
        if ((employee.leaves || []).some(leave =>
          leave.date === selectedConflict.date && leave.status === "APPROVED")) return false;

        const entry = roster?.entries?.find(item =>
          item.date === selectedConflict.date &&
          String(item.employee?._id || item.employee) === String(employee._id)
        );
        if (!entry) return false;

        const holidaysOff = typeof conflictProcess === "string"
          ? true
          : conflictProcess.holidaysOff === true;
        const statusAllowsWork = entry.status === "WORKING" ||
          (entry.status === "PUBLIC_HOLIDAY" && !holidaysOff);
        if (!statusAllowsWork || (entry.assignments || []).length > 0) return false;

        return !(roster?.manualAssignments || []).some(assignment =>
          assignment.date === selectedConflict.date &&
          String(assignment.employee?._id || assignment.employee) === String(employee._id)
        );
      })
    : [];

  async function submitResolution(e) {
    e.preventDefault();
    if (!selectedConflict || !selectedEmployee || !conflictBrand) return;

    const success = await onResolveCoverageIssue({
      date: selectedConflict.date,
      employeeId: selectedEmployee,
      brandName: conflictBrand.name,
      processName: selectedConflict.processName
    });
    if (success) closeResolveModal();
  }

  const podNames = [...new Set((employees || []).map(employee => employee.pod || "General"))].sort();
  const employeeOptions = (employees || []).filter(employee => employee.active !== false);
  const visiblePeople = people.filter(person => {
    const id = String(person?._id || person);
    if (viewMode === "pod") return selectedPod === "All" || (person?.pod || "General") === selectedPod;
    if (viewMode === "employee") return Boolean(selectedEmployeeId) && id === String(selectedEmployeeId);
    return true;
  });

  const getEmployeeAssignment = (employee, brand, processName) => {
    const assignment = (employee?.assignments || []).find(item =>
      String(item.brand?._id || item.brand) === String(brand?._id)
    );
    return (assignment?.processes || []).includes(processName);
  };

  const getDailyProcessAssignments = (date, brand, processName) => {
    const matching = (roster?.entries || []).filter(entry => entry.date === date).flatMap(entry => {
      const employee = entry.employee && typeof entry.employee === "object"
        ? entry.employee
        : employees.find(item => String(item._id) === String(entry.employee));
      return (entry.assignments || []).filter(assignment => {
        const assignmentBrand = assignment.brandName || assignment.brand?.name || assignment.brand;
        const assignmentProcess = assignment.processName || assignment.process?.name || assignment.process;
        return String(assignmentBrand) === String(brand?.name) && String(assignmentProcess) === String(processName);
      }).map(assignment => ({ employee, assignment, entry }));
    });
    return matching;
  };

  const renderStatusGrid = (rows) => (
    <div className="table-scroll roster-scroll">
      <table className="roster-table">
        <thead>
          <tr>
            <th
              className="sticky-col"
              style={{ position: "sticky", top: 0, left: 0, zIndex: 8, background: "#111827" }}
            >
              EMPLOYEE
            </th>
            {days.map(date => (
              <th
                key={date}
                style={{ position: "sticky", top: 0, zIndex: 6, background: "#111827" }}
              >
                {Number(date.slice(-2))}
                <small>{dayName(new Date(`${date}T00:00:00`).getDay(), true)}</small>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(person => (
            <tr key={person?._id || person}>
              <td
                className="sticky-col"
                style={{ position: "sticky", left: 0, zIndex: 4, background: "#111827" }}
              >
                <div className="roster-person">
                  <strong>{person?.name || "Employee"}</strong>
                  <small>{person?.pod || ""}</small>
                </div>
              </td>
              {days.map(date => {
                const entry = dayEntry(person, date);
                return (
                  <td key={date} style={{ position: "relative", minWidth: 58 }}>
                    {(() => {
                      const statusOptions = [
                        { value: "WORKING", label: "Working", short: "W" },
                        { value: "WEEKLY_OFF", label: "Weekly Off", short: "O" },
                        { value: "LEAVE", label: "Leave", short: "L" },
                        { value: "COMP_OFF", label: "Comp-Off", short: "C" },
                        { value: "PUBLIC_HOLIDAY", label: "Public Holiday", short: "PH" }
                      ];
                      const cellKey = `${String(person?._id || person)}-${date}`;
                      const current = statusOptions.find(option => option.value === entry?.status);
                      const isOpen = openStatusCell === cellKey;
                      return (
                        <div style={{ position: "relative", display: "inline-block" }}>
                          <button
                            type="button"
                            disabled={!entry || busy || viewMode === "brand" || viewMode === "process"}
                            title={entry?.holidayName || current?.label || "Change status"}
                            className={`roster-status ${entry?.status?.toLowerCase() || ""}`}
                            onClick={() => setOpenStatusCell(isOpen ? null : cellKey)}
                            style={{ cursor: entry && !busy ? "pointer" : "not-allowed", minWidth: 42 }}
                          >
                            {current?.short || "—"} <span aria-hidden="true">▾</span>
                          </button>
                          {isOpen && entry && (
                            <div style={{
                              position: "absolute", top: "calc(100% + 5px)", left: "50%", transform: "translateX(-50%)",
                              zIndex: 50, minWidth: 138, padding: 5, borderRadius: 8,
                              background: "#172033", border: "1px solid #3b465d",
                              boxShadow: "0 8px 24px rgba(0,0,0,.35)", display: "grid", gap: 3
                            }}>
                              {statusOptions.map(option => (
                                <button
                                  key={option.value}
                                  type="button"
                                  disabled={busy}
                                  onClick={() => {
                                    setOpenStatusCell(null);
                                    if (option.value !== entry.status) changeStatus(entry, option.value);
                                  }}
                                  style={{
                                    border: 0, borderRadius: 5, padding: "7px 9px", textAlign: "left",
                                    color: option.value === entry.status ? "#fff" : "#d5dbea",
                                    background: option.value === entry.status ? "#394967" : "transparent",
                                    cursor: "pointer", fontSize: 12, fontWeight: option.value === entry.status ? 700 : 500
                                  }}
                                >
                                  {option.label}{option.value === entry.status ? "  ✓" : ""}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <div className="empty-state">No employees found for this selection.</div>}
    </div>
  );

  return (
    <>
      <section className="panel roster-panel">
        <div className="roster-controls">
          <div>
            <h2>Monthly Team Schedule</h2>
            <p>Review schedules by company, pod, brand, process or employee.</p>
          </div>
          <div className="date-controls">
            <select value={month} onChange={event => setMonth(Number(event.target.value))}>
              {Array.from({ length: 12 }, (_, index) => (
                <option value={index + 1} key={index}>{monthName(index + 1)}</option>
              ))}
            </select>
            <input type="number" value={year} onChange={event => setYear(Number(event.target.value))} />
          </div>
        </div>

        <div className="roster-view-toolbar" style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", margin: "18px 0" }}>
          <label style={{ minWidth: 190 }}>
            Roster view
            <select value={viewMode} onChange={event => setViewMode(event.target.value)}>
              <option value="company">Company-wide</option>
              <option value="pod">Pod-wise</option>
              <option value="brand">Brand-wise</option>
              <option value="process">Process-wise</option>
              <option value="employee">Employee-wise</option>
            </select>
          </label>
          {viewMode === "pod" && (
            <label style={{ minWidth: 180 }}>Select pod
              <select value={selectedPod} onChange={event => setSelectedPod(event.target.value)}>
                <option value="All">All pods</option>
                {podNames.map(pod => <option key={pod} value={pod}>{pod}</option>)}
              </select>
            </label>
          )}
          {(viewMode === "brand" || viewMode === "process") && (
            <label style={{ minWidth: 200 }}>Select brand
              <select value={selectedBrand?._id || ""} onChange={event => {
                setSelectedBrandId(event.target.value);
                setSelectedProcess("");
              }}>
                {activeBrands.map(brand => <option key={brand._id} value={brand._id}>{brand.name}</option>)}
              </select>
            </label>
          )}
          {viewMode === "process" && (
            <label style={{ minWidth: 200 }}>Select process
              <select value={selectedProcess || processNames[0] || ""} onChange={event => setSelectedProcess(event.target.value)}>
                {processNames.map(name => <option key={name} value={name}>{name}</option>)}
              </select>
            </label>
          )}
          {viewMode === "employee" && (
            <label style={{ minWidth: 220 }}>Select employee
              <select value={selectedEmployeeId} onChange={event => setSelectedEmployeeId(event.target.value)}>
                <option value="">Select an employee</option>
                {employeeOptions.map(employee => <option key={employee._id} value={employee._id}>{employee.name}</option>)}
              </select>
            </label>
          )}
        </div>

        {!roster ? (
          <div className="empty-state large">
            <CalendarDays size={34} />
            <h3>No roster generated yet</h3>
            <p>Select a month and generate a roster to see the team schedule.</p>
          </div>
        ) : (
          <>
            <div className="roster-summary">
              <span><i className="legend working" /> Working</span>
              <span><i className="legend off" /> Weekly off</span>
              <span><i className="legend leave" /> Leave</span>
              <span><i className="legend comp" /> Comp-off</span>
              <span><span className="tag blue">PH</span> Public holiday</span>
              <span className="roster-month">{monthName(roster.month)} {roster.year}</span>
            </div>

            {(viewMode === "company" || viewMode === "pod" || viewMode === "employee") && (
              <>
                {viewMode === "pod" && <div className="form-note">Pod: {selectedPod === "All" ? "All pods" : selectedPod}</div>}
                {viewMode === "employee" && !selectedEmployeeId && <div className="form-note">Select an employee to display their individual monthly schedule.</div>}
                {renderStatusGrid(visiblePeople)}
              </>
            )}

            {(viewMode === "brand" || viewMode === "process") && (
              <div className="table-scroll">
                {!selectedBrand ? <div className="empty-state">No active brands available.</div> : (
                  <>
                    <div className="panel-title" style={{ marginBottom: 14 }}>
                      <div>
                        <h2>{selectedBrand.name}{viewMode === "process" ? ` · ${selectedProcess || processNames[0] || "Process"}` : " · Brand coverage"}</h2>
                        <p>Assigned employees and daily roster coverage for this selection.</p>
                      </div>
                      <span className="tag blue">{selectedBrand.pod || "General"} pod</span>
                    </div>
                    <table>
                      <thead><tr><th>DATE</th><th>DAY</th><th>PROCESS</th><th>REQUIRED</th><th>ASSIGNED</th><th>QUALIFIED EMPLOYEES</th><th>COVERAGE</th></tr></thead>
                      <tbody>
                        {days.flatMap(date => (viewMode === "process" ? [selectedProcess || processNames[0]].filter(Boolean) : processNames).map(processName => {
                          const processConfig = processList.find(item => (typeof item === "string" ? item : item.name) === processName);
                          const weekday = new Date(`${date}T00:00:00`).getDay();
                          const operates = typeof processConfig === "string" ? true : (processConfig?.operatesOn || []).map(Number).includes(weekday);
                          const required = typeof processConfig === "string" ? 1 : Number(processConfig?.minStaff || 1);
                          const assigned = getDailyProcessAssignments(date, selectedBrand, processName);
                          const qualified = employees.filter(employee => getEmployeeAssignment(employee, selectedBrand, processName));
                          const covered = !operates || assigned.length >= required;
                          return (
                            <tr key={`${date}-${processName}`}>
                              <td>{date}</td><td>{dayName(weekday, true)}</td><td>{processName}</td>
                              <td>{operates ? required : "Closed"}</td>
                              <td>{operates ? assigned.length : "—"}</td>
                              <td>{qualified.map(employee => employee.name).join(", ") || "None"}</td>
                              <td><span className={`tag ${!operates || covered ? "green" : "red"}`}>{!operates ? "Not operating" : covered ? "Covered" : "Gap"}</span></td>
                            </tr>
                          );
                        }))}
                      </tbody>
                    </table>
                    <div className="form-note" style={{ marginTop: 12 }}>Brand/process views are read-only. Edit employee status in Company-wide, Pod-wise or Employee-wise view. Daily assigned counts use the assignments saved in the generated roster.</div>
                  </>
                )}
              </div>
            )}

            <div className="conflict-section">
              <div className="panel-title">
                <div><h2>Coverage validation</h2><p>Click a coverage issue to assign an available employee.</p></div>
                <span className={`tag ${roster.conflicts?.length ? "red" : "green"}`}>{roster.conflicts?.length || 0} issue(s)</span>
              </div>
              {roster.conflicts?.length ? roster.conflicts.map((conflict, index) => (
                <div className="conflict-row" key={`${conflict.date}-${conflict.brandName}-${conflict.processName}-${index}`} role="button" tabIndex={0}
                  onClick={() => openResolveModal(conflict)}
                  onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openResolveModal(conflict); } }}
                  style={{ cursor: "pointer" }}>
                  <AlertTriangle size={17} />
                  <div><strong>{conflict.brandName} · {conflict.processName}</strong><span>{conflict.message}</span><small>Click to resolve this issue</small></div>
                  <small>{conflict.date}</small>
                </div>
              )) : (
                <div className="success-empty"><CheckCircle2 />All configured process coverage requirements are satisfied.</div>
              )}
            </div>
          </>
        )}
      </section>

      {selectedConflict && (
        <div className="modal-backdrop" onClick={closeResolveModal}>
          <div className="modal" onClick={event => event.stopPropagation()}>
            <div className="modal-head">
              <div><h2>Resolve coverage issue</h2><p>Select an employee who is free on this exact date. Weekly offs and approved leave are excluded.</p></div>
              <button type="button" className="icon-button" onClick={closeResolveModal}><X size={18} /></button>
            </div>
            <div className="form-grid">
              <div className="form-note">
                <strong>Brand:</strong> {selectedConflict.brandName}<br />
                <strong>Process:</strong> {selectedConflict.processName}<br />
                <strong>Date:</strong> {selectedConflict.date}<br />
                <strong>Required employees:</strong> {selectedConflict.required}<br />
                <strong>Currently available:</strong> {selectedConflict.available}
              </div>
              <label>Select employee
                <select required value={selectedEmployee} onChange={event => setSelectedEmployee(event.target.value)} disabled={busy || !availableEmployees.length}>
                  <option value="">Choose an employee</option>
                  {availableEmployees.map(employee => <option key={employee._id} value={employee._id}>{employee.name} · {employee.pod || "General"}</option>)}
                </select>
              </label>
              {!conflictBrand && <div className="alert error">Could not identify the brand for this issue. Check the saved roster data.</div>}
              {!availableEmployees.length && <div className="alert error">No eligible employee is free on this date. Weekly offs, approved leave and existing assignments are excluded.</div>}
              <div className="form-note">If the selected employee is not already qualified for this process, the backend will add the qualification to their employee profile.</div>
              <div className="employee-actions">
                <button type="button" className="button secondary" onClick={closeResolveModal} disabled={busy}>Cancel</button>
                <button type="button" className="button primary" onClick={submitResolution} disabled={busy || !selectedEmployee || !conflictBrand || !availableEmployees.length}>{busy ? "Resolving..." : "Resolve issue"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// LEAVE MANAGEMENT
function LeaveView({ employees, onUpdateLeaveStatus, busy }) {
  const leaves = employees
    .flatMap(employee =>
      (employee.leaves || []).map((leave, leaveIndex) => ({
        ...leave,
        employee: employee.name,
        employeeId: employee._id,
        leaveIndex
      }))
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const pending = leaves.filter(l => l.status === "PENDING").length;
  const approved = leaves.filter(l => l.status === "APPROVED").length;
  const rejected = leaves.filter(l => l.status === "REJECTED").length;

  return (
    <section className="panel">
      <div className="panel-toolbar">
        <div>
          <h2>Leave Management</h2>
          <p>Manage employee leave requests and approvals</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <span>Pending</span>
          <strong>{pending}</strong>
        </div>

        <div className="stat-card">
          <span>Approved</span>
          <strong>{approved}</strong>
        </div>

        <div className="stat-card">
          <span>Rejected</span>
          <strong>{rejected}</strong>
        </div>
      </div>

      {leaves.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>EMPLOYEE</th>
                <th>DATE</th>
                <th>TYPE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {leaves.map((leave) => (
                <tr key={`${leave.employeeId}-${leave.leaveIndex}`}>
                  <td>{leave.employee}</td>
                  <td>{leave.date}</td>

                  <td>
                    {leave.type === "COMP_OFF"
                      ? "Comp-off"
                      : "Planned leave"}
                  </td>

                  <td>
                    <span
                      className={`tag ${
                        leave.status === "APPROVED"
                          ? "green"
                          : leave.status === "REJECTED"
                          ? "red"
                          : "orange"
                      }`}
                    >
                      {leave.status}
                    </span>
                  </td>

                  <td>
                    {leave.status === "PENDING" ? (
                      <div className="action-buttons">
                        <button
                          className="button primary"
                          disabled={busy}
                          onClick={() =>
                            onUpdateLeaveStatus(
                              leave.employeeId,
                              leave.leaveIndex,
                              "APPROVED"
                            )
                          }
                        >
                          Approve
                        </button>

                        <button
                          className="button"
                          disabled={busy}
                          onClick={() =>
                            onUpdateLeaveStatus(
                              leave.employeeId,
                              leave.leaveIndex,
                              "REJECTED"
                            )
                          }
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          No leave records yet. Use "Add leave" to create one.
        </div>
      )}
    </section>
  );
}


function HolidayView({
  holidays,
  holidayForm,
  setHolidayForm,
  editingHoliday,
  onSaveHoliday,
  onEditHoliday,
  onDeleteHoliday,
  onCancelEdit,
  busy
}) {
  const sortedHolidays = [...holidays].sort(
    (a, b) => a.date.localeCompare(b.date)
  );

  return (
    <section className="panel">
      <div className="panel-toolbar">
        <div>
          <h2>Public holiday calendar</h2>
          <p>
            {holidays.length} public holiday(s) configured.
            Manage organization-wide holidays.
          </p>
        </div>
      </div>

      <form
        onSubmit={onSaveHoliday}
        className="form-grid"
        style={{ maxWidth: 650, marginBottom: 30 }}
      >
        <h3 style={{ gridColumn: "1 / -1" }}>
          {editingHoliday ? "Edit public holiday" : "Add public holiday"}
        </h3>

        <label>
          Holiday name
          <input
            required
            minLength="2"
            maxLength="100"
            placeholder="Example: Republic Day"
            value={holidayForm.name}
            onChange={e =>
              setHolidayForm(current => ({
                ...current,
                name: e.target.value
              }))
            }
          />
        </label>

        <label>
          Holiday date
          <input
            type="date"
            value={holidayForm.date}
            onChange={e =>
              setHolidayForm({
                ...holidayForm,
                date: e.target.value
              })
            }
            required
          />  
        </label>

        <label style={{ gridColumn: "1 / -1" }}>
          Description (optional)
          <textarea
            rows="3"
            placeholder="Enter holiday details..."
            value={holidayForm.description}
            onChange={e =>
              setHolidayForm(current => ({
                ...current,
                description: e.target.value
              }))
            }
          />
        </label>

        <div
          style={{
            display: "flex",
            gap: 10,
            gridColumn: "1 / -1",
            flexWrap: "wrap"
          }}
        >
          <button
            type="submit"
            className="button primary"
            disabled={busy}
          >
            <Plus size={15} />
            {busy
              ? "Saving..."
              : editingHoliday
              ? "Update holiday"
              : "Save holiday"}
          </button>

          {editingHoliday && (
            <button
              type="button"
              className="button secondary"
              onClick={onCancelEdit}
              disabled={busy}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="panel-toolbar">
        <div>
          <h2>Saved holidays</h2>
          <p>All registered public holidays</p>
        </div>
      </div>

      {sortedHolidays.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>HOLIDAY NAME</th>
                <th>DATE</th>
                <th>DESCRIPTION</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {sortedHolidays.map(holiday => (
                <tr key={holiday._id}>
                  <td>
                    <strong>{holiday.name}</strong>
                  </td>

                  <td>
                    {new Date(`${holiday.date}T00:00:00`).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric"
                    })}
                  </td>

                  <td>{holiday.description || "—"}</td>

                  <td>
                    <div className="employee-actions">
                      <button
                        type="button"
                        className="button secondary"
                        onClick={() => onEditHoliday(holiday)}
                        disabled={busy}
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        className="button danger"
                        onClick={() => onDeleteHoliday(holiday)}
                        disabled={busy}
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          No public holidays added yet. Use the form above to add one.
        </div>
      )}
    </section>
  );
}


// HELPERS
function pageDescription(page) {
  return {
    Home:
      "A real-time view of your workforce, client coverage and scheduling activity.",
    Employees:
      "Manage employee profiles, operational pods and working preferences.",
    "Brands & Processes":
      "Configure client operating calendars and process-level staffing rules.",
    "Monthly Roster":
      "Generate, inspect and validate monthly schedules across your organization.",
    "Leave Management":
      "Track planned leaves and comp-offs that affect roster availability.",

    "Public Holidays":
      "Manage organization-wide public holidays and dates."
  }[page];
}

function monthName(m) {
  return new Date(2000, m - 1, 1).toLocaleString("en", {
    month: "long"
  });
}

function dayName(n, short = false) {
  return (
    short
      ? ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
      : [
          "Sunday",
          "Monday",
          "Tuesday",
          "Wednesday",
          "Thursday",
          "Friday",
          "Saturday"
        ]
  )[n] || "—";
}

export default App;
