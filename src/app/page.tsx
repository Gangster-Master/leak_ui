"use client";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import LoginForm from "@/components/LoginForm";
import Sidebar, { ActiveTab } from "@/components/Sidebar";
import DashboardPanel from "@/components/DashboardPanel";
import SearchPanel from "@/components/SearchPanel";
import UploadPanel from "@/components/UploadPanel";
import UploadsLogPanel from "@/components/UploadsLogPanel";
import Spinner from "@/components/Spinner";

export default function Home() {
  const { user, loading, login, logout } = useAuth();
  const [tab, setTab] = useState<ActiveTab>("dashboard");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  if (!mounted || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: "var(--bg)" }}>
        <Spinner size={32} />
      </div>
    );
  }

  if (!user) {
    return <LoginForm onLogin={login} />;
  }

  return (
    <div className="flex min-h-screen" style={{ background: "var(--bg)" }}>
      <Sidebar active={tab} onTab={setTab} user={user} onLogout={logout} />
      <main className="flex-1 p-8 min-w-0 overflow-y-auto">
        <div className="max-w-5xl mx-auto">
          {tab === "dashboard" && <DashboardPanel />}
          {tab === "search"    && <SearchPanel />}
          {tab === "upload"    && <UploadPanel />}
          {tab === "uploads"   && <UploadsLogPanel />}
        </div>
      </main>
    </div>
  );
}
