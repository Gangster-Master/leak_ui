"use client";
import { useState, useCallback } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { CountryStatOut } from "@/lib/api";

const GEO_URL = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json";
const MIN_ZOOM = 1;
const MAX_ZOOM = 8;

interface Props {
  statsMap: Record<string, CountryStatOut>;
  maxCreds: number;
  getColor: (tld: string, statsMap: Record<string, CountryStatOut>, maxCreds: number) => string;
  isoToTld: Record<string, string>;
  isoToName: Record<string, string>;
  onCountryClick: (geoId: string) => void;
}

export default function CountriesMapView({
  statsMap, maxCreds, getColor, isoToTld, isoToName, onCountryClick,
}: Props) {
  const [zoom, setZoom] = useState(1);
  const [tooltip, setTooltip] = useState<{
    x: number; y: number; name: string; tld: string; creds: number;
  } | null>(null);

  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z - e.deltaY * 0.005)));
  }, []);

  return (
    <div className="relative" style={{ height: 400 }} onWheel={handleWheel}>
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
                const tld = isoToTld[geo.id];
                const color = tld ? getColor(tld, statsMap, maxCreds) : "";
                const hasStat = tld && statsMap[tld];
                const fillDefault = color || (tld ? "#1e1e35" : "#161620");
                const fillHover = hasStat ? "#818cf8" : tld ? "#2d2a5e" : "#161620";

                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    onClick={() => tld && onCountryClick(geo.id)}
                    onMouseEnter={(e: React.MouseEvent) => {
                      const rect = (e.currentTarget as SVGElement)
                        .closest("div")?.getBoundingClientRect();
                      if (rect && tld) {
                        const s = statsMap[tld];
                        setTooltip({
                          x: e.clientX - rect.left,
                          y: e.clientY - rect.top,
                          name: isoToName[geo.id] ?? tld.toUpperCase(),
                          tld,
                          creds: s?.total_credentials ?? 0,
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
                    onMouseLeave={() => setTooltip(null)}
                    style={{
                      default: {
                        fill: fillDefault,
                        stroke: "#0a0a0f",
                        strokeWidth: 0.5,
                        outline: "none",
                      },
                      hover: {
                        fill: fillHover,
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
        {[
          { label: "+", action: () => setZoom((z) => Math.min(MAX_ZOOM, +(z * 1.5).toFixed(2))) },
          { label: "−", action: () => setZoom((z) => Math.max(MIN_ZOOM, +(z / 1.5).toFixed(2))) },
          { label: "↺", action: () => setZoom(1) },
        ].map(({ label, action }) => (
          <button key={label} onClick={action}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-sm font-bold"
            style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--text)" }}>
            {label}
          </button>
        ))}
      </div>

      {/* Zoom level */}
      <div className="absolute bottom-3 right-3 text-xs px-2 py-1 rounded-lg"
        style={{ background: "var(--bg)", border: "1px solid var(--border)", color: "var(--muted)" }}>
        {Math.round(zoom * 100)}%
      </div>

      {/* Tooltip */}
      {tooltip && (
        <div
          className="pointer-events-none absolute z-20 px-3 py-2 rounded-xl text-xs"
          style={{
            left: tooltip.x + 12,
            top: tooltip.y - 44,
            background: "var(--surface)",
            border: "1px solid var(--border)",
            boxShadow: "0 4px 16px rgba(0,0,0,0.4)",
            color: "var(--text)",
            whiteSpace: "nowrap",
          }}
        >
          <div className="flex items-center gap-2 mb-1">
            <span className="font-semibold">{tooltip.name}</span>
            <span className="px-1.5 py-0.5 rounded font-mono text-xs"
              style={{ background: "var(--accent-glow)", color: "var(--accent)" }}>
              .{tooltip.tld}
            </span>
          </div>
          {tooltip.creds > 0 && (
            <p style={{ color: "var(--muted)" }}>
              {tooltip.creds.toLocaleString()} credentials
            </p>
          )}
        </div>
      )}
    </div>
  );
}
