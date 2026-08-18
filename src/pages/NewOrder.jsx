import { useState, useMemo } from "react";
import { Plus, Trash2, PackageCheck, X, Pencil } from "lucide-react";
import { PLATFORMS, CATEGORIES, PAYMENT_STATUSES, CURRENCIES, CURRENCY_SYMBOLS } from "../lib/constants.js";
import { nextId, breakdownByCurrency, paymentProgress, paymentProgressStyle, money } from "../lib/helpers.js";
import { db } from "../lib/db.js";
import ImageDropzone from "../components/ImageDropzone.jsx";

function blankItem() { return { id: nextId(), category: CATEGORIES[0], description: "", size: "", qty: 1, currency: "GBP", unitPrice: 0, weightKg: 0, serviceChargePercent: 0, ready: true, image: null }; }

export default function NewOrderForm({ addOrder, setPage, greetName = "Harriet" }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [manualMode, setManualMode] = useState(false);
  const [manual, setManual] = useState({ name: "", phone: "", location: "", ucin: "" });

  const [platform, setPlatform] = useState("WhatsApp");
  const [paymentStatus, setPaymentStatus] = useState("Pending");
  const [amountPaid, setAmountPaid] = useState({ GBP: 0, USD: 0, GHS: 0 });
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState([]);
  const [itemPanel, setItemPanel] = useState(null); // { draft, editingId } | null
  const [toast, setToast] = useState(false);
  const [customerCount, setCustomerCount] = useState(null);

  useMemo(() => { db.listCustomers().then((c) => setCustomerCount(c.length)); }, []);

  const onQueryChange = async (val) => {
    setQuery(val);
    setShowSuggestions(true);
    const results = await db.searchCustomers(val);
    setSuggestions(results);
  };

  const openAddItem = () => setItemPanel({ draft: blankItem(), editingId: null });
  const openEditItem = (it) => setItemPanel({ draft: { ...it }, editingId: it.id });
  const closeItemPanel = () => setItemPanel(null);
  const updateDraft = (field, value) => setItemPanel((p) => (p ? { ...p, draft: { ...p.draft, [field]: value } } : p));
  const draftValid = itemPanel && itemPanel.draft.description.trim() && Number(itemPanel.draft.qty) > 0;
  const saveItemPanel = () => {
    if (!itemPanel || !draftValid) return;
    const d = itemPanel.draft;
    setItems((prev) => (itemPanel.editingId ? prev.map((it) => (it.id === itemPanel.editingId ? d : it)) : [...prev, d]));
    setItemPanel(null);
  };
  const removeItem = (id) => setItems((prev) => prev.filter((it) => it.id !== id));

  const breakdown = breakdownByCurrency(items);
  const currenciesUsed = CURRENCIES.filter((c) => breakdown[c]);

  const customerReady = selectedCustomer || (manualMode && manual.name.trim());
  const canSubmit = customerReady && items.length > 0 && items.every((it) => it.description.trim() && it.qty > 0);

  const submit = async () => {
    if (!canSubmit) return;
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const id = `SBF-${dateStr.replace(/-/g, "")}-${Math.floor(100 + Math.random() * 900)}`;
    const customer = selectedCustomer
      ? { name: selectedCustomer.customerName, ucin: selectedCustomer.ucin, location: selectedCustomer.location || "—", phone: selectedCustomer.phone || "—" }
      : { name: manual.name.trim(), ucin: manual.ucin.trim() || `UCIN-${Math.floor(3000 + Math.random() * 900)}`, location: manual.location.trim() || "—", phone: manual.phone.trim() || "—" };
    const order = {
      id, stage: "Awaiting UK", platform, paymentStatus, createdDate: dateStr, preparedBy: greetName, customer,
      isNewCustomer: manualMode,
      items: items.map((it) => ({
        ...it,
        qty: Number(it.qty),
        unitPrice: Number(it.unitPrice) || 0,
        weightKg: 0,
        serviceChargePercent: 0, // set later, at packaging, once the item has been weighed
      })),
      amountPaid: { GBP: Number(amountPaid.GBP) || 0, USD: Number(amountPaid.USD) || 0, GHS: Number(amountPaid.GHS) || 0 },
      orderNotes: notes,
    };
    await db.createOrder(order); // TODO(supabase): persists remotely once wired up
    addOrder(order);
    setToast(true);
    setTimeout(() => { setToast(false); setPage("orders"); }, 900);
  };

  const inputCls = "w-full px-3 py-2 text-[13.5px] border border-gray-300 rounded-lg outline-none focus:border-violet-500 focus:ring-1 focus:ring-violet-200 transition-colors";
  const labelCls = "text-[12.5px] font-medium text-gray-600 mb-1 block";

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-6 sm:py-7">
        <div className="flex items-center justify-between mb-5 gap-3">
          <div>
            <div className="text-[17px] sm:text-[19px] font-semibold text-gray-900">New Order</div>
            <div className="text-[12.5px] sm:text-[13px] text-gray-500">Search a customer or add a new one, then list the items.</div>
          </div>
          <button onClick={() => setPage("orders")} className="text-[13px] text-violet-600 font-medium hover:underline shrink-0">← Back</button>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold text-gray-900 text-[14.5px]">Step 1 — Customer</div>
            {!manualMode && <button onClick={() => { setManualMode(true); setSelectedCustomer(null); }} className="text-[12.5px] text-violet-600 font-medium hover:underline">+ New customer</button>}
          </div>

          {!manualMode ? (
            selectedCustomer ? (
              <div className="flex items-center justify-between bg-violet-50 border border-violet-200 rounded-lg px-3.5 py-2.5">
                <div>
                  <div className="text-[13.5px] font-semibold text-gray-900">{selectedCustomer.customerName}</div>
                  <div className="text-[11.5px] text-gray-500">{selectedCustomer.ucin} · {selectedCustomer.location || "—"} {selectedCustomer.phone && `· ${selectedCustomer.phone}`}</div>
                </div>
                <button onClick={() => { setSelectedCustomer(null); setQuery(""); }} className="text-[12px] text-gray-500 hover:text-red-500 font-medium">Change</button>
              </div>
            ) : (
              <div className="relative">
                <label className={labelCls}>Search customer</label>
                <input className={inputCls} placeholder="Name, phone, UCIN, or email…" value={query} onChange={(e) => onQueryChange(e.target.value)} onFocus={() => setShowSuggestions(true)} />
                {showSuggestions && query.trim() && (
                  <div className="absolute z-20 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg max-h-64 overflow-y-auto">
                    {suggestions.length === 0 && <div className="px-3.5 py-2.5 text-[12.5px] text-gray-400">No matches — try "+ New customer" above.</div>}
                    {suggestions.map((c) => (
                      <button key={c.id} onClick={() => { setSelectedCustomer(c); setShowSuggestions(false); }} className="w-full text-left px-3.5 py-2.5 hover:bg-gray-50 border-b border-gray-50 last:border-0">
                        <div className="text-[13px] font-medium text-gray-900">{c.customerName}</div>
                        <div className="text-[11.5px] text-gray-500">{c.ucin} · {c.location || "—"} {c.phone && `· ${c.phone}`}</div>
                      </button>
                    ))}
                  </div>
                )}
                <div className="text-[11px] text-gray-400 mt-1.5">{(customerCount ?? 0).toLocaleString()} customers on file</div>
              </div>
            )
          ) : (
            <div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className={labelCls}>Customer name *</label><input className={inputCls} value={manual.name} onChange={(e) => setManual((m) => ({ ...m, name: e.target.value }))} /></div>
                <div><label className={labelCls}>Phone</label><input className={inputCls} value={manual.phone} onChange={(e) => setManual((m) => ({ ...m, phone: e.target.value }))} /></div>
                <div><label className={labelCls}>Location</label><input className={inputCls} value={manual.location} onChange={(e) => setManual((m) => ({ ...m, location: e.target.value }))} /></div>
                <div><label className={labelCls}>UCIN (optional)</label><input className={inputCls} placeholder="Auto-generated if blank" value={manual.ucin} onChange={(e) => setManual((m) => ({ ...m, ucin: e.target.value }))} /></div>
              </div>
              <button onClick={() => setManualMode(false)} className="text-[12px] text-gray-500 hover:text-violet-600 mt-3">← Search existing customers instead</button>
            </div>
          )}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold text-gray-900 text-[14.5px]">Step 2 — Order Details</div>
            <div className="flex items-center gap-2 text-[12.5px] text-gray-500"><span>Prepared by</span><span className="px-2.5 py-1 rounded-lg bg-gray-100 font-medium text-gray-700">{greetName}</span></div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div><label className={labelCls}>Platform</label><select className={inputCls} value={platform} onChange={(e) => setPlatform(e.target.value)}>{PLATFORMS.map((p) => <option key={p}>{p}</option>)}</select></div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold text-gray-900 text-[14.5px]">Step 3 — Items ({items.length})</div>
            <button onClick={openAddItem} className="flex items-center gap-1 text-[12.5px] font-medium text-violet-600 hover:underline"><Plus size={14} /> Add item</button>
          </div>

          {items.length === 0 ? (
            <button onClick={openAddItem} className="w-full text-center py-8 border border-dashed border-gray-300 rounded-lg text-[13px] text-gray-400 hover:text-violet-600 hover:border-violet-300 transition-colors">
              No items yet — click to add the first one
            </button>
          ) : (
            <div className="flex flex-col gap-2">
              {items.map((it) => (
                <div key={it.id} className="flex items-center gap-3 border border-gray-200 rounded-lg p-2.5 sm:p-3">
                  {it.image ? <img src={it.image} alt="" className="w-11 h-11 rounded-md object-cover shrink-0 border border-gray-100" /> : <div className="w-11 h-11 rounded-md bg-gray-100 shrink-0" />}
                  <div className="min-w-0 flex-1">
                    <div className="text-[13px] font-semibold text-gray-900 truncate">{it.description || "Untitled item"}</div>
                    <div className="text-[11.5px] text-gray-500 truncate">{it.category}{it.size ? ` · ${it.size}` : ""} · Qty {it.qty} · {CURRENCY_SYMBOLS[it.currency]}{Number(it.unitPrice || 0).toFixed(2)}</div>
                  </div>
                  <button onClick={() => openEditItem(it)} className="text-gray-400 hover:text-violet-600 transition-colors shrink-0 p-1"><Pencil size={14} /></button>
                  <button onClick={() => removeItem(it.id)} className="text-gray-400 hover:text-red-500 transition-colors shrink-0 p-1"><Trash2 size={14} /></button>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4"><label className={labelCls}>Order notes</label><textarea rows={3} className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything the UK or Ghana team should know…" /></div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 mb-5">
          <div className="font-semibold text-gray-900 text-[14.5px] mb-3">Receipt</div>
          {currenciesUsed.length === 0 && <div className="text-[12.5px] text-gray-400 italic">Add an item to see the receipt.</div>}
          <div className="flex flex-col gap-4">
            {currenciesUsed.map((cur) => {
              const b = breakdown[cur];
              const sym = CURRENCY_SYMBOLS[cur];
              const paid = Number(amountPaid[cur]) || 0;
              const balance = b.total - paid;
              return (
                <div key={cur} className="border border-gray-100 rounded-lg p-3.5 bg-gray-50/50">
                  <div className="text-[12.5px] font-semibold text-gray-700 mb-2">{cur}</div>
                  <div className="flex flex-col gap-1 text-[13px]">
                    <div className="flex items-center justify-between"><span className="text-gray-500">Subtotal</span><span className="text-gray-900">{money(b.subtotal, sym)}</span></div>
                    {cur === "GBP" && <div className="flex items-center justify-between"><span className="text-gray-500">Service charge</span><span className="text-gray-900">{money(b.serviceCharge, sym)}</span></div>}
                    {cur === "GBP" && <div className="text-[11px] text-gray-400 italic -mt-0.5">Added after packaging weigh-in</div>}
                    <div className="flex items-center justify-between font-semibold border-t border-gray-200 pt-1 mt-1"><span className="text-gray-700">Total</span><span className="text-gray-900">{money(b.total, sym)}</span></div>
                    <div className="flex items-center justify-between mt-1.5">
                      <label className="text-gray-500">Amount paid</label>
                      <input type="number" min={0} className="w-28 px-2 py-1 text-[13px] border border-gray-300 rounded-md outline-none focus:border-violet-500 text-right" value={amountPaid[cur]} onChange={(e) => setAmountPaid((p) => ({ ...p, [cur]: e.target.value }))} />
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
            const statuses = currenciesUsed.map((cur) => paymentProgress(breakdown[cur].total, Number(amountPaid[cur]) || 0)).filter(Boolean);
            const overall = statuses.every((s) => s === "Fully Paid") ? "Fully Paid" : statuses.every((s) => s === "Awaiting Payment") ? "Awaiting Payment" : "Partly Paid";
            return (
              <div className={`flex items-center justify-between text-[13px] font-semibold rounded-lg border px-3 py-2 mt-4 ${paymentProgressStyle(overall)}`}>
                <span>Price paid</span><span>{overall}</span>
              </div>
            );
          })()}
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 mb-5">
          <div className="font-semibold text-gray-900 text-[14.5px] mb-1">Step 4 — Payment Status</div>
          <div className="text-[12px] text-gray-500 mb-3">Set this last, once the amounts paid above reflect what the customer has actually settled.</div>
          <div className="max-w-xs"><select className={inputCls} value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>{PAYMENT_STATUSES.map((p) => <option key={p}>{p}</option>)}</select></div>
        </div>

        <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3">
          <button onClick={submit} disabled={!canSubmit} className={`px-5 py-2.5 rounded-lg text-[13.5px] font-semibold transition-colors ${canSubmit ? "bg-violet-600 text-white hover:bg-violet-700" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}>
            Submit order → Awaiting UK
          </button>
        </div>
      </div>

      {itemPanel && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div className="absolute inset-0 bg-black/40" onClick={closeItemPanel} />
          <div className="relative w-full sm:w-[440px] h-full bg-white shadow-2xl overflow-y-auto flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 sticky top-0 bg-white z-10">
              <div className="font-semibold text-gray-900 text-[15px]">{itemPanel.editingId ? "Edit item" : "Add item"}</div>
              <button onClick={closeItemPanel} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="p-5 flex flex-col gap-4 flex-1">
              <div><label className={labelCls}>Category</label><select className={inputCls} value={itemPanel.draft.category} onChange={(e) => updateDraft("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></div>
              <div><label className={labelCls}>Description *</label><input autoFocus className={inputCls} placeholder="e.g. Black Long Silk Dress" value={itemPanel.draft.description} onChange={(e) => updateDraft("description", e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Size</label><input className={inputCls} placeholder="e.g. M, 12 (optional)" value={itemPanel.draft.size} onChange={(e) => updateDraft("size", e.target.value)} /></div>
                <div><label className={labelCls}>Quantity *</label><input type="number" min={1} className={inputCls} value={itemPanel.draft.qty} onChange={(e) => updateDraft("qty", e.target.value)} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={labelCls}>Currency</label><select className={inputCls} value={itemPanel.draft.currency} onChange={(e) => updateDraft("currency", e.target.value)}>{CURRENCIES.map((c) => <option key={c} value={c}>{CURRENCY_SYMBOLS[c]} {c}</option>)}</select></div>
                <div><label className={labelCls}>Unit price ({CURRENCY_SYMBOLS[itemPanel.draft.currency]})</label><input type="number" min={0} className={inputCls} value={itemPanel.draft.unitPrice} onChange={(e) => updateDraft("unitPrice", e.target.value)} /></div>
              </div>
              {itemPanel.draft.currency === "GBP" && (
                <div className="text-[11.5px] text-gray-400 italic -mt-2">Service charge is added later, at packaging, once the item has been weighed.</div>
              )}
              <div>
                <label className={labelCls}>Item image</label>
                <ImageDropzone value={itemPanel.draft.image} onChange={(img) => updateDraft("image", img)} />
              </div>
            </div>
            <div className="p-5 border-t border-gray-100 sticky bottom-0 bg-white flex gap-2">
              <button onClick={closeItemPanel} className="flex-1 px-4 py-2.5 rounded-lg text-[13.5px] font-medium text-gray-600 border border-gray-300 hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={saveItemPanel} disabled={!draftValid} className={`flex-1 px-4 py-2.5 rounded-lg text-[13.5px] font-semibold transition-colors ${draftValid ? "bg-violet-600 text-white hover:bg-violet-700" : "bg-gray-200 text-gray-400 cursor-not-allowed"}`}>
                {itemPanel.editingId ? "Save changes" : "Add item"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <div className="fixed bottom-6 right-6 bg-gray-900 text-white text-[13px] px-4 py-3 rounded-xl shadow-lg flex items-center gap-2"><PackageCheck size={15} className="text-emerald-400" /> Order created and placed in Awaiting UK</div>}
    </div>
  );
}
