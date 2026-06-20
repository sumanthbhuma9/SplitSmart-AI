// services/aiService.js
// AI-powered features using Google Gemini API
// Gracefully falls back to rule-based methods when API key is unavailable

const { GoogleGenerativeAI } = require("@google/generative-ai");
const { CATEGORIES } = require("../config/constants");
const Expense = require("../models/Expense");
const Group = require("../models/Group");
const mongoose = require("mongoose");

// Initialize Gemini client (lazily — only when API key is available)
let genAI = null;
let model = null;

const getModel = () => {
  if (!model && process.env.GEMINI_API_KEY) {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  }
  return model;
};

const getVisionModel = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!genAI) genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  return genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
};

// -----------------------------------------------
// Rule-based fallback (used when Gemini API key is missing)
// -----------------------------------------------
const CATEGORY_RULES = [
  { cat: "Food", kw: ["swiggy", "zomato", "food", "pizza", "burger", "restaurant", "cafe", "dinner", "lunch", "breakfast", "snack", "starbucks", "dominos", "kfc", "mcd", "dhaba", "biryani", "chai", "coffee", "grocery", "groceries"] },
  { cat: "Travel", kw: ["uber", "ola", "rapido", "cab", "taxi", "train", "flight", "irctc", "bus", "metro", "fuel", "petrol", "diesel", "trip", "hotel", "airbnb", "goa", "travel", "toll", "parking"] },
  { cat: "Entertainment", kw: ["movie", "netflix", "prime", "spotify", "concert", "ticket", "pvr", "inox", "bookmyshow", "game", "steam", "party", "pub", "bar", "club"] },
  { cat: "Shopping", kw: ["amazon", "flipkart", "myntra", "ajio", "mall", "shop", "clothes", "shoes", "apparel", "nykaa", "ikea", "furniture"] },
  { cat: "Bills", kw: ["bill", "electricity", "water", "wifi", "internet", "jio", "airtel", "rent", "gas", "emi", "insurance", "recharge", "maintenance", "society"] },
];

const fallbackCategorize = (description) => {
  const text = (description || "").toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.kw.some((kw) => text.includes(kw))) {
      return rule.cat;
    }
  }
  return "Other";
};

// -----------------------------------------------
// AI Features
// -----------------------------------------------

/**
 * Categorize an expense description using Gemini AI
 * Falls back to rule-based matching if API key is missing
 */
const categorizeExpense = async (description) => {
  const ai = getModel();

  if (!ai) {
    // Fallback to rule-based
    return {
      category: fallbackCategorize(description),
      confidence: 0.7,
      method: "rule-based",
    };
  }

  try {
    const prompt = `Categorize this expense description into exactly one of these categories: ${CATEGORIES.join(", ")}.
    
Description: "${description}"

Respond with ONLY the category name, nothing else.`;

    const result = await ai.generateContent(prompt);
    const category = result.response.text().trim();

    // Validate the response is a valid category
    if (CATEGORIES.includes(category)) {
      return { category, confidence: 0.95, method: "ai" };
    }

    // If AI returned invalid category, fallback
    return {
      category: fallbackCategorize(description),
      confidence: 0.7,
      method: "rule-based-fallback",
    };
  } catch (error) {
    console.error("AI categorization error:", error.message);
    return {
      category: fallbackCategorize(description),
      confidence: 0.7,
      method: "rule-based-error-fallback",
    };
  }
};

/**
 * Scan a receipt image using Gemini Vision
 * Extracts: description, amount, category, date
 */
