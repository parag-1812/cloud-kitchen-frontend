import { getIngredientMeta } from "../constants/menuCatalog";

export const itemName = (id) => getIngredientMeta(id)?.name || `Item ${id}`;

/** What to call an order: the dish, or its items for older ingredient orders. */
export function orderTitle(order) {
  if (order.dishSummary || order.dishType) return order.dishSummary || "Custom dish";
  const items = order.items || [];
  return items.length ? items.map((i) => itemName(i.ingredientId)).join(" and ") : "Your order";
}
