import { CLINIC_DIRECTIONS } from "@/lib/directions";
import type { SiteMedia } from "@/lib/types";

export const SITE_MEDIA_DEFAULTS = {
  homeHero: "/images/office/reception-wide.jpg",
  homeCta: "/images/office/diagnostic-room.jpg",
  aboutHero: "/images/office/waiting-hall.jpg",
  aboutStory: "/images/office/ultrasound-room.jpg",
  aboutCta: "/images/office/consultation-ultrasound.jpg",
  servicesHero: "/images/office/ultrasound-room.jpg",
  servicesCta: "/images/office/diagnostic-room.jpg",
  doctorsHero: "/images/office/ultrasound-cabinet.jpg",
  doctorsCta: "/images/office/ultrasound-desk.jpg",
  doctorProfileCta: "/images/office/ultrasound-room.jpg",
  blogHero: "/images/office/reception-desk.jpg",
  blogCta: "/images/office/consultation-ultrasound.jpg",
  blogPostCta: "/images/blog-consultation.jpg",
  contactHero: "/images/office/reception-entrance.jpg",
} as const;

export type SiteMediaPageKey = keyof typeof SITE_MEDIA_DEFAULTS;

export type SiteMediaSlotMeta = {
  key: SiteMediaPageKey;
  group: "Головна" | "Про нас" | "Послуги" | "Лікарі" | "Блог" | "Контакти";
  label: string;
  hint: string;
  defaultUrl: string;
};

export const SITE_MEDIA_SLOTS: SiteMediaSlotMeta[] = [
  {
    key: "homeHero",
    group: "Головна",
    label: "Головний банер (Hero)",
    hint: "Велике фонове фото першого екрану головної сторінки",
    defaultUrl: SITE_MEDIA_DEFAULTS.homeHero,
  },
  {
    key: "homeCta",
    group: "Головна",
    label: "Нижній банер запису (CTA)",
    hint: "Фото праворуч у синьому блоці «Готові подбати про своє здоров'я?»",
    defaultUrl: SITE_MEDIA_DEFAULTS.homeCta,
  },
  {
    key: "aboutHero",
    group: "Про нас",
    label: "Банер сторінки «Про нас»",
    hint: "Фонове фото у шапці сторінки",
    defaultUrl: SITE_MEDIA_DEFAULTS.aboutHero,
  },
  {
    key: "aboutStory",
    group: "Про нас",
    label: "Фото розділу «Наша історія»",
    hint: "Фото клініки або обладнання поруч з текстом про центр",
    defaultUrl: SITE_MEDIA_DEFAULTS.aboutStory,
  },
  {
    key: "aboutCta",
    group: "Про нас",
    label: "Нижній банер «Про нас»",
    hint: "Фото у синьому блоці запису внизу сторінки",
    defaultUrl: SITE_MEDIA_DEFAULTS.aboutCta,
  },
  {
    key: "servicesHero",
    group: "Послуги",
    label: "Банер сторінки «Послуги»",
    hint: "Фонове фото у шапці сторінки послуг",
    defaultUrl: SITE_MEDIA_DEFAULTS.servicesHero,
  },
  {
    key: "servicesCta",
    group: "Послуги",
    label: "Нижній банер «Послуги»",
    hint: "Фото у синьому блоці внизу сторінки послуг",
    defaultUrl: SITE_MEDIA_DEFAULTS.servicesCta,
  },
  {
    key: "doctorsHero",
    group: "Лікарі",
    label: "Банер сторінки «Команда»",
    hint: "Фонове фото у шапці сторінки лікарів",
    defaultUrl: SITE_MEDIA_DEFAULTS.doctorsHero,
  },
  {
    key: "doctorsCta",
    group: "Лікарі",
    label: "Нижній банер «Команда»",
    hint: "Фото у синьому блоці внизу сторінки лікарів",
    defaultUrl: SITE_MEDIA_DEFAULTS.doctorsCta,
  },
  {
    key: "doctorProfileCta",
    group: "Лікарі",
    label: "Нижній банер профілю лікаря",
    hint: "Фото у синьому блоці внизу сторінки окремого лікаря",
    defaultUrl: SITE_MEDIA_DEFAULTS.doctorProfileCta,
  },
  {
    key: "blogHero",
    group: "Блог",
    label: "Банер сторінки «Блог»",
    hint: "Фонове фото у шапці блогу",
    defaultUrl: SITE_MEDIA_DEFAULTS.blogHero,
  },
  {
    key: "blogCta",
    group: "Блог",
    label: "Нижній банер «Блог»",
    hint: "Фото у синьому блоці внизу сторінки блогу",
    defaultUrl: SITE_MEDIA_DEFAULTS.blogCta,
  },
  {
    key: "blogPostCta",
    group: "Блог",
    label: "Нижній банер статті блогу",
    hint: "Фото у синьому блоці внизу окремої статті",
    defaultUrl: SITE_MEDIA_DEFAULTS.blogPostCta,
  },
  {
    key: "contactHero",
    group: "Контакти",
    label: "Банер сторінки «Контакти»",
    hint: "Фонове фото у шапці сторінки контактів",
    defaultUrl: SITE_MEDIA_DEFAULTS.contactHero,
  },
];