const scanReceipt = async (imageBase64, mimeType = "image/jpeg") => {
  const ai = getVisionModel();

  if (!ai) {
    return {
      success: false,
      error: "AI features require a Gemini API key. Set GEMINI_API_KEY in your .env file.",
    };
  }

  try {
    const prompt = `Analyze this receipt image and extract the following information in JSON format:
{
  "description": "brief description of what was purchased",
  "amount": total amount as a number,
  "category": one of [${CATEGORIES.join(", ")}],
  "date": "YYYY-MM-DD format if visible, otherwise null",
  "items": ["list of individual items if visible"]
}

Return ONLY valid JSON, no markdown or explanation.`;

    const result = await ai.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType,
        },
      },
    ]);

    const text = result.response.text().trim();
    // Strip markdown code block if present
    const jsonStr = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const parsed = JSON.parse(jsonStr);

    return { success: true, data: parsed };
  } catch (error) {
    console.error("Receipt scanning error:", error.message);
    return {
      success: false,
      error: "Failed to scan receipt. Please try again or enter details manually.",
    };
  }
};

/**
 * Generate AI-powered spending insights for a user
 */
const getSpendingInsights = async (userId) => {
  const ai = getModel();
  const uId = new mongoose.Types.ObjectId(userId);

  // Gather spending data
  const groups = await Group.find({ members: uId }).select("_id");
  const groupIds = groups.map((g) => g._id);

  const categoryData = await Expense.aggregate([
    { $match: { groupId: { $in: groupIds }, splitBetween: uId, isDeleted: { $ne: true } } },
    { $project: { category: 1, share: { $divide: ["$amount", { $size: "$splitBetween" }] }, month: { $month: "$createdAt" }, year: { $year: "$createdAt" } } },
    { $group: { _id: { category: "$category", year: "$year", month: "$month" }, total: { $sum: "$share" } } },
    { $sort: { "_id.year": -1, "_id.month": -1 } },
  ]);

  if (!ai || categoryData.length === 0) {
    // Return static insights when no AI or no data
    return {
      insights: [
        "Track expenses consistently to see AI-powered spending patterns.",
        "Add expenses with descriptions for better AI categorization.",
        "View your monthly report for detailed breakdowns.",
      ],
      method: "static",
    };
  }

  try {
    const prompt = `You are a financial advisor AI. Based on this spending data, provide 3-5 concise, actionable insights about the user's spending patterns.

Spending data (category, year-month, amount):
${JSON.stringify(categoryData.slice(0, 50))}

Rules:
- Be specific with numbers
- Suggest ways to save
- Identify trends
- Keep each insight to 1-2 sentences
- Format as a JSON array of strings

Return ONLY a JSON array of strings.`;

    const result = await ai.generateContent(prompt);
    const text = result.response.text().trim();
    const jsonStr = text.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const insights = JSON.parse(jsonStr);

    return { insights, method: "ai" };
  } catch (error) {
    console.error("AI insights error:", error.message);
    return {
      insights: [
        "Your spending data is being analyzed.",
        "Check back soon for personalized insights.",
      ],
      method: "fallback",
    };
  }
};

/**
 * Predict next month's expenses based on historical data
 */
const predictMonthlyExpense = async (userId) => {
  const uId = new mongoose.Types.ObjectId(userId);
  const groups = await Group.find({ members: uId }).select("_id");
  const groupIds = groups.map((g) => g._id);

  // Get monthly totals for the last 6 months
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

  const monthlyTotals = await Expense.aggregate([
    { $match: { groupId: { $in: groupIds }, splitBetween: uId, isDeleted: { $ne: true }, createdAt: { $gte: sixMonthsAgo } } },
    { $project: { yearMonth: { $dateToString: { format: "%Y-%m", date: "$createdAt" } }, share: { $divide: ["$amount", { $size: "$splitBetween" }] } } },
    { $group: { _id: "$yearMonth", total: { $sum: "$share" } } },
    { $sort: { _id: 1 } },
  ]);

  if (monthlyTotals.length < 2) {
    return {
      predicted: 0,
      confidence: "low",
      message: "Need at least 2 months of data for predictions.",
      history: monthlyTotals,
    };
  }

  // Simple moving average prediction
  const totals = monthlyTotals.map((m) => m.total);
  const avg = totals.reduce((sum, t) => sum + t, 0) / totals.length;
  // Weight recent months more heavily
  const recentWeight = totals.length >= 3
    ? (totals[totals.length - 1] * 0.5 + totals[totals.length - 2] * 0.3 + avg * 0.2)
    : avg;

  return {
    predicted: parseFloat(recentWeight.toFixed(2)),
    confidence: totals.length >= 4 ? "high" : "medium",
    message: `Based on ${totals.length} months of spending data.`,
    history: monthlyTotals,
  };
};

