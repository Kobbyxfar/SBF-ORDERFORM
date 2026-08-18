import {
  LayoutDashboard, PlusCircle, ClipboardList, Users, CreditCard, BarChart3,
  Settings as SettingsIcon, Send, X,
} from "lucide-react";
import { NAV_MAIN, NAV_PORTALS, NAV_SETTINGS, canSeeFinancials } from "../lib/constants.js";

const ICONS = { LayoutDashboard, PlusCircle, ClipboardList, Users, CreditCard, BarChart3 };

export default function Sidebar({ page, setPage, role, mobileOpen, setMobileOpen, isMobile }) {
  const go = (key) => { setPage(key); if (isMobile) setMobileOpen(false); };
  const visiblePortals = NAV_PORTALS.filter((item) => item.key !== "ukportal" || canSeeFinancials(role));

  const NavItem = ({ item }) => {
    const Icon = ICONS[item.icon];
    const active = page === item.key;
    return (
      <button onClick={() => go(item.key)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${active ? "bg-violet-600 text-white" : "text-gray-300 hover:bg-white/5 hover:text-white"}`}>
        <Icon size={16} strokeWidth={2} />
        <span className="truncate">{item.label}</span>
      </button>
    );
  };

  return (
    <>
      {isMobile && mobileOpen && <div onClick={() => setMobileOpen(false)} className="fixed inset-0 bg-black/40 z-40" />}
      <aside
        className={`${isMobile ? "fixed z-50 top-0 left-0 h-full transition-transform duration-200" : "relative"} ${isMobile && !mobileOpen ? "-translate-x-full" : "translate-x-0"} w-[220px] shrink-0 bg-[#14121B] h-full flex flex-col py-4 px-3 border-r border-white/5 overflow-y-auto`}
      >
        <div className="flex items-center justify-between px-2 pb-5">
          <div className="flex items-center gap-2.5">
            <img src="/assets/stylebyfef-logo.png" alt="StyleByFef" className="w-9 h-9 object-contain shrink-0" />
            <div className="leading-tight">
              <div className="text-white text-sm font-semibold">StyleByFef</div>
              <div className="text-[10px] text-gray-400 tracking-wide">OPERATIONS ERP</div>
            </div>
          </div>
          {isMobile && <button onClick={() => setMobileOpen(false)} className="text-gray-400 hover:text-white"><X size={18} /></button>}
        </div>

        <div className="text-[10px] uppercase tracking-wider text-gray-500 px-3 mb-1.5">Main</div>
        <div className="flex flex-col gap-0.5 mb-4">{NAV_MAIN.map((item) => <NavItem key={item.key} item={item} />)}</div>

        <div className="text-[10px] uppercase tracking-wider text-gray-500 px-3 mb-1.5">Portals</div>
        <div className="flex flex-col gap-0.5 mb-4">
          {visiblePortals.map((item) => (
            <button key={item.key} onClick={() => go(item.key)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${page === item.key ? "bg-violet-600 text-white" : "text-gray-300 hover:bg-white/5 hover:text-white"}`}>
              <span className="text-[10px] font-bold w-4 text-center text-gray-400">{item.flag}</span>
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="text-[10px] uppercase tracking-wider text-gray-500 px-3 mb-1.5">Settings</div>
        <div className="flex flex-col gap-0.5">
          {NAV_SETTINGS.map((item) => (
            <button key={item.key} onClick={() => go(item.key)} className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ${page === item.key ? "bg-violet-600 text-white" : "text-gray-300 hover:bg-white/5 hover:text-white"}`}>
              <SettingsIcon size={16} strokeWidth={2} />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>

        <div className="mt-auto pt-4">
          <button className="w-full flex flex-col items-start gap-0.5 bg-emerald-600/90 hover:bg-emerald-600 text-white rounded-lg px-3 py-2.5 text-sm font-medium transition-colors">
            <span className="flex items-center gap-1.5"><Send size={13} /> Send Customer Update</span>
            <span className="text-[11px] text-emerald-100 font-normal">WhatsApp or email</span>
          </button>
        </div>
      </aside>
    </>
  );
}
