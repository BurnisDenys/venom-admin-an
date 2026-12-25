import { UserCheck } from "lucide-react";

export function MedicalDirectionIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const svgProps = {
    viewBox: "0 0 28 28",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.75,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (slug) {
    // Консультації лікарів — чоловічок з галочкою
    case "consultations":
      return <UserCheck className={className} strokeWidth={1.8} aria-hidden="true" />;

    // Ультразвукова діагностика — деталізований монітор з УЗД-сектором і датчиком
    case "ultrasound-diagnostics":
      return (
        <svg {...svgProps}>
          <rect x="3.5" y="4.5" width="21" height="14" rx="2.5" />
          <path d="M10.5 8.5a4.8 4.8 0 0 1 7 0" />
          <path d="M7.8 14.8l2.7-4.5c1-.9 2.2-1.3 3.5-1.3s2.5.4 3.5 1.3l2.7 4.5c-2 1-4.1 1.5-6.2 1.5s-4.2-.5-6.2-1.5Z" />
          <path d="M14 18.5v4" />
          <path d="M9.5 22.5h9" />
          <path d="M7 20.5h2" strokeWidth="1.5" />
          <path d="M19 20.5h2" strokeWidth="1.5" />
        </svg>
      );

    // Хірургія вен та флебологія — ноги з вираженою венозною сіткою
    case "vascular-surgery":
      return (
        <svg {...svgProps}>
          <path d="M9 3.5c-.4 4.2-.9 7.8-1.7 11.4-.4 2-1.1 4.1-1.7 6-.3 1 .4 1.8 1.5 1.8h2.2c.6 0 1.1-.4 1.3-1l2.1-7.4" />
          <path d="M15.4 3.5c.3 3.8.6 7.5 1.4 11.2.5 2.2 1.2 4.4 2.1 6.4.3.7.9 1.6 1.8 1.6h1.9c1 0 1.5-.9 1.1-1.8-1.1-2-2.1-4.4-2.5-7-.5-3.4-.5-6.9-.4-10.4" />
          <path d="M10.2 6.2c-.3 2.8.6 4.4-.2 7-.4 1.3-1.1 2.2-1.2 3.5" strokeWidth="1.5" />
          <path d="M10 10.2l1.2 1.4" strokeWidth="1.3" />
          <path d="M18.1 6.2c.3 2.6-.4 4.6.5 6.8.5 1.2 1.1 2.2 1.3 3.5" strokeWidth="1.5" />
          <path d="M18.4 10.5l-1.3 1.5" strokeWidth="1.3" />
        </svg>
      );

    // Кардіологія — серце з чіткою лінією ЕКГ
    case "cardiology":
      return (
        <svg {...svgProps}>
          <path d="M22.5 14.5C24.4 12.4 24.9 9.5 23.1 7.2a5.5 5.5 0 0 0-8.6-.6L14 7.3l-.5-.7a5.5 5.5 0 0 0-8.6.6C3.1 9.5 3.6 12.4 5.5 14.5L14 23.2l8.5-8.7Z" />
          <path d="M4.5 14h4.2l1.7-3.4 2.4 6.8 2-4.6 1.2 1.2h7.5" strokeWidth="1.8" />
        </svg>
      );

    // Ортопедія і травматологія — анатомічний колінний суглоб
    case "traumatology":
      return (
        <svg {...svgProps}>
          <path d="M11 3.5v4.8c0 1-.9 1.6-1.5 2.5-.5.8 0 2 1 2.2 1.2.2 2.2-.3 3.5-.3s2.3.5 3.5.3c1-.2 1.5-1.4 1-2.2-.6-.9-1.5-1.5-1.5-2.5V3.5" />
          <path d="M11 24.5v-4.8c0-1-.9-1.6-1.5-2.5-.5-.8 0-2 1-2.2 1.2-.2 2.2.3 3.5.3s2.3-.5 3.5-.3c1 .2 1.5 1.4 1 2.2-.6.9-1.5 1.5-1.5 2.5v4.8" />
          <circle cx="14" cy="14" r="1.4" fill="currentColor" stroke="none" />
        </svg>
      );

    // Видалення новоутворень шкіри — схрещені деталізовані пластирі
    case "skin-lesions":
      return (
        <svg {...svgProps}>
          <path d="M21.4 6.6a3.3 3.3 0 0 0-4.7 0L6.6 16.7a3.3 3.3 0 1 0 4.7 4.7l10.1-10.1a3.3 3.3 0 0 0 0-4.7Z" />
          <path d="M16.7 21.4a3.3 3.3 0 0 0 4.7-4.7l-3.1-3.1M11.3 6.6a3.3 3.3 0 0 0-4.7 4.7l3.1 3.1" />
          <circle cx="14" cy="11.7" r="0.75" fill="currentColor" stroke="none" />
          <circle cx="16.3" cy="14" r="0.75" fill="currentColor" stroke="none" />
          <circle cx="11.7" cy="14" r="0.75" fill="currentColor" stroke="none" />
          <circle cx="14" cy="16.3" r="0.75" fill="currentColor" stroke="none" />
        </svg>
      );

    // Урологія — деталізовані нирки, сечоводи та сечовий міхур
    case "urology":
      return (
        <svg {...svgProps}>
          <path d="M9.7 5.5c-2.6-.7-5 1.2-5 4.2 0 3 2.1 5.3 4.5 4.7 1.3-.4 1.7-1.8 1.4-3.1-.2-1.1-.1-2.3.4-3.4.4-1-.1-2.1-1.3-2.4Z" />
          <path d="M18.3 5.5c2.6-.7 5 1.2 5 4.2 0 3-2.1 5.3-4.5 4.7-1.3-.4-1.7-1.8-1.4-3.1.2-1.1.1-2.3-.4-3.4-.4-1 .1-2.1 1.3-2.4Z" />
          <path d="M10.7 10.9c1.1 1.7 1.6 4.2 1.7 6.8" />
          <path d="M17.3 10.9c-1.1 1.7-1.6 4.2-1.7 6.8" />
          <path d="M14 17.5c2.1 0 3.4 1.3 3.4 2.9 0 1.7-1.7 3-3.4 3.7-1.7-.7-3.4-2-3.4-3.7 0-1.6 1.3-2.9 3.4-2.9Z" />
        </svg>
      );

    // Гінекологія — анатомічна іконка
    case "gynecology":
      return (
        <svg {...svgProps}>
          <path d="M14 23.5v-7.5" />
          <path d="M10.6 8.5h6.8c.5 3.9-1.3 7.3-3.4 7.3s-3.9-3.4-3.4-7.3Z" />
          <path d="M10.6 8.5C8.6 6.4 5.7 6.3 4.2 7.9c-1 1.1-.8 2.7.3 3.6 1 .7 2.3.5 2.9-.5" />
          <path d="M17.4 8.5c2-2.1 4.9-2.2 6.4-.6 1 1.1.8 2.7-.3 3.6-1 .7-2.3.5-2.9-.5" />
          <circle cx="6.2" cy="11.2" r="1" />
          <circle cx="21.8" cy="11.2" r="1" />
        </svg>
      );

    default:
      return <UserCheck className={className} strokeWidth={1.8} aria-hidden="true" />;
  }
}
