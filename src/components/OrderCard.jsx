import { Lock, AlertTriangle } from "lucide-react";
import { Badge } from "./Shared.jsx";
import { orderTotals, money, paymentBadgeStyle } from "../lib/helpers.js";
import { PLATFORM_COLORS } from "../lib/constants.js";

export default function OrderCard({ order, draggable, onDragStart, onClick, locked }) {
  const totals = orderTotals(order);
  const firstItem = order.items[0];
  const extra = order.items.length - 1;
  const notReadyCount = order.items.filter((it) => it.ready === false).length;

  return (
    <div draggable={draggable} onDragStart={draggable ? onDragStart : undefined} onClick={onClick}
      className={`group bg-white border rounded-xl p-3 mb-2.5 cursor-pointer transition-all hover:shadow-md ${locked ? "border-gray-200 opacity-80" : "border-gray-200 hover:border-violet-300"}`}>
      <div className="flex items-start justify-between mb-1.5 gap-2">
        <span className="text-[12px] font-semibold text-violet-700 truncate">{order.id}</span>
        <div className="flex items-center gap-1 shrink-0">
          {locked && <Lock size={11} className="text-gray-400" />}
          <Badge className={paymentBadgeStyle(order.paymentStatus)}>{order.paymentStatus}</Badge>
        </div>
      </div>
      <div className="text-[13.5px] font-semibold text-gray-900 leading-tight truncate">{order.customer.name}</div>
      <div className="text-[12.5px] text-gray-500 mt-0.5 truncate">{firstItem.description}{extra > 0 && <span className="text-gray-400"> +{extra} more</span>}</div>
      <div className="flex items-center justify-between mt-1.5">
        <span className="text-[11.5px] text-gray-400">Qty {firstItem.qty}{firstItem.size ? ` · ${firstItem.size}` : ""}</span>
        <span className="text-[11.5px] font-medium" style={{ color: PLATFORM_COLORS[order.platform] }}>{order.platform}</span>
      </div>
      {order.consignment && (
        <div className="flex items-center gap-1 mt-1.5 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-md px-1.5 py-0.5 w-fit truncate max-w-full">
          📦 {order.consignment}{(() => { const boxes = [...new Set(order.items.flatMap((it) => it.boxes || []))].sort((a, b) => a - b); return boxes.length ? ` · Box ${boxes.join(", ")}` : ""; })()}
        </div>
      )}
      {notReadyCount > 0 && (
        <div className="flex items-center gap-1 mt-1.5 text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-1.5 py-0.5 w-fit">
          <AlertTriangle size={11} /> {order.items.length - notReadyCount}/{order.items.length} items ready
        </div>
      )}
      <div className="flex items-center justify-between mt-1.5 pt-1.5 border-t border-gray-100">
        <span className="text-[11px] text-gray-400">by {order.preparedBy} · {order.createdDate.slice(5)}</span>
        <span className="text-[12px] font-semibold text-gray-700">{totals.gbp > 0 ? money(totals.gbp, "£") : totals.usd > 0 ? money(totals.usd, "$") : totals.ghs > 0 ? money(totals.ghs, "₵") : "—"}</span>
      </div>
    </div>
  );
}
