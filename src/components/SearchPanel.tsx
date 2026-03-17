"use client";
import { useState, useCallback } from "react";
import {
  Search, Filter, Copy, Check, ChevronLeft, ChevronRight,
  Globe, User, Lock, LayoutGrid,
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

  const totalPages = result ? Math.ceil(result.total / PAGE_SIZE) : 0;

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
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: "var(--muted)" }}
            />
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
            className="px-5 py-3 flex items-center justify-between"
            style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}
          >
            <span className="text-sm" style={{ color: "var(--muted)" }}>
              <span className="font-semibold" style={{ color: "var(--text)" }}>
                {result.total.toLocaleString()}
              </span>{" "}
              results found
            </span>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Page {page + 1} of {totalPages || 1}
            </span>
          </div>

          {result.items.length === 0 ? (
            <div className="py-16 text-center" style={{ background: "var(--surface)" }}>
              <p style={{ color: "var(--muted)" }}>No results found</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto" style={{ background: "var(--surface)" }}>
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
              {totalPages > 1 && (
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
                  <div className="flex gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      const p = Math.max(0, Math.min(page - 2, totalPages - 5)) + i;
                      return (
                        <button
                          key={p}
                          onClick={() => doSearch(p)}
                          disabled={loading}
                          className="w-8 h-8 rounded-lg text-xs font-medium transition-all"
                          style={{
                            background: p === page ? "var(--accent)" : "var(--bg)",
                            color: p === page ? "white" : "var(--muted)",
                            border: "1px solid var(--border)",
                            opacity: loading && p !== page ? 0.5 : 1,
                          }}
                        >
                          {loading && p === page ? <Spinner size={10} /> : p + 1}
                        </button>
                      );
                    })}
                  </div>
                  <button
                    onClick={() => doSearch(page + 1)}
                    disabled={page >= totalPages - 1 || loading}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                    style={{
                      color: page >= totalPages - 1 || loading ? "var(--border)" : "var(--muted)",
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
