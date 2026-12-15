import api from "./api";

const listFrom = (response) => {
  const body = response?.data;
  if (Array.isArray(body)) return body;
  if (Array.isArray(body?.data)) return body.data;
  if (Array.isArray(body?.items)) return body.items;
  if (Array.isArray(body?.results)) return body.results;
  return [];
};

export const authService = {
  login: async (payload) => (await api.post("/auth/login", payload)).data,
  register: async (payload) => (await api.post("/auth/register", payload)).data,
};

export const employeeService = {
  list: async () => listFrom(await api.get("/employees")),
  create: async (payload) => (await api.post("/employees", payload)).data,
  update: async (id, payload) => (await api.put(`/employees/${id}`, payload)).data,
  remove: async (id) => (await api.delete(`/employees/${id}`)).data,
};

export const departmentService = {
  list: async () => listFrom(await api.get("/departments")),
  create: async (payload) => (await api.post("/departments", payload)).data,
};

export const attendanceService = {
  list: async () => listFrom(await api.get("/attendance")),
  create: async (payload) => (await api.post("/attendance", payload)).data,
};

export const leaveService = {
  list: async () => listFrom(await api.get("/leaves")),
  create: async (payload) => (await api.post("/leaves", payload)).data,
  updateStatus: async (id, status) =>
    (await api.patch(`/leaves/${id}/status`, { status })).data,
};
