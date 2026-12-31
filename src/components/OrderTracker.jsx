import { statusLabel } from "../utils/format";

const STEPS = ["KITCHEN_ASSIGNED", "COOKING", "READY", "DELIVERED"];

/** Where an order is, as one filling line with a plain-language status. */
function OrderTracker({ status, minutes }) {
  if (status === "CANCELLED") return <p className="track-label cancelled">Cancelled</p>;
  const at = Math.max(0, STEPS.indexOf(status));
  const waiting = at < 2 && minutes;

  return (
    <div className="track">
      <p className="track-label" aria-live="polite">
        {statusLabel(status)}
        {waiting ? <span> about {minutes} min to cook</span> : null}
      </p>
      <div className="track-line" aria-hidden="true">
        <i style={{ transform: `scaleX(${(at + 0.5) / (STEPS.length - 0.5)})` }} className={at === 1 ? "live" : ""} />
      </div>
    </div>
  );
}

export default OrderTracker;
