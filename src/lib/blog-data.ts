import type { BlogCategory, BlogPost, BlogSection } from "@/lib/types";

export type { BlogCategory, BlogPost, BlogSection };

export const BLOG_ALL_CATEGORY = "Усі статті" as const;

export const BLOG_CATEGORIES: Array<typeof BLOG_ALL_CATEGORY | BlogCategory> = [
  BLOG_ALL_CATEGORY,
  "Здоров'я судин",
  "Кардіологія",
  "УЗД діагностика",
  "Поради пацієнтам",
  "Новини клініки",
];

export const BLOG_CATEGORY_VALUES: BlogCategory[] = [
  "Здоров'я судин",
  "Кардіологія",
  "УЗД діагностика",
  "Поради пацієнтам",
  "Новини клініки",
];

const MONTHS_UK_SHORT = [
  "січ",
  "лют",
  "бер",
  "кві",
  "тра",
  "чер",
  "лип",
  "сер",
  "вер",
  "жов",
  "лис",
  "гру",
];

const MONTHS_UK_FULL = [
  "січня",
  "лютого",
  "березня",
  "квітня",
  "травня",
  "червня",
  "липня",
  "серпня",
  "вересня",
  "жовтня",
  "листопада",
  "грудня",
];

export function formatBlogDateUk(isoOrLabel: string, full = false): string {
  const date = new Date(isoOrLabel);
  if (Number.isNaN(date.getTime())) return isoOrLabel;
  const day = date.getUTCDate();
  const month = full ? MONTHS_UK_FULL[date.getUTCMonth()] : MONTHS_UK_SHORT[date.getUTCMonth()];
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function estimateReadTimeMinutes(sections: BlogSection[], excerpt = ""): number {
  const text = [excerpt, ...sections.flatMap((s) => [s.heading, s.body])].join(" ");
  const words = text
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(2, Math.min(15, Math.ceil(words / 110)));
}

export function formatReadTimeUk(minutes: number): string {
  return `${minutes} хв читання`;
}

/**
 * Basic content recommendation engine: scores other published posts
 * by shared category, overlapping tags, author, featured flag, and recency.
 */
export function getRecommendedBlogPosts(
  current: BlogPost,
  allPosts: BlogPost[],
  limit = 3
): BlogPost[] {
  const currentTags = new Set(current.tags.map((t) => t.trim().toLowerCase()));

  return allPosts
    .filter((post) => post.published && post.slug !== current.slug)
    .map((post) => {
      let score = 0;
      if (post.category === current.category) score += 5;
      if (post.authorName === current.authorName) score += 1;
      if (post.featured) score += 1;
      for (const tag of post.tags) {
        if (currentTags.has(tag.trim().toLowerCase())) score += 2;
      }
      return { post, score };
    })
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.post.publishedAt.localeCompare(a.post.publishedAt);
    })
    .slice(0, limit)
    .map((item) => item.post);
}

/**
 * Starter Ukrainian blog posts aligned with VenOM Medical Center in Drohobych.
 * Editable via /admin/blog and served dynamically via /api/blog.
 */