/**
 * AI Financial Assistant Chatbot
 * Context-aware chat about user's spending data
 */
const chatWithAssistant = async (userId, userMessage, chatHistory = []) => {
  const ai = getModel();

  if (!ai) {
    return {
      reply: "AI chat requires a Gemini API key. Please configure GEMINI_API_KEY in your .env file to enable the financial assistant.",
      method: "unavailable",
    };
  }

  const uId = new mongoose.Types.ObjectId(userId);
  const groups = await Group.find({ members: uId }).select("_id name");
  const groupIds = groups.map((g) => g._id);

  // Gather context about user's spending (include group name)
  const recentExpenses = await Expense.find({ groupId: { $in: groupIds }, isDeleted: { $ne: true } })
    .sort({ createdAt: -1 })
    .limit(20)
    .populate("groupId", "name")
    .select("description amount category createdAt groupId");

  try {
    const systemPrompt = `You are SplitSmart AI, a friendly financial assistant for a shared expense splitting app. You help users understand their spending patterns and give practical financial advice.

Your goals:
1. Answer the user's questions about their spending, debts, and groups.
2. Provide simple, actionable budgeting tips when asked.
3. Keep answers concise, friendly, and formatted with markdown.
4. Avoid complex accounting jargon. Use simple terms like "You Need to Pay", "You Will Receive", and "Amount to Pay" instead of "Debtor", "Creditor", and "Debt".

User's context:
- Active in ${groups.length} groups: ${groups.map((g) => g.name).join(", ")}
- Recent expenses: ${JSON.stringify(recentExpenses.slice(0, 10).map((e) => ({ desc: e.description, amount: e.amount, cat: e.category, group: e.groupId?.name || "Unknown" })))}

Rules:
- Be concise and helpful
- Reference actual spending data when relevant
- Provide practical advice
- Use ₹ for currency
- Keep responses under 150 words`;

    const contents = [
      { role: "user", parts: [{ text: systemPrompt }] },
      { role: "model", parts: [{ text: "I understand! I'm SplitSmart AI, ready to help you with your shared expenses and spending insights. What would you like to know?" }] },
      ...chatHistory.map((msg) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }],
      })),
      { role: "user", parts: [{ text: userMessage }] },
    ];

    const result = await ai.generateContent({ contents });
    const reply = result.response.text().trim();

    return { reply, method: "ai" };
  } catch (error) {
    console.error("AI chat error:", error.message);

    // Check if it's a quota/rate limit error
    if (error.message && (error.message.includes("429") || error.message.includes("quota") || error.message.includes("rate"))) {
      // Retry once after a short delay
      try {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        const retryResult = await ai.generateContent({ contents });
        const retryReply = retryResult.response.text().trim();
        return { reply: retryReply, method: "ai-retry" };
      } catch (retryError) {
        console.error("AI chat retry also failed:", retryError.message);
        return {
          reply: "The AI service is currently at capacity (API quota exceeded). This usually resets within a few minutes. In the meantime, you can check your spending in the Analytics tab! 📊",
          method: "quota-error",
        };
      }
    }

    return {
      reply: "I'm having trouble processing your request right now. Please try again in a moment.",
      method: "error",
    };
  }
};

module.exports = {
  categorizeExpense,
  scanReceipt,
  getSpendingInsights,
  predictMonthlyExpense,
  chatWithAssistant,
};
