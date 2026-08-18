/**
 * DATA LAYER
 * -----------------------------------------------------------------------
 * Every read/write the app needs goes through this module. When Supabase
 * is configured (see supabaseClient.js), everything below reads/writes the
 * real database and syncs live across every rep's screen via Realtime. If
 * it isn't configured, it falls back to local in-memory seed data so the
 * app still runs standalone.
 * -----------------------------------------------------------------------
 */
import { supabase, isSupabaseConfigured } from "./supabaseClient.js";
import customersRaw from "../data/customers.json";
import { seedOrders as LOCAL_SEED_ORDERS } from "../data/seedOrders.js";

const CUSTOMERS = customersRaw;

// ---------------------------------------------------------------------------
// Mapping helpers: DB row (snake_case) <-> client order shape (camelCase)
// ---------------------------------------------------------------------------
function rowToOrder(row) {
  const items = (row.order_items || [])
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map((it) => ({
      id: it.id,
      category: it.category,
      description: it.description,
      size: it.size,
      qty: it.qty,
      currency: it.currency,
      unitPrice: Number(it.unit_price) || 0,
      weightKg: Number(it.weight_kg) || 0,
      serviceChargePercent: Number(it.service_charge_percent) || 0,
      ready: it.ready,
      image: it.image,
      boxes: it.boxes || [],
    }));

  return {
    id: row.id,
    stage: row.stage,
    platform: row.platform,
    paymentStatus: row.payment_status,
    createdDate: row.created_date,
    preparedBy: row.prepared_by,
    customer: {
      name: row.customer_name,
      ucin: row.customer_ucin,
      location: row.customer_location,
      phone: row.customer_phone,
    },
    amountPaid: {
      GBP: Number(row.amount_paid_gbp) || 0,
      USD: Number(row.amount_paid_usd) || 0,
      GHS: Number(row.amount_paid_ghs) || 0,
    },
    orderNotes: row.order_notes,
    ukNotes: row.uk_notes,
    sortingNotes: row.sorting_notes,
    consignment: row.consignment,
    sortedBy: row.sorted_by,
    verifiedBy: row.verified_by,
    packagedBy: row.packaged_by,
    splitNote: row.split_note,
    splitFrom: row.split_from,
    isNewCustomer: row.is_new_customer || false,
    items,
  };
}

function orderToRow(order) {
  return {
    id: order.id,
    stage: order.stage,
    platform: order.platform,
    payment_status: order.paymentStatus,
    created_date: order.createdDate,
    prepared_by: order.preparedBy || null,
    customer_name: order.customer?.name,
    customer_ucin: order.customer?.ucin || null,
    customer_location: order.customer?.location || null,
    customer_phone: order.customer?.phone || null,
    amount_paid_gbp: order.amountPaid?.GBP || 0,
    amount_paid_usd: order.amountPaid?.USD || 0,
    amount_paid_ghs: order.amountPaid?.GHS || 0,
    order_notes: order.orderNotes || null,
    uk_notes: order.ukNotes || null,
    sorting_notes: order.sortingNotes || null,
    consignment: order.consignment || null,
    sorted_by: order.sortedBy || null,
    verified_by: order.verifiedBy || null,
    packaged_by: order.packagedBy || null,
    split_note: order.splitNote || null,
    split_from: order.splitFrom || null,
    is_new_customer: order.isNewCustomer || false,
  };
}

function itemsToRows(orderId, items) {
  return items.map((it, i) => ({
    id: it.id,
    order_id: orderId,
    position: i,
    category: it.category || null,
    description: it.description || "",
    size: it.size || null,
    qty: Number(it.qty) || 1,
    currency: it.currency || "GBP",
    unit_price: Number(it.unitPrice) || 0,
    weight_kg: Number(it.weightKg) || 0,
    service_charge_percent: Number(it.serviceChargePercent) || 0,
    ready: it.ready !== false,
    image: it.image || null,
    boxes: it.boxes || [],
  }));
}

// Field name -> column mapping for the generic updateOrderField() call.
const FIELD_TO_COLUMN = {
  orderNotes: "order_notes",
  ukNotes: "uk_notes",
  sortingNotes: "sorting_notes",
  consignment: "consignment",
  sortedBy: "sorted_by",
  verifiedBy: "verified_by",
  packagedBy: "packaged_by",
  splitNote: "split_note",
  splitFrom: "split_from",
  preparedBy: "prepared_by",
};

