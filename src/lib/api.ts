const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface Token {
  access_token: string;
  token_type: string;
}

export interface UserOut {
  id: number;
  username: string;
  email: string;
  is_active: boolean;
  is_superuser: boolean;
}

export interface CredentialOut {
  id: number;
  url: string;
  domain: string | null;
  login: string;
  password: string;
  raw_line: string | null;
  created_at: string;
}

export interface CredentialSearchResult {
  total: number;
  limit: number;
  offset: number;
  items: CredentialOut[];
}

export interface UploadCreatedResponse {
  id: number;
  status: string;
  original_filename: string;
}

export interface UploadItem {
  id: number;
  original_filename: string;
  stored_filename: string;
  file_path: string;
  file_size: number;
  reject_file_path: string | null;
  status: string;
  total_lines: number;
  processed_lines: number;
  inserted_count: number;
  skipped_count: number;
  invalid_count: number;
  error_message: string | null;
  uploaded_by: number;
  created_at: string;
  started_at: string | null;
  finished_at: string | null;
}

export interface UploadListResponse {
  total: number;
  limit: number;
  offset: number;
  items: UploadItem[];
}

export interface TopDomainsResponse {
  tld: string;
  total_domains: number;
  items: { domain: string; count: number }[];
}

export interface StatsOverview {
  total_credentials: number;
  total_uploads: number;
  uploads_by_status: Record<string, number>;
  top_domains: { domain: string; count: number }[];
  credentials_per_day: { date: string; count: number }[];
  cached_at: string | null;
}

export interface CountryStatOut {
  tld: string;
  country_name: string | null;
  total_sites: number;
  sites_last_30_days: number;
  total_credentials: number;
  credentials_last_30_days: number;
  gov_sites: number;
  top_domains: { domain: string; count: number }[];
  computed_at: string;
}

export type MatchType = "like" | "match";
export type SearchField = "login" | "password" | "url" | "domain";

// ─── Reports & CWE ───────────────────────────────────────────────
export interface CWEBrief {
  id: number;
  name: string;
  type: string;
  description: string | null;
}

export interface CWESearchItem {
  id: number;
  name: string;
  type: string;
  abstraction: string | null;
  status: string | null;
  description: string | null;
}

export interface CWESearchResult {
  total: number;
  limit: number;
  offset: number;
  items: CWESearchItem[];
}

export interface CVEBrief {
  id: string;
  description: string | null;
  cvss_score: number | null;
  cvss_severity: string | null;
  published_at: string | null;
}

export interface CWEDetail extends CWESearchItem {
  extended_description: string | null;
  cves: CVEBrief[];
  cve_total: number;
}

export interface UserBrief {
  id: number;
  username: string;
}

export interface ReportOut {
  id: number;
  sequence_number: number;
  organization_name: string;
  web_resource: string;
  cwe_id: number | null;
  cwe: CWEBrief | null;
  letter_date: string | null;
  letter_number: string | null;
  status: string | null;
  created_by: number;
  updated_by: number | null;
  creator: UserBrief | null;
  updater: UserBrief | null;
  created_at: string;
  updated_at: string | null;
}

export interface ReportListResponse {
  total: number;
  limit: number;
  offset: number;
  items: ReportOut[];
}

export interface ReportCreate {
  organization_name: string;
  web_resource: string;
  cwe_id?: number | null;
  status?: string | null;
}

export interface ReportUpdate {
  organization_name?: string;
  web_resource?: string;
  cwe_id?: number | null;
  letter_date?: string | null;
  letter_number?: string | null;
  status?: string | null;
}

export interface GenerateLetterResponse {
  letter_date: string;
  letter_number: string;
}

export interface AuditLogOut {
  id: number;
  report_id: number | null;
  user_id: number;
  username: string;
  action: string;
  changes: Record<string, unknown> | null;
  created_at: string;
}

// ─── Shodan Hosts (DB) ───────────────────────────────────────────
export interface ShodanScanRunOut {
  id: number;
  status: string;
  started_at: string | null;
  finished_at: string | null;
  total_ips: number | null;
  processed_ips: number | null;
  error_message: string | null;
}

export interface ShodanStatsOut {
  total_ip_list: number;
  total_scanned: number;
  total_services: number;
  total_vulns: number;
  new_vulns_count: number;
  new_vulns_hosts: number;
}

export interface ShodanNewVulnRow {
  cve_id: string;
  cvss: number | null;
  summary: string | null;
  ip: string;
  org: string | null;
  country_code: string | null;
}

export interface ShodanNewVulnsOut {
  total: number;
  latest_run_id: number | null;
  prev_run_id: number | null;
  items: ShodanNewVulnRow[];
}

