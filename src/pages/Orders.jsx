import { useState, useMemo, useRef, useEffect } from "react";
import { Search, Filter, Lock, X, Send, Trash2, Plus, Phone, CheckCircle2, AlertTriangle } from "lucide-react";
import OrderCard from "../components/OrderCard.jsx";
import { Badge } from "../components/Shared.jsx";
import { STAGES, UK_ONLY_STAGES, PAYMENT_STATUSES, CATEGORIES, CURRENCIES, CURRENCY_SYMBOLS, MAX_CONSIGNMENT_BOXES, canEditUKStages, canAdvanceToVerified, canAdvanceToDelivery, orderFullyReady } from "../lib/constants.js";
import { orderTotals, itemCharge, breakdownByCurrency, splitOrder, paymentProgress, paymentProgressStyle, money, monthLabel, monthKey, topUpLabel, paymentBadgeStyle } from "../lib/helpers.js";
import ImageDropzone from "../components/ImageDropzone.jsx";

export default function OrdersBoard({ orders, setOrders, role, selectedOrderId, setSelectedOrderId, isMobile, persist, currentUserName }) {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const [monthFilter, setMonthFilter] = useState("All");
  const [topUpFilter, setTopUpFilter] = useState("All");
  const [consignmentFilter, setConsignmentFilter] = useState("All");
  const dragOrderId = useRef(null);
  const [dragOverStage, setDragOverStage] = useState(null);
  const [deniedFlash, setDeniedFlash] = useState(null);

  const canEditUK = canEditUKStages(role);

  const months = useMemo(() => {
    const map = new Map();
    orders.forEach((o) => map.set(monthKey(o.createdDate), monthLabel(o.createdDate)));
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
  }, [orders]);

  const consignments = useMemo(() => [...new Set(orders.map((o) => o.consignment).filter(Boolean))].sort(), [orders]);

  const filtered = useMemo(() => orders.filter((o) => {
    if (tab !== "All" && o.stage !== tab) return false;
    if (monthFilter !== "All" && monthKey(o.createdDate) !== monthFilter) return false;
    if (topUpFilter !== "All" && topUpLabel(o.createdDate) !== topUpFilter) return false;
    if (consignmentFilter !== "All" && o.consignment !== consignmentFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${o.id} ${o.customer.name} ${o.items.map((i) => i.description).join(" ")}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }), [orders, tab, monthFilter, topUpFilter, consignmentFilter, search]);

  const canDragOrder = (order) => !(UK_ONLY_STAGES.includes(order.stage) && !canEditUK);
  const canDropStage = (stageKey) => !(UK_ONLY_STAGES.includes(stageKey) && !canEditUK);

  const handleDrop = (stageKey) => {
    setDragOverStage(null);
    const id = dragOrderId.current; dragOrderId.current = null;
    if (!id) return;
    const order = orders.find((o) => o.id === id);
    if (!order) return;
    if (!canDragOrder(order) || !canDropStage(stageKey)) { setDeniedFlash(stageKey); setTimeout(() => setDeniedFlash(null), 700); return; }
    if (stageKey === "Verified by" && !canAdvanceToVerified(order)) { setDeniedFlash(stageKey); setTimeout(() => setDeniedFlash(null), 900); return; }
    if (stageKey === "Ready for Delivery" && !canAdvanceToDelivery(order)) { setDeniedFlash(stageKey); setTimeout(() => setDeniedFlash(null), 900); return; }
    if (stageKey !== order.stage && !orderFullyReady(order)) { setDeniedFlash(stageKey); setTimeout(() => setDeniedFlash(null), 900); return; }
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, stage: stageKey } : o)));
    persist?.updateOrderStage(id, stageKey);
  };

  const selectedOrder = orders.find((o) => o.id === selectedOrderId);

  return (
    <div className="flex-1 flex overflow-hidden bg-gray-50 relative">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 sm:px-6 pt-4 sm:pt-5 pb-3 border-b border-gray-200 bg-white">
          <div className="flex items-center justify-between mb-3 gap-3">
            <div className="text-[15px] sm:text-[17px] font-semibold text-gray-900">Orders Workflow <span className="text-gray-400 font-normal text-[13px] sm:text-[14px]">{filtered.length} shown</span></div>
            <div className="relative w-40 sm:w-72">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search…" className="w-full pl-8 pr-3 py-1.5 text-[13px] rounded-lg bg-gray-100 border border-transparent focus:border-violet-400 focus:bg-white outline-none" />
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-1.5 flex-wrap max-w-full overflow-x-auto pb-1">
              {["All", ...STAGES.map((s) => s.key)].map((t) => (
                <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-full text-[12.5px] font-medium border transition-colors whitespace-nowrap ${tab === t ? "bg-violet-600 text-white border-violet-600" : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"}`}>{t}</button>
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5">
                <Filter size={12} className="text-gray-400" />
                <select value={monthFilter} onChange={(e) => { setMonthFilter(e.target.value); setTopUpFilter("All"); }} className="text-[12.5px] bg-transparent outline-none text-gray-700">
                  <option value="All">All months</option>
                  {months.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5">
                <select value={topUpFilter} onChange={(e) => setTopUpFilter(e.target.value)} className="text-[12.5px] bg-transparent outline-none text-gray-700">
                  <option value="All">Both top-up windows</option>
                  <option value="Top-up 1">Top-up 1 (1st–15th)</option>
                  <option value="Top-up 2">Top-up 2 (16th–end)</option>
                </select>
              </div>
              {consignments.length > 0 && (
                <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-200 rounded-lg px-2.5 py-1.5">
                  <select value={consignmentFilter} onChange={(e) => setConsignmentFilter(e.target.value)} className="text-[12.5px] bg-transparent outline-none text-gray-700">
                    <option value="All">All consignments</option>
                    {consignments.map((c) => <option key={c} value={c}>📦 {c}</option>)}
                  </select>
                </div>
              )}
            </div>
          </div>

          {!canEditUK && (
            <div className="mt-3 flex items-start gap-1.5 text-[11.5px] sm:text-[12px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 w-fit">
              <Lock size={12} className="mt-0.5 shrink-0" /> Viewing as <b>{role}</b> — only the UK team can move orders out of Awaiting UK or In UK. You can move anything from In Transit onward, and edit item details while an order is still Awaiting UK.
            </div>
          )}
          <div className="mt-2 text-[11px] text-gray-400">Dragging is blocked if any item in the order isn't marked ready — open the order and use "Split &amp; move ready items" to send on the ones that are.</div>
        </div>

        <div className="flex-1 overflow-x-auto overflow-y-hidden px-4 sm:px-6 py-4">
          <div className="flex gap-4 h-full min-w-max">
            {(tab === "All" ? STAGES : STAGES.filter((s) => s.key === tab)).map((s) => {
              const stageOrders = filtered.filter((o) => o.stage === s.key);
              const locked = !canDropStage(s.key);
              const isOver = dragOverStage === s.key;
              const denied = deniedFlash === s.key;
              return (
                <div key={s.key} onDragOver={(e) => { e.preventDefault(); setDragOverStage(s.key); }} onDragLeave={() => setDragOverStage((cur) => (cur === s.key ? null : cur))} onDrop={() => handleDrop(s.key)}
                  className={`w-[250px] sm:w-[270px] shrink-0 flex flex-col rounded-xl border transition-colors ${denied ? "border-red-300 bg-red-50" : isOver && !locked ? "border-violet-300 bg-violet-50/40" : isOver && locked ? "border-red-300 bg-red-50" : "border-gray-200 bg-gray-100/60"}`}>
                  <div className="px-3 pt-3 pb-2 flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${s.dot}`} />
                    <span className="text-[13px] font-semibold text-gray-700">{s.key}</span>
                    <span className="text-[10.5px] bg-white border border-gray-200 text-gray-500 rounded-full w-5 h-5 flex items-center justify-center">{stageOrders.length}</span>
                    {locked && <Lock size={11} className="text-gray-400 ml-auto" />}
                  </div>
                  <div className="px-2.5 pb-2.5 flex-1 overflow-y-auto">
                    {stageOrders.length === 0 && <div className="text-[12px] text-gray-400 italic text-center py-6">No orders</div>}
                    {stageOrders.map((o) => (
                      <OrderCard key={o.id} order={o} draggable={canDragOrder(o)} locked={locked} onDragStart={() => (dragOrderId.current = o.id)} onClick={() => setSelectedOrderId(o.id)} />
                    ))}
                  </div>
                  <button className="mx-2.5 mb-2.5 py-2 rounded-lg border border-dashed border-gray-300 text-[12px] text-gray-400 hover:border-violet-300 hover:text-violet-500 transition-colors">+ New Order</button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {selectedOrder && (
        <OrderDetailPanel
          order={selectedOrder}
          isMobile={isMobile}
          currentUserName={currentUserName}
          onClose={() => setSelectedOrderId(null)}
          onChangeStage={(stage) => { setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, stage } : o))); persist?.updateOrderStage(selectedOrder.id, stage); }}
          onChangePayment={(paymentStatus) => { setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, paymentStatus } : o))); persist?.updateOrderPayment(selectedOrder.id, paymentStatus); }}
          onChangeField={(field, value) => { setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, [field]: value } : o))); persist?.updateOrderField(selectedOrder.id, field, value); }}
          onChangeItems={(items) => { setOrders((prev) => prev.map((o) => (o.id === selectedOrder.id ? { ...o, items } : o))); persist?.updateOrderItems(selectedOrder.id, items); }}
          onSplitAdvance={(targetStage) => {
            const { advanced, held } = splitOrder(selectedOrder, targetStage);
            setOrders((prev) => [...prev.filter((o) => o.id !== selectedOrder.id), advanced, held]);
            setSelectedOrderId(advanced.id);
            persist?.updateOrderStage(advanced.id, advanced.stage);
            persist?.updateOrderItems(advanced.id, advanced.items);
            persist?.updateOrderField(advanced.id, "splitNote", advanced.splitNote);
            persist?.createOrder(held);
          }}
          consignmentOptions={consignments}
          canEditUK={canEditUK}
        />
      )}
    </div>
  );
}

