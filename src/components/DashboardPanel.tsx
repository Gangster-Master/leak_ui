"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import {
  Database, Upload, CheckCircle, AlertCircle, Clock,
  TrendingUp, Flag, RefreshCw,
} from "lucide-react";
import { api, StatsOverview, TopDomainsResponse } from "@/lib/api";
import Spinner from "./Spinner";

const WorldMapPanel = dynamic(() => import("./WorldMapPanel"), { ssr: false });

function StatCard({ label, value, sub, icon, color }: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string;
}) {
  return (
    <div className="rounded-2xl p-5 flex flex-col gap-3"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${color}18` }}>
          <span style={{ color }}>{icon}</span>
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold" style={{ color: "var(--text)" }}>{value}</p>
        {sub && <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>{sub}</p>}
      </div>
    </div>
  );
}

function fill30Days(data: { date: string; count: number }[]): { date: string; count: number }[] {
  const map: Record<string, number> = {};
  data.forEach((d) => { map[d.date] = d.count; });
  const result = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    result.push({ date: key, count: map[key] ?? 0 });
  }
  return result;
}

function AreaChart({ data: rawData }: { data: { date: string; count: number }[] }) {
  const data = fill30Days(rawData);
  const [tooltip, setTooltip] = useState<{ x: number; y: number; date: string; count: number } | null>(null);

  const W = 600;
  const H = 120;
  const PAD = { top: 12, right: 8, bottom: 28, left: 48 };
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const max = Math.max(...data.map((d) => d.count), 1);
  const xStep = innerW / (data.length - 1);

  const points = data.map((d, i) => ({
    x: PAD.left + i * xStep,
    y: PAD.top + innerH - (d.count / max) * innerH,
    ...d,
  }));

  // smooth line via bezier
  const linePath = points.reduce((acc, p, i) => {
    if (i === 0) return `M ${p.x},${p.y}`;
    const prev = points[i - 1];
    const cx = (prev.x + p.x) / 2;
    return `${acc} C ${cx},${prev.y} ${cx},${p.y} ${p.x},${p.y}`;
  }, "");

  const areaPath =
    `${linePath} L ${points[points.length - 1].x},${PAD.top + innerH} L ${points[0].x},${PAD.top + innerH} Z`;

  // y-axis ticks
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({
    y: PAD.top + innerH - t * innerH,
    label: t === 0 ? "0" : `${(max * t / 1000).toFixed(0)}k`,
  }));

  // x-axis: show every ~5th label
  const step = Math.ceil(data.length / 7);
  const xLabels = points.filter((_, i) => i % step === 0 || i === data.length - 1);

  return (
    <div className="relative w-full" style={{ paddingBottom: "26%" }}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        className="absolute inset-0 w-full h-full"
        style={{ overflow: "visible" }}
        onMouseLeave={() => setTooltip(null)}
      >
        <defs>
          <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* grid lines */}
        {yTicks.map((t) => (
          <line key={t.y} x1={PAD.left} y1={t.y} x2={W - PAD.right} y2={t.y}
            stroke="#1e1e2e" strokeWidth="1" />
        ))}

        {/* area */}
        <path d={areaPath} fill="url(#areaGrad)" />

        {/* line */}
        <path d={linePath} fill="none" stroke="#6366f1" strokeWidth="1.5"
          strokeLinecap="round" strokeLinejoin="round" />

        {/* hover dots */}
        {points.map((p) => (
          <g key={p.date}
            onMouseEnter={() => setTooltip({ x: p.x, y: p.y, date: p.date, count: p.count })}
          >
            <circle cx={p.x} cy={p.y} r="10" fill="transparent" style={{ cursor: "crosshair" }} />
            <circle cx={p.x} cy={p.y} r={tooltip?.date === p.date ? 4 : 2.5}
              fill={tooltip?.date === p.date ? "#818cf8" : "#6366f1"}
              stroke="#0a0a0f" strokeWidth="1.5" />
          </g>
        ))}

        {/* tooltip */}
        {tooltip && (() => {
          const tx = Math.min(Math.max(tooltip.x, PAD.left + 30), W - PAD.right - 30);
          const ty = tooltip.y - 18;
          const label = `${tooltip.date}  ${tooltip.count.toLocaleString()}`;
          const tw = label.length * 5.8 + 14;
          return (
            <g pointerEvents="none">
              <line x1={tooltip.x} y1={tooltip.y} x2={tooltip.x} y2={PAD.top + innerH}
                stroke="#6366f1" strokeWidth="1" strokeDasharray="3,3" opacity="0.4" />
              <rect x={tx - tw / 2} y={ty - 14} width={tw} height={18} rx="4"
                fill="#12121a" stroke="#1e1e2e" strokeWidth="1" />
              <text x={tx} y={ty - 1} textAnchor="middle" fontSize="9.5" fill="#e2e8f0">
                {label}
              </text>
            </g>
          );
        })()}

        {/* y labels */}
        {yTicks.map((t) => (
          <text key={t.y} x={PAD.left - 6} y={t.y + 4} textAnchor="end"
            fontSize="9" fill="#64748b">{t.label}</text>
        ))}

        {/* x labels */}
        {xLabels.map((p) => (
          <text key={p.date} x={p.x} y={H - 6} textAnchor="middle"
            fontSize="9" fill="#64748b">
            {p.date.slice(5)}
          </text>
        ))}
      </svg>
    </div>
  );
}

function StatusPill({ label, count, color }: { label: string; count: number; color: string }) {
  return (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 rounded-full" style={{ background: color }} />
        <span className="text-sm capitalize" style={{ color: "var(--text)" }}>{label}</span>
      </div>
      <span className="text-sm font-semibold" style={{ color }}>{count}</span>
    </div>
  );
}

function TopDomainsCard({ tld, data }: { tld: string; data: TopDomainsResponse | null }) {
  const max = data?.items[0]?.count ?? 1;
  return (
    <div className="rounded-2xl p-5"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
      <div className="flex items-center gap-2 mb-4">
        <Flag size={15} style={{ color: "var(--accent)" }} />
        <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
          Top domains —{" "}
          <span className="px-1.5 py-0.5 rounded text-xs font-mono"
            style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>
            {tld}
          </span>
        </span>
      </div>
      {!data ? (
        <div className="flex items-center justify-center py-8"><Spinner size={20} /></div>
      ) : data.items.length === 0 ? (
        <p className="text-sm text-center py-8" style={{ color: "var(--muted)" }}>No data</p>
      ) : (
        <div className="space-y-2.5">
          {data.items.map((d, i) => {
            const pct = Math.round((d.count / max) * 100);
            return (
              <div key={d.domain} className="flex items-center gap-3">
                <span className="text-xs w-4 text-right flex-shrink-0" style={{ color: "var(--muted)" }}>{i + 1}</span>
                <span className="text-xs w-32 truncate flex-shrink-0 font-mono" style={{ color: "var(--text)" }} title={d.domain}>{d.domain}</span>
                <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                  <div className="h-full rounded-full"
                    style={{ width: `${pct}%`, background: "linear-gradient(90deg, #6366f1, #8b5cf6)" }} />
                </div>
                <span className="text-xs w-14 text-right flex-shrink-0" style={{ color: "var(--muted)" }}>
                  {d.count.toLocaleString()}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

const STATUS_COLORS: Record<string, string> = {
  uploaded:   "var(--warning)",
  processing: "var(--accent)",
  finished:   "var(--success)",
  failed:     "var(--danger)",
};

export default function DashboardPanel() {
  const [stats, setStats] = useState<StatsOverview | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [uzDomains, setUzDomains] = useState<TopDomainsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      const [s] = await Promise.all([
        api.getStats(),
        // api.getTopDomains(".uz"),
      ]);
      setStats(s);
      // setUzDomains(uz);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load stats");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return <div className="flex items-center justify-center py-32"><Spinner size={32} /></div>;
  }

  if (error) {
    return (
      <div className="rounded-xl px-4 py-3 text-sm flex items-center gap-2"
        style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}>
        <AlertCircle size={14} /> {error}
      </div>
    );
  }

  if (!stats) return null;

  const totalByStatus = Object.values(stats.uploads_by_status).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>Dashboard</h2>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Platform overview
            {stats.cached_at && (
              <span className="ml-2 text-xs">
                — kesh:{" "}
                <span style={{ color: "var(--accent)" }}>
                  {new Date(stats.cached_at).toLocaleString()}
                </span>
              </span>
            )}
          </p>
        </div>
        <button onClick={load}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all"
          style={{ background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--border)" }}>
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Credentials" value={stats.total_credentials.toLocaleString()}
          icon={<Database size={16} />} color="#6366f1" />
        <StatCard label="Total Uploads" value={stats.total_uploads}
          icon={<Upload size={16} />} color="#8b5cf6" />
        <StatCard label="Finished"
          value={stats.uploads_by_status["finished"] ?? 0}
          sub={`of ${totalByStatus} uploads`}
          icon={<CheckCircle size={16} />} color="var(--success)" />
        <StatCard label="Failed"
          value={stats.uploads_by_status["failed"] ?? 0}
          icon={<AlertCircle size={16} />} color="var(--danger)" />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-2xl p-5"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={15} style={{ color: "var(--accent)" }} />
            <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>Credentials per day</span>
            <span className="text-xs ml-auto" style={{ color: "var(--muted)" }}>last 30 days</span>
          </div>
          <AreaChart data={stats.credentials_per_day} />
        </div>

        <div className="rounded-2xl p-5"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2 mb-4">
            <Clock size={15} style={{ color: "var(--accent)" }} />
            <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>Upload Status</span>
          </div>
          <div className="divide-y" style={{ borderColor: "var(--border)" }}>
            {Object.entries(stats.uploads_by_status).map(([status, count]) => (
              <StatusPill key={status} label={status} count={count}
                color={STATUS_COLORS[status] ?? "var(--muted)"} />
            ))}
          </div>
        </div>
      </div>

      {/* .uz top domains + world map */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <TopDomainsCard tld=".uz" data={uzDomains} />
        <div className="lg:col-span-2">
          <WorldMapPanel />
        </div>
      </div>
    </div>
  );
}
