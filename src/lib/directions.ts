export type DirectionConfig = {
  slug: string;
  badge: string;
  title: string;
  shortDescription: string;
  fullDescription: string;
  highlights: string[];
  image: string;
  serviceCategories: string[];
  matchingBadges: string[];
  order: number;
};

export const CLINIC_DIRECTIONS: DirectionConfig[] = [
  {
    slug: "consultations",
    badge: "Консультації лікарів",
    title: "Консультації лікарів",
    shortDescription:
      "Прийом профільних спеціалістів у комфортних умовах: детальний розбір скарг, аналізів та план лікування.",
    fullDescription:
      "У медичному центрі VenOM прийом ведуть досвідчені лікарі різних спеціальностей — терапевти, неврологи, ендокринологи, кардіологи та судинні хірурги. Ви отримуєте чітке пояснення результатів обстежень та індивідуальні рекомендації.",
    highlights: [
      "Консультації терапевта, невролога, ендокринолога та вузьких спеціалістів",
      "Розбір результатів УЗД, ЕКГ та лабораторних аналізів на місці",
      "Індивідуальний план лікування та профілактики без зайвих призначень",
      "Прийом за попереднім записом без черг",
    ],
    image: "/images/office/consultation-ultrasound.jpg",
    serviceCategories: ["consultations"],
    matchingBadges: ["Терапія", "Неврологія", "Ендокринологія", "Кардіологія", "Судинна хірургія"],
    order: 1,
  },
  {
    slug: "ultrasound-diagnostics",
    badge: "Ультразвукова діагностика",
    title: "Ультразвукова діагностика",
    shortDescription:
      "Експертне ультразвукове обстеження судин, серця, щитоподібної залози, органів черевної порожнини, суглобів та легень.",
    fullDescription:
      "Відділення ультразвукової діагностики оснащене сучасною системою Siemens, що дозволяє отримувати чітку візуалізацію та точні вимірювання без променевого навантаження і з миттєвою розшифровкою результатів.",
    highlights: [
      "УЗД органів черевної порожнини, нирок та сечового міхура",
      "УЗД щитоподібної залози, лімфатичних вузлів та м'яких тканин",
      "УЗД суглобів, легень та судинної системи",
      "Детальний протокол обстеження та рекомендації одразу після процедури",
    ],
    image: "/images/clinic/ultrasound-siemens.jpg",
    serviceCategories: ["ultrasound-general", "ultrasound-complex", "ultrasound-packages"],
    matchingBadges: ["УЗД діагностика"],
    order: 2,
  },
  {
    slug: "vascular-surgery",
    badge: "Хірургія вен та флебологія",
    title: "Хірургія вен та флебологія",
    shortDescription:
      "Діагностика та лікування варикозної хвороби, тромбозів, судинних зірочок і патологій артерій та вен.",
    fullDescription:
      "У напрямку хірургії вен та флебології ми поєднуємо точну ультразвукову доплерографію з сучасною консультативною допомогою. Одразу під час візиту лікар оцінює стан вен і артерій та формує індивідуальний план лікування без зайвих обстежень.",
    highlights: [
      "УЗД вен та артерій нижніх і верхніх кінцівок з доплерографією",
      "Діагностика варикозної хвороби, хронічної венозної недостатності та тромбозів",
      "Консультація судинного хірурга та флеболога одразу після обстеження",
      "Підбір консервативної терапії, компресійного трикотажу та профілактики",
    ],
    image: "/images/vascular-doppler.jpg",
    serviceCategories: ["vascular", "compression"],
    matchingBadges: ["Судинна хірургія"],
    order: 3,
  },
  {
    slug: "cardiology",
    badge: "Кардіологія",
    title: "Кардіологія",
    shortDescription:
      "Ехокардіографія, ЕКГ, холтерівське моніторування, лікування гіпертензії, аритмій та ішемічної хвороби серця.",
    fullDescription:
      "Кардіологічний напрямок VenOM забезпечує повний цикл амбулаторної діагностики серцево-судинної системи: від ЕКГ та добового моніторування за Холтером до ехокардіографії експертного рівня та підбору сучасної терапії.",
    highlights: [
      "Ехокардіографія (УЗД серця) на сучасному апараті експертного класу",
      "ЕКГ та добове холтерівське моніторування ритму серця",
      "Діагностика та контроль артеріальної гіпертензії, аритмій та ішемічної хвороби",
      "Персоналізовані схеми лікування та профілактичний супровід",
    ],
    image: "/images/cardiology-ecg.jpg",
    serviceCategories: ["cardiology"],
    matchingBadges: ["Кардіологія"],
    order: 4,
  },
  {
    slug: "traumatology",
    badge: "Ортопедія і травматологія",
    title: "Ортопедія і травматологія",
    shortDescription:
      "Лікування травм опорно-рухового апарату, захворювань суглобів, хребта та реабілітаційний супровід.",
    fullDescription:
      "Наші ортопеди-травматологи допомагають при болях у суглобах та спині, спортивних і побутових травмах, артрозах та порушеннях постави, використовуючи УЗД суглобів і сучасні протоколи відновлення.",
    highlights: [
      "Консультація при болях у колінах, плечових і кульшових суглобах",
      "УЗД суглобів та м'яких тканин для точної діагностики зв'язок і сухожиль",
      "Супровід після травм, переломів і розтягнень",
      "Індивідуальні програми відновлення рухливості",
    ],
    image: "/images/office/diagnostic-room.jpg",
    serviceCategories: ["traumatology"],
    matchingBadges: ["Травматологія"],
    order: 5,
  },
  {
    slug: "skin-lesions",
    badge: "Видалення новоутворень шкіри",
    title: "Видалення новоутворень шкіри",
    shortDescription:
      "Огляд, дерматоскопія та безпечне амбулаторне видалення доброякісних новоутворень шкіри.",
    fullDescription:
      "Напрямок діагностики та видалення новоутворень шкіри у VenOM передбачає уважний огляд лікарем, оцінку утворень (родимок, папілом, кератом) та делікатне видалення за сучасними стандартами з можливістю гістологічного дослідження.",
    highlights: [
      "Первинна консультація та ретельна оцінка стану шкіри",
      "Малоінвазивне та безпечне видалення новоутворень",
      "Мінімальний дискомфорт і швидке відновлення після процедури",
      "Рекомендації щодо догляду за шкірою та подальшого спостереження",
    ],
    image: "/images/clinic/siemens-closeup.jpg",
    serviceCategories: ["consultations"],
    matchingBadges: ["Онкологія", "Судинна хірургія"],
    order: 6,
  },
  {
    slug: "urology",
    badge: "Урологія",
    title: "Урологія",
    shortDescription:
      "Консультації, діагностика та сучасне лікування захворювань сечовидільної системи та чоловічого здоров'я.",
    fullDescription:
      "Урологічний напрямок у VenOM орієнтований на делікатну, точну діагностику та ефективне лікування гострих і хронічних захворювань нирок, сечового міхура, передміхурової залози та репродуктивної системи.",
    highlights: [
      "Комплексна консультація лікаря-уролога у комфортних умовах",
      "УЗД нирок, сечового міхура та передміхурової залози",
      "Діагностика та лікування інфекцій сечовивідних шляхів і сечокам'яної хвороби",
      "Профілактичні огляди чоловічого здоров'я",
    ],
    image: "/images/office/ultrasound-desk.jpg",
    serviceCategories: ["ultrasound-packages", "ultrasound-general", "consultations"],
    matchingBadges: ["Урологія"],
    order: 7,
  },
  {
    slug: "gynecology",
    badge: "Гінекологія",
    title: "Гінекологія",
    shortDescription:
      "Профілактичні огляди, діагностика та лікування захворювань жіночої репродуктивної системи з делікатним підходом.",
    fullDescription:
      "Напрямок гінекології поєднує уважне ставлення до кожної пацієнтки, сучасну ультразвукову діагностику та доказовий підхід до профілактики й лікування захворювань жіночої репродуктивної сфери.",
    highlights: [
      "Консультація гінеколога та онкогінеколога з індивідуальним підходом",
      "Скринінг, рання діагностика та профілактика патологій шийки матки",
      "УЗД органів малого таза та контроль динаміки лікування",
      "Конфіденційність, делікатність і чіткий план подальших кроків",
    ],
    image: "/images/office/ultrasound-cabinet.jpg",
    serviceCategories: ["gynecology"],
    matchingBadges: ["Онкогінекологія"],
    order: 8,
  },
];

