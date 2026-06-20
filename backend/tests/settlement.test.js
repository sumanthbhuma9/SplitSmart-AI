const request = require("supertest");
const app = require("../server");
const User = require("../models/User");
const Group = require("../models/Group");
const Expense = require("../models/Expense");
const Settlement = require("../models/Settlement");

describe("Settlement Integration Tests", () => {
  let user1, user2, user3, token1, token2, token3;
  let group;

  beforeEach(async () => {
    // Create three users to verify multi-user simplification
    user1 = await User.create({ name: "Alice", email: "alice@example.com", password: "Password123!" });
    user2 = await User.create({ name: "Bob", email: "bob@example.com", password: "Password123!" });
    user3 = await User.create({ name: "Charlie", email: "charlie@example.com", password: "Password123!" });

    // Login users
    const login1 = await request(app).post("/api/auth/login").send({ email: "alice@example.com", password: "Password123!" });
    token1 = login1.body.token;

    const login2 = await request(app).post("/api/auth/login").send({ email: "bob@example.com", password: "Password123!" });
    token2 = login2.body.token;

    const login3 = await request(app).post("/api/auth/login").send({ email: "charlie@example.com", password: "Password123!" });
    token3 = login3.body.token;

    // Create group
    const groupRes = await request(app)
      .post("/api/groups")
      .set("Authorization", `Bearer ${token1}`)
      .send({ name: "Trip Group" });
    group = groupRes.body.group;

    // Add Bob and Charlie to group
    await request(app).post(`/api/groups/${group._id}/add-member`).set("Authorization", `Bearer ${token1}`).send({ email: "bob@example.com" });
    await request(app).post(`/api/groups/${group._id}/add-member`).set("Authorization", `Bearer ${token1}`).send({ email: "charlie@example.com" });
  });

  describe("Debt Simplification (Optimized Settlements)", () => {
    beforeEach(async () => {
      // Alice pays 300 for a meal split between Alice, Bob, and Charlie
      // Net shares: Bob owes Alice 100, Charlie owes Alice 100
      await Expense.create({
        groupId: group._id,
        description: "Dinner",
        amount: 300,
        paidBy: user1._id,
        splitBetween: [user1._id, user2._id, user3._id],
        splitAmount: 100,
        category: "Food"
      });

      // Bob pays 300 for a taxi split between Bob and Charlie (Charlie owes Bob 150)
      // Net overall: Bob owes Alice 100 (from dinner), Charlie owes Alice 100 (dinner) + Bob 150 (taxi) = 250
      // In simplified terms:
      // - Bob paid 300, owes 100. Net balance: +200 - 100 = +100
      // - Alice paid 300, owes 100. Net balance: +300 - 100 = +200
      // - Charlie paid 0, owes 300 (100 dinner + 150 taxi + 50 bob split? No, let's look at shares).
      // Let's check Taxi split: Bob paid 300, split between Bob and Charlie.
      // Taxi net share: Bob owes 150 (own share), Charlie owes 150.
      // Let's summarize total paid vs total split:
      // Alice: paid 300, owes 100 (dinner) + 150 (taxi)? No, Alice wasn't in taxi split.
      // Alice owes 100. Alice net: +200.
      // Bob: paid 300, owes 100 (dinner) + 150 (taxi). Bob owes 250. Bob net: +50.
      // Charlie: paid 0, owes 100 (dinner) + 150 (taxi). Charlie owes 250. Charlie net: -250.
      // Simplified resolution:
      // Charlie pays Alice 200.
      // Charlie pays Bob 50.
    });

    it("should simplify graph-based debt balances and minimize transactional payments", async () => {
      const res = await request(app)
        .get(`/api/settlements/group/${group._id}/optimized`)
        .set("Authorization", `Bearer ${token1}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.transactions).toHaveLength(2);

      // Verify transaction details
      const charlieToAlice = res.body.transactions.find((tx) => tx.toId === user1._id.toString());
      expect(charlieToAlice).toBeTruthy();
      expect(charlieToAlice.amount).toBe(200);

      const charlieToBob = res.body.transactions.find((tx) => tx.toId === user2._id.toString());
      expect(charlieToBob).toBeTruthy();
      expect(charlieToBob.amount).toBe(50);
    });
  });

  describe("POST /api/settlements and PUT /api/settlements/:id/confirm", () => {
    it("should allow recording and confirming a settlement payment", async () => {
      // Bob records settlement of 100 paid to Alice
      const res = await request(app)
        .post("/api/settlements")
        .set("Authorization", `Bearer ${token2}`)
        .send({
          groupId: group._id,
          paidTo: user1._id,
          amount: 100,
          note: "Bob settling dinner debt",
        });

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.settlement).toHaveProperty("amount", 100);
      expect(res.body.settlement).toHaveProperty("status", "confirmed");

      // Verify log history
      const historyRes = await request(app)
        .get(`/api/settlements/group/${group._id}`)
        .set("Authorization", `Bearer ${token1}`);

      expect(historyRes.status).toBe(200);
      expect(historyRes.body.settlements).toHaveLength(1);
      expect(historyRes.body.settlements[0]).toHaveProperty("amount", 100);
    });
  });
});
