import { z } from "zod";

export const leadSourceSchema = z.enum([
  "booking_page",
  "home_form",
  "contact_page",
  "floating_drawer",
  "manual_admin",
]);

export const leadStatusSchema = z.enum([
  "new",
  "contacted",
  "scheduled",
  "completed",
  "archived",
]);

export const createLeadSchema = z
  .object({
    fullName: z.string().trim().max(120).optional().or(z.literal("")),
    phone: z.string().trim().max(40).optional().or(z.literal("")),
    email: z
      .string()
      .trim()
      .email("Введіть коректну електронну пошту.")
      .max(160)
      .optional()
      .or(z.literal("")),
    serviceId: z.string().trim().max(120).optional().or(z.literal("")),
    doctorId: z.string().trim().max(120).optional().or(z.literal("")),
    preferredDate: z.string().trim().max(40).optional().or(z.literal("")),
    subject: z.string().trim().max(140).optional().or(z.literal("")),
    message: z.string().trim().max(1500).optional().or(z.literal("")),
    source: leadSourceSchema.default("booking_page"),
    website: z.string().max(200).optional(), // Honeypot field
  })
  .superRefine((data, ctx) => {
    if (data.source === "floating_drawer") {
      if (!data.message || data.message.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["message"],
          message: "Напишіть повідомлення.",
        });
      }
      return;
    }
    if (!data.fullName || data.fullName.trim().length < 2) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["fullName"],
        message: "Введіть ваше повне ім'я.",
      });
    }
    if (
      !data.phone ||
      data.phone.trim().length < 6 ||
      !/^[+0-9()\-\s]+$/.test(data.phone.trim())
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["phone"],
        message: "Введіть коректний номер телефону.",
      });
    }
  });

export const updateLeadSchema = z.object({
  status: leadStatusSchema.optional(),
  notes: z.string().max(2000).optional(),
});

export const createDoctorSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(140),
  shortRole: z.string().trim().min(2, "Role is required.").max(120),
  focus: z.string().trim().min(2, "Clinical focus is required.").max(240),
  specialtyBadge: z.string().trim().min(2, "Badge label is required.").max(40),
  experienceYears: z
    .union([z.number().int().min(0).max(70), z.null()])
    .optional()
    .default(null),
  education: z.string().trim().max(1000).optional().default(""),
  bio: z.string().trim().max(2000).optional().default(""),
  reviewNote: z.string().trim().max(400).optional().default(""),
  portraitUrl: z.string().trim().max(400).nullable().optional(),
  languages: z.array(z.string().trim().min(1).max(40)).max(8).optional(),
  active: z.boolean().optional().default(true),
});

export const updateDoctorSchema = createDoctorSchema.partial();

export const certificateMetaSchema = z.object({
  title: z.string().trim().min(2, "Certificate title is required.").max(160),
  issuer: z.string().trim().min(2, "Issuer is required.").max(160),
  year: z.coerce.number().int().min(1960).max(new Date().getFullYear() + 1),
  description: z.string().trim().max(600).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Введіть коректну електронну пошту."),
  password: z.string().min(1, "Введіть пароль."),
});

export const blogCategorySchema = z.enum([
  "Здоров'я судин",
  "Кардіологія",
  "УЗД діагностика",
  "Поради пацієнтам",
  "Новини клініки",
]);

export const blogSectionSchema = z.object({
  heading: z.string().trim().min(2, "Заголовок розділу обов'язковий.").max(180),
  body: z.string().trim().min(10, "Текст розділу занадто короткий.").max(5000),
});

export const createBlogPostSchema = z.object({
  title: z.string().trim().min(4, "Заголовок статті обов'язковий.").max(180),
  slug: z.string().trim().max(180).optional(),
  category: blogCategorySchema,
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  excerpt: z.string().trim().min(10, "Додайте короткий опис статті.").max(400),
  authorName: z.string().trim().min(2, "Вкажіть автора.").max(120),
  authorRole: z.string().trim().min(2, "Вкажіть роль або спеціалізацію.").max(120),
  coverImageUrl: z.string().trim().max(500).optional(),
  coverImageAlt: z.string().trim().max(240).optional(),
  publishedAt: z.string().trim().max(60).optional(),
  published: z.boolean().optional().default(true),
  featured: z.boolean().optional().default(false),
  tone: z.enum(["blue", "navy", "sky", "slate"]).optional().default("blue"),
  sections: z.array(blogSectionSchema).min(1, "Додайте принаймні один розділ статті.").max(20),
});

export const updateBlogPostSchema = createBlogPostSchema.partial();

