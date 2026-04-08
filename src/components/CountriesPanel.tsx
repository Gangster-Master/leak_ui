"use client";
import { useState, useEffect, useCallback } from "react";
import dynamic from "next/dynamic";
import {
  ArrowLeft, Globe2, Database, TrendingUp,
  AlertCircle, RefreshCw, Clock,
} from "lucide-react";
import { api, CountryStatOut } from "@/lib/api";
import Spinner from "./Spinner";

// react-simple-maps SSR-siz yuklanadi
const MapView = dynamic(() => import("./CountriesMapView"), { ssr: false });

// ─── ISO numeric → TLD (WorldMapPanel dan nusxa) ────────────────────────────
const ISO_TO_TLD: Record<string, string> = {
  "012": "dz", "024": "ao", "204": "bj", "072": "bw", "854": "bf", "108": "bi",
  "120": "cm", "132": "cv", "140": "cf", "148": "td", "174": "km", "180": "cd",
  "178": "cg", "262": "dj", "818": "eg", "226": "gq", "232": "er", "231": "et",
  "266": "ga", "270": "gm", "288": "gh", "324": "gn", "624": "gw", "384": "ci",
  "404": "ke", "426": "ls", "430": "lr", "434": "ly", "450": "mg", "454": "mw",
  "466": "ml", "478": "mr", "480": "mu", "504": "ma", "508": "mz", "516": "na",
  "562": "ne", "566": "ng", "646": "rw", "678": "st", "686": "sn", "694": "sl",
  "706": "so", "710": "za", "728": "ss", "729": "sd", "748": "sz", "834": "tz",
  "768": "tg", "788": "tn", "800": "ug", "894": "zm", "716": "zw",
  "004": "af", "031": "az", "048": "bh", "050": "bd", "064": "bt", "096": "bn",
  "116": "kh", "156": "cn", "356": "in", "360": "id", "364": "ir", "368": "iq",
  "376": "il", "392": "jp", "400": "jo", "398": "kz", "414": "kw", "417": "kg",
  "418": "la", "422": "lb", "458": "my", "462": "mv", "496": "mn", "104": "mm",
  "524": "np", "408": "kp", "410": "kr", "512": "om", "586": "pk", "275": "ps",
  "608": "ph", "634": "qa", "682": "sa", "144": "lk", "760": "sy", "762": "tj",
  "764": "th", "626": "tl", "795": "tm", "784": "ae", "860": "uz", "704": "vn",
  "887": "ye",
  "008": "al", "040": "at", "112": "by", "056": "be", "070": "ba", "100": "bg",
  "191": "hr", "196": "cy", "203": "cz", "208": "dk", "233": "ee", "246": "fi",
  "250": "fr", "276": "de", "300": "gr", "348": "hu", "352": "is", "372": "ie",
  "380": "it", "440": "lt", "442": "lu", "807": "mk", "470": "mt", "498": "md",
  "528": "nl", "578": "no", "616": "pl", "620": "pt", "642": "ro", "643": "ru",
  "688": "rs", "703": "sk", "705": "si", "724": "es", "752": "se", "756": "ch",
  "804": "ua", "826": "gb", "020": "ad", "336": "va", "674": "sm",
  "492": "mc", "438": "li",
  "032": "ar", "068": "bo", "076": "br", "124": "ca", "152": "cl", "170": "co",
  "188": "cr", "192": "cu", "214": "do", "218": "ec", "222": "sv", "320": "gt",
  "332": "ht", "340": "hn", "388": "jm", "484": "mx", "558": "ni", "591": "pa",
  "600": "py", "604": "pe", "630": "pr", "840": "us", "858": "uy", "862": "ve",
  "084": "bz", "328": "gy", "740": "sr", "780": "tt",
  "036": "au", "242": "fj", "296": "ki", "584": "mh", "583": "fm", "520": "nr",
  "554": "nz", "585": "pw", "598": "pg", "090": "sb", "776": "to", "798": "tv",
  "548": "vu", "882": "ws",
};

