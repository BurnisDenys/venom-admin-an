import { Stethoscope } from "lucide-react";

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
    case "consultations":
      return <Stethoscope className={className} strokeWidth={1.65} aria-hidden="true" />;

    // Ультразвукова діагностика — монітор з УЗД-сектором
    case "ultrasound-diagnostics":
      return (
        <svg {...svgProps}>
          <rect x="3" y="4" width="18" height="12.5" rx="2" />
          <path d="M9.5 7.5a3.5 3.5 0 0 1 5 0" />
          <path d="M7.5 13.5c1.5-2 3-3 4.5-3s3 1 4.5 3c-1.5.7-3 1-4.5 1s-3-.3-4.5-1Z" />
          <path d="M12 16.5V20" />
          <path d="M8.5 20h7" />
        </svg>
      );

    // Хірургія вен та флебологія — ноги з венозною судиною
    case "vascular-surgery":
      return (
        <svg {...svgProps}>
          <path d="M7.5 3.5c-.4 3.8-.9 7-1.6 10.2-.4 1.8-.9 3.6-1.4 5.3-.3.9.4 1.5 1.3 1.5h1.8c.5 0 .9-.3 1.1-.8l1.7-5.7" />
          <path d="M13 3.5c.3 3.4.5 6.8 1.2 10.2.4 2 1 4 1.8 5.8.2.6.8 1 1.4 1h1.5c.8 0 1.3-.7.9-1.4-.9-1.7-1.7-3.8-2-6.1-.4-3-.4-6.2-.3-9.5" />
          <path d="M8.4 6.5c-.3 2.5.4 4.2-.3 6.5-.3 1.1-.8 2-.9 3" />
          <path d="M15.4 6.5c.2 2.4-.2 4.3.5 6.4.4 1.2.8 2.1 1 3.1" />
        </svg>
      );

    // Кардіологія — серце з лінією ЕКГ
    case "cardiology":
      return (
        <svg {...svgProps}>
          <path d="M19.5 12.6C21 10.9 21.5 8.5 20 6.5a4.6 4.6 0 0 0-7.5-.4L12 6.7l-.5-.6A4.6 4.6 0 0 0 4 6.5c-1.5 2-1 4.4.5 6.1L12 20l7.5-7.4Z" />
          <path d="M6.5 12h2.4l1.3-2.6 2 5.2 1.4-2.6h3.4" />
        </svg>
      );

    // Ортопедія і травматологія — колінний суглоб
    case "traumatology":
      return (
        <svg {...svgProps}>
          <path d="M9.5 3.5v4.3c0 .9-.8 1.4-1.2 2.2-.3.7.2 1.6 1 1.7.9.1 1.7-.2 2.7-.2s1.8.3 2.7.2c.8-.1 1.3-1 1-1.7-.4-.8-1.2-1.3-1.2-2.2V3.5" />
          <path d="M9.5 20.5v-4.3c0-.9-.8-1.4-1.2-2.2-.3-.7.2-1.6 1-1.7.9-.1 1.7.2 2.7.2s1.8-.3 2.7-.2c.8.1 1.3 1 1 1.7-.4.8-1.2 1.3-1.2 2.2v4.3" />
          <circle cx="12" cy="12" r="1.1" fill="currentColor" stroke="none" />
        </svg>
      );

    // Видалення новоутворень шкіри — схрещені медичні пластирі
    case "skin-lesions":
      return (
        <svg {...svgProps}>
          <path d="M18.4 5.6a2.8 2.8 0 0 0-4 0l-8.8 8.8a2.8 2.8 0 1 0 4 4l8.8-8.8a2.8 2.8 0 0 0 0-4Z" />
          <path d="M14.4 18.4a2.8 2.8 0 0 0 4-4l-2.6-2.6M9.6 5.6a2.8 2.8 0 0 0-4 4l2.6 2.6" />
          <circle cx="12" cy="10.2" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="13.8" cy="12" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="10.2" cy="12" r="0.6" fill="currentColor" stroke="none" />
          <circle cx="12" cy="13.8" r="0.6" fill="currentColor" stroke="none" />
        </svg>
      );

    // Урологія — нирки та сечовивідні шляхи
    case "urology":
      return (
        <svg {...svgProps}>
          <path d="M8.5 5.2C6.3 4.6 4.2 6.2 4.2 8.7c0 2.5 1.8 4.4 3.8 3.9 1.1-.3 1.4-1.5 1.2-2.6-.2-.9-.1-1.9.3-2.8.3-.8-.1-1.8-1-2Z" />
          <path d="M15.5 5.2c2.2-.6 4.3 1 4.3 3.5 0 2.5-1.8 4.4-3.8 3.9-1.1-.3-1.4-1.5-1.2-2.6.2-.9.1-1.9-.3-2.8-.3-.8.1-1.8 1-2Z" />
          <path d="M9.4 9.5c.9 1.4 1.3 3.5 1.4 5.5" />
          <path d="M14.6 9.5c-.9 1.4-1.3 3.5-1.4 5.5" />
          <path d="M12 15c1.7 0 2.8 1.1 2.8 2.4 0 1.4-1.4 2.5-2.8 3.1-1.4-.6-2.8-1.7-2.8-3.1 0-1.3 1.1-2.4 2.8-2.4Z" />
        </svg>
      );

    // Гінекологія — анатомічна іконка
    case "gynecology":
      return (
        <svg {...svgProps}>
          <path d="M12 20v-6.5" />
          <path d="M9.2 7.5h5.6c.4 3.2-1.1 6-2.8 6s-3.2-2.8-2.8-6Z" />
          <path d="M9.2 7.5C7.6 5.8 5.2 5.7 4 7c-.8.9-.7 2.2.2 2.9.8.6 1.9.4 2.4-.4" />
          <path d="M14.8 7.5c1.6-1.7 4-1.8 5.2-.5.8.9.7 2.2-.2 2.9-.8.6-1.9.4-2.4-.4" />
        </svg>
      );

    default:
      return <Stethoscope className={className} strokeWidth={1.65} aria-hidden="true" />;
  }
}
