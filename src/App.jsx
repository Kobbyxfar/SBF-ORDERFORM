import { useEffect, useState, useCallback, useMemo } from "react";
import Sidebar from "./components/Sidebar.jsx";
import TopBar from "./components/TopBar.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import NewOrderForm from "./pages/NewOrder.jsx";
import OrdersBoard from "./pages/Orders.jsx";
import CustomersPage from "./pages/Customers.jsx";
import UKPortal from "./pages/UKPortal.jsx";
import Placeholder from "./pages/Placeholder.jsx";
import Login from "./pages/Login.jsx";
import { useIsMobile } from "./hooks.js";
import { NAV_MAIN, NAV_PORTALS, NAV_SETTINGS, canSeeFinancials } from "./lib/constants.js";
import { db } from "./lib/db.js";
import { useAuth } from "./lib/auth.js";

export default function App() {
  const [page, setPage] = useState("dashboard");
  const [role, setRole] = useState("Sales Rep");
  const [orders, setOrders] = useState([]);
  const [ordersLoaded, setOrdersLoaded] = useState(false);
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const isMobile = useIsMobile();
  const auth = useAuth();

  // Whether the app is running against a real Supabase project or the
  // local in-memory demo data (see src/lib/supabaseClient.js).
  const remote = db.isRemote;

  // Load orders once (on mount for local mode, or once signed in for remote
  // mode), then keep them in sync live via Supabase Realtime.
  useEffect(() => {
    if (remote && !auth.session) return; // wait for sign-in before fetching
    let cancelled = false;
    db.listOrders().then((data) => { if (!cancelled) { setOrders(data); setOrdersLoaded(true); } });
    if (!remote) return () => { cancelled = true; };
    const unsubscribe = db.subscribeOrders(() => {
      db.listOrders().then((data) => { if (!cancelled) setOrders(data); });
    });
    return () => { cancelled = true; unsubscribe(); };
  }, [remote, auth.session]);

  const addOrder = useCallback((o) => {
    setOrders((prev) => [o, ...prev]);
    db.createOrder(o);
  }, []);

  const openOrder = (id) => { setSelectedOrderId(id); setPage("orders"); };

  // Passed into OrdersBoard so every mutation persists to Supabase (when
  // configured) in addition to updating local state optimistically.
  const persist = useMemo(() => ({
    updateOrderStage: (id, stage) => db.updateOrderStage(id, stage),
    updateOrderPayment: (id, status) => db.updateOrderPayment(id, status),
    updateOrderField: (id, field, value) => db.updateOrderField(id, field, value),
    updateOrderItems: (id, items) => db.updateOrderItems(id, items),
    createOrder: (order) => db.createOrder(order),
  }), []);

  const effectiveRole = remote ? (auth.profile?.role || "Sales Rep") : role;
  const displayName = remote ? (auth.profile?.name || auth.session?.user?.email || "") : "Harriet";

  // --- Remote mode gates ---------------------------------------------------
  if (remote && auth.loading) {
    return <div className="w-full h-screen flex items-center justify-center bg-gray-50 text-gray-400 text-[13.5px]">Loading…</div>;
  }
  if (remote && !auth.session) {
    return <Login signIn={(email, password) => auth.signIn(email, password).then(({ error }) => ({ error }))} />;
  }
  if (remote && auth.session && !auth.profile) {
    return <div className="w-full h-screen flex items-center justify-center bg-gray-50 text-gray-400 text-[13.5px]">Setting up your account…</div>;
  }
  if (remote && !ordersLoaded) {
    return <div className="w-full h-screen flex items-center justify-center bg-gray-50 text-gray-400 text-[13.5px]">Loading orders…</div>;
  }

  return (
    <div className="w-full h-screen flex bg-gray-50 relative overflow-hidden">
      <Sidebar page={page} setPage={setPage} role={effectiveRole} mobileOpen={mobileNavOpen} setMobileOpen={setMobileNavOpen} isMobile={isMobile} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <TopBar
          role={effectiveRole}
          setRole={setRole}
          greetName={displayName}
          isMobile={isMobile}
          onMenu={() => setMobileNavOpen(true)}
          authed={remote}
          onSignOut={() => auth.signOut()}
        />
        {page === "dashboard" && <Dashboard orders={orders} role={effectiveRole} currentUserName={displayName} setPage={setPage} openOrder={setSelectedOrderId} />}
        {page === "neworder" && <NewOrderForm addOrder={addOrder} setPage={setPage} greetName={displayName} />}
        {page === "orders" && (
          <OrdersBoard
            orders={orders}
            setOrders={setOrders}
            role={effectiveRole}
            selectedOrderId={selectedOrderId}
            setSelectedOrderId={setSelectedOrderId}
            isMobile={isMobile}
            persist={remote ? persist : null}
            currentUserName={remote ? displayName : null}
          />
        )}
        {page === "customers" && <CustomersPage isMobile={isMobile} />}
        {page === "ukportal" && (canSeeFinancials(effectiveRole) ? <UKPortal orders={orders} setPage={setPage} openOrder={openOrder} /> : <Placeholder label="UK Portal" restricted />)}
        {["payments", "reports", "ghportal", "users", "teams", "settings"].includes(page) && (
          <Placeholder label={NAV_MAIN.concat(NAV_PORTALS, NAV_SETTINGS).find((n) => n.key === page)?.label || page} />
        )}
      </div>
    </div>
  );
}