function OrderDetailPanel({ order, onClose, onChangeStage, onChangePayment, onChangeField, onChangeItems, onSplitAdvance, consignmentOptions, canEditUK, isMobile, currentUserName }) {
  const totals = orderTotals(order);
  const breakdown = breakdownByCurrency(order.items);
  const currenciesUsed = CURRENCIES.filter((c) => breakdown[c]);
  const stageLocked = UK_ONLY_STAGES.includes(order.stage) && !canEditUK;
  const repEditable = order.stage === "Awaiting UK";
  const [editing, setEditing] = useState(false);
  const [draftItems, setDraftItems] = useState(order.items);
  const [sortName, setSortName] = useState("");
  const [verifyName, setVerifyName] = useState("");
  const [packageName, setPackageName] = useState("");
  const [stageDenied, setStageDenied] = useState(false);
  const [pendingStage, setPendingStage] = useState(null);

  useEffect(() => { setDraftItems(order.items); setEditing(false); setSortName(""); setVerifyName(""); setPackageName(""); setPendingStage(null); }, [order.id, order.stage]);

  const updateDraft = (id, field, value) => setDraftItems((prev) => prev.map((it) => (it.id === id ? { ...it, [field]: value } : it)));
  const removeDraft = (id) => setDraftItems((prev) => (prev.length > 1 ? prev.filter((it) => it.id !== id) : prev));
  const addDraft = () => setDraftItems((prev) => [...prev, { id: `itm-${Date.now()}`, category: CATEGORIES[0], description: "", size: "", qty: 1, currency: "GBP", unitPrice: 0, weightKg: 0, serviceChargePercent: 0, ready: true, image: null }]);
  const saveDraft = () => {
    onChangeItems(draftItems.map((it) => ({
      ...it,
      qty: Number(it.qty) || 1,
      unitPrice: Number(it.unitPrice) || 0,
    })));
    setEditing(false);
  };
  const setItemWeight = (id, weightKg) => onChangeItems(order.items.map((it) => (it.id === id ? { ...it, weightKg: Number(weightKg) || 0 } : it)));
  const setItemServiceCharge = (id, pct) => onChangeItems(order.items.map((it) => (it.id === id ? { ...it, serviceChargePercent: Number(pct) || 0 } : it)));
  const toggleReady = (id) => onChangeItems(order.items.map((it) => (it.id === id ? { ...it, ready: it.ready === false ? true : false } : it)));
  const toggleBox = (itemId, boxNum) => onChangeItems(order.items.map((it) => {
    if (it.id !== itemId) return it;
    const boxes = it.boxes || [];
    const has = boxes.includes(boxNum);
    return { ...it, boxes: has ? boxes.filter((b) => b !== boxNum) : [...boxes, boxNum].sort((a, b) => a - b) };
  }));
  const smallInput = "w-full px-2 py-1 text-[12.5px] border border-gray-300 rounded-md outline-none focus:border-violet-500";

  const readyItems = order.items.filter((it) => it.ready !== false);
  const notReadyItems = order.items.filter((it) => it.ready === false);

  const requestStageChange = (newStage) => {
    if (newStage === order.stage) return;
    if (newStage === "Verified by" && !canAdvanceToVerified(order)) {
      setStageDenied(true); setTimeout(() => setStageDenied(false), 2000);
      return;
    }
    if (newStage === "Ready for Delivery" && !canAdvanceToDelivery(order)) {
      setStageDenied(true); setTimeout(() => setStageDenied(false), 2000);
      return;
    }
    if (notReadyItems.length > 0) { setPendingStage(newStage); return; }
    onChangeStage(newStage);
  };

  return (
    <div className={`${isMobile ? "fixed inset-0 z-50" : "w-[320px] shrink-0 border-l border-gray-200"} bg-white flex flex-col overflow-y-auto`}>
      <div className="p-4 flex items-start justify-between border-b border-gray-100 sticky top-0 bg-white z-10">
        <div>
          <div className="text-[13.5px] font-bold text-violet-700">#{order.id}</div>
          <Badge className={`${paymentBadgeStyle(order.paymentStatus)} mt-1`}>{order.paymentStatus}</Badge>
          <div className="text-[11px] text-gray-400 mt-1.5">Created {order.createdDate} · {monthLabel(order.createdDate)} · {topUpLabel(order.createdDate)}</div>
          <div className="text-[11px] text-gray-400">Prepared by {order.preparedBy}</div>
          {order.consignment && (
            <div className="text-[11px] text-blue-600 bg-blue-50 border border-blue-200 rounded-md px-2 py-1 mt-1.5 w-fit">
              📦 {order.consignment}{(() => { const boxes = [...new Set(order.items.flatMap((it) => it.boxes || []))].sort((a, b) => a - b); return boxes.length ? ` · Box${boxes.length > 1 ? "es" : ""} ${boxes.join(", ")}` : " · no boxes assigned yet"; })()}
            </div>
          )}
          {order.splitNote && <div className="text-[11px] text-violet-600 bg-violet-50 border border-violet-200 rounded-md px-2 py-1 mt-1.5">{order.splitNote}</div>}
        </div>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
      </div>

      <div className="p-4 flex flex-col gap-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium">Items ({(editing ? draftItems : order.items).length})</div>
            {repEditable && !editing && <button onClick={() => setEditing(true)} className="text-[11.5px] font-medium text-violet-600 hover:underline">Edit items</button>}
            {repEditable && editing && (
              <div className="flex items-center gap-2">
                <button onClick={() => { setDraftItems(order.items); setEditing(false); }} className="text-[11.5px] text-gray-500 hover:text-gray-700">Cancel</button>
                <button onClick={saveDraft} className="text-[11.5px] font-medium text-emerald-600 hover:underline">Save</button>
              </div>
            )}
          </div>

          {repEditable && (
            <div className="text-[11px] text-amber-600 bg-amber-50 border border-amber-200 rounded-md px-2.5 py-1.5 mb-2">
              Still Awaiting UK — details can be corrected here before the UK team confirms receipt.
            </div>
          )}

          {!editing ? (
            <div className="flex flex-col gap-2">
              {order.items.map((it) => {
                const notReady = it.ready === false;
                return (
                <div key={it.id} className={`border rounded-lg p-2.5 flex gap-2.5 ${notReady ? "border-amber-300 bg-amber-50/50" : "border-gray-200"}`}>
                  {it.image && <img src={it.image} alt={it.description} className="w-12 h-12 rounded-md object-cover border border-gray-200 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-gray-900 truncate">{it.description}</div>
                    <div className="text-[11.5px] text-gray-500">{it.category} · Qty {it.qty}{it.size ? ` · Size ${it.size}` : ""}</div>
                    <div className="text-[11.5px] text-gray-600 mt-0.5 font-medium">
                      {CURRENCY_SYMBOLS[it.currency]}{Number(it.unitPrice || 0).toFixed(2)} unit price
                      {it.currency === "GBP" && Number(it.serviceChargePercent) > 0 && (
                        <span className="text-gray-400"> · {it.weightKg}kg · +{it.serviceChargePercent}% service charge = {money(itemCharge(it).total, "£")}</span>
                      )}
                      {it.currency === "GBP" && !(Number(it.serviceChargePercent) > 0) && (
                        <span className="text-gray-400 italic"> · service charge pending weigh-in</span>
                      )}
                    </div>
                  </div>
                  <button onClick={() => toggleReady(it.id)} className={`self-start shrink-0 text-[11px] font-medium px-2 py-1 rounded-md border transition-colors ${notReady ? "bg-amber-100 text-amber-700 border-amber-300 hover:bg-amber-200" : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"}`}>
                    {notReady ? "Not ready" : "Ready"}
                  </button>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              {draftItems.map((it) => (
                <div key={it.id} className="border border-violet-200 bg-violet-50/40 rounded-lg p-2.5">
                  <div className="flex items-center justify-between mb-1.5">
                    <select className={smallInput + " w-auto"} value={it.category} onChange={(e) => updateDraft(it.id, "category", e.target.value)}>
                      {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                    </select>
                    {draftItems.length > 1 && <button onClick={() => removeDraft(it.id)} className="text-gray-400 hover:text-red-500"><Trash2 size={13} /></button>}
                  </div>
                  <div className="flex gap-2 mb-1.5 items-start">
                    <ImageDropzone compact value={it.image} onChange={(img) => updateDraft(it.id, "image", img)} />
                    <input className={smallInput + " flex-1 min-w-0"} placeholder="Description" value={it.description} onChange={(e) => updateDraft(it.id, "description", e.target.value)} />
                  </div>
                  <div className="grid grid-cols-4 gap-1.5 mb-1.5">
                    <input className={smallInput} placeholder="Size (optional)" value={it.size} onChange={(e) => updateDraft(it.id, "size", e.target.value)} />
                    <input type="number" min={1} className={smallInput} placeholder="Qty" value={it.qty} onChange={(e) => updateDraft(it.id, "qty", e.target.value)} />
                    <select className={smallInput} value={it.currency} onChange={(e) => updateDraft(it.id, "currency", e.target.value)}>
                      {CURRENCIES.map((c) => <option key={c} value={c}>{CURRENCY_SYMBOLS[c]} {c}</option>)}
                    </select>
                    <input type="number" min={0} className={smallInput} placeholder="Unit price" value={it.unitPrice} onChange={(e) => updateDraft(it.id, "unitPrice", e.target.value)} />
                  </div>
                  {it.currency === "GBP" && <div className="text-[10.5px] text-gray-400 italic mt-1">Service charge is set later, at packaging.</div>}
                </div>
              ))}
              <button onClick={addDraft} className="flex items-center justify-center gap-1 text-[12px] font-medium text-violet-600 border border-dashed border-violet-300 rounded-lg py-1.5 hover:bg-violet-50"><Plus size={13} /> Add item</button>
            </div>
          )}
        </div>

        <div>
          <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Customer</div>
          <div className="text-[13.5px] font-semibold text-gray-900">{order.customer.name}</div>
          <div className="text-[12px] text-gray-500">{order.customer.ucin} · {order.customer.location}</div>
          <div className="text-[12px] text-gray-500 flex items-center gap-1 mt-0.5"><Phone size={11} /> {order.customer.phone}</div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Stage {stageLocked && <Lock size={10} />}</div>
          <select value={order.stage} disabled={stageLocked} onChange={(e) => requestStageChange(e.target.value)} className={`w-full px-2.5 py-1.5 text-[13px] border rounded-lg outline-none ${stageLocked ? "border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed" : "border-gray-300 focus:border-violet-500"}`}>
            {STAGES.map((s) => {
              const ukLocked = UK_ONLY_STAGES.includes(s.key) && !canEditUK && s.key !== order.stage;
              const verifyLocked = s.key === "Verified by" && s.key !== order.stage && !canAdvanceToVerified(order);
              const deliveryLocked = s.key === "Ready for Delivery" && s.key !== order.stage && !canAdvanceToDelivery(order);
              const disabledOpt = ukLocked || verifyLocked || deliveryLocked;
              return <option key={s.key} value={s.key} disabled={disabledOpt}>{s.key}{ukLocked ? " (UK team only)" : verifyLocked ? " (needs 2nd rep tick)" : deliveryLocked ? " (needs 3rd rep tick)" : ""}</option>;
            })}
          </select>
          {stageLocked && <div className="text-[11px] text-amber-600 mt-1">Only the UK team can move this order further.</div>}
          {stageDenied && <div className="text-[11px] text-red-600 mt-1 flex items-center gap-1"><AlertTriangle size={11} /> Needs the next rep confirmation ticked first — see the workflow section below.</div>}

          {pendingStage && (
            <div className="mt-2 border border-amber-200 bg-amber-50 rounded-lg p-2.5">
              <div className="text-[11.5px] text-amber-800 mb-2 flex items-start gap-1.5"><AlertTriangle size={12} className="mt-0.5 shrink-0" />
                {notReadyItems.length} of {order.items.length} item(s) aren't marked ready.
                {readyItems.length > 0 ? ` Move the ${readyItems.length} ready item(s) to "${pendingStage}" and keep the rest here?` : ` No items are ready to move yet.`}
              </div>
              <div className="flex gap-2">
                {readyItems.length > 0 && (
                  <button onClick={() => { onSplitAdvance(pendingStage); setPendingStage(null); }} className="flex-1 text-[12px] font-medium text-white bg-violet-600 rounded-lg py-1.5 hover:bg-violet-700">Split &amp; move ready items</button>
                )}
                <button onClick={() => { onChangeStage(pendingStage); setPendingStage(null); }} className="flex-1 text-[12px] font-medium text-gray-700 bg-white border border-gray-300 rounded-lg py-1.5 hover:bg-gray-50">Move all anyway</button>
              </div>
              <button onClick={() => setPendingStage(null)} className="w-full text-[11px] text-gray-500 hover:text-gray-700 mt-1.5">Cancel</button>
            </div>
          )}
        </div>

        {(order.stage === "In UK" || (canEditUK && UK_ONLY_STAGES.includes(order.stage))) && (
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">UK Receiving</div>
            <input list="consignment-options" placeholder="Consignment (e.g. Consignment 1)" defaultValue={order.consignment || ""} onBlur={(e) => onChangeField("consignment", e.target.value.trim() || null)} className="w-full mb-2 px-2.5 py-1.5 text-[13px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" />
            <datalist id="consignment-options">{consignmentOptions.map((c) => <option key={c} value={c} />)}</datalist>

            {order.consignment && (
              <div className="mb-2">
                <div className="text-[11px] text-gray-500 mb-1.5">Which box(es) is each item packed in? An order's items can be split across more than one box.</div>
                <div className="flex flex-col gap-2">
                  {order.items.map((it) => (
                    <div key={it.id} className="border border-gray-100 rounded-lg p-2 bg-gray-50/50">
                      <div className="text-[12px] font-medium text-gray-700 truncate mb-1">{it.description}</div>
                      <div className="flex flex-wrap gap-1">
                        {Array.from({ length: MAX_CONSIGNMENT_BOXES }, (_, i) => i + 1).map((n) => {
                          const checked = (it.boxes || []).includes(n);
                          return (
                            <label key={n} className={`flex items-center gap-1 text-[11px] px-1.5 py-0.5 rounded-md border select-none ${checked ? "bg-violet-100 border-violet-300 text-violet-700" : "bg-white border-gray-200 text-gray-500"} ${canEditUK ? "cursor-pointer" : "opacity-60 cursor-not-allowed"}`}>
                              <input type="checkbox" className="accent-violet-600" checked={checked} disabled={!canEditUK} onChange={() => toggleBox(it.id, n)} />
                              Box {n}
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <input placeholder="UK notes" defaultValue={order.ukNotes || ""} onBlur={(e) => onChangeField("ukNotes", e.target.value)} className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" />
          </div>
        )}

        {order.stage === "Checked & Sorted by" && (
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Checked & Sorted by</div>
            <input placeholder="Sorting notes" defaultValue={order.sortingNotes || ""} onBlur={(e) => onChangeField("sortingNotes", e.target.value)} className="w-full mb-3 px-2.5 py-1.5 text-[13px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" />

            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Sort &amp; verify (two different reps required)</div>
            <div className="flex flex-col gap-2">
              {order.sortedBy ? (
                <div className="flex items-center gap-1.5 text-[12.5px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                  <CheckCircle2 size={13} /> Sorted by <b>{order.sortedBy}</b>
                  <button onClick={() => onChangeField("sortedBy", null)} className="ml-auto text-gray-400 hover:text-red-500 text-[11px]">Undo</button>
                </div>
              ) : currentUserName ? (
                <button onClick={() => onChangeField("sortedBy", currentUserName)} className="w-full px-3 py-1.5 text-[12.5px] font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700">Tick sorted as {currentUserName}</button>
              ) : (
                <div className="flex gap-1.5">
                  <input value={sortName} onChange={(e) => setSortName(e.target.value)} placeholder="Your name" className="flex-1 px-2.5 py-1.5 text-[12.5px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" />
                  <button onClick={() => sortName.trim() && onChangeField("sortedBy", sortName.trim())} disabled={!sortName.trim()} className="px-3 py-1.5 text-[12px] font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:bg-gray-300 disabled:cursor-not-allowed shrink-0">Tick sorted</button>
                </div>
              )}

              {order.verifiedBy ? (
                <div className="flex items-center gap-1.5 text-[12.5px] text-violet-700 bg-violet-50 border border-violet-200 rounded-lg px-2.5 py-1.5">
                  <CheckCircle2 size={13} /> Verified by <b>{order.verifiedBy}</b>
                  <button onClick={() => onChangeField("verifiedBy", null)} className="ml-auto text-gray-400 hover:text-red-500 text-[11px]">Undo</button>
                </div>
              ) : currentUserName ? (
                <div>
                  <button
                    onClick={() => onChangeField("verifiedBy", currentUserName)}
                    disabled={!order.sortedBy || currentUserName.trim().toLowerCase() === order.sortedBy?.trim().toLowerCase()}
                    className="w-full px-3 py-1.5 text-[12.5px] font-medium text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >Tick verified as {currentUserName}</button>
                  {!order.sortedBy && <div className="text-[11px] text-gray-400 mt-1">Waiting for a rep to tick "Sorted" first.</div>}
                  {order.sortedBy && currentUserName.trim().toLowerCase() === order.sortedBy.trim().toLowerCase() && (
                    <div className="text-[11px] text-red-500 mt-1">You already sorted this one — needs a different rep to verify.</div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex gap-1.5">
                    <input value={verifyName} onChange={(e) => setVerifyName(e.target.value)} placeholder="Different rep's name" disabled={!order.sortedBy} className="flex-1 px-2.5 py-1.5 text-[12.5px] border border-gray-300 rounded-lg outline-none focus:border-violet-500 disabled:bg-gray-50 disabled:text-gray-400" />
                    <button
                      onClick={() => verifyName.trim() && onChangeField("verifiedBy", verifyName.trim())}
                      disabled={!order.sortedBy || !verifyName.trim() || verifyName.trim().toLowerCase() === order.sortedBy?.trim().toLowerCase()}
                      className="px-3 py-1.5 text-[12px] font-medium text-white bg-violet-600 rounded-lg hover:bg-violet-700 disabled:bg-gray-300 disabled:cursor-not-allowed shrink-0"
                    >Tick verified</button>
                  </div>
                  {!order.sortedBy && <div className="text-[11px] text-gray-400 mt-1">Waiting for a rep to tick "Sorted" first.</div>}
                  {order.sortedBy && verifyName.trim() && verifyName.trim().toLowerCase() === order.sortedBy.trim().toLowerCase() && (
                    <div className="text-[11px] text-red-500 mt-1">Must be a different rep than who sorted it.</div>
                  )}
                </div>
              )}

              {!canAdvanceToVerified(order) && (
                <div className="text-[11px] text-amber-600 flex items-center gap-1"><AlertTriangle size={11} /> Can't move to "Verified by" until a second, different rep ticks verified.</div>
              )}
            </div>
          </div>
        )}

        {order.stage === "2nd Verification & Packaging" && (
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Packaging &amp; Weigh-In</div>
            <div className="text-[11px] text-gray-400 mb-2">£ items pick up their service charge here, once weighed.</div>
            <div className="flex flex-col gap-2">
              {order.items.filter((it) => it.currency === "GBP").length === 0 && (
                <div className="text-[12px] text-gray-400 italic">No £ items on this order.</div>
              )}
              {order.items.filter((it) => it.currency === "GBP").map((it) => (
                <div key={it.id} className="border border-gray-200 rounded-lg p-2.5">
                  <div className="text-[12.5px] font-semibold text-gray-900 truncate mb-1.5">{it.description}</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label className="text-[10.5px] text-gray-500 block mb-0.5">Weight (kg)</label>
                      <input type="number" min={0} step="0.1" defaultValue={it.weightKg || ""} placeholder="0.0" onBlur={(e) => setItemWeight(it.id, e.target.value)} className={smallInput} />
                    </div>
                    <div>
                      <label className="text-[10.5px] text-gray-500 block mb-0.5">Service charge (%)</label>
                      <input type="number" min={0} step="0.1" defaultValue={it.serviceChargePercent || ""} placeholder="0.0" disabled={!(Number(it.weightKg) > 0)} onBlur={(e) => setItemServiceCharge(it.id, e.target.value)} className={smallInput + " disabled:bg-gray-50 disabled:text-gray-400"} />
                    </div>
                  </div>
                  {!(Number(it.weightKg) > 0) && <div className="text-[10.5px] text-amber-600 mt-1">Enter weight to unlock the service charge.</div>}
                  {Number(it.weightKg) > 0 && Number(it.serviceChargePercent) > 0 && (
                    <div className="text-[10.5px] text-gray-500 mt-1">= {money(itemCharge(it).serviceCharge, "£")} service charge</div>
                  )}
                </div>
              ))}
            </div>

            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5 mt-3">Final verification &amp; packaging (a third, different rep)</div>
            <div className="flex flex-col gap-2">
              {order.packagedBy ? (
                <div className="flex items-center gap-1.5 text-[12.5px] text-cyan-700 bg-cyan-50 border border-cyan-200 rounded-lg px-2.5 py-1.5">
                  <CheckCircle2 size={13} /> Packaged &amp; verified by <b>{order.packagedBy}</b>
                  <button onClick={() => onChangeField("packagedBy", null)} className="ml-auto text-gray-400 hover:text-red-500 text-[11px]">Undo</button>
                </div>
              ) : currentUserName ? (
                <div>
                  <button
                    onClick={() => onChangeField("packagedBy", currentUserName)}
                    disabled={[order.sortedBy, order.verifiedBy].some((n) => n && n.trim().toLowerCase() === currentUserName.trim().toLowerCase())}
                    className="w-full px-3 py-1.5 text-[12.5px] font-medium text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 disabled:bg-gray-300 disabled:cursor-not-allowed"
                  >Tick packaged as {currentUserName}</button>
                  {[order.sortedBy, order.verifiedBy].some((n) => n && n.trim().toLowerCase() === currentUserName.trim().toLowerCase()) && (
                    <div className="text-[11px] text-red-500 mt-1">You already sorted or verified this one — needs a third, different rep.</div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex gap-1.5">
                    <input value={packageName} onChange={(e) => setPackageName(e.target.value)} placeholder="Different rep's name" className="flex-1 px-2.5 py-1.5 text-[12.5px] border border-gray-300 rounded-lg outline-none focus:border-violet-500" />
                    <button
                      onClick={() => packageName.trim() && onChangeField("packagedBy", packageName.trim())}
                      disabled={!packageName.trim() || [order.sortedBy, order.verifiedBy].some((n) => n && n.trim().toLowerCase() === packageName.trim().toLowerCase())}
                      className="px-3 py-1.5 text-[12px] font-medium text-white bg-cyan-600 rounded-lg hover:bg-cyan-700 disabled:bg-gray-300 disabled:cursor-not-allowed shrink-0"
                    >Tick packaged</button>
                  </div>
                  {packageName.trim() && [order.sortedBy, order.verifiedBy].some((n) => n && n.trim().toLowerCase() === packageName.trim().toLowerCase()) && (
                    <div className="text-[11px] text-red-500 mt-1">Must be a different rep than who sorted or verified it.</div>
                  )}
                </div>
              )}
              {!canAdvanceToDelivery(order) && (
                <div className="text-[11px] text-amber-600 flex items-center gap-1"><AlertTriangle size={11} /> Can't move to "Ready for Delivery" until a third, different rep ticks packaged.</div>
              )}
            </div>
          </div>
        )}

        <div>
          <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Payment summary</div>
          <div className="flex flex-col gap-3 mb-3">
            {currenciesUsed.length === 0 && <div className="text-[12px] text-gray-400 italic">No items yet.</div>}
            {currenciesUsed.map((cur) => {
              const b = breakdown[cur];
              const sym = CURRENCY_SYMBOLS[cur];
              const paid = Number(order.amountPaid?.[cur]) || 0;
              const balance = b.total - paid;
              return (
                <div key={cur} className="border border-gray-100 rounded-lg p-2.5 bg-gray-50/50">
                  <div className="text-[11.5px] font-semibold text-gray-700 mb-1.5">{cur}</div>
                  <div className="flex flex-col gap-1 text-[12.5px]">
                    <div className="flex items-center justify-between"><span className="text-gray-500">Subtotal</span><span className="text-gray-900">{money(b.subtotal, sym)}</span></div>
                    {cur === "GBP" && <div className="flex items-center justify-between"><span className="text-gray-500">Service charge</span><span className="text-gray-900">{money(b.serviceCharge, sym)}</span></div>}
                    <div className="flex items-center justify-between font-semibold border-t border-gray-200 pt-1 mt-1"><span className="text-gray-700">Total</span><span className="text-gray-900">{money(b.total, sym)}</span></div>
                    <div className="flex items-center justify-between mt-1">
                      <label className="text-gray-500">Amount paid</label>
                      <input type="number" min={0} className="w-24 px-1.5 py-0.5 text-[12.5px] border border-gray-300 rounded-md outline-none focus:border-violet-500 text-right"
                        defaultValue={paid}
                        onBlur={(e) => onChangeField("amountPaid", { ...(order.amountPaid || {}), [cur]: Number(e.target.value) || 0 })} />
                    </div>
                    <div className="flex items-center justify-between font-semibold"><span className={balance > 0 ? "text-amber-600" : "text-emerald-600"}>Balance</span><span className={balance > 0 ? "text-amber-600" : "text-emerald-600"}>{money(balance, sym)}</span></div>
                    {(() => { const status = paymentProgress(b.total, paid); return status && (
                      <div className={`text-center text-[11px] font-semibold rounded-md border px-2 py-1 mt-1 ${paymentProgressStyle(status)}`}>{status}</div>
                    ); })()}
                  </div>
                </div>
              );
            })}
          </div>
          {currenciesUsed.length > 0 && (() => {
            const statuses = currenciesUsed.map((cur) => paymentProgress(breakdown[cur].total, Number(order.amountPaid?.[cur]) || 0)).filter(Boolean);
            const overall = statuses.every((s) => s === "Fully Paid") ? "Fully Paid" : statuses.every((s) => s === "Awaiting Payment") ? "Awaiting Payment" : "Partly Paid";
            return (
              <div className={`flex items-center justify-between text-[13px] font-semibold rounded-lg border px-3 py-2 mb-3 ${paymentProgressStyle(overall)}`}>
                <span>Price paid</span><span>{overall}</span>
              </div>
            );
          })()}
          <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-1.5">Payment status <span className="normal-case text-gray-400">(final step)</span></div>
          <select value={order.paymentStatus} onChange={(e) => onChangePayment(e.target.value)} className="w-full px-2.5 py-1.5 text-[13px] border border-gray-300 rounded-lg outline-none focus:border-violet-500">
            {PAYMENT_STATUSES.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
      </div>

      <div className="mt-auto p-4 pt-0">
        <button className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white text-[13.5px] font-semibold py-2.5 rounded-lg transition-colors"><Send size={14} /> Send WhatsApp</button>
      </div>
    </div>
  );
}
