import { randomUUID } from "crypto";
import { mkdir, readFile, rename, stat, writeFile } from "fs/promises";
import path from "path";
import {
  createDefaultBlogPosts,
  estimateReadTimeMinutes,
  formatReadTimeUk,
  getRecommendedBlogPosts,
} from "@/lib/blog-data";
import { createSeedStore } from "@/lib/clinic-seed-data";
import { GOOGLE_REVIEWS_UK } from "@/lib/home-uk";
import type {
  BlogCategory,
  BlogPost,
  BlogSection,
  Certificate,
  ClinicInfo,
  ClinicStore,
  Doctor,
  Lead,
  LeadSource,
  LeadStatus,
  NewsletterSubscriber,
  PatientReview,
  ReviewSource,
  ReviewStatus,
  ServiceCategory,
  ServiceItem,
} from "@/lib/types";
import { slugify } from "@/lib/utils";

export type CreateLeadInput = {
  fullName: string;
  phone: string;
  email?: string;
  serviceId?: string;
  doctorId?: string;
  preferredDate?: string;
  subject?: string;
  message?: string;
  source: LeadSource;
};

export type UpdateLeadInput = {
  status?: LeadStatus;
  notes?: string;
  phone?: string;
  email?: string;
  fullName?: string;
};

export type ReviewFilterOptions = {
  status?: ReviewStatus;
  rating?: number;
  source?: ReviewSource;
  query?: string;
};

export type CreateReviewInput = {
  authorName: string;
  serviceLabel?: string;
  rating: number;
  quote: string;
  status?: ReviewStatus;
  source?: ReviewSource;
  dateLabel?: string;
  googleMapsUrl?: string;
  avatarUrl?: string;
  avatarBg?: string;
};

export type UpdateReviewInput = {
  status?: ReviewStatus;
  authorName?: string;
  serviceLabel?: string;
  rating?: number;
  quote?: string;
  dateLabel?: string;
  googleMapsUrl?: string;
  avatarUrl?: string;
  avatarBg?: string;
  source?: ReviewSource;
};

export type CreateDoctorInput = {
  fullName: string;
  shortRole: string;
  focus: string;
  specialtyBadge: string;
  experienceYears: number | null;
  education?: string;
  bio: string;
  reviewNote: string;
  portraitUrl?: string | null;
  languages?: string[];
  active?: boolean;
};

export type UpdateDoctorInput = Partial<CreateDoctorInput>;

export type AddCertificateInput = {
  title: string;
  issuer: string;
  year: number;
  imageUrl: string;
  description?: string;
};

export type CreateBlogPostInput = {
  title: string;
  slug?: string;
  category: BlogCategory;
  tags?: string[];
  excerpt: string;
  authorName: string;
  authorRole: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  publishedAt?: string;
  published?: boolean;
  featured?: boolean;
  tone?: BlogPost["tone"];
  sections: BlogSection[];
};

export type UpdateBlogPostInput = Partial<CreateBlogPostInput>;

export type CreateServiceInput = {
  title: string;
  slug?: string;
  category: ServiceItem["category"];
  note: string;
  priceLabel: string;
  durationMin?: number;
  icon?: ServiceItem["icon"];
  featured?: boolean;
  active?: boolean;
  prepNote?: string;
  detailContent?: ServiceItem["detailContent"];
};

export type UpdateServiceInput = Partial<CreateServiceInput>;

export type UpdateCertificateInput = {
  title?: string;
  issuer?: string;
  year?: number;
  description?: string;
  isPublic?: boolean;
  sortOrder?: number;
};

export type UpdateClinicInput = Partial<
  Pick<
    ClinicInfo,
    | "name"
    | "shortName"
    | "address"
    | "phone"
    | "phoneHref"
    | "email"
    | "notifyEmail"
    | "rating"
    | "reviewCount"
    | "ratingUpdatedAt"
    | "googlePlaceId"
    | "experienceYears"
    | "workingHours"
    | "messengers"
    | "scheduleNotice"
    | "seoTitle"
    | "seoDescription"
    | "seoKeywords"
    | "seoOgImage"
    | "seoCanonicalBase"
    | "seoRobotsIndex"
    | "siteMedia"
    | "homeFaqs"
  >
>;

export type AnalyticsPeriodDays = 7 | 14 | 30;

export type AnalyticsSummary = {
  periodDays: AnalyticsPeriodDays;
  totalLeads: number;
  newLeads: number;
  scheduledLeads: number;
  completedLeads: number;
  conversionRate: number;
  activeDoctors: number;
  totalCertificates: number;
  byStatus: Array<{ status: LeadStatus; count: number }>;
  bySource: Array<{ source: LeadSource; count: number }>;
  byService: Array<{ label: string; count: number }>;
  last14Days: Array<{ date: string; label: string; count: number }>;
};

