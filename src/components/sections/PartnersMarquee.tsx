import { Marquee } from "@/components/ui/Marquee";
import { ScrollReveal } from "@/components/ui/ScrollReveal";

function SiemensLogo() {
  return (
    <div className="flex items-center gap-2.5 text-ink/55 transition-opacity duration-300 hover:text-ink/85">
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" opacity="0.55" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" opacity="0.55" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">
        SIEMENS <span className="font-normal">Healthineers</span>
      </span>
    </div>
  );
}

function EsculabLogo() {
  return (
    <div className="flex items-center gap-2 text-ink/55 transition-opacity duration-300 hover:text-ink/85">
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-current" strokeWidth="2.1" aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" />
        <path d="M12 8v8M8 12h8" strokeLinecap="round" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">
        ЕСКУЛАБ
      </span>
    </div>
  );
}

function BauerfeindLogo() {
  return (
    <div className="flex items-center gap-2 text-ink/55 transition-opacity duration-300 hover:text-ink/85">
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
        <path d="M12 2.5 20.5 7.5v9L12 21.5 3.5 16.5v-9L12 2.5Zm0 3.2L6.5 9v6l5.5 3.3 5.5-3.3V9L12 5.7Z" />
      </svg>
      <span className="font-display text-[1.05rem] font-bold tracking-[0.03em]">
        BAUERFEIND
      </span>
    </div>
  );
}

function SynevoLogo() {
  return (
    <div className="flex items-center gap-2 text-ink/55 transition-opacity duration-300 hover:text-ink/85">
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-current" strokeWidth="2.2" aria-hidden="true">
        <path d="M5 12.5c2.2-4 5.2-4 7 0s4.8 4 7 0" strokeLinecap="round" />
        <circle cx="12" cy="12" r="9" opacity="0.35" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[-0.015em]">
        СІНЕВО
      </span>
    </div>
  );
}

function MindrayLogo() {
  return (
    <div className="flex items-center gap-2 text-ink/55 transition-opacity duration-300 hover:text-ink/85">
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-current" strokeWidth="2.1" aria-hidden="true">
        <path d="M3 13h4l2.5-6 4 11 2.5-5H21" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">
        mindray
      </span>
    </div>
  );
}

function MedtronicLogo() {
  return (
    <div className="flex items-center gap-2 text-ink/55 transition-opacity duration-300 hover:text-ink/85">
      <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-current" aria-hidden="true">
        <circle cx="8" cy="12" r="4.5" opacity="0.85" />
        <circle cx="16" cy="12" r="4.5" opacity="0.45" />
      </svg>
      <span className="font-display text-[1.05rem] font-semibold tracking-[-0.02em]">
        Medtronic
      </span>
    </div>
  );
}

export function PartnersMarquee() {
  return (
    <section
      aria-label="Партнери клініки"
      className="border-b border-border-subtle/60 bg-white py-5 sm:py-7"
    >
      <ScrollReveal variant="fade" y={16} subtleScale={false} className="relative mx-auto max-w-[1360px] overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <Marquee pauseOnHover className="[--duration:36s] [--gap:3.5rem] sm:[--gap:4.5rem]">
          <SiemensLogo />
          <EsculabLogo />
          <BauerfeindLogo />
          <SynevoLogo />
          <MindrayLogo />
          <MedtronicLogo />
        </Marquee>
      </ScrollReveal>
    </section>
  );
}
