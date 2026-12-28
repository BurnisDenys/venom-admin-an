"use client";

import { useMemo } from "react";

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
  const y = ((90 - lat) / 180) * 460;
  return {
    x: Math.max(12, Math.min(988, x)),
    y: Math.max(12, Math.min(448, y)),
  };
}

export function WorldSessionMap({ locations }: { locations: MapLocation[] }) {
  const pins = useMemo(() => {
    const maxCount = Math.max(1, ...locations.map((l) => l.count));
    return locations
      .map((loc) => {
        const coords = resolveCoords(loc);
        if (!coords) return null;
        const { x, y } = projectToSvg(coords.lat, coords.lng);
        const radius = 4.5 + (loc.count / maxCount) * 5.5;
        return {
          ...loc,
          x,
          y,
          radius,
        };
      })
      .filter((p): p is NonNullable<typeof p> => p !== null);
  }, [locations]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-[#e8ecf4] bg-[#f8faff] p-2">
      <svg
        viewBox="0 0 1000 460"
        className="h-36 w-full select-none"
        role="img"
        aria-label="Карта світу за розташуванням сеансів"
      >
        {/* Subtle latitude/longitude grid */}
        <g stroke="#e8eef8" strokeWidth="1" strokeDasharray="3 4">
          <line x1="0" y1="115" x2="1000" y2="115" />
          <line x1="0" y1="230" x2="1000" y2="230" />
          <line x1="0" y1="345" x2="1000" y2="345" />
          <line x1="250" y1="0" x2="250" y2="460" />
          <line x1="500" y1="0" x2="500" y2="460" />
          <line x1="750" y1="0" x2="750" y2="460" />
        </g>

        {/* Simplified world continents (equirectangular projection) */}
        <g fill="#dde6f5" stroke="#cfdcf0" strokeWidth="1.2" strokeLinejoin="round">
          {/* North America */}
          <path d="M95,70 L185,55 L265,68 L305,98 L280,145 L245,175 L220,210 L195,215 L175,185 L140,165 L110,125 Z" />
          {/* Greenland */}
          <path d="M335,32 L395,28 L415,58 L375,78 L340,62 Z" />
          {/* South America */}
          <path d="M245,235 L305,245 L345,285 L335,345 L300,405 L272,425 L258,365 L242,300 Z" />
          {/* Europe */}
          <path d="M465,78 L535,62 L585,78 L595,112 L565,132 L525,136 L485,128 L465,108 Z" />
          {/* UK & Ireland */}
          <path d="M452,88 L465,86 L466,102 L453,104 Z" />
          {/* Africa */}
          <path d="M468,148 L545,145 L595,178 L615,235 L582,315 L545,365 L515,355 L495,285 L465,225 L455,185 Z" />
          {/* Asia */}
          <path d="M585,68 L715,52 L845,65 L915,92 L895,142 L850,185 L795,215 L735,215 L685,195 L635,175 L595,142 Z" />
          {/* Japan */}
          <path d="M878,125 L895,115 L902,138 L885,152 Z" />
          {/* Indonesia / SE Asia islands */}
          <path d="M775,242 L835,248 L865,265 L805,268 Z" />
          {/* Australia */}
          <path d="M795,295 L875,290 L908,332 L892,378 L835,385 L792,355 Z" />
        </g>

        {/* Active session location dots */}
        {pins.map((pin) => (
          <g key={pin.city}>
            <circle
              cx={pin.x}
              cy={pin.y}
              r={pin.radius * 2.1}
              fill="#0b63f6"
              fillOpacity={0.18}
            />
            <circle
              cx={pin.x}
              cy={pin.y}
              r={pin.radius}
              fill="#0b63f6"
              stroke="#ffffff"
              strokeWidth="1.8"
            >
              <title>{`${pin.city}: ${pin.count}`}</title>
            </circle>
          </g>
        ))}
      </svg>

      {pins.length === 0 ? (
        <p className="pb-1 text-center text-[11px] text-ink-muted">
          Точки з&apos;являться після перших реальних сеансів
        </p>
      ) : null}
    </div>
  );
}
