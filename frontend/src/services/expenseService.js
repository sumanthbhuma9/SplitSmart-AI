import api from "./api.js";

export const expenseService = {
  create: (payload) => api.post("/expenses", payload).then((r) => r.data),
  listByGroup: (groupId, params = {}) =>
    api.get(`/expenses/group/${groupId}`, { params }).then((r) => r.data),
  balances: (groupId) =>
    api.get(`/expenses/group/${groupId}/balances`).then((r) => r.data),
  dashboard: () => api.get("/expenses/dashboard").then((r) => r.data),
  update: (id, payload) => api.put(`/expenses/${id}`, payload).then((r) => r.data),
  delete: (id) => api.delete(`/expenses/${id}`).then((r) => r.data),
  exportCSV: (groupId) => api.get(`/expenses/group/${groupId}/export`, { responseType: 'blob' }).then(r => r.data),
};
