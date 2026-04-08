"use client";
import { useEffect, useState, useCallback } from "react";
import {
  CheckCircle, AlertCircle, Clock, Loader2,
  ChevronLeft, ChevronRight, RefreshCw, Download,
  ArrowUp, ArrowDown, ArrowUpDown,
} from "lucide-react";
import { api, UploadListResponse } from "@/lib/api";
import Spinner from "./Spinner";

const PAGE_SIZE = 20;

const STATUS_META: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
  uploaded:   { color: "var(--warning)", bg: "rgba(245,158,11,0.1)",  icon: <Clock size={11} /> },
  processing: { color: "var(--accent)",  bg: "var(--accent-glow)",    icon: <Loader2 size={11} className="animate-spin" /> },
  finished:   { color: "var(--success)", bg: "rgba(34,197,94,0.1)",   icon: <CheckCircle size={11} /> },
  failed:     { color: "var(--danger)",  bg: "rgba(239,68,68,0.1)",   icon: <AlertCircle size={11} /> },
};

function StatusBadge({ status }: { status: string }) {
  const m = STATUS_META[status] ?? STATUS_META.pending;
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium capitalize"
      style={{ color: m.color, background: m.bg }}
    >
      {m.icon} {status}
    </span>
  );
}


function duration(start: string | null, end: string | null) {
  if (!start || !end) return "—";
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const STATUS_FILTERS = ["all", "uploaded", "processing", "finished", "failed"];

type SortKey = "lines" | "inserted" | "skipped" | "duration" | "date";
type SortOrder = "asc" | "desc" | null;

function SortIcon({ col, sortBy, sortOrder }: { col: SortKey; sortBy: SortKey | null; sortOrder: SortOrder }) {
  if (sortBy !== col) return <ArrowUpDown size={11} style={{ opacity: 0.3 }} />;
  if (sortOrder === "asc") return <ArrowUp size={11} style={{ color: "var(--accent)" }} />;
  return <ArrowDown size={11} style={{ color: "var(--accent)" }} />;
}

export default function UploadsLogPanel() {
  const [data, setData] = useState<UploadListResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState<SortKey | null>(null);
  const [sortOrder, setSortOrder] = useState<SortOrder>(null);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = useCallback(async (
    pageNum = 0,
    status = statusFilter,
    sb: SortKey | null = sortBy,
    so: SortOrder = sortOrder,
  ) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getUploads({
        limit: PAGE_SIZE,
        offset: pageNum * PAGE_SIZE,
        status: status === "all" ? undefined : status,
        sort_by: sb ?? undefined,
        sort_order: so ?? undefined,
      });
      setData(res);
      setPage(pageNum);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load uploads");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, sortBy, sortOrder]);

  const handleSort = (col: SortKey) => {
    let newOrder: SortOrder;
    if (sortBy !== col) {
      newOrder = "desc";
    } else if (sortOrder === "desc") {
      newOrder = "asc";
    } else {
      newOrder = null;
    }
    const newSortBy = newOrder ? col : null;
    setSortBy(newSortBy);
    setSortOrder(newOrder);
    load(0, statusFilter, newSortBy, newOrder);
  };

  useEffect(() => { load(0); }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const changeFilter = (s: string) => {
    setStatusFilter(s);
    load(0, s);
  };

  const totalPages = data ? Math.ceil(data.total / PAGE_SIZE) : 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>Upload Logs</h2>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>All upload history</p>
        </div>
        <button
          onClick={() => load(page)}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium"
          style={{ background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--border)" }}
        >
          <RefreshCw size={13} /> Refresh
        </button>
      </div>

      {/* Status filter */}
      <div className="flex gap-2 flex-wrap">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => changeFilter(s)}
            className="px-3 py-1 rounded-lg text-xs font-medium transition-all capitalize"
            style={{
              background: statusFilter === s ? "var(--accent-glow)" : "var(--surface)",
              color: statusFilter === s ? "var(--accent)" : "var(--muted)",
              border: statusFilter === s ? "1px solid rgba(99,102,241,0.3)" : "1px solid var(--border)",
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm flex items-center gap-2"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}
        >
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* Table */}
      <div
        className="rounded-2xl overflow-hidden"
        style={{ border: "1px solid var(--border)" }}
      >
        <div
          className="px-5 py-3 flex items-center justify-between"
          style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}
        >
          <span className="text-sm" style={{ color: "var(--muted)" }}>
            <span className="font-semibold" style={{ color: "var(--text)" }}>
              {data?.total.toLocaleString() ?? "—"}
            </span>{" "}
            uploads
          </span>
          {loading && <Spinner size={14} />}
        </div>

        <div className="overflow-x-auto" style={{ background: "var(--surface)" }}>
          <table className="w-full">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)" }}>
                {(["#", "File", "Status"] as const).map((h) => (
                  <th key={h} className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
                    {h}
                  </th>
                ))}
                {(["lines", "inserted", "skipped", "duration", "date"] as SortKey[]).map((col) => (
                  <th
                    key={col}
                    className="px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wider cursor-pointer select-none"
                    style={{ color: sortBy === col ? "var(--accent)" : "var(--muted)" }}
                    onClick={() => handleSort(col)}
                  >
                    <span className="flex items-center gap-1">
                      {col} <SortIcon col={col} sortBy={sortBy} sortOrder={sortOrder} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {!loading && data?.items.length === 0 && (
                <tr>
                  <td colSpan={9} className="px-4 py-12 text-center text-sm" style={{ color: "var(--muted)" }}>
                    No uploads found
                  </td>
                </tr>
              )}
              {data?.items.map((item) => (
                <>
                  <tr
                    key={item.id}
                    className="border-b cursor-pointer transition-colors"
                    style={{ borderColor: "var(--border)" }}
                    onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                    onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(99,102,241,0.04)")}
                    onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                  >
                    <td className="px-4 py-2.5 text-xs" style={{ color: "var(--muted)" }}>
                      {item.id}
                    </td>
                    <td className="px-4 py-2.5 text-xs max-w-[160px]" style={{ color: "var(--text)" }}>
                      <span className="truncate block font-mono" title={item.original_filename}>{item.original_filename}</span>
                    </td>
                    <td className="px-4 py-2.5 text-xs">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-2.5 text-xs" style={{ color: "var(--text)" }}>
                      {item.total_lines.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-xs font-medium" style={{ color: "var(--success)" }}>
                      {item.inserted_count.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-xs" style={{ color: "var(--warning)" }}>
                      {item.skipped_count.toLocaleString()}
                    </td>
                    <td className="px-4 py-2.5 text-xs" style={{ color: "var(--muted)" }}>
                      {duration(item.started_at, item.finished_at)}
                    </td>
                    <td className="px-4 py-2.5 text-xs" style={{ color: "var(--muted)" }}>
                      {new Date(item.created_at).toLocaleDateString()}
                    </td>
                  </tr>

                  {/* Expanded row */}
                  {expanded === item.id && (
                    <tr key={`exp-${item.id}`} style={{ background: "rgba(99,102,241,0.03)" }}>
                      <td colSpan={9} className="px-6 py-4">
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                          <div>
                            <p style={{ color: "var(--muted)" }}>Stored filename</p>
                            <p className="font-mono mt-0.5 break-all" style={{ color: "var(--text)" }}>
                              {item.stored_filename}
                            </p>
                          </div>
                          <div>
                            <p style={{ color: "var(--muted)" }}>Invalid lines</p>
                            <p className="font-semibold mt-0.5" style={{ color: "var(--danger)" }}>
                              {item.invalid_count.toLocaleString()}
                            </p>
                          </div>
                          <div>
                            <p style={{ color: "var(--muted)" }}>Started at</p>
                            <p className="mt-0.5" style={{ color: "var(--text)" }}>
                              {item.started_at ? new Date(item.started_at).toLocaleString() : "—"}
                            </p>
                          </div>
                          <div>
                            <p style={{ color: "var(--muted)" }}>Finished at</p>
                            <p className="mt-0.5" style={{ color: "var(--text)" }}>
                              {item.finished_at ? new Date(item.finished_at).toLocaleString() : "—"}
                            </p>
                          </div>
                          {item.error_message && (
                            <div className="col-span-4">
                              <p style={{ color: "var(--muted)" }}>Error</p>
                              <p className="mt-0.5 font-mono" style={{ color: "var(--danger)" }}>
                                {item.error_message}
                              </p>
                            </div>
                          )}
                          {item.reject_file_path && (
                            <div className="col-span-4">
                              <p style={{ color: "var(--muted)" }}>Reject file</p>
                              <div className="flex items-center gap-3 mt-0.5">
                                <p className="font-mono break-all" style={{ color: "var(--warning)" }}>
                                  {item.reject_file_path}
                                </p>
                                <button
                                  onClick={async (e) => {
                                    e.stopPropagation();
                                    try {
                                      const filename = item.reject_file_path!.split("/").pop() || `upload_${item.id}_rejected.txt`;
                                      await api.downloadRejectFile(item.id, filename);
                                    } catch {
                                      alert("Yuklab olishda xato");
                                    }
                                  }}
                                  className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-medium transition-colors"
                                  style={{
                                    background: "rgba(245,158,11,0.15)",
                                    color: "var(--warning)",
                                    border: "1px solid rgba(245,158,11,0.3)",
                                  }}
                                  title="Reject faylni yuklab olish"
                                >
                                  <Download size={12} /> Download
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </>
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
              onClick={() => load(page - 1)}
              disabled={page === 0 || loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
              style={{
                color: page === 0 || loading ? "var(--border)" : "var(--muted)",
                background: "var(--bg)",
                border: "1px solid var(--border)",
                opacity: loading ? 0.5 : 1,
              }}
            >
              {loading ? <Spinner size={12} /> : <ChevronLeft size={14} />} Previous
            </button>
            <span className="text-xs" style={{ color: "var(--muted)" }}>
              Page {page + 1} / {totalPages}
            </span>
            <button
              onClick={() => load(page + 1)}
              disabled={page >= totalPages - 1 || loading}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium"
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
      </div>
    </div>
  );
}
