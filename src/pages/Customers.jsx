import { useState, useMemo, useEffect } from "react";
import { Search, Phone, MapPin, Mail, ChevronLeft, ChevronRight } from "lucide-react";
import customersRaw from "../data/customers.json";

export default function CustomersPage({ isMobile }) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const perPage = isMobile ? 12 : 25;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customersRaw;
    return customersRaw.filter((c) =>
      c.customerName.toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q) ||
      (c.location || "").toLowerCase().includes(q) ||
      c.ucin.toLowerCase().includes(q) ||
      (c.email || "").toLowerCase().includes(q)
    );
  }, [query]);

  useEffect(() => setPage(1), [query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const pageItems = filtered.slice((page - 1) * perPage, page * perPage);

  return (
    <div className="flex-1 overflow-y-auto bg-gray-50 p-4 sm:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div>
          <div className="text-[17px] sm:text-[19px] font-semibold text-gray-900">Customers</div>
          <div className="text-[13px] text-gray-500">{customersRaw.length.toLocaleString()} on file{query && ` · ${filtered.length.toLocaleString()} matching`}</div>
        </div>
        <div className="relative w-full sm:w-80">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, phone, UCIN, location, email…" className="w-full pl-8 pr-3 py-2 text-[13px] rounded-lg bg-white border border-gray-300 focus:border-violet-400 outline-none" />
        </div>
      </div>

      <div className="hidden md:block bg-white border border-gray-200 rounded-xl overflow-hidden">
        <table className="w-full text-[13px]">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200 text-left text-gray-500 text-[11.5px] uppercase tracking-wide">
              <th className="px-4 py-2.5 font-medium">Name</th>
              <th className="px-4 py-2.5 font-medium">UCIN</th>
              <th className="px-4 py-2.5 font-medium">Phone</th>
              <th className="px-4 py-2.5 font-medium">Location</th>
              <th className="px-4 py-2.5 font-medium">Email</th>
            </tr>
          </thead>
          <tbody>
            {pageItems.map((c) => (
              <tr key={c.id} className="border-b border-gray-100 last:border-0 hover:bg-gray-50">
                <td className="px-4 py-2.5 font-medium text-gray-900">{c.customerName}</td>
                <td className="px-4 py-2.5 text-gray-500">{c.ucin}</td>
                <td className="px-4 py-2.5 text-gray-600">{c.phone || "—"}</td>
                <td className="px-4 py-2.5 text-gray-600">{c.location || "—"}</td>
                <td className="px-4 py-2.5 text-gray-500 truncate max-w-[220px]">{c.email || "—"}</td>
              </tr>
            ))}
            {pageItems.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-gray-400">No customers match your search.</td></tr>}
          </tbody>
        </table>
      </div>

      <div className="md:hidden flex flex-col gap-2.5">
        {pageItems.map((c) => (
          <div key={c.id} className="bg-white border border-gray-200 rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <div className="text-[13.5px] font-semibold text-gray-900">{c.customerName}</div>
              <span className="text-[11px] text-gray-400">{c.ucin}</span>
            </div>
            <div className="flex items-center gap-1.5 text-[12px] text-gray-500 mt-1"><Phone size={11} />{c.phone || "—"}</div>
            <div className="flex items-center gap-1.5 text-[12px] text-gray-500 mt-0.5"><MapPin size={11} />{c.location || "—"}</div>
            {c.email && <div className="flex items-center gap-1.5 text-[12px] text-gray-500 mt-0.5"><Mail size={11} />{c.email}</div>}
          </div>
        ))}
        {pageItems.length === 0 && <div className="text-center text-gray-400 py-8 text-[13px]">No customers match your search.</div>}
      </div>

      <div className="flex items-center justify-between mt-4">
        <div className="text-[12px] text-gray-500">Page {page} of {totalPages}</div>
        <div className="flex items-center gap-1.5">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className={`w-8 h-8 rounded-lg border flex items-center justify-center ${page <= 1 ? "border-gray-200 text-gray-300" : "border-gray-300 text-gray-600 hover:bg-gray-100"}`}><ChevronLeft size={15} /></button>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className={`w-8 h-8 rounded-lg border flex items-center justify-center ${page >= totalPages ? "border-gray-200 text-gray-300" : "border-gray-300 text-gray-600 hover:bg-gray-100"}`}><ChevronRight size={15} /></button>
        </div>
      </div>
    </div>
  );
}
