"use client";

import { geoNaturalEarth1, geoPath } from "d3-geo";
import { Minus, Plus, RotateCcw } from "lucide-react";
import { useMemo, useRef, useState, type PointerEvent } from "react";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import countriesAtlas from "world-atlas/countries-110m.json";
import { cn } from "@/lib/utils";

type MapLocation = {
  city: string;
  count: number;
  lat?: number;
  lng?: number;
};

const KNOWN_LOCATIONS: Array<{
  match: string;
  country: string;
  lat: number;
  lng: number;
}> = [
  { match: "дрогобич", country: "Ukraine", lat: 49.35, lng: 23.51 },
  { match: "drohobych", country: "Ukraine", lat: 49.35, lng: 23.51 },
  { match: "трускавец", country: "Ukraine", lat: 49.28, lng: 23.51 },
  { match: "борислав", country: "Ukraine", lat: 49.29, lng: 23.42 },
  { match: "стебник", country: "Ukraine", lat: 49.3, lng: 23.56 },
  { match: "стрий", country: "Ukraine", lat: 49.26, lng: 23.85 },
  { match: "самбір", country: "Ukraine", lat: 49.52, lng: 23.2 },
  { match: "львів", country: "Ukraine", lat: 49.84, lng: 24.03 },
  { match: "lviv", country: "Ukraine", lat: 49.84, lng: 24.03 },
  { match: "івано-франківськ", country: "Ukraine", lat: 48.92, lng: 24.71 },
  { match: "тернопіль", country: "Ukraine", lat: 49.55, lng: 25.59 },
  { match: "ужгород", country: "Ukraine", lat: 48.62, lng: 22.3 },
  { match: "чернівці", country: "Ukraine", lat: 48.29, lng: 25.93 },
  { match: "київ", country: "Ukraine", lat: 50.45, lng: 30.52 },
  { match: "kyiv", country: "Ukraine", lat: 50.45, lng: 30.52 },
  { match: "харків", country: "Ukraine", lat: 49.99, lng: 36.23 },
  { match: "одес", country: "Ukraine", lat: 46.48, lng: 30.72 },
  { match: "дніпро", country: "Ukraine", lat: 48.46, lng: 35.05 },
  { match: "вінниц", country: "Ukraine", lat: 49.23, lng: 28.47 },
  { match: "україн", country: "Ukraine", lat: 49.0, lng: 31.2 },
  { match: "ukraine", country: "Ukraine", lat: 49.0, lng: 31.2 },
  { match: "польщ", country: "Poland", lat: 52.23, lng: 21.01 },
  { match: "poland", country: "Poland", lat: 52.23, lng: 21.01 },
  { match: "warsaw", country: "Poland", lat: 52.23, lng: 21.01 },
  { match: "німечч", country: "Germany", lat: 52.52, lng: 13.4 },
  { match: "germany", country: "Germany", lat: 52.52, lng: 13.4 },
  { match: "berlin", country: "Germany", lat: 52.52, lng: 13.4 },
  { match: "чехі", country: "Czechia", lat: 50.08, lng: 14.43 },
  { match: "czech", country: "Czechia", lat: 50.08, lng: 14.43 },
  { match: "prague", country: "Czechia", lat: 50.08, lng: 14.43 },
  { match: "австрі", country: "Austria", lat: 48.21, lng: 16.37 },
  { match: "london", country: "United Kingdom", lat: 51.5, lng: -0.12 },
  { match: "британ", country: "United Kingdom", lat: 51.5, lng: -0.12 },
  { match: "united kingdom", country: "United Kingdom", lat: 51.5, lng: -0.12 },
  { match: "франц", country: "France", lat: 48.85, lng: 2.35 },
  { match: "france", country: "France", lat: 48.85, lng: 2.35 },
  { match: "paris", country: "France", lat: 48.85, lng: 2.35 },
  { match: "іспан", country: "Spain", lat: 40.42, lng: -3.7 },
  { match: "spain", country: "Spain", lat: 40.42, lng: -3.7 },
  { match: "італі", country: "Italy", lat: 41.9, lng: 12.49 },
  { match: "italy", country: "Italy", lat: 41.9, lng: 12.49 },
  { match: "туречч", country: "Turkey", lat: 41.01, lng: 28.98 },
  { match: "turkey", country: "Turkey", lat: 41.01, lng: 28.98 },
  { match: "сша", country: "United States of America", lat: 39.8, lng: -98.5 },
  { match: "usa", country: "United States of America", lat: 39.8, lng: -98.5 },
  { match: "united states", country: "United States of America", lat: 39.8, lng: -98.5 },
  { match: "канад", country: "Canada", lat: 56.13, lng: -106.35 },
  { match: "canada", country: "Canada", lat: 56.13, lng: -106.35 },
];

