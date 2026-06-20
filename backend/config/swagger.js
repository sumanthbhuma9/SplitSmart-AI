// config/swagger.js
// OpenAPI 3.0 specification for SplitSmart AI API documentation

const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "SplitSmart AI — Expense Splitter API",
      version: "2.0.0",
      description:
        "A comprehensive MERN stack expense splitting application with AI-powered features including receipt scanning, expense categorization, spending insights, and an AI financial assistant.",
      contact: {
        name: "Sumanth",
      },
    },
    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5001}`,
        description: "Development server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter your JWT access token",
        },
      },
      schemas: {
        User: {
          type: "object",
          properties: {
            id: { type: "string", example: "60d0fe4f5311236168a109ca" },
            name: { type: "string", example: "Sumanth" },
            email: { type: "string", example: "sumanth@example.com" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Group: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string", example: "Goa Trip" },
            description: { type: "string" },
            createdBy: { $ref: "#/components/schemas/User" },
            members: { type: "array", items: { $ref: "#/components/schemas/User" } },
            totalExpenses: { type: "number" },
            balance: { type: "number" },
          },
        },
        Expense: {
          type: "object",
          properties: {
            _id: { type: "string" },
            groupId: { type: "string" },
            paidBy: { $ref: "#/components/schemas/User" },
            amount: { type: "number", example: 1500 },
            description: { type: "string", example: "Dinner at restaurant" },
            category: { type: "string", enum: ["Food", "Travel", "Entertainment", "Shopping", "Bills", "Other"] },
            splitBetween: { type: "array", items: { $ref: "#/components/schemas/User" } },
            splitAmount: { type: "number" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Settlement: {
          type: "object",
          properties: {
            _id: { type: "string" },
            groupId: { type: "string" },
            paidBy: { $ref: "#/components/schemas/User" },
            paidTo: { $ref: "#/components/schemas/User" },
            amount: { type: "number" },
            note: { type: "string" },
            status: { type: "string", enum: ["pending", "confirmed"] },
          },
        },
        Notification: {
          type: "object",
          properties: {
            _id: { type: "string" },
            type: { type: "string" },
            title: { type: "string" },
            message: { type: "string" },
            read: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Error: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
          },
        },
        ValidationError: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Validation failed" },
            errors: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  field: { type: "string" },
                  message: { type: "string" },
                },
              },
            },
          },
        },
      },
    },
    tags: [
      { name: "Auth", description: "Authentication and user management" },
      { name: "Groups", description: "Group CRUD and member management" },
      { name: "Expenses", description: "Expense CRUD, dashboard, and balances" },
      { name: "Settlements", description: "Debt settlement operations" },
      { name: "Notifications", description: "In-app notification system" },
      { name: "Analytics", description: "Spending reports and trends" },
      { name: "AI", description: "AI-powered features (Gemini)" },
      { name: "Search", description: "Global search across expenses" },
    ],
    paths: {
      // ---- AUTH ----
      "/api/auth/register": {
        post: {
          tags: ["Auth"],
          summary: "Register a new user",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name", "email", "password"],
                  properties: {
                    name: { type: "string", minLength: 2, maxLength: 50 },
                    email: { type: "string", format: "email" },
                    password: { type: "string", minLength: 6 },
                  },
                },
              },
            },
          },
          responses: {
            201: { description: "User created successfully" },
            400: { description: "Validation error or duplicate email" },
            429: { description: "Rate limit exceeded" },
          },
        },
      },
      "/api/auth/login": {
        post: {
          tags: ["Auth"],
          summary: "Login and receive JWT tokens",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["email", "password"],
                  properties: {
                    email: { type: "string", format: "email" },
                    password: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "Login successful — returns access + refresh tokens" },
            401: { description: "Invalid credentials" },
            429: { description: "Rate limit exceeded" },
          },
        },
      },
      "/api/auth/refresh-token": {
        post: {
          tags: ["Auth"],
          summary: "Refresh access token",
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["refreshToken"],
                  properties: {
                    refreshToken: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            200: { description: "New access + refresh token pair" },
            401: { description: "Invalid refresh token" },
          },
        },
      },
      "/api/auth/profile": {
        get: {
          tags: ["Auth"],
          summary: "Get current user profile with stats",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Profile data with spending stats" } },
        },
        put: {
          tags: ["Auth"],
          summary: "Update user profile",
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    name: { type: "string" },
                    email: { type: "string" },
                    password: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { 200: { description: "Profile updated" } },
        },
      },
      "/api/auth/logout": {
        post: {
          tags: ["Auth"],
          summary: "Logout and invalidate refresh token",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Logged out" } },
        },
      },
      // ---- GROUPS ----
      "/api/groups": {
        get: {
          tags: ["Groups"],
          summary: "List all groups the user belongs to",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Array of groups with balances" } },
        },
        post: {
          tags: ["Groups"],
          summary: "Create a new group",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["name"],
                  properties: {
                    name: { type: "string" },
                    description: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { 201: { description: "Group created" } },
        },
      },
      "/api/groups/{groupId}": {
        get: {
          tags: ["Groups"],
          summary: "Get a single group",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "groupId", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Group details" } },
        },
        delete: {
          tags: ["Groups"],
          summary: "Delete a group (creator only)",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "groupId", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Group deleted" }, 403: { description: "Not the creator" } },
        },
      },
      // ---- EXPENSES ----
      "/api/expenses": {
        post: {
          tags: ["Expenses"],
          summary: "Create a new expense",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["groupId", "amount", "description"],
                  properties: {
                    groupId: { type: "string" },
                    amount: { type: "number", minimum: 0.01 },
                    description: { type: "string" },
                    category: { type: "string", enum: ["Food", "Travel", "Entertainment", "Shopping", "Bills", "Other"] },
                    splitBetween: { type: "array", items: { type: "string" } },
                    paidBy: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { 201: { description: "Expense created" } },
        },
      },
      "/api/expenses/dashboard": {
        get: {
          tags: ["Expenses"],
          summary: "Get dashboard analytics",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Dashboard data with charts" } },
        },
      },
      "/api/expenses/group/{groupId}": {
        get: {
          tags: ["Expenses"],
          summary: "List expenses for a group (paginated)",
          security: [{ bearerAuth: [] }],
          parameters: [
            { name: "groupId", in: "path", required: true, schema: { type: "string" } },
            { name: "page", in: "query", schema: { type: "integer", default: 1 } },
            { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
            { name: "category", in: "query", schema: { type: "string" } },
            { name: "sort", in: "query", schema: { type: "string", enum: ["newest", "oldest", "amount_high", "amount_low"] } },
          ],
          responses: { 200: { description: "Paginated expense list" } },
        },
      },
      // ---- SETTLEMENTS ----
      "/api/settlements": {
        post: {
          tags: ["Settlements"],
          summary: "Record a settlement",
          security: [{ bearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  required: ["groupId", "paidTo", "amount"],
                  properties: {
                    groupId: { type: "string" },
                    paidTo: { type: "string" },
                    amount: { type: "number" },
                    note: { type: "string" },
                  },
                },
              },
            },
          },
          responses: { 201: { description: "Settlement recorded" } },
        },
      },
      "/api/settlements/group/{groupId}/optimized": {
        get: {
          tags: ["Settlements"],
          summary: "Get optimized settlement plan",
          security: [{ bearerAuth: [] }],
          parameters: [{ name: "groupId", in: "path", required: true, schema: { type: "string" } }],
          responses: { 200: { description: "Optimized transactions list" } },
        },
      },
      // ---- AI ----
      "/api/ai/categorize": {
        post: {
          tags: ["AI"],
          summary: "Auto-categorize an expense description",
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: { "application/json": { schema: { type: "object", properties: { description: { type: "string" } } } } },
          },
          responses: { 200: { description: "Category + confidence" } },
        },
      },
      "/api/ai/scan-receipt": {
        post: {
          tags: ["AI"],
          summary: "Scan a receipt image (Gemini Vision)",
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: { "application/json": { schema: { type: "object", properties: { image: { type: "string", description: "Base64 encoded image" }, mimeType: { type: "string" } } } } },
          },
          responses: { 200: { description: "Extracted receipt data" } },
        },
      },
      "/api/ai/insights": {
        get: {
          tags: ["AI"],
          summary: "Get AI-powered spending insights",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Array of insight strings" } },
        },
      },
      "/api/ai/predict": {
        get: {
          tags: ["AI"],
          summary: "Predict next month's expenses",
          security: [{ bearerAuth: [] }],
          responses: { 200: { description: "Prediction with confidence" } },
        },
      },
      "/api/ai/chat": {
        post: {
          tags: ["AI"],
          summary: "Chat with AI financial assistant",
          security: [{ bearerAuth: [] }],
          requestBody: {
            content: { "application/json": { schema: { type: "object", properties: { message: { type: "string" }, history: { type: "array" } } } } },
          },
          responses: { 200: { description: "AI response" } },
        },
      },
    },
  },
  apis: [], // We define paths inline above
};

module.exports = swaggerJsdoc(options);