export const db = {
  isRemote: isSupabaseConfigured(),

  listCustomers: async () => {
    if (!supabase) return CUSTOMERS;
    const { data, error } = await supabase.from("customers").select("*");
    if (error) { console.error("listCustomers:", error.message); return CUSTOMERS; }
    return data.map((c) => ({ id: c.id, customerName: c.customer_name, phone: c.phone, location: c.location, ucin: c.ucin, email: c.email }));
  },

  searchCustomers: async (query, limit = 8) => {
    const q = query.trim();
    if (!q) return [];
    if (!supabase) {
      const ql = q.toLowerCase();
      return CUSTOMERS.filter(
        (c) => c.customerName.toLowerCase().includes(ql) || (c.phone || "").toLowerCase().includes(ql) || c.ucin.toLowerCase().includes(ql) || (c.email || "").toLowerCase().includes(ql)
      ).slice(0, limit);
    }
    const { data, error } = await supabase
      .from("customers")
      .select("*")
      .or(`customer_name.ilike.%${q}%,phone.ilike.%${q}%,ucin.ilike.%${q}%,email.ilike.%${q}%`)
      .limit(limit);
    if (error) { console.error("searchCustomers:", error.message); return []; }
    return data.map((c) => ({ id: c.id, customerName: c.customer_name, phone: c.phone, location: c.location, ucin: c.ucin, email: c.email }));
  },

  listOrders: async () => {
    if (!supabase) return LOCAL_SEED_ORDERS;
    const { data, error } = await supabase
      .from("orders")
      .select("*, order_items(*)")
      .order("created_date", { ascending: false });
    if (error) { console.error("listOrders:", error.message); return []; }
    return data.map(rowToOrder);
  },

  createOrder: async (order) => {
    if (!supabase) return order;
    const { error: orderErr } = await supabase.from("orders").insert(orderToRow(order));
    if (orderErr) { console.error("createOrder:", orderErr.message); return { error: orderErr.message }; }
    if (order.items?.length) {
      const { error: itemsErr } = await supabase.from("order_items").insert(itemsToRows(order.id, order.items));
      if (itemsErr) { console.error("createOrder items:", itemsErr.message); return { error: itemsErr.message }; }
    }
    return order;
  },

  updateOrderStage: async (id, stage) => {
    if (!supabase) return { id, stage };
    const { error } = await supabase.from("orders").update({ stage }).eq("id", id);
    if (error) { console.error("updateOrderStage:", error.message); return { error: error.message }; }
    return { id, stage };
  },

  updateOrderPayment: async (id, status) => {
    if (!supabase) return { id, status };
    const { error } = await supabase.from("orders").update({ payment_status: status }).eq("id", id);
    if (error) { console.error("updateOrderPayment:", error.message); return { error: error.message }; }
    return { id, status };
  },

  // Generic single-field update, used for notes, consignment, sortedBy/
  // verifiedBy/packagedBy ticks, and amountPaid (special-cased below).
  updateOrderField: async (id, field, value) => {
    if (!supabase) return { id, field, value };
    if (field === "amountPaid") {
      const { error } = await supabase.from("orders").update({
        amount_paid_gbp: value?.GBP || 0,
        amount_paid_usd: value?.USD || 0,
        amount_paid_ghs: value?.GHS || 0,
      }).eq("id", id);
      if (error) { console.error("updateOrderField(amountPaid):", error.message); return { error: error.message }; }
      return { id, field, value };
    }
    const column = FIELD_TO_COLUMN[field];
    if (!column) { console.warn("updateOrderField: no column mapped for", field); return { id, field, value }; }
    const { error } = await supabase.from("orders").update({ [column]: value }).eq("id", id);
    if (error) { console.error("updateOrderField:", error.message); return { error: error.message }; }
    return { id, field, value };
  },

  // Full-replace strategy: simplest way to keep item add/remove/edit/reorder
  // in sync without a granular diff. Fine at this data scale.
  updateOrderItems: async (id, items) => {
    if (!supabase) return { id, items };
    const { error: delErr } = await supabase.from("order_items").delete().eq("order_id", id);
    if (delErr) { console.error("updateOrderItems delete:", delErr.message); return { error: delErr.message }; }
    if (items.length) {
      const { error: insErr } = await supabase.from("order_items").insert(itemsToRows(id, items));
      if (insErr) { console.error("updateOrderItems insert:", insErr.message); return { error: insErr.message }; }
    }
    return { id, items };
  },

  // Realtime: fires `onChange()` whenever any order or order_items row
  // changes. Callers just refetch listOrders() and replace their state —
  // simple and robust at this scale. Returns an unsubscribe function.
  subscribeOrders: (onChange) => {
    if (!supabase) return () => {};
    const channel = supabase
      .channel("orders-sync")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, onChange)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, onChange)
      .subscribe();
    return () => supabase.removeChannel(channel);
  },
};