export const DIRECTION_BY_SLUG = new Map<string, DirectionConfig>(
  CLINIC_DIRECTIONS.map((d) => [d.slug, d])
);

export const DIRECTION_BY_BADGE = new Map<string, DirectionConfig>(
  CLINIC_DIRECTIONS.map((d) => [d.badge, d])
);

const NON_CLINICAL_BADGES = new Set(["Адміністрація", "Медсестринство"]);

export function getMatchingBadgesForService(
  serviceTitle?: string,
  serviceCategory?: string
): string[] | null {
  const title = (serviceTitle ?? "").trim().toLowerCase();

  if (title.includes("ін'єкц") || title.includes("ін’єкц") || title.includes("injection")) {
    return ["Медсестринство"];
  }
  if (
    title.includes("кардіо") ||
    title.includes("ехо") ||
    title.includes("екг") ||
    title.includes("холтер") ||
    title.includes("серц") ||
    title.includes("echo") ||
    title.includes("ecg") ||
    title.includes("holter") ||
    title.includes("cardio")
  ) {
    return ["Кардіологія"];
  }
  if (
    title.includes("флеболог") ||
    title.includes("судин") ||
    title.includes("вен") ||
    title.includes("артер") ||
    title.includes("vascular") ||
    title.includes("phlebolog")
  ) {
    return ["Судинна хірургія"];
  }
  if (
    title.includes("травматолог") ||
    title.includes("ортопед") ||
    title.includes("суглоб") ||
    title.includes("блокад") ||
    title.includes("joint") ||
    title.includes("traumat")
  ) {
    return ["Травматологія"];
  }
  if (
    title.includes("уролог") ||
    title.includes("нирок") ||
    title.includes("сечов") ||
    title.includes("передміхур") ||
    title.includes("urolog") ||
    title.includes("kidney") ||
    title.includes("prostate")
  ) {
    return ["Урологія"];
  }
  if (
    title.includes("гінеколог") ||
    title.includes("малого таза") ||
    title.includes("gynecol") ||
    title.includes("pelvis")
  ) {
    return ["Онкогінекологія"];
  }
  if (
    title.includes("онколог") ||
    title.includes("дерматоскоп") ||
    title.includes("новоутвор") ||
    title.includes("шкір") ||
    title.includes("oncolog") ||
    title.includes("skin")
  ) {
    return ["Онкологія", "Судинна хірургія"];
  }
  if (title.includes("терапевт") || title.includes("therapist")) {
    return ["Терапія"];
  }
  if (title.includes("невролог") || title.includes("neurolog")) {
    return ["Неврологія"];
  }
  if (title.includes("ендокринолог") || title.includes("endocrin")) {
    return ["Ендокринологія"];
  }
  if (title.includes("щитопод") || title.includes("thyroid")) {
    return ["УЗД діагностика", "Ендокринологія"];
  }
  if (
    title.includes("узд") ||
    title.includes("еластограф") ||
    title.includes("ultrasound") ||
    title.includes("scan")
  ) {
    return ["УЗД діагностика"];
  }

  if (serviceCategory === "ultrasound-diagnostics" || serviceCategory === "ultrasound-general" || serviceCategory === "ultrasound-complex") {
    return ["УЗД діагностика"];
  }
  if (serviceCategory === "vascular" || serviceCategory === "compression") {
    return ["Судинна хірургія"];
  }
  if (serviceCategory === "cardiology") {
    return ["Кардіологія"];
  }
  if (serviceCategory === "traumatology") {
    return ["Травматологія"];
  }
  if (serviceCategory === "gynecology") {
    return ["Онкогінекологія", "УЗД діагностика"];
  }
  if (serviceCategory === "cardiovascular-phlebology") {
    return ["Кардіологія", "Судинна хірургія"];
  }
  return null;
}

export function filterDoctorsForService<T extends { specialtyBadge: string }>(
  doctors: T[],
  serviceTitle?: string,
  serviceCategory?: string
): T[] {
  const clinicalDoctors = doctors.filter((d) => !NON_CLINICAL_BADGES.has(d.specialtyBadge));
  const badges = getMatchingBadgesForService(serviceTitle, serviceCategory);
  if (!badges || badges.length === 0) return clinicalDoctors;

  const allowed = new Set(badges);
  const matched = doctors.filter((d) => allowed.has(d.specialtyBadge));
  return matched.length > 0 ? matched : clinicalDoctors;
}
