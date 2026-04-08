"use client";
import { useState, useEffect, useCallback } from "react";
import { Search, X, ChevronRight, AlertTriangle, Shield } from "lucide-react";
import { api, CWESearchItem, CWEDetail, CVEBrief } from "@/lib/api";

interface Props {
  onSelect: (cwe: CWESearchItem) => void;
  onClose: () => void;
  initialId?: number | null;
}

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "#ef4444",
  HIGH: "#f97316",
  MEDIUM: "#f59e0b",
  LOW: "#22c55e",
};

export default function CWEPickerModal({ onSelect, onClose, initialId }: Props) {
  const [q, setQ] = useState("");
  const [items, setItems] = useState<CWESearchItem[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);

  const [selected, setSelected] = useState<CWESearchItem | null>(null);
  const [detail, setDetail] = useState<CWEDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [cveOffset, setCveOffset] = useState(0);

  const LIMIT = 20;
  const CVE_LIMIT = 30;

  const search = useCallback(async (query: string, off: number) => {
    setLoading(true);
    try {
      const res = await api.searchCWE({ q: query, limit: LIMIT, offset: off });
      setItems(res.items);
      setTotal(res.total);
    } catch {
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Debounce
  useEffect(() => {
    const t = setTimeout(() => { setOffset(0); search(q, 0); }, 300);
    return () => clearTimeout(t);
  }, [q, search]);

  useEffect(() => { search(q, offset); }, [offset]); // eslint-disable-line

  // Initial CWE ni load qilish
  useEffect(() => {
    if (initialId) loadDetail(initialId);
  }, []); // eslint-disable-line

  async function loadDetail(id: number, cvOff = 0) {
    setDetailLoading(true);
    try {
      const d = await api.getCWEDetail(id, CVE_LIMIT, cvOff);
      setDetail(d);
      setCveOffset(cvOff);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  }

  function handleSelect(item: CWESearchItem) {
    setSelected(item);
    loadDetail(item.id, 0);
  }

  function handleConfirm() {
    if (selected) onSelect(selected);
  }

  const severityBadge = (sev: string | null) => {
    if (!sev) return null;
    return (
      <span
        className="px-1.5 py-0.5 rounded text-xs font-bold"
        style={{ background: `${SEVERITY_COLOR[sev] ?? "#64748b"}22`, color: SEVERITY_COLOR[sev] ?? "#64748b" }}
      >
        {sev}
      </span>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.7)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="flex flex-col rounded-2xl overflow-hidden"
        style={{
          background: "var(--surface)",
          border: "1px solid var(--border)",
          width: "min(95vw, 1000px)",
          maxHeight: "88vh",
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2">
            <Shield size={18} style={{ color: "var(--accent)" }} />
            <span className="font-semibold text-sm" style={{ color: "var(--text)" }}>CWE tanlash</span>
          </div>
          <button onClick={onClose} style={{ color: "var(--muted)" }} className="hover:opacity-70">
            <X size={18} />
          </button>
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* Sol panel — qidiruv */}
          <div className="flex flex-col overflow-hidden" style={{ width: "420px", borderRight: "1px solid var(--border)" }}>
            {/* Search */}
            <div className="px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
              <div className="flex items-center gap-2 px-3 py-2 rounded-xl" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                <Search size={14} style={{ color: "var(--muted)" }} />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="CWE-79, SQL injection, XSS..."
                  className="flex-1 bg-transparent text-sm outline-none"
                  style={{ color: "var(--text)" }}
                />
                {q && (
                  <button onClick={() => setQ("")} style={{ color: "var(--muted)" }}>
                    <X size={12} />
                  </button>
                )}
              </div>
              <div className="mt-1.5 text-xs" style={{ color: "var(--muted)" }}>
                {total > 0 ? `${total} ta natija` : "Natija topilmadi"}
              </div>
            </div>

            {/* List */}
            <div className="flex-1 overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center py-8" style={{ color: "var(--muted)" }}>
                  <span className="text-sm">Qidirilyapti...</span>
                </div>
              ) : items.length === 0 ? (
                <div className="flex flex-col items-center gap-2 py-10" style={{ color: "var(--muted)" }}>
                  <AlertTriangle size={24} />
                  <span className="text-sm">Hech narsa topilmadi</span>
                </div>
              ) : (
                items.map((item) => {
                  const isActive = selected?.id === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleSelect(item)}
                      className="w-full text-left px-4 py-3 flex items-start gap-3 transition-all"
                      style={{
                        background: isActive ? "var(--accent-glow)" : "transparent",
                        borderLeft: isActive ? "2px solid var(--accent)" : "2px solid transparent",
                        borderBottom: "1px solid var(--border)",
                      }}
                    >
                      <div className="flex-shrink-0 mt-0.5">
                        <span
                          className="text-xs font-bold px-1.5 py-0.5 rounded"
                          style={{
                            background: isActive ? "var(--accent)" : "rgba(99,102,241,0.15)",
                            color: isActive ? "white" : "var(--accent)",
                          }}
                        >
                          CWE-{item.id}
                        </span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium truncate" style={{ color: "var(--text)" }}>{item.name}</p>
                        {item.description && (
                          <p className="text-xs mt-0.5 line-clamp-2" style={{ color: "var(--muted)" }}>
                            {item.description.slice(0, 100)}
                          </p>
                        )}
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="text-xs" style={{ color: "var(--muted)" }}>{item.type}</span>
                          {item.abstraction && (
                            <>
                              <span style={{ color: "var(--border)" }}>·</span>
                              <span className="text-xs" style={{ color: "var(--muted)" }}>{item.abstraction}</span>
                            </>
                          )}
                        </div>
                      </div>
                      {isActive && <ChevronRight size={14} style={{ color: "var(--accent)", flexShrink: 0, marginTop: 2 }} />}
                    </button>
                  );
                })
              )}
            </div>

            {/* Pagination */}
            {total > LIMIT && (
              <div className="flex items-center justify-between px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
                <button
                  disabled={offset === 0}
                  onClick={() => setOffset(Math.max(0, offset - LIMIT))}
                  className="text-xs px-3 py-1 rounded-lg disabled:opacity-30"
                  style={{ color: "var(--accent)", border: "1px solid var(--border)" }}
                >
                  ← Oldingi
                </button>
                <span className="text-xs" style={{ color: "var(--muted)" }}>
                  {offset + 1}–{Math.min(offset + LIMIT, total)} / {total}
                </span>
                <button
                  disabled={offset + LIMIT >= total}
                  onClick={() => setOffset(offset + LIMIT)}
                  className="text-xs px-3 py-1 rounded-lg disabled:opacity-30"
                  style={{ color: "var(--accent)", border: "1px solid var(--border)" }}
                >
                  Keyingi →
                </button>
              </div>
            )}
          </div>

          {/* O'ng panel — detail */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {!selected && !detailLoading ? (
              <div className="flex flex-col items-center justify-center h-full gap-3" style={{ color: "var(--muted)" }}>
                <Shield size={36} />
                <p className="text-sm">Chap tomondagi CWE dan birini tanlang</p>
              </div>
            ) : detailLoading ? (
              <div className="flex items-center justify-center h-full" style={{ color: "var(--muted)" }}>
                <span className="text-sm">Yuklanmoqda...</span>
              </div>
            ) : detail ? (
              <div className="flex flex-col overflow-hidden h-full">
                {/* CWE info */}
                <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
                  <div className="flex items-start gap-3">
                    <span
                      className="text-sm font-bold px-2 py-1 rounded-lg flex-shrink-0"
                      style={{ background: "var(--accent)", color: "white" }}
                    >
                      CWE-{detail.id}
                    </span>
                    <div>
                      <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>{detail.name}</p>
                      <div className="flex gap-2 mt-1">
                        <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--bg)", color: "var(--muted)", border: "1px solid var(--border)" }}>{detail.type}</span>
                        {detail.abstraction && (
                          <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--bg)", color: "var(--muted)", border: "1px solid var(--border)" }}>{detail.abstraction}</span>
                        )}
                      </div>
                    </div>
                  </div>
                  {detail.description && (
                    <p className="mt-3 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                      {detail.description}
                    </p>
                  )}
                  {detail.extended_description && (
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: "var(--muted)", opacity: 0.8 }}>
                      {detail.extended_description.slice(0, 300)}{detail.extended_description.length > 300 ? "..." : ""}
                    </p>
                  )}
                </div>

                {/* CVE list */}
                <div className="flex-1 overflow-y-auto">
                  <div className="px-5 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
                    <span className="text-xs font-semibold" style={{ color: "var(--text)" }}>
                      {"Bog'liq CVElar"} — {detail.cve_total} ta
                    </span>
                  </div>
                  {detail.cves.length === 0 ? (
                    <div className="flex items-center justify-center py-8" style={{ color: "var(--muted)" }}>
                      <span className="text-sm">CVE topilmadi</span>
                    </div>
                  ) : (
                    <table className="w-full text-xs">
                      <thead>
                        <tr style={{ background: "var(--bg)" }}>
                          <th className="text-left px-4 py-2 font-medium" style={{ color: "var(--muted)" }}>CVE ID</th>
                          <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>Score</th>
                          <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>Severity</th>
                          <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>Tavsif</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.cves.map((cve: CVEBrief, i: number) => (
                          <tr
                            key={cve.id}
                            style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)", borderBottom: "1px solid var(--border)" }}
                          >
                            <td className="px-4 py-2 font-mono" style={{ color: "var(--accent)" }}>{cve.id}</td>
                            <td className="px-3 py-2" style={{ color: "var(--text)" }}>
                              {cve.cvss_score != null ? cve.cvss_score.toFixed(1) : "—"}
                            </td>
                            <td className="px-3 py-2">{severityBadge(cve.cvss_severity)}</td>
                            <td className="px-3 py-2" style={{ color: "var(--muted)" }}>
                              {cve.description ? cve.description.slice(0, 80) + (cve.description.length > 80 ? "..." : "") : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {detail.cve_total > CVE_LIMIT && (
                    <div className="flex items-center justify-between px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
                      <button
                        disabled={cveOffset === 0}
                        onClick={() => loadDetail(detail.id, Math.max(0, cveOffset - CVE_LIMIT))}
                        className="text-xs px-3 py-1 rounded-lg disabled:opacity-30"
                        style={{ color: "var(--accent)", border: "1px solid var(--border)" }}
                      >← Oldingi</button>
                      <span className="text-xs" style={{ color: "var(--muted)" }}>
                        {cveOffset + 1}–{Math.min(cveOffset + CVE_LIMIT, detail.cve_total)} / {detail.cve_total}
                      </span>
                      <button
                        disabled={cveOffset + CVE_LIMIT >= detail.cve_total}
                        onClick={() => loadDetail(detail.id, cveOffset + CVE_LIMIT)}
                        className="text-xs px-3 py-1 rounded-lg disabled:opacity-30"
                        style={{ color: "var(--accent)", border: "1px solid var(--border)" }}
                      >Keyingi →</button>
                    </div>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4" style={{ borderTop: "1px solid var(--border)" }}>
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm"
            style={{ color: "var(--muted)", border: "1px solid var(--border)" }}
          >
            Bekor qilish
          </button>
          <button
            onClick={handleConfirm}
            disabled={!selected}
            className="px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-40"
            style={{ background: "var(--accent)", color: "white" }}
          >
            Tanlash — {selected ? `CWE-${selected.id}` : "..."}
          </button>
        </div>
      </div>
    </div>
  );
}
