"use client";
import { useState, useCallback } from "react";
import {
  Search, Filter, Copy, Check, ChevronLeft, ChevronRight,
  Globe, User, Lock, LayoutGrid, Download,
} from "lucide-react";
import { api, CredentialOut, CredentialSearchResult, MatchType, SearchField } from "@/lib/api";
import Spinner from "./Spinner";

const FIELDS: { id: SearchField; label: string; icon: React.ReactNode }[] = [
  { id: "login", label: "Login", icon: <User size={12} /> },
  { id: "password", label: "Password", icon: <Lock size={12} /> },
  { id: "url", label: "URL", icon: <Globe size={12} /> },
  { id: "domain", label: "Domain", icon: <LayoutGrid size={12} /> },
];

const PAGE_SIZE = 20;

function copyText(text: string) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text: string) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  document.execCommand("copy");
  document.body.removeChild(ta);
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    copyText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <button
      onClick={copy}
      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded"
      style={{ color: copied ? "var(--success)" : "var(--muted)" }}
    >
      {copied ? <Check size={12} /> : <Copy size={12} />}
    </button>
  );
}

function CredRow({ cred }: { cred: CredentialOut }) {
  return (
    <tr
      className="group border-b transition-colors"
      style={{ borderColor: "var(--border)" }}
      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(99,102,241,0.04)")}
      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
    >
      <td className="px-4 py-3 text-xs max-w-[180px]" style={{ color: "var(--accent)" }}>
        <div className="flex items-center gap-1">
          <span className="truncate" title={cred.url}>{cred.domain || cred.url}</span>
          <CopyButton text={cred.url} />
        </div>
      </td>
      <td className="px-4 py-3 text-xs max-w-[160px]" style={{ color: "var(--text)" }}>
        <div className="flex items-center gap-1">
          <span className="truncate font-mono" title={cred.login}>{cred.login}</span>
          <CopyButton text={cred.login} />
        </div>
      </td>
      <td className="px-4 py-3 text-xs max-w-[160px]">
        <div className="flex items-center gap-1">
          <span
            className="truncate font-mono px-2 py-0.5 rounded"
            style={{ background: "rgba(239,68,68,0.08)", color: "var(--danger)" }}
            title={cred.password}
          >
            {cred.password}
          </span>
          <CopyButton text={cred.password} />
        </div>
      </td>
      <td className="px-4 py-3 text-xs max-w-[200px] hidden xl:table-cell" style={{ color: "var(--muted)" }}>
        {cred.raw_line ? (
          <div className="flex items-center gap-1">
            <span className="truncate font-mono" title={cred.raw_line}>{cred.raw_line}</span>
            <CopyButton text={cred.raw_line} />
          </div>
        ) : (
          <span style={{ color: "var(--border)" }}>—</span>
        )}
      </td>
      <td className="px-4 py-3 text-xs hidden lg:table-cell" style={{ color: "var(--muted)" }}>
        {new Date(cred.created_at).toLocaleDateString()}
      </td>
    </tr>
  );
}

