"use client";
import { useState, useEffect, useCallback } from "react";
import {
  Plus, Search, Pencil, Trash2, FileText, Mail,
  ChevronLeft, ChevronRight, X, Save, Shield, AlertTriangle,
  History, CheckCircle,
} from "lucide-react";
import { api, ReportOut, ReportCreate, ReportUpdate, CWESearchItem, AuditLogOut, CWEDetail, CVEBrief } from "@/lib/api";
import { UserOut } from "@/lib/api";
import CWEPickerModal from "./CWEPickerModal";

interface Props { user: UserOut }

type ModalMode = "create" | "edit" | null;

const SEVERITY_COLOR: Record<string, string> = {
  CRITICAL: "#ef4444", HIGH: "#f97316", MEDIUM: "#f59e0b", LOW: "#22c55e",
};

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  created:          { label: "Yaratildi",     color: "#22c55e" },
  updated:          { label: "Yangilandi",     color: "#f59e0b" },
  deleted:          { label: "O'chirildi",     color: "#ef4444" },
  letter_generated: { label: "Xat yaratildi", color: "#6366f1" },
};

export default function ReportsPanel({ user }: Props) {
  const [reports, setReports] = useState<ReportOut[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);

  const [modal, setModal] = useState<ModalMode>(null);
  const [editing, setEditing] = useState<ReportOut | null>(null);

  const [form, setForm] = useState<ReportCreate & { letter_date?: string; letter_number?: string }>({
    organization_name: "", web_resource: "", cwe_id: null, status: "",
  });
  const [selectedCWE, setSelectedCWE] = useState<CWESearchItem | null>(null);
  const [cweDetail, setCweDetail] = useState<CWEDetail | null>(null);
  const [cweDetailLoading, setCweDetailLoading] = useState(false);
  const [showCWEPicker, setShowCWEPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [generatingLetter, setGeneratingLetter] = useState(false);

  // Audit log
  const [showAudit, setShowAudit] = useState(false);
  const [auditLogs, setAuditLogs] = useState<AuditLogOut[]>([]);
  const [auditTotal, setAuditTotal] = useState(0);
  const [auditOffset, setAuditOffset] = useState(0);
  const [auditLoading, setAuditLoading] = useState(false);

  const LIMIT = 20;

  // ─── Fetch ────────────────────────────────────────────────────────
  const fetchReports = useCallback(async (off: number, query: string) => {
    setLoading(true);
    try {
      const res = await api.getReports({ limit: LIMIT, offset: off, q: query });
      setReports(res.items);
      setTotal(res.total);
    } catch { setReports([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => { setOffset(0); fetchReports(0, q); }, 300);
    return () => clearTimeout(t);
  }, [q, fetchReports]);

  useEffect(() => { fetchReports(offset, q); }, [offset]); // eslint-disable-line

  // ─── CWE detail (CVElar uchun) ────────────────────────────────────
  async function loadCweDetail(cweId: number) {
    setCweDetailLoading(true);
    setCweDetail(null);
    try {
      const d = await api.getCWEDetail(cweId, 50, 0);
      setCweDetail(d);
    } catch { setCweDetail(null); }
    finally { setCweDetailLoading(false); }
  }

  // ─── Modal helpers ────────────────────────────────────────────────
  function openCreate() {
    setEditing(null);
    setForm({ organization_name: "", web_resource: "", cwe_id: null, status: "" });
    setSelectedCWE(null);
    setCweDetail(null);
    setFormError("");
    setModal("create");
  }

  function openEdit(r: ReportOut) {
    setEditing(r);
    setForm({
      organization_name: r.organization_name,
      web_resource: r.web_resource,
      cwe_id: r.cwe_id,
      status: r.status ?? "",
      letter_date: r.letter_date ?? "",
      letter_number: r.letter_number ?? "",
    });
    const cwe = r.cwe
      ? { id: r.cwe.id, name: r.cwe.name, type: r.cwe.type, abstraction: null, status: null, description: r.cwe.description }
      : null;
    setSelectedCWE(cwe);
    setCweDetail(null);
    setFormError("");
    setModal("edit");
    if (r.cwe_id) loadCweDetail(r.cwe_id);
  }

  function closeModal() {
    setModal(null);
    setEditing(null);
    setShowCWEPicker(false);
    setCweDetail(null);
  }

  // ─── Save ─────────────────────────────────────────────────────────
  async function handleSave() {
    if (!form.organization_name.trim()) { setFormError("Tashkilot nomini kiriting"); return; }
    if (!form.web_resource.trim()) { setFormError("Veb-resurs manzilini kiriting"); return; }
    setSaving(true);
    setFormError("");
    try {
      if (modal === "create") {
        await api.createReport({
          organization_name: form.organization_name.trim(),
          web_resource: form.web_resource.trim(),
          cwe_id: form.cwe_id || null,
          status: form.status?.trim() || null,
        });
      } else if (editing) {
        const update: ReportUpdate = {
          organization_name: form.organization_name.trim(),
          web_resource: form.web_resource.trim(),
          cwe_id: form.cwe_id || null,
          status: form.status?.trim() || null,
          letter_date: form.letter_date || null,
          letter_number: form.letter_number || null,
        };
        await api.updateReport(editing.id, update);
      }
      closeModal();
      fetchReports(offset, q);
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : "Xato yuz berdi");
    } finally { setSaving(false); }
  }

  // ─── Delete ───────────────────────────────────────────────────────
  async function handleDelete(r: ReportOut) {
    if (!confirm(`"${r.organization_name}" hisobotini o'chirasizmi?`)) return;
    try {
      await api.deleteReport(r.id);
      fetchReports(offset, q);
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "Xato"); }
  }

  // ─── Generate letter ──────────────────────────────────────────────
  // Backend darhol saqlaydi, formni ham yangilaymiz
  async function handleGenerateLetter() {
    if (!editing) return;
    setGeneratingLetter(true);
    try {
      const res = await api.generateLetter(editing.id);
      // Form ni darhol yangilaymiz
      setForm((f) => ({ ...f, letter_date: res.letter_date, letter_number: res.letter_number }));
      // editing ni ham yangilaymiz — footer tugmasi uchun
      setEditing((prev) => prev ? { ...prev, letter_date: res.letter_date, letter_number: res.letter_number } : prev);
      fetchReports(offset, q);
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "Xato"); }
    finally { setGeneratingLetter(false); }
  }

  // ─── PDF download ─────────────────────────────────────────────────
  async function handlePdfDownload(id: number, seq: number, lang: "uz" | "en") {
    try {
      await api.downloadReportPdf(id, lang, `hisobot_${seq}_${lang}.pdf`);
    } catch (e: unknown) { alert(e instanceof Error ? e.message : "PDF yuklab olishda xato"); }
  }

  // ─── Audit log ────────────────────────────────────────────────────
  async function loadAuditLog(off: number) {
    setAuditLoading(true);
    try {
      const res = await api.getAuditLog({ limit: 30, offset: off });
      setAuditLogs(res.items);
      setAuditTotal(res.total);
      setAuditOffset(off);
    } catch { setAuditLogs([]); }
    finally { setAuditLoading(false); }
  }

  function toggleAudit() {
    if (!showAudit) loadAuditLog(0);
    setShowAudit(!showAudit);
  }

  // ─── CWE selection ────────────────────────────────────────────────
  function handleCWESelect(cwe: CWESearchItem) {
    setSelectedCWE(cwe);
    setForm((f) => ({ ...f, cwe_id: cwe.id }));
    setShowCWEPicker(false);
    loadCweDetail(cwe.id);
  }

  // ─── Render ───────────────────────────────────────────────────────
  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--text)" }}>Hisobotlar</h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>Zaiflik hisobotlari va chiquvchi xatlar</p>
        </div>
        <div className="flex items-center gap-2">
          {user.is_superuser && (
            <button onClick={toggleAudit}
              className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium"
              style={{
                background: showAudit ? "var(--accent-glow)" : "var(--bg)",
                color: showAudit ? "var(--accent)" : "var(--muted)",
                border: "1px solid var(--border)",
              }}>
              <History size={14} />
              Audit log
            </button>
          )}
          <button onClick={openCreate}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium"
            style={{ background: "var(--accent)", color: "white" }}>
            <Plus size={14} />
            Yangi hisobot
          </button>
        </div>
      </div>

      {/* Audit log */}
      {showAudit && user.is_superuser && (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--surface)" }}>
          <div className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
            <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>Audit log — {auditTotal} ta yozuv</span>
            <button onClick={() => setShowAudit(false)} style={{ color: "var(--muted)" }}><X size={15} /></button>
          </div>
          {auditLoading ? (
            <div className="py-6 text-center text-sm" style={{ color: "var(--muted)" }}>Yuklanmoqda...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr style={{ background: "var(--bg)" }}>
                    {["Sana", "Foydalanuvchi", "Amal", "Hisobot ID", "O'zgarishlar"].map((h) => (
                      <th key={h} className="text-left px-4 py-2.5 font-medium" style={{ color: "var(--muted)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => {
                    const meta = ACTION_LABELS[log.action] ?? { label: log.action, color: "var(--muted)" };
                    return (
                      <tr key={log.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td className="px-4 py-2" style={{ color: "var(--muted)" }}>{new Date(log.created_at).toLocaleString("ru-RU")}</td>
                        <td className="px-4 py-2 font-medium" style={{ color: "var(--text)" }}>{log.username}</td>
                        <td className="px-4 py-2">
                          <span className="px-2 py-0.5 rounded-full text-xs font-semibold"
                            style={{ background: `${meta.color}22`, color: meta.color }}>{meta.label}</span>
                        </td>
                        <td className="px-4 py-2" style={{ color: "var(--muted)" }}>{log.report_id ? `#${log.report_id}` : "—"}</td>
                        <td className="px-4 py-2" style={{ color: "var(--muted)" }}>
                          {log.changes
                            ? Object.entries(log.changes).map(([k, v]) => {
                                const val = typeof v === "object" && v !== null && "new" in v ? (v as { new: string }).new : String(v);
                                return `${k}: ${val}`;
                              }).join(", ").slice(0, 80)
                            : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {auditTotal > 30 && (
                <div className="flex items-center justify-between px-4 py-2" style={{ borderTop: "1px solid var(--border)" }}>
                  <button disabled={auditOffset === 0} onClick={() => loadAuditLog(Math.max(0, auditOffset - 30))}
                    className="text-xs px-3 py-1 rounded-lg disabled:opacity-30"
                    style={{ color: "var(--accent)", border: "1px solid var(--border)" }}>← Oldingi</button>
                  <span className="text-xs" style={{ color: "var(--muted)" }}>{auditOffset + 1}–{Math.min(auditOffset + 30, auditTotal)} / {auditTotal}</span>
                  <button disabled={auditOffset + 30 >= auditTotal} onClick={() => loadAuditLog(auditOffset + 30)}
                    className="text-xs px-3 py-1 rounded-lg disabled:opacity-30"
                    style={{ color: "var(--accent)", border: "1px solid var(--border)" }}>Keyingi →</button>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Search */}
      <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <Search size={15} style={{ color: "var(--muted)" }} />
        <input value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Tashkilot, veb-resurs yoki holat bo'yicha qidirish..."
          className="flex-1 bg-transparent text-sm outline-none" style={{ color: "var(--text)" }} />
        {q && <button onClick={() => setQ("")} style={{ color: "var(--muted)" }}><X size={13} /></button>}
      </div>

      {/* Table */}
      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--surface)" }}>
        {loading ? (
          <div className="py-12 text-center text-sm" style={{ color: "var(--muted)" }}>Yuklanmoqda...</div>
        ) : reports.length === 0 ? (
          <div className="py-12 flex flex-col items-center gap-3" style={{ color: "var(--muted)" }}>
            <FileText size={32} />
            <p className="text-sm">Hisobot topilmadi</p>
            <button onClick={openCreate} className="text-xs px-4 py-2 rounded-xl"
              style={{ background: "var(--accent)", color: "white" }}>Birinchi hisobotni yarating</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr style={{ background: "var(--bg)" }}>
                  {["#", "Tashkilot", "Veb-resurs", "Zaiflik (CWE)", "Xat raqami", "Xat sanasi", "Holati", "Yaratdi", "Amallar"].map((h) => (
                    <th key={h} className="text-left px-4 py-3 font-medium whitespace-nowrap"
                      style={{ color: "var(--muted)", borderBottom: "1px solid var(--border)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reports.map((r, i) => (
                  <tr key={r.id} style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)", borderBottom: "1px solid var(--border)" }}>
                    <td className="px-4 py-3 font-mono font-bold" style={{ color: "var(--accent)" }}>{r.sequence_number}</td>
                    <td className="px-4 py-3 font-medium max-w-[160px]">
                      <p className="truncate" style={{ color: "var(--text)" }}>{r.organization_name}</p>
                    </td>
                    <td className="px-4 py-3 max-w-[160px]">
                      <p className="truncate" style={{ color: "var(--muted)" }}>{r.web_resource}</p>
                    </td>
                    <td className="px-4 py-3">
                      {r.cwe ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="px-1.5 py-0.5 rounded text-xs font-semibold w-fit"
                            style={{ background: "rgba(99,102,241,0.15)", color: "var(--accent)" }}>CWE-{r.cwe.id}</span>
                          <span className="text-xs" style={{ color: "var(--muted)" }}>{r.cwe.name}</span>
                        </div>
                      ) : <span style={{ color: "var(--muted)" }}>—</span>}
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--text)" }}>
                      {r.letter_number ?? <span style={{ color: "var(--muted)" }}>—</span>}
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--muted)" }}>
                      {r.letter_date ? new Date(r.letter_date).toLocaleDateString("ru-RU") : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {r.status
                        ? <span className="px-2 py-0.5 rounded-full text-xs"
                            style={{ background: "rgba(99,102,241,0.1)", color: "var(--text)", border: "1px solid var(--border)" }}>{r.status}</span>
                        : <span style={{ color: "var(--muted)" }}>—</span>}
                    </td>
                    <td className="px-4 py-3" style={{ color: "var(--muted)" }}>{r.creator?.username ?? "—"}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button title="Tahrirlash" onClick={() => openEdit(r)}
                          className="p-1.5 rounded-lg hover:opacity-80"
                          style={{ color: "var(--accent)", background: "var(--accent-glow)" }}>
                          <Pencil size={12} />
                        </button>
                        <button title="PDF (O'zbekcha)" onClick={() => handlePdfDownload(r.id, r.sequence_number, "uz")}
                          className="px-2 py-1.5 rounded-l-lg hover:opacity-80 text-xs font-bold border-r"
                          style={{ color: "#22c55e", background: "rgba(34,197,94,0.1)", borderColor: "rgba(34,197,94,0.2)" }}>
                          UZ
                        </button>
                        <button title="PDF (English)" onClick={() => handlePdfDownload(r.id, r.sequence_number, "en")}
                          className="px-2 py-1.5 rounded-r-lg hover:opacity-80 text-xs font-bold"
                          style={{ color: "#22c55e", background: "rgba(34,197,94,0.1)" }}>
                          EN
                        </button>
                        <button title="O'chirish" onClick={() => handleDelete(r)}
                          className="p-1.5 rounded-lg hover:opacity-80"
                          style={{ color: "var(--danger)", background: "rgba(239,68,68,0.1)" }}>
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {total > LIMIT && (
          <div className="flex items-center justify-between px-5 py-3" style={{ borderTop: "1px solid var(--border)" }}>
            <button disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - LIMIT))}
              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg disabled:opacity-30"
              style={{ color: "var(--accent)", border: "1px solid var(--border)" }}>
              <ChevronLeft size={12} /> Oldingi
            </button>
            <span className="text-xs" style={{ color: "var(--muted)" }}>{offset + 1}–{Math.min(offset + LIMIT, total)} / {total}</span>
            <button disabled={offset + LIMIT >= total} onClick={() => setOffset(offset + LIMIT)}
              className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg disabled:opacity-30"
              style={{ color: "var(--accent)", border: "1px solid var(--border)" }}>
              Keyingi <ChevronRight size={12} />
            </button>
          </div>
        )}
      </div>

      {/* ─── Create/Edit Modal ─── */}
      {modal && (
        <div className="fixed inset-0 z-40 flex items-center justify-center"
          style={{ background: "rgba(0,0,0,0.7)" }}>
          <div className="rounded-2xl overflow-hidden flex flex-col"
            style={{ background: "var(--surface)", border: "1px solid var(--border)", width: "min(95vw, 780px)", maxHeight: "92vh" }}>

            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
              <span className="font-semibold text-sm" style={{ color: "var(--text)" }}>
                {modal === "create" ? "Yangi hisobot yaratish" : `Hisobot #${editing?.sequence_number} tahrirlash`}
              </span>
              <button onClick={closeModal} style={{ color: "var(--muted)" }}><X size={16} /></button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">

              {/* Tashkilot */}
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--muted)" }}>Tashkilot nomi *</label>
                <input value={form.organization_name}
                  onChange={(e) => setForm((f) => ({ ...f, organization_name: e.target.value }))}
                  placeholder="OAJ «Tashkilot nomi»"
                  className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }} />
              </div>

              {/* Veb-resurs */}
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--muted)" }}>Veb-resurs manzili *</label>
                <input value={form.web_resource}
                  onChange={(e) => setForm((f) => ({ ...f, web_resource: e.target.value }))}
                  placeholder="https://example.uz"
                  className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }} />
              </div>

              {/* CWE */}
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--muted)" }}>Zaiflik turi (CWE)</label>
                <div className="flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                    {selectedCWE ? (
                      <>
                        <span className="text-xs font-bold px-2 py-0.5 rounded flex-shrink-0"
                          style={{ background: "var(--accent)", color: "white" }}>CWE-{selectedCWE.id}</span>
                        <span className="text-xs truncate" style={{ color: "var(--text)" }}>{selectedCWE.name}</span>
                        <button onClick={() => { setSelectedCWE(null); setCweDetail(null); setForm((f) => ({ ...f, cwe_id: null })); }}
                          style={{ color: "var(--muted)", marginLeft: "auto", flexShrink: 0 }}><X size={12} /></button>
                      </>
                    ) : (
                      <span className="text-xs" style={{ color: "var(--muted)" }}>CWE tanlanmagan</span>
                    )}
                  </div>
                  <button onClick={() => setShowCWEPicker(true)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium flex-shrink-0"
                    style={{ background: "var(--accent-glow)", color: "var(--accent)", border: "1px solid rgba(99,102,241,0.3)" }}>
                    <Shield size={13} />
                    Tanlash
                  </button>
                </div>
                {selectedCWE?.description && (
                  <p className="mt-1.5 text-xs leading-relaxed" style={{ color: "var(--muted)" }}>
                    {selectedCWE.description.slice(0, 150)}{selectedCWE.description.length > 150 ? "..." : ""}
                  </p>
                )}
              </div>

              {/* ─── CVE jadval ─── */}
              {selectedCWE && (
                <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
                  <div className="flex items-center justify-between px-4 py-2.5"
                    style={{ background: "var(--bg)", borderBottom: "1px solid var(--border)" }}>
                    <span className="text-xs font-semibold" style={{ color: "var(--text)" }}>
                      CWE-{selectedCWE.id} ga mos CVElar
                      {cweDetail && <span style={{ color: "var(--muted)" }}> — {cweDetail.cve_total} ta</span>}
                    </span>
                    {cweDetailLoading && (
                      <span className="text-xs" style={{ color: "var(--muted)" }}>Yuklanmoqda...</span>
                    )}
                  </div>
                  {!cweDetailLoading && cweDetail && cweDetail.cves.length === 0 && (
                    <div className="py-4 text-center text-xs" style={{ color: "var(--muted)" }}>CVE topilmadi</div>
                  )}
                  {!cweDetailLoading && cweDetail && cweDetail.cves.length > 0 && (
                    <div className="overflow-x-auto max-h-52 overflow-y-auto">
                      <table className="w-full text-xs">
                        <thead className="sticky top-0" style={{ background: "var(--surface)" }}>
                          <tr>
                            <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>CVE ID</th>
                            <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>Score</th>
                            <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>Severity</th>
                            <th className="text-left px-3 py-2 font-medium" style={{ color: "var(--muted)" }}>Tavsif</th>
                          </tr>
                        </thead>
                        <tbody>
                          {cweDetail.cves.map((cve: CVEBrief, i: number) => (
                            <tr key={cve.id} style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)", borderTop: "1px solid var(--border)" }}>
                              <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--accent)", whiteSpace: "nowrap" }}>{cve.id}</td>
                              <td className="px-3 py-2" style={{ color: "var(--text)" }}>
                                {cve.cvss_score != null ? cve.cvss_score.toFixed(1) : "—"}
                              </td>
                              <td className="px-3 py-2">
                                {cve.cvss_severity ? (
                                  <span className="px-1.5 py-0.5 rounded text-xs font-bold"
                                    style={{ background: `${SEVERITY_COLOR[cve.cvss_severity] ?? "#64748b"}22`, color: SEVERITY_COLOR[cve.cvss_severity] ?? "#64748b" }}>
                                    {cve.cvss_severity}
                                  </span>
                                ) : "—"}
                              </td>
                              <td className="px-3 py-2" style={{ color: "var(--muted)" }}>
                                {cve.description ? cve.description.slice(0, 80) + (cve.description.length > 80 ? "..." : "") : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  {!cweDetailLoading && cweDetail && cweDetail.cve_total > 50 && (
                    <div className="px-4 py-2 text-xs" style={{ color: "var(--muted)", borderTop: "1px solid var(--border)" }}>
                      Jami {cweDetail.cve_total} ta CVE. To&apos;liq ro&apos;yxat uchun CWE picker ni oching.
                    </div>
                  )}
                </div>
              )}

              {/* Holati */}
              <div>
                <label className="text-xs font-medium block mb-1.5" style={{ color: "var(--muted)" }}>Holati</label>
                <input value={form.status ?? ""}
                  onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                  placeholder="Masalan: Ko'rib chiqilmoqda, Bartaraf etildi..."
                  className="w-full px-3 py-2.5 rounded-xl text-sm outline-none"
                  style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }} />
              </div>

              {/* Xat (faqat edit) */}
              {modal === "edit" && editing && (
                <div className="rounded-xl p-4 space-y-3"
                  style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold" style={{ color: "var(--text)" }}>Chiquvchi xat</span>
                    <button onClick={handleGenerateLetter} disabled={generatingLetter}
                      className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium disabled:opacity-50"
                      style={{ background: "var(--accent)", color: "white" }}>
                      <Mail size={12} />
                      {generatingLetter ? "Yaratilmoqda..." : "Xat generatsiya qilish"}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs block mb-1" style={{ color: "var(--muted)" }}>Xat raqami</label>
                      <input value={form.letter_number ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, letter_number: e.target.value }))}
                        placeholder="2026/001"
                        className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                        style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} />
                    </div>
                    <div>
                      <label className="text-xs block mb-1" style={{ color: "var(--muted)" }}>Xat sanasi</label>
                      <input type="date" value={form.letter_date ?? ""}
                        onChange={(e) => setForm((f) => ({ ...f, letter_date: e.target.value }))}
                        className="w-full px-3 py-2 rounded-lg text-sm outline-none"
                        style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text)" }} />
                    </div>
                  </div>
                  {form.letter_number && (
                    <div className="flex items-center gap-1.5 text-xs" style={{ color: "#22c55e" }}>
                      <CheckCircle size={12} />
                      Xat tayyor — jadvaldan PDF yuklab olish mumkin
                    </div>
                  )}
                </div>
              )}

              {formError && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs"
                  style={{ background: "rgba(239,68,68,0.1)", color: "var(--danger)", border: "1px solid rgba(239,68,68,0.2)" }}>
                  <AlertTriangle size={12} />
                  {formError}
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between px-6 py-4" style={{ borderTop: "1px solid var(--border)" }}>
              <div>
                {modal === "edit" && editing && (
                  <div className="flex items-center gap-1">
                    <button onClick={() => handlePdfDownload(editing.id, editing.sequence_number, "uz")}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-l-xl border-r"
                      style={{ color: "#22c55e", border: "1px solid rgba(34,197,94,0.3)", background: "rgba(34,197,94,0.05)", borderRight: "1px solid rgba(34,197,94,0.3)" }}>
                      <FileText size={12} />
                      PDF (UZ)
                    </button>
                    <button onClick={() => handlePdfDownload(editing.id, editing.sequence_number, "en")}
                      className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-r-xl"
                      style={{ color: "#22c55e", border: "1px solid rgba(34,197,94,0.3)", background: "rgba(34,197,94,0.05)", borderLeft: "none" }}>
                      PDF (EN)
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button onClick={closeModal} className="px-4 py-2 rounded-xl text-sm"
                  style={{ color: "var(--muted)", border: "1px solid var(--border)" }}>
                  Bekor qilish
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
                  style={{ background: "var(--accent)", color: "white" }}>
                  <Save size={14} />
                  {saving ? "Saqlanmoqda..." : "Saqlash"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CWE Picker */}
      {showCWEPicker && (
        <CWEPickerModal
          onSelect={handleCWESelect}
          onClose={() => setShowCWEPicker(false)}
          initialId={form.cwe_id}
        />
      )}
    </div>
  );
}