const COUNTRY_NAME_UK: Record<string, string> = {
  Ukraine: "Україна",
  Poland: "Польща",
  Germany: "Німеччина",
  Czechia: "Чехія",
  Austria: "Австрія",
  "United Kingdom": "Велика Британія",
  France: "Франція",
  Spain: "Іспанія",
  Italy: "Італія",
  Turkey: "Туреччина",
  "United States of America": "США",
  Canada: "Канада",
};

function resolveLocation(loc: MapLocation): {
  country: string | null;
  lat: number | null;
  lng: number | null;
} {
  const lower = loc.city.toLowerCase();
  const found = KNOWN_LOCATIONS.find((k) => lower.includes(k.match));
  return {
    country: found?.country ?? null,
    lat: typeof loc.lat === "number" ? loc.lat : (found?.lat ?? null),
    lng: typeof loc.lng === "number" ? loc.lng : (found?.lng ?? null),
  };
}

function getChoroplethColor(ratio: number, isHighlighted: boolean): string {
  if (!isHighlighted) return "#dbeafe";
  if (ratio >= 0.75) return "#0b63f6";
  if (ratio >= 0.45) return "#3b82f6";
  if (ratio >= 0.2) return "#60a5fa";
  if (ratio > 0.05) return "#93c5fd";
  return "#cfe2ff";
}

const SVG_WIDTH = 960;
const SVG_HEIGHT = 460;

const PROJECTION = geoNaturalEarth1()
  .scale(178)
  .translate([SVG_WIDTH / 2, SVG_HEIGHT / 2 + 24]);

const PATH_GENERATOR = geoPath(PROJECTION);

const WORLD_COUNTRIES = (() => {
  const topology = countriesAtlas as unknown as Topology<{
    countries: GeometryCollection<{ name?: string }>;
  }>;
  const geo = feature(topology, topology.objects.countries);
  return geo.features
    .filter((f) => String(f.id) !== "010") // Exclude Antarctica for cleaner framing
    .map((f) => ({
      id: String(f.id ?? f.properties?.name ?? ""),
      name: f.properties?.name ?? "",
      d: PATH_GENERATOR(f) ?? "",
    }))
    .filter((c) => Boolean(c.d));
})();

