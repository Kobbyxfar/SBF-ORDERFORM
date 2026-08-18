export function Avatar({ name, size = 32, bg = "#6D28D9" }) {
  const initial = name?.[0]?.toUpperCase() || "?";
  return (
    <div style={{ width: size, height: size, background: bg }} className="rounded-full flex items-center justify-center text-white font-semibold shrink-0">
      {initial}
    </div>
  );
}

export function Badge({ children, className = "" }) {
  return <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full border whitespace-nowrap ${className}`}>{children}</span>;
}