export interface ShodanHostRow {
  id: number;
  ip: string;
  org: string | null;
  country_code: string | null;
  country_name: string | null;
  city: string | null;
  asn: string | null;
  isp: string | null;
  os: string | null;
  ports: number[];
  tags: string[];
  hostnames: string[];
  domains: string[];
  services_count: number;
  vulns_count: number;
  new_vulns_count: number;
  scanned_at: string | null;
}

export interface ShodanHostListOut {
  total: number;
  limit: number;
  offset: number;
  items: ShodanHostRow[];
}

export interface ShodanServiceOut {
  port: number | null;
  transport: string | null;
  product: string | null;
  version: string | null;
  banner: string | null;
  http_title: string | null;
  http_server: string | null;
  ssl_cert: Record<string, unknown> | null;
}

export interface ShodanVulnOut {
  cve_id: string;
  cvss: number | null;
  cvss_severity: string | null;
  summary: string | null;
  description: string | null;
  description_uz: string | null;
}

export interface ShodanHostDetailOut {
  ip: string;
  org: string | null;
  country_code: string | null;
  country_name: string | null;
  city: string | null;
  asn: string | null;
  isp: string | null;
  os: string | null;
  ports: number[];
  tags: string[];
  hostnames: string[];
  domains: string[];
  last_shodan_update: string | null;
  scanned_at: string | null;
  services: ShodanServiceOut[];
  vulns: ShodanVulnOut[];
  source: "db" | "live";
}

export interface AuditLogListResponse {
  total: number;
  limit: number;
  offset: number;
  items: AuditLogOut[];
}

// ─── RIPE NCC ────────────────────────────────────────────────────────────────

export interface RipeOrgTypeCount {
  government: number;
  telecom: number;
  education: number;
  bank: number;
  hosting: number;
  other: number;
}

export interface RipeStatsOut {
  total_asns: number;
  total_prefixes: number;
  ipv4_prefixes: number;
  ipv6_prefixes: number;
  total_ipv4_addresses: number;
  by_org_type: RipeOrgTypeCount;        // ASN soni
  by_org_type_hosts: RipeOrgTypeCount;  // Shodan host soni
  last_sync: string | null;
  sync_running: boolean;
}

export interface RipeAsnRow {
  id: number;
  asn: number;
  as_name: string | null;
  org_name: string | null;
  org_type: string;
  prefix_count: number;
  synced_at: string;
}

export interface RipeAsnListOut {
  total: number;
  limit: number;
  offset: number;
  items: RipeAsnRow[];
}

export interface RipeOrgProfileOut {
  org_name: string | null;
  netname: string | null;
  descr: string | null;
  abuse_email: string | null;
  category: string;
  classification_reason: string | null;
}

export interface RipePrefixOut {
  prefix: string;
  family: number;
}

export interface RipeAsnDetailOut {
  id: number;
  asn: number;
  as_name: string | null;
  org_name: string | null;
  org_type: string;
  country_code: string;
  synced_at: string;
  prefixes: RipePrefixOut[];
  org_profile: RipeOrgProfileOut | null;
}

export interface RipeSyncResultOut {
  message: string;
  asns: number | null;
  prefixes: number | null;
  errors: string[] | null;
}

export type RipeOrgType = "government" | "telecom" | "education" | "bank" | "hosting" | "other" | "";

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("access_token");
}

function authHeaders(): HeadersInit {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || res.statusText);
  }
  return res.json();
}

