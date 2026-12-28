"use client";

import { Minus, Plus, RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

type MapLocation = {
  city: string;
  count: number;
  lat?: number;
  lng?: number;
};

const KNOWN_COORDS: Array<{ match: string; lat: number; lng: number }> = [
  { match: "дрогобич", lat: 49.35, lng: 23.51 },
  { match: "львів", lat: 49.84, lng: 24.03 },
  { match: "lviv", lat: 49.84, lng: 24.03 },
  { match: "київ", lat: 50.45, lng: 30.52 },
  { match: "kyiv", lat: 50.45, lng: 30.52 },
  { match: "україн", lat: 49.0, lng: 31.0 },
  { match: "ukraine", lat: 49.0, lng: 31.0 },
  { match: "польщ", lat: 52.23, lng: 21.01 },
  { match: "poland", lat: 52.23, lng: 21.01 },
  { match: "warsaw", lat: 52.23, lng: 21.01 },
  { match: "німечч", lat: 52.52, lng: 13.4 },
  { match: "germany", lat: 52.52, lng: 13.4 },
  { match: "berlin", lat: 52.52, lng: 13.4 },
  { match: "чехі", lat: 50.08, lng: 14.43 },
  { match: "prague", lat: 50.08, lng: 14.43 },
  { match: "london", lat: 51.5, lng: -0.12 },
  { match: "британ", lat: 51.5, lng: -0.12 },
  { match: "франц", lat: 48.85, lng: 2.35 },
  { match: "paris", lat: 48.85, lng: 2.35 },
  { match: "іспан", lat: 40.42, lng: -3.7 },
  { match: "італі", lat: 41.9, lng: 12.49 },
  { match: "сша", lat: 39.8, lng: -98.5 },
  { match: "usa", lat: 39.8, lng: -98.5 },
  { match: "канад", lat: 45.42, lng: -75.69 },
  { match: "canada", lat: 45.42, lng: -75.69 },
];

function resolveCoords(loc: MapLocation): { lat: number; lng: number } | null {
  if (typeof loc.lat === "number" && typeof loc.lng === "number") {
    return { lat: loc.lat, lng: loc.lng };
  }
  const lower = loc.city.toLowerCase();
  const found = KNOWN_COORDS.find((k) => lower.includes(k.match));
  return found ? { lat: found.lat, lng: found.lng } : null;
}

function projectToSvg(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng + 180) / 360) * 1000;
  const y = ((90 - lat) / 180) * 480;
  return {
    x: Math.max(12, Math.min(988, x)),
    y: Math.max(12, Math.min(468, y)),
  };
}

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

  const pins = useMemo(() => {
    const maxCount = Math.max(1, ...locations.map((l) => l.count));
    return locations
      .map((loc) => {
        const coords = resolveCoords(loc);
        if (!coords) return null;
        const { x, y } = projectToSvg(coords.lat, coords.lng);
        const radius = 4.5 + (loc.count / maxCount) * 7.5;
        return { ...loc, x, y, radius };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [locations]);

  // Center zoom around Europe/Ukraine (550, 125) when zoomed in
  const vbWidth = 1000 / zoom;
  const vbHeight = 480 / zoom;
  const vbX = Math.max(0, Math.min(1000 - vbWidth, 550 - vbWidth / 2));
  const vbY = Math.max(0, Math.min(480 - vbHeight, 125 - vbHeight / 2));

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#e6ebf2] bg-[#f8faff]">
      <svg
        viewBox={`${vbX} ${vbY} ${vbWidth} ${vbHeight}`}
        className={compact ? "h-40 w-full select-none" : "h-56 w-full select-none"}
        role="img"
        aria-label="Детальна карта світу за розташуванням сеансів"
      >
        {/* Subtle graticule */}
        <g stroke="#e9eff8" strokeWidth={0.8 / zoom}>
          {[96, 192, 288, 384].map((y) => (
            <line key={y} x1="0" y1={y} x2="1000" y2={y} />
          ))}
          {[166, 333, 500, 666, 833].map((x) => (
            <line key={x} x1={x} y1="0" x2={x} y2="480" />
          ))}
        </g>

        {/* Detailed World Landmasses */}
        <g
          fill="#dce3ee"
          stroke="#ffffff"
          strokeWidth={0.8 / zoom}
          strokeLinejoin="round"
        >
          {/* Alaska & North America */}
          <path d="M58,82 L88,72 L115,66 L142,58 L175,54 L210,50 L248,56 L278,66 L304,84 L298,104 L282,118 L294,126 L276,144 L262,158 L244,174 L232,190 L218,205 L204,218 L192,216 L186,204 L172,192 L156,184 L144,172 L134,154 L124,138 L112,124 L94,112 L74,104 L54,96 Z" />
          {/* Central America & Caribbean */}
          <path d="M218,205 L234,216 L248,228 L244,234 L228,224 L214,214 Z" />
          <path d="M248,194 L274,196 L282,204 L256,203 Z" />
          {/* Greenland */}
          <path d="M324,26 L368,20 L408,26 L422,44 L402,66 L372,78 L348,74 L332,56 Z" />
          {/* Iceland */}
          <path d="M428,62 L446,60 L448,70 L430,72 Z" />
          {/* South America */}
          <path d="M246,236 L276,234 L306,246 L336,268 L354,292 L346,324 L332,354 L314,382 L296,408 L280,434 L268,426 L264,394 L256,356 L248,318 L242,276 Z" />
          {/* UK & Ireland */}
          <path d="M454,88 L466,84 L470,104 L456,108 Z" />
          <path d="M444,94 L452,92 L453,104 L445,104 Z" />
          {/* Iberia & Western Europe */}
          <path d="M458,124 L484,120 L492,134 L476,142 L458,138 Z" />
          {/* Central & Eastern Europe + Scandinavia */}
          <path d="M482,118 L496,102 L512,98 L528,104 L536,118 L548,122 L564,120 L578,126 L584,136 L568,142 L548,142 L534,136 L522,140 L512,134 L498,136 L484,132 Z" />
          {/* Scandinavia */}
          <path d="M498,84 L516,64 L542,56 L556,64 L546,84 L532,96 L516,96 L504,92 Z" />
          {/* Italy & Balkans */}
          <path d="M514,132 L526,144 L530,154 L522,156 L514,142 Z" />
          <path d="M534,136 L554,140 L558,154 L544,156 L534,146 Z" />
          {/* Ukraine & European Russia */}
          <path d="M548,118 L578,112 L596,120 L592,136 L572,140 L552,134 Z" />
          {/* Africa */}
          <path d="M462,150 L504,146 L544,152 L578,166 L598,194 L622,216 L608,252 L588,284 L574,324 L552,362 L530,372 L514,344 L506,304 L494,268 L478,242 L458,218 L452,184 Z" />
          {/* Madagascar */}
          <path d="M598,308 L610,304 L608,334 L596,336 Z" />
          {/* Middle East */}
          <path d="M578,150 L622,154 L636,184 L616,204 L592,196 L578,172 Z" />
          {/* Northern & Central Asia */}
          <path d="M578,66 L645,54 L725,48 L805,54 L878,66 L932,82 L916,104 L886,118 L862,134 L828,142 L788,144 L742,148 L694,154 L646,152 L606,144 L584,122 L576,94 Z" />
          {/* India & South Asia */}
          <path d="M686,154 L732,158 L746,186 L724,226 L706,222 L692,186 Z" />
          {/* East & Southeast Asia */}
          <path d="M746,146 L818,142 L862,148 L868,174 L842,196 L818,216 L792,232 L772,218 L760,188 Z" />
          {/* Japan */}
          <path d="M882,126 L898,116 L904,136 L888,152 L878,146 Z" />
          {/* Indonesia / Philippines */}
          <path d="M776,246 L814,252 L818,262 L774,258 Z" />
          <path d="M824,254 L868,258 L874,270 L828,266 Z" />
          <path d="M852,212 L864,210 L868,228 L854,230 Z" />
          {/* Australia & NZ */}
          <path d="M792,296 L844,288 L888,302 L906,336 L892,374 L854,384 L816,374 L792,344 Z" />
          <path d="M928,368 L944,358 L948,376 L932,386 Z" />
        </g>

        {/* Glowing Session Pins */}
        {pins.map((pin) => {
          const isHighlighted = !selectedCity || selectedCity === pin.city;
          return (
            <g key={pin.city} opacity={isHighlighted ? 1 : 0.3}>
              <circle
                cx={pin.x}
                cy={pin.y}
                r={(pin.radius * (selectedCity === pin.city ? 2.8 : 2.2)) / Math.sqrt(zoom)}
                fill="#0b63f6"
                fillOpacity={selectedCity === pin.city ? 0.28 : 0.18}
              />
              <circle
                cx={pin.x}
                cy={pin.y}
                r={(pin.radius * (selectedCity === pin.city ? 1.2 : 1)) / Math.sqrt(zoom)}
                fill="#0b63f6"
                stroke="#ffffff"
                strokeWidth={1.8 / zoom}
              >
                <title>{`${pin.city}: ${pin.count}`}</title>
              </circle>
            </g>
          );
        })}
      </svg>

      {/* Zoom Controls (matching Wix Realtime style) */}
      <div className="absolute bottom-2.5 right-2.5 flex flex-col gap-1 rounded-xl border border-[#e4e7ec] bg-white/95 p-1 shadow-xs backdrop-blur-xs">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(3.5, Number((z + 0.6).toFixed(1))))}
          aria-label="Наблизити карту"
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-[#f5f6f8] hover:text-ink"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(1, Number((z - 0.6).toFixed(1))))}
          aria-label="Віддалити карту"
          className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg text-ink-secondary hover:bg-[#f5f6f8] hover:text-ink"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        {zoom > 1 ? (
          <button
            type="button"
            onClick={() => setZoom(1)}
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
