import type { ComponentType } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Inbox,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquareExclamationPoint,
  Settings,
  ShoppingBag,
  Users,
} from "lucide-react";
import type { Staff } from "../domain/types";
import { repo } from "../data/repository";
import { ThemeSwitch } from "./ThemeSwitch";

type NavEntry = {
  to: string;
  label: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number }>;
  end?: boolean;
};

const NAV: { group: string; items: NavEntry[] }[] = [
  {
    group: "UTAMA",
    items: [
      { to: "/", label: "Ringkasan", icon: LayoutDashboard, end: true },
      { to: "/kotak-masuk", label: "Kotak Masuk", icon: Inbox },
    ],
  },
  {
    group: "PENJUALAN",
    items: [
      { to: "/pesanan", label: "Pesanan", icon: ShoppingBag },
      { to: "/pelanggan", label: "Pelanggan", icon: Users },
    ],
  },
  {
    group: "LAYANAN",
    items: [
      { to: "/tiket", label: "Tiket Keluhan", icon: MessageSquareExclamationPoint },
      { to: "/broadcast", label: "Broadcast", icon: Megaphone },
    ],
  },
  {
    group: "SISTEM",
    items: [{ to: "/pengaturan", label: "Pengaturan", icon: Settings }],
  },
];

export function Shell({ staff, onLogout }: { staff: Staff; onLogout: () => void }) {
  const navigate = useNavigate();

  const handleLogout = () => {
    repo.logout();
    onLogout();
    navigate("/masuk", { replace: true });
  };

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <ShoppingBag size={18} strokeWidth={2} />
          </div>
          <div>
            <div className="brand-name">PRONUTS</div>
            <div className="brand-sub">CRM Layanan Pelanggan</div>
          </div>
        </div>

        <nav className="nav">
          {NAV.map((group) => (
            <div key={group.group}>
              <div className="nav-group">{group.group}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `nav-item${isActive ? " active" : ""}`
                    }
                  >
                    <Icon size={16} strokeWidth={1.8} />
                    {item.label}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <ThemeSwitch />

        <div className="sidebar-foot">
          <div className="avatar">
            <Users size={15} strokeWidth={1.8} />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 12, fontWeight: 700 }}>{staff.name}</div>
            <small>{staff.email}</small>
          </div>
          <button
            className="btn"
            style={{ marginLeft: "auto", padding: "6px 10px" }}
            onClick={handleLogout}
            title="Keluar"
          >
            <LogOut size={14} strokeWidth={1.8} />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
