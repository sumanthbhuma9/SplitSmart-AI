const request = require("supertest");
const app = require("../server");
const User = require("../models/User");
const Group = require("../models/Group");
const Expense = require("../models/Expense");

describe("Expense Integration Tests", () => {
  let user1, user2, token1, token2;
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

    const login2 = await request(app).post("/api/auth/login").send({
      email: "bob@example.com",
      password: "Password123!",
    });
    token2 = login2.body.token;

    // Create group containing Alice & Bob
    const groupRes = await request(app)
      .post("/api/groups")
      .set("Authorization", `Bearer ${token1}`)
      .send({ name: "Testing Flatmates", description: "Running integration tests" });

    group = groupRes.body.group;

    // Add Bob to group
    await request(app)
      .post(`/api/groups/${group._id}/add-member`)
      .set("Authorization", `Bearer ${token1}`)
      .send({ email: "bob@example.com" });
  });

  describe("POST /api/expenses", () => {
    it("should successfully record a new expense split between members", async () => {
      const res = await request(app)
        .post("/api/expenses")
        .set("Authorization", `Bearer ${token1}`)
        .send({
          groupId: group._id,
          amount: 500,
          description: "Swiggy Pizza",
          category: "Food",
          paidBy: user1._id,
          splitBetween: [user1._id, user2._id],
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.expense).toHaveProperty("description", "Swiggy Pizza");
      expect(res.body.expense).toHaveProperty("amount", 500);
      expect(res.body.expense).toHaveProperty("splitAmount", 250); // 500 / 2 members
    });
  });

  describe("GET /api/expenses/group/:groupId", () => {
    beforeEach(async () => {
      // Add a few test expenses
      await Expense.create({
        groupId: group._id,
        description: "Rent Payment",
        amount: 2000,
        category: "Bills",
        paidBy: user1._id,
        splitBetween: [user1._id, user2._id],
        splitAmount: 1000,
      });

      await Expense.create({
        groupId: group._id,
        description: "Uber Cab",
        amount: 300,
        category: "Travel",
        paidBy: user2._id,
        splitBetween: [user1._id, user2._id],
        splitAmount: 150,
      });
    });

    it("should return a paginated list of group expenses", async () => {
      const res = await request(app)
        .get(`/api/expenses/group/${group._id}`)
        .set("Authorization", `Bearer ${token1}`)
        .query({ page: 1, limit: 10 });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.expenses).toHaveLength(2);
      expect(res.body).toHaveProperty("pagination");
      expect(res.body.pagination).toHaveProperty("total", 2);
    });

    it("should filter list items by category query param", async () => {
      const res = await request(app)
        .get(`/api/expenses/group/${group._id}`)
        .set("Authorization", `Bearer ${token1}`)
        .query({ category: "Bills" });

      expect(res.status).toBe(200);
      expect(res.body.expenses).toHaveLength(1);
      expect(res.body.expenses[0]).toHaveProperty("description", "Rent Payment");
    });
  });

  describe("PUT /api/expenses/:expenseId", () => {
    let expense;

    beforeEach(async () => {
      expense = await Expense.create({
        groupId: group._id,
        description: "Cinema ticket",
        amount: 600,
        category: "Entertainment",
        paidBy: user1._id,
        splitBetween: [user1._id, user2._id],
        splitAmount: 300,
      });
    });

    it("should update expense fields and archive changes in edit history", async () => {
      const res = await request(app)
        .put(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${token1}`)
        .send({
          description: "Movie tickets (PVR)",
          amount: 800,
          category: "Entertainment",
          paidBy: user1._id,
          splitBetween: [user1._id, user2._id],
        });

      expect(res.status).toBe(200);
      expect(res.body.expense).toHaveProperty("description", "Movie tickets (PVR)");
      expect(res.body.expense).toHaveProperty("amount", 800);
      expect(res.body.expense).toHaveProperty("splitAmount", 400);

      // Verify edit history length
      expect(res.body.expense.editHistory).toHaveLength(1);
      expect(res.body.expense.editHistory[0].previousValues).toHaveProperty("description", "Cinema ticket");
      expect(res.body.expense.editHistory[0].previousValues).toHaveProperty("amount", 600);
    });
  });

  describe("DELETE /api/expenses/:expenseId", () => {
    let expense;

    beforeEach(async () => {
      expense = await Expense.create({
        groupId: group._id,
        description: "Gas Bill",
        amount: 800,
        category: "Bills",
        paidBy: user2._id,
        splitBetween: [user1._id, user2._id],
        splitAmount: 400,
      });
    });

    it("should soft-delete an expense by setting isDeleted to true", async () => {
      const res = await request(app)
        .delete(`/api/expenses/${expense._id}`)
        .set("Authorization", `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);

      // Verify soft deletion status in database
      const dbExpense = await Expense.findById(expense._id);
      expect(dbExpense.isDeleted).toBe(true);
      expect(dbExpense.deletedBy.toString()).toBe(user1._id.toString());
    });
  });
});
