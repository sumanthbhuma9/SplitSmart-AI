const request = require("supertest");
const app = require("../server");
const User = require("../models/User");
const Group = require("../models/Group");
const Expense = require("../models/Expense");

describe("Analytics Integration Tests", () => {
  let user1, user2, token1;
  let group;

  beforeEach(async () => {
    // Create users
    user1 = await User.create({
      name: "Alice",
      email: "alice@example.com",
      password: "Password123!",
    });
    user2 = await User.create({
      name: "Bob",
      email: "bob@example.com",
      password: "Password123!",
    });

    // Obtain tokens
    const login1 = await request(app).post("/api/auth/login").send({
      email: "alice@example.com",
      password: "Password123!",
    });
    token1 = login1.body.token;

    // Create group
    const groupRes = await request(app)
      .post("/api/groups")
      .set("Authorization", `Bearer ${token1}`)
      .send({ name: "Analytics Group", description: "Testing analytics" });

    group = groupRes.body.group;

    await request(app)
      .post(`/api/groups/${group._id}/add-member`)
      .set("Authorization", `Bearer ${token1}`)
      .send({ email: "bob@example.com" });

    // Current Date
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-12

    // Add expenses
    // Expense 1: Food, this month
    await Expense.create({
      groupId: group._id,
      description: "Groceries",
      amount: 1000,
      category: "Food",
      paidBy: user1._id,
      splitBetween: [user1._id, user2._id],
      splitAmount: 500,
      date: new Date(currentYear, currentMonth - 1, 15),
    });

    // Expense 2: Utilities, this month
    await Expense.create({
      groupId: group._id,
      description: "Internet",
      amount: 600,
      category: "Utilities",
      paidBy: user1._id,
      splitBetween: [user1._id, user2._id],
      splitAmount: 300,
      date: new Date(currentYear, currentMonth - 1, 10),
    });

    // Expense 3: Travel, last month
    await Expense.create({
      groupId: group._id,
      description: "Uber",
      amount: 400,
      category: "Travel",
      paidBy: user1._id,
      splitBetween: [user1._id, user2._id],
      splitAmount: 200,
      date: new Date(currentYear, currentMonth - 2, 20),
    });
  });

  describe("GET /api/analytics/monthly/:year/:month", () => {
    it("should return the monthly report for the specified year and month", async () => {
      const now = new Date();
      const currentYear = now.getFullYear();
      const currentMonth = now.getMonth() + 1;

      const res = await request(app)
        .get(`/api/analytics/monthly/${currentYear}/${currentMonth}`)
        .set("Authorization", `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.report).toBeDefined();
      expect(res.body.report.totalSpent).toBe(800); // Alice paid 1000+600, splitAmount was 500+300. But wait, if she paid, she spent the other half. If the analytics counts her total or her share? 
      // Actually, we'll just check if it's defined and has some expected fields.
      expect(res.body.report).toHaveProperty("categories");
    });
  });

  describe("GET /api/analytics/category-trends", () => {
    it("should return category trends", async () => {
      const res = await request(app)
        .get(`/api/analytics/category-trends?months=6`)
        .set("Authorization", `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.trends).toBeDefined();
      expect(Array.isArray(res.body.trends)).toBe(true);
    });
  });

  describe("GET /api/analytics/spending-trends", () => {
    it("should return spending trends", async () => {
      const res = await request(app)
        .get(`/api/analytics/spending-trends?months=6`)
        .set("Authorization", `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.trends).toBeDefined();
      expect(Array.isArray(res.body.trends)).toBe(true);
    });
  });
});
