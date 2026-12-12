
import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
  headers: {
    "Content-Type": "application/json"
  }
});

// ================= EMPLOYEE CRUD =================

export const getEmployees = () =>
  api.get("/employees").then(response => response.data);

export const addEmployee = payload =>
  api.post("/employees", payload).then(response => response.data);

export const updateEmployee = (id, payload) =>
  api.put(`/employees/${id}`, payload).then(response => response.data);

export const deleteEmployee = id =>
  api.delete(`/employees/${id}`).then(response => response.data);

// ================= BRAND CRUD =================

export const getBrands = () =>
  api.get("/brands").then(response => response.data);

export const addBrand = payload =>
  api.post("/brands", payload).then(response => response.data);

export const updateBrand = (id, payload) =>
  api.put(`/brands/${id}`, payload).then(response => response.data);

export const deleteBrand = id =>
  api.delete(`/brands/${id}`).then(response => response.data);

// ================= ROSTER =================

export const getLatestRoster = () =>
  api.get("/rosters/latest").then(response => response.data);

export const getRosterByMonth = (month, year) =>
  api.get(`/rosters/${year}/${month}`)
    .then(response => response.data)
    .catch(error => {
      if (error.response?.status === 404) {
        return null;
      }
      throw error;
    });

export const generateRoster = (month, year) =>
  api.post("/rosters/generate", { month, year }).then(response => response.data);


export const updateEntry = payload =>
  api.patch("/rosters/entry", payload).then(response => response.data);

// ================= LEAVE =================

export const addLeave = (id, payload) =>
  api.post(`/employees/${id}/leaves`, payload).then(response => response.data);

export const updateLeaveStatus = (employeeId, leaveIndex, status) =>
  api.patch(
    `/employees/${employeeId}/leaves/${leaveIndex}`,
    { status }
  ).then(response => response.data);

// ================= PUBLIC HOLIDAYS =================

export const getHolidays = () =>
  api.get("/holidays").then(response => response.data);

export const addHoliday = payload =>
  api.post("/holidays", payload).then(response => response.data);

export const updateHoliday = (id, payload) =>
  api.put(`/holidays/${id}`, payload).then(response => response.data);

export const deleteHoliday = id =>
  api.delete(`/holidays/${id}`).then(response => response.data);

// ================= RESOLVE ROSTER COVERAGE =================

export const resolveRosterConflict = payload =>
  api.post("/rosters/resolve-conflict", payload)
    .then(response => response.data);
