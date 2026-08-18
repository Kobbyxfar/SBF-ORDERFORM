export const STAGES = [
  { key: "Awaiting UK", color: "#DC2626", dot: "bg-red-500" },
  { key: "In UK", color: "#2563EB", dot: "bg-blue-600" },
  { key: "In Transit", color: "#D97706", dot: "bg-amber-600" },
  { key: "Checked & Sorted by", color: "#059669", dot: "bg-emerald-600" },
  { key: "Verified by", color: "#7C3AED", dot: "bg-violet-600" },
  { key: "2nd Verification & Packaging", color: "#0891B2", dot: "bg-cyan-600" },
  { key: "Ready for Delivery", color: "#DB2777", dot: "bg-pink-600" },
  { key: "Delivered", color: "#4B5563", dot: "bg-gray-500" },
];

// Only the UK team (or Admin) can drag/move orders OUT of these stages.
// Reps can freely move anything from "In Transit" onward.
export const UK_ONLY_STAGES = ["Awaiting UK", "In UK"];

export const PLATFORMS = ["WhatsApp", "Instagram", "Facebook", "Snapchat"];
export const CATEGORIES = ["Man", "Woman", "General", "Outlet", "Kids", "Health & Beauty"];
export const CURRENCIES = ["GBP", "USD", "GHS"];
export const CURRENCY_SYMBOLS = { GBP: "£", USD: "$", GHS: "₵" };
export const DEFAULT_SERVICE_CHARGE_PCT = 4.6;
export const MAX_CONSIGNMENT_BOXES = 12; // a consignment typically runs ~10 boxes
export const PAYMENT_STATUSES = ["Pending", "Part Paid", "Fully Paid", "On Hold"];
export const ROLES = ["Sales Rep", "UK Team", "Manager", "Admin"];

export const canSeeFinancials = (role) => role === "Admin" || role === "UK Team" || role === "Manager";
export const canEditUKStages = (role) => role === "UK Team" || role === "Admin";
// An order can only leave "Checked & Sorted by" once the sorter AND a
// second, different rep have each ticked their confirmation.
export const canAdvanceToVerified = (order) => !!order.sortedBy && !!order.verifiedBy && order.sortedBy.trim().toLowerCase() !== order.verifiedBy.trim().toLowerCase();
// An order can only leave "2nd Verification & Packaging" once a third,
// different rep has ticked final verification & packaging — so three
// distinct reps (sorted, verified, packaged) confirm before delivery.
export const canAdvanceToDelivery = (order) => {
  const a = order.sortedBy?.trim().toLowerCase();
  const b = order.verifiedBy?.trim().toLowerCase();
  const c = order.packagedBy?.trim().toLowerCase();
  return !!a && !!b && !!c && a !== b && b !== c && a !== c;
};
// True only when every item in the order is marked ready to move forward.
export const orderFullyReady = (order) => order.items.every((it) => it.ready !== false);

export const NAV_MAIN = [
  { key: "dashboard", label: "Dashboard", icon: "LayoutDashboard" },
  { key: "neworder", label: "New Order", icon: "PlusCircle" },
  { key: "orders", label: "Orders", icon: "ClipboardList" },
  { key: "customers", label: "Customers", icon: "Users" },
  { key: "payments", label: "Payments", icon: "CreditCard" },
  { key: "reports", label: "Reports", icon: "BarChart3" },
];
export const NAV_PORTALS = [
  { key: "ukportal", label: "UK Portal", flag: "GB" },
  { key: "ghportal", label: "Ghana Portal", flag: "GH" },
];
export const NAV_SETTINGS = [
  { key: "users", label: "Users" },
  { key: "teams", label: "Teams" },
  { key: "settings", label: "Settings" },
];

export const PLATFORM_COLORS = { WhatsApp: "#22C55E", Instagram: "#EC4899", Facebook: "#3B82F6", Snapchat: "#EAB308" };
