import { useState } from "react";
import { NavLink } from "react-router-dom";
import {
  CalendarClock,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  Leaf,
  LogOut,
  MapPinned,
  Menu,
  Package,
  ShoppingBag,
  X,
} from "lucide-react";
import { useAdminAuth } from "@/context/AdminAuthContext";

const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/orders", label: "Orders & Dispatch", icon: ShoppingBag },
  { to: "/products", label: "Products & Stock", icon: Package },
  { to: "/categories", label: "Categories", icon: FolderTree },
  { to: "/subscriptions", label: "Crates & Promos", icon: CalendarClock },
  { to: "/zones", label: "Hyderabad Zones", icon: MapPinned },
  { to: "/media", label: "Storage Media", icon: ImageIcon },
];

export function AdminLayout({ children }) {
  const { user, profile, demoMode, signOut, exitDemoMode } = useAdminAuth();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navContent = (
    <div className="flex h-full flex-col justify-between bg-[#193825] text-[#FAF9F2]">
      <div>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E2EBD4] text-[#193825]">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <p className="font-serif text-lg font-semibold leading-tight tracking-tight">
                Hyd Organic
              </p>
              <p className="text-[11px] uppercase tracking-widest text-[#C5D8BD]">
                Ops &amp; Farm Admin
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="rounded-lg p-1.5 text-[#C5D8BD] hover:bg-white/10 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setDrawerOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-[#E2EBD4] text-[#193825] shadow-sm"
                      : "text-[#DCE7D7] hover:bg-white/10 hover:text-white"
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-xl bg-white/10 px-3 py-2.5 text-xs">
          <p className="font-semibold text-white truncate">
            {demoMode ? "Local Demo Sandbox" : profile?.full_name || "Admin Operator"}
          </p>
          <p className="mt-0.5 truncate text-[#C5D8BD]">
            {demoMode ? "Changes stay in memory" : user?.email || "Authenticated"}
          </p>
        </div>
        {demoMode ? (
          <button
            type="button"
            onClick={exitDemoMode}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Exit Demo to Sign In
          </button>
        ) : (
          <button
            type="button"
            onClick={signOut}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/20 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/10"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF9F2] text-[#1B2A20] lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw]">{navContent}</div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E4E1D2] bg-[#FAF9F2]/95 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="rounded-lg border border-[#DDD9C8] bg-white p-2 text-[#1B2A20] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                demoMode
                  ? "border-amber-300 bg-amber-50 text-amber-900"
                  : "border-[#C6D8AE] bg-[#E2EBD4] text-[#193825]"
              }`}
            >
              <span
                className={`h-2 w-2 rounded-full ${
                  demoMode ? "bg-amber-500" : "bg-[#244D34]"
                }`}
              />
              {demoMode ? "LOCAL DEMO MODE" : "LIVE SUPABASE"}
            </span>
          </div>

          <a
            href="https://hydorganic.com"
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-[#DDD9C8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#244D34] transition hover:bg-[#F2F0E4]"
          >
            View Storefront ↗
          </a>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}

