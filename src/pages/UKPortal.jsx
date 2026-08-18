import { useMemo } from "react";
import {
  Globe2, PackageCheck, Truck, ClipboardList, Wallet, TrendingUp, Users, Boxes,
  ShieldCheck, Scale, ArrowRight, Clock, CheckCircle2, AlertTriangle,
} from "lucide-react";
import { STAGES, PLATFORMS, PLATFORM_COLORS, MAX_CONSIGNMENT_BOXES } from "../lib/constants.js";
import { orderTotals, breakdownByCurrency, money } from "../lib/helpers.js";

export default function UKPortal({ orders, setPage, openOrder }) {
  const stats = useMemo(() => {
    const byStage = {};
    STAGES.forEach((s) => (byStage[s.key] = 0));
    let gbp = 0, usd = 0, ghs = 0, serviceCharge = 0, outstandingGBP = 0, outstandingUSD = 0, outstandingGHS = 0;
    let full = 0, part = 0, pending = 0, onHold = 0;
    orders.forEach((o) => {
      byStage[o.stage] = (byStage[o.stage] || 0) + 1;
      const t = orderTotals(o);
      gbp += t.gbp; usd += t.usd; ghs += t.ghs; serviceCharge += t.serviceCharge;
      const breakdown = breakdownByCurrency(o.items);
      outstandingGBP += Math.max(0, (breakdown.GBP?.total || 0) - (o.amountPaid?.GBP || 0));
      outstandingUSD += Math.max(0, (breakdown.USD?.total || 0) - (o.amountPaid?.USD || 0));
      outstandingGHS += Math.max(0, (breakdown.GHS?.total || 0) - (o.amountPaid?.GHS || 0));
      if (o.paymentStatus === "Fully Paid") full++;
      else if (o.paymentStatus === "Part Paid") part++;
      else if (o.paymentStatus === "On Hold") onHold++;
      else pending++;
    });
    return { byStage, gbp, usd, ghs, serviceCharge, outstandingGBP, outstandingUSD, outstandingGHS, full, part, pending, onHold, total: orders.length };
  }, [orders]);

  const consignments = useMemo(() => {
    const map = new Map();
    orders.forEach((o) => {
      if (!o.consignment) return;
      if (!map.has(o.consignment)) map.set(o.consignment, { name: o.consignment, orders: 0, items: 0, boxes: new Set(), value: 0 });
      const c = map.get(o.consignment);
      c.orders += 1;
      c.items += o.items.length;
      o.items.forEach((it) => (it.boxes || []).forEach((b) => c.boxes.add(b)));
      c.value += orderTotals(o).gbp;
    });
    return [...map.values()].sort((a, b) => b.orders - a.orders);
  }, [orders]);

  const teamPerformance = useMemo(() => {
    const map = new Map();
    const bump = (name, field) => {
      if (!name) return;
      const key = name.trim();
      if (!map.has(key)) map.set(key, { name: key, sorted: 0, verified: 0, packaged: 0 });
      map.get(key)[field] += 1;
    };
    orders.forEach((o) => { bump(o.sortedBy, "sorted"); bump(o.verifiedBy, "verified"); bump(o.packagedBy, "packaged"); });
    return [...map.values()].map((r) => ({ ...r, total: r.sorted + r.verified + r.packaged })).sort((a, b) => b.total - a.total);
  }, [orders]);

  const recentActivity = useMemo(() => {
    return [...orders]
      .sort((a, b) => (a.createdDate < b.createdDate ? 1 : -1))
      .slice(0, 8)
      .map((o) => {
        const actor = o.packagedBy || o.verifiedBy || o.sortedBy || o.preparedBy;
        const action = o.packagedBy ? "packaged & verified" : o.verifiedBy ? "verified" : o.sortedBy ? "sorted" : "prepared";
        return { order: o, actor, action };
      });
  }, [orders]);

  const platformCounts = useMemo(() => {
    const counts = {}; PLATFORMS.forEach((p) => (counts[p] = 0));
    orders.forEach((o) => (counts[o.platform] = (counts[o.platform] || 0) + 1));
    const total = orders.length || 1;
    return PLATFORMS.map((p) => ({ name: p, count: counts[p], pct: Math.round((counts[p] / total) * 100) })).sort((a, b) => b.count - a.count);
  }, [orders]);

  const inboundStages = ["Awaiting UK", "In UK", "In Transit"];
  const maxStageCount = Math.max(1, ...STAGES.map((s) => stats.byStage[s.key] || 0));
  const paymentTotal = stats.full + stats.part + stats.pending + stats.onHold || 1;

  const kpis = [
    { label: "Awaiting UK", value: stats.byStage["Awaiting UK"], icon: ClipboardList, color: "#DC2626" },
    { label: "In UK", value: stats.byStage["In UK"], icon: Globe2, color: "#2563EB" },
    { label: "In Transit", value: stats.byStage["In Transit"], icon: Truck, color: "#D97706" },
    { label: "Active Consignments", value: consignments.length, icon: Boxes, color: "#0891B2" },
    { label: "Ready for Delivery", value: stats.byStage["Ready for Delivery"], icon: PackageCheck, color: "#DB2777" },
    { label: "Delivered", value: stats.byStage["Delivered"], icon: CheckCircle2, color: "#059669" },
  ];

  return (
    <div className="p-4 sm:p-7 overflow-y-auto flex-1 bg-gray-50">
      <div className="flex items-center justify-between mb-5 gap-3 flex-wrap">
        <div>
          <div className="text-[17px] sm:text-[19px] font-semibold text-gray-900 flex items-center gap-2">🇬🇧 UK Portal — Management Overview</div>
          <div className="text-[12.5px] sm:text-[13px] text-gray-500">Analytics, finances, and activity across the whole pipeline.</div>
        </div>
        <button onClick={() => setPage("orders")} className="flex items-center gap-1 text-[13px] text-violet-600 font-medium hover:underline shrink-0">Go to Orders Workflow <ArrowRight size={14} /></button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 mb-5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white border border-gray-200 rounded-xl p-3.5">
              <div className="w-8 h-8 rounded-lg flex items-center justify-center mb-2" style={{ background: `${k.color}18` }}>
                <Icon size={15} style={{ color: k.color }} />
              </div>
              <div className="text-xl font-bold text-gray-900 leading-none">{k.value || 0}</div>
              <div className="text-[11.5px] text-gray-500 mt-1">{k.label}</div>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 flex flex-col gap-5">
          {/* Finances */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 mb-4">
              <Wallet size={15} className="text-violet-600" />
              <div className="font-semibold text-gray-900 text-[15px]">Finances</div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              {[
                { label: "Sales (GBP)", value: money(stats.gbp, "£") },
                { label: "Sales (USD)", value: money(stats.usd, "$") },
                { label: "Sales (GHS)", value: money(stats.ghs, "₵") },
                { label: "Service Charges", value: money(stats.serviceCharge, "£") },
              ].map((c) => (
                <div key={c.label} className="border border-gray-100 rounded-lg px-3 py-2.5 bg-gray-50/50">
                  <div className="text-[11px] text-gray-500">{c.label}</div>
                  <div className="text-[15px] font-bold text-gray-900 mt-0.5">{c.value}</div>
                </div>
              ))}
            </div>
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-2">Outstanding balances</div>
            <div className="grid grid-cols-3 gap-3 mb-4">
              {[
                { label: "GBP", value: stats.outstandingGBP, sym: "£" },
                { label: "USD", value: stats.outstandingUSD, sym: "$" },
                { label: "GHS", value: stats.outstandingGHS, sym: "₵" },
              ].map((c) => (
                <div key={c.label} className={`rounded-lg px-3 py-2 border text-center ${c.value > 0 ? "border-amber-200 bg-amber-50" : "border-emerald-200 bg-emerald-50"}`}>
                  <div className={`text-[13px] font-bold ${c.value > 0 ? "text-amber-700" : "text-emerald-700"}`}>{money(c.value, c.sym)}</div>
                  <div className="text-[10.5px] text-gray-500">{c.label} owed</div>
                </div>
              ))}
            </div>
            <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-2">Payment status breakdown</div>
            <div className="flex flex-col gap-2.5">
              {[
                { label: "Fully Paid", value: stats.full, color: "bg-emerald-500" },
                { label: "Part Paid", value: stats.part, color: "bg-amber-500" },
                { label: "Pending", value: stats.pending, color: "bg-red-500" },
                { label: "On Hold", value: stats.onHold, color: "bg-gray-400" },
              ].map((r) => (
                <div key={r.label}>
                  <div className="flex items-center justify-between text-[12.5px] mb-1">
                    <span className="text-gray-600">{r.label}</span>
                    <span className="text-gray-500">{Math.round((r.value / paymentTotal) * 100)}% ({r.value})</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden"><div className={`h-full ${r.color}`} style={{ width: `${(r.value / paymentTotal) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>

          {/* Analytics */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 mb-4">
              <TrendingUp size={15} className="text-violet-600" />
              <div className="font-semibold text-gray-900 text-[15px]">Pipeline Analytics</div>
            </div>
            <div className="flex flex-col gap-2 mb-5">
              {STAGES.map((s) => {
                const count = stats.byStage[s.key] || 0;
                return (
                  <div key={s.key} className="flex items-center gap-2.5">
                    <span className="w-[150px] sm:w-[190px] shrink-0 text-[12px] text-gray-600 truncate flex items-center gap-1.5"><span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />{s.key}</span>
                    <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(count / maxStageCount) * 100}%`, background: s.color }} /></div>
                    <span className="w-6 text-right text-[12px] font-semibold text-gray-700">{count}</span>
                  </div>
                );
              })}
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-2">Order source (platform)</div>
                <div className="flex flex-col gap-2">
                  {platformCounts.map((p) => (
                    <div key={p.name} className="flex items-center justify-between text-[12.5px]">
                      <span className="flex items-center gap-1.5 text-gray-600"><span className="w-2 h-2 rounded-full" style={{ background: PLATFORM_COLORS[p.name] }} />{p.name}</span>
                      <span className="text-gray-500">{p.pct}% <span className="text-gray-400">({p.count})</span></span>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-[11px] uppercase tracking-wide text-gray-400 font-medium mb-2">Inbound to UK ({inboundStages.reduce((n, s) => n + (stats.byStage[s] || 0), 0)} orders)</div>
                <div className="flex flex-col gap-2">
                  {inboundStages.map((s) => (
                    <div key={s} className="flex items-center justify-between text-[12.5px]">
                      <span className="text-gray-600">{s}</span>
                      <span className="font-semibold text-gray-800">{stats.byStage[s] || 0}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Team performance */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 mb-1">
              <Users size={15} className="text-violet-600" />
              <div className="font-semibold text-gray-900 text-[15px]">Rep Performance</div>
            </div>
            <div className="text-[11.5px] text-gray-500 mb-3">Ticks across the three-rep confirmation workflow: sorted → verified → packaged.</div>
            {teamPerformance.length === 0 && <div className="text-[12.5px] text-gray-400 italic">No confirmations ticked yet.</div>}
            <div className="flex flex-col gap-2">
              {teamPerformance.map((r) => (
                <div key={r.name} className="flex items-center gap-3 border border-gray-100 rounded-lg px-3 py-2 bg-gray-50/50">
                  <div className="w-7 h-7 rounded-full bg-violet-100 text-violet-700 flex items-center justify-center text-[12px] font-semibold shrink-0">{r.name[0]?.toUpperCase()}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-semibold text-gray-900 truncate">{r.name}</div>
                    <div className="flex items-center gap-2.5 text-[11px] text-gray-500 mt-0.5">
                      <span className="flex items-center gap-0.5"><ShieldCheck size={11} className="text-emerald-600" /> {r.sorted} sorted</span>
                      <span className="flex items-center gap-0.5"><ShieldCheck size={11} className="text-violet-600" /> {r.verified} verified</span>
                      <span className="flex items-center gap-0.5"><ShieldCheck size={11} className="text-cyan-600" /> {r.packaged} packaged</span>
                    </div>
                  </div>
                  <div className="text-[13px] font-bold text-gray-700 shrink-0">{r.total}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-5">
          {/* Recent activity */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 mb-3">
              <Clock size={15} className="text-violet-600" />
              <div className="font-semibold text-gray-900 text-[15px]">Recent Activity</div>
            </div>
            <div className="flex flex-col gap-2.5">
              {recentActivity.map(({ order: o, actor, action }) => (
                <button key={o.id} onClick={() => { setPage("orders"); openOrder(o.id); }} className="w-full text-left border border-gray-100 rounded-lg px-3 py-2 hover:border-violet-300 hover:bg-violet-50/30 transition-colors">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-semibold text-violet-700 truncate">{o.id}</span>
                    <span className="text-[10.5px] text-gray-400 shrink-0">{o.createdDate.slice(5)}</span>
                  </div>
                  <div className="text-[12px] text-gray-700 truncate">{o.customer.name} · {o.stage}</div>
                  <div className="text-[11px] text-gray-400 mt-0.5">{action} by <b className="text-gray-500">{actor}</b></div>
                </button>
              ))}
              {recentActivity.length === 0 && <div className="text-[12.5px] text-gray-400 italic">No orders yet.</div>}
            </div>
          </div>

          {/* Consignments */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 mb-3">
              <Scale size={15} className="text-violet-600" />
              <div className="font-semibold text-gray-900 text-[15px]">Consignments</div>
            </div>
            {consignments.length === 0 && <div className="text-[12.5px] text-gray-400 italic">No consignments assigned yet.</div>}
            <div className="flex flex-col gap-2.5">
              {consignments.map((c) => {
                const boxCount = c.boxes.size;
                const pct = Math.min(100, Math.round((boxCount / MAX_CONSIGNMENT_BOXES) * 100));
                return (
                  <div key={c.name} className="border border-gray-100 rounded-lg p-2.5 bg-gray-50/50">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[12.5px] font-semibold text-gray-900 flex items-center gap-1">📦 {c.name}</span>
                      <span className="text-[11px] text-gray-500">{c.orders} orders · {c.items} items</span>
                    </div>
                    <div className="flex items-center gap-2 mb-1">
                      <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-cyan-600" style={{ width: `${pct}%` }} /></div>
                      <span className="text-[10.5px] text-gray-500 shrink-0">{boxCount}/{MAX_CONSIGNMENT_BOXES} boxes</span>
                    </div>
                    <div className="text-[11px] text-gray-500">{money(c.value, "£")} value</div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Alerts */}
          <div className="bg-white border border-gray-200 rounded-xl p-4 sm:p-5">
            <div className="flex items-center gap-1.5 mb-3">
              <AlertTriangle size={15} className="text-amber-600" />
              <div className="font-semibold text-gray-900 text-[15px]">Needs Attention</div>
            </div>
            <div className="flex flex-col gap-2 text-[12px]">
              <div className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2">
                <span className="text-gray-600">Orders on hold</span>
                <span className="font-semibold text-gray-800">{stats.onHold}</span>
              </div>
              <div className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2">
                <span className="text-gray-600">Pending payments</span>
                <span className="font-semibold text-gray-800">{stats.pending}</span>
              </div>
              <div className="flex items-center justify-between border border-gray-100 rounded-lg px-3 py-2">
                <span className="text-gray-600">Awaiting UK receipt</span>
                <span className="font-semibold text-gray-800">{stats.byStage["Awaiting UK"] || 0}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
