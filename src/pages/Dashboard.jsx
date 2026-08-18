import { useMemo } from "react";
import {
  ClipboardList, Truck, Globe, Search, ShieldCheck, PackageCheck, CreditCard, UserPlus, ClipboardCheck, PackageSearch,
} from "lucide-react";
import OrderCard from "../components/OrderCard.jsx";
import { STAGES, UK_ONLY_STAGES, PLATFORMS, PLATFORM_COLORS, canSeeFinancials } from "../lib/constants.js";
import { orderTotals, money } from "../lib/helpers.js";

export default function Dashboard({ orders, role, currentUserName, setPage, openOrder }) {
  const stats = useMemo(() => {
    const byStage = {};
    STAGES.forEach((s) => (byStage[s.key] = 0));
    let pendingPayments = 0, full = 0, part = 0, onHold = 0, pending = 0, gbp = 0, usd = 0, ghs = 0, serviceCharge = 0;
    orders.forEach((o) => {
      byStage[o.stage] = (byStage[o.stage] || 0) + 1;
      if (o.paymentStatus === "Pending") { pendingPayments++; pending++; }
      if (o.paymentStatus === "Fully Paid") full++;
      if (o.paymentStatus === "Part Paid") part++;
      if (o.paymentStatus === "On Hold") onHold++;
      const t = orderTotals(o); gbp += t.gbp; usd += t.usd; ghs += t.ghs; serviceCharge += t.serviceCharge;
    });
    return { byStage, pendingPayments, full, part, onHold, pending, gbp, usd, ghs, serviceCharge, total: orders.length };
  }, [orders]);

  const platformCounts = useMemo(() => {
    const counts = {}; PLATFORMS.forEach((p) => (counts[p] = 0));
    orders.forEach((o) => (counts[o.platform] = (counts[o.platform] || 0) + 1));
    const total = orders.length || 1;
    return PLATFORMS.map((p) => ({ name: p, count: counts[p], pct: Math.round((counts[p] / total) * 100) })).sort((a, b) => b.count - a.count);
  }, [orders]);

  const paidTotal = stats.full + stats.part + stats.onHold + stats.pending || 1;
  const showFinancials = canSeeFinancials(role);

  // Personal activity — never includes payment/financial figures, so it's
  // visible to everyone regardless of role.
  const myActivity = useMemo(() => {
    const myOrders = orders.filter((o) => o.preparedBy === currentUserName);
    const accountsCreated = myOrders.filter((o) => o.isNewCustomer).length;
    const itemsSorted = orders.filter((o) => o.sortedBy === currentUserName).reduce((sum, o) => sum + o.items.length, 0);
    const itemsVerified = orders.filter((o) => o.verifiedBy === currentUserName).reduce((sum, o) => sum + o.items.length, 0);
    const itemsPackaged = orders.filter((o) => o.packagedBy === currentUserName).reduce((sum, o) => sum + o.items.length, 0);
    const recent = [...myOrders].sort((a, b) => (a.createdDate < b.createdDate ? 1 : -1)).slice(0, 4);
    return { ordersCreated: myOrders.length, accountsCreated, itemsSorted, itemsVerified, itemsPackaged, recent };
  }, [orders, currentUserName]);

  const kpis = [
    { label: "Total Orders", value: stats.total, icon: PackageCheck, color: "#7C3AED" },
    { label: "Awaiting UK", value: stats.byStage["Awaiting UK"], icon: ClipboardList, color: "#DC2626" },
    { label: "In UK", value: stats.byStage["In UK"], icon: Truck, color: "#2563EB" },
    { label: "In Transit", value: stats.byStage["In Transit"], icon: Globe, color: "#D97706" },
    { label: "Checked & Sorted", value: stats.byStage["Checked & Sorted by"], icon: Search, color: "#059669" },
    { label: "Verified", value: stats.byStage["Verified by"], icon: ShieldCheck, color: "#7C3AED" },
    { label: "Ready to Deliver", value: stats.byStage["Ready for Delivery"], icon: PackageCheck, color: "#DB2777" },
    { label: "Pending Payments", value: stats.pendingPayments, icon: CreditCard, color: "#DC2626" },
  ];
  const previewStages = STAGES.slice(0, 5);

  return (
    <div className="p-4 sm:p-7 overflow-y-auto flex-1 bg-gray-50">
      {showFinancials && (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-3 mb-5">
            {kpis.map((k) => {
              const Icon = k.icon;
              return (
                <div key={k.label} className="bg-white border border-gray-200 rounded-xl p-3.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: `${k.color}18` }}>
                    <Icon size={15} style={{ color: k.color }} />
                  </div>
                  <div className="text-xl font-bold text-gray-900 leading-none">{k.value}</div>
                  <div className="text-[11.5px] text-gray-500 mt-1">{k.label}</div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-3 mb-6">
            {[
              { label: "Sales (GBP)", value: money(stats.gbp, "£") },
              { label: "Sales (USD)", value: money(stats.usd, "$") },
              { label: "Sales (GHS)", value: money(stats.ghs, "₵") },
              { label: "Service Charges", value: money(stats.serviceCharge, "£") },
              { label: "Full Payments", value: stats.full, big: true },
              { label: "Part Payments", value: stats.part, big: true },
              { label: "On Hold", value: stats.onHold, big: true },
            ].map((c) => (
              <div key={c.label} className="bg-white border border-gray-200 rounded-xl px-4 py-3">
                <div className="text-[11.5px] text-gray-500">{c.label}</div>
                <div className={`font-bold text-gray-900 mt-0.5 ${c.big ? "text-lg" : "text-[15px]"}`}>{c.value}</div>
              </div>
            ))}
          </div>
        </>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5 mb-6">
        <div className="font-semibold text-gray-900 text-[15px] mb-3">My Activity</div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
          {[
            { label: "Orders Created", value: myActivity.ordersCreated, icon: ClipboardList, color: "#7C3AED" },
            { label: "Accounts Created", value: myActivity.accountsCreated, icon: UserPlus, color: "#2563EB" },
            { label: "Items Sorted", value: myActivity.itemsSorted, icon: Search, color: "#059669" },
            { label: "Items Verified", value: myActivity.itemsVerified, icon: ClipboardCheck, color: "#DB2777" },
            { label: "Items Packaged", value: myActivity.itemsPackaged, icon: PackageSearch, color: "#0891B2" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="border border-gray-100 rounded-lg p-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center mb-2" style={{ background: `${k.color}18` }}>
                  <Icon size={13} style={{ color: k.color }} />
                </div>
                <div className="text-lg font-bold text-gray-900 leading-none">{k.value}</div>
                <div className="text-[11px] text-gray-500 mt-1">{k.label}</div>
              </div>
            );
          })}
        </div>
        {myActivity.recent.length > 0 && (
          <div>
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-2">Your recent orders</div>
            <div className="flex flex-col gap-1.5">
              {myActivity.recent.map((o) => (
                <div key={o.id} onClick={() => { setPage("orders"); openOrder(o.id); }} className="flex items-center justify-between text-[12.5px] px-2.5 py-1.5 rounded-lg hover:bg-gray-50 cursor-pointer">
                  <span className="text-violet-700 font-medium">{o.id}</span>
                  <span className="text-gray-600 truncate flex-1 mx-2">{o.customer.name}</span>
                  <span className="text-gray-400">{o.stage}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-white border border-gray-200 rounded-xl p-4 sm:p-5 overflow-hidden">
          <div className="flex items-center justify-between mb-4">
            <div className="font-semibold text-gray-900 text-[15px]">Orders Workflow <span className="text-gray-400 font-normal text-[13px]">{stats.total} total</span></div>
            <button onClick={() => setPage("orders")} className="text-[13px] text-violet-600 font-medium hover:underline">View all →</button>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1">
            {previewStages.map((s) => {
              const stageOrders = orders.filter((o) => o.stage === s.key).slice(0, 3);
              const locked = UK_ONLY_STAGES.includes(s.key) && !(role === "UK Team" || role === "Admin");
              return (
                <div key={s.key} className="w-[180px] shrink-0">
                  <div className="flex items-center gap-1.5 mb-2">
                    <span className={`w-1.5 h-1.5 rounded-full ${s.dot} shrink-0`} />
                    <span className="text-[12px] font-medium text-gray-700 truncate">{s.key}</span>
                    <span className="ml-auto text-[10px] bg-gray-100 text-gray-500 rounded-full w-4 h-4 flex items-center justify-center shrink-0">{stats.byStage[s.key]}</span>
                  </div>
                  {stageOrders.length === 0 && <div className="text-[11px] text-gray-300 italic py-2">No orders</div>}
                  {stageOrders.map((o) => (
                    <div key={o.id} onClick={() => { setPage("orders"); openOrder(o.id); }} className="mb-2">
                      <OrderCard order={o} draggable={false} locked={locked} onClick={() => {}} />
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-5">
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="font-semibold text-gray-900 text-[15px] mb-3">Top Platforms</div>
            <div className="flex flex-col gap-2 mb-3">
              {platformCounts.map((p) => (
                <div key={p.name} className="flex items-center justify-between text-[13px]">
                  <span className="flex items-center gap-1.5 text-gray-600"><span className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[p.name] }} />{p.name}</span>
                  <span className="text-gray-500">{p.pct}% <span className="text-gray-400">({p.count})</span></span>
                </div>
              ))}
            </div>
            <div className="flex h-2 rounded-full overflow-hidden">
              {platformCounts.map((p) => <div key={p.name} style={{ width: `${p.pct}%`, background: PLATFORM_COLORS[p.name] }} />)}
            </div>
          </div>

          {showFinancials && (
            <div className="bg-white border border-gray-200 rounded-xl p-5">
              <div className="font-semibold text-gray-900 text-[15px] mb-3">Payment Overview</div>
              <div className="flex flex-col gap-3">
                {[
                  { label: "Fully Paid", value: stats.full, color: "bg-emerald-500" },
                  { label: "Part Paid", value: stats.part, color: "bg-amber-500" },
                  { label: "Pending", value: stats.pending, color: "bg-red-500" },
                  { label: "On Hold", value: stats.onHold, color: "bg-gray-400" },
                ].map((r) => (
                  <div key={r.label}>
                    <div className="flex items-center justify-between text-[12.5px] mb-1">
                      <span className="text-gray-600">{r.label}</span>
                      <span className="text-gray-500">{Math.round((r.value / paidTotal) * 100)}% ({r.value})</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className={`h-full ${r.color}`} style={{ width: `${(r.value / paidTotal) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