export interface ClinicRepository {
  getClinic(): Promise<ClinicInfo>;
  updateClinic(input: UpdateClinicInput): Promise<ClinicInfo>;
  getServices(): Promise<{ categories: ServiceCategory[]; services: ServiceItem[] }>;
  createService(input: CreateServiceInput): Promise<ServiceItem>;
  updateService(id: string, input: UpdateServiceInput): Promise<ServiceItem | null>;
  deleteService(id: string): Promise<ServiceItem | null>;
  listDoctors(options?: { includeInactive?: boolean }): Promise<Doctor[]>;
  getDoctorBySlug(slug: string): Promise<Doctor | null>;
  getDoctorById(id: string): Promise<Doctor | null>;
  createDoctor(input: CreateDoctorInput): Promise<Doctor>;
  updateDoctor(id: string, input: UpdateDoctorInput): Promise<Doctor | null>;
  deleteDoctor(id: string): Promise<Doctor | null>;
  addCertificate(doctorId: string, input: AddCertificateInput): Promise<Certificate | null>;
  updateCertificate(
    doctorId: string,
    certificateId: string,
    input: UpdateCertificateInput
  ): Promise<Certificate | null>;
  deleteCertificate(doctorId: string, certificateId: string): Promise<Certificate | null>;
  listLeads(options?: { status?: LeadStatus; source?: LeadSource; query?: string }): Promise<Lead[]>;
  getLeadById(id: string): Promise<Lead | null>;
  createLead(input: CreateLeadInput): Promise<Lead>;
  updateLead(id: string, input: UpdateLeadInput): Promise<Lead | null>;
  deleteLead(id: string): Promise<boolean>;
  listBlogPosts(options?: {
    publishedOnly?: boolean;
    category?: BlogCategory;
    query?: string;
    featuredOnly?: boolean;
    limit?: number;
  }): Promise<BlogPost[]>;
  getBlogPostBySlug(slug: string, options?: { includeDrafts?: boolean }): Promise<BlogPost | null>;
  getBlogPostById(id: string): Promise<BlogPost | null>;
  getRecommendedBlogPosts(slug: string, limit?: number): Promise<BlogPost[]>;
  createBlogPost(input: CreateBlogPostInput): Promise<BlogPost>;
  updateBlogPost(id: string, input: UpdateBlogPostInput): Promise<BlogPost | null>;
  deleteBlogPost(id: string): Promise<BlogPost | null>;
  addSubscriber(email: string): Promise<{ subscriber: NewsletterSubscriber; alreadySubscribed: boolean }>;
  listSubscribers(): Promise<NewsletterSubscriber[]>;
  deleteSubscriber(id: string): Promise<boolean>;
  listReviews(options?: ReviewFilterOptions): Promise<PatientReview[]>;
  createReview(input: CreateReviewInput): Promise<PatientReview>;
  updateReview(id: string, input: UpdateReviewInput): Promise<PatientReview | null>;
  deleteReview(id: string): Promise<boolean>;
  getAnalytics(days?: AnalyticsPeriodDays): Promise<AnalyticsSummary>;
  resetWithSeed(store: ClinicStore): Promise<void>;
}

const DEFAULT_STORE_PATH = path.join(process.cwd(), "data", "venom-store.json");

function getStorePath(): string {
  const configured = process.env.DATA_STORE_PATH?.trim();
  if (!configured) return DEFAULT_STORE_PATH;
  return path.isAbsolute(configured) ? configured : path.join(process.cwd(), configured);
}

// Simple process-local write mutex so concurrent API mutations do not clobber each other.
let writeQueue: Promise<unknown> = Promise.resolve();

// Lightweight mtime-aware in-memory cache so parallel server component queries share one parse.
let storeCache: { path: string; mtimeMs: number; store: ClinicStore } | null = null;

function withWriteLock<T>(task: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(task, task);
  writeQueue = run.catch(() => undefined);
  return run;
}

async function ensureDirectory(filePath: string): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
}