export const DEFAULT_ABOUT_SPACE_SLIDES: string[] = [
  "/images/clinic/ultrasound-siemens.jpg",
  "/images/clinic/diagnostic-room.jpg",
  "/images/clinic/siemens-closeup.jpg",
  "/images/clinic/reception-wide.jpg",
  "/images/clinic/exterior.jpg",
];

export type ResolvedSiteMedia = Record<SiteMediaPageKey, string> & {
  aboutSpaceSlides: string[];
  directionImages: Record<string, string>;
};

export function resolveSiteMedia(siteMedia?: SiteMedia | null): ResolvedSiteMedia {
  const directionImages: Record<string, string> = {};
  for (const dir of CLINIC_DIRECTIONS) {
    const custom = siteMedia?.directionImages?.[dir.slug]?.trim();
    directionImages[dir.slug] = custom || dir.image;
  }

  const customSlides = (siteMedia?.aboutSpaceSlides ?? [])
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    homeHero: siteMedia?.homeHero?.trim() || SITE_MEDIA_DEFAULTS.homeHero,
    homeCta: siteMedia?.homeCta?.trim() || SITE_MEDIA_DEFAULTS.homeCta,
    aboutHero: siteMedia?.aboutHero?.trim() || SITE_MEDIA_DEFAULTS.aboutHero,
    aboutStory: siteMedia?.aboutStory?.trim() || SITE_MEDIA_DEFAULTS.aboutStory,
    aboutCta: siteMedia?.aboutCta?.trim() || SITE_MEDIA_DEFAULTS.aboutCta,
    servicesHero: siteMedia?.servicesHero?.trim() || SITE_MEDIA_DEFAULTS.servicesHero,
    servicesCta: siteMedia?.servicesCta?.trim() || SITE_MEDIA_DEFAULTS.servicesCta,
    doctorsHero: siteMedia?.doctorsHero?.trim() || SITE_MEDIA_DEFAULTS.doctorsHero,
    doctorsCta: siteMedia?.doctorsCta?.trim() || SITE_MEDIA_DEFAULTS.doctorsCta,
    doctorProfileCta:
      siteMedia?.doctorProfileCta?.trim() || SITE_MEDIA_DEFAULTS.doctorProfileCta,
    blogHero: siteMedia?.blogHero?.trim() || SITE_MEDIA_DEFAULTS.blogHero,
    blogCta: siteMedia?.blogCta?.trim() || SITE_MEDIA_DEFAULTS.blogCta,
    blogPostCta: siteMedia?.blogPostCta?.trim() || SITE_MEDIA_DEFAULTS.blogPostCta,
    contactHero: siteMedia?.contactHero?.trim() || SITE_MEDIA_DEFAULTS.contactHero,
    aboutSpaceSlides: customSlides.length > 0 ? customSlides : DEFAULT_ABOUT_SPACE_SLIDES,
    directionImages,
  };
}
