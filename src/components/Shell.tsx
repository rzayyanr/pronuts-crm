import { useEffect, useRef, useState, type ComponentType } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  MessageSquareExclamationPoint,
  PanelLeft,
  PanelLeftClose,
  Search,
  Settings,
  ShoppingBag,
  Users,
  X,
} from "lucide-react";
import type { Staff } from "../domain/types";
import { repo } from "../data/repository";
import { activeCustomers, findDuplicateGroups } from "../domain/customers";
import { unreadCount } from "../domain/inbox";
import { isOpen, isOverdue } from "../domain/tickets";
import { ThemeSwitch } from "./ThemeSwitch";

const SIDEBAR_KEY = "prontus.crm.sidebar";

type NavEntry = {
  to: string;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  end?: boolean;
};

const NAV: { group: string; items: NavEntry[] }[] = [
  {
    group: "Utama",
    items: [
      { to: "/", label: "Ringkasan", icon: LayoutDashboard, end: true },
      { to: "/kotak-masuk", label: "Kotak Masuk", icon: Inbox },
    ],
  },
  {
    group: "Penjualan",
    items: [
      { to: "/pesanan", label: "Pesanan", icon: ShoppingBag },
      { to: "/pelanggan", label: "Pelanggan", icon: Users },
    ],
  },
  {
    group: "Layanan",
    items: [
      { to: "/tiket", label: "Tiket Keluhan", icon: MessageSquareExclamationPoint },
      { to: "/broadcast", label: "Broadcast", icon: Megaphone },
    ],
  },
  {
    group: "Sistem",
    items: [{ to: "/pengaturan", label: "Pengaturan", icon: Settings }],
  },
];

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

