import api from "./api.js";

export const settlementService = {
  create: (payload) => api.post("/settlements", payload).then((r) => r.data),
  confirm: (id) => api.put(`/settlements/${id}/confirm`).then((r) => r.data),
  history: (groupId, params = {}) =>
    api.get(`/settlements/group/${groupId}`, { params }).then((r) => r.data),
  optimized: (groupId) =>
    api.get(`/settlements/group/${groupId}/optimized`).then((r) => r.data),
  report: (groupId) =>
    api.get(`/settlements/group/${groupId}/report`).then((r) => r.data),
};