export function createDefaultBlogPosts(): BlogPost[] {
  return [
    {
      id: "post-vascular-ultrasound",
      slug: "when-to-book-vascular-ultrasound",
      category: "Здоров'я судин",
      tags: ["узд", "судини", "флебологія", "доплер", "профілактика"],
      readTimeMinutes: 4,
      readTime: "4 хв читання",
      title: "Коли варто записатися на УЗД судин?",
      excerpt:
        "Важкість у ногах, вечірні набряки чи помітні судинні сіточки — привід перевірити кровообіг вчасно.",
      authorName: "Мокринський О. Є.",
      authorRole: "Лікар УЗД судин · Флеболог",
      coverImageUrl: "/images/vascular-doppler.jpg",
      coverImageAlt: "Проведення ультразвукової доплерографії судин",
      publishedAt: "2026-11-18T09:00:00.000Z",
      updatedAt: "2026-11-18T09:00:00.000Z",
      published: true,
      featured: true,
      tone: "blue",
      sections: [
        {
          heading: "На які симптоми звернути увагу",
          body: "Відчуття втоми й важкості у ногах наприкінці дня, набряки, судоми, оніміння або судинні зірочки можуть свідчити про початкові зміни у венах чи артеріях. Безболісна доплерографія дозволяє побачити кровотік у реальному часі.",
        },
        {
          heading: "Як проходить обстеження",
          body: "Лікар наносить теплий гель і досліджує глибокі та поверхневі судини за допомогою датчика високої роздільної здатності. Процедура триває близько 30 хвилин і не потребує відновлення.",
        },
        {
          heading: "Консультація одразу після УЗД",
          body: "У медичному центрі ВенОм ви отримуєте висновок і спокійне, зрозуміле пояснення спеціаліста одразу після сканування — без очікування між візитами.",
        },
      ],
    },
    {
      id: "post-saturday-hours",
      slug: "saturday-hours-drohobych",
      category: "Новини клініки",
      tags: ["новини", "графік", "дрогобич", "запис"],
      readTimeMinutes: 3,
      readTime: "3 хв читання",
      title: "Зручний прийом у суботу в Дрогобичі",
      excerpt:
        "Пройти УЗД, ЕКГ чи консультацію спеціаліста можна і у вихідний день за попереднім записом.",
      authorName: "Команда VenOM",
      authorRole: "Медичний центр · Дрогобич",
      coverImageUrl: "/images/clinic-interior.jpg",
      coverImageAlt: "Світлий сучасний кабінет медичного центру ВенОм у Дрогобичі",
      publishedAt: "2026-11-10T09:00:00.000Z",
      updatedAt: "2026-11-10T09:00:00.000Z",
      published: true,
      featured: false,
      tone: "sky",
      sections: [
        {
          heading: "Менше поспіху у робочі дні",
          body: "Щоб зробити планову діагностику зручною для кожного, медичний центр ВенОм приймає пацієнтів і в суботу з 09:00 до 14:00. Це особливо комфортно для родин та тих, хто працює у будні.",
        },
        {
          heading: "Доступні обстеження",
          body: "У суботні години доступні основні види УЗД, доплерографія судин, ЕКГ та консультації за попереднім погодженням з адміністратором.",
        },
        {
          heading: "Як забронювати час",
          body: "Залиште заявку онлайн на сайті або зателефонуйте за номером +38 067 804 94 95 — ми підберемо зручний слот без черг.",
        },
      ],
    },
    {
      id: "post-post-scan-consultation",
      slug: "benefits-of-post-scan-consultation",
      category: "Поради пацієнтам",
      tags: ["консультація", "діагностика", "поради", "узд"],
      readTimeMinutes: 3,
      readTime: "3 хв читання",
      title: "Чому важлива консультація одразу після УЗД",
      excerpt:
        "Зрозуміле пояснення результатів у той самий день зменшує хвилювання та економить час.",
      authorName: "Мокринський О. Є.",
      authorRole: "Лікар УЗД судин · Флеболог",
      coverImageUrl: "/images/blog-consultation.jpg",
      coverImageAlt: "Лікар пояснює пацієнтці результати обстеження на планшеті",
      publishedAt: "2026-11-04T09:00:00.000Z",
      updatedAt: "2026-11-04T09:00:00.000Z",
      published: true,
      featured: false,
      tone: "slate",
      sections: [
        {
          heading: "Без зайвої паузи між обстеженням і діями",
          body: "Очікування кілька днів лише заради розшифрування протоколу додає непотрібного стресу. Розмова зі спеціалістом одразу після сканування дає ясність тут і зараз.",
        },
        {
          heading: "Питання в контексті вашого стану",
          body: "Ви можете одразу запитати про профілактику, фізичні навантаження або потребу в подальших аналізах, поки результати перед очима.",
        },
      ],
    },
    {
      id: "post-ecg-echo-holter",
      slug: "ecg-vs-echo-vs-holter",
      category: "Кардіологія",
      tags: ["серце", "екг", "ехокг", "холтер", "кардіологія"],
      readTimeMinutes: 5,
      readTime: "5 хв читання",
      title: "ЕКГ, ЕхоКГ чи Холтер: яке обстеження обрати?",
      excerpt:
        "Короткий гід: що саме показує кожна перевірка серця і коли їх варто поєднувати.",
      authorName: "Трефаненко Л. Л.",
      authorRole: "Лікар-кардіолог",
      coverImageUrl: "/images/cardiology-ecg.jpg",
      coverImageAlt: "Монітор ЕКГ та стетоскоп у кабінеті кардіолога",
      publishedAt: "2026-10-28T09:00:00.000Z",
      updatedAt: "2026-10-28T09:00:00.000Z",
      published: true,
      featured: false,
      tone: "navy",
      sections: [
        {
          heading: "Електрокардіограма (ЕКГ)",
          body: "Записує електричний ритм серця за кілька хвилин. Оптимально для швидкої базової перевірки, профілактичного огляду чи скарг на дискомфорт у грудях.",
        },
        {
          heading: "Ехокардіографія (УЗД серця)",
          body: "Показує структуру камер, товщину стінок і роботу клапанів без променевого навантаження.",
        },
        {
          heading: "Холтер-моніторинг на 24 години",
          body: "Допомагає зафіксувати епізодичні перебої або зміни ритму, які не завжди проявляються під час короткого візиту.",
        },
      ],
    },
    {
      id: "post-holter-daily-life",
      slug: "holter-monitoring-guide",
      category: "Кардіологія",
      tags: ["холтер", "ритм", "серце", "поради"],
      readTimeMinutes: 4,
      readTime: "4 хв читання",
      title: "Холтерівське моніторування: як проходить доба",
      excerpt:
        "Компактний реєстратор не заважає звичному життю — ось кілька простих порад для точного запису.",
      authorName: "Трефаненко Л. Л.",
      authorRole: "Лікар-кардіолог",
      coverImageUrl: "/images/blog-holter.jpg",
      coverImageAlt: "Компактний пристрій холтерівського моніторування та стетоскоп",
      publishedAt: "2026-10-16T09:00:00.000Z",
      updatedAt: "2026-10-16T09:00:00.000Z",
      published: true,
      featured: false,
      tone: "navy",
      sections: [
        {
          heading: "Зручно та безшумно",
          body: "Прилад важить зовсім небагато й кріпиться під вільним бавовняним одягом. Ви живете у своєму звичайному ритмі, а апарат фіксує роботу серця безперервно.",
        },
        {
          heading: "Короткий щоденник самопочуття",
          body: "Записуйте час сну, прогулянок і моментів, коли відчували серцебиття або запаморочення — це допомагає лікарю точніше зіставити симптоми із записом.",
        },
      ],
    },
    {
      id: "post-ultrasound-prep",
      slug: "how-to-prepare-for-ultrasound",
      category: "УЗД діагностика",
      tags: ["узд", "підготовка", "черевна порожнина", "щитоподібна"],
      readTimeMinutes: 3,
      readTime: "3 хв читання",
      title: "Як підготуватися до діагностичного УЗД",
      excerpt:
        "Прості кроки перед обстеженням черевної порожнини, щитоподібної залози, суглобів або легень.",
      authorName: "Андрусів О. В.",
      authorRole: "Лікар ультразвукової діагностики",
      coverImageUrl: "/images/blog-ultrasound-prep.jpg",
      coverImageAlt: "Підготовлений кабінет для ультразвукового обстеження",
      publishedAt: "2026-10-08T09:00:00.000Z",
      updatedAt: "2026-10-08T09:00:00.000Z",
      published: true,
      featured: false,
      tone: "sky",
      sections: [
        {
          heading: "УЗД черевної порожнини",
          body: "За можливості утримайтеся від щільної їжі за 6–8 годин до візиту — це покращує чіткість візуалізації. Чисту негазовану воду можна пити, якщо лікар не порадив інакше.",
        },
        {
          heading: "Щитоподібна залоза, суглоби та легені",
          body: "Спеціальна дієта чи голодування не потрібні. Одягніть зручний вільний одяг для легкого доступу до ділянки сканування.",
        },
        {
          heading: "Візьміть попередні результати",
          body: "Попередні висновки УЗД чи аналізи допоможуть лікарю оцінити динаміку змін максимально точно.",
        },
      ],
    },
  ];
}

// Legacy static helpers kept minimal in case any script imports them.
export const BLOG_POSTS: BlogPost[] = createDefaultBlogPosts();

export function getBlogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((post) => post.slug === slug);
}