export function WorldSessionMap({
  locations,
  compact = false,
  selectedCity = null,
}: {
  locations: MapLocation[];
  compact?: boolean;
  selectedCity?: string | null;
}) {
  const [zoom, setZoom] = useState(1);
  const [center, setCenter] = useState<{ x: number; y: number }>({
    x: SVG_WIDTH / 2,
    y: SVG_HEIGHT / 2,
  });
  const [hovered, setHovered] = useState<{ label: string; count: number } | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; cx: number; cy: number } | null>(null);

  const { countryCounts, maxCount, pins } = useMemo(() => {
    const counts = new Map<string, number>();
    const rawPins: Array<{ city: string; count: number; x: number; y: number; country: string | null }> = [];

    for (const loc of locations) {
      const resolved = resolveLocation(loc);
      if (resolved.country) {
        counts.set(resolved.country, (counts.get(resolved.country) ?? 0) + loc.count);
      }
      if (resolved.lat !== null && resolved.lng !== null) {
        const pt = PROJECTION([resolved.lng, resolved.lat]);
        if (pt) {
          rawPins.push({
            city: loc.city,
            count: loc.count,
            x: pt[0],
            y: pt[1],
            country: resolved.country,
          });
        }
      }
    }

    const max = Math.max(1, ...Array.from(counts.values()), ...locations.map((l) => l.count));
    return { countryCounts: counts, maxCount: max, pins: rawPins };
  }, [locations]);

  const selectedCountry = useMemo(() => {
    if (!selectedCity) return null;
    const found = locations.find((l) => l.city === selectedCity);
    return found ? resolveLocation(found).country : null;
  }, [locations, selectedCity]);

  const vbWidth = SVG_WIDTH / zoom;
  const vbHeight = SVG_HEIGHT / zoom;
  const vbX = Math.max(0, Math.min(SVG_WIDTH - vbWidth, center.x - vbWidth / 2));
  const vbY = Math.max(0, Math.min(SVG_HEIGHT - vbHeight, center.y - vbHeight / 2));

  const handleZoom = (delta: number) => {
    setZoom((prev) => {
      const next = Math.max(1, Math.min(6, Number((prev + delta).toFixed(1))));
      if (prev === 1 && next > 1) {
        // Focus gently toward Europe / Ukraine on first zoom
        setCenter({ x: 525, y: 125 });
      } else if (next === 1) {
        setCenter({ x: SVG_WIDTH / 2, y: SVG_HEIGHT / 2 });
      }
      return next;
    });
  };

  const resetZoom = () => {
    setZoom(1);
    setCenter({ x: SVG_WIDTH / 2, y: SVG_HEIGHT / 2 });
  };

  const handlePointerDown = (e: PointerEvent<SVGSVGElement>) => {
    if (zoom <= 1) return;
    dragRef.current = { startX: e.clientX, startY: e.clientY, cx: center.x, cy: center.y };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current || zoom <= 1) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dx = ((e.clientX - dragRef.current.startX) / rect.width) * vbWidth;
    const dy = ((e.clientY - dragRef.current.startY) / rect.height) * vbHeight;
    setCenter({
      x: Math.max(vbWidth / 2, Math.min(SVG_WIDTH - vbWidth / 2, dragRef.current.cx - dx)),
      y: Math.max(vbHeight / 2, Math.min(SVG_HEIGHT - vbHeight / 2, dragRef.current.cy - dy)),
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#e4e7ec] bg-white">
      <svg
        viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={cn(
          compact ? "h-48 w-full select-none" : "h-64 w-full select-none",
          zoom > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-default"
        )}
        role="img"
        aria-label="Карта світу за розташуванням сеансів"
      >
        {/* Countries */}
        <g stroke="#ffffff" strokeWidth={0.65 / Math.sqrt(zoom)} strokeLinejoin="round">
          {WORLD_COUNTRIES.map((country) => {
            const count = countryCounts.get(country.name) ?? 0;
            const hasSessions = count > 0;
            const isHighlighted = !selectedCountry || selectedCountry === country.name;
            const fill = hasSessions
              ? getChoroplethColor(count / maxCount, isHighlighted)
              : "#e8edf3";

            return (
              <path
                key={country.id}
                d={country.d}
                fill={fill}
                className="transition-colors duration-200"
                onMouseEnter={() => {
                  if (hasSessions) {
                    setHovered({
                      label: COUNTRY_NAME_UK[country.name] ?? country.name,
                      count,
                    });
                  }
                }}
                onMouseLeave={() => setHovered(null)}
              />
            );
          })}
        </g>

        {/* Session Location Dots */}
        {pins.map((pin) => {
          const isSelected = selectedCity === pin.city;
          const isDimmed = Boolean(selectedCity && !isSelected);
          const scale = 1 / Math.sqrt(zoom);
          const dotRadius = (3.4 + (pin.count / maxCount) * 5.2) * scale;

          return (
            <g
              key={pin.city}
              opacity={isDimmed ? 0.3 : 1}
              className="cursor-pointer"
              onMouseEnter={() => setHovered({ label: pin.city, count: pin.count })}
              onMouseLeave={() => setHovered(null)}
            >
              <circle
                cx={pin.x}
                cy={pin.y}
                r={dotRadius * (isSelected ? 2.8 : 2.1)}
                fill="#0b63f6"
                fillOpacity={isSelected ? 0.28 : 0.16}
              />
              <circle
                cx={pin.x}
                cy={pin.y}
                r={dotRadius}
                fill="#0b63f6"
                stroke="#ffffff"
                strokeWidth={1.4 * scale}
              >
                <title>{`${pin.city}: ${pin.count}`}</title>
              </circle>
            </g>
          );
        })}
      </svg>

      {/* Wix-style Choropleth Scale Legend */}
      {locations.length > 0 ? (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 flex items-center gap-2 rounded-lg bg-white/90 px-2 py-1 text-[10px] font-medium text-ink-muted backdrop-blur-xs">
          <span className="tabular-nums">1</span>
          <span className="h-2 w-20 rounded-full bg-gradient-to-r from-[#dbeafe] via-[#60a5fa] to-[#0b63f6]" />
          <span className="tabular-nums">{maxCount}</span>
        </div>
      ) : null}

      {/* Hover Tooltip */}
      {hovered ? (
        <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-xl border border-[#e4e7ec] bg-white/95 px-2.5 py-1 text-[11px] shadow-xs backdrop-blur-xs">
          <span className="font-semibold text-ink">{hovered.label}</span>
          <span className="mx-1.5 text-ink-placeholder">·</span>
          <span className="font-semibold text-brand tabular-nums">{hovered.count}</span>
        </div>
      ) : null}

      {/* Zoom Controls */}
      <div className="absolute bottom-2.5 right-2.5 flex flex-col gap-1 rounded-xl border border-[#e4e7ec] bg-white/95 p-1 shadow-xs backdrop-blur-xs">
        <button
          type="button"
          onClick={() => handleZoom(1)}
          aria-label="Наблизити карту"
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-[#f5f6f8] hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => handleZoom(-1)}
          aria-label="Віддалити карту"
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-[#f5f6f8] hover:text-ink"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        {zoom > 1 ? (
          <button
            type="button"
            onClick={resetZoom}
            aria-label="Скинути масштаб"
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-[#f5f6f8] hover:text-ink"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        ) : null}
      </div>

      {pins.length === 0 ? (
        <p className="pb-2 text-center text-[11px] text-ink-muted">
          Точки з&apos;являться після перших реальних сеансів
        </p>
      ) : null}
    </div>
  );
}