function makeUniqueBlogSlug(baseTitle: string, existing: BlogPost[], excludeId?: string): string {
  const base = slugify(baseTitle) || `post-${randomUUID().slice(0, 6)}`;
  const taken = new Set(existing.filter((p) => p.id !== excludeId).map((p) => p.slug));
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

const AVATAR_PALETTES = [
  { bg: "bg-[#e8f0fe]", text: "text-[#0b63f6]" },
  { bg: "bg-[#e0f2fe]", text: "text-[#0369a1]" },
  { bg: "bg-[#eef2ff]", text: "text-[#4338ca]" },
  { bg: "bg-[#f0f9ff]", text: "text-[#0284c7]" },
];

function createDefaultReviews(): PatientReview[] {
  const now = new Date().toISOString();
  return GOOGLE_REVIEWS_UK.map((rev) => ({
    id: rev.id,
    authorName: rev.authorName,
    serviceLabel: rev.serviceLabel,
    rating: rev.rating,
    quote: rev.quote,
    status: "approved",
    source: "google_seed",
    dateLabel: rev.dateLabel,
    avatarBg: rev.avatarBg,
    avatarText: rev.avatarText,
    googleMapsUrl: rev.googleMapsUrl,
    verifiedLabel: rev.verifiedLabel,
    createdAt: now,
    updatedAt: now,
  }));
}

function hydrateStoreDefaults(store: ClinicStore): ClinicStore {
  if (!Array.isArray(store.blogPosts)) {
    store.blogPosts = createDefaultBlogPosts();
  }
  if (!Array.isArray(store.subscribers)) {
    store.subscribers = [];
  }
  if (!Array.isArray(store.reviews)) {
    store.reviews = createDefaultReviews();
  }
  return store;
}

async function readStoreFile(): Promise<ClinicStore> {
  const storePath = getStorePath();
  try {
    const fileStat = await stat(storePath);
    if (storeCache && storeCache.path === storePath && storeCache.mtimeMs === fileStat.mtimeMs) {
      return storeCache.store;
    }
    const raw = await readFile(storePath, "utf8");
    const parsed = JSON.parse(raw) as ClinicStore;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.doctors)) {
      throw new Error("Invalid store structure");
    }
    const hydrated = hydrateStoreDefaults(parsed);
    storeCache = { path: storePath, mtimeMs: fileStat.mtimeMs, store: hydrated };
    return hydrated;
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") {
      const seed = hydrateStoreDefaults(createSeedStore());
      await writeStoreFile(seed);
      return seed;
    }
    throw err;
  }
}

async function writeStoreFile(store: ClinicStore): Promise<void> {
  const storePath = getStorePath();
  await ensureDirectory(storePath);
  const tmpPath = `${storePath}.${randomUUID()}.tmp`;
  await writeFile(tmpPath, JSON.stringify(store, null, 2), "utf8");
  await rename(tmpPath, storePath);
  const fileStat = await stat(storePath).catch(() => null);
  storeCache = fileStat ? { path: storePath, mtimeMs: fileStat.mtimeMs, store } : null;
}

function makeUniqueSlug(baseName: string, existing: Doctor[], excludeId?: string): string {
  const base = slugify(baseName) || `doctor-${randomUUID().slice(0, 6)}`;
  const taken = new Set(existing.filter((d) => d.id !== excludeId).map((d) => d.slug));
  if (!taken.has(base)) return base;
  let counter = 2;
  while (taken.has(`${base}-${counter}`)) counter += 1;
  return `${base}-${counter}`;
}

export class JsonClinicRepository implements ClinicRepository {
  async getClinic(): Promise<ClinicInfo> {
    const store = await readStoreFile();
    return store.clinic;
  }