export const api = {
  async login(username: string, password: string): Promise<Token> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
    });
    return handleResponse<Token>(res);
  },

  async me(): Promise<UserOut> {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: authHeaders(),
    });
    return handleResponse<UserOut>(res);
  },

  async searchLeaks(params: {
    q: string;
    match_type?: MatchType;
    fields?: SearchField[];
    limit?: number;
    offset?: number;
  }): Promise<CredentialSearchResult> {
    const p = new URLSearchParams();
    p.set("q", params.q);
    if (params.match_type) p.set("match_type", params.match_type);
    if (params.fields) params.fields.forEach((f) => p.append("fields", f));
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));

    const res = await fetch(`${API_BASE}/leaks/search?${p}`, {
      headers: authHeaders(),
    });
    return handleResponse<CredentialSearchResult>(res);
  },

  async uploadFile(file: File): Promise<UploadCreatedResponse> {
    const form = new FormData();
    form.append("file", file);
    const res = await fetch(`${API_BASE}/leaks/upload`, {
      method: "POST",
      headers: authHeaders(),
      body: form,
    });
    return handleResponse<UploadCreatedResponse>(res);
  },

  async getUploadStatus(id: number): Promise<UploadItem> {
    const res = await fetch(`${API_BASE}/leaks/upload/${id}`, {
      headers: authHeaders(),
    });
    return handleResponse<UploadItem>(res);
  },

  async getUploads(params: {
    limit?: number;
    offset?: number;
    status?: string;
    sort_by?: string;
    sort_order?: "asc" | "desc";
  }): Promise<UploadListResponse> {
    const p = new URLSearchParams();
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    if (params.status) p.set("status", params.status);
    if (params.sort_by) p.set("sort_by", params.sort_by);
    if (params.sort_order) p.set("sort_order", params.sort_order);
    const res = await fetch(`${API_BASE}/leaks/uploads?${p}`, {
      headers: authHeaders(),
    });
    return handleResponse<UploadListResponse>(res);
  },

  async getTopDomains(tld: string): Promise<TopDomainsResponse> {
    const res = await fetch(`${API_BASE}/stats/top-domains?tld=${encodeURIComponent(tld)}`, {
      headers: authHeaders(),
    });
    return handleResponse<TopDomainsResponse>(res);
  },

  async getStats(): Promise<StatsOverview> {
    const res = await fetch(`${API_BASE}/stats/overview`, {
      headers: authHeaders(),
    });
    return handleResponse<StatsOverview>(res);
  },

  // ─── CWE ─────────────────────────────────────────────────────────
  async searchCWE(params: { q?: string; limit?: number; offset?: number }): Promise<CWESearchResult> {
    const p = new URLSearchParams();
    if (params.q) p.set("q", params.q);
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    const res = await fetch(`${API_BASE}/cwe/?${p}`, { headers: authHeaders() });
    return handleResponse<CWESearchResult>(res);
  },

  async getCWEDetail(id: number, cveLimit = 50, cveOffset = 0): Promise<CWEDetail> {
    const p = new URLSearchParams({ cve_limit: String(cveLimit), cve_offset: String(cveOffset) });
    const res = await fetch(`${API_BASE}/cwe/${id}?${p}`, { headers: authHeaders() });
    return handleResponse<CWEDetail>(res);
  },

  // ─── Reports ──────────────────────────────────────────────────────
  async getReports(params: { limit?: number; offset?: number; q?: string } = {}): Promise<ReportListResponse> {
    const p = new URLSearchParams();
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    if (params.q) p.set("q", params.q);
    const res = await fetch(`${API_BASE}/reports/?${p}`, { headers: authHeaders() });
    return handleResponse<ReportListResponse>(res);
  },

  async createReport(data: ReportCreate): Promise<ReportOut> {
    const res = await fetch(`${API_BASE}/reports/`, {
      method: "POST",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return handleResponse<ReportOut>(res);
  },

  async updateReport(id: number, data: ReportUpdate): Promise<ReportOut> {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: "PUT",
      headers: { ...authHeaders(), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    return handleResponse<ReportOut>(res);
  },

  async deleteReport(id: number): Promise<void> {
    const res = await fetch(`${API_BASE}/reports/${id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("O'chirishda xato");
  },

  async generateLetter(id: number): Promise<GenerateLetterResponse> {
    const res = await fetch(`${API_BASE}/reports/${id}/generate-letter`, {
      method: "POST",
      headers: authHeaders(),
    });
    return handleResponse<GenerateLetterResponse>(res);
  },

  async downloadReportPdf(id: number, lang: "uz" | "en", filename: string): Promise<void> {
    const res = await fetch(`${API_BASE}/reports/${id}/pdf?lang=${lang}`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("PDF yuklab olishda xato");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  },

  async downloadRejectFile(uploadId: number, filename: string): Promise<void> {
    const res = await fetch(`${API_BASE}/leaks/upload/${uploadId}/reject-file`, {
      headers: authHeaders(),
    });
    if (!res.ok) throw new Error("Reject faylni yuklab olishda xato");
    const blob = await res.blob();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
  },

  // ─── Country Stats ────────────────────────────────────────────────
  async getAllCountryStats(): Promise<CountryStatOut[]> {
    const res = await fetch(`${API_BASE}/stats/countries`, { headers: authHeaders() });
    return handleResponse<CountryStatOut[]>(res);
  },

  async getCountryStat(tld: string): Promise<CountryStatOut> {
    const res = await fetch(
      `${API_BASE}/stats/country/${encodeURIComponent(tld.replace(/^\./, ""))}`,
      { headers: authHeaders() }
    );
    return handleResponse<CountryStatOut>(res);
  },

  async getAuditLog(params: { limit?: number; offset?: number } = {}): Promise<AuditLogListResponse> {
    const p = new URLSearchParams();
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    const res = await fetch(`${API_BASE}/reports/audit-log?${p}`, { headers: authHeaders() });
    return handleResponse<AuditLogListResponse>(res);
  },

  // ─── Shodan Hosts ────────────────────────────────────────────────
  async getShodanStats(): Promise<ShodanStatsOut> {
    const res = await fetch(`${API_BASE}/shodan-hosts/stats`, { headers: authHeaders() });
    return handleResponse<ShodanStatsOut>(res);
  },

  async getShodanHosts(params: {
    q?: string; country?: string; only_new_vulns?: boolean;
    org_type?: RipeOrgType;
    sort_by?: string; sort_order?: "asc" | "desc";
    limit?: number; offset?: number;
  }): Promise<ShodanHostListOut> {
    const p = new URLSearchParams();
    if (params.q) p.set("q", params.q);
    if (params.country) p.set("country", params.country);
    if (params.only_new_vulns) p.set("only_new_vulns", "true");
    if (params.org_type) p.set("org_type", params.org_type);
    if (params.sort_by) p.set("sort_by", params.sort_by);
    if (params.sort_order) p.set("sort_order", params.sort_order);
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    const res = await fetch(`${API_BASE}/shodan-hosts/?${p}`, { headers: authHeaders() });
    return handleResponse<ShodanHostListOut>(res);
  },

  async getShodanNewVulns(params: { limit?: number; offset?: number } = {}): Promise<ShodanNewVulnsOut> {
    const p = new URLSearchParams();
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    const res = await fetch(`${API_BASE}/shodan-hosts/new-vulns?${p}`, { headers: authHeaders() });
    return handleResponse<ShodanNewVulnsOut>(res);
  },

  async getShodanHostDetail(ip: string): Promise<ShodanHostDetailOut> {
    const res = await fetch(`${API_BASE}/shodan-hosts/${encodeURIComponent(ip)}`, {
      headers: authHeaders(),
    });
    return handleResponse<ShodanHostDetailOut>(res);
  },

  // ─── RIPE NCC ──────────────────────────────────────────────────────────────
  async getRipeStats(): Promise<RipeStatsOut> {
    const res = await fetch(`${API_BASE}/ripe/stats`, { headers: authHeaders() });
    return handleResponse<RipeStatsOut>(res);
  },

  async getRipeAsns(params: {
    q?: string;
    org_type?: RipeOrgType;
    limit?: number;
    offset?: number;
  } = {}): Promise<RipeAsnListOut> {
    const p = new URLSearchParams();
    if (params.q) p.set("q", params.q);
    if (params.org_type) p.set("org_type", params.org_type);
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    const res = await fetch(`${API_BASE}/ripe/asns?${p}`, { headers: authHeaders() });
    return handleResponse<RipeAsnListOut>(res);
  },

  async getRipeAsnDetail(asn: string | number): Promise<RipeAsnDetailOut> {
    const res = await fetch(`${API_BASE}/ripe/asns/${asn}`, { headers: authHeaders() });
    return handleResponse<RipeAsnDetailOut>(res);
  },

  async triggerRipeSync(): Promise<RipeSyncResultOut> {
    const res = await fetch(`${API_BASE}/ripe/sync`, {
      method: "POST",
      headers: authHeaders(),
    });
    return handleResponse<RipeSyncResultOut>(res);
  },

  async getRipeSyncStatus(): Promise<RipeSyncResultOut> {
    const res = await fetch(`${API_BASE}/ripe/sync/status`, { headers: authHeaders() });
    return handleResponse<RipeSyncResultOut>(res);
  },

  async exportSearchCSV(
    params: { q: string; match_type?: MatchType; fields?: SearchField[] },
    onProgress?: (loaded: number) => void
  ): Promise<{ truncated: boolean; total: number }> {
    const BATCH = 1000;
    const MAX_EXPORT = 100_000;

    const rows: CredentialOut[] = [];
    let offset = 0;
    let truncated = false;

    while (true) {
      const batch = await this.searchLeaks({ ...params, limit: BATCH, offset });
      rows.push(...batch.items);
      offset += batch.items.length;
      onProgress?.(rows.length);

      // has_more: backend limit+1 trick — agar items.length === BATCH bo'lsa yana bor
      const hasMore = batch.items.length === BATCH;
      if (!hasMore) break;

      if (rows.length >= MAX_EXPORT) {
        truncated = true;
        break;
      }
    }

    const escapeCell = (v: string | number | null | undefined): string => {
      if (v == null) return "";
      const s = String(v);
      if (s.includes(",") || s.includes('"') || s.includes("\n") || s.includes("\r")) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const headers = ["id", "domain", "url", "login", "password", "raw_line", "created_at"];
    const lines = [
      headers.join(","),
      ...rows.map((r) =>
        [r.id, r.domain, r.url, r.login, r.password, r.raw_line, r.created_at]
          .map(escapeCell)
          .join(",")
      ),
    ];
    const csv = "\uFEFF" + lines.join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const safeQ = params.q.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 40);
    const filename = `leaks_${safeQ}_${new Date().toISOString().slice(0, 10)}.csv`;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);

    return { truncated, total: rows.length };
  },
};
