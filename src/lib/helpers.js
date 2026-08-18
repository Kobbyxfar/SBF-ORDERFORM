export const money = (n, symbol) => `${symbol}${(Math.round(n * 100) / 100).toFixed(2)}`;

// Per-item charge breakdown. "Unit price" is the amount charged per unit and
// is what totals are based on. Only GBP-priced items carry an editable
// service charge % on top.
export const itemCharge = (it) => {
  const base = (Number(it.unitPrice) || 0) * (Number(it.qty) || 0);
  const serviceCharge = it.currency === "GBP" ? base * ((Number(it.serviceChargePercent) || 0) / 100) : 0;
  return { base, serviceCharge, total: base + serviceCharge };
};

// Receipt-style breakdown grouped by currency: { GBP: {subtotal, serviceCharge, total}, USD: {...}, GHS: {...} }
export const breakdownByCurrency = (items) => {
  const map = {};
  items.forEach((it) => {
    const cur = it.currency || "GBP";
    if (!map[cur]) map[cur] = { subtotal: 0, serviceCharge: 0, total: 0 };
    const { base, serviceCharge, total } = itemCharge(it);
    map[cur].subtotal += base;
    map[cur].serviceCharge += serviceCharge;
    map[cur].total += total;
  });
  return map;
};

export const itemsTotals = (items) => {
  const map = breakdownByCurrency(items);
  return {
    gbp: map.GBP?.total || 0,
    usd: map.USD?.total || 0,
    ghs: map.GHS?.total || 0,
    serviceCharge: map.GBP?.serviceCharge || 0,
  };
};

export const orderTotals = (order) => itemsTotals(order.items);

// Where an order's payment actually stands, comparing what's been paid
// against the invoice total: "Fully Paid", "Awaiting Payment", or "Partly Paid".
export const paymentProgress = (total, paid) => {
  if (total <= 0) return null;
  if (paid <= 0) return "Awaiting Payment";
  if (paid >= total - 0.005) return "Fully Paid";
  return "Partly Paid";
};

export const paymentProgressStyle = (label) => {
  switch (label) {
    case "Fully Paid": return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Partly Paid": return "bg-amber-50 text-amber-700 border-amber-200";
    case "Awaiting Payment": return "bg-red-50 text-red-600 border-red-200";
    default: return "bg-gray-100 text-gray-600 border-gray-300";
  }
};

// Splits an order in two when only some items are ready to move on: the
// ready items advance to the target stage under the original order id, and
// the not-ready items stay behind — at the current stage — under a new,
// linked id, so the rest of the shipment isn't held up waiting on them.
let splitCounter = 1;
export const splitOrder = (order, targetStage) => {
  const readyItems = order.items.filter((it) => it.ready !== false);
  const heldItems = order.items.filter((it) => it.ready === false);
  const heldId = `${order.id}-H${splitCounter++}`;
  const advanced = {
    ...order,
    stage: targetStage,
    items: readyItems,
    splitNote: heldItems.length ? `${heldItems.length} item(s) held back as ${heldId}` : order.splitNote,
  };
  const held = {
    ...order,
    id: heldId,
    items: heldItems,
    stage: order.stage,
    splitFrom: order.id,
    splitNote: `Held back from ${order.id} — not yet ready to move to "${targetStage}"`,
    sortedBy: null,
    verifiedBy: null,
  };
  return { advanced, held };
};

// Balance still owed per currency: total charged minus amount paid so far.
export const balanceByCurrency = (items, amountPaid = {}) => {
  const map = breakdownByCurrency(items);
  const out = {};
  Object.keys(map).forEach((cur) => {
    const paid = Number(amountPaid[cur]) || 0;
    out[cur] = { ...map[cur], paid, balance: map[cur].total - paid };
  });
  return out;
};

export const monthLabel = (dateStr) =>
  new Date(dateStr + "T00:00:00").toLocaleDateString("en-GB", { month: "long", year: "numeric" });

export const monthKey = (dateStr) => dateStr.slice(0, 7);

export const topUpLabel = (dateStr) => (Number(dateStr.slice(8, 10)) <= 15 ? "Top-up 1" : "Top-up 2");

export const paymentBadgeStyle = (status) => {
  switch (status) {
    case "Fully Paid": return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "Part Paid": return "bg-amber-50 text-amber-700 border-amber-200";
    case "On Hold": return "bg-gray-100 text-gray-600 border-gray-300";
    default: return "bg-red-50 text-red-600 border-red-200";
  }
};

let idCounter = 1000;
export const nextId = () => `itm-${idCounter++}`;
