const request = require("supertest");
const app = require("../server");
const User = require("../models/User");

describe("Auth Integration Tests", () => {
  const testUser = {
    name: "John Doe",
    email: "john.doe@example.com",
    password: "Password123!",
  };

  describe("POST /api/auth/register", () => {
    it("should successfully register a new user", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send(testUser);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.user).toHaveProperty("name", testUser.name);
      expect(res.body.user).toHaveProperty("email", testUser.email);
      expect(res.body.user).not.toHaveProperty("password");

      // Verify user in database
      const user = await User.findOne({ email: testUser.email });
      expect(user).toBeTruthy();
      expect(user.name).toBe(testUser.name);
    });

    it("should validate input schema (Joi validation check)", async () => {
      const res = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Jo", // Too short (min 3)
          email: "invalid-email", // Invalid format
          password: "123", // Too short
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("success", false);
    });

    it("should reject duplicate emails", async () => {
      // Register first user
      await request(app).post("/api/auth/register").send(testUser);

      // Register same email again
      const res = await request(app)
        .post("/api/auth/register")
        .send({
          name: "Another John",
          email: testUser.email,
          password: "AnotherPassword123!",
        });

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("success", false);
      expect(res.body.message).toContain("Email already registered");
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(app).post("/api/auth/register").send(testUser);
    });

    it("should authenticate valid user credentials", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password,
        });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body).toHaveProperty("token");
      expect(res.body).toHaveProperty("refreshToken");
    });

    it("should reject incorrect passwords", async () => {
      const res = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: "WrongPassword123",
        });

      expect(res.status).toBe(401);
      expect(res.body).toHaveProperty("success", false);
    });
  });

  describe("GET /api/auth/profile", () => {
    let token;

    beforeEach(async () => {
      await request(app).post("/api/auth/register").send(testUser);
      const res = await request(app)
        .post("/api/auth/login")
        .send({
          email: testUser.email,
          password: testUser.password,
        });
      token = res.body.token;
    });

    it("should retrieve profile statistics for authenticated requests", async () => {
      const res = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("success", true);
      expect(res.body.user).toHaveProperty("email", testUser.email);
      expect(res.body).toHaveProperty("stats");
      expect(res.body.stats).toHaveProperty("groupsJoined", 0);
    });

    it("should block unauthenticated requests", async () => {
      const res = await request(app).get("/api/auth/profile");
      expect(res.status).toBe(401);
    });
  });
});
