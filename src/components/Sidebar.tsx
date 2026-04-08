"use client";
import { Search, Upload, Shield, LogOut, User, LayoutDashboard, List, FileText, Globe2, Radar, MapPin } from "lucide-react";
import { UserOut } from "@/lib/api";

export type ActiveTab = "dashboard" | "search" | "upload" | "uploads" | "reports" | "countries" | "shodan" | "uz-hosts";

interface Props {
  active: ActiveTab;
  onTab: (t: ActiveTab) => void;
  user: UserOut;
  onLogout: () => void;
}

const navItems: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: "uz-hosts",  label: "UZ Hosts",     icon: <MapPin size={18} /> },
  { id: "countries", label: "By Country",   icon: <Globe2 size={18} /> },
  { id: "dashboard", label: "Dashboard",    icon: <LayoutDashboard size={18} /> },
  { id: "search",    label: "Search",       icon: <Search size={18} /> },
  { id: "shodan",    label: "Shodan",       icon: <Radar size={18} /> },
  { id: "upload",    label: "Upload",       icon: <Upload size={18} /> },
  { id: "uploads",   label: "Upload Logs",  icon: <List size={18} /> },
  { id: "reports",   label: "Hisobotlar",   icon: <FileText size={18} /> },
];

export default function Sidebar({ active, onTab, user, onLogout }: Props) {
  return (
    <aside
      className="w-60 flex flex-col h-screen sticky top-0"
      style={{ background: "var(--surface)", borderRight: "1px solid var(--border)" }}
    >
      <div className="px-6 py-5 flex items-center gap-3">
        <div
          className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{
            background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
            boxShadow: "0 0 20px rgba(99,102,241,0.3)",
          }}
        >
          <Shield size={16} color="white" />
        </div>
        <span className="font-bold text-sm tracking-wide" style={{ color: "var(--text)" }}>
          Leak Audit
        </span>
      </div>

      <div className="h-px mx-4" style={{ background: "var(--border)" }} />

      <nav className="flex-1 px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onTab(item.id)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-left"
              style={{
                background: isActive ? "var(--accent-glow)" : "transparent",
                color: isActive ? "var(--accent)" : "var(--muted)",
                border: isActive ? "1px solid rgba(99,102,241,0.2)" : "1px solid transparent",
              }}
            >
              {item.icon}
              {item.label}
            </button>
          );
        })}
      </nav>

      <div
        className="mx-3 mb-4 p-3 rounded-xl"
        style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
      >
        <div className="flex items-center gap-2 mb-3">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0"
            style={{ background: "rgba(99,102,241,0.2)" }}
          >
            <User size={14} style={{ color: "var(--accent)" }} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium truncate" style={{ color: "var(--text)" }}>
              {user.username}
            </p>
            <p className="text-xs truncate" style={{ color: "var(--muted)" }}>
              {user.is_superuser ? "Superuser" : "User"}
            </p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-all"
          style={{ color: "var(--muted)" }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(239,68,68,0.1)";
            e.currentTarget.style.color = "var(--danger)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "var(--muted)";
          }}
        >
          <LogOut size={13} />
          Sign out
        </button>
      </div>
    </aside>
  );
}
