import { useCallback, useEffect, useState } from "react";
import {
  getAllOrders,
  getCustomerDirectory,
  getKitchenDirectory,
  getStats,
  getSupplierDirectory,
} from "../api/adminApi";
import { VegMark } from "../components/DishTicket";
import PageHead from "../components/PageHead";
import { rupees, statusLabel } from "../utils/format";
import { orderTitle } from "../utils/order";

const place = (r) => `${r.latitude.toFixed(4)}, ${r.longitude.toFixed(4)}`;

function Table({ columns, rows, rowKey }) {
  return (
    <div className="table-wrap">
      <table>
        <thead><tr>{columns.map(([label, , num]) => <th key={label} className={num ? "num" : ""}>{label}</th>)}</tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[rowKey]}>
              {columns.map(([label, cell, num]) => <td key={label} className={num ? "num" : ""}>{cell(r)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** A searchable list of people or places, grouped by area. */
function Directory({ title, rows, nameKey, columns, extraFilter }) {
  const [search, setSearch] = useState("");
  const [area, setArea] = useState("All");
  const [extra, setExtra] = useState("All");

  const areas = [...new Set(rows.map((r) => r.area))].sort();
  const shown = rows.filter(
    (r) =>
      (area === "All" || r.area === area) &&
      (!extraFilter || extra === "All" || extraFilter.test(r, extra)) &&
      r[nameKey].toLowerCase().includes(search.toLowerCase())
  );

  return (
    <section className="wrap wide">
      <h2>{title}</h2>
      <div className="filters">
        <input type="search" aria-label="Search by name" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Area" value={area} onChange={(e) => setArea(e.target.value)}>
          <option value="All">All areas</option>
          {areas.map((a) => <option key={a}>{a}</option>)}
        </select>
        {extraFilter ? (
          <select aria-label={extraFilter.label} value={extra} onChange={(e) => setExtra(e.target.value)}>
            {extraFilter.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <p className="empty">{rows.length ? "Nothing matches these filters." : "None have joined yet."}</p>
      ) : null}
      {areas.map((a) => {
        const inArea = shown.filter((r) => r.area === a);
        return inArea.length ? (
          <div className="area" key={a}>
            <h3>{a} <span>{inArea.length}</span></h3>
            <Table columns={columns} rows={inArea} rowKey="id" />
          </div>
        ) : null;
      })}
    </section>
  );
}

function AdminPage() {
  const [tab, setTab] = useState("orders");
  const [data, setData] = useState({ stats: {}, orders: [], kitchens: [], suppliers: [], customers: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [stats, orders, kitchens, suppliers, customers] = await Promise.all([
        getStats(), getAllOrders(), getKitchenDirectory(), getSupplierDirectory(), getCustomerDirectory(),
      ]);
      setData({ stats, orders, kitchens, suppliers, customers });
      setError("");
    } catch {
      setError("Could not load admin data. Check that order-engine is running, then refresh.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => load())();
  }, [load]);

  const { stats, orders, kitchens, suppliers, customers } = data;

  return (
    <>
      <PageHead
        title="Everything on Crave"
        action={
          <button className="btn" onClick={() => { setIsLoading(true); load(); }} disabled={isLoading}>
            {isLoading ? "Refreshing…" : "Refresh"}
          </button>
        }
        figures={[
          ["Crave's share", rupees(stats.platformRevenue)],
          ["Order value", rupees(stats.gmv ?? stats.totalRevenue)],
          ["Orders", stats.totalOrders ?? 0],
        ]}
        tabs={[
          ["orders", "Orders"],
          ["kitchens", `Kitchens (${kitchens.length})`],
          ["suppliers", `Suppliers (${suppliers.length})`],
          ["customers", `Customers (${customers.length})`],
        ]}
        tab={tab}
        onTab={setTab}
      />
      {error ? <p className="wrap wide error-text" role="alert">{error}</p> : null}

      {tab === "orders" ? (
        <section className="wrap wide">
          <h2>All orders</h2>
          {orders.length === 0 ? <p className="empty">{isLoading ? "Fetching orders…" : "No orders yet."}</p> : (
            <Table
              rowKey="orderId"
              rows={[...orders].sort((a, b) => b.orderId - a.orderId)}
              columns={[
                ["Order", (o) => o.orderId],
                ["Dish", (o) => <strong>{orderTitle(o)}</strong>],
                ["Kitchen", (o) => o.kitchenName || `Kitchen ${o.kitchenId}`],
                ["Customer", (o) => customers.find((c) => c.id === o.customerId)?.username || o.customerId],
                ["Status", (o) => <span className={`status s-${o.status?.toLowerCase()}`}>{statusLabel(o.status)}</span>],
                ["Price", (o) => rupees(o.totalPrice), true],
              ]}
            />
          )}
        </section>
      ) : null}

      {tab === "kitchens" ? (
        <Directory
          key="kitchens" title="Kitchens" rows={kitchens} nameKey="name"
          extraFilter={{
            label: "Food type",
            options: [["All", "All food"], ["Veg", "Vegetarian only"], ["NonVeg", "Veg and non-veg"]],
            test: (k, v) => (v === "Veg") === Boolean(k.vegetarianOnly),
          }}
          columns={[
            ["Name", (k) => <strong>{k.name}</strong>],
            ["Food", (k) => (k.vegetarianOnly ? <VegMark /> : "Veg and non-veg")],
            ["Location", place],
            ["In stock", (k) => k.stockCount, true],
          ]}
        />
      ) : null}
      {tab === "suppliers" ? (
        <Directory
          key="suppliers" title="Suppliers" rows={suppliers} nameKey="name"
          columns={[
            ["Name", (s) => <strong>{s.name}</strong>],
            ["Location", place],
            ["Ingredients", (s) => s.stockCount, true],
          ]}
        />
      ) : null}
      {tab === "customers" ? (
        <Directory
          key="customers" title="Customers" rows={customers} nameKey="username"
          columns={[
            ["Name", (c) => <strong>{c.username}</strong>],
            ["Orders", (c) => c.orders, true],
            ["Spent", (c) => rupees(c.totalSpent), true],
          ]}
        />
      ) : null}
    </>
  );
}

export default AdminPage;
