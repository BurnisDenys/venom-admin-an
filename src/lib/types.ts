export type FaqItem = {
  question: string;
  answer: string;
};

export type WorkingHour = {
  days: string;
  hours: string;
  note?: string;
};

export type ClinicInfo = {
  name: string;
  shortName: string;
  city: string;
  region: string;
  country: string;
  address: string;
  postalCode: string;
  phone: string;
  phoneHref: string;
  email: string;
  notifyEmail?: string;
  sourceWebsite: string;
  rating: number;
  reviewCount: number;
  ratingUpdatedAt?: string;
  googlePlaceId?: string;
  experienceYears?: number;
  workingHours: WorkingHour[];
  highlights: string[];
  messengers?: {
    telegram?: string;
    viber?: string;
    instagram?: string;
    facebook?: string;
    googleMapsUrl?: string;
  };
  scheduleNotice?: string;
  seoTitle?: string;
  seoDescription?: string;
  seoKeywords?: string;
  seoOgImage?: string;
  seoCanonicalBase?: string;
  seoRobotsIndex?: boolean;
  siteMedia?: SiteMedia;
  homeFaqs?: FaqItem[];
};

export type SiteMedia = {
  homeHero?: string;
  homeCta?: string;
  aboutHero?: string;
  aboutStory?: string;
  aboutCta?: string;
  servicesHero?: string;
  servicesCta?: string;
  doctorsHero?: string;
  doctorsCta?: string;
  doctorProfileCta?: string;
  blogHero?: string;
  blogCta?: string;
  blogPostCta?: string;
  contactHero?: string;
  aboutSpaceSlides?: string[];
  directionImages?: Record<string, string>;
};

export type ServiceCategorySlug =
  | "vascular"
  | "cardiology"
  | "traumatology"
  | "ultrasound-general"
  | "ultrasound-complex"
  | "ultrasound-packages"
  | "consultations"
  | "gynecology"
  | "compression"
  | "cardiovascular-phlebology"
  | "ultrasound-diagnostics"
  | "consultation"
  | "dermatology-procedures";

export type ServiceDetailContent = {
  heroImage?: string;
  heroAlt?: string;
  overviewTitle?: string;
  overviewParagraphs?: string[];
  whatToExpect?: string;
  aftercare?: string;
  details?: string[];
  includedItems?: string[];
  faqs?: FaqItem[];
};

export type ServiceItem = {
  id: string;
  slug: string;
  category: ServiceCategorySlug;
  title: string;
  note: string;
  priceLabel: string;
  durationMin?: number;
  icon:
    | "none"
    | "activity"
    | "heart-pulse"
    | "waves"
    | "clock"
    | "stethoscope"
    | "scan"
    | "shield-check"
    | "bone"
    | "wind"
    | "clipboard-check";
  featured?: boolean;
  active?: boolean;
  prepNote?: string;
  detailContent?: ServiceDetailContent;
};

export type ServiceCategory = {
  slug: ServiceCategorySlug;
  title: string;
  shortTitle: string;
  summary: string;
};

export type Certificate = {
  id: string;
  title: string;
  issuer: string;
  year: number;
  imageUrl: string;
  description?: string;
  isPublic?: boolean;
  sortOrder?: number;
  uploadedAt: string;
};

export type Doctor = {
  id: string;
  slug: string;
  fullName: string;
  shortRole: string;
  focus: string;
  specialtyBadge: string;
  experienceYears: number | null;
  education?: string;
  bio: string;
  reviewNote: string;
  portraitUrl: string | null;
  languages: string[];
  active: boolean;
  certificates: Certificate[];
  updatedAt: string;
};

export type LeadStatus = "new" | "contacted" | "scheduled" | "completed" | "archived";

export type LeadSource =
  | "booking_page"
  | "home_form"
  | "contact_page"
  | "floating_drawer"
  | "manual_admin";

export type LeadMessage = {
  id: string;
  sender: "patient" | "admin" | "auto";
  authorName: string;
  body: string;
  channel: "web" | "email" | "phone" | "messenger" | "note";
  createdAt: string;
};

export type AutoReplySettings = {
  enabled: boolean;
  subject: string;
  message: string;
  sendEmail: boolean;
};

