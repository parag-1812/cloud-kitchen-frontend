import { useCallback, useEffect, useState } from "react";
import { advanceSourcing, getApiErrorMessage, getSupplierSourcing } from "../api/ordersApi";
import { withTransition } from "../utils/motion";
import Rail from "./Rail";

const STAGES = [
  { title: "Requested", status: "REQUESTED", action: "Accept request", empty: "Kitchens that run short will ask here." },
  { title: "Packing", status: "ACCEPTED", action: "Mark dispatched", empty: "Nothing to pack." },
  { title: "On the road", status: "DISPATCHED", action: "Mark delivered", empty: "Nothing on the road." },
  { title: "Delivered", status: "DELIVERED", empty: "Delivered requests end up here." },
];

/** A supplier's incoming ingredient requests, moved along the same rail kitchens use. */
function SupplierSourcingQueue() {
  const [requests, setRequests] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await getSupplierSourcing();
      withTransition(() => {
        setRequests(result);
        setIsLoading(false);
      });
    } catch (err) {
      setError(getApiErrorMessage(err));
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => load())();
  }, [load]);

  async function advance(id) {
    setBusyId(id);
    try {
      await advanceSourcing(id);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const columns = STAGES.map((stage) => ({
    ...stage,
    items: requests
      .filter((r) => r.status === stage.status)
      .sort((a, b) => b.id - a.id)
      .map((request) => ({ id: request.id, request, action: stage.action, onAction: () => advance(request.id) })),
  }));

  return (
    <section className="wrap wide">
      <div className="section-head">
        <h2>Requests from kitchens</h2>
        <button className="btn" onClick={() => { setIsLoading(true); load(); }} disabled={isLoading}>
          {isLoading ? "Checking…" : "Check for new requests"}
        </button>
      </div>
      {error ? <p className="error-text" role="alert">{error}</p> : null}
      <Rail
        columns={columns}
        busyId={busyId}
        renderTicket={({ request }) => (
          <>
            <p className="ticket-no"><strong>{request.id}</strong><span>for order {request.orderId}</span></p>
            <h4>{request.kitchenName || `Kitchen ${request.kitchenId}`}</h4>
            <ul className="ingredients">
              {request.items.map((it) => <li key={it}><span>{it}</span></li>)}
            </ul>
          </>
        )}
      />
    </section>
  );
}

export default SupplierSourcingQueue;
