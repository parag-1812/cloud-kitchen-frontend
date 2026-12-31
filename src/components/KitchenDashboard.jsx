import { useCallback, useEffect, useState } from "react";
import { getApiErrorMessage, getKitchenOrders, ORDER_STATUS, updateOrderStatus } from "../api/ordersApi";
import { rupees } from "../utils/format";
import { withTransition } from "../utils/motion";
import { orderTitle } from "../utils/order";
import OrderDish from "./OrderDish";
import Rail from "./Rail";

const S = ORDER_STATUS;
const STAGES = [
  { title: "New", statuses: [S.CREATED, S.VALIDATED, S.KITCHEN_ASSIGNED], empty: "New orders land here." },
  { title: "Cooking", statuses: [S.COOKING], empty: "Nothing on the stove." },
  { title: "Ready", statuses: [S.READY], empty: "Nothing waiting for pickup." },
  { title: "Finished", statuses: [S.DELIVERED, S.CANCELLED], empty: "Finished orders end up here." },
];
const NEXT = {
  [S.KITCHEN_ASSIGNED]: { label: "Start cooking", status: S.COOKING },
  [S.COOKING]: { label: "Mark ready", status: S.READY },
  [S.READY]: { label: "Mark delivered", status: S.DELIVERED },
};

function KitchenDashboard({ kitchenId }) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const loadOrders = useCallback(async () => {
    setError("");
    try {
      const result = await getKitchenOrders(kitchenId);
      withTransition(() => {
        setOrders(result);
        setIsLoading(false);
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
      setIsLoading(false);
    }
  }, [kitchenId]);

  useEffect(() => {
    (async () => loadOrders())();
  }, [loadOrders]);

  async function advance(order) {
    setBusyId(order.orderId);
    try {
      await updateOrderStatus(order.orderId, NEXT[order.status].status);
      await loadOrders();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const columns = STAGES.map((stage) => ({
    ...stage,
    items: orders
      .filter((o) => stage.statuses.includes(o.status))
      .sort((a, b) => b.orderId - a.orderId)
      .map((order) => ({
        id: order.orderId,
        order,
        action: NEXT[order.status]?.label,
        onAction: () => advance(order),
      })),
  }));

  return (
    <section className="wrap wide">
      <div className="section-head">
        <h2>Orders</h2>
        <button className="btn" onClick={() => { setIsLoading(true); loadOrders(); }} disabled={isLoading}>
          {isLoading ? "Checking…" : "Check for new orders"}
        </button>
      </div>
      {error ? <p className="error-text" role="alert">{error}</p> : null}
      <Rail
        columns={columns}
        busyId={busyId}
        renderTicket={({ order }) => (
          <>
            <p className="ticket-no">
              <strong>{order.orderId}</strong>
              <span>{order.status === S.CANCELLED ? "Cancelled" : `${order.totalPrepTime} min`}</span>
              <span>{rupees(order.totalPrice)}</span>
            </p>
            <h4>{orderTitle(order)}</h4>
            <OrderDish order={order} />
          </>
        )}
      />
    </section>
  );
}

export default KitchenDashboard;
