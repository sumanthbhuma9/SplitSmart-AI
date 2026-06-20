import api from "./api.js";

export const groupService = {
  list: () => api.get("/groups").then((r) => r.data),
  create: (payload) => api.post("/groups", payload).then((r) => r.data),
  get: (id) => api.get(`/groups/${id}`).then((r) => r.data),
  addMember: (id, payload) =>
    api.post(`/groups/${id}/add-member`, payload).then((r) => r.data),
  delete: (id) => api.delete(`/groups/${id}`).then((r) => r.data),
};
