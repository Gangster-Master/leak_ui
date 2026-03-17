"use client";
import { useState, useCallback } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { Globe, X, TrendingUp, AlertCircle } from "lucide-react";
import { api, TopDomainsResponse } from "@/lib/api";
import Spinner from "./Spinner";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";

// ISO numeric → TLD mapping (all countries)
const ISO_TO_TLD: Record<string, string> = {
  // Africa
  "012": "dz", "024": "ao", "204": "bj", "072": "bw", "854": "bf", "108": "bi",
  "120": "cm", "132": "cv", "140": "cf", "148": "td", "174": "km", "180": "cd",
  "178": "cg", "262": "dj", "818": "eg", "226": "gq", "232": "er", "231": "et",
  "266": "ga", "270": "gm", "288": "gh", "324": "gn", "624": "gw", "384": "ci",
  "404": "ke", "426": "ls", "430": "lr", "434": "ly", "450": "mg", "454": "mw",
  "466": "ml", "478": "mr", "480": "mu", "504": "ma", "508": "mz", "516": "na",
  "562": "ne", "566": "ng", "646": "rw", "678": "st", "686": "sn", "694": "sl",
  "706": "so", "710": "za", "728": "ss", "729": "sd", "748": "sz", "834": "tz",
  "768": "tg", "788": "tn", "800": "ug", "894": "zm", "716": "zw",
  // Asia
  "004": "af", "031": "az", "048": "bh", "050": "bd", "064": "bt", "096": "bn",
  "116": "kh", "156": "cn", "356": "in", "360": "id", "364": "ir", "368": "iq",
  "376": "il", "392": "jp", "400": "jo", "398": "kz", "414": "kw", "417": "kg",
  "418": "la", "422": "lb", "458": "my", "462": "mv", "496": "mn", "104": "mm",
  "524": "np", "408": "kp", "410": "kr", "512": "om", "586": "pk", "275": "ps",
  "608": "ph", "634": "qa", "682": "sa", "144": "lk", "760": "sy", "762": "tj",
  "764": "th", "626": "tl", "795": "tm", "784": "ae", "860": "uz", "704": "vn",
  "887": "ye",
  // Europe
  "008": "al", "040": "at", "112": "by", "056": "be", "070": "ba", "100": "bg",
  "191": "hr", "196": "cy", "203": "cz", "208": "dk", "233": "ee", "246": "fi",
  "250": "fr", "276": "de", "300": "gr", "348": "hu", "352": "is", "372": "ie",
  "380": "it", "440": "lt", "442": "lu", "807": "mk", "470": "mt", "498": "md",
  "528": "nl", "578": "no", "616": "pl", "620": "pt", "642": "ro", "643": "ru",
  "688": "rs", "703": "sk", "705": "si", "724": "es", "752": "se", "756": "ch",
  "804": "ua", "826": "gb", "020": "ad", "336": "va", "674": "sm",
  "492": "mc", "438": "li",
  // Americas
  "032": "ar", "068": "bo", "076": "br", "124": "ca", "152": "cl", "170": "co",
  "188": "cr", "192": "cu", "214": "do", "218": "ec", "222": "sv", "320": "gt",
  "332": "ht", "340": "hn", "388": "jm", "484": "mx", "558": "ni", "591": "pa",
  "600": "py", "604": "pe", "630": "pr", "840": "us", "858": "uy", "862": "ve",
  "084": "bz", "328": "gy", "740": "sr", "780": "tt",
  // Oceania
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

function getTld(geoId: string): string | null {
  const cc = ISO_TO_TLD[geoId];
  return cc ? `.${cc}` : null;
}

function getName(geoId: string): string {
  return ISO_TO_NAME[geoId] ?? "Unknown";
}

function DomainsPanel({
  data, tld, onClose,
}: {
  data: TopDomainsResponse | null;
  tld: string;
  onClose: () => void;
}) {
  const max = data?.items[0]?.count ?? 1;
  return (
    <div
      className="absolute top-0 right-0 w-72 h-full flex flex-col rounded-r-2xl overflow-hidden"
      style={{ background: "var(--surface)", borderLeft: "1px solid var(--border)" }}
    >
      <div className="flex items-center justify-between px-4 py-3" style={{ borderBottom: "1px solid var(--border)" }}>
        <div className="flex items-center gap-2">
          <TrendingUp size={14} style={{ color: "var(--accent)" }} />
          <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
            Top domains — <span style={{ color: "var(--accent)" }}>{tld}</span>
          </span>
        </div>
        <button onClick={onClose} style={{ color: "var(--muted)" }}>
          <X size={14} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {!data ? (
          <div className="flex items-center justify-center h-full">
            <Spinner size={24} />
          </div>
        ) : data.items.length === 0 ? (
          <p className="text-sm text-center mt-8" style={{ color: "var(--muted)" }}>
            No data for {tld}
          </p>
        ) : (
          <div className="space-y-3">
            {data.items.map((d, i) => {
              const pct = Math.round((d.count / max) * 100);
              return (
                <div key={d.domain}>
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs w-4" style={{ color: "var(--muted)" }}>{i + 1}</span>
                      <span className="text-xs font-medium truncate max-w-[140px]" style={{ color: "var(--text)" }} title={d.domain}>
                        {d.domain}
                      </span>
                    </div>
                    <span className="text-xs" style={{ color: "var(--muted)" }}>
                      {d.count.toLocaleString()}
                    </span>
                  </div>
                  <div className="h-1 rounded-full overflow-hidden ml-6" style={{ background: "var(--border)" }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: "linear-gradient(90deg, #6366f1, #8b5cf6)" }}
                    />
                  </div>
                </div>
              );
            })}
            <p className="text-xs mt-4" style={{ color: "var(--muted)" }}>
              {data.total_domains.toLocaleString()} total domains
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

export default function WorldMapPanel() {
  const [selected, setSelected] = useState<{ tld: string; data: TopDomainsResponse | null } | null>(null);
  const [hoveredTld, setHoveredTld] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [tooltip, setTooltip] = useState<{ x: number; y: number; name: string; tld: string } | null>(null);
  const [zoom, setZoom] = useState(1);

  const handleCountryClick = useCallback(async (geoId: string) => {
    const tld = getTld(geoId);
    if (!tld) return;
    setSelected({ tld, data: null });
    setError("");
    try {
      const data = await api.getTopDomains(tld);
      setSelected({ tld, data });
    } catch {
      setError(`No data for ${tld}`);
      setSelected(null);
    }
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z - e.deltaY * 0.005)));
  }, []);

  const handleZoomIn  = () => setZoom((z) => Math.min(MAX_ZOOM, +(z * 1.5).toFixed(2)));
  const handleZoomOut = () => setZoom((z) => Math.max(MIN_ZOOM, +(z / 1.5).toFixed(2)));
  const handleReset   = () => setZoom(1);

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{ background: "var(--surface)", border: "1px solid var(--border)" }}
    >
      <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
        <Globe size={15} style={{ color: "var(--accent)" }} />
        <span className="text-sm font-semibold" style={{ color: "var(--text)" }}>
          World Map — click a country for top domains
        </span>
        {hoveredTld && (
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full"
            style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>
            {hoveredTld}
          </span>
        )}
      </div>

      {error && (
        <div className="mx-5 mt-3 rounded-xl px-3 py-2 text-xs flex items-center gap-2"
          style={{ background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.3)", color: "var(--danger)" }}>
          <AlertCircle size={12} /> {error}
        </div>
      )}

      <div className="relative" style={{ height: 380 }} onWheel={handleWheel}>
        <ComposableMap
          projectionConfig={{ scale: 147, center: [0, 10] }}
          style={{ width: "100%", height: "100%", background: "var(--surface)" }}
        >
          <ZoomableGroup
            zoom={zoom}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            onMoveEnd={({ zoom: z }: any) => setZoom(z)}
          >
            <Geographies geography={GEO_URL}>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {({ geographies }: { geographies: any[] }) =>
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                geographies.map((geo: any) => {
                  const tld = getTld(geo.id);
                  const isSelected = selected?.tld === tld;
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      onClick={() => handleCountryClick(geo.id)}
                      onMouseEnter={(e: React.MouseEvent) => {
                        if (tld) setHoveredTld(tld);
                        const rect = (e.currentTarget as SVGElement)
                          .closest("div")?.getBoundingClientRect();
                        if (rect) {
                          setTooltip({
                            x: e.clientX - rect.left,
                            y: e.clientY - rect.top,
                            name: getName(geo.id),
                            tld: tld ?? "",
                          });
                        }
                      }}
                      onMouseMove={(e: React.MouseEvent) => {
                        const rect = (e.currentTarget as SVGElement)
                          .closest("div")?.getBoundingClientRect();
                        if (rect) {
                          setTooltip((prev) => prev
                            ? { ...prev, x: e.clientX - rect.left, y: e.clientY - rect.top }
                            : prev);
                        }
                      }}
                      onMouseLeave={() => { setHoveredTld(null); setTooltip(null); }}
                      style={{
                        default: {
                          fill: isSelected ? "#6366f1" : tld ? "#1e1e35" : "#161620",
                          stroke: "#0a0a0f",
                          strokeWidth: 0.5,
                          outline: "none",
                        },
                        hover: {
                          fill: tld ? "#4f46e5" : "#161620",
                          stroke: "#0a0a0f",
                          strokeWidth: 0.5,
                          outline: "none",
                          cursor: tld ? "pointer" : "default",
                        },
                        pressed: { fill: "#6366f1", outline: "none" },
                      }}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>

        {/* Zoom controls */}
        <div className="absolute bottom-3 left-3 flex flex-col gap-1">
          <button onClick={handleZoomIn}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold transition-all"
            style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}
            title="Zoom in">+</button>
          <button onClick={handleZoomOut}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold transition-all"
            style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}
            title="Zoom out">−</button>
          <button onClick={handleReset}
            className="w-7 h-7 rounded-lg flex items-center justify-center transition-all"
            style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--muted)" }}
            title="Reset">
            <span style={{ fontSize: 10 }}>↺</span>
          </button>
        </div>

        {/* Zoom level */}
        <div className="absolute bottom-3 right-3 text-xs px-2 py-1 rounded-lg"
          style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--muted)" }}>
          {Math.round(zoom * 100)}%
        </div>

        {/* Hover tooltip */}
        {tooltip && tooltip.name !== "Unknown" && (
          <div
            className="pointer-events-none absolute z-20 px-3 py-2 rounded-xl text-xs flex items-center gap-2"
            style={{
              left: tooltip.x + 12,
              top: tooltip.y - 36,
              background: "var(--surface)",
              border: "1px solid var(--border)",
              boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
              color: "var(--text)",
              whiteSpace: "nowrap",
            }}
          >
            <span className="font-medium">{tooltip.name}</span>
            {tooltip.tld && (
              <span className="px-1.5 py-0.5 rounded font-mono text-xs"
                style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>
                {tooltip.tld}
              </span>
            )}
          </div>
        )}

        {selected && (
          <DomainsPanel
            tld={selected.tld}
            data={selected.data}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </div>
  );
}
