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
}

export type MatchType = "like" | "match";
export type SearchField = "login" | "password" | "url" | "domain";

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
  }): Promise<UploadListResponse> {
    const p = new URLSearchParams();
    if (params.limit !== undefined) p.set("limit", String(params.limit));
    if (params.offset !== undefined) p.set("offset", String(params.offset));
    if (params.status) p.set("status", params.status);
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
};
