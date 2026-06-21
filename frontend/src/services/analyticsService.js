import api from "./api.js";

export const analyticsService = {
  monthlyReport: (year, month) =>
    api.get(`/analytics/monthly/${year}/${month}`).then((r) => r.data),
  categoryTrends: (months = 6) =>
    api.get("/analytics/category-trends", { params: { months } }).then((r) => r.data),
  spendingTrends: (months = 12) =>
    api.get("/analytics/spending-trends", { params: { months } }).then((r) => r.data),
};