  async updateClinic(input: UpdateClinicInput): Promise<ClinicInfo> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      store.clinic = {
        ...store.clinic,
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.shortName !== undefined ? { shortName: input.shortName } : {}),
        ...(input.address !== undefined ? { address: input.address } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.phoneHref !== undefined ? { phoneHref: input.phoneHref } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
        ...(input.notifyEmail !== undefined ? { notifyEmail: input.notifyEmail } : {}),
        ...(input.rating !== undefined ? { rating: input.rating } : {}),
        ...(input.reviewCount !== undefined ? { reviewCount: input.reviewCount } : {}),
        ...(input.ratingUpdatedAt !== undefined ? { ratingUpdatedAt: input.ratingUpdatedAt } : {}),
        ...(input.googlePlaceId !== undefined ? { googlePlaceId: input.googlePlaceId } : {}),
        ...(input.experienceYears !== undefined ? { experienceYears: input.experienceYears } : {}),
        ...(input.workingHours !== undefined ? { workingHours: input.workingHours } : {}),
        ...(input.messengers !== undefined ? { messengers: input.messengers } : {}),
        ...(input.scheduleNotice !== undefined ? { scheduleNotice: input.scheduleNotice } : {}),
        ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
        ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
        ...(input.seoKeywords !== undefined ? { seoKeywords: input.seoKeywords } : {}),
        ...(input.seoOgImage !== undefined ? { seoOgImage: input.seoOgImage } : {}),
        ...(input.seoCanonicalBase !== undefined ? { seoCanonicalBase: input.seoCanonicalBase } : {}),
        ...(input.seoRobotsIndex !== undefined ? { seoRobotsIndex: input.seoRobotsIndex } : {}),
        ...(input.siteMedia !== undefined ? { siteMedia: input.siteMedia } : {}),
        ...(input.homeFaqs !== undefined ? { homeFaqs: input.homeFaqs } : {}),
      };
      await writeStoreFile(store);
      return store.clinic;
    });
  }

  async getServices(): Promise<{ categories: ServiceCategory[]; services: ServiceItem[] }> {
    const store = await readStoreFile();
    return { categories: store.serviceCategories, services: store.services };
  }

  async createService(input: CreateServiceInput): Promise<ServiceItem> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const base = slugify(input.slug?.trim() || input.title) || `service-${randomUUID().slice(0, 6)}`;
      const taken = new Set(store.services.map((s) => s.slug));
      let slug = base;
      let counter = 2;
      while (taken.has(slug)) {
        slug = `${base}-${counter}`;
        counter += 1;
      }
      const created: ServiceItem = {
        id: `srv-${randomUUID().slice(0, 8)}`,
        slug,
        category: input.category,
        title: input.title.trim(),
        note: input.note.trim(),
        priceLabel: input.priceLabel.trim(),
        durationMin: input.durationMin,
        icon: input.icon ?? "stethoscope",
        featured: Boolean(input.featured),
        active: input.active !== false,
        ...(input.prepNote?.trim() ? { prepNote: input.prepNote.trim() } : {}),
        ...(input.detailContent ? { detailContent: input.detailContent } : {}),
      };
      store.services.push(created);
      await writeStoreFile(store);
      return created;
    });
  }

  async updateService(id: string, input: UpdateServiceInput): Promise<ServiceItem | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const idx = store.services.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const current = store.services[idx];
      const updated: ServiceItem = {
        ...current,
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.category !== undefined ? { category: input.category } : {}),
        ...(input.note !== undefined ? { note: input.note.trim() } : {}),
        ...(input.priceLabel !== undefined ? { priceLabel: input.priceLabel.trim() } : {}),
        ...(input.durationMin !== undefined ? { durationMin: input.durationMin } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        ...(input.featured !== undefined ? { featured: input.featured } : {}),
        ...(input.active !== undefined ? { active: input.active } : {}),
        ...(input.prepNote !== undefined ? { prepNote: input.prepNote.trim() || undefined } : {}),
        ...(input.detailContent !== undefined ? { detailContent: input.detailContent } : {}),
      };
      store.services[idx] = updated;
      await writeStoreFile(store);
      return updated;
    });
  }

  async deleteService(id: string): Promise<ServiceItem | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const idx = store.services.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const [removed] = store.services.splice(idx, 1);
      await writeStoreFile(store);
      return removed;
    });
  }

  async listDoctors(options?: { includeInactive?: boolean }): Promise<Doctor[]> {
    const store = await readStoreFile();
    const list = options?.includeInactive
      ? store.doctors
      : store.doctors.filter((doctor) => doctor.active);
    return [...list].sort((a, b) => a.fullName.localeCompare(b.fullName));
  }

  async getDoctorBySlug(slug: string): Promise<Doctor | null> {
    const store = await readStoreFile();
    return store.doctors.find((doctor) => doctor.slug === slug) ?? null;
  }

  async getDoctorById(id: string): Promise<Doctor | null> {
    const store = await readStoreFile();
    return store.doctors.find((doctor) => doctor.id === id) ?? null;
  }

  async createDoctor(input: CreateDoctorInput): Promise<Doctor> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const now = new Date().toISOString();
      const doctor: Doctor = {
        id: `doc-${randomUUID().slice(0, 8)}`,
        slug: makeUniqueSlug(input.fullName, store.doctors),
        fullName: input.fullName.trim(),
        shortRole: input.shortRole.trim(),
        focus: input.focus.trim(),
        specialtyBadge: input.specialtyBadge.trim(),
        experienceYears: input.experienceYears,
        education: input.education?.trim() ?? "",
        bio: input.bio.trim(),
        reviewNote: input.reviewNote.trim(),
        portraitUrl: input.portraitUrl ?? null,
        languages: input.languages?.length ? input.languages : ["Ukrainian"],
        active: input.active ?? true,
        certificates: [],
        updatedAt: now,
      };
      store.doctors.push(doctor);
      await writeStoreFile(store);
      return doctor;
    });
  }

  async updateDoctor(id: string, input: UpdateDoctorInput): Promise<Doctor | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const index = store.doctors.findIndex((doctor) => doctor.id === id);
      if (index === -1) return null;

      const existing = store.doctors[index];
      const nextName = input.fullName !== undefined ? input.fullName.trim() : existing.fullName;
      const updated: Doctor = {
        ...existing,
        fullName: nextName,
        slug:
          input.fullName !== undefined && input.fullName.trim() !== existing.fullName
            ? makeUniqueSlug(nextName, store.doctors, existing.id)
            : existing.slug,
        shortRole: input.shortRole !== undefined ? input.shortRole.trim() : existing.shortRole,
        focus: input.focus !== undefined ? input.focus.trim() : existing.focus,
        specialtyBadge:
          input.specialtyBadge !== undefined ? input.specialtyBadge.trim() : existing.specialtyBadge,
        experienceYears:
          input.experienceYears !== undefined ? input.experienceYears : existing.experienceYears,
        education:
          input.education !== undefined ? input.education.trim() : existing.education ?? "",
        bio: input.bio !== undefined ? input.bio.trim() : existing.bio,
        reviewNote: input.reviewNote !== undefined ? input.reviewNote.trim() : existing.reviewNote,
        portraitUrl: input.portraitUrl !== undefined ? input.portraitUrl : existing.portraitUrl,
        languages: input.languages !== undefined ? input.languages : existing.languages,
        active: input.active !== undefined ? input.active : existing.active,
        updatedAt: new Date().toISOString(),
      };
      store.doctors[index] = updated;
      await writeStoreFile(store);
      return updated;
    });
  }

  async deleteDoctor(id: string): Promise<Doctor | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const index = store.doctors.findIndex((doctor) => doctor.id === id);
      if (index === -1) return null;
      const [removed] = store.doctors.splice(index, 1);
      await writeStoreFile(store);
      return removed;
    });
  }

  async addCertificate(doctorId: string, input: AddCertificateInput): Promise<Certificate | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const doctor = store.doctors.find((d) => d.id === doctorId);
      if (!doctor) return null;

      const certificate: Certificate = {
        id: `cert-${randomUUID().slice(0, 8)}`,
        title: input.title.trim(),
        issuer: input.issuer.trim(),
        year: input.year,
        imageUrl: input.imageUrl,
        description: input.description?.trim() || undefined,
        isPublic: true,
        uploadedAt: new Date().toISOString(),
      };
      doctor.certificates.unshift(certificate);
      doctor.updatedAt = certificate.uploadedAt;
      await writeStoreFile(store);
      return certificate;
    });
  }

  async updateCertificate(
    doctorId: string,
    certificateId: string,
    input: UpdateCertificateInput
  ): Promise<Certificate | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const doctor = store.doctors.find((d) => d.id === doctorId);
      if (!doctor) return null;
      const cert = doctor.certificates.find((c) => c.id === certificateId);
      if (!cert) return null;
      if (input.title !== undefined) cert.title = input.title.trim();
      if (input.issuer !== undefined) cert.issuer = input.issuer.trim();
      if (input.year !== undefined) cert.year = input.year;
      if (input.description !== undefined) cert.description = input.description.trim() || undefined;
      if (input.isPublic !== undefined) cert.isPublic = input.isPublic;
      if (input.sortOrder !== undefined) cert.sortOrder = input.sortOrder;
      doctor.certificates.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
      doctor.updatedAt = new Date().toISOString();
      await writeStoreFile(store);
      return cert;
    });
  }

  async deleteCertificate(doctorId: string, certificateId: string): Promise<Certificate | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const doctor = store.doctors.find((d) => d.id === doctorId);
      if (!doctor) return null;
      const index = doctor.certificates.findIndex((c) => c.id === certificateId);
      if (index === -1) return null;
      const [removed] = doctor.certificates.splice(index, 1);
      doctor.updatedAt = new Date().toISOString();
      await writeStoreFile(store);
      return removed;
    });
  }

  async listLeads(options?: {
    status?: LeadStatus;
    source?: LeadSource;
    query?: string;
  }): Promise<Lead[]> {
    const store = await readStoreFile();
    const q = options?.query?.trim().toLowerCase();

    return [...store.leads]
      .filter((lead) => {
        if (options?.status && lead.status !== options.status) return false;
        if (options?.source && lead.source !== options.source) return false;
        if (q) {
          const hay = [
            lead.fullName,
            lead.phone,
            lead.email,
            lead.serviceName,
            lead.doctorName,
            lead.subject,
            lead.message,
            lead.notes,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getLeadById(id: string): Promise<Lead | null> {
    const store = await readStoreFile();
    return store.leads.find((lead) => lead.id === id) ?? null;
  }

  async createLead(input: CreateLeadInput): Promise<Lead> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const service = input.serviceId
        ? store.services.find((s) => s.id === input.serviceId || s.slug === input.serviceId)
        : undefined;
      const doctor = input.doctorId
        ? store.doctors.find((d) => d.id === input.doctorId || d.slug === input.doctorId)
        : undefined;
      const now = new Date().toISOString();

      const lead: Lead = {
        id: `lead-${randomUUID().slice(0, 8)}`,
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || undefined,
        serviceId: service?.id,
        serviceName: service?.title,
        doctorId: doctor?.id,
        doctorName: doctor?.fullName,
        preferredDate: input.preferredDate?.trim() || undefined,
        subject: input.subject?.trim() || undefined,
        message: input.message?.trim() || undefined,
        source: input.source,
        status: "new",
        notes: "",
        createdAt: now,
        updatedAt: now,
      };
      store.leads.unshift(lead);
      await writeStoreFile(store);
      return lead;
    });
  }

  async updateLead(id: string, input: UpdateLeadInput): Promise<Lead | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const index = store.leads.findIndex((lead) => lead.id === id);
      if (index === -1) return null;
      const existing = store.leads[index];
      const updated: Lead = {
        ...existing,
        status: input.status ?? existing.status,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        phone: input.phone !== undefined ? input.phone : existing.phone,
        email: input.email !== undefined ? input.email : existing.email,
        fullName: input.fullName !== undefined ? input.fullName : existing.fullName,
        updatedAt: new Date().toISOString(),
      };
      store.leads[index] = updated;
      await writeStoreFile(store);
      return updated;
    });
  }

  async deleteLead(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const index = store.leads.findIndex((lead) => lead.id === id);
      if (index === -1) return false;
      store.leads.splice(index, 1);
      await writeStoreFile(store);
      return true;
    });
  }

  async listBlogPosts(options?: {
    publishedOnly?: boolean;
    category?: BlogCategory;
    query?: string;
    featuredOnly?: boolean;
    limit?: number;
  }): Promise<BlogPost[]> {
    const store = await readStoreFile();
    const posts = store.blogPosts ?? [];
    const q = options?.query?.trim().toLowerCase();

    const filtered = posts
      .filter((post) => {
        if (options?.publishedOnly && !post.published) return false;
        if (options?.category && post.category !== options.category) return false;
        if (options?.featuredOnly && !post.featured) return false;
        if (q) {
          const hay = [
            post.title,
            post.excerpt,
            post.category,
            post.authorName,
            ...post.tags,
            ...post.sections.map((s) => `${s.heading} ${s.body}`),
          ]
            .join(" ")
            .toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return options?.limit && options.limit > 0 ? filtered.slice(0, options.limit) : filtered;
  }

  async getBlogPostBySlug(
    slug: string,
    options?: { includeDrafts?: boolean }
  ): Promise<BlogPost | null> {
    const store = await readStoreFile();
    const post = (store.blogPosts ?? []).find((p) => p.slug === slug) ?? null;
    if (!post) return null;
    if (!options?.includeDrafts && !post.published) return null;
    return post;
  }

  async getBlogPostById(id: string): Promise<BlogPost | null> {
    const store = await readStoreFile();
    return (store.blogPosts ?? []).find((p) => p.id === id) ?? null;
  }

  async getRecommendedBlogPosts(slug: string, limit = 3): Promise<BlogPost[]> {
    const store = await readStoreFile();
    const posts = store.blogPosts ?? [];
    const current = posts.find((p) => p.slug === slug);
    if (!current) return posts.filter((p) => p.published).slice(0, limit);
    return getRecommendedBlogPosts(current, posts, limit);
  }

  async createBlogPost(input: CreateBlogPostInput): Promise<BlogPost> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const posts = store.blogPosts ?? [];
      const now = new Date().toISOString();
      const readTimeMinutes = estimateReadTimeMinutes(input.sections, input.excerpt);
      const isFeatured = Boolean(input.featured);

      if (isFeatured) {
        for (const p of posts) {
          p.featured = false;
        }
      }

      const post: BlogPost = {
        id: `post-${randomUUID().slice(0, 8)}`,
        slug: makeUniqueBlogSlug(input.slug?.trim() || input.title, posts),
        category: input.category,
        tags: (input.tags ?? []).map((t) => t.trim()).filter(Boolean),
        readTimeMinutes,
        readTime: formatReadTimeUk(readTimeMinutes),
        title: input.title.trim(),
        excerpt: input.excerpt.trim(),
        authorName: input.authorName.trim(),
        authorRole: input.authorRole.trim(),
        coverImageUrl: input.coverImageUrl?.trim() || "/images/clinic-interior.jpg",
        coverImageAlt: input.coverImageAlt?.trim() || input.title.trim(),
        publishedAt: input.publishedAt?.trim() || now,
        updatedAt: now,
        published: input.published ?? true,
        featured: isFeatured,
        tone: input.tone ?? "blue",
        sections: input.sections.map((s) => ({
          heading: s.heading.trim(),
          body: s.body.trim(),
        })),
      };

      posts.unshift(post);
      store.blogPosts = posts;
      await writeStoreFile(store);
      return post;
    });
  }

  async updateBlogPost(id: string, input: UpdateBlogPostInput): Promise<BlogPost | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const posts = store.blogPosts ?? [];
      const index = posts.findIndex((p) => p.id === id);
      if (index === -1) return null;

      const existing = posts[index];
      const nextSections =
        input.sections !== undefined
          ? input.sections.map((s) => ({ heading: s.heading.trim(), body: s.body.trim() }))
          : existing.sections;
      const nextExcerpt = input.excerpt !== undefined ? input.excerpt.trim() : existing.excerpt;
      const readTimeMinutes = estimateReadTimeMinutes(nextSections, nextExcerpt);

      if (input.featured === true) {
        for (const p of posts) {
          if (p.id !== id) p.featured = false;
        }
      }

      const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
      const slugSource =
        input.slug !== undefined && input.slug.trim().length > 0
          ? input.slug.trim()
          : input.title !== undefined && input.title.trim() !== existing.title
            ? nextTitle
            : null;

      const updated: BlogPost = {
        ...existing,
        slug: slugSource ? makeUniqueBlogSlug(slugSource, posts, id) : existing.slug,
        title: nextTitle,
        category: input.category ?? existing.category,
        tags:
          input.tags !== undefined
            ? input.tags.map((t) => t.trim()).filter(Boolean)
            : existing.tags,
        excerpt: nextExcerpt,
        authorName:
          input.authorName !== undefined ? input.authorName.trim() : existing.authorName,
        authorRole:
          input.authorRole !== undefined ? input.authorRole.trim() : existing.authorRole,
        coverImageUrl:
          input.coverImageUrl !== undefined
            ? input.coverImageUrl.trim() || existing.coverImageUrl
            : existing.coverImageUrl,
        coverImageAlt:
          input.coverImageAlt !== undefined
            ? input.coverImageAlt.trim() || nextTitle
            : existing.coverImageAlt,
        publishedAt:
          input.publishedAt !== undefined
            ? input.publishedAt.trim() || existing.publishedAt
            : existing.publishedAt,
        published: input.published !== undefined ? input.published : existing.published,
        featured: input.featured !== undefined ? input.featured : existing.featured,
        tone: input.tone ?? existing.tone,
        sections: nextSections,
        readTimeMinutes,
        readTime: formatReadTimeUk(readTimeMinutes),
        updatedAt: new Date().toISOString(),
      };

      posts[index] = updated;
      store.blogPosts = posts;
      await writeStoreFile(store);
      return updated;
    });
  }

  async deleteBlogPost(id: string): Promise<BlogPost | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const posts = store.blogPosts ?? [];
      const index = posts.findIndex((p) => p.id === id);
      if (index === -1) return null;
      const [removed] = posts.splice(index, 1);
      store.blogPosts = posts;
      await writeStoreFile(store);
      return removed;
    });
  }

  async addSubscriber(
    email: string
  ): Promise<{ subscriber: NewsletterSubscriber; alreadySubscribed: boolean }> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const subscribers = store.subscribers ?? [];
      const normalized = email.trim().toLowerCase();
      const existing = subscribers.find((s) => s.email.toLowerCase() === normalized);
      if (existing) {
        return { subscriber: existing, alreadySubscribed: true };
      }

      const subscriber: NewsletterSubscriber = {
        id: `sub-${randomUUID().slice(0, 8)}`,
        email: normalized,
        subscribedAt: new Date().toISOString(),
      };
      subscribers.unshift(subscriber);
      store.subscribers = subscribers;
      await writeStoreFile(store);
      return { subscriber, alreadySubscribed: false };
    });
  }

  async listSubscribers(): Promise<NewsletterSubscriber[]> {
    const store = await readStoreFile();
    return [...(store.subscribers ?? [])].sort((a, b) =>
      b.subscribedAt.localeCompare(a.subscribedAt)
    );
  }

  async deleteSubscriber(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const before = store.subscribers?.length ?? 0;
      store.subscribers = (store.subscribers ?? []).filter((s) => s.id !== id);
      if (store.subscribers.length === before) return false;
      await writeStoreFile(store);
      return true;
    });
  }

  async getAnalytics(days: AnalyticsPeriodDays = 14): Promise<AnalyticsSummary> {
    const store = await readStoreFile();
    const today = new Date();
    const cutoff = new Date(today);
    cutoff.setUTCDate(cutoff.getUTCDate() - (days - 1));
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    const leads = store.leads.filter((l) => l.createdAt.slice(0, 10) >= cutoffIso);
    const statusOrder: LeadStatus[] = ["new", "contacted", "scheduled", "completed", "archived"];
    const sourceOrder: LeadSource[] = [
      "home_form",
      "contact_page",
      "floating_drawer",
    ];

    const statusCounts = new Map<LeadStatus, number>();
    const sourceCounts = new Map<LeadSource, number>();
    const serviceCounts = new Map<string, number>();

    for (const lead of leads) {
      statusCounts.set(lead.status, (statusCounts.get(lead.status) ?? 0) + 1);
      sourceCounts.set(lead.source, (sourceCounts.get(lead.source) ?? 0) + 1);
      const serviceLabel = lead.serviceName || "Загальний запит";
      serviceCounts.set(serviceLabel, (serviceCounts.get(serviceLabel) ?? 0) + 1);
    }

    const totalLeads = leads.length;
    const newLeads = statusCounts.get("new") ?? 0;
    const scheduledLeads = statusCounts.get("scheduled") ?? 0;
    const completedLeads = statusCounts.get("completed") ?? 0;
    const conversionRate =
      totalLeads === 0 ? 0 : Math.round(((scheduledLeads + completedLeads) / totalLeads) * 100);

    const last14Days: AnalyticsSummary["last14Days"] = [];
    const dayCounts = new Map<string, number>();

    for (const lead of leads) {
      const key = lead.createdAt.slice(0, 10);
      dayCounts.set(key, (dayCounts.get(key) ?? 0) + 1);
    }

    for (let offset = days - 1; offset >= 0; offset -= 1) {
      const d = new Date(today);
      d.setUTCDate(d.getUTCDate() - offset);
      const key = d.toISOString().slice(0, 10);
      const label = new Intl.DateTimeFormat("uk-UA", {
        day: "numeric",
        month: "short",
        timeZone: "UTC",
      }).format(d);
      last14Days.push({ date: key, label, count: dayCounts.get(key) ?? 0 });
    }

    return {
      periodDays: days,
      totalLeads,
      newLeads,
      scheduledLeads,
      completedLeads,
      conversionRate,
      activeDoctors: store.doctors.filter((d) => d.active).length,
      totalCertificates: store.doctors.reduce((sum, d) => sum + d.certificates.length, 0),
      byStatus: statusOrder.map((status) => ({ status, count: statusCounts.get(status) ?? 0 })),
      bySource: sourceOrder.map((source) => ({ source, count: sourceCounts.get(source) ?? 0 })),
      byService: [...serviceCounts.entries()]
        .map(([label, count]) => ({ label, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 6),
      last14Days,
    };
  }

  async listReviews(options?: ReviewFilterOptions): Promise<PatientReview[]> {
    const store = await readStoreFile();
    const list = [...(store.reviews ?? [])];
    const query = options?.query?.trim().toLowerCase();

    return list
      .filter((rev) => {
        if (options?.status && rev.status !== options.status) return false;
        if (options?.rating && rev.rating !== options.rating) return false;
        if (options?.source && rev.source !== options.source) return false;
        if (query) {
          const hay = `${rev.authorName} ${rev.serviceLabel} ${rev.quote}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async createReview(input: CreateReviewInput): Promise<PatientReview> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const now = new Date().toISOString();
      const palette = AVATAR_PALETTES[(store.reviews?.length ?? 0) % AVATAR_PALETTES.length];
      const review: PatientReview = {
        id: `rev-${randomUUID().slice(0, 8)}`,
        authorName: input.authorName.trim(),
        serviceLabel: input.serviceLabel?.trim() || "Пацієнт клініки",
        rating: Math.min(5, Math.max(1, Math.round(input.rating))),
        quote: input.quote.trim(),
        status: input.status ?? "pending",
        source: input.source ?? "site_form",
        dateLabel: input.dateLabel?.trim() || (input.source === "google_seed" ? "Відгук у Google" : "Відгук пацієнта"),
        avatarBg: input.avatarBg?.trim() || palette.bg,
        avatarText: palette.text,
        avatarUrl: input.avatarUrl?.trim() || undefined,
        googleMapsUrl: input.googleMapsUrl?.trim() || undefined,
        verifiedLabel:
          input.source === "google_seed" || Boolean(input.googleMapsUrl?.trim())
            ? "Підтверджений відгук на Google Картах"
            : "Відгук пацієнта VenOM",
        createdAt: now,
        updatedAt: now,
      };
      store.reviews = [review, ...(store.reviews ?? [])];
      await writeStoreFile(store);
      return review;
    });
  }

  async updateReview(id: string, input: UpdateReviewInput): Promise<PatientReview | null> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const idx = (store.reviews ?? []).findIndex((r) => r.id === id);
      if (idx === -1) return null;
      const existing = store.reviews![idx];
      const updated: PatientReview = {
        ...existing,
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.authorName !== undefined ? { authorName: input.authorName.trim() } : {}),
        ...(input.serviceLabel !== undefined
          ? { serviceLabel: input.serviceLabel.trim() || "Пацієнт клініки" }
          : {}),
        ...(input.googleMapsUrl !== undefined
          ? { googleMapsUrl: input.googleMapsUrl.trim() || undefined }
          : {}),
        ...(input.avatarUrl !== undefined
          ? { avatarUrl: input.avatarUrl.trim() || undefined }
          : {}),
        ...(input.avatarBg !== undefined && input.avatarBg.trim()
          ? { avatarBg: input.avatarBg.trim() }
          : {}),
        ...(input.dateLabel !== undefined
          ? { dateLabel: input.dateLabel.trim() || existing.dateLabel }
          : {}),
        ...(input.source !== undefined ? { source: input.source } : {}),
        ...(input.rating !== undefined
          ? { rating: Math.min(5, Math.max(1, Math.round(input.rating))) }
          : {}),
        ...(input.quote !== undefined ? { quote: input.quote.trim() } : {}),
        updatedAt: new Date().toISOString(),
      };
      store.reviews![idx] = updated;
      await writeStoreFile(store);
      return updated;
    });
  }

  async deleteReview(id: string): Promise<boolean> {
    return withWriteLock(async () => {
      const store = await readStoreFile();
      const before = store.reviews?.length ?? 0;
      store.reviews = (store.reviews ?? []).filter((r) => r.id !== id);
      if (store.reviews.length === before) return false;
      await writeStoreFile(store);
      return true;
    });
  }

  async resetWithSeed(store: ClinicStore): Promise<void> {
    await withWriteLock(async () => {
      await writeStoreFile(store);
    });
  }
}
