import type { Metadata } from "next";
import { PublicChrome } from "@/components/layout/PublicChrome";
import { getRepository } from "@/lib/db";
import { CLINIC_UK } from "@/lib/home-uk";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "Політика конфіденційності та умови користування",
  description:
    "Політика конфіденційності та умови обробки персональних даних медичного центру ВенОм у Дрогобичі.",
};

export default async function LegalPage() {
  const clinic = await getRepository().getClinic();

  return (
    <PublicChrome locale="uk">
      <section className="py-16 md:py-20">
        <div className="container-clinic max-w-3xl">
          <p className="eyebrow-dot text-brand">Правова інформація</p>
          <h1 className="mt-3 text-4xl font-normal tracking-[-0.035em] text-ink sm:text-5xl">
            Політика конфіденційності
          </h1>
          <p className="mt-3 text-sm text-ink-muted">
            Останнє оновлення: 19 грудня 2026 р. · Шаблон для узгодження перед фінальним запуском.
          </p>

          <div className="mt-10 space-y-10 text-base leading-relaxed text-ink-body">
            <div>
              <h2 className="text-2xl font-normal tracking-tight text-ink">
                Які дані ми збираємо
              </h2>
              <p className="mt-3">
                Коли ви залишаєте заявку на запис, замовляєте зворотний дзвінок, пишете через
                форму контактів або підписуєтесь на оновлення, ми отримуємо ім&apos;я, номер
                телефону, електронну пошту (за бажанням), обрану послугу чи лікаря та коментар.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-normal tracking-tight text-ink">
                Як ми використовуємо інформацію
              </h2>
              <p className="mt-3">
                Контактні дані використовуються виключно для підтвердження запису, відповіді на ваші
                запитання та координації діагностичних візитів у {CLINIC_UK.name}. Ми не продаємо та
                не передаємо ваші контакти стороннім рекламним компаніям.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-normal tracking-tight text-ink">
                Медична інформація
              </h2>
              <p className="mt-3">
                Просимо не надсилати конфіденційні діагнози чи результати аналізів через публічні
                вебформи. Медична історія та результати обстежень обговорюються конфіденційно під
                час очної консультації з лікарем.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-normal tracking-tight text-ink">Файли cookie</h2>
              <p className="mt-3">
                Сайт використовує виключно технічно необхідні cookie-файли для захищеної панелі
                адміністрування <span className="font-medium text-ink">/admin</span>.
              </p>
            </div>

            <div>
              <h2 className="text-2xl font-normal tracking-tight text-ink">Ваші права</h2>
              <p className="mt-3">
                Ви можете звернутися за телефоном або електронною поштою, щоб уточнити, оновити
                або видалити ваші контактні дані з нашої бази заявок.
              </p>
            </div>

            <div className="rounded-[24px] bg-[#f4f5f7] p-6 sm:p-7">
              <h2 className="text-xl font-medium tracking-tight text-ink">Контакти</h2>
              <p className="mt-2 text-sm leading-relaxed">
                {CLINIC_UK.name} · {CLINIC_UK.address}, {CLINIC_UK.city}, {CLINIC_UK.postalCode}
                <br />
                Телефон:{" "}
                <a href={clinic.phoneHref} className="font-medium text-brand hover:underline">
                  {clinic.phone}
                </a>
                {" · "}
                Email:{" "}
                <a
                  href={`mailto:${clinic.email}`}
                  className="font-medium text-brand hover:underline"
                >
                  {clinic.email}
                </a>
              </p>
            </div>
          </div>
        </div>
      </section>
    </PublicChrome>
  );
}
