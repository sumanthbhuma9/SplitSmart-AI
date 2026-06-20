// Lightweight rule-based category suggester (frontend AI stub)
const RULES = [
  { cat: "Food", icon: "🍔", kw: ["swiggy","zomato","food","pizza","burger","restaurant","cafe","dinner","lunch","breakfast","snack","starbucks","dominos","kfc","mcd","dhaba"] },
  { cat: "Travel", icon: "✈️", kw: ["uber","ola","rapido","cab","taxi","train","flight","irctc","bus","metro","fuel","petrol","diesel","trip","hotel","airbnb","goa"] },
  { cat: "Entertainment", icon: "🎬", kw: ["movie","netflix","prime","spotify","concert","ticket","pvr","inox","bookmyshow","game","steam"] },
  { cat: "Shopping", icon: "🛍️", kw: ["amazon","flipkart","myntra","ajio","mall","shop","clothes","shoes","apparel","nykaa"] },
  { cat: "Bills", icon: "🧾", kw: ["bill","electricity","water","wifi","internet","jio","airtel","rent","gas","emi","insurance","recharge"] },
];

export function suggestCategory(text = "") {
  const t = String(text).toLowerCase();
  for (const r of RULES) {
    if (r.kw.some((k) => t.includes(k))) return { category: r.cat, icon: r.icon };
  }
  return { category: "Other", icon: "💳" };
}

export const CATEGORY_META = {
  Food: { icon: "🍔", color: "bg-orange-100 text-orange-700 dark:bg-orange-500/10 dark:text-orange-300" },
  Travel: { icon: "✈️", color: "bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-300" },
  Entertainment: { icon: "🎬", color: "bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-500/10 dark:text-fuchsia-300" },
  Shopping: { icon: "🛍️", color: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300" },
  Bills: { icon: "🧾", color: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300" },
  Other: { icon: "💳", color: "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200" },
};