export const newsletterSchema = z.object({
  email: z.string().trim().email("Введіть коректну електронну пошту.").max(160),
});

export const adminRoleSchema = z.enum([
  "super_admin",
  "content_manager",
  "analyst",
  "reception",
]);

export const createUserSchema = z.object({
  email: z.string().trim().email("Введіть коректну електронну пошту.").max(160),
  fullName: z.string().trim().min(2, "Введіть ПІБ користувача.").max(120),
  password: z.string().min(8, "Пароль має містити щонайменше 8 символів.").max(128),
  role: adminRoleSchema,
  active: z.boolean().optional().default(true),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2, "Введіть ПІБ користувача.").max(120).optional(),
  role: adminRoleSchema.optional(),
  active: z.boolean().optional(),
  password: z.string().min(8, "Пароль має містити щонайменше 8 символів.").max(128).optional(),
  reset2fa: z.boolean().optional(),
});

export const verify2faSchema = z.object({
  challengeToken: z.string().min(10, "Некоректний токен перевірки."),
  code: z
    .string()
    .trim()
    .refine(
      (val) => /^\d{6}$/.test(val) || /^[A-Za-z0-9]{4}-?[A-Za-z0-9]{4}$/.test(val),
      "Введіть 6-значний код або 8-символьний резервний код."
    ),
});

export const totpCodeSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Введіть 6-значний код із додатку автентифікації."),
});

export const serviceCategorySlugSchema = z.enum([
  "vascular",
  "cardiology",
  "traumatology",
  "ultrasound-general",
  "ultrasound-complex",
  "ultrasound-packages",
  "consultations",
  "gynecology",
  "compression",
  "cardiovascular-phlebology",
  "ultrasound-diagnostics",
  "consultation",
  "dermatology-procedures",
]);

export const serviceIconSchema = z.enum([
  "none",
  "activity",
  "heart-pulse",
  "waves",
  "clock",
  "stethoscope",
  "scan",
  "shield-check",
  "bone",
  "wind",
  "clipboard-check",
]);

export const serviceDetailContentSchema = z.object({
  heroImage: z.string().trim().max(500).optional().or(z.literal("")),
  heroAlt: z.string().trim().max(240).optional().or(z.literal("")),
  overviewTitle: z.string().trim().max(220).optional().or(z.literal("")),
  overviewParagraphs: z.array(z.string().trim().min(1).max(2000)).max(10).optional(),
  whatToExpect: z.string().trim().max(2000).optional().or(z.literal("")),
  aftercare: z.string().trim().max(2000).optional().or(z.literal("")),
  details: z.array(z.string().trim().min(1).max(300)).max(10).optional(),
  includedItems: z.array(z.string().trim().min(1).max(300)).max(12).optional(),
  faqs: z
    .array(
      z.object({
        question: z.string().trim().min(1).max(300),
        answer: z.string().trim().min(1).max(2000),
      })
    )
    .max(15)
    .optional(),
});

export const createServiceSchema = z.object({
  title: z.string().trim().min(2, "Назва послуги обов'язкова.").max(180),
  slug: z.string().trim().max(180).optional(),
  category: serviceCategorySlugSchema,
  note: z.string().trim().min(2, "Додайте опис послуги.").max(500),
  priceLabel: z.string().trim().min(1, "Вкажіть ціну.").max(80),
  durationMin: z.coerce.number().int().min(5).max(300).optional(),
  icon: serviceIconSchema.optional().default("stethoscope"),
  featured: z.boolean().optional().default(false),
  active: z.boolean().optional().default(true),
  prepNote: z.string().trim().max(500).optional().or(z.literal("")),
  detailContent: serviceDetailContentSchema.optional(),
});

export const updateServiceSchema = createServiceSchema.partial();

