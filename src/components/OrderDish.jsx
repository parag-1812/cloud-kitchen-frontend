import { itemName } from "../utils/order";
import { VegMark } from "./DishTicket";

function stockNote(order) {
  const missing = (order.missingItems || []).join(", ");
  if (order.matchScore == null) return null;
  if (order.matchScore >= 100) return "Everything is in stock at this kitchen.";
  if (!missing) return `${order.matchScore}% of the ingredients are in stock.`;
  if (order.sourcingStatus === "UNFULFILLED") return `No supplier has ${missing} yet.`;
  if (order.sourcingStatus === "DELIVERED") return `${order.sourcingSupplierName} delivered ${missing}.`;
  if (order.sourcingSupplierName) return `${order.sourcingSupplierName} is bringing ${missing}.`;
  return `Still needed: ${missing}.`;
}

/** The details of an order, shared by the customer list and the kitchen tickets. */
function OrderDish({ order }) {
  const isCustom = Boolean(order.dishSummary || order.dishType);

  if (!isCustom) {
    return (
      <ul className="ingredients">
        {order.items?.map((item, i) => (
          <li key={i}>
            <span>{item.quantity} × {itemName(item.ingredientId)}</span>
          </li>
        ))}
      </ul>
    );
  }

  const how = [
    order.quantity ? `${order.quantity} ${order.quantity === 1 ? "portion" : "portions"}` : "",
    order.cookingStyle,
    order.spiceLevel ? `${order.spiceLevel} spice`.replace(/spice spice/i, "spice") : "",
    order.oilLevel ? (/oil|ghee|butter/i.test(order.oilLevel) ? order.oilLevel : `${order.oilLevel} oil`) : "",
  ].filter(Boolean);
  const finished = ["DELIVERED", "CANCELLED"].includes(order.status);
  const note = finished ? null : stockNote(order);

  return (
    <div className="dish-info">
      <p>
        <VegMark nonVeg={order.dishType === "NON_VEG"} /> {how.join(", ")}
      </p>
      {order.ingredients?.length ? (
        <ul className="ingredients">
          {[order.protein, ...order.ingredients]
            .filter((x, i, all) => x && all.indexOf(x) === i)
            .map((x) => <li key={x}><span>{x}</span></li>)}
        </ul>
      ) : null}
      {order.specialInstructions ? <p className="note">Note to kitchen: {order.specialInstructions}</p> : null}
      {note ? <p className="note">{note}</p> : null}
      {order.substitutions?.length ? <p className="note">Swapped: {order.substitutions.join(", ")}.</p> : null}
    </div>
  );
}

export default OrderDish;