export function Shell({ staff, onLogout }: { staff: Staff; onLogout: () => void }) {
  const navigate = useNavigate();
  const searchRef = useRef<HTMLInputElement>(null);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    if (typeof localStorage === "undefined") return false;
    return localStorage.getItem(SIDEBAR_KEY) === "collapsed";
  });
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState("");

  const state = repo.getState();
  const unread = unreadCount(state.conversations ?? []);
  const openTickets = state.tickets.filter(isOpen).length;
  const hasOverdue = state.tickets.some((t) => isOverdue(t));
  const hasDuplicates = findDuplicateGroups(state.customers).length > 0;

  const q = quickQuery.trim().toLowerCase();
  const quickHits: { id: string; label: string; meta: string; to: string }[] = [];
  if (q) {
    for (const c of activeCustomers(state.customers)) {
      if (c.name.toLowerCase().includes(q) || c.phone.includes(q)) {
        quickHits.push({ id: c.id, label: c.name, meta: "Pelanggan", to: `/pelanggan/${c.id}` });
      }
    }
    for (const t of state.tickets) {
      if (t.code.toLowerCase().includes(q) || t.summary.toLowerCase().includes(q)) {
        quickHits.push({ id: t.id, label: t.summary, meta: t.code, to: `/tiket/${t.id}` });
      }
    }
    for (const o of state.orders) {
      if (o.code.toLowerCase().includes(q)) {
        quickHits.push({ id: o.id, label: o.code, meta: o.status, to: "/pesanan" });
      }
    }
  }
  const visibleHits = quickHits.slice(0, 6);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
        e.preventDefault();
        if (collapsed) {
          setCollapsed(false);
          localStorage.setItem(SIDEBAR_KEY, "expanded");
        }
        setTimeout(() => searchRef.current?.focus(), 20);
      }
      if (e.key === "Escape" && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [collapsed, mobileOpen]);

  const toggleCollapse = () => {
    const next = !collapsed;
    setCollapsed(next);
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(SIDEBAR_KEY, next ? "collapsed" : "expanded");
    }
  };

  const handleLogout = () => {
    repo.logout();
    onLogout();
    navigate("/masuk", { replace: true });
  };

  const badgeFor = (to: string) => {
    if (to === "/kotak-masuk" && unread > 0) {
      return { count: unread, danger: false };
    }
    if (to === "/tiket" && openTickets > 0) {
      return { count: openTickets, danger: hasOverdue };
    }
    return null;
  };

  return (
    <div className="app">
      <header className="mobile-bar">
        <div className="brand">
          <img
            src="/pronuts-logo.svg"
            alt="Logo PRONUTS"
            className="brand-logo brand-logo-sm"
          />
          <span className="brand-name">PRONUTS</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Tutup menu navigasi" : "Buka menu navigasi"}
        >
          {mobileOpen ? (
            <X size={18} strokeWidth={1.5} />
          ) : (
            <Menu size={18} strokeWidth={1.5} />
          )}
        </button>
      </header>

      <div
        className={`sidebar-backdrop${mobileOpen ? " open" : ""}`}
        onClick={() => setMobileOpen(false)}
        aria-hidden="true"
      />

      <aside
        className={`sidebar${collapsed ? " collapsed" : ""}${mobileOpen ? " mobile-open" : ""}`}
      >
        <div className="brand-row">
          <div className="brand">
            <img
              src="/pronuts-logo.svg"
              alt="Logo PRONUTS"
              className="brand-logo"
            />
            {!collapsed ? (
              <div style={{ minWidth: 0 }}>
                <div className="brand-name">PRONUTS</div>
                <div className="brand-sub">CRM Layanan</div>
              </div>
            ) : null}
          </div>
          {!collapsed ? (
            <button
              type="button"
              className="icon-btn"
              onClick={toggleCollapse}
              aria-label="Ciutkan sidebar"
              title="Ciutkan sidebar"
            >
              <PanelLeftClose size={16} strokeWidth={1.5} />
            </button>
          ) : null}
        </div>

        {!collapsed ? (
          <div className="quick-search">
            <Search size={14} strokeWidth={1.5} className="qs-icon" aria-hidden="true" />
            <input
              ref={searchRef}
              type="search"
              placeholder="Cari cepat..."
              aria-label="Cari cepat pelanggan, pesanan, atau tiket"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setQuickQuery("");
                  searchRef.current?.blur();
                } else if (e.key === "Enter" && visibleHits[0]) {
                  navigate(visibleHits[0].to);
                  setQuickQuery("");
                  setMobileOpen(false);
                }
              }}
            />
            {!quickQuery ? <kbd>/</kbd> : null}
            {visibleHits.length > 0 ? (
              <div className="quick-results" role="listbox" aria-label="Hasil pencarian cepat">
                {visibleHits.map((hit) => (
                  <button
                    key={`${hit.meta}-${hit.id}`}
                    type="button"
                    className="quick-result-item"
                    onClick={() => {
                      navigate(hit.to);
                      setQuickQuery("");
                      setMobileOpen(false);
                    }}
                  >
                    <span
                      style={{
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {hit.label}
                    </span>
                    <span className="quick-result-meta">{hit.meta}</span>
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        <nav className="nav" aria-label="Navigasi utama">
          {NAV.map((group) => (
            <div key={group.group}>
              <div className="nav-group">{group.group}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = badgeFor(item.to);
                const dupDot = item.to === "/pelanggan" && hasDuplicates;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    data-tooltip={item.label}
                    aria-label={collapsed ? item.label : undefined}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `nav-item${isActive ? " active" : ""}`
                    }
                  >
                    <Icon size={16} strokeWidth={1.5} />
                    {!collapsed ? <span className="nav-label">{item.label}</span> : null}
                    {!collapsed && badge ? (
                      <span className={`nav-badge${badge.danger ? " danger" : ""}`}>
                        {badge.count}
                      </span>
                    ) : null}
                    {!collapsed && dupDot ? (
                      <span className="nav-dot" title="Ada kemungkinan pelanggan ganda" />
                    ) : null}
                    {collapsed && (badge || dupDot) ? (
                      <span
                        className={`nav-dot-corner${
                          badge?.danger ? " danger" : dupDot ? " warn" : ""
                        }`}
                      />
                    ) : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <ThemeSwitch compact={collapsed} />

        <div className="sidebar-foot">
          <div className="avatar" aria-hidden="true">
            {initials(staff.name)}
            <span className="avatar-online" />
          </div>
          {!collapsed ? (
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="staff-name">{staff.name}</div>
              <small>{staff.email}</small>
            </div>
          ) : null}
          {collapsed ? (
            <button
              type="button"
              className="icon-btn"
              onClick={toggleCollapse}
              aria-label="Lebarkan sidebar"
              title="Lebarkan sidebar"
            >
              <PanelLeft size={16} strokeWidth={1.5} />
            </button>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            onClick={handleLogout}
            aria-label="Keluar"
            title="Keluar"
          >
            <LogOut size={15} strokeWidth={1.5} />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
