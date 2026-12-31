import { useEffect, useState } from "react";
import PageHead from "../components/PageHead";
import PartnerOnboarding from "../components/PartnerOnboarding";
import StockPicker from "../components/StockPicker";
import SupplierSourcingQueue from "../components/SupplierSourcingQueue";
import {
  getApiErrorMessage,
  getMySupplier,
  getSupplierEarnings,
  getSupplierStock,
  registerSupplier,
  updateSupplierStock,
} from "../api/ordersApi";
import { rupees } from "../utils/format";
import { withTransition } from "../utils/motion";

function SupplierPage() {
  const [supplier, setSupplier] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("requests");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const s = await getMySupplier();
        if (active) setSupplier(s);
        if (s) {
          const e = await getSupplierEarnings();
          if (active) setEarnings(e);
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err));
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <p className="wrap empty">Opening your store…</p>;
  if (error) return <p className="wrap error-text" role="alert">{error}</p>;

  if (!supplier) {
    return (
      <PartnerOnboarding
        title="Supply the kitchens near you"
        blurb="When a kitchen runs short of something you carry, the request comes to you."
        nameLabel="Business name"
        placeholder="FreshMart Wholesale"
        submitLabel="Start supplying"
        plate="salad with tomato, onion, carrot, peas, corn, mushroom"
        register={registerSupplier}
        onRegistered={(s) => withTransition(() => setSupplier(s))}
      />
    );
  }

  return (
    <>
      <PageHead
        title={supplier.name}
        note={`Supplier ${supplier.id}`}
        figures={earnings && [
          ["Your share", rupees(earnings.payout)],
          ["Requests", earnings.requests],
          ["Delivered", earnings.delivered],
        ]}
        tabs={[["requests", "Requests"], ["stock", "Stock"]]}
        tab={tab}
        onTab={setTab}
      />
      {tab === "requests" ? (
        <SupplierSourcingQueue />
      ) : (
        <StockPicker
          title="What you carry"
          blurb="Tick what you sell. Kitchens missing these will be sent to you."
          ownerId={supplier.id}
          loadStock={getSupplierStock}
          saveStock={updateSupplierStock}
        />
      )}
    </>
  );
}

export default SupplierPage;
