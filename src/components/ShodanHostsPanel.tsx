"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import {
  Globe2, Layers, AlertTriangle, RefreshCw,
  ChevronLeft, ChevronRight, X, Server, Lock, ExternalLink, ShieldAlert,
  Building2, Network, GraduationCap, Landmark, Database, HelpCircle, RotateCw, Search,
} from "lucide-react";
import {
  api,
  ShodanStatsOut,
  ShodanHostRow,
  ShodanHostDetailOut,
  ShodanNewVulnsOut,
  RipeStatsOut,
  RipeAsnDetailOut,
  RipeOrgType,
} from "@/lib/api";
import Spinner from "./Spinner";

const PAGE_SIZE = 50;

type ActiveFilter = "all" | "new_vulns";
type SortOrder = "asc" | "desc";
type SortCol = "ip" | "org" | "country_code" | "city" | "services_count" | "vulns_count" | "new_vulns_count" | "scanned_at";

// ─── RIPE org type meta ───────────────────────────────────────────────────────
const ORG_TYPE_META: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  government:  { label: "Davlat",    color: "#6366f1", icon: <Building2 size={13} /> },
  telecom:     { label: "Telecom",   color: "#10b981", icon: <Network size={13} /> },
  education:   { label: "Ta'lim",    color: "#f59e0b", icon: <GraduationCap size={13} /> },
  bank:        { label: "Bank",      color: "#3b82f6", icon: <Landmark size={13} /> },
  hosting:     { label: "Hosting",   color: "#8b5cf6", icon: <Database size={13} /> },
  other:       { label: "Boshqa",    color: "#6b7280", icon: <HelpCircle size={13} /> },
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
function StatCard({
  label, value, sub, icon, color, active, onClick,
}: {
  label: string; value: string | number; sub?: string;
  icon: React.ReactNode; color: string;
  active?: boolean; onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded-2xl p-5 flex flex-col gap-3 w-full text-left transition-all"
      style={{
        background: active ? `${color}18` : "var(--surface)",
        border: active ? `1px solid ${color}55` : "1px solid var(--border)",
        cursor: onClick ? "pointer" : "default",
        outline: "none",
      }}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>{label}</span>
        <div className="w-8 h-8 rounded-lg flex items-center justify-center"
          style={{ background: `${color}18` }}>
          <span style={{ color }}>{icon}</span>
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold" style={{ color: "var(--text)" }}>
          {typeof value === "number" ? value.toLocaleString() : value}
        </p>
        {sub && <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>{sub}</p>}
      </div>
    </button>
  );
}

