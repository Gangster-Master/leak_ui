"use client";
import { useState, useEffect } from "react";
import {
  Server, Globe, Wifi, Play, AlertCircle, Network, ShieldAlert,
  BookOpen, Database, User, ChevronRight, X, ExternalLink,
} from "lucide-react";
import Spinner from "./Spinner";

// Barcha so'rovlar backend proxy orqali ketadi (CORS muammo yo'q)
const PROXY = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"}/shodan-proxy`;

function proxyUrl(shodanPath: string, params: Record<string, string> = {}): string {
  // shodanPath: "shodan/host/8.8.8.8" yoki "dns/resolve" kabi
  const q = new URLSearchParams(params);
  const qs = q.toString() ? `?${q.toString()}` : "";
  return `${PROXY}/${shodanPath}${qs}`;
}

function authHeader(): HeadersInit {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

// ─── Types ────────────────────────────────────────────────────────

type Method = "GET" | "POST" | "DELETE" | "PUT";

interface Param {
  name: string;
  label: string;
  placeholder: string;
  required?: boolean;
  inPath?: boolean; // path param like {ip}
}

type RType =
  | "host" | "search" | "count" | "dns-resolve" | "reverse-dns"
  | "domain-dns" | "api-info" | "profile" | "myip" | "ports"
  | "protocols" | "scans" | "alerts" | "generic";

interface ApiDef {
  id: string;
  method: Method;
  path: string;
  name: string;
  description: string;
  params: Param[];
  buildUrl: (p: Record<string, string>) => string;
  rtype: RType;
  paid?: boolean;
}

// ─── Category definitions ─────────────────────────────────────────

interface Category {
  id: string;
  label: string;
  icon: React.ReactNode;
  apis: ApiDef[];
}

const CATEGORIES: Category[] = [
  {
    id: "host",
    label: "Host",
    icon: <Server size={14} />,
    apis: [
      {
        id: "host-info",
        method: "GET",
        path: "/shodan/host/{ip}",
        name: "Host Info",
        description: "IP bo'yicha to'liq ma'lumot: portlar, servislar, zaifliklar",
        params: [
          { name: "ip", label: "IP manzil", placeholder: "8.8.8.8", required: true, inPath: true },
          { name: "history", label: "History (true/false)", placeholder: "false" },
          { name: "minify", label: "Minify (true/false)", placeholder: "false" },
        ],
        buildUrl: (p) =>
          proxyUrl(`shodan/host/${encodeURIComponent(p.ip)}`, {
            ...(p.history ? { history: p.history } : {}),
            ...(p.minify ? { minify: p.minify } : {}),
          }),
        rtype: "host",
      },
      {
        id: "host-search",
        method: "GET",
        path: "/shodan/host/search",
        name: "Host Search",
        description: "Shodan bazasida qidiruv (query credits sarflaydi)",
        paid: true,
        params: [
          { name: "query", label: "Query", placeholder: "nginx country:UZ", required: true },
          { name: "facets", label: "Facets", placeholder: "country,port" },
        ],
        buildUrl: (p) =>
          proxyUrl("shodan/host/search", {
            query: p.query, page: p.__page || "1",
            ...(p.facets ? { facets: p.facets } : {}),
          }),
        rtype: "search",
      },
      {
        id: "host-count",
        method: "GET",
        path: "/shodan/host/count",
        name: "Host Count",
        description: "Qidiruv natijalari soni (credits sarflamaydi)",
        params: [
          { name: "query", label: "Query", placeholder: "apache country:UZ", required: true },
          { name: "facets", label: "Facets", placeholder: "country,port" },
        ],
        buildUrl: (p) =>
          proxyUrl("shodan/host/count", {
            query: p.query,
            ...(p.facets ? { facets: p.facets } : {}),
          }),
        rtype: "count",
      },
      {
        id: "search-facets",
        method: "GET",
        path: "/shodan/host/search/facets",
        name: "Search Facets",
        description: "Qidiruv uchun mavjud facet (filter kategoriyalari) ro'yxati",
        params: [],
        buildUrl: () => proxyUrl("shodan/host/search/facets"),
        rtype: "generic",
      },
      {
        id: "search-filters",
        method: "GET",
        path: "/shodan/host/search/filters",
        name: "Search Filters",
        description: "Qidiruvda ishlatsa bo'ladigan filterlar ro'yxati",
        params: [],
        buildUrl: () => proxyUrl("shodan/host/search/filters"),
        rtype: "generic",
      },
      {
        id: "search-tokens",
        method: "GET",
        path: "/shodan/host/search/tokens",
        name: "Search Tokens",
        description: "Query stringni tokenlarga ajratib tahlil qilish",
        params: [{ name: "query", label: "Query", placeholder: "nginx country:UZ port:80", required: true }],
        buildUrl: (p) => proxyUrl("shodan/host/search/tokens", { query: p.query }),
        rtype: "generic",
      },
    ],
  },
  {
    id: "dns",
    label: "DNS",
    icon: <Globe size={14} />,
    apis: [
      {
        id: "dns-resolve",
        method: "GET",
        path: "/dns/resolve",
        name: "DNS Resolve",
        description: "Hostname → IP aylantirish",
        params: [
          { name: "hostnames", label: "Hostnames (vergul bilan)", placeholder: "google.com,facebook.com", required: true },
        ],
        buildUrl: (p) => proxyUrl("dns/resolve", { hostnames: p.hostnames }),
        rtype: "dns-resolve",
      },
      {
        id: "dns-reverse",
        method: "GET",
        path: "/dns/reverse",
        name: "Reverse DNS",
        description: "IP → hostname aylantirish",
        params: [
          { name: "ips", label: "IP manzillar (vergul bilan)", placeholder: "8.8.8.8,1.1.1.1", required: true },
        ],
        buildUrl: (p) => proxyUrl("dns/reverse", { ips: p.ips }),
        rtype: "reverse-dns",
      },
      {
        id: "dns-domain",
        method: "GET",
        path: "/dns/domain/{domain}",
        name: "Domain DNS",
        description: "Domain uchun barcha DNS yozuvlari va subdomenlar",
        params: [
          { name: "domain", label: "Domain", placeholder: "example.com", required: true, inPath: true },
          { name: "type", label: "DNS type (A,AAAA,CNAME,MX...)", placeholder: "A" },
          { name: "page", label: "Sahifa", placeholder: "1" },
        ],
        buildUrl: (p) =>
          proxyUrl(`dns/domain/${encodeURIComponent(p.domain)}`, {
            page: p.page || "1",
            ...(p.type ? { type: p.type } : {}),
          }),
        rtype: "domain-dns",
      },
    ],
  },
  {
    id: "tools",
    label: "Tools",
    icon: <Wifi size={14} />,
    apis: [
      {
        id: "myip",
        method: "GET",
        path: "/tools/myip",
        name: "My IP",
        description: "Hozirgi public IP manzilingiz",
        params: [],
        buildUrl: () => proxyUrl("tools/myip"),
        rtype: "myip",
      },
      {
        id: "httpheaders",
        method: "GET",
        path: "/tools/httpheaders",
        name: "HTTP Headers",
        description: "Shodan serveriga kelayotgan HTTP headerlaringiz",
        params: [],
        buildUrl: () => proxyUrl("tools/httpheaders"),
        rtype: "generic",
      },
      {
        id: "ports",
        method: "GET",
        path: "/shodan/ports",
        name: "Shodan Ports",
        description: "Shodan skan qiladigan barcha portlar",
        params: [],
        buildUrl: () => proxyUrl("shodan/ports"),
        rtype: "ports",
      },
      {
        id: "protocols",
        method: "GET",
        path: "/shodan/protocols",
        name: "Shodan Protocols",
        description: "On-demand skan uchun mavjud protokollar",
        params: [],
        buildUrl: () => proxyUrl("shodan/protocols"),
        rtype: "protocols",
      },
    ],
  },
  {
    id: "account",
    label: "Account",
    icon: <User size={14} />,
    apis: [
      {
        id: "api-info",
        method: "GET",
        path: "/api-info",
        name: "API Info",
        description: "Plan, query credits, scan credits",
        params: [],
        buildUrl: () => proxyUrl("api-info"),
        rtype: "api-info",
      },
      {
        id: "profile",
        method: "GET",
        path: "/account/profile",
        name: "Profile",
        description: "Hisob profili va obuna ma'lumotlari",
        params: [],
        buildUrl: () => proxyUrl("account/profile"),
        rtype: "profile",
      },
    ],
  },
  {
    id: "scans",
    label: "Scans",
    icon: <Network size={14} />,
    apis: [
      {
        id: "scans-list",
        method: "GET",
        path: "/shodan/scans",
        name: "List Scans",
        description: "Hisob bo'yicha barcha skan so'rovlari",
        params: [],
        buildUrl: () => proxyUrl("shodan/scans"),
        rtype: "scans",
      },
      {
        id: "scan-info",
        method: "GET",
        path: "/shodan/scan/{id}",
        name: "Scan Info",
        description: "Bitta skan haqida ma'lumot",
        params: [{ name: "id", label: "Scan ID", placeholder: "abc123", required: true, inPath: true }],
        buildUrl: (p) => proxyUrl(`shodan/scan/${encodeURIComponent(p.id)}`),
        rtype: "generic",
      },
    ],
  },
  {
    id: "alerts",
    label: "Alerts",
    icon: <ShieldAlert size={14} />,
    apis: [
      {
        id: "alerts-list",
        method: "GET",
        path: "/shodan/alert/info",
        name: "List Alerts",
        description: "Barcha monitoring alertlar ro'yxati",
        params: [],
        buildUrl: () => proxyUrl("shodan/alert/info"),
        rtype: "alerts",
      },
      {
        id: "alert-triggers",
        method: "GET",
        path: "/shodan/alert/triggers",
        name: "Alert Triggers",
        description: "Mavjud alert trigger turlari",
        params: [],
        buildUrl: () => proxyUrl("shodan/alert/triggers"),
        rtype: "generic",
      },
      {
        id: "alert-info",
        method: "GET",
        path: "/shodan/alert/{id}/info",
        name: "Alert Info",
        description: "Bitta alert haqida batafsil ma'lumot",
        params: [{ name: "id", label: "Alert ID", placeholder: "alert123", required: true, inPath: true }],
        buildUrl: (p) => proxyUrl(`shodan/alert/${encodeURIComponent(p.id)}/info`),
        rtype: "generic",
      },
    ],
  },
  {
    id: "queries",
    label: "Queries",
    icon: <BookOpen size={14} />,
    apis: [
      {
        id: "query-list",
        method: "GET",
        path: "/shodan/query",
        name: "Saved Queries",
        description: "Saqlangan qidiruv so'rovlari ro'yxati",
        params: [
          { name: "page", label: "Sahifa", placeholder: "1" },
          { name: "sort", label: "Sort (votes/timestamp)", placeholder: "votes" },
          { name: "order", label: "Order (asc/desc)", placeholder: "desc" },
        ],
        buildUrl: (p) =>
          proxyUrl("shodan/query", {
            page: p.page || "1",
            ...(p.sort ? { sort: p.sort } : {}),
            ...(p.order ? { order: p.order } : {}),
          }),
        rtype: "generic",
      },
      {
        id: "query-search",
        method: "GET",
        path: "/shodan/query/search",
        name: "Query Search",
        description: "Saqlangan so'rovlar katalogida qidirish",
        params: [
          { name: "query", label: "Qidiruv", placeholder: "wordpress", required: true },
          { name: "page", label: "Sahifa", placeholder: "1" },
        ],
        buildUrl: (p) =>
          proxyUrl("shodan/query/search", { query: p.query, page: p.page || "1" }),
        rtype: "generic",
      },
      {
        id: "query-tags",
        method: "GET",
        path: "/shodan/query/tags",
        name: "Popular Tags",
        description: "Eng ko'p ishlatiladigan qidiruv teglari",
        params: [{ name: "size", label: "Soni", placeholder: "10" }],
        buildUrl: (p) => proxyUrl("shodan/query/tags", { size: p.size || "10" }),
        rtype: "generic",
      },
    ],
  },
  {
    id: "data",
    label: "Data",
    icon: <Database size={14} />,
    apis: [
      {
        id: "data-list",
        method: "GET",
        path: "/shodan/data",
        name: "Datasets",
        description: "Mavjud datasetlar ro'yxati",
        params: [],
        buildUrl: () => proxyUrl("shodan/data"),
        rtype: "generic",
      },
      {
        id: "data-files",
        method: "GET",
        path: "/shodan/data/{dataset}",
        name: "Dataset Files",
        description: "Dataset fayllar ro'yxati",
        params: [{ name: "dataset", label: "Dataset nomi", placeholder: "ports-443", required: true, inPath: true }],
        buildUrl: (p) => proxyUrl(`shodan/data/${encodeURIComponent(p.dataset)}`),
        rtype: "generic",
      },
    ],
  },
];

// ─── Result renderers ─────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function HostResult({ data }: { data: any }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        {([
          ["IP", data.ip_str],
          ["Organization", data.org],
          ["Country", data.country_name],
          ["ASN", data.asn],
          ["ISP", data.isp],
          ["Last Update", data.last_update ? new Date(data.last_update).toLocaleString() : null],
        ] as [string, string | null][]).map(([k, v]) => (
          <div key={k} className="rounded-lg p-3" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
            <p className="text-xs" style={{ color: "var(--muted)" }}>{k}</p>
            <p className="text-sm font-medium mt-0.5 break-all" style={{ color: "var(--text)" }}>{v || "—"}</p>
          </div>
        ))}
      </div>
      {data.ports?.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
            Open Ports ({data.ports.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(data.ports as number[]).map((p) => (
              <span key={p} className="px-2 py-0.5 rounded text-xs font-mono"
                style={{ background: "rgba(99,102,241,0.12)", color: "var(--accent)" }}>{p}</span>
            ))}
          </div>
        </div>
      )}
      {data.tags?.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>Tags</p>
          <div className="flex flex-wrap gap-1.5">
            {(data.tags as string[]).map((t) => (
              <span key={t} className="px-2 py-0.5 rounded text-xs"
                style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b" }}>{t}</span>
            ))}
          </div>
        </div>
      )}
      {data.vulns && (Array.isArray(data.vulns) ? data.vulns.length > 0 : Object.keys(data.vulns).length > 0) && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--danger)" }}>
            Vulnerabilities ({Array.isArray(data.vulns) ? data.vulns.length : Object.keys(data.vulns).length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {(Array.isArray(data.vulns) ? data.vulns as string[] : Object.keys(data.vulns)).map((cve) => (
              <span key={cve} className="px-2 py-0.5 rounded text-xs font-mono"
                style={{ background: "rgba(239,68,68,0.1)", color: "var(--danger)" }}>{cve}</span>
            ))}
          </div>
        </div>
      )}
      {data.data?.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
            Services ({data.data.length})
          </p>
          <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
            <table className="w-full text-xs">
              <thead>
                <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
                  {["Port", "Protocol", "Product", "Version", "Banner"].map((h) => (
                    <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {data.data.map((s: any, i: number) => (
                  <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                    <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--accent)" }}>{s.port}</td>
                    <td className="px-3 py-2" style={{ color: "var(--text)" }}>{s.transport || "—"}</td>
                    <td className="px-3 py-2" style={{ color: "var(--text)" }}>{s.product || "—"}</td>
                    <td className="px-3 py-2" style={{ color: "var(--text)" }}>{s.version || "—"}</td>
                    <td className="px-3 py-2 max-w-xs truncate font-mono" style={{ color: "var(--muted)" }} title={s.data}>
                      {s.data ? s.data.slice(0, 100).replace(/\n/g, " ") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function SearchResult({ data, onIpClick }: { data: any; onIpClick: (ip: string) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-sm" style={{ color: "var(--muted)" }}>
        Jami: <span className="font-semibold" style={{ color: "var(--text)" }}>{(data.total as number)?.toLocaleString()}</span> ta natija
        <span className="ml-2 text-xs" style={{ color: "var(--accent)" }}>— IP ni bosing &rarr; to&apos;liq report</span>
      </p>
      {data.matches?.length > 0 && (
        <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
                {["IP", "Org", "Country", "Ports", "Sana"].map((h) => (
                  <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {data.matches.map((m: any, i: number) => (
                <tr
                  key={i}
                  style={{ borderBottom: "1px solid var(--border)", cursor: "pointer" }}
                  onClick={() => onIpClick(m.ip_str)}
                  onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(99,102,241,0.08)")}
                  onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                >
                  <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--accent)" }}>
                    <span className="flex items-center gap-1">
                      {m.ip_str}
                      <ExternalLink size={10} style={{ color: "var(--accent)", opacity: 0.6 }} />
                    </span>
                  </td>
                  <td className="px-3 py-2 max-w-[130px] truncate" style={{ color: "var(--text)" }}>{m.org || "—"}</td>
                  <td className="px-3 py-2" style={{ color: "var(--text)" }}>{m.location?.country_name || "—"}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {((m.ports || []) as number[]).slice(0, 5).map((p) => (
                        <span key={p} className="px-1.5 rounded font-mono"
                          style={{ background: "rgba(99,102,241,0.1)", color: "var(--accent)" }}>{p}</span>
                      ))}
                      {(m.ports || []).length > 5 && <span style={{ color: "var(--muted)" }}>+{(m.ports || []).length - 5}</span>}
                    </div>
                  </td>
                  <td className="px-3 py-2" style={{ color: "var(--muted)" }}>
                    {m.timestamp ? new Date(m.timestamp).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function DnsResolveResult({ data }: { data: any }) {
  return (
    <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
      <table className="w-full text-xs">
        <thead>
          <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            {["Hostname", "IP"].map((h) => (
              <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(data as Record<string, string>).map(([host, ip]) => (
            <tr key={host} style={{ borderBottom: "1px solid var(--border)" }}>
              <td className="px-3 py-2 font-mono" style={{ color: "var(--accent)" }}>{host}</td>
              <td className="px-3 py-2 font-mono" style={{ color: "var(--text)" }}>{ip}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ReverseDnsResult({ data }: { data: any }) {
  return (
    <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
      <table className="w-full text-xs">
        <thead>
          <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            {["IP", "Hostnames"].map((h) => (
              <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(data as Record<string, string[]>).map(([ip, hosts]) => (
            <tr key={ip} style={{ borderBottom: "1px solid var(--border)" }}>
              <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--accent)" }}>{ip}</td>
              <td className="px-3 py-2 font-mono" style={{ color: "var(--text)" }}>{hosts.join(", ") || "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function DomainDnsResult({ data }: { data: any }) {
  return (
    <div className="space-y-3">
      <p className="font-semibold text-sm" style={{ color: "var(--text)" }}>{data.domain}</p>
      {data.tags?.length > 0 && (
        <div className="flex gap-1.5 flex-wrap">
          {(data.tags as string[]).map((t) => (
            <span key={t} className="px-2 py-0.5 rounded text-xs" style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b" }}>{t}</span>
          ))}
        </div>
      )}
      {data.data?.length > 0 && (
        <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
          <table className="w-full text-xs">
            <thead>
              <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
                {["Subdomain", "Type", "Value", "Last Seen"].map((h) => (
                  <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {data.data.map((r: any, i: number) => (
                <tr key={i} style={{ borderBottom: "1px solid var(--border)" }}>
                  <td className="px-3 py-2 font-mono" style={{ color: "var(--accent)" }}>{r.subdomain || "@"}</td>
                  <td className="px-3 py-2" style={{ color: "var(--text)" }}>{r.type}</td>
                  <td className="px-3 py-2 font-mono max-w-xs truncate" style={{ color: "var(--text)" }} title={r.value}>{r.value}</td>
                  <td className="px-3 py-2" style={{ color: "var(--muted)" }}>
                    {r.last_seen ? new Date(r.last_seen).toLocaleDateString() : "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ApiInfoResult({ data }: { data: any }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {([
        ["Plan", data.plan],
        ["Query Credits", data.query_credits?.toLocaleString()],
        ["Scan Credits", data.scan_credits?.toLocaleString()],
        ["HTTPS", data.https ? "Ha" : "Yo'q"],
        ["Unlocked", data.unlocked ? "Ha" : "Yo'q"],
        ["Unlocked Limit", data.unlocked_network ? String(data.unlocked_network) : "—"],
      ] as [string, string][]).map(([k, v]) => (
        <div key={k} className="rounded-xl p-4" style={{ background: "var(--bg)", border: "1px solid var(--border)" }}>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{k}</p>
          <p className="text-lg font-bold mt-1" style={{ color: "var(--text)" }}>{v ?? "—"}</p>
        </div>
      ))}
    </div>
  );
}

function PortsResult({ data }: { data: number[] }) {
  return (
    <div>
      <p className="text-xs mb-3" style={{ color: "var(--muted)" }}>{data.length} ta port</p>
      <div className="flex flex-wrap gap-1.5">
        {data.map((p) => (
          <span key={p} className="px-2 py-0.5 rounded text-xs font-mono"
            style={{ background: "rgba(249,115,22,0.1)", color: "#f97316" }}>{p}</span>
        ))}
      </div>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ProtocolsResult({ data }: { data: Record<string, any> }) {
  return (
    <div className="overflow-x-auto rounded-xl" style={{ border: "1px solid var(--border)" }}>
      <table className="w-full text-xs">
        <thead>
          <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg)" }}>
            {["Protokol", "Tavsif"].map((h) => (
              <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Object.entries(data).map(([k, v]) => (
            <tr key={k} style={{ borderBottom: "1px solid var(--border)" }}>
              <td className="px-3 py-2 font-mono font-semibold" style={{ color: "var(--accent)" }}>{k}</td>
              <td className="px-3 py-2" style={{ color: "var(--text)" }}>{String(v)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function ResultView({ rtype, data, onIpClick }: { rtype: RType; data: any; onIpClick: (ip: string) => void }) {
  if (rtype === "host") return <HostResult data={data} />;
  if (rtype === "search") return <SearchResult data={data} onIpClick={onIpClick} />;
  if (rtype === "count")
    return (
      <div className="text-center py-10">
        <p className="text-5xl font-bold" style={{ color: "var(--accent)" }}>
          {(data.total as number)?.toLocaleString() ?? String(data)}
        </p>
        <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>ta natija topildi</p>
      </div>
    );
  if (rtype === "dns-resolve") return <DnsResolveResult data={data} />;
  if (rtype === "reverse-dns") return <ReverseDnsResult data={data} />;
  if (rtype === "domain-dns") return <DomainDnsResult data={data} />;
  if (rtype === "api-info") return <ApiInfoResult data={data} />;
  if (rtype === "profile") return <ApiInfoResult data={data} />;
  if (rtype === "myip")
    return (
      <div className="text-center py-10">
        <p className="text-3xl font-mono font-bold" style={{ color: "var(--accent)" }}>{String(data)}</p>
        <p className="text-sm mt-2" style={{ color: "var(--muted)" }}>joriy IP manzilingiz</p>
      </div>
    );
  if (rtype === "ports") return <PortsResult data={data as number[]} />;
  if (rtype === "protocols") return <ProtocolsResult data={data} />;
  // generic: JSON
  return (
    <pre className="text-xs overflow-x-auto p-4 rounded-xl leading-relaxed"
      style={{ background: "var(--bg)", color: "var(--text)", border: "1px solid var(--border)" }}>
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}

// ─── Method badge ─────────────────────────────────────────────────

const METHOD_COLOR: Record<Method, string> = {
  GET: "#10b981",
  POST: "#6366f1",
  DELETE: "#ef4444",
  PUT: "#f59e0b",
};

function MethodBadge({ method }: { method: Method }) {
  return (
    <span className="px-1.5 py-0.5 rounded text-xs font-mono font-bold flex-shrink-0"
      style={{ background: `${METHOD_COLOR[method]}18`, color: METHOD_COLOR[method] }}>
      {method}
    </span>
  );
}

// ─── Host Detail Modal ────────────────────────────────────────────

function HostDetailModal({ ip, onClose }: { ip: string; onClose: () => void }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(proxyUrl(`shodan/host/${encodeURIComponent(ip)}`), { headers: authHeader() });
        const text = await res.text();
        if (!res.ok) {
          const stripped = text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
          let msg = stripped;
          try { msg = JSON.parse(text)?.error ?? stripped; } catch { /* ignore */ }
          throw new Error(msg || `HTTP ${res.status}`);
        }
        setData(JSON.parse(text));
      } catch (e: unknown) {
        setError(e instanceof Error ? e.message : "Xato");
      } finally {
        setLoading(false);
      }
    })();
  }, [ip]);

  const cvssColor = (score: number) => {
    if (score >= 9) return "#ef4444";
    if (score >= 7) return "#f97316";
    if (score >= 4) return "#f59e0b";
    return "#22c55e";
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end"
      style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        className="h-full w-full max-w-2xl overflow-y-auto"
        style={{ background: "var(--bg)", borderLeft: "1px solid var(--border)" }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-10 px-6 py-4 flex items-center justify-between"
          style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}
        >
          <div>
            <p className="text-xs" style={{ color: "var(--muted)" }}>Shodan Host Report</p>
            <p className="font-mono font-bold text-lg" style={{ color: "var(--accent)" }}>{ip}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg transition-all"
            style={{ color: "var(--muted)" }}
            onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(239,68,68,0.1)"; e.currentTarget.style.color = "var(--danger)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--muted)"; }}>
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {loading && (
            <div className="flex items-center justify-center py-20">
              <Spinner size={32} />
            </div>
          )}

          {error && (
            <div className="rounded-xl px-4 py-3 text-sm flex items-start gap-2"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}>
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {data && (
            <>
              {/* General info */}
              <div className="grid grid-cols-2 gap-2">
                {([
                  ["IP", data.ip_str],
                  ["Organization", data.org],
                  ["Country", `${data.country_name || "—"} ${data.country_code ? `(${data.country_code})` : ""}`],
                  ["City", data.city || "—"],
                  ["ASN", data.asn],
                  ["ISP", data.isp],
                  ["OS", data.os || "—"],
                  ["Last Update", data.last_update ? new Date(data.last_update).toLocaleString() : "—"],
                ] as [string, string][]).map(([k, v]) => (
                  <div key={k} className="rounded-lg p-3" style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                    <p className="text-xs" style={{ color: "var(--muted)" }}>{k}</p>
                    <p className="text-sm font-medium mt-0.5 break-all" style={{ color: "var(--text)" }}>{v || "—"}</p>
                  </div>
                ))}
              </div>

              {/* Hostnames */}
              {data.hostnames?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>Hostnames</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(data.hostnames as string[]).map((h) => (
                      <span key={h} className="px-2 py-0.5 rounded text-xs font-mono"
                        style={{ background: "rgba(99,102,241,0.1)", color: "var(--accent)" }}>{h}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Domains */}
              {data.domains?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>Domains</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(data.domains as string[]).map((d) => (
                      <span key={d} className="px-2 py-0.5 rounded text-xs font-mono"
                        style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}>{d}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Tags */}
              {data.tags?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>Tags</p>
                  <div className="flex flex-wrap gap-1.5">
                    {(data.tags as string[]).map((t) => (
                      <span key={t} className="px-2 py-0.5 rounded text-xs"
                        style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b" }}>{t}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Open Ports */}
              {data.ports?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
                    Open Ports ({data.ports.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(data.ports as number[]).map((p) => (
                      <span key={p} className="px-2 py-1 rounded text-xs font-mono font-semibold"
                        style={{ background: "rgba(99,102,241,0.12)", color: "var(--accent)", border: "1px solid rgba(99,102,241,0.2)" }}>{p}</span>
                    ))}
                  </div>
                </div>
              )}

              {/* Vulnerabilities */}
              {data.vulns && (Array.isArray(data.vulns) ? data.vulns.length > 0 : Object.keys(data.vulns).length > 0) && (() => {
                // Shodan ba'zan list, ba'zan dict qaytaradi
                const isArr = Array.isArray(data.vulns);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const entries: [string, any][] = isArr
                  ? (data.vulns as string[]).map((cve) => [cve, null])
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  : Object.entries(data.vulns as Record<string, any>);
                return (
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--danger)" }}>
                      Vulnerabilities ({entries.length})
                    </p>
                    {isArr ? (
                      // List holat: faqat badge lar
                      <div className="flex flex-wrap gap-1.5">
                        {entries.map(([cve]) => (
                          <span key={cve} className="px-2 py-0.5 rounded text-xs font-mono"
                            style={{ background: "rgba(239,68,68,0.1)", color: "var(--danger)", border: "1px solid rgba(239,68,68,0.2)" }}>
                            {cve}
                          </span>
                        ))}
                      </div>
                    ) : (
                      // Dict holat: CVSS + summary jadval
                      <div className="rounded-xl overflow-hidden" style={{ border: "1px solid rgba(239,68,68,0.2)" }}>
                        <table className="w-full text-xs">
                          <thead>
                            <tr style={{ borderBottom: "1px solid var(--border)", background: "rgba(239,68,68,0.05)" }}>
                              {["CVE", "CVSS", "Summary"].map((h) => (
                                <th key={h} className="px-3 py-2 text-left font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>{h}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody>
                            {entries.map(([cve, info]) => {
                              const score = info?.cvss ?? null;
                              return (
                                <tr key={cve} style={{ borderBottom: "1px solid var(--border)" }}>
                                  <td className="px-3 py-2 font-mono font-semibold whitespace-nowrap" style={{ color: "var(--danger)" }}>{cve}</td>
                                  <td className="px-3 py-2 whitespace-nowrap">
                                    {score != null ? (
                                      <span className="px-2 py-0.5 rounded font-bold text-xs"
                                        style={{ background: `${cvssColor(score)}20`, color: cvssColor(score) }}>
                                        {score}
                                      </span>
                                    ) : "—"}
                                  </td>
                                  <td className="px-3 py-2 max-w-xs" style={{ color: "var(--muted)" }}>
                                    {info?.summary ? info.summary.slice(0, 120) + (info.summary.length > 120 ? "..." : "") : "—"}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Services */}
              {data.data?.length > 0 && (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted)" }}>
                    Services ({data.data.length})
                  </p>
                  <div className="space-y-2">
                    {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                    {data.data.map((s: any, i: number) => (
                      <div key={i} className="rounded-xl p-4 space-y-2"
                        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono font-bold text-sm px-2 py-0.5 rounded"
                            style={{ background: "rgba(99,102,241,0.12)", color: "var(--accent)" }}>
                            :{s.port}
                          </span>
                          <span className="text-xs px-2 py-0.5 rounded"
                            style={{ background: "rgba(16,185,129,0.1)", color: "#10b981" }}>
                            {s.transport?.toUpperCase() || "TCP"}
                          </span>
                          {s.product && (
                            <span className="text-xs font-semibold" style={{ color: "var(--text)" }}>
                              {s.product}{s.version ? ` ${s.version}` : ""}
                            </span>
                          )}
                          {s.ssl && (
                            <span className="text-xs px-2 py-0.5 rounded"
                              style={{ background: "rgba(245,158,11,0.1)", color: "#f59e0b" }}>SSL</span>
                          )}
                          {s.http?.title && (
                            <span className="text-xs truncate max-w-xs" style={{ color: "var(--muted)" }}
                              title={s.http.title}>{s.http.title}</span>
                          )}
                        </div>
                        {s.data && (
                          <pre className="text-xs overflow-x-auto p-3 rounded-lg whitespace-pre-wrap break-all max-h-40"
                            style={{ background: "var(--bg)", color: "var(--muted)", border: "1px solid var(--border)" }}>
                            {s.data.slice(0, 500)}{s.data.length > 500 ? "\n..." : ""}
                          </pre>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Main panel ──────────────────────────────────────────────────

export default function ShodanPanel() {
  const [catId, setCatId] = useState("host");
  const [selected, setSelected] = useState<ApiDef | null>(null);
  const [modalIp, setModalIp] = useState<string | null>(null);
  const [params, setParams] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [result, setResult] = useState<{ rtype: RType; data: any } | null>(null);
  const [searchPage, setSearchPage] = useState(1);

  const currentCat = CATEGORIES.find((c) => c.id === catId)!;

  const selectApi = (api: ApiDef) => {
    setSelected(api);
    setParams({});
    setError("");
    setResult(null);
    setSearchPage(1);
  };

  const selectCat = (id: string) => {
    setCatId(id);
    setSelected(null);
    setError("");
    setResult(null);
  };

  const canRun = selected
    ? selected.params.filter((p) => p.required).every((p) => params[p.name]?.trim())
    : false;

  const execute = async (page = 1) => {
    if (!selected) return;
    setLoading(true);
    setError("");
    setResult(null);
    try {
      const mergedParams = selected.id === "host-search"
        ? { ...params, __page: String(page) }
        : params;
      const url = selected.buildUrl(mergedParams);
      const res = await fetch(url, { headers: authHeader() });
      const text = await res.text();
      if (!res.ok) {
        const stripped = text.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
        let msg = stripped;
        try { msg = JSON.parse(text)?.error ?? stripped; } catch { /* ignore */ }
        throw new Error(msg || `HTTP ${res.status}`);
      }
      let data;
      try { data = JSON.parse(text); } catch { data = text.trim(); }
      setResult({ rtype: selected.rtype, data });
      setSearchPage(page);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Xato yuz berdi");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    {modalIp && <HostDetailModal ip={modalIp} onClose={() => setModalIp(null)} />}
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>Shodan</h2>
        <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
          Shodan API orqali host, DNS, scan va boshqa ma&apos;lumotlarni oling
        </p>
      </div>

      {/* Category tabs */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => selectCat(cat.id)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-all"
            style={{
              background: catId === cat.id ? "var(--accent-glow)" : "var(--surface)",
              color: catId === cat.id ? "var(--accent)" : "var(--muted)",
              border: catId === cat.id ? "1px solid rgba(99,102,241,0.3)" : "1px solid var(--border)",
            }}
          >
            {cat.icon}
            {cat.label}
          </button>
        ))}
      </div>

      {/* API table */}
      <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
        <div className="px-4 py-3" style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
          <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>
            {currentCat.label} — {currentCat.apis.length} ta endpoint
          </span>
        </div>
        <div style={{ background: "var(--surface)" }}>
          {currentCat.apis.map((api, i) => {
            const isActive = selected?.id === api.id;
            return (
              <button
                key={api.id}
                onClick={() => selectApi(api)}
                className="w-full flex items-center gap-3 px-4 py-3 text-left transition-all"
                style={{
                  borderBottom: i < currentCat.apis.length - 1 ? "1px solid var(--border)" : "none",
                  background: isActive ? "rgba(99,102,241,0.06)" : "transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isActive) e.currentTarget.style.background = "rgba(99,102,241,0.03)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive) e.currentTarget.style.background = "transparent";
                }}
              >
                <MethodBadge method={api.method} />
                <span className="font-mono text-xs flex-shrink-0" style={{ color: isActive ? "var(--accent)" : "var(--text)" }}>
                  {api.path}
                </span>
                <span className="text-xs truncate flex-1" style={{ color: "var(--muted)" }}>
                  {api.description}
                </span>
                {api.paid && (
                  <span className="px-1.5 py-0.5 rounded text-xs flex-shrink-0"
                    style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b" }}>
                    Paid
                  </span>
                )}
                {isActive && <ChevronRight size={14} style={{ color: "var(--accent)", flexShrink: 0 }} />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Input form */}
      {selected && (
        <div className="rounded-2xl p-5 space-y-4"
          style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
          <div className="flex items-center gap-2">
            <MethodBadge method={selected.method} />
            <span className="font-mono text-sm font-semibold" style={{ color: "var(--text)" }}>{selected.path}</span>
            {selected.paid && (
              <span className="px-1.5 py-0.5 rounded text-xs"
                style={{ background: "rgba(245,158,11,0.12)", color: "#f59e0b" }}>Paid</span>
            )}
          </div>
          <p className="text-xs" style={{ color: "var(--muted)" }}>{selected.description}</p>

          {selected.params.length > 0 ? (
            <div className="grid grid-cols-2 gap-3">
              {selected.params.map((p) => (
                <div key={p.name}>
                  <label className="text-xs mb-1 block" style={{ color: "var(--muted)" }}>
                    {p.label}
                    {p.required && <span style={{ color: "var(--danger)" }}> *</span>}
                    {p.inPath && <span className="ml-1" style={{ color: "var(--accent)" }}>(path)</span>}
                  </label>
                  <input
                    type="text"
                    value={params[p.name] ?? ""}
                    onChange={(e) => setParams((prev) => ({ ...prev, [p.name]: e.target.value }))}
                    onKeyDown={(e) => e.key === "Enter" && canRun && execute()}
                    placeholder={p.placeholder}
                    className="w-full px-3 py-2 rounded-xl text-sm outline-none"
                    style={{
                      background: "var(--bg)",
                      border: "1px solid var(--border)",
                      color: "var(--text)",
                    }}
                    onFocus={(e) => (e.target.style.borderColor = "var(--accent)")}
                    onBlur={(e) => (e.target.style.borderColor = "var(--border)")}
                  />
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs" style={{ color: "var(--muted)" }}>Parametr talab qilinmaydi</p>
          )}

          <button
            onClick={() => execute(1)}
            disabled={loading || (selected.params.length > 0 && !canRun)}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
            style={{
              background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
              color: "white",
              opacity: loading || (selected.params.length > 0 && !canRun) ? 0.5 : 1,
              cursor: loading || (selected.params.length > 0 && !canRun) ? "not-allowed" : "pointer",
            }}
          >
            {loading ? <Spinner size={14} /> : <Play size={14} />}
            Bajar
          </button>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="rounded-xl px-4 py-3 text-sm flex items-start gap-2"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}>
          <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
          <div className="px-5 py-3" style={{ background: "var(--surface)", borderBottom: "1px solid var(--border)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted)" }}>Natija</p>
          </div>
          <div className="p-5 relative" style={{ background: "var(--surface)" }}>
            {loading && (
              <div className="absolute inset-0 z-10 flex items-center justify-center rounded-b-2xl"
                style={{ background: "rgba(18,18,26,0.6)", backdropFilter: "blur(2px)" }}>
                <Spinner size={28} />
              </div>
            )}
            <ResultView rtype={result.rtype} data={result.data} onIpClick={setModalIp} />
          </div>

          {/* Pagination — faqat host-search uchun */}
          {result.rtype === "search" && (
            <div
              className="px-5 py-3 flex items-center justify-between gap-2"
              style={{ borderTop: "1px solid var(--border)", background: "var(--surface)" }}
            >
              {/* Prev */}
              <button
                onClick={() => execute(searchPage - 1)}
                disabled={searchPage <= 1 || loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  background: "var(--bg)", border: "1px solid var(--border)",
                  color: searchPage <= 1 ? "var(--border)" : "var(--muted)",
                  cursor: searchPage <= 1 || loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1,
                }}
              >
                ← Oldingi
              </button>

              {/* Page numbers */}
              <div className="flex items-center gap-1">
                {[searchPage - 2, searchPage - 1, searchPage, searchPage + 1, searchPage + 2]
                  .filter((p) => p >= 1)
                  .map((p) => (
                    <button
                      key={p}
                      onClick={() => execute(p)}
                      disabled={loading}
                      className="w-8 h-8 rounded-lg text-xs font-medium transition-all flex items-center justify-center"
                      style={{
                        background: p === searchPage ? "var(--accent)" : "var(--bg)",
                        color: p === searchPage ? "white" : "var(--muted)",
                        border: p === searchPage ? "1px solid var(--accent)" : "1px solid var(--border)",
                        cursor: loading ? "not-allowed" : "pointer",
                        opacity: loading && p !== searchPage ? 0.4 : 1,
                      }}
                    >
                      {loading && p === searchPage ? <Spinner size={10} /> : p}
                    </button>
                  ))}
              </div>

              {/* Next */}
              <button
                onClick={() => execute(searchPage + 1)}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all"
                style={{
                  background: "var(--bg)", border: "1px solid var(--border)",
                  color: "var(--muted)", cursor: loading ? "not-allowed" : "pointer",
                  opacity: loading ? 0.5 : 1,
                }}
              >
                Keyingi →
              </button>
            </div>
          )}
        </div>
      )}
    </div>
    </>
  );
}
