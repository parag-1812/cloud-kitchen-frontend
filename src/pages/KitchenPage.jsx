import { useEffect, useState } from "react";
import KitchenDashboard from "../components/KitchenDashboard";
import PageHead from "../components/PageHead";
import PartnerOnboarding from "../components/PartnerOnboarding";
import StockPicker from "../components/StockPicker";
import {
  getApiErrorMessage,
  getKitchenEarnings,
  getKitchenStock,
  getMyKitchen,
  registerKitchen,
  updateKitchenStock,
} from "../api/ordersApi";
import { rupees } from "../utils/format";
import { withTransition } from "../utils/motion";

function KitchenPage() {
  const [myKitchen, setMyKitchen] = useState(null);
  const [earnings, setEarnings] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("orders");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const k = await getMyKitchen();
        if (active) setMyKitchen(k);
        if (k) {
          const e = await getKitchenEarnings();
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

  if (isLoading) return <p className="wrap empty">Opening your kitchen…</p>;
  if (error) return <p className="wrap error-text" role="alert">{error}</p>;

  if (!myKitchen) {
    return (
      <PartnerOnboarding
        title="Put your kitchen on the map"
        blurb="Tell us what you're called and where you cook. Nearby orders you can make will come to you."
        nameLabel="Kitchen name"
        placeholder="Spice Route Kitchen"
        submitLabel="Open my kitchen"
        plate="tandoori chicken with onion, lemon and mint, dry"
        askVeg
        register={registerKitchen}
        onRegistered={(k) => withTransition(() => setMyKitchen(k))}
      />
    );
  }

  return (
    <>
      <PageHead
        title={myKitchen.name}
        note={`Kitchen ${myKitchen.id}, ${myKitchen.vegetarianOnly ? "vegetarian only" : "veg and non-veg"}`}
        figures={earnings && [
          ["Your share", rupees(earnings.payout)],
          ["Orders", earnings.orders],
          ["Order value", rupees(earnings.gross)],
          ["Crave's share", rupees(earnings.commission)],
        ]}
        tabs={[["orders", "Orders"], ["stock", "Stock"]]}
        tab={tab}
        onTab={setTab}
      />
      {tab === "orders" ? (
        <KitchenDashboard kitchenId={myKitchen.id} />
      ) : (
        <StockPicker
          title="What's in your kitchen"
          blurb="Tick what you have. Orders go to the kitchen that can cover most of the dish."
          ownerId={myKitchen.id}
          loadStock={getKitchenStock}
          saveStock={updateKitchenStock}
        />
      )}
    </>
  );
}

export default KitchenPage;
