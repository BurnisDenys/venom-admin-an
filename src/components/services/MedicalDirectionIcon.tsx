import { UserCheck } from "lucide-react";

export function MedicalDirectionIcon({
  slug,
  className,
}: {
  slug: string;
  className?: string;
}) {
  const svgProps = {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.65,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    className,
    "aria-hidden": true as const,
  };

  switch (slug) {
    // Консультації лікарів
    case "consultations":
      return <UserCheck className={className} strokeWidth={1.65} aria-hidden="true" />;

    // Ультразвукова діагностика — монітор з УЗД-сектором, панеллю та підставкою
    case "ultrasound-diagnostics":
      return (
        <svg {...svgProps}>
          <rect x="3" y="3.5" width="18" height="12.5" rx="2" />
          <path d="M12 6.5l-4.5 6a7.5 7.5 0 0 0 9 0l-4.5-6Z" />
          <path d="M9.6 10.6a3.8 3.8 0 0 0 4.8 0" strokeWidth="1.4" />
          <path d="M6.5 18.2h1.5" strokeWidth="1.8" />
          <path d="M16 18.2h1.5" strokeWidth="1.8" />
          <path d="M12 16v4.5" />
          <path d="M7.5 20.5h9" />
        </svg>
      );

    // Хірургія вен та флебологія — ноги з вираженою веною
    case "vascular-surgery":
      return (
        <svg {...svgProps}>
          {/* Передня (ліва) нога */}
          <path d="M8.5 3c-.3 3.5-.7 6.8-1.6 10.2-.4 1.6-1.4 3.6-2.1 5-.4.8.2 1.8 1.2 1.8h2.2c.6 0 1.1-.4 1.3-1l1.8-6.2" />
          {/* Задня (права) нога */}
          <path d="M13.8 3c.2 3.3.5 6.6 1.3 10 .5 2 1.3 4.2 2.2 5.8.3.6.9 1.2 1.6 1.2h1.6c.9 0 1.4-.9 1-1.7-1-1.8-1.9-4-2.3-6.5-.4-2.9-.5-5.9-.4-8.8" />
          {/* Судини / вени */}
          <path d="M9.5 5.5c-.3 2.2.5 3.6-.2 5.8-.3 1-.9 1.8-1.1 3" strokeWidth="1.35" />
          <path d="M9.4 9.2l1.2 1.2" strokeWidth="1.2" />
          <path d="M16.4 5.8c.2 2.1-.4 3.8.4 5.7.4 1 .9 1.8 1.1 3" strokeWidth="1.35" />
          <path d="M16.6 9.5l-1.2 1.2" strokeWidth="1.2" />
        </svg>
      );

    // Кардіологія — серце з чіткою лінією ЕКГ
    case "cardiology":
      return (
        <svg {...svgProps}>
          <path d="M19.5 12.6C21.2 10.8 21.6 8.2 20 6.2a4.8 4.8 0 0 0-7.5-.5L12 6.3l-.5-.6A4.8 4.8 0 0 0 4 6.2c-1.6 2-1.2 4.6.5 6.4L12 20.2l7.5-7.6Z" />
          <path d="M3.5 12.2h3.8l1.4-2.9 2.1 5.8 1.8-4 1.1 1.1h6.8" strokeWidth="1.65" />
        </svg>
      );

    // Ортопедія і травматологія — анатомічний колінний суглоб
    case "traumatology":
      return (
        <svg {...svgProps}>
          {/* Верхня кістка (стегнова) */}
          <path d="M9.5 3v4.2c0 .9-.8 1.5-1.3 2.2-.5.7-.1 1.8.8 2 1 .2 1.9-.3 3-.3s2 .5 3 .3c.9-.2 1.3-1.3.8-2-.5-.7-1.3-1.3-1.3-2.2V3" />
          {/* Нижня кістка (великогомілкова) */}
          <path d="M9.5 21v-4.2c0-.9-.8-1.5-1.3-2.2-.5-.7-.1-1.8.8-2 1-.2 1.9.3 3 .3s2-.5 3-.3c.9.2 1.3 1.3.8 2-.5.7-1.3 1.3-1.3 2.2V21" />
          {/* Наколінок */}
          <ellipse cx="17.2" cy="12" rx="1.4" ry="2.2" />
        </svg>
      );

    // Видалення новоутворень шкіри — схрещені пластирі
    case "skin-lesions":
      return (
        <svg {...svgProps}>
          <path d="M18.4 5.6a2.9 2.9 0 0 0-4.1 0L5.6 14.3a2.9 2.9 0 1 0 4.1 4.1l8.7-8.7a2.9 2.9 0 0 0 0-4.1Z" />
          <path d="M14.3 18.4a2.9 2.9 0 0 0 4.1-4.1l-2.7-2.7M9.7 5.6a2.9 2.9 0 0 0-4.1 4.1l2.7 2.7" />
          <circle cx="12" cy="10" r="0.65" fill="currentColor" stroke="none" />
          <circle cx="14" cy="12" r="0.65" fill="currentColor" stroke="none" />
          <circle cx="10" cy="12" r="0.65" fill="currentColor" stroke="none" />
          <circle cx="12" cy="14" r="0.65" fill="currentColor" stroke="none" />
        </svg>
      );

    // Урологія — дві нирки та сечоводи
    case "urology":
      return (
        <svg {...svgProps}>
          <path d="M8.5 5C6.2 4.4 4 6.1 4 8.8c0 2.6 1.8 4.6 3.9 4.1 1.1-.3 1.5-1.6 1.2-2.7-.2-.9-.1-2 .4-2.9.3-.9-.1-1.9-1-2.3Z" />
          <path d="M15.5 5c2.3-.6 4.5 1.1 4.5 3.8 0 2.6-1.8 4.6-3.9 4.1-1.1-.3-1.5-1.6-1.2-2.7.2-.9.1-2-.4-2.9-.3-.9.1-1.9 1-2.3Z" />
          <path d="M9.3 9.7c1 1.5 1.4 3.8 1.4 6.3V20" />
          <path d="M14.7 9.7c-1 1.5-1.4 3.8-1.4 6.3V20" />
        </svg>
      );

    // Гінекологія — анатомічна іконка матки та яєчників
    case "gynecology":
      return (
        <svg {...svgProps}>
          <path d="M12 20v-6" />
          <path d="M9 7.5h6c.4 3.4-1.1 6.5-3 6.5s-3.4-3.1-3-6.5Z" />
          <path d="M9 7.5C7.2 5.6 4.6 5.5 3.3 7c-.9 1-.7 2.5.3 3.2.8.6 2 .4 2.5-.4" />
          <path d="M15 7.5c1.8-1.9 4.4-2 5.7-.5.9 1 .7 2.5-.3 3.2-.8.6-2 .4-2.5-.4" />
          <ellipse cx="5.4" cy="10.4" rx="1.3" ry="0.95" />
          <ellipse cx="18.6" cy="10.4" rx="1.3" ry="0.95" />
        </svg>
      );

    default:
      return <UserCheck className={className} strokeWidth={1.65} aria-hidden="true" />;
  }
}
