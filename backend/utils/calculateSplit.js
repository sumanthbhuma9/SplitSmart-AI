// utils/calculateSplit.js
// Reusable utility: splits a total amount equally among N members

/**
 * Splits an expense amount equally among members.
 *
 * Why this is a separate utility:
 *  - Reusable anywhere in the project (controllers, services, tests)
 *  - Single place to update if splitting logic changes (e.g., unequal splits in future)
 *  - Handles floating-point precision issues centrally
 *
 * @param {number} amount      - Total expense amount (e.g., 900)
 * @param {number} memberCount - Number of people splitting (e.g., 3)
 * @returns {object}           - { perPerson, totalAmount, memberCount }
 *
 * Example:
 *   calculateSplit(900, 3) → { perPerson: 300, totalAmount: 900, memberCount: 3 }
 *   calculateSplit(100, 3) → { perPerson: 33.33, totalAmount: 100, memberCount: 3 }
 */
const calculateSplit = (amount, memberCount) => {
  // Guard: avoid division by zero
  if (!memberCount || memberCount <= 0) {
    throw new Error("Member count must be greater than 0");
  }

  if (!amount || amount <= 0) {
    throw new Error("Amount must be greater than 0");
  }

  // parseFloat + toFixed(2) prevents results like 33.333333333
  const perPerson = parseFloat((amount / memberCount).toFixed(2));

  return {
    perPerson,
    totalAmount: amount,
    memberCount,
  };
};

module.exports = calculateSplit;
