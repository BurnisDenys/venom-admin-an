import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Медичний центр «ВенОм» — Дрогобич",
    short_name: "ВенОм",
    description:
      "Медичний центр «ВенОм» у Дрогобичі: УЗД судин, флебологія, кардіологія, травматологія, гінекологія та консультації спеціалістів.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0b63f6",
    lang: "uk",
    icons: [
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