const ISO_TO_NAME: Record<string, string> = {
  "012":"Algeria","024":"Angola","204":"Benin","072":"Botswana","854":"Burkina Faso",
  "108":"Burundi","120":"Cameroon","132":"Cape Verde","140":"Central African Rep.","148":"Chad",
  "174":"Comoros","180":"DR Congo","178":"Congo","262":"Djibouti","818":"Egypt",
  "226":"Equatorial Guinea","232":"Eritrea","231":"Ethiopia","266":"Gabon","270":"Gambia",
  "288":"Ghana","324":"Guinea","624":"Guinea-Bissau","384":"Ivory Coast","404":"Kenya",
  "426":"Lesotho","430":"Liberia","434":"Libya","450":"Madagascar","454":"Malawi",
  "466":"Mali","478":"Mauritania","480":"Mauritius","504":"Morocco","508":"Mozambique",
  "516":"Namibia","562":"Niger","566":"Nigeria","646":"Rwanda","678":"São Tomé & Príncipe",
  "686":"Senegal","694":"Sierra Leone","706":"Somalia","710":"South Africa","728":"South Sudan",
  "729":"Sudan","748":"Eswatini","834":"Tanzania","768":"Togo","788":"Tunisia",
  "800":"Uganda","894":"Zambia","716":"Zimbabwe",
  "004":"Afghanistan","031":"Azerbaijan","048":"Bahrain","050":"Bangladesh","064":"Bhutan",
  "096":"Brunei","116":"Cambodia","156":"China","356":"India","360":"Indonesia",
  "364":"Iran","368":"Iraq","376":"Israel","392":"Japan","400":"Jordan","398":"Kazakhstan",
  "414":"Kuwait","417":"Kyrgyzstan","418":"Laos","422":"Lebanon","458":"Malaysia",
  "462":"Maldives","496":"Mongolia","104":"Myanmar","524":"Nepal","408":"North Korea",
  "410":"South Korea","512":"Oman","586":"Pakistan","275":"Palestine","608":"Philippines",
  "634":"Qatar","682":"Saudi Arabia","144":"Sri Lanka","760":"Syria","762":"Tajikistan",
  "764":"Thailand","626":"Timor-Leste","795":"Turkmenistan","784":"UAE","860":"Uzbekistan",
  "704":"Vietnam","887":"Yemen",
  "008":"Albania","040":"Austria","112":"Belarus","056":"Belgium","070":"Bosnia & Herz.",
  "100":"Bulgaria","191":"Croatia","196":"Cyprus","203":"Czech Republic","208":"Denmark",
  "233":"Estonia","246":"Finland","250":"France","276":"Germany","300":"Greece",
  "348":"Hungary","352":"Iceland","372":"Ireland","380":"Italy","440":"Lithuania",
  "442":"Luxembourg","807":"North Macedonia","470":"Malta","498":"Moldova","528":"Netherlands",
  "578":"Norway","616":"Poland","620":"Portugal","642":"Romania","643":"Russia",
  "688":"Serbia","703":"Slovakia","705":"Slovenia","724":"Spain","752":"Sweden",
  "756":"Switzerland","804":"Ukraine","826":"United Kingdom","020":"Andorra",
  "674":"San Marino","492":"Monaco","438":"Liechtenstein",
  "032":"Argentina","068":"Bolivia","076":"Brazil","124":"Canada","152":"Chile",
  "170":"Colombia","188":"Costa Rica","192":"Cuba","214":"Dominican Rep.","218":"Ecuador",
  "222":"El Salvador","320":"Guatemala","332":"Haiti","340":"Honduras","388":"Jamaica",
  "484":"Mexico","558":"Nicaragua","591":"Panama","600":"Paraguay","604":"Peru",
  "840":"United States","858":"Uruguay","862":"Venezuela","084":"Belize","328":"Guyana",
  "740":"Suriname","780":"Trinidad & Tobago",
  "036":"Australia","242":"Fiji","296":"Kiribati","584":"Marshall Islands","583":"Micronesia",
  "520":"Nauru","554":"New Zealand","585":"Palau","598":"Papua New Guinea",
  "090":"Solomon Islands","776":"Tonga","798":"Tuvalu","548":"Vanuatu","882":"Samoa",
};

