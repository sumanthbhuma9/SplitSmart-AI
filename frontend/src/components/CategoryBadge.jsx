import { CATEGORY_META } from "../utils/category.js";

export default function CategoryBadge({ category = "Other" }) {
  const meta = CATEGORY_META[category] || CATEGORY_META.Other;
  return (
    <span className={`chip ${meta.color}`}>
      <span>{meta.icon}</span>
      {category}
    </span>
  );
}
