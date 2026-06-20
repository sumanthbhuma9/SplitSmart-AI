import api from "./api.js";

export const authService = {
  register: (payload) => api.post("/auth/register", payload).then((r) => r.data),
  login: (payload) => api.post("/auth/login", payload).then((r) => r.data),
  logout: (payload) => api.post("/auth/logout", payload).then((r) => r.data),
  profile: () => api.get("/auth/profile").then((r) => r.data),
  forgotPassword: (payload) => api.post("/auth/forgot-password", payload).then((r) => r.data),
  resetPassword: (payload) => api.post("/auth/reset-password", payload).then((r) => r.data),
  updateProfile: (payload) => api.put("/auth/profile", payload).then((r) => r.data),
  refreshToken: (payload) => api.post("/auth/refresh-token", payload).then((r) => r.data),
  requestAccountDeletion: () => api.post("/auth/request-delete-account").then((r) => r.data),
  confirmAccountDeletion: (token) => api.delete("/auth/delete-account", { data: { token } }).then((r) => r.data),
};