// ─── New Vulns Modal ──────────────────────────────────────────────────────────
function NewVulnsModal({ onClose }: { onClose: () => void }) {
  const [data, setData] = useState<ShodanNewVulnsOut | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.getShodanNewVulns({ limit: 500 })
      .then(setData)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="rounded-2xl overflow-hidden flex flex-col"
        style={{
          width: "min(720px, 95vw)", maxHeight: "85vh",
          background: "var(--surface)", border: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}>
          <div>
            <p className="font-bold text-base" style={{ color: "var(--text)" }}>
              Yangi CVE lar
            </p>
            {data && (
              <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                Scan #{data.prev_run_id} → #{data.latest_run_id} orasida {data.total.toLocaleString()} ta yangi zaiflik
              </p>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ color: "var(--muted)", background: "var(--bg)" }}>
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {loading && <div className="flex justify-center py-12"><Spinner size={28} /></div>}
          {data && data.items.length === 0 && (
            <p className="text-center py-12 text-sm" style={{ color: "var(--muted)" }}>
              Yangi CVE topilmadi
            </p>
          )}
          {data && data.items.length > 0 && (
            <table className="w-full text-xs">
              <thead style={{ position: "sticky", top: 0, background: "var(--surface)" }}>
                <tr style={{ borderBottom: "1px solid var(--border)" }}>
                  {["CVE", "CVSS", "IP", "Org", "Summary"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 font-semibold uppercase tracking-wider"
                      style={{ color: "var(--muted)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.items.map((v, i) => (
                  <tr key={i} style={{ borderTop: "1px solid var(--border)" }}>
                    <td className="px-4 py-2.5 font-mono">
                      <a href={`https://nvd.nist.gov/vuln/detail/${v.cve_id}`}
                        target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-1 hover:underline"
                        style={{ color: "#f87171" }}>
                        {v.cve_id} <ExternalLink size={10} />
                      </a>
                    </td>
                    <td className="px-4 py-2.5">
                      {v.cvss !== null ? (
                        <span className="px-1.5 py-0.5 rounded font-bold"
                          style={{
                            background: (v.cvss ?? 0) >= 9 ? "rgba(239,68,68,0.2)"
                              : (v.cvss ?? 0) >= 7 ? "rgba(245,158,11,0.2)" : "rgba(99,102,241,0.15)",
                            color: (v.cvss ?? 0) >= 9 ? "#ef4444"
                              : (v.cvss ?? 0) >= 7 ? "#f59e0b" : "var(--accent)",
                          }}>
                          {v.cvss}
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono" style={{ color: "var(--accent)" }}>
                      {v.ip}
                    </td>
                    <td className="px-4 py-2.5 max-w-[140px]">
                      <span className="truncate block" style={{ color: "var(--text)" }}>
                        {v.org || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 max-w-[200px]" style={{ color: "var(--muted)" }}>
                      <span className="block" style={{ wordBreak: "break-word" }}>
                        {v.summary ? v.summary.slice(0, 100) + (v.summary.length > 100 ? "…" : "") : "—"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Host Detail Modal ────────────────────────────────────────────────────────
const SEVERITY_LEVELS = ["CRITICAL", "HIGH", "MEDIUM", "LOW", "NONE"] as const;
type SeverityFilter = typeof SEVERITY_LEVELS[number] | "ALL";

function getSeverityFromScore(cvss: number | null, severityField: string | null): string {
  if (severityField) return severityField.toUpperCase();
  if (cvss === null) return "NONE";
  if (cvss >= 9) return "CRITICAL";
  if (cvss >= 7) return "HIGH";
  if (cvss >= 4) return "MEDIUM";
  return "LOW";
}

const SEVERITY_META: Record<string, { color: string; bg: string; label: string }> = {
  CRITICAL: { color: "#ef4444", bg: "rgba(239,68,68,0.18)", label: "Critical" },
  HIGH:     { color: "#f59e0b", bg: "rgba(245,158,11,0.18)", label: "High" },
  MEDIUM:   { color: "#6366f1", bg: "rgba(99,102,241,0.18)", label: "Medium" },
  LOW:      { color: "#22c55e", bg: "rgba(34,197,94,0.18)",  label: "Low" },
  NONE:     { color: "var(--muted)", bg: "rgba(255,255,255,0.06)", label: "None" },
};

function HostDetailModal({ ip, onClose }: { ip: string; onClose: () => void }) {
  const [data, setData] = useState<ShodanHostDetailOut | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [openBanner, setOpenBanner] = useState<string | null>(null);
  const [ripeData, setRipeData] = useState<RipeAsnDetailOut | null>(null);
  const [ripeLoading, setRipeLoading] = useState(false);
  const [vulnSearch, setVulnSearch] = useState("");
  const [severityFilter, setSeverityFilter] = useState<SeverityFilter>("ALL");

  useEffect(() => {
    setLoading(true); setErr(""); setData(null); setRipeData(null);
    api.getShodanHostDetail(ip)
      .then((d) => {
        setData(d);
        // ASN ma'lumoti mavjud bo'lsa RIPE enrichment yuklash
        if (d.asn) {
          setRipeLoading(true);
          api.getRipeAsnDetail(d.asn)
            .then(setRipeData)
            .catch(() => { /* RIPE ma'lumoti yo'q bo'lsa jimgina o'tkazib yuboramiz */ })
            .finally(() => setRipeLoading(false));
        }
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, [ip]);

  return (
    <div className="fixed inset-0 z-50 flex"
      style={{ background: "rgba(0,0,0,0.6)" }} onClick={onClose}>
      <div className="ml-auto h-full overflow-y-auto flex flex-col"
        style={{
          width: "min(680px, 95vw)",
          background: "var(--surface)", borderLeft: "1px solid var(--border)",
        }}
        onClick={(e) => e.stopPropagation()}>

        <div className="flex items-center justify-between px-6 py-4 sticky top-0 z-10"
          style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
          <div>
            <p className="font-mono font-bold text-base" style={{ color: "var(--text)" }}>{ip}</p>
            {data && (
              <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                {[data.country_name, data.city].filter(Boolean).join(", ")}
                {data.source === "live" && (
                  <span className="ml-2 px-1.5 py-0.5 rounded text-xs"
                    style={{ background: "rgba(245,158,11,0.15)", color: "#f59e0b" }}>live</span>
                )}
              </p>
            )}
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ color: "var(--muted)", background: "var(--bg)" }}>
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 px-6 py-4 space-y-6">
          {loading && <div className="flex justify-center py-12"><Spinner size={28} /></div>}
          {err && <p className="text-sm" style={{ color: "var(--danger)" }}>{err}</p>}
          {data && (
            <>
              <div className="grid grid-cols-2 gap-3">
                {([ ["Org", data.org], ["ISP", data.isp], ["ASN", data.asn], ["OS", data.os],
                    ["Country", data.country_name], ["City", data.city],
                    ["Last update", data.last_shodan_update ? new Date(data.last_shodan_update).toLocaleDateString() : null],
                    ["Scanned at", data.scanned_at ? new Date(data.scanned_at).toLocaleDateString() : null],
                ] as [string, string | null][]).map(([label, val]) => val ? (
                  <div key={label} className="rounded-lg p-3"
                    style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                    <p className="text-xs mb-1" style={{ color: "var(--muted)" }}>{label}</p>
                    <p className="text-sm font-medium truncate" style={{ color: "var(--text)" }}>{val}</p>
                  </div>
                ) : null)}
              </div>

              {/* RIPE NCC enrichment */}
              {ripeLoading && (
                <div className="flex items-center gap-2 text-xs" style={{ color: "var(--muted)" }}>
                  <Spinner size={14} /> RIPE ma&apos;lumoti yuklanmoqda...
                </div>
              )}
              {ripeData && (
                <div className="rounded-xl overflow-hidden"
                  style={{ border: "1px solid var(--border)" }}>
                  <div className="flex items-center justify-between px-4 py-2.5"
                    style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)" }}>
                    <div className="flex items-center gap-2">
                      <Network size={13} style={{ color: "var(--accent)" }} />
                      <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                        RIPE NCC — AS{ripeData.asn}
                      </span>
                    </div>
                    {(() => {
                      const meta = ORG_TYPE_META[ripeData.org_type] || ORG_TYPE_META.other;
                      return (
                        <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ background: `${meta.color}18`, color: meta.color }}>
                          {meta.icon} {meta.label}
                        </span>
                      );
                    })()}
                  </div>
                  <div className="p-3 space-y-2">
                    {ripeData.as_name && (
                      <div>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>AS nomi</p>
                        <p className="text-sm font-medium" style={{ color: "var(--text)" }}>{ripeData.as_name}</p>
                      </div>
                    )}
                    {ripeData.org_name && (
                      <div>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>Tashkilot</p>
                        <p className="text-sm font-medium" style={{ color: "var(--text)" }}>{ripeData.org_name}</p>
                      </div>
                    )}
                    {ripeData.org_profile?.descr && (
                      <div>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>Tavsif</p>
                        <p className="text-xs" style={{ color: "var(--text)" }}>{ripeData.org_profile.descr}</p>
                      </div>
                    )}
                    {ripeData.org_profile?.abuse_email && (
                      <div>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>Abuse email</p>
                        <p className="text-xs font-mono" style={{ color: "var(--accent)" }}>{ripeData.org_profile.abuse_email}</p>
                      </div>
                    )}
                    {ripeData.org_profile?.classification_reason && (
                      <div>
                        <p className="text-xs" style={{ color: "var(--muted)" }}>Klassifikatsiya sababi</p>
                        <p className="text-xs italic" style={{ color: "var(--muted)" }}>{ripeData.org_profile.classification_reason}</p>
                      </div>
                    )}
                    {ripeData.prefixes.length > 0 && (
                      <div>
                        <p className="text-xs mb-1.5" style={{ color: "var(--muted)" }}>
                          Prefixlar ({ripeData.prefixes.length})
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {ripeData.prefixes.slice(0, 12).map((p) => (
                            <span key={p.prefix}
                              className="text-xs px-1.5 py-0.5 rounded font-mono"
                              style={{
                                background: p.family === 6 ? "rgba(99,102,241,0.12)" : "rgba(16,185,129,0.1)",
                                color: p.family === 6 ? "var(--accent)" : "#10b981",
                                border: "1px solid var(--border)",
                              }}>
                              {p.prefix}
                            </span>
                          ))}
                          {ripeData.prefixes.length > 12 && (
                            <span className="text-xs px-1.5 py-0.5 rounded"
                              style={{ color: "var(--muted)", background: "var(--bg)" }}>
                              +{ripeData.prefixes.length - 12} ta
                            </span>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {data.hostnames.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Hostnames ({data.hostnames.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.hostnames.map((h) => (
                      <span key={h} className="text-xs px-2 py-0.5 rounded-full font-mono"
                        style={{ background: "rgba(99,102,241,0.12)", color: "var(--accent)" }}>{h}</span>
                    ))}
                  </div>
                </div>
              )}

              {data.tags.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--muted)" }}>Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.tags.map((t) => (
                      <span key={t} className="text-xs px-2 py-0.5 rounded-full"
                        style={{ background: "rgba(16,185,129,0.12)", color: "#10b981" }}>{t}</span>
                    ))}
                  </div>
                </div>
              )}

              {data.ports.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Open Ports ({data.ports.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {data.ports.map((p) => (
                      <span key={p} className="text-xs px-2 py-0.5 rounded font-mono"
                        style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}>
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {data.services.length > 0 && (
                <div>
                  <p className="text-xs font-semibold mb-2 uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    Services ({data.services.length})
                  </p>
                  <div className="space-y-2">
                    {data.services.map((svc, i) => {
                      const key = `${svc.port}`;
                      return (
                        <div key={i} className="rounded-lg p-3"
                          style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-sm font-bold" style={{ color: "var(--accent)" }}>
                                {svc.port}/{svc.transport}
                              </span>
                              {svc.product && (
                                <span className="text-xs" style={{ color: "var(--text)" }}>
                                  {svc.product} {svc.version}
                                </span>
                              )}
                              {svc.ssl_cert && <Lock size={12} style={{ color: "#10b981" }} />}
                            </div>
                            {svc.banner && (
                              <button
                                onClick={() => setOpenBanner(openBanner === key ? null : key)}
                                className="text-xs px-2 py-0.5 rounded"
                                style={{ color: "var(--muted)", background: "var(--surface)" }}>
                                banner
                              </button>
                            )}
                          </div>
                          {svc.http_title && (
                            <p className="text-xs truncate" style={{ color: "var(--muted)" }}>{svc.http_title}</p>
                          )}
                          {openBanner === key && svc.banner && (
                            <pre className="mt-2 text-xs rounded p-2 overflow-x-auto"
                              style={{
                                background: "rgba(0,0,0,0.3)", color: "#a3e635",
                                maxHeight: 200, whiteSpace: "pre-wrap", wordBreak: "break-all",
                              }}>
                              {svc.banner}
                            </pre>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {data.vulns.length > 0 && (() => {
                const q = vulnSearch.trim().toLowerCase();
                const filtered = data.vulns.filter((v) => {
                  const sev = getSeverityFromScore(v.cvss, v.cvss_severity);
                  if (severityFilter !== "ALL" && sev !== severityFilter) return false;
                  if (!q) return true;
                  return (
                    v.cve_id.toLowerCase().includes(q) ||
                    (v.description || "").toLowerCase().includes(q) ||
                    (v.description_uz || "").toLowerCase().includes(q) ||
                    (v.summary || "").toLowerCase().includes(q)
                  );
                });

                // severity bo'yicha counts
                const counts: Record<string, number> = { ALL: data.vulns.length };
                for (const sv of SEVERITY_LEVELS) {
                  counts[sv] = data.vulns.filter(
                    (v) => getSeverityFromScore(v.cvss, v.cvss_severity) === sv
                  ).length;
                }

                return (
                  <div>
                    <p className="text-xs font-semibold mb-3 uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                      Vulnerabilities ({data.vulns.length})
                    </p>

                    {/* Severity filter buttons */}
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      <button
                        onClick={() => setSeverityFilter("ALL")}
                        className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                        style={{
                          background: severityFilter === "ALL" ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.05)",
                          color: severityFilter === "ALL" ? "var(--text)" : "var(--muted)",
                          border: `1px solid ${severityFilter === "ALL" ? "rgba(255,255,255,0.2)" : "var(--border)"}`,
                        }}>
                        All {counts.ALL}
                      </button>
                      {SEVERITY_LEVELS.filter((s) => counts[s] > 0).map((s) => {
                        const m = SEVERITY_META[s];
                        const active = severityFilter === s;
                        return (
                          <button key={s}
                            onClick={() => setSeverityFilter(active ? "ALL" : s)}
                            className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all"
                            style={{
                              background: active ? m.bg : "rgba(255,255,255,0.04)",
                              color: active ? m.color : "var(--muted)",
                              border: `1px solid ${active ? m.color + "55" : "var(--border)"}`,
                            }}>
                            {m.label} {counts[s]}
                          </button>
                        );
                      })}
                    </div>

                    {/* Search */}
                    <div className="relative mb-3">
                      <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2" style={{ color: "var(--muted)" }} />
                      <input
                        type="text"
                        placeholder="CVE ID yoki tavsif bo'yicha qidirish..."
                        value={vulnSearch}
                        onChange={(e) => setVulnSearch(e.target.value)}
                        className="w-full text-xs pl-7 pr-3 py-1.5 rounded-lg outline-none"
                        style={{
                          background: "var(--bg)",
                          border: "1px solid var(--border)",
                          color: "var(--text)",
                        }}
                      />
                      {vulnSearch && (
                        <button onClick={() => setVulnSearch("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2"
                          style={{ color: "var(--muted)" }}>
                          <X size={12} />
                        </button>
                      )}
                    </div>

                    {/* CVE cards */}
                    {filtered.length === 0 ? (
                      <p className="text-xs text-center py-4" style={{ color: "var(--muted)" }}>Natija topilmadi</p>
                    ) : (
                      <div className="space-y-2">
                        {filtered.map((v) => {
                          const sev = getSeverityFromScore(v.cvss, v.cvss_severity);
                          const m = SEVERITY_META[sev] || SEVERITY_META.NONE;
                          const desc = v.description_uz || v.description || v.summary;
                          return (
                            <div key={v.cve_id} className="rounded-lg p-3"
                              style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <a href={`https://nvd.nist.gov/vuln/detail/${v.cve_id}`}
                                  target="_blank" rel="noopener noreferrer"
                                  className="font-mono text-xs font-bold flex items-center gap-1 hover:underline"
                                  style={{ color: "#f87171" }}>
                                  {v.cve_id} <ExternalLink size={10} />
                                </a>
                                <span className="text-xs px-1.5 py-0.5 rounded font-bold"
                                  style={{ background: m.bg, color: m.color }}>
                                  {v.cvss !== null ? `${v.cvss} ` : ""}{m.label}
                                </span>
                              </div>
                              {desc ? (
                                <p className="text-xs leading-relaxed" style={{ color: "var(--muted)" }}>{desc}</p>
                              ) : (
                                <p className="text-xs italic" style={{ color: "var(--muted)", opacity: 0.5 }}>Tavsif mavjud emas</p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {filtered.length < data.vulns.length && (
                      <p className="text-xs mt-2 text-center" style={{ color: "var(--muted)" }}>
                        {filtered.length} / {data.vulns.length} ko&apos;rsatilmoqda
                      </p>
                    )}
                  </div>
                );
              })()}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main Panel ───────────────────────────────────────────────────────────────
export default function ShodanHostsPanel() {
  const [stats, setStats] = useState<ShodanStatsOut | null>(null);
  const [hosts, setHosts] = useState<ShodanHostRow[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [inputQ, setInputQ] = useState("");
  const [activeFilter, setActiveFilter] = useState<ActiveFilter>("all");
  const [orgTypeFilter, setOrgTypeFilter] = useState<RipeOrgType>("");
  const [sortCol, setSortCol] = useState<SortCol>("scanned_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(true);
  const [selectedIp, setSelectedIp] = useState<string | null>(null);
  const [showNewVulns, setShowNewVulns] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // RIPE state
  const [ripeStats, setRipeStats] = useState<RipeStatsOut | null>(null);
  const [ripeLoading, setRipeLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState("");

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const loadStats = useCallback(() => {
    setStatsLoading(true);
    api.getShodanStats().then(setStats).finally(() => setStatsLoading(false));
  }, []);

  const loadRipeStats = useCallback(() => {
    setRipeLoading(true);
    api.getRipeStats().then(setRipeStats).catch(() => setRipeStats(null)).finally(() => setRipeLoading(false));
  }, []);

  const loadHosts = useCallback(async (
    pageNum: number, search: string, filter: ActiveFilter,
    col: SortCol, order: SortOrder, orgType: RipeOrgType,
  ) => {
    setLoading(true);
    try {
      const res = await api.getShodanHosts({
        q: search,
        only_new_vulns: filter === "new_vulns",
        org_type: orgType || undefined,
        sort_by: col,
        sort_order: order,
        limit: PAGE_SIZE,
        offset: (pageNum - 1) * PAGE_SIZE,
      });
      setHosts(res.items);
      setTotal(res.total);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadStats();
    loadRipeStats();
    loadHosts(1, "", "all", "scanned_at", "desc", "");
  }, [loadStats, loadRipeStats, loadHosts]);

  const handleSearch = (val: string) => {
    setInputQ(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setQ(val);
      setPage(1);
      loadHosts(1, val, activeFilter, sortCol, sortOrder, orgTypeFilter);
    }, 400);
  };

  const handleFilter = (f: ActiveFilter) => {
    if (f === activeFilter) return;
    setActiveFilter(f);
    setPage(1);
    loadHosts(1, q, f, sortCol, sortOrder, orgTypeFilter);
  };

  const handleOrgTypeFilter = (t: RipeOrgType) => {
    const next = orgTypeFilter === t ? "" : t;
    setOrgTypeFilter(next);
    setPage(1);
    loadHosts(1, q, activeFilter, sortCol, sortOrder, next);
  };

  const handleSort = (col: SortCol) => {
    const newOrder = sortCol === col && sortOrder === "desc" ? "asc" : "desc";
    setSortCol(col);
    setSortOrder(newOrder);
    setPage(1);
    loadHosts(1, q, activeFilter, col, newOrder, orgTypeFilter);
  };

  const goPage = (p: number) => {
    if (p < 1 || p > totalPages) return;
    setPage(p);
    loadHosts(p, q, activeFilter, sortCol, sortOrder, orgTypeFilter);
  };

  const handleSync = async () => {
    setSyncing(true);
    setSyncMsg("");
    try {
      const res = await api.triggerRipeSync();
      setSyncMsg(res.message);
      // Bir necha soniyadan keyin stats ni yangilash
      setTimeout(() => { loadRipeStats(); setSyncMsg(""); }, 3000);
    } catch (e: unknown) {
      setSyncMsg(e instanceof Error ? e.message : "Xato");
    } finally {
      setSyncing(false);
    }
  };

  const pageNums: (number | "...")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pageNums.push(i);
  } else {
    pageNums.push(1);
    if (page > 3) pageNums.push("...");
    for (let i = Math.max(2, page - 1); i <= Math.min(totalPages - 1, page + 1); i++) pageNums.push(i);
    if (page < totalPages - 2) pageNums.push("...");
    pageNums.push(totalPages);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--text)" }}>UZ Hosts</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--muted)" }}>
            Shodan orqali yig&apos;ilgan Uzbekiston IP lari
          </p>
        </div>
        <button
          onClick={() => { loadStats(); loadRipeStats(); loadHosts(page, q, activeFilter, sortCol, sortOrder, orgTypeFilter); }}
          className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm"
          style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--muted)" }}
        >
          <RefreshCw size={14} /> Yangilash
        </button>
      </div>

      {/* Shodan Stats cards */}
      {statsLoading ? (
        <div className="flex justify-center py-6"><Spinner size={24} /></div>
      ) : stats && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <StatCard label="IP ro'yxati" value={stats.total_ip_list}
            sub="jami" icon={<Globe2 size={16} />} color="#6366f1" />
          <StatCard label="Skanerlangan" value={stats.total_scanned}
            sub="to'liq ma'lumot" icon={<Server size={16} />} color="#10b981"
            active={activeFilter === "all"}
            onClick={() => handleFilter("all")} />
          <StatCard label="Servislar" value={stats.total_services}
            sub="ochiq portlar" icon={<Layers size={16} />} color="#f59e0b" />
          <StatCard label="Jami CVE" value={stats.total_vulns}
            sub="zaifliklar" icon={<AlertTriangle size={16} />} color="#ef4444" />
          <StatCard
            label="Yangi CVE (host)"
            value={stats.new_vulns_hosts}
            sub={`${stats.new_vulns_count} ta zaiflik`}
            icon={<ShieldAlert size={16} />}
            color="#f43f5e"
            active={activeFilter === "new_vulns"}
            onClick={() => handleFilter("new_vulns")}
          />
          <button
            onClick={() => setShowNewVulns(true)}
            className="rounded-2xl p-5 flex flex-col gap-3 text-left transition-all"
            style={{ background: "rgba(244,63,94,0.08)", border: "1px solid rgba(244,63,94,0.25)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: "var(--muted)" }}>Yangi CVE ro&apos;yxati</span>
              <ExternalLink size={14} style={{ color: "#f43f5e" }} />
            </div>
            <p className="text-2xl font-bold" style={{ color: "#f43f5e" }}>
              {stats.new_vulns_count.toLocaleString()}
            </p>
            <p className="text-xs" style={{ color: "var(--muted)" }}>ko&apos;rish →</p>
          </button>
        </div>
      )}

      {/* RIPE NCC section */}
      <div className="rounded-2xl overflow-hidden"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        {/* RIPE header */}
        <div className="flex items-center justify-between px-5 py-3"
          style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
          <div className="flex items-center gap-2">
            <Network size={15} style={{ color: "var(--accent)" }} />
            <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
              RIPE NCC — O&apos;zbekiston ASN ma&apos;lumotlari
            </span>
            {ripeStats?.last_sync && (
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                · yangilangan: {new Date(ripeStats.last_sync).toLocaleDateString()}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            {syncMsg && (
              <span className="text-xs" style={{ color: "var(--muted)" }}>{syncMsg}</span>
            )}
            <button
              onClick={handleSync}
              disabled={syncing || ripeStats?.sync_running}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium disabled:opacity-50"
              style={{ background: "rgba(99,102,241,0.12)", color: "var(--accent)", border: "1px solid rgba(99,102,241,0.2)" }}
            >
              <RotateCw size={12} className={syncing || ripeStats?.sync_running ? "animate-spin" : ""} />
              {syncing || ripeStats?.sync_running ? "Sync..." : "Sync"}
            </button>
          </div>
        </div>

        {/* RIPE stats + org type filters */}
        {ripeLoading ? (
          <div className="flex justify-center py-5"><Spinner size={20} /></div>
        ) : ripeStats && ripeStats.total_asns > 0 ? (
          <div className="p-4 space-y-4">
            {/* Summary row */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {([
                ["Jami ASN", ripeStats.total_asns, "#6366f1"],
                ["IPv4 prefix", ripeStats.ipv4_prefixes, "#10b981"],
                ["IPv6 prefix", ripeStats.ipv6_prefixes, "#8b5cf6"],
                ["Jami IPv4", ripeStats.total_ipv4_addresses, "#f59e0b"],
                ["Jami prefix", ripeStats.total_prefixes, "#6b7280"],
              ] as [string, number, string][]).map(([label, val, color]) => (
                <div key={label} className="rounded-xl px-4 py-3 flex justify-between items-center"
                  style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                  <span className="text-xs" style={{ color: "var(--muted)" }}>{label}</span>
                  <span className="text-base font-bold" style={{ color }}>{val.toLocaleString()}</span>
                </div>
              ))}
            </div>

            {/* Org type filter buttons */}
            <div>
              <p className="text-xs mb-2 font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                Tashkilot turi bo&apos;yicha filter
              </p>
              <div className="flex flex-wrap gap-2">
                {(Object.keys(ORG_TYPE_META) as RipeOrgType[]).map((t) => {
                  if (!t) return null;
                  const meta = ORG_TYPE_META[t];
                  const asnCount  = ripeStats.by_org_type[t as keyof typeof ripeStats.by_org_type] ?? 0;
                  const hostCount = ripeStats.by_org_type_hosts[t as keyof typeof ripeStats.by_org_type_hosts] ?? 0;
                  const active = orgTypeFilter === t;
                  return (
                    <button
                      key={t}
                      onClick={() => handleOrgTypeFilter(t)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all"
                      style={{
                        background: active ? `${meta.color}20` : "var(--bg)",
                        color: active ? meta.color : "var(--muted)",
                        border: active ? `1px solid ${meta.color}55` : "1px solid var(--border)",
                      }}
                    >
                      {meta.icon}
                      {meta.label}
                      {/* ASN soni */}
                      <span className="px-1.5 py-0 rounded-full text-xs"
                        style={{
                          background: active ? `${meta.color}30` : "rgba(255,255,255,0.06)",
                          color: active ? meta.color : "var(--muted)",
                        }}
                        title={`${asnCount} ta ASN`}>
                        {asnCount} ASN
                      </span>
                      {/* Host soni */}
                      {hostCount > 0 && (
                        <span className="px-1.5 py-0 rounded-full text-xs"
                          style={{
                            background: active ? `${meta.color}20` : "rgba(255,255,255,0.04)",
                            color: active ? meta.color : "var(--muted)",
                            opacity: 0.8,
                          }}
                          title={`${hostCount.toLocaleString()} ta Shodan host`}>
                          {hostCount.toLocaleString()} host
                        </span>
                      )}
                    </button>
                  );
                })}
                {orgTypeFilter && (
                  <button
                    onClick={() => handleOrgTypeFilter("")}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs"
                    style={{ color: "var(--muted)", border: "1px solid var(--border)" }}
                  >
                    <X size={11} /> Filterni tozalash
                  </button>
                )}
              </div>
            </div>
          </div>
        ) : (
          <div className="py-6 text-center">
            <p className="text-sm" style={{ color: "var(--muted)" }}>
              RIPE ma&apos;lumoti yo&apos;q.{" "}
              <button onClick={handleSync} className="underline" style={{ color: "var(--accent)" }}>
                Sync qilish
              </button>
            </p>
          </div>
        )}
      </div>

      {/* Search */}
      <div className="flex gap-3 items-center">
        <input
          value={inputQ}
          onChange={(e) => handleSearch(e.target.value)}
          placeholder="IP, org yoki ISP bo'yicha qidiring..."
          className="flex-1 rounded-xl px-4 py-2.5 text-sm outline-none"
          style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }}
        />
        {activeFilter === "new_vulns" && (
          <span className="text-xs px-3 py-1.5 rounded-full font-medium"
            style={{ background: "rgba(244,63,94,0.12)", color: "#f43f5e", whiteSpace: "nowrap" }}>
            Yangi CVE filter aktiv
          </span>
        )}
        {orgTypeFilter && ORG_TYPE_META[orgTypeFilter] && (
          <span className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-full font-medium"
            style={{
              background: `${ORG_TYPE_META[orgTypeFilter].color}15`,
              color: ORG_TYPE_META[orgTypeFilter].color,
              border: `1px solid ${ORG_TYPE_META[orgTypeFilter].color}40`,
              whiteSpace: "nowrap",
            }}>
            {ORG_TYPE_META[orgTypeFilter].icon}
            {ORG_TYPE_META[orgTypeFilter].label}
          </span>
        )}
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {([
                  ["IP",        "ip"],
                  ["Org / ISP", "org"],
                  ["Mamlakat",  "country_code"],
                  ["Shahri",    "city"],
                  ["Portlar",   "services_count"],
                  ["CVE",       "vulns_count"],
                  ["Yangi CVE", "new_vulns_count"],
                  ["Skan vaqti","scanned_at"],
                ] as [string, SortCol][]).map(([label, col]) => (
                  <th key={col}
                    onClick={() => handleSort(col)}
                    className="text-left px-4 py-3 text-xs font-semibold uppercase tracking-wider cursor-pointer select-none"
                    style={{ color: sortCol === col ? "var(--accent)" : "var(--muted)" }}>
                    <span className="flex items-center gap-1">
                      {label}
                      <span style={{ opacity: sortCol === col ? 1 : 0.3 }}>
                        {sortCol === col ? (sortOrder === "asc" ? "▲" : "▼") : "▼"}
                      </span>
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="text-center py-12"><Spinner size={24} /></td></tr>
              ) : hosts.length === 0 ? (
                <tr><td colSpan={8} className="text-center py-12 text-sm" style={{ color: "var(--muted)" }}>
                  {q || activeFilter !== "all" ? "Hech narsa topilmadi" : "Ma'lumot yo'q"}
                </td></tr>
              ) : (
                hosts.map((h) => (
                  <tr key={h.id} onClick={() => setSelectedIp(h.ip)}
                    className="cursor-pointer transition-colors"
                    style={{ borderTop: "1px solid var(--border)" }}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}>
                    <td className="px-4 py-3 font-mono text-xs font-bold" style={{ color: "var(--accent)" }}>
                      {h.ip}
                    </td>
                    <td className="px-4 py-3 max-w-[180px]">
                      <p className="truncate text-xs font-medium" style={{ color: "var(--text)" }}>
                        {h.org || h.isp || "—"}
                      </p>
                      {h.org && h.isp && h.org !== h.isp && (
                        <p className="truncate text-xs" style={{ color: "var(--muted)" }}>{h.isp}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: "var(--text)" }}>{h.country_code || "—"}</td>
                    <td className="px-4 py-3 text-xs" style={{ color: "var(--muted)" }}>{h.city || "—"}</td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                        style={{
                          background: h.services_count > 0 ? "rgba(99,102,241,0.12)" : "transparent",
                          color: h.services_count > 0 ? "var(--accent)" : "var(--muted)",
                        }}>
                        {h.services_count}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      {h.vulns_count > 0 ? (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium"
                          style={{ background: "rgba(239,68,68,0.12)", color: "#ef4444" }}>
                          {h.vulns_count}
                        </span>
                      ) : <span className="text-xs" style={{ color: "var(--muted)" }}>0</span>}
                    </td>
                    <td className="px-4 py-3">
                      {h.new_vulns_count > 0 ? (
                        <span className="text-xs px-2 py-0.5 rounded-full font-bold"
                          style={{ background: "rgba(244,63,94,0.15)", color: "#f43f5e" }}>
                          +{h.new_vulns_count} yangi
                        </span>
                      ) : <span className="text-xs" style={{ color: "var(--muted)" }}>—</span>}
                    </td>
                    <td className="px-4 py-3 text-xs" style={{ color: "var(--muted)" }}>
                      {h.scanned_at ? new Date(h.scanned_at).toLocaleDateString() : "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3"
            style={{ borderTop: "1px solid var(--border)" }}>
            <p className="text-xs" style={{ color: "var(--muted)" }}>
              Jami {total.toLocaleString()} ta | sahifa {page} / {totalPages}
            </p>
            <div className="flex items-center gap-1">
              <button onClick={() => goPage(page - 1)} disabled={page === 1}
                className="w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30"
                style={{ background: "var(--bg)", color: "var(--muted)" }}>
                <ChevronLeft size={14} />
              </button>
              {pageNums.map((p, i) =>
                p === "..." ? (
                  <span key={i} className="px-1 text-xs" style={{ color: "var(--muted)" }}>…</span>
                ) : (
                  <button key={p} onClick={() => goPage(p as number)}
                    className="w-8 h-8 rounded-lg text-xs font-medium"
                    style={{
                      background: page === p ? "var(--accent-glow)" : "var(--bg)",
                      color: page === p ? "var(--accent)" : "var(--muted)",
                      border: page === p ? "1px solid rgba(99,102,241,0.3)" : "1px solid transparent",
                    }}>
                    {p}
                  </button>
                )
              )}
              <button onClick={() => goPage(page + 1)} disabled={page === totalPages}
                className="w-8 h-8 rounded-lg flex items-center justify-center disabled:opacity-30"
                style={{ background: "var(--bg)", color: "var(--muted)" }}>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {selectedIp && <HostDetailModal ip={selectedIp} onClose={() => setSelectedIp(null)} />}
      {showNewVulns && <NewVulnsModal onClose={() => setShowNewVulns(false)} />}
    </div>
  );
}