export default function SearchPanel() {
  const [query, setQuery] = useState("");
  const [matchType, setMatchType] = useState<MatchType>("like");
  const [fields, setFields] = useState<SearchField[]>([]);
  const [result, setResult] = useState<CredentialSearchResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ loaded: number; total: number } | null>(null);
  const [exportMsg, setExportMsg] = useState<string | null>(null);

  const toggleField = (f: SearchField) => {
    setFields((prev) =>
      prev.includes(f) ? prev.filter((x) => x !== f) : [...prev, f]
    );
  };

  const doSearch = useCallback(
    async (pageNum = 0) => {
      if (!query.trim()) return;
      setLoading(true);
      setError("");
      try {
        const res = await api.searchLeaks({
          q: query.trim(),
          match_type: matchType,
          fields: fields.length > 0 ? fields : undefined,
          limit: PAGE_SIZE,
          offset: pageNum * PAGE_SIZE,
        });
        setResult(res);
        setPage(pageNum);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : "Search failed");
      } finally {
        setLoading(false);
      }
    },
    [query, matchType, fields]
  );

  const doExport = useCallback(async () => {
    if (!query.trim()) return;
    setExporting(true);
    setExportProgress(null);
    setExportMsg(null);
    try {
      const res = await api.exportSearchCSV(
        { q: query.trim(), match_type: matchType, fields: fields.length > 0 ? fields : undefined },
        (loaded) => setExportProgress({ loaded, total: 0 })
      );
      if (res.truncated) {
        setExportMsg(`CSV yuklandi (dastlabki 100,000 ta yozuv — limit)`);
      } else {
        setExportMsg(`CSV yuklandi — ${res.total.toLocaleString()} ta yozuv`);
      }
    } catch (err: unknown) {
      setExportMsg(`Xato: ${err instanceof Error ? err.message : "Export failed"}`);
    } finally {
      setExporting(false);
      setExportProgress(null);
      setTimeout(() => setExportMsg(null), 5000);
    }
  }, [query, matchType, fields]);

  const totalPages = result ? Math.ceil(result.total / PAGE_SIZE) : 0;
  const hasMore = result ? result.items.length === PAGE_SIZE : false;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>
          Search Credentials
        </h2>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Search through leaked credential database
        </p>
      </div>

      {/* Search box */}
      <div
        className="rounded-2xl p-5 space-y-4"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
      >
        <div className="flex gap-3">
          <div className="relative flex-1">
            {loading ? (
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2">
                <Spinner size={16} />
              </span>
            ) : (
              <Search
                size={16}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: "var(--muted)" }}
              />
            )}
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && doSearch(0)}
              placeholder="Search by email, domain, password..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl text-sm outline-none"
              style={{
                background: "var(--bg)",
                border: "1px solid var(--border)",
                color: "var(--text)",
              }}
              onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
              onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
            />
          </div>
          <button
            onClick={() => doSearch(0)}
            disabled={loading || !query.trim()}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all"
            style={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              color: "white",
              opacity: loading || !query.trim() ? 0.5 : 1,
            }}
          >
            {loading ? <Spinner size={14} /> : <Search size={14} />}
            Search
          </button>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <Filter size={13} style={{ color: "var(--muted)" }} />
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Match:
            </span>
          </div>
          {(["like", "match"] as MatchType[]).map((mt) => (
            <button
              key={mt}
              onClick={() => setMatchType(mt)}
              className="px-3 py-1 rounded-lg text-xs font-medium transition-all"
              style={{
                background:
                  matchType === mt ? "var(--accent-glow)" : "var(--bg)",
                color: matchType === mt ? "var(--accent)" : "var(--muted)",
                border:
                  matchType === mt
                    ? "1px solid rgba(99,102,241,0.3)"
                    : "1px solid var(--border)",
              }}
            >
              {mt === "like" ? "Contains" : "Exact"}
            </button>
          ))}

          <div className="w-px h-4 mx-1" style={{ background: "var(--border)" }} />

          <span className="text-xs" style={{ color: "var(--muted)" }}>Fields:</span>
          {FIELDS.map((f) => (
            <button
              key={f.id}
              onClick={() => toggleField(f.id)}
              className="flex items-center gap-1 px-3 py-1 rounded-lg text-xs font-medium transition-all"
              style={{
                background: fields.includes(f.id) ? "var(--accent-glow)" : "var(--bg)",
                color: fields.includes(f.id) ? "var(--accent)" : "var(--muted)",
                border: fields.includes(f.id)
                  ? "1px solid rgba(99,102,241,0.3)"
                  : "1px solid var(--border)",
              }}
            >
              {f.icon}
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm"
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            color: "var(--danger)",
          }}
        >
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ border: "1px solid var(--border)" }}
        >
          {/* Stats bar */}
          <div
            className="px-5 py-3 flex items-center justify-between gap-3 flex-wrap"
            style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}
          >
            <span className="text-sm" style={{ color: "var(--muted)" }}>
              <span className="font-semibold" style={{ color: "var(--text)" }}>
                {result.total.toLocaleString()}
              </span>
              {hasMore && <span style={{ color: "var(--accent)" }}>+</span>}{" "}
              results found
            </span>
            <div className="flex items-center gap-3 flex-wrap">
              {loading && <Spinner size={14} />}
              <span className="text-xs" style={{ color: "var(--muted)" }}>
                Page {page + 1}{hasMore || page + 1 < totalPages ? " / ..." : ` / ${totalPages || 1}`}
              </span>
              {/* Export CSV button */}
              <button
                onClick={doExport}
                disabled={exporting || loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all"
                style={{
                  background: exporting ? "var(--bg)" : "rgba(34,197,94,0.12)",
                  color: exporting ? "var(--muted)" : "#22c55e",
                  border: exporting ? "1px solid var(--border)" : "1px solid rgba(34,197,94,0.3)",
                  opacity: loading ? 0.5 : 1,
                  cursor: exporting || loading ? "not-allowed" : "pointer",
                }}
              >
                {exporting ? (
                  <>
                    <Spinner size={12} />
                    {exportProgress
                      ? `${exportProgress.loaded.toLocaleString()} ta...`
                      : "Yuklanmoqda..."}
                  </>
                ) : (
                  <>
                    <Download size={13} />
                    Export CSV
                  </>
                )}
              </button>
            </div>
          </div>
          {/* Export xabar */}
          {exportMsg && (
            <div
              className="px-5 py-2 text-xs"
              style={{
                background: exportMsg.startsWith("Xato")
                  ? "rgba(239,68,68,0.08)"
                  : "rgba(34,197,94,0.08)",
                color: exportMsg.startsWith("Xato") ? "var(--danger)" : "#22c55e",
                borderBottom: "1px solid var(--border)",
              }}
            >
              {exportMsg}
            </div>
          )}

          {result.items.length === 0 ? (
            <div className="py-16 text-center" style={{ background: "var(--surface)" }}>
              <p style={{ color: "var(--muted)" }}>No results found</p>
            </div>
          ) : (
            <>
              <div className="relative overflow-x-auto" style={{ background: "var(--surface)" }}>
                {loading && (
                  <div
                    className="absolute inset-0 z-10 flex items-center justify-center"
                    style={{ background: "rgba(18,18,26,0.6)", backdropFilter: "blur(2px)" }}
                  >
                    <Spinner size={28} />
                  </div>
                )}
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: "1px solid var(--border)" }}>
                      {[
                        { label: "Domain / URL", cls: "" },
                        { label: "Login", cls: "" },
                        { label: "Password", cls: "" },
                        { label: "Raw Line", cls: "hidden xl:table-cell" },
                        { label: "Date", cls: "hidden lg:table-cell" },
                      ].map(({ label, cls }) => (
                        <th
                          key={label}
                          className={`px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider ${cls}`}
                          style={{ color: "var(--muted)" }}
                        >
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {result.items.map((c) => (
                      <CredRow key={c.id} cred={c} />
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {(page > 0 || hasMore) && (
                <div
                  className="px-5 py-3 flex items-center justify-between"
                  style={{ borderTop: "1px solid var(--border)", background: "var(--surface)" }}
                >
                  <button
                    onClick={() => doSearch(page - 1)}
                    disabled={page === 0 || loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    style={{
                      color: page === 0 || loading ? "var(--border)" : "var(--muted)",
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      opacity: loading ? 0.5 : 1,
                    }}
                  >
                    {loading ? <Spinner size={12} /> : <ChevronLeft size={14} />} Previous
                  </button>
                  <div className="flex gap-1 items-center">
                    {/* Orqadagi sahifalar */}
                    {[page - 2, page - 1].filter(p => p >= 0).map(p => (
                      <button
                        key={p}
                        onClick={() => doSearch(p)}
                        disabled={loading}
                        className="w-8 h-8 rounded-lg text-xs font-medium transition-all"
                        style={{
                          background: "var(--bg)",
                          color: "var(--muted)",
                          border: "1px solid var(--border)",
                          opacity: loading ? 0.5 : 1,
                        }}
                      >
                        {p + 1}
                      </button>
                    ))}
                    {/* Joriy sahifa */}
                    <button
                      className="w-8 h-8 rounded-lg text-xs font-medium"
                      style={{ background: "var(--accent)", color: "white", border: "1px solid var(--accent)" }}
                    >
                      {loading ? <Spinner size={10} /> : page + 1}
                    </button>
                    {/* Keyingi sahifa va ... */}
                    {hasMore && (
                      <>
                        <button
                          onClick={() => doSearch(page + 1)}
                          disabled={loading}
                          className="w-8 h-8 rounded-lg text-xs font-medium transition-all"
                          style={{
                            background: "var(--bg)",
                            color: "var(--muted)",
                            border: "1px solid var(--border)",
                            opacity: loading ? 0.5 : 1,
                          }}
                        >
                          {page + 2}
                        </button>
                        <span className="text-xs px-1" style={{ color: "var(--muted)" }}>…</span>
                      </>
                    )}
                  </div>
                  <button
                    onClick={() => doSearch(page + 1)}
                    disabled={!hasMore || loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    style={{
                      color: !hasMore || loading ? "var(--border)" : "var(--muted)",
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      opacity: loading ? 0.5 : 1,
                    }}
                  >
                    Next {loading ? <Spinner size={12} /> : <ChevronRight size={14} />}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
