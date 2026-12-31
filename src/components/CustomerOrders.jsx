import { useCallback, useEffect, useMemo, useState } from "react";
import {
  cancelOrder,
  createPayment,
  getApiErrorMessage,
  getCustomerOrders,
  ORDER_STATUS,
  rateOrder,
  reorderOrder,
  setFavorite,
  verifyPayment,
} from "../api/ordersApi";
import { distance, rupees } from "../utils/format";
import { orderTitle } from "../utils/order";
import { dishToText } from "../utils/plate";
import OrderDish from "./OrderDish";
import OrderTracker from "./OrderTracker";
import Plate from "./Plate";
import StarRating from "./StarRating";

const cancellableStatuses = new Set([
  ORDER_STATUS.CREATED,
  ORDER_STATUS.VALIDATED,
  ORDER_STATUS.KITCHEN_ASSIGNED,
]);

const isOpen = (order) =>
  ![ORDER_STATUS.DELIVERED, ORDER_STATUS.CANCELLED].includes(order.status);

/** Stars first; the review box opens once a rating is chosen. */
function ReviewForm({ onSubmit, submitting }) {
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  return (
    <div className="review">
      <span>How was it?</span>
      <StarRating value={rating} onChange={setRating} />
      {rating > 0 ? (
        <div className="inline-form">
          <input
            aria-label="Review (optional)"
            placeholder="Tell the kitchen what you thought (optional)"
            value={review}
            onChange={(e) => setReview(e.target.value)}
          />
          <button className="btn" disabled={submitting} onClick={() => onSubmit(rating, review)}>
            {submitting ? "Sending…" : "Send review"}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function CustomerOrders({ refreshKey }) {
  const [orders, setOrders] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [activeCancelOrderId, setActiveCancelOrderId] = useState(null);
  const [payingId, setPayingId] = useState(null);
  const [ratingId, setRatingId] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadOrders = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    setErrorMessage("");
    try {
      const result = await getCustomerOrders();
      setOrders(result);
    } catch (error) {
      if (!silent) setErrorMessage(getApiErrorMessage(error));
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders, refreshKey]);

  // Live updates: silently re-poll every 5s so status changes appear automatically.
  useEffect(() => {
    const id = setInterval(() => loadOrders(true), 5000);
    return () => clearInterval(id);
  }, [loadOrders]);

  async function handleCancel(orderId) {
    setActiveCancelOrderId(orderId);
    setErrorMessage("");
    try {
      await cancelOrder(orderId);
      await loadOrders();
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error));
    } finally {
      setActiveCancelOrderId(null);
    }
  }

  async function handlePay(order) {
    setErrorMessage("");
    setPayingId(order.orderId);
    try {
      const p = await createPayment(order.orderId);
      if (!window.Razorpay) {
        setErrorMessage("Payment library didn't load. Check your connection and refresh.");
        setPayingId(null);
        return;
      }
      const rzp = new window.Razorpay({
        key: p.keyId,
        amount: p.amountPaise,
        currency: p.currency,
        order_id: p.razorpayOrderId,
        name: "Crave",
        description: `Order ${order.orderId}`,
        theme: { color: "#451A3D" },
        modal: { ondismiss: () => setPayingId(null) },
        handler: async (resp) => {
          try {
            await verifyPayment(order.orderId, {
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            });
            await loadOrders();
          } catch (err) {
            setErrorMessage(getApiErrorMessage(err));
          } finally {
            setPayingId(null);
          }
        },
      });
      rzp.on("payment.failed", () => {
        setErrorMessage("Payment failed. Please try again.");
        setPayingId(null);
      });
      rzp.open();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
      setPayingId(null);
    }
  }

  async function handleRate(orderId, rating, review) {
    setRatingId(orderId);
    setErrorMessage("");
    try {
      await rateOrder(orderId, rating, review);
      await loadOrders();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setRatingId(null);
    }
  }

  async function handleFavorite(order) {
    setErrorMessage("");
    try {
      await setFavorite(order.orderId, !order.favorite);
      await loadOrders(true);
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    }
  }

  async function handleReorder(orderId) {
    setBusyId(orderId);
    setErrorMessage("");
    try {
      await reorderOrder(orderId);
      await loadOrders();
    } catch (err) {
      setErrorMessage(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const sortedOrders = useMemo(() => {
    return [...orders].sort((a, b) => b.orderId - a.orderId);
  }, [orders]);

  const active = sortedOrders.filter(isOpen);
  const past = sortedOrders.filter((o) => !isOpen(o));

  function renderOrder(order) {
    const title = orderTitle(order);
    return (
      <li className={`order ${isOpen(order) ? "" : "past"}`} key={order.orderId}>
        <Plate still text={order.dishSummary ? dishToText(order) : title} />
        <div className="order-body">
          <div className="order-head">
            <h3>{title}</h3>
            <button
              type="button"
              className={`fav ${order.favorite ? "on" : ""}`}
              onClick={() => handleFavorite(order)}
              aria-pressed={Boolean(order.favorite)}
              aria-label={order.favorite ? "Remove from favourites" : "Add to favourites"}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 20C2 13 2 5 7.5 4.5 10 4.3 11.5 6 12 7.5 12.5 6 14 4.3 16.5 4.5 22 5 22 13 12 20Z" />
              </svg>
            </button>
          </div>
          <p className="order-meta">
            Order {order.orderId} from {order.kitchenName || `kitchen ${order.kitchenId}`}
            {order.distanceKm != null ? `, ${distance(order.distanceKm)} away` : ""}
          </p>

          <OrderTracker status={order.status} minutes={order.totalPrepTime} />
          <OrderDish order={order} />

          {order.status === ORDER_STATUS.DELIVERED ? (
            order.rating ? (
              <div className="review">
                <StarRating value={order.rating} />
                {order.review ? <span>“{order.review}”</span> : null}
              </div>
            ) : (
              <ReviewForm
                submitting={ratingId === order.orderId}
                onSubmit={(r, rv) => handleRate(order.orderId, r, rv)}
              />
            )
          ) : null}

          <div className="order-actions">
            {order.paymentStatus === "PAID" ? (
              <span className="paid">Paid {rupees(order.totalPrice)}</span>
            ) : order.status !== ORDER_STATUS.CANCELLED ? (
              <button className="btn primary" onClick={() => handlePay(order)} disabled={payingId === order.orderId}>
                {payingId === order.orderId ? "Opening payment…" : `Pay ${rupees(order.totalPrice)}`}
              </button>
            ) : null}
            <button className="btn" onClick={() => handleReorder(order.orderId)} disabled={busyId === order.orderId}>
              {busyId === order.orderId ? "Ordering…" : "Order again"}
            </button>
            {cancellableStatuses.has(order.status) ? (
              <button
                className="btn quiet danger"
                onClick={() => handleCancel(order.orderId)}
                disabled={activeCancelOrderId === order.orderId}
              >
                {activeCancelOrderId === order.orderId ? "Cancelling…" : "Cancel order"}
              </button>
            ) : null}
          </div>
        </div>
      </li>
    );
  }

  return (
    <section className="wrap wide orders">
      {errorMessage ? <p className="error-text" role="alert">{errorMessage}</p> : null}

      {active.length || !past.length ? <h2>On the way to you</h2> : null}
      {!isLoading && sortedOrders.length === 0 ? (
        <p className="empty">Nothing cooking yet. Describe a dish above and it will show up here.</p>
      ) : null}
      <ul className="order-list">{active.map(renderOrder)}</ul>

      {past.length ? (
        <>
          <h2>Past orders</h2>
          <ul className="order-list">{past.map(renderOrder)}</ul>
        </>
      ) : null}
    </section>
  );
}

export default CustomerOrders;