export const updateClinicSchema = z.object({
  name: z.string().trim().min(2).max(160).optional(),
  shortName: z.string().trim().min(2).max(60).optional(),
  address: z.string().trim().min(4).max(200).optional(),
  phone: z.string().trim().min(6).max(40).optional(),
  phoneHref: z.string().trim().min(6).max(50).optional(),
  email: z.string().trim().email().max(160).optional(),
  notifyEmail: z.string().trim().email().max(160).optional().or(z.literal("")),
  rating: z.coerce.number().min(1).max(5).optional(),
  reviewCount: z.coerce.number().int().min(0).max(100000).optional(),
  googlePlaceId: z.string().trim().max(200).optional().or(z.literal("")),
  experienceYears: z.coerce.number().int().min(1).max(100).optional(),
  workingHours: z
    .array(
      z.object({
        days: z.string().trim().min(1).max(60),
        hours: z.string().trim().min(1).max(60),
        note: z.string().trim().max(100).optional(),
      })
    )
    .max(7)
    .optional(),
  messengers: z
    .object({
      telegram: z.string().trim().max(200).optional().or(z.literal("")),
      viber: z.string().trim().max(200).optional().or(z.literal("")),
      instagram: z.string().trim().max(200).optional().or(z.literal("")),
      facebook: z.string().trim().max(200).optional().or(z.literal("")),
      googleMapsUrl: z.string().trim().max(400).optional().or(z.literal("")),
    })
    .optional(),
  scheduleNotice: z.string().trim().max(300).optional().or(z.literal("")),
  seoTitle: z.string().trim().max(180).optional().or(z.literal("")),
  seoDescription: z.string().trim().max(320).optional().or(z.literal("")),
  seoKeywords: z.string().trim().max(350).optional().or(z.literal("")),
  seoOgImage: z.string().trim().max(300).optional().or(z.literal("")),
  seoCanonicalBase: z.string().trim().max(200).optional().or(z.literal("")),
  seoRobotsIndex: z.boolean().optional(),
  siteMedia: z
    .object({
      homeHero: z.string().trim().max(500).optional().or(z.literal("")),
      homeCta: z.string().trim().max(500).optional().or(z.literal("")),
      aboutHero: z.string().trim().max(500).optional().or(z.literal("")),
      aboutStory: z.string().trim().max(500).optional().or(z.literal("")),
      aboutCta: z.string().trim().max(500).optional().or(z.literal("")),
      servicesHero: z.string().trim().max(500).optional().or(z.literal("")),
      servicesCta: z.string().trim().max(500).optional().or(z.literal("")),
      doctorsHero: z.string().trim().max(500).optional().or(z.literal("")),
      doctorsCta: z.string().trim().max(500).optional().or(z.literal("")),
      doctorProfileCta: z.string().trim().max(500).optional().or(z.literal("")),
      blogHero: z.string().trim().max(500).optional().or(z.literal("")),
      blogCta: z.string().trim().max(500).optional().or(z.literal("")),
      blogPostCta: z.string().trim().max(500).optional().or(z.literal("")),
      contactHero: z.string().trim().max(500).optional().or(z.literal("")),
      aboutSpaceSlides: z.array(z.string().trim().max(500)).max(20).optional(),
      directionImages: z.record(z.string().trim().max(120), z.string().trim().max(500)).optional(),
    })
    .optional(),
  homeFaqs: z
    .array(
      z.object({
        question: z.string().trim().min(2).max(240),
        answer: z.string().trim().min(2).max(1200),
      })
    )
    .max(30)
    .optional(),
});

export const reviewStatusSchema = z.enum(["pending", "approved", "rejected"]);
export const reviewSourceSchema = z.enum(["site_form", "google_seed", "manual_admin"]);

export const createReviewSchema = z.object({
  authorName: z
    .string()
    .trim()
    .min(2, "Введіть ваше ім'я (мінімум 2 символи).")
    .max(80, "Ім'я занадто довге."),
  serviceLabel: z
    .string()
    .trim()
    .max(100, "Назва послуги занадто довга.")
    .optional()
    .or(z.literal("")),
  rating: z.coerce
    .number()
    .int()
    .min(1, "Оберіть оцінку від 1 до 5.")
    .max(5, "Оцінка не може перевищувати 5."),
  quote: z
    .string()
    .trim()
    .min(5, "Напишіть короткий відгук (мінімум 5 символів).")
    .max(1000, "Відгук занадто довгий."),
  website: z.string().max(200).optional(), // Honeypot field
});

export const adminCreateReviewSchema = createReviewSchema.extend({
  status: reviewStatusSchema.optional().default("approved"),
  source: reviewSourceSchema.optional().default("manual_admin"),
  googleMapsUrl: z.string().trim().max(500).optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  avatarBg: z.string().trim().max(40).optional().or(z.literal("")),
});

export const updateReviewSchema = z.object({
  status: reviewStatusSchema.optional(),
  authorName: z.string().trim().min(2).max(80).optional(),
  serviceLabel: z.string().trim().max(100).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  quote: z.string().trim().min(5).max(1000).optional(),
  googleMapsUrl: z.string().trim().max(500).optional().or(z.literal("")),
  avatarUrl: z.string().trim().max(1000).optional().or(z.literal("")),
  avatarBg: z.string().trim().max(40).optional().or(z.literal("")),
  source: reviewSourceSchema.optional(),
});
