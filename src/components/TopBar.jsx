import { useState } from "react";
import { Search, Bell, ChevronDown, ShieldCheck, LogOut, Menu } from "lucide-react";
import { Avatar } from "./Shared.jsx";
import { ROLES } from "../lib/constants.js";

export default function TopBar({ role, setRole, greetName = "Harriet", isMobile, onMenu, authed = false, onSignOut }) {
  const [open, setOpen] = useState(false);
  const [mobileSearch, setMobileSearch] = useState(false);
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <div className="min-h-[68px] shrink-0 flex items-center justify-between px-4 sm:px-7 py-2.5 border-b border-gray-200 bg-white gap-2 relative">
      <div className="flex items-center gap-2 min-w-0">
        {isMobile && (
          <button onClick={onMenu} className="w-9 h-9 shrink-0 rounded-lg hover:bg-gray-100 flex items-center justify-center">
            <Menu size={18} className="text-gray-600" />
          </button>
        )}
        <div className="min-w-0">
          <div className="text-[15px] sm:text-[17px] font-semibold text-gray-900 flex items-center gap-1.5 truncate">{greeting}, {greetName} <span>👋</span></div>
          <div className="text-[12px] sm:text-[13px] text-gray-500 truncate hidden sm:block">Here's an overview of your operations today.</div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div className="relative hidden md:block">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input placeholder="Search orders, customers, consignments…" className="w-[240px] lg:w-[280px] pl-9 pr-3 py-2 text-[13px] rounded-lg bg-gray-100 border border-transparent focus:border-violet-400 focus:bg-white outline-none transition-colors" />
        </div>
        <button onClick={() => setMobileSearch((s) => !s)} className="md:hidden w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center">
          <Search size={16} className="text-gray-500" />
        </button>
        <button className="relative w-9 h-9 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors">
          <Bell size={17} className="text-gray-500" />
          <span className="absolute top-1 right-1.5 w-[15px] h-[15px] rounded-full bg-violet-600 text-white text-[9px] flex items-center justify-center font-semibold">3</span>
        </button>

        <div className="relative">
          <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 pl-1 pr-1 sm:pr-2 py-1 rounded-lg hover:bg-gray-100 transition-colors">
            <Avatar name={greetName} />
            <div className="text-left leading-tight hidden sm:block">
              <div className="text-[13px] font-semibold text-gray-900">{greetName}</div>
              <div className="text-[11px] text-gray-500">{role}</div>
            </div>
            <ChevronDown size={14} className="text-gray-400 hidden sm:block" />
          </button>
          {open && (
            <div className="absolute right-0 mt-2 w-60 bg-white border border-gray-200 rounded-xl shadow-lg z-30 p-1.5">
              {authed ? (
                <>
                  <div className="px-2.5 py-1.5">
                    <div className="text-[13px] font-semibold text-gray-900">{greetName}</div>
                    <div className="text-[11.5px] text-gray-500 flex items-center gap-1 mt-0.5"><ShieldCheck size={12} className="text-violet-500" /> {role}</div>
                  </div>
                  <button onClick={() => { setOpen(false); onSignOut?.(); }} className="w-full flex items-center gap-2 text-left px-2.5 py-2 rounded-lg text-[13px] text-red-600 hover:bg-red-50 transition-colors border-t border-gray-100 mt-1 pt-2.5">
                    <LogOut size={14} /> Sign out
                  </button>
                </>
              ) : (
                <>
                  <div className="px-2.5 py-1.5 text-[11px] uppercase tracking-wide text-gray-400 font-medium">Switch role (demo)</div>
                  {ROLES.map((r) => (
                    <button key={r} onClick={() => { setRole(r); setOpen(false); }} className={`w-full flex items-center gap-2 text-left px-2.5 py-2 rounded-lg text-[13px] transition-colors ${role === r ? "bg-violet-50 text-violet-700 font-medium" : "text-gray-700 hover:bg-gray-50"}`}>
                      <ShieldCheck size={14} className={role === r ? "" : "text-gray-400"} /> {r}
                    </button>
                  ))}
                  <div className="px-2.5 pt-2 pb-1 text-[11px] text-gray-400 border-t border-gray-100 mt-1">Connect Supabase to switch this to real per-rep logins.</div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {mobileSearch && (
        <div className="absolute top-[60px] left-0 right-0 px-4 py-2.5 bg-white border-b border-gray-200 md:hidden z-20">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input autoFocus placeholder="Search…" className="w-full pl-8 pr-3 py-2 text-[13px] rounded-lg bg-gray-100 outline-none" />
          </div>
        </div>
      )}
    </div>
  );
}
