"use client";
import { useState, useRef, useCallback } from "react";
import {
  Upload, FileText, CheckCircle, AlertCircle, Clock,
  BarChart2, X, RefreshCw,
} from "lucide-react";
import { api, UploadItem } from "@/lib/api";
import Spinner from "./Spinner";

type UploadState = "idle" | "uploading" | "polling";

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; bg: string; icon: React.ReactNode }> = {
    pending:  { color: "var(--warning)", bg: "rgba(245,158,11,0.1)",  icon: <Clock size={12} /> },
    processing: { color: "var(--accent)", bg: "var(--accent-glow)",   icon: <Spinner size={12} /> },
    done:     { color: "var(--success)", bg: "rgba(34,197,94,0.1)",   icon: <CheckCircle size={12} /> },
    error:    { color: "var(--danger)",  bg: "rgba(239,68,68,0.1)",   icon: <AlertCircle size={12} /> },
  };
  const s = map[status] ?? map.pending;
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold capitalize"
      style={{ color: s.color, background: s.bg }}
    >
      {s.icon}
      {status}
    </span>
  );
}

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5" style={{ color: "var(--muted)" }}>
        <span>Progress</span>
        <span>{pct}%</span>
      </div>
      <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${pct}%`,
            background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
          }}
        />
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color?: string }) {
  return (
    <div
      className="rounded-xl p-4 flex flex-col gap-1"
      style={{ background: "var(--bg)", border: "1px solid var(--border)" }}
    >
      <span className="text-xs" style={{ color: "var(--muted)" }}>{label}</span>
      <span className="text-xl font-bold" style={{ color: color || "var(--text)" }}>
        {value.toLocaleString()}
      </span>
    </div>
  );
}

export default function UploadPanel() {
  const [file, setFile] = useState<File | null>(null);
  const [state, setState] = useState<UploadState>("idle");
  const [status, setStatus] = useState<UploadItem | null>(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  const pollStatus = useCallback(async (id: number) => {
    setState("polling");
    const poll = async () => {
      try {
        const s = await api.getUploadStatus(id);
        setStatus(s);
        if (s.status === "processing" || s.status === "pending") {
          pollRef.current = setTimeout(poll, 1500);
        } else {
          setState("idle");
        }
      } catch {
        setState("idle");
      }
    };
    poll();
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setError("");
    setState("uploading");
    setStatus(null);
    try {
      const res = await api.uploadFile(file);
      pollStatus(res.id);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setState("idle");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) setFile(f);
  };

  const reset = () => {
    if (pollRef.current) clearTimeout(pollRef.current);
    setFile(null);
    setState("idle");
    setStatus(null);
    setError("");
  };

  const isActive = state !== "idle";

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>
          Upload Leak File
        </h2>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Upload credential files for processing and import
        </p>
      </div>

      {/* Drop zone */}
      <div
        onClick={() => !isActive && fileRef.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className="rounded-2xl p-10 flex flex-col items-center justify-center gap-4 transition-all cursor-pointer"
        style={{
          background: dragging
            ? "rgba(99,102,241,0.08)"
            : file
            ? "rgba(99,102,241,0.04)"
            : "var(--surface)",
          border: `2px dashed ${dragging ? "var(--accent)" : file ? "rgba(99,102,241,0.4)" : "var(--border)"}`,
          cursor: isActive ? "default" : "pointer",
        }}
      >
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])}
          disabled={isActive}
        />
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center"
          style={{
            background: file ? "rgba(99,102,241,0.15)" : "var(--bg)",
            border: "1px solid var(--border)",
          }}
        >
          {file ? (
            <FileText size={24} style={{ color: "var(--accent)" }} />
          ) : (
            <Upload size={24} style={{ color: "var(--muted)" }} />
          )}
        </div>

        {file ? (
          <div className="text-center">
            <p className="font-semibold text-sm" style={{ color: "var(--text)" }}>
              {file.name}
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          </div>
        ) : (
          <div className="text-center">
            <p className="font-medium text-sm" style={{ color: "var(--text)" }}>
              Drop file here or click to browse
            </p>
            <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>
              Supports .txt, .csv and similar credential files
            </p>
          </div>
        )}
      </div>

      {/* Actions */}
      {file && (
        <div className="flex gap-3">
          <button
            onClick={handleUpload}
            disabled={isActive}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              color: "white",
              opacity: isActive ? 0.5 : 1,
            }}
          >
            {state === "uploading" ? <Spinner size={14} /> : <Upload size={14} />}
            {state === "uploading" ? "Uploading..." : "Upload File"}
          </button>
          {!isActive && (
            <button
              onClick={reset}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all"
              style={{
                background: "var(--surface)",
                color: "var(--muted)",
                border: "1px solid var(--border)",
              }}
            >
              <X size={14} /> Clear
            </button>
          )}
        </div>
      )}

      {/* Error */}
      {error && (
        <div
          className="rounded-xl px-4 py-3 text-sm flex items-center gap-2"
          style={{
            background: "rgba(239,68,68,0.1)",
            border: "1px solid rgba(239,68,68,0.3)",
            color: "var(--danger)",
          }}
        >
          <AlertCircle size={14} />
          {error}
        </div>
      )}

      {/* Status card */}
      {status && (
        <div
          className="rounded-2xl overflow-hidden"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
        >
          <div
            className="px-5 py-4 flex items-center justify-between"
            style={{ borderBottom: "1px solid var(--border)" }}
          >
            <div className="flex items-center gap-3">
              <BarChart2 size={16} style={{ color: "var(--accent)" }} />
              <div>
                <p className="text-sm font-semibold" style={{ color: "var(--text)" }}>
                  {status.original_filename}
                </p>
                <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>
                  ID #{status.id}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={status.status} />
              {(status.status === "processing" || status.status === "pending") && (
                <RefreshCw size={14} className="animate-spin" style={{ color: "var(--accent)" }} />
              )}
            </div>
          </div>

          <div className="p-5 space-y-5">
            {status.total_lines > 0 && (
              <ProgressBar value={status.processed_lines} max={status.total_lines} />
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Total Lines" value={status.total_lines} />
              <StatCard label="Inserted" value={status.inserted_count} color="var(--success)" />
              <StatCard label="Skipped" value={status.skipped_count} color="var(--warning)" />
              <StatCard label="Invalid" value={status.invalid_count} color="var(--danger)" />
            </div>

            {status.error_message && (
              <div
                className="rounded-xl px-4 py-3 text-sm flex items-center gap-2"
                style={{
                  background: "rgba(239,68,68,0.1)",
                  border: "1px solid rgba(239,68,68,0.3)",
                  color: "var(--danger)",
                }}
              >
                <AlertCircle size={14} />
                {status.error_message}
              </div>
            )}

            {status.finished_at && (
              <p className="text-xs" style={{ color: "var(--muted)" }}>
                Completed: {new Date(status.finished_at).toLocaleString()}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