export { ISO_TO_TLD, ISO_TO_NAME };

// ─── Log scale rang hisoblash ────────────────────────────────────────────────
function getCountryColor(tld: string, statsMap: Record<string, CountryStatOut>, maxCreds: number): string {
  const s = statsMap[tld];
  if (!s || s.total_credentials === 0) return "";
  const t = Math.log1p(s.total_credentials) / Math.log1p(maxCreds);
  if (t < 0.1) return "#1a1a3e";
  if (t < 0.25) return "#1e1b4b";
  if (t < 0.45) return "#312e81";
  if (t < 0.65) return "#3730a3";
  if (t < 0.8) return "#4338ca";
  return "#6366f1";
}

// ─── Country Detail View ─────────────────────────────────────────────────────
function StatCard({ label, value, sub, color }: {
  label: string; value: string; sub?: string; color: string;
}) {
  return (
    <div className="rounded-2xl p-5"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
      <p className="text-xs mb-2" style={{ color: "var(--muted)" }}>{label}</p>
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
      {sub && <p className="text-xs mt-1" style={{ color: "var(--muted)" }}>{sub}</p>}
    </div>
  );
}

function CountryDetail({
  stats, loading, onBack,
}: {
  stats: CountryStatOut | null;
  loading: boolean;
  onBack: () => void;
}) {
  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <button onClick={onBack}
          className="flex items-center gap-2 text-sm transition-all"
          style={{ color: "var(--muted)" }}>
          <ArrowLeft size={15} /> Orqaga
        </button>
        <div className="flex items-center justify-center py-32">
          <Spinner size={32} />
        </div>
      </div>
    );
  }

  const maxCount = stats.top_domains[0]?.count ?? 1;
  const computedAt = new Date(stats.computed_at).toLocaleString();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={onBack}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all"
          style={{ background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--border)" }}
          onMouseEnter={(e) => { e.currentTarget.style.color = "var(--text)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.color = "var(--muted)"; }}>
          <ArrowLeft size={14} /> Orqaga
        </button>
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>
              {stats.country_name ?? stats.tld.toUpperCase()}
            </h2>
            <span className="px-2 py-0.5 rounded-lg text-xs font-mono font-semibold"
              style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>
              .{stats.tld}
            </span>
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <Clock size={11} style={{ color: "var(--muted)" }} />
            <p className="text-xs" style={{ color: "var(--muted)" }}>Hisoblangan: {computedAt}</p>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="Jami saytlar"
          value={stats.total_sites.toLocaleString()}
          color="#6366f1"
        />
        <StatCard
          label="Davlat saytlari"
          value={stats.gov_sites.toLocaleString()}
          sub={`*.gov.${stats.tld}`}
          color="#f59e0b"
        />
        <StatCard
          label="Xususiy saytlar"
          value={(stats.total_sites - stats.gov_sites).toLocaleString()}
          sub="gov dan tashqari"
          color="#10b981"
        />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard
          label="30 kunda yangi sayt"
          value={stats.sites_last_30_days.toLocaleString()}
          color="#8b5cf6"
        />
        <StatCard
          label="Jami credentials"
          value={stats.total_credentials.toLocaleString()}
          color="#06b6d4"
        />
        <StatCard
          label="30 kunda credentials"
          value={stats.credentials_last_30_days.toLocaleString()}
          color="#ec4899"
        />
      </div>

      {/* Top domains */}
      <div className="rounded-2xl p-5"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp size={15} style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            Top 10 domen — <span style={{ color: "var(--accent)" }}>.{stats.tld}</span>
          </span>
        </div>
        {stats.top_domains.length === 0 ? (
          <p className="text-sm text-center py-6" style={{ color: "var(--muted)" }}>{"Ma'lumot yo'q"}</p>
        ) : (
          <div className="space-y-3">
            {stats.top_domains.map((d, i) => {
              const pct = Math.round((d.count / maxCount) * 100);
              return (
                <div key={d.domain} className="flex items-center gap-3">
                  <span className="text-xs w-5 text-right flex-shrink-0 font-mono"
                    style={{ color: "var(--muted)" }}>{i + 1}</span>
                  <span className="text-xs w-44 truncate flex-shrink-0 font-mono"
                    style={{ color: "var(--text)" }} title={d.domain}>
                    {d.domain}
                  </span>
                  <div className="flex-1 h-2 rounded-full overflow-hidden"
                    style={{ background: "var(--border)" }}>
                    <div className="h-full rounded-full transition-all"
                      style={{
                        width: `${pct}%`,
                        background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
                      }} />
                  </div>
                  <span className="text-xs w-16 text-right flex-shrink-0 font-mono"
                    style={{ color: "var(--muted)" }}>
                    {d.count.toLocaleString()}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Countries table (map ostida) ────────────────────────────────────────────
function CountriesTable({
  items, onSelect,
}: {
  items: CountryStatOut[];
  onSelect: (tld: string) => void;
}) {
  return (
    <div className="rounded-2xl overflow-hidden"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
      <div className="px-5 py-3 flex items-center gap-2"
        style={{ borderBottom: "1px solid var(--border)" }}>
        <Database size={14} style={{ color: "var(--accent)" }} />
        <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
          Davlatlar ({items.length})
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--border)" }}>
              {["#", "Davlat", "TLD", "Jami sayt", "Davlat sayt", "Xususiy sayt", "30 kunda", "Credentials"].map((h) => (
                <th key={h} className="px-4 py-2.5 text-left font-medium"
                  style={{ color: "var(--muted)" }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {items.map((s, i) => (
              <tr key={s.tld}
                className="transition-colors cursor-pointer"
                style={{ borderBottom: "1px solid var(--border)" }}
                onClick={() => onSelect(s.tld)}
                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--bg)"; }}
                onMouseLeave={(e) => { e.currentTarget.style.background = ""; }}>
                <td className="px-4 py-2.5" style={{ color: "var(--muted)" }}>{i + 1}</td>
                <td className="px-4 py-2.5 font-medium" style={{ color: "var(--text)" }}>
                  {s.country_name ?? "—"}
                </td>
                <td className="px-4 py-2.5">
                  <span className="px-1.5 py-0.5 rounded font-mono"
                    style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>
                    .{s.tld}
                  </span>
                </td>
                <td className="px-4 py-2.5 font-mono" style={{ color: "var(--text)" }}>
                  {s.total_sites.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 font-mono" style={{ color: "#f59e0b" }}>
                  {s.gov_sites.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 font-mono" style={{ color: "#10b981" }}>
                  {(s.total_sites - s.gov_sites).toLocaleString()}
                </td>
                <td className="px-4 py-2.5 font-mono" style={{ color: "#8b5cf6" }}>
                  +{s.sites_last_30_days.toLocaleString()}
                </td>
                <td className="px-4 py-2.5 font-mono" style={{ color: "var(--text)" }}>
                  {s.total_credentials.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Main panel ──────────────────────────────────────────────────────────────
export default function CountriesPanel() {
  const [allStats, setAllStats] = useState<CountryStatOut[]>([]);
  const [statsMap, setStatsMap] = useState<Record<string, CountryStatOut>>({});
  const [maxCreds, setMaxCreds] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Detail sahifa
  const [selectedTld, setSelectedTld] = useState<string | null>(null);
  const [detailStats, setDetailStats] = useState<CountryStatOut | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.getAllCountryStats();
      setAllStats(data);
      const map: Record<string, CountryStatOut> = {};
      let mx = 1;
      data.forEach((s) => {
        map[s.tld] = s;
        if (s.total_credentials > mx) mx = s.total_credentials;
      });
      setStatsMap(map);
      setMaxCreds(mx);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Xato");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleCountryClick = useCallback(async (geoId: string) => {
    const tld = ISO_TO_TLD[geoId];
    if (!tld) return;
    openDetail(tld);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetail = async (tld: string) => {
    setSelectedTld(tld);
    setDetailStats(statsMap[tld] ?? null);
    setDetailLoading(!statsMap[tld]);
    setDetailError("");
    try {
      const s = await api.getCountryStat(tld);
      setDetailStats(s);
      // Kesh yangilash
      setStatsMap((prev) => ({ ...prev, [tld]: s }));
    } catch (e: unknown) {
      setDetailError(e instanceof Error ? e.message : "Xato");
      setDetailStats(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleBack = () => {
    setSelectedTld(null);
    setDetailStats(null);
    setDetailError("");
  };

  // ─── Detail view ──────────────────────────────────────────────────
  if (selectedTld) {
    return (
      <div>
        {detailError ? (
          <div className="space-y-4">
            <button onClick={handleBack}
              className="flex items-center gap-2 text-sm" style={{ color: "var(--muted)" }}>
              <ArrowLeft size={14} /> Orqaga
            </button>
            <div className="rounded-xl px-4 py-3 text-sm flex items-center gap-2"
              style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}>
              <AlertCircle size={14} /> {detailError}
            </div>
          </div>
        ) : (
          <CountryDetail stats={detailStats} loading={detailLoading} onBack={handleBack} />
        )}
      </div>
    );
  }

  // ─── Map view ─────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold" style={{ color: "var(--text)" }}>Statistics by Country</h2>
          <p className="text-sm mt-1" style={{ color: "var(--muted)" }}>
            Xaritadan davlatni tanlang — batafsil statistika
          </p>
        </div>
        <button onClick={loadAll}
          className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium transition-all"
          style={{ background: "var(--surface)", color: "var(--muted)", border: "1px solid var(--border)" }}>
          <RefreshCw size={13} /> Yangilash
        </button>
      </div>

      {error && (
        <div className="rounded-xl px-4 py-3 text-sm flex items-center gap-2"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}>
          <AlertCircle size={14} /> {error}
        </div>
      )}

      {/* World Map */}
      <div className="rounded-2xl overflow-hidden"
        style={{ background: "var(--surface)", border: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2 px-5 py-4"
          style={{ borderBottom: "1px solid var(--border)" }}>
          <Globe2 size={15} style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            World Map &mdash; davlatni bosing
          </span>
          {loading && <Spinner size={14} />}
          {/* Legend */}
          <div className="ml-auto flex items-center gap-2">
            <span className="text-xs" style={{ color: "var(--muted)" }}>kam</span>
            {["#1a1a3e", "#312e81", "#4338ca", "#6366f1"].map((c) => (
              <div key={c} className="w-4 h-3 rounded" style={{ background: c }} />
            ))}
            <span className="text-xs" style={{ color: "var(--muted)" }}>{"ko'p"}</span>
          </div>
        </div>
        <MapView
          statsMap={statsMap}
          maxCreds={maxCreds}
          getColor={getCountryColor}
          isoToTld={ISO_TO_TLD}
          isoToName={ISO_TO_NAME}
          onCountryClick={handleCountryClick}
        />
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-16"><Spinner size={28} /></div>
      ) : allStats.length > 0 ? (
        <CountriesTable items={allStats} onSelect={openDetail} />
      ) : null}
    </div>
  );
}
