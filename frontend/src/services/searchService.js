import api from "./api.js";

export const searchService = {
  global: (q) => api.get(`/search?q=${encodeURIComponent(q)}`).then((r) => r.data),
};