export type SiteEventType = "pageview" | "contact_click" | "cta_click";
export type TrafficSource =
  | "google"
  | "bing"
  | "chatgpt"
  | "perplexity"
  | "claude"
  | "gemini"
  | "instagram"
  | "facebook"
  | "telegram"
  | "viber"
  | "direct"
  | "other";

export type SiteEvent = {
  id: string;
  sessionId: string;
  visitorId: string;
  eventType: SiteEventType;
  path: string;
  referrerSource: TrafficSource;
  city: string;
  country?: string;
  lat?: number;
  lng?: number;
  device?: "mobile" | "desktop";
  label?: string;
  durationSec?: number;
  createdAt: string;
};

export type Lead = {
  id: string;
  fullName: string;
  phone: string;
  email?: string;
  serviceId?: string;
  serviceName?: string;
  doctorId?: string;
  doctorName?: string;
  preferredDate?: string;
  subject?: string;
  message?: string;
  source: LeadSource;
  status: LeadStatus;
  notes: string;
  messages?: LeadMessage[];
  createdAt: string;
  updatedAt: string;
};

export type BlogCategory =
  | "Здоров'я судин"
  | "Кардіологія"
  | "УЗД діагностика"
  | "Поради пацієнтам"
  | "Новини клініки";

export type BlogSection = {
  heading: string;
  body: string;
};

export type BlogPost = {
  id: string;
  slug: string;
  category: BlogCategory;
  tags: string[];
  readTimeMinutes: number;
  readTime: string;
  title: string;
  excerpt: string;
  authorName: string;
  authorRole: string;
  coverImageUrl: string;
  coverImageAlt: string;
  publishedAt: string;
  updatedAt: string;
  published: boolean;
  featured?: boolean;
  tone: "blue" | "navy" | "sky" | "slate";
  sections: BlogSection[];
};

export type NewsletterSubscriber = {
  id: string;
  email: string;
  subscribedAt: string;
};

export type ReviewStatus = "pending" | "approved" | "rejected";
export type ReviewSource = "site_form" | "google_seed" | "manual_admin";

export type PatientReview = {
  id: string;
  authorName: string;
  serviceLabel: string;
  rating: number;
  quote: string;
  status: ReviewStatus;
  source: ReviewSource;
  dateLabel: string;
  avatarBg: string;
  avatarText: string;
  avatarUrl?: string;
  googleMapsUrl?: string;
  verifiedLabel?: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminRole = "super_admin" | "content_manager" | "analyst" | "reception";

export type AdminUser = {
  id: string;
  email: string;
  fullName: string;
  role: AdminRole;
  active: boolean;
  totpEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type AuditLogEntry = {
  id: string;
  userId: string | null;
  userEmail: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown>;
  ipAddress: string | null;
  createdAt: string;
};

export type AppointmentStatus = "scheduled" | "completed" | "cancelled";

export type ExpenseCategory =
  | "materials"
  | "rent"
  | "utilities"
  | "salary"
  | "marketing"
  | "other";

export type CalendarAppointment = {
  id: string;
  patientName: string;
  phone: string;
  email?: string;
  serviceId?: string;
  serviceName: string;
  doctorId?: string;
  doctorName?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationMin: number;
  priceUah: number;
  status: AppointmentStatus;
  manualStatusOverride?: boolean;
  notes?: string;
  leadId?: string;
  googleEventId?: string;
  createdAt: string;
  updatedAt: string;
};

export type MonthlyExpense = {
  id: string;
  month: string; // YYYY-MM
  title: string;
  category: ExpenseCategory;
  amountUah: number;
  date: string; // YYYY-MM-DD
  createdAt: string;
};

export type ClinicStore = {
  version: number;
  clinic: ClinicInfo;
  serviceCategories: ServiceCategory[];
  services: ServiceItem[];
  doctors: Doctor[];
  leads: Lead[];
  blogPosts?: BlogPost[];
  subscribers?: NewsletterSubscriber[];
  reviews?: PatientReview[];
  siteEvents?: SiteEvent[];
  autoReply?: AutoReplySettings;
  appointments?: CalendarAppointment[];
  expenses?: MonthlyExpense[];
};
