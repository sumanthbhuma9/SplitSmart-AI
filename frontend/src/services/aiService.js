import api from "./api.js";

export const aiService = {
  categorize: (description) =>
    api.post("/ai/categorize", { description }).then((r) => r.data),
  scanReceipt: (image, mimeType = "image/jpeg") =>
    api.post("/ai/scan-receipt", { image, mimeType }).then((r) => r.data),
  insights: () => api.get("/ai/insights").then((r) => r.data),
  predict: () => api.get("/ai/predict").then((r) => r.data),
  chat: (message, history = []) =>
    api.post("/ai/chat", { message, history }).then((r) => r.data),
};
