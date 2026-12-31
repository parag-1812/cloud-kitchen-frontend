import { useEffect, useMemo, useState } from "react";
import { getApiErrorMessage, getCatalog } from "../api/ordersApi";

function tagsOf(item) {
  return [
    item.vegan && "vegan",
    item.containsDairy && "dairy",
    item.containsGluten && "gluten",
    item.containsNuts && "nuts",
    item.highProtein && "high protein",
  ].filter(Boolean).join(", ");
}

/**
 * Tick what you stock, against the shared ingredient catalog. Used by kitchens
 * and suppliers; it drives which orders and requests get routed to them.
 */
function StockPicker({ title, blurb, ownerId, loadStock, saveStock }) {
  const [catalog, setCatalog] = useState([]);
  const [selected, setSelected] = useState(() => new Set());
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [state, setState] = useState("clean"); // clean | changed | saved
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([getCatalog(), loadStock(ownerId)])
      .then(([cat, stock]) => {
        if (!active) return;
        setCatalog(cat);
        setSelected(new Set(stock.inStockIds || []));
      })
      .catch((err) => active && setError(getApiErrorMessage(err)))
      .finally(() => active && setIsLoading(false));
    return () => {
      active = false;
    };
  }, [ownerId, loadStock]);

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const groups = {};
    for (const item of catalog) {
      if (q && !item.name.toLowerCase().includes(q)) continue;
      const key = item.category || "Other";
      (groups[key] = groups[key] || []).push(item);
    }
    return Object.entries(groups).sort((a, b) => a[0].localeCompare(b[0]));
  }, [catalog, search]);

  function toggle(id) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
    setState("changed");
  }

  async function save() {
    setIsSaving(true);
    setError("");
    try {
      await saveStock(ownerId, Array.from(selected));
      setState("saved");
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="wrap wide stock">
      <h2>{title}</h2>
      <p className="lede small">{blurb}</p>
      {error ? <p className="error-text" role="alert">{error}</p> : null}
      {isLoading ? <p className="empty">Fetching the ingredient list…</p> : null}
      {!isLoading && !error && catalog.length === 0 ? (
        <p className="empty">The shared ingredient list is empty. Ask an admin to add ingredients, then come back to tick yours.</p>
      ) : null}

      {catalog.length ? (
        <>
          <input type="search" className="stock-search" aria-label="Find an ingredient" placeholder="Find an ingredient" value={search} onChange={(e) => setSearch(e.target.value)} />
          {grouped.map(([category, items]) => (
            <fieldset className="stock-group" key={category}>
              <legend>{category}</legend>
              {items.map((item) => (
                <label className="stock-item" key={item.id} title={tagsOf(item) || undefined}>
                  <input type="checkbox" checked={selected.has(item.id)} onChange={() => toggle(item.id)} />
                  {item.name}
                </label>
              ))}
            </fieldset>
          ))}
          {!grouped.length ? <p className="empty">No ingredient matches “{search}”.</p> : null}
          <div className="save-bar">
            <p aria-live="polite">
              {state === "saved" ? "Saved. " : ""}{selected.size} of {catalog.length} in stock
            </p>
            <button className="btn primary" onClick={save} disabled={isSaving || state !== "changed"}>
              {isSaving ? "Saving…" : "Save stock"}
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}

export default StockPicker;
