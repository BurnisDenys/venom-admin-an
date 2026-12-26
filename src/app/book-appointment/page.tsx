import type { Metadata } from "next";
import { Check } from "lucide-react";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { BookingForm } from "@/components/forms/BookingForm";
import { FaqAccordion } from "@/components/sections/FaqAccordion";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { getRepository } from "@/lib/db";
import { CLINIC_UK, localizeDoctorUk, localizeServiceUk } from "@/lib/home-uk";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Запис на прийом",
  description:
    "Онлайн-запис на УЗД судин, ехокардіографію, ЕКГ, холтерівське моніторування та консультацію у медичному центрі ВенОм у Дрогобичі.",
};

const BOOKING_FAQS_UK = [
  {
    question: "Як швидко ви підтвердите мій запис?",
    answer:
      "Заявки, залишені в робочий час, адміністратор зазвичай підтверджує телефоном того ж дня.",
  },
  {
    question: "Чи потрібно оплачувати візит онлайн?",
    answer:
      "Ні, онлайн-оплата не потрібна. Актуальну вартість обстеження вам повідомлять під час підтвердження запису.",
  },
  {
    question: "Чи можу я обрати конкретного лікаря?",
    answer:
      "Так. Оберіть спеціаліста у формі або залиште параметр без вибору, щоб отримати найближчий вільний час.",
  },
  {
    question: "Що варто взяти із собою на прийом?",
    answer:
      "За наявності візьміть попередні результати УЗД, ЕКГ або висновки спеціалістів для порівняння динаміки.",
  },
];

type Props = {
  searchParams: Promise<{ service?: string; doctor?: string }>;
};

export default async function BookAppointmentPage({ searchParams }: Props) {
  const { service, doctor } = await searchParams;
  const repo = getRepository();
  const [clinic, { services }, doctors] = await Promise.all([
    repo.getClinic(),
    repo.getServices(),
    repo.listDoctors(),
  ]);

  const localizedServices = services.map(localizeServiceUk);
  const localizedDoctors = doctors.map(localizeDoctorUk);

  const matchedService = service
    ? localizedServices.find((s) => s.id === service || s.slug === service)?.id
    : undefined;
  const matchedDoctor = doctor
    ? localizedDoctors.find((d) => d.id === doctor || d.slug === doctor)?.id
    : undefined;

  return (
    <PublicChrome locale="uk">
      {/* S1: Hero */}
      <section className="relative overflow-hidden bg-brand-navy py-16 text-white md:py-24">
        <div
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_80%_30%,rgba(61,134,255,0.42),transparent_58%),linear-gradient(115deg,#05163f_0%,#071f5c_55%,#0b63f6_100%)]"
          aria-hidden="true"
        />
        <div className="container-clinic relative">
          <p className="animate-hero-up eyebrow-dot text-brand-light">Запис на прийом</p>
          <h1 className="animate-hero-up-delay-1 mt-3 max-w-3xl text-4xl font-normal leading-[1.06] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
            Ваш візит починається зі зручного запису.
          </h1>
          <p className="animate-hero-up-delay-2 mt-4 max-w-2xl text-base text-white/80 sm:text-lg">
            Оберіть потрібне обстеження та спеціаліста — адміністратор підтвердить зручний час.
          </p>
        </div>
      </section>

      {/* S2: Booking Form Split */}
      <section className="py-16 md:py-20">
        <div className="container-clinic grid gap-12 lg:grid-cols-12 lg:items-start">
          <ScrollReveal className="lg:col-span-5">
            <p className="eyebrow-dot text-brand">Онлайн-запис</p>
            <h2 className="mt-3 text-3xl font-normal tracking-[-0.035em] text-ink sm:text-4xl">
              Швидкий і зрозумілий запис.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-ink-muted">
              Без передоплати онлайн. Наш адміністратор зателефонує для підтвердження точного часу.
            </p>

            <ul className="mt-8 space-y-3.5">
              {CLINIC_UK.highlights.map((item, idx) => (
                <li key={item} className="flex items-center gap-3 text-sm font-medium text-ink">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#e6efff] text-brand">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  {idx === 3 ? `Рейтинг ${clinic.rating}★ (${clinic.reviewCount}+ відгуки)` : item}
                </li>
              ))}
            </ul>

            <div className="mt-8 rounded-[24px] bg-[#f4f5f7] p-6">
              <p className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-muted">
                Зручніше зателефонувати?
              </p>
              <a
                href={clinic.phoneHref}
                className="mt-1.5 block text-2xl font-medium tracking-tight text-ink transition-colors hover:text-brand"
              >
                {clinic.phone}
              </a>
              <p className="mt-2 text-xs text-ink-muted">
                {CLINIC_UK.address}, {CLINIC_UK.city} · {CLINIC_UK.hoursShort}
              </p>
            </div>
          </ScrollReveal>

          <ScrollReveal delay={80} className="lg:col-span-7">
            <BookingForm
              services={localizedServices}
              doctors={localizedDoctors}
              locale="uk"
              source="booking_page"
              defaultServiceId={matchedService}
              defaultDoctorId={matchedDoctor}
              heading="Записатись на прийом."
              subtitle="Це займе хвилину. Без онлайн-оплати."
            />
          </ScrollReveal>
        </div>
      </section>

      {/* S3: Booking FAQ */}
      <section className="border-t border-border-subtle/70 bg-[#f6f7f9] py-16 md:py-20">
        <ScrollReveal className="container-clinic grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow-dot text-brand">Перед візитом</p>
            <h2 className="mt-3 text-3xl font-normal tracking-[-0.035em] text-ink">
              Відповіді на часті запитання.
            </h2>
          </div>
          <div className="lg:col-span-8">
            <FaqAccordion items={BOOKING_FAQS_UK} />
          </div>
        </ScrollReveal>
      </section>
    </PublicChrome>
  );
}
