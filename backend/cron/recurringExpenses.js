const cron = require("node-cron");
const Expense = require("../models/Expense");

const scheduleRecurringExpenses = () => {
  // Run daily at midnight
  cron.schedule("0 0 * * *", async () => {
    try {
      console.log("Running recurring expenses cron job...");
      const now = new Date();
      const expenses = await Expense.find({
        isRecurring: true,
        nextRecurrenceDate: { $lte: now },
        isDeleted: false,
      });

      for (const expense of expenses) {
        // Create new instance of expense for this occurrence
        const newExpenseData = { ...expense.toObject() };
        delete newExpenseData._id;
        delete newExpenseData.createdAt;
        delete newExpenseData.updatedAt;
        newExpenseData.isRecurring = false;
        newExpenseData.nextRecurrenceDate = null;
        newExpenseData.recurringInterval = null;
        newExpenseData.editHistory = [];

        await Expense.create(newExpenseData);

        // Advance nextRecurrenceDate on the parent template
        const nextDate = new Date(expense.nextRecurrenceDate || now);
        switch (expense.recurringInterval) {
          case "daily":
            nextDate.setDate(nextDate.getDate() + 1);
            break;
          case "weekly":
            nextDate.setDate(nextDate.getDate() + 7);
            break;
          case "biweekly":
            nextDate.setDate(nextDate.getDate() + 14);
            break;
          case "monthly":
            nextDate.setMonth(nextDate.getMonth() + 1);
            break;
          case "yearly":
            nextDate.setFullYear(nextDate.getFullYear() + 1);
            break;
          default:
            // Invalid interval, turn off recurring
            expense.isRecurring = false;
            break;
        }

        expense.nextRecurrenceDate = nextDate;
        await expense.save();
      }
      
      console.log(`Processed ${expenses.length} recurring expenses.`);
    } catch (error) {
      console.error("Error in recurring expenses cron job:", error);
    }
  });
};

module.exports = scheduleRecurringExpenses;
