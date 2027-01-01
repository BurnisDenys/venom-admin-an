import { randomUUID } from "crypto";
import type { Pool } from "pg";
import {
  estimateReadTimeMinutes,
  formatReadTimeUk,
  getRecommendedBlogPosts as pickRecommendedPosts,
} from "@/lib/blog-data";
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
import { getPool } from "./pg-pool";
import { ensurePostgresReady } from "./pg-schema";
import type {
  AddCertificateInput,
  AnalyticsPeriodDays,
  AnalyticsSummary,
  ClinicRepository,
  CreateBlogPostInput,
  CreateDoctorInput,
  CreateLeadInput,
  CreateReviewInput,
  CreateServiceInput,
  ReviewFilterOptions,
  UpdateBlogPostInput,
  UpdateCertificateInput,
  UpdateClinicInput,
  UpdateDoctorInput,
  UpdateLeadInput,
  UpdateReviewInput,
  UpdateServiceInput,
} from "./repository";

type DoctorRow = {
  id: string;
  slug: string;
  full_name: string;
  short_role: string;
  focus: string;
  specialty_badge: string;
  experience_years: number | null;
  education?: string | null;
  bio: string;
  review_note: string;
  portrait_url: string | null;
  languages: string[];
  active: boolean;
  updated_at: Date | string;
};

type CertificateRow = {
  id: string;
  doctor_id: string;
  title: string;
  issuer: string;
  year: number;
  image_url: string;
  description: string | null;
  is_public?: boolean;
  sort_order?: number;
  uploaded_at: Date | string;
};

type LeadRow = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  service_id: string | null;
  service_name: string | null;
  doctor_id: string | null;
  doctor_name: string | null;
  preferred_date: string | null;
  subject: string | null;
  message: string | null;
  source: LeadSource;
  status: LeadStatus;
  notes: string;
  created_at: Date | string;
  updated_at: Date | string;
};

type BlogPostRow = {
  id: string;
  slug: string;
  category: BlogCategory;
  tags: string[];
  read_time_minutes: number;
  read_time: string;
  title: string;
  excerpt: string;
  author_name: string;
  author_role: string;
  cover_image_url: string;
  cover_image_alt: string;
  published_at: Date | string;
  updated_at: Date | string;
  published: boolean;
  featured: boolean;
  tone: BlogPost["tone"];
  sections: BlogSection[];
};

type ServiceRow = {
  id: string;
  slug: string;
  category: ServiceItem["category"];
  title: string;
  note: string;
  price_label: string;
  duration_min: number | null;
  icon: ServiceItem["icon"];
  featured: boolean;
  active?: boolean;
  prep_note?: string | null;
  detail_content?: ServiceItem["detailContent"] | null;
};

type ServiceCategoryRow = {
  slug: ServiceCategory["slug"];
  title: string;
  short_title: string;
  summary: string;
};

function toIso(value: Date | string | null | undefined): string {
  if (!value) return new Date().toISOString();
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapCertificate(row: CertificateRow): Certificate {
  return {
    id: row.id,
    title: row.title,
    issuer: row.issuer,
    year: row.year,
    imageUrl: row.image_url,
    description: row.description ?? undefined,
    isPublic: row.is_public !== false,
    sortOrder: row.sort_order ?? 0,
    uploadedAt: toIso(row.uploaded_at),
  };
}

function mapDoctor(row: DoctorRow, certs: Certificate[]): Doctor {
  return {
    id: row.id,
    slug: row.slug,
    fullName: row.full_name,
    shortRole: row.short_role,
    focus: row.focus,
    specialtyBadge: row.specialty_badge,
    experienceYears: row.experience_years,
    education: row.education ?? "",
    bio: row.bio,
    reviewNote: row.review_note,
    portraitUrl: row.portrait_url,
    languages: Array.isArray(row.languages) ? row.languages : ["Українська"],
    active: row.active,
    certificates: certs,
    updatedAt: toIso(row.updated_at),
  };
}

function mapLead(row: LeadRow): Lead {
  return {
    id: row.id,
    fullName: row.full_name,
    phone: row.phone,
    email: row.email ?? undefined,
    serviceId: row.service_id ?? undefined,
    serviceName: row.service_name ?? undefined,
    doctorId: row.doctor_id ?? undefined,
    doctorName: row.doctor_name ?? undefined,
    preferredDate: row.preferred_date ?? undefined,
    subject: row.subject ?? undefined,
    message: row.message ?? undefined,
    source: row.source,
    status: row.status,
    notes: row.notes ?? "",
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

function mapBlogPost(row: BlogPostRow): BlogPost {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    readTimeMinutes: row.read_time_minutes,
    readTime: row.read_time,
    title: row.title,
    excerpt: row.excerpt,
    authorName: row.author_name,
    authorRole: row.author_role,
    coverImageUrl: row.cover_image_url,
    coverImageAlt: row.cover_image_alt,
    publishedAt: toIso(row.published_at),
    updatedAt: toIso(row.updated_at),
    published: row.published,
    featured: row.featured,
    tone: row.tone,
    sections: Array.isArray(row.sections) ? row.sections : [],
  };
}

function mapService(row: ServiceRow): ServiceItem {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    title: row.title,
    note: row.note,
    priceLabel: row.price_label,
    durationMin: row.duration_min ?? undefined,
    icon: row.icon,
    featured: row.featured,
    active: row.active !== false,
    prepNote: row.prep_note ?? undefined,
    detailContent: row.detail_content ?? undefined,
  };
}

export class PostgresClinicRepository implements ClinicRepository {
  private async readyPool(): Promise<Pool> {
    const pool = getPool();
    await ensurePostgresReady(pool);
    return pool;
  }

  async getClinic(): Promise<ClinicInfo> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<{ data: ClinicInfo }>(
      "SELECT data FROM clinic_settings WHERE id = 'default'"
    );
    if (!rows[0]) {
      throw new Error("Clinic settings not found.");
    }
    return rows[0].data;
  }

  async updateClinic(input: UpdateClinicInput): Promise<ClinicInfo> {
    const pool = await this.readyPool();
    const current = await this.getClinic();
    const updated: ClinicInfo = {
      ...current,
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
    await pool.query(
      `UPDATE clinic_settings SET data = $1::jsonb, updated_at = NOW() WHERE id = 'default'`,
      [JSON.stringify(updated)]
    );
    return updated;
  }

  async getServices(): Promise<{ categories: ServiceCategory[]; services: ServiceItem[] }> {
    const pool = await this.readyPool();
    const [catRes, srvRes] = await Promise.all([
      pool.query<ServiceCategoryRow>(
        "SELECT slug, title, short_title, summary FROM service_categories ORDER BY sort_order ASC"
      ),
      pool.query<ServiceRow>(
        "SELECT id, slug, category, title, note, price_label, duration_min, icon, featured, active, prep_note, detail_content FROM services ORDER BY sort_order ASC, title ASC"
      ),
    ]);
    return {
      categories: catRes.rows.map((r) => ({
        slug: r.slug,
        title: r.title,
        shortTitle: r.short_title,
        summary: r.summary,
      })),
      services: srvRes.rows.map(mapService),
    };
  }

  async createService(input: CreateServiceInput): Promise<ServiceItem> {
    const pool = await this.readyPool();
    const base = slugify(input.slug?.trim() || input.title) || `service-${randomUUID().slice(0, 6)}`;
    const { rows: existing } = await pool.query<{ slug: string }>(
      "SELECT slug FROM services WHERE slug LIKE $1",
      [`${base}%`]
    );
    const taken = new Set(existing.map((r) => r.slug));
    let slug = base;
    let counter = 2;
    while (taken.has(slug)) {
      slug = `${base}-${counter}`;
      counter += 1;
    }

    const id = `srv-${randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query<ServiceRow>(
      `INSERT INTO services (id, slug, category, title, note, price_label, duration_min, icon, featured, active, prep_note, detail_content, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM services))
       RETURNING id, slug, category, title, note, price_label, duration_min, icon, featured, active, prep_note, detail_content`,
      [
        id,
        slug,
        input.category,
        input.title.trim(),
        input.note.trim(),
        input.priceLabel.trim(),
        input.durationMin ?? null,
        input.icon ?? "stethoscope",
        Boolean(input.featured),
        input.active !== false,
        input.prepNote?.trim() || null,
        input.detailContent ? JSON.stringify(input.detailContent) : null,
      ]
    );
    return mapService(rows[0]);
  }

  async updateService(id: string, input: UpdateServiceInput): Promise<ServiceItem | null> {
    const pool = await this.readyPool();
    const { rows: curRows } = await pool.query<ServiceRow>(
      "SELECT id, slug, category, title, note, price_label, duration_min, icon, featured, active, prep_note, detail_content FROM services WHERE id = $1",
      [id]
    );
    if (!curRows[0]) return null;
    const cur = curRows[0];

    const nextDetail =
      input.detailContent !== undefined ? input.detailContent : cur.detail_content ?? null;

    const { rows } = await pool.query<ServiceRow>(
      `UPDATE services
       SET category = $2, title = $3, note = $4, price_label = $5, duration_min = $6, icon = $7, featured = $8, active = $9, prep_note = $10, detail_content = $11::jsonb
       WHERE id = $1
       RETURNING id, slug, category, title, note, price_label, duration_min, icon, featured, active, prep_note, detail_content`,
      [
        id,
        input.category ?? cur.category,
        input.title !== undefined ? input.title.trim() : cur.title,
        input.note !== undefined ? input.note.trim() : cur.note,
        input.priceLabel !== undefined ? input.priceLabel.trim() : cur.price_label,
        input.durationMin !== undefined ? input.durationMin : cur.duration_min,
        input.icon ?? cur.icon,
        input.featured !== undefined ? input.featured : cur.featured,
        input.active !== undefined ? input.active : cur.active ?? true,
        input.prepNote !== undefined ? input.prepNote.trim() || null : cur.prep_note ?? null,
        nextDetail ? JSON.stringify(nextDetail) : null,
      ]
    );
    return mapService(rows[0]);
  }

  async deleteService(id: string): Promise<ServiceItem | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<ServiceRow>(
      "DELETE FROM services WHERE id = $1 RETURNING id, slug, category, title, note, price_label, duration_min, icon, featured",
      [id]
    );
    return rows[0] ? mapService(rows[0]) : null;
  }

  async listDoctors(options?: { includeInactive?: boolean }): Promise<Doctor[]> {
    const pool = await this.readyPool();
    const whereClause = options?.includeInactive ? "" : "WHERE active = TRUE";
    const [docRes, certRes] = await Promise.all([
      pool.query<DoctorRow>(
        `SELECT * FROM doctors ${whereClause} ORDER BY full_name ASC`
      ),
      pool.query<CertificateRow>(
        "SELECT * FROM certificates ORDER BY sort_order ASC, year DESC, uploaded_at DESC"
      ),
    ]);

    const certsByDoc = new Map<string, Certificate[]>();
    for (const c of certRes.rows) {
      const list = certsByDoc.get(c.doctor_id) ?? [];
      list.push(mapCertificate(c));
      certsByDoc.set(c.doctor_id, list);
    }
    return docRes.rows.map((d) => mapDoctor(d, certsByDoc.get(d.id) ?? []));
  }

  async getDoctorBySlug(slug: string): Promise<Doctor | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<DoctorRow>("SELECT * FROM doctors WHERE slug = $1", [slug]);
    if (!rows[0]) return null;
    const { rows: certRows } = await pool.query<CertificateRow>(
      "SELECT * FROM certificates WHERE doctor_id = $1 ORDER BY year DESC, uploaded_at DESC",
      [rows[0].id]
    );
    return mapDoctor(rows[0], certRows.map(mapCertificate));
  }

  async getDoctorById(id: string): Promise<Doctor | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<DoctorRow>("SELECT * FROM doctors WHERE id = $1", [id]);
    if (!rows[0]) return null;
    const { rows: certRows } = await pool.query<CertificateRow>(
      "SELECT * FROM certificates WHERE doctor_id = $1 ORDER BY year DESC, uploaded_at DESC",
      [id]
    );
    return mapDoctor(rows[0], certRows.map(mapCertificate));
  }

  async createDoctor(input: CreateDoctorInput): Promise<Doctor> {
    const pool = await this.readyPool();
    const base = slugify(input.fullName) || `doctor-${randomUUID().slice(0, 6)}`;
    const { rows: existing } = await pool.query<{ slug: string }>(
      "SELECT slug FROM doctors WHERE slug LIKE $1",
      [`${base}%`]
    );
    const taken = new Set(existing.map((r) => r.slug));
    let slug = base;
    let counter = 2;
    while (taken.has(slug)) {
      slug = `${base}-${counter}`;
      counter += 1;
    }

    const id = `doc-${randomUUID().slice(0, 8)}`;
    const languages =
      input.languages && input.languages.length > 0 ? input.languages : ["Українська"];

    const { rows } = await pool.query<DoctorRow>(
      `INSERT INTO doctors (id, slug, full_name, short_role, focus, specialty_badge, experience_years, education, bio, review_note, portrait_url, languages, active, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, NOW())
       RETURNING *`,
      [
        id,
        slug,
        input.fullName.trim(),
        input.shortRole.trim(),
        input.focus.trim(),
        input.specialtyBadge.trim(),
        input.experienceYears ?? null,
        input.education?.trim() ?? "",
        input.bio.trim(),
        input.reviewNote.trim(),
        input.portraitUrl ?? null,
        JSON.stringify(languages),
        input.active ?? true,
      ]
    );
    return mapDoctor(rows[0], []);
  }

  async updateDoctor(id: string, input: UpdateDoctorInput): Promise<Doctor | null> {
    const pool = await this.readyPool();
    const current = await this.getDoctorById(id);
    if (!current) return null;

    let nextSlug = current.slug;
    if (input.fullName && input.fullName.trim() !== current.fullName) {
      const base = slugify(input.fullName) || current.slug;
      const { rows: existing } = await pool.query<{ slug: string }>(
        "SELECT slug FROM doctors WHERE slug LIKE $1 AND id <> $2",
        [`${base}%`, id]
      );
      const taken = new Set(existing.map((r) => r.slug));
      nextSlug = base;
      let counter = 2;
      while (taken.has(nextSlug)) {
        nextSlug = `${base}-${counter}`;
        counter += 1;
      }
    }

    const { rows } = await pool.query<DoctorRow>(
      `UPDATE doctors
       SET slug = $2,
           full_name = $3,
           short_role = $4,
           focus = $5,
           specialty_badge = $6,
           experience_years = $7,
           education = $8,
           bio = $9,
           review_note = $10,
           portrait_url = $11,
           languages = $12::jsonb,
           active = $13,
           updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        nextSlug,
        input.fullName !== undefined ? input.fullName.trim() : current.fullName,
        input.shortRole !== undefined ? input.shortRole.trim() : current.shortRole,
        input.focus !== undefined ? input.focus.trim() : current.focus,
        input.specialtyBadge !== undefined ? input.specialtyBadge.trim() : current.specialtyBadge,
        input.experienceYears !== undefined ? input.experienceYears : current.experienceYears,
        input.education !== undefined ? input.education.trim() : current.education ?? "",
        input.bio !== undefined ? input.bio.trim() : current.bio,
        input.reviewNote !== undefined ? input.reviewNote.trim() : current.reviewNote,
        input.portraitUrl !== undefined ? input.portraitUrl : current.portraitUrl,
        JSON.stringify(input.languages !== undefined ? input.languages : current.languages),
        input.active !== undefined ? input.active : current.active,
      ]
    );
    return mapDoctor(rows[0], current.certificates);
  }

  async deleteDoctor(id: string): Promise<Doctor | null> {
    const pool = await this.readyPool();
    const current = await this.getDoctorById(id);
    if (!current) return null;
    await pool.query("DELETE FROM doctors WHERE id = $1", [id]);
    return current;
  }

  async addCertificate(doctorId: string, input: AddCertificateInput): Promise<Certificate | null> {
    const pool = await this.readyPool();
    const doc = await this.getDoctorById(doctorId);
    if (!doc) return null;

    const id = `cert-${randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query<CertificateRow>(
      `INSERT INTO certificates (id, doctor_id, title, issuer, year, image_url, description, uploaded_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
       RETURNING *`,
      [
        id,
        doctorId,
        input.title.trim(),
        input.issuer.trim(),
        input.year,
        input.imageUrl,
        input.description?.trim() || null,
      ]
    );
    await pool.query("UPDATE doctors SET updated_at = NOW() WHERE id = $1", [doctorId]);
    return mapCertificate(rows[0]);
  }

  async updateCertificate(
    doctorId: string,
    certificateId: string,
    input: UpdateCertificateInput
  ): Promise<Certificate | null> {
    const pool = await this.readyPool();
    const { rows: curRows } = await pool.query<CertificateRow>(
      "SELECT * FROM certificates WHERE id = $1 AND doctor_id = $2",
      [certificateId, doctorId]
    );
    if (!curRows[0]) return null;
    const cur = curRows[0];
    const { rows } = await pool.query<CertificateRow>(
      `UPDATE certificates
       SET title = $3, issuer = $4, year = $5, description = $6, is_public = $7, sort_order = $8
       WHERE id = $1 AND doctor_id = $2
       RETURNING *`,
      [
        certificateId,
        doctorId,
        input.title !== undefined ? input.title.trim() : cur.title,
        input.issuer !== undefined ? input.issuer.trim() : cur.issuer,
        input.year !== undefined ? input.year : cur.year,
        input.description !== undefined ? input.description.trim() || null : cur.description,
        input.isPublic !== undefined ? input.isPublic : cur.is_public ?? true,
        input.sortOrder !== undefined ? input.sortOrder : cur.sort_order ?? 0,
      ]
    );
    await pool.query("UPDATE doctors SET updated_at = NOW() WHERE id = $1", [doctorId]);
    return mapCertificate(rows[0]);
  }

  async deleteCertificate(doctorId: string, certificateId: string): Promise<Certificate | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<CertificateRow>(
      "DELETE FROM certificates WHERE id = $1 AND doctor_id = $2 RETURNING *",
      [certificateId, doctorId]
    );
    if (!rows[0]) return null;
    await pool.query("UPDATE doctors SET updated_at = NOW() WHERE id = $1", [doctorId]);
    return mapCertificate(rows[0]);
  }

  async listLeads(options?: {
    status?: LeadStatus;
    source?: LeadSource;
    query?: string;
  }): Promise<Lead[]> {
    const pool = await this.readyPool();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (options?.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    if (options?.source) {
      params.push(options.source);
      conditions.push(`source = $${params.length}`);
    }
    if (options?.query?.trim()) {
      params.push(`%${options.query.trim().toLowerCase()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(full_name) LIKE ${p} OR LOWER(phone) LIKE ${p} OR LOWER(COALESCE(email,'')) LIKE ${p} OR LOWER(COALESCE(service_name,'')) LIKE ${p} OR LOWER(COALESCE(doctor_name,'')) LIKE ${p} OR LOWER(COALESCE(subject,'')) LIKE ${p} OR LOWER(COALESCE(message,'')) LIKE ${p} OR LOWER(notes) LIKE ${p})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await pool.query<LeadRow>(
      `SELECT * FROM leads ${where} ORDER BY created_at DESC`,
      params
    );
    return rows.map(mapLead);
  }

  async getLeadById(id: string): Promise<Lead | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<LeadRow>("SELECT * FROM leads WHERE id = $1", [id]);
    return rows[0] ? mapLead(rows[0]) : null;
  }

  async createLead(input: CreateLeadInput): Promise<Lead> {
    const pool = await this.readyPool();
    let serviceName: string | null = null;
    let doctorName: string | null = null;

    if (input.serviceId) {
      const { rows } = await pool.query<{ title: string }>(
        "SELECT title FROM services WHERE id = $1 OR slug = $1 LIMIT 1",
        [input.serviceId]
      );
      serviceName = rows[0]?.title ?? null;
    }
    if (input.doctorId) {
      const { rows } = await pool.query<{ full_name: string }>(
        "SELECT full_name FROM doctors WHERE id = $1 OR slug = $1 LIMIT 1",
        [input.doctorId]
      );
      doctorName = rows[0]?.full_name ?? null;
    }

    const id = `lead-${randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query<LeadRow>(
      `INSERT INTO leads (id, full_name, phone, email, service_id, service_name, doctor_id, doctor_name, preferred_date, subject, message, source, status, notes, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'new', '', NOW(), NOW())
       RETURNING *`,
      [
        id,
        input.fullName.trim(),
        input.phone.trim(),
        input.email?.trim() || null,
        input.serviceId || null,
        serviceName,
        input.doctorId || null,
        doctorName,
        input.preferredDate || null,
        input.subject?.trim() || null,
        input.message?.trim() || null,
        input.source,
      ]
    );
    return mapLead(rows[0]);
  }

  async updateLead(id: string, input: UpdateLeadInput): Promise<Lead | null> {
    const pool = await this.readyPool();
    const current = await this.getLeadById(id);
    if (!current) return null;

    const { rows } = await pool.query<LeadRow>(
      `UPDATE leads
       SET status = $2, notes = $3, phone = $4, email = $5, full_name = $6, updated_at = NOW()
       WHERE id = $1
       RETURNING *`,
      [
        id,
        input.status ?? current.status,
        input.notes !== undefined ? input.notes : current.notes,
        input.phone !== undefined ? input.phone : current.phone,
        input.email !== undefined ? input.email : (current.email ?? null),
        input.fullName !== undefined ? input.fullName : current.fullName,
      ]
    );
    return mapLead(rows[0]);
  }

  async deleteLead(id: string): Promise<boolean> {
    const pool = await this.readyPool();
    const { rowCount } = await pool.query("DELETE FROM leads WHERE id = $1", [id]);
    return (rowCount ?? 0) > 0;
  }

  async listBlogPosts(options?: {
    publishedOnly?: boolean;
    category?: BlogCategory;
    query?: string;
    featuredOnly?: boolean;
    limit?: number;
  }): Promise<BlogPost[]> {
    const pool = await this.readyPool();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (options?.publishedOnly) {
      conditions.push("published = TRUE");
    }
    if (options?.featuredOnly) {
      conditions.push("featured = TRUE");
    }
    if (options?.category) {
      params.push(options.category);
      conditions.push(`category = $${params.length}`);
    }
    if (options?.query?.trim()) {
      params.push(`%${options.query.trim().toLowerCase()}%`);
      const p = `$${params.length}`;
      conditions.push(
        `(LOWER(title) LIKE ${p} OR LOWER(excerpt) LIKE ${p} OR LOWER(category) LIKE ${p} OR LOWER(tags::text) LIKE ${p})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const limitClause =
      typeof options?.limit === "number" && options.limit > 0
        ? `LIMIT ${Math.floor(options.limit)}`
        : "";

    const { rows } = await pool.query<BlogPostRow>(
      `SELECT * FROM blog_posts ${where} ORDER BY published_at DESC ${limitClause}`,
      params
    );
    return rows.map(mapBlogPost);
  }

  async getBlogPostBySlug(
    slug: string,
    options?: { includeDrafts?: boolean }
  ): Promise<BlogPost | null> {
    const pool = await this.readyPool();
    const extra = options?.includeDrafts ? "" : "AND published = TRUE";
    const { rows } = await pool.query<BlogPostRow>(
      `SELECT * FROM blog_posts WHERE slug = $1 ${extra}`,
      [slug]
    );
    return rows[0] ? mapBlogPost(rows[0]) : null;
  }

  async getBlogPostById(id: string): Promise<BlogPost | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<BlogPostRow>("SELECT * FROM blog_posts WHERE id = $1", [id]);
    return rows[0] ? mapBlogPost(rows[0]) : null;
  }

  async getRecommendedBlogPosts(slug: string, limit = 3): Promise<BlogPost[]> {
    const posts = await this.listBlogPosts({ publishedOnly: true });
    const current = posts.find((p) => p.slug === slug);
    if (!current) return posts.slice(0, limit);
    return pickRecommendedPosts(current, posts, limit);
  }

  async createBlogPost(input: CreateBlogPostInput): Promise<BlogPost> {
    const pool = await this.readyPool();
    const base = slugify(input.slug?.trim() || input.title) || `post-${randomUUID().slice(0, 6)}`;
    const { rows: existing } = await pool.query<{ slug: string }>(
      "SELECT slug FROM blog_posts WHERE slug LIKE $1",
      [`${base}%`]
    );
    const taken = new Set(existing.map((r) => r.slug));
    let slug = base;
    let counter = 2;
    while (taken.has(slug)) {
      slug = `${base}-${counter}`;
      counter += 1;
    }

    const minutes = estimateReadTimeMinutes(input.sections);
    const id = `post-${randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query<BlogPostRow>(
      `INSERT INTO blog_posts (id, slug, category, tags, read_time_minutes, read_time, title, excerpt, author_name, author_role, cover_image_url, cover_image_alt, published_at, updated_at, published, featured, tone, sections)
       VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), $14, $15, $16, $17::jsonb)
       RETURNING *`,
      [
        id,
        slug,
        input.category,
        JSON.stringify(input.tags ?? []),
        minutes,
        formatReadTimeUk(minutes),
        input.title.trim(),
        input.excerpt.trim(),
        input.authorName.trim(),
        input.authorRole.trim(),
        input.coverImageUrl?.trim() || "/images/clinic-interior.jpg",
        input.coverImageAlt?.trim() || input.title.trim(),
        input.publishedAt?.trim() || new Date().toISOString(),
        input.published ?? true,
        Boolean(input.featured),
        input.tone ?? "blue",
        JSON.stringify(input.sections),
      ]
    );
    return mapBlogPost(rows[0]);
  }

  async updateBlogPost(id: string, input: UpdateBlogPostInput): Promise<BlogPost | null> {
    const pool = await this.readyPool();
    const current = await this.getBlogPostById(id);
    if (!current) return null;

    let nextSlug = current.slug;
    if (input.slug?.trim() || (input.title && input.title.trim() !== current.title)) {
      const base =
        slugify(input.slug?.trim() || input.title || current.title) || current.slug;
      const { rows: existing } = await pool.query<{ slug: string }>(
        "SELECT slug FROM blog_posts WHERE slug LIKE $1 AND id <> $2",
        [`${base}%`, id]
      );
      const taken = new Set(existing.map((r) => r.slug));
      nextSlug = base;
      let counter = 2;
      while (taken.has(nextSlug)) {
        nextSlug = `${base}-${counter}`;
        counter += 1;
      }
    }

    const nextSections = input.sections ?? current.sections;
    const minutes = estimateReadTimeMinutes(nextSections);

    const { rows } = await pool.query<BlogPostRow>(
      `UPDATE blog_posts
       SET slug = $2,
           category = $3,
           tags = $4::jsonb,
           read_time_minutes = $5,
           read_time = $6,
           title = $7,
           excerpt = $8,
           author_name = $9,
           author_role = $10,
           cover_image_url = $11,
           cover_image_alt = $12,
           published_at = $13,
           updated_at = NOW(),
           published = $14,
           featured = $15,
           tone = $16,
           sections = $17::jsonb
       WHERE id = $1
       RETURNING *`,
      [
        id,
        nextSlug,
        input.category ?? current.category,
        JSON.stringify(input.tags ?? current.tags),
        minutes,
        formatReadTimeUk(minutes),
        input.title !== undefined ? input.title.trim() : current.title,
        input.excerpt !== undefined ? input.excerpt.trim() : current.excerpt,
        input.authorName !== undefined ? input.authorName.trim() : current.authorName,
        input.authorRole !== undefined ? input.authorRole.trim() : current.authorRole,
        input.coverImageUrl !== undefined
          ? input.coverImageUrl.trim() || current.coverImageUrl
          : current.coverImageUrl,
        input.coverImageAlt !== undefined ? input.coverImageAlt.trim() : current.coverImageAlt,
        input.publishedAt !== undefined ? input.publishedAt : current.publishedAt,
        input.published !== undefined ? input.published : current.published,
        input.featured !== undefined ? input.featured : current.featured,
        input.tone ?? current.tone,
        JSON.stringify(nextSections),
      ]
    );
    return mapBlogPost(rows[0]);
  }

  async deleteBlogPost(id: string): Promise<BlogPost | null> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<BlogPostRow>(
      "DELETE FROM blog_posts WHERE id = $1 RETURNING *",
      [id]
    );
    return rows[0] ? mapBlogPost(rows[0]) : null;
  }

  async addSubscriber(
    email: string
  ): Promise<{ subscriber: NewsletterSubscriber; alreadySubscribed: boolean }> {
    const pool = await this.readyPool();
    const normalized = email.trim().toLowerCase();
    const { rows: existing } = await pool.query<{
      id: string;
      email: string;
      subscribed_at: Date | string;
    }>("SELECT * FROM newsletter_subscribers WHERE email = $1", [normalized]);

    if (existing[0]) {
      return {
        subscriber: {
          id: existing[0].id,
          email: existing[0].email,
          subscribedAt: toIso(existing[0].subscribed_at),
        },
        alreadySubscribed: true,
      };
    }

    const id = `sub-${randomUUID().slice(0, 8)}`;
    const { rows } = await pool.query<{
      id: string;
      email: string;
      subscribed_at: Date | string;
    }>(
      `INSERT INTO newsletter_subscribers (id, email, subscribed_at)
       VALUES ($1, $2, NOW()) RETURNING *`,
      [id, normalized]
    );
    return {
      subscriber: {
        id: rows[0].id,
        email: rows[0].email,
        subscribedAt: toIso(rows[0].subscribed_at),
      },
      alreadySubscribed: false,
    };
  }

  async listSubscribers(): Promise<NewsletterSubscriber[]> {
    const pool = await this.readyPool();
    const { rows } = await pool.query<{
      id: string;
      email: string;
      subscribed_at: Date | string;
    }>("SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC");
    return rows.map((r) => ({
      id: r.id,
      email: r.email,
      subscribedAt: toIso(r.subscribed_at),
    }));
  }

  async deleteSubscriber(id: string): Promise<boolean> {
    const pool = await this.readyPool();
    const res = await pool.query("DELETE FROM newsletter_subscribers WHERE id = $1", [id]);
    return (res.rowCount ?? 0) > 0;
  }

  async getAnalytics(days: AnalyticsPeriodDays = 14): Promise<AnalyticsSummary> {
    const pool = await this.readyPool();
    const today = new Date();
    const cutoff = new Date(today);
    cutoff.setUTCDate(cutoff.getUTCDate() - (days - 1));
    const cutoffIso = cutoff.toISOString().slice(0, 10);

    const [leadsRes, docStatsRes] = await Promise.all([
      pool.query<LeadRow>(
        "SELECT * FROM leads WHERE created_at >= $1::date ORDER BY created_at DESC",
        [cutoffIso]
      ),
      pool.query<{ active_doctors: string; total_certs: string }>(
        `SELECT
           (SELECT COUNT(*) FROM doctors WHERE active = TRUE)::text AS active_doctors,
           (SELECT COUNT(*) FROM certificates)::text AS total_certs`
      ),
    ]);

    const leads = leadsRes.rows;
    const statusOrder: LeadStatus[] = ["new", "contacted", "scheduled", "completed", "archived"];
    const sourceOrder: LeadSource[] = [
      "booking_page",
      "home_form",
      "contact_page",
      "floating_drawer",
    ];

    const statusCounts = new Map<LeadStatus, number>();
    const sourceCounts = new Map<LeadSource, number>();
    const serviceCounts = new Map<string, number>();
    const dayCounts = new Map<string, number>();

    for (const lead of leads) {
      statusCounts.set(lead.status, (statusCounts.get(lead.status) ?? 0) + 1);
      sourceCounts.set(lead.source, (sourceCounts.get(lead.source) ?? 0) + 1);
      const serviceLabel = lead.service_name || "Загальний запит";
      serviceCounts.set(serviceLabel, (serviceCounts.get(serviceLabel) ?? 0) + 1);
      const dayKey = toIso(lead.created_at).slice(0, 10);
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
    }

    const totalLeads = leads.length;
    const newLeads = statusCounts.get("new") ?? 0;
    const scheduledLeads = statusCounts.get("scheduled") ?? 0;
    const completedLeads = statusCounts.get("completed") ?? 0;
    const conversionRate =
      totalLeads === 0 ? 0 : Math.round(((scheduledLeads + completedLeads) / totalLeads) * 100);

    const last14Days: AnalyticsSummary["last14Days"] = [];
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
      activeDoctors: Number(docStatsRes.rows[0]?.active_doctors ?? "0"),
      totalCertificates: Number(docStatsRes.rows[0]?.total_certs ?? "0"),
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
    const pool = await this.readyPool();
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (options?.status) {
      params.push(options.status);
      conditions.push(`status = $${params.length}`);
    }
    if (options?.rating) {
      params.push(options.rating);
      conditions.push(`rating = $${params.length}`);
    }
    if (options?.source) {
      params.push(options.source);
      conditions.push(`source = $${params.length}`);
    }
    if (options?.query?.trim()) {
      params.push(`%${options.query.trim().toLowerCase()}%`);
      conditions.push(
        `(LOWER(author_name) LIKE $${params.length} OR LOWER(service_label) LIKE $${params.length} OR LOWER(quote) LIKE $${params.length})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const { rows } = await pool.query<{
      id: string;
      author_name: string;
      service_label: string;
      rating: number;
      quote: string;
      status: ReviewStatus;
      source: ReviewSource;
      date_label: string;
      avatar_bg: string;
      avatar_text: string;
      avatar_url: string | null;
      google_maps_url: string | null;
      verified_label: string | null;
      created_at: Date | string;
      updated_at: Date | string;
    }>(`SELECT * FROM reviews ${whereClause} ORDER BY created_at DESC`, params);

    return rows.map((r) => ({
      id: r.id,
      authorName: r.author_name,
      serviceLabel: r.service_label,
      rating: r.rating,
      quote: r.quote,
      status: r.status,
      source: r.source,
      dateLabel: r.date_label,
      avatarBg: r.avatar_bg,
      avatarText: r.avatar_text,
      avatarUrl: r.avatar_url ?? undefined,
      googleMapsUrl: r.google_maps_url ?? undefined,
      verifiedLabel: r.verified_label ?? undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    }));
  }

  async createReview(input: CreateReviewInput): Promise<PatientReview> {
    const pool = await this.readyPool();
    const id = `rev-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();
    const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
    const status: ReviewStatus = input.status ?? "pending";
    const source: ReviewSource = input.source ?? "site_form";
    const serviceLabel = input.serviceLabel?.trim() || "Пацієнт клініки";
    const googleMapsUrl = input.googleMapsUrl?.trim() || null;
    const avatarUrl = input.avatarUrl?.trim() || null;
    const avatarBg = input.avatarBg?.trim() || "#1a73e8";
    const dateLabel =
      input.dateLabel?.trim() || (source === "google_seed" ? "Відгук у Google" : "Відгук пацієнта");
    const verifiedLabel =
      source === "google_seed" || Boolean(googleMapsUrl)
        ? "Підтверджений відгук на Google Картах"
        : "Відгук пацієнта VenOM";

    await pool.query(
      `INSERT INTO reviews (id, author_name, service_label, rating, quote, status, source, date_label, avatar_bg, avatar_text, avatar_url, google_maps_url, verified_label, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'text-white', $10, $11, $12, $13, $14)`,
      [id, input.authorName.trim(), serviceLabel, rating, input.quote.trim(), status, source, dateLabel, avatarBg, avatarUrl, googleMapsUrl, verifiedLabel, now, now]
    );

    return {
      id,
      authorName: input.authorName.trim(),
      serviceLabel,
      rating,
      quote: input.quote.trim(),
      status,
      source,
      dateLabel,
      avatarBg,
      avatarText: "text-white",
      avatarUrl: avatarUrl ?? undefined,
      googleMapsUrl: googleMapsUrl ?? undefined,
      verifiedLabel,
      createdAt: now,
      updatedAt: now,
    };
  }

  async updateReview(id: string, input: UpdateReviewInput): Promise<PatientReview | null> {
    const pool = await this.readyPool();
    const { rows: existingRows } = await pool.query<{ id: string }>(
      "SELECT id FROM reviews WHERE id = $1",
      [id]
    );
    if (existingRows.length === 0) return null;

    const sets: string[] = [];
    const params: unknown[] = [];

    if (input.status !== undefined) {
      params.push(input.status);
      sets.push(`status = $${params.length}`);
    }
    if (input.authorName !== undefined) {
      params.push(input.authorName.trim());
      sets.push(`author_name = $${params.length}`);
    }
    if (input.serviceLabel !== undefined) {
      params.push(input.serviceLabel.trim() || "Пацієнт клініки");
      sets.push(`service_label = $${params.length}`);
    }
    if (input.rating !== undefined) {
      params.push(Math.min(5, Math.max(1, Math.round(input.rating))));
      sets.push(`rating = $${params.length}`);
    }
    if (input.quote !== undefined) {
      params.push(input.quote.trim());
      sets.push(`quote = $${params.length}`);
    }
    if (input.googleMapsUrl !== undefined) {
      params.push(input.googleMapsUrl.trim() || null);
      sets.push(`google_maps_url = $${params.length}`);
    }
    if (input.avatarUrl !== undefined) {
      params.push(input.avatarUrl.trim() || null);
      sets.push(`avatar_url = $${params.length}`);
    }
    if (input.avatarBg !== undefined && input.avatarBg.trim()) {
      params.push(input.avatarBg.trim());
      sets.push(`avatar_bg = $${params.length}`);
    }
    if (input.dateLabel !== undefined) {
      params.push(input.dateLabel.trim() || "Відгук у Google");
      sets.push(`date_label = $${params.length}`);
    }
    if (input.source !== undefined) {
      params.push(input.source);
      sets.push(`source = $${params.length}`);
    }

    params.push(new Date().toISOString());
    sets.push(`updated_at = $${params.length}`);
    params.push(id);

    const { rows } = await pool.query<{
      id: string;
      author_name: string;
      service_label: string;
      rating: number;
      quote: string;
      status: ReviewStatus;
      source: ReviewSource;
      date_label: string;
      avatar_bg: string;
      avatar_text: string;
      avatar_url: string | null;
      google_maps_url: string | null;
      verified_label: string | null;
      created_at: Date | string;
      updated_at: Date | string;
    }>(`UPDATE reviews SET ${sets.join(", ")} WHERE id = $${params.length} RETURNING *`, params);

    const r = rows[0];
    if (!r) return null;
    return {
      id: r.id,
      authorName: r.author_name,
      serviceLabel: r.service_label,
      rating: r.rating,
      quote: r.quote,
      status: r.status,
      source: r.source,
      dateLabel: r.date_label,
      avatarBg: r.avatar_bg,
      avatarText: r.avatar_text,
      avatarUrl: r.avatar_url ?? undefined,
      googleMapsUrl: r.google_maps_url ?? undefined,
      verifiedLabel: r.verified_label ?? undefined,
      createdAt: new Date(r.created_at).toISOString(),
      updatedAt: new Date(r.updated_at).toISOString(),
    };
  }

  async deleteReview(id: string): Promise<boolean> {
    const pool = await this.readyPool();
    const res = await pool.query("DELETE FROM reviews WHERE id = $1", [id]);
    return (res.rowCount ?? 0) > 0;
  }

  async resetWithSeed(store: ClinicStore): Promise<void> {
    const pool = await this.readyPool();
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      await client.query(
        "TRUNCATE certificates, doctors, services, service_categories, leads, blog_posts, newsletter_subscribers, clinic_settings CASCADE"
      );
      await client.query(
        "INSERT INTO clinic_settings (id, data) VALUES ('default', $1::jsonb)",
        [JSON.stringify(store.clinic)]
      );
      for (let i = 0; i < store.serviceCategories.length; i++) {
        const cat = store.serviceCategories[i];
        await client.query(
          "INSERT INTO service_categories (slug, title, short_title, summary, sort_order) VALUES ($1, $2, $3, $4, $5)",
          [cat.slug, cat.title, cat.shortTitle, cat.summary, i]
        );
      }
      for (let i = 0; i < store.services.length; i++) {
        const s = store.services[i];
        await client.query(
          `INSERT INTO services (id, slug, category, title, note, price_label, duration_min, icon, featured, sort_order)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
          [s.id, s.slug, s.category, s.title, s.note, s.priceLabel, s.durationMin ?? null, s.icon, Boolean(s.featured), i]
        );
      }
      for (const doc of store.doctors) {
        await client.query(
          `INSERT INTO doctors (id, slug, full_name, short_role, focus, specialty_badge, experience_years, bio, review_note, portrait_url, languages, active, updated_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13)`,
          [doc.id, doc.slug, doc.fullName, doc.shortRole, doc.focus, doc.specialtyBadge, doc.experienceYears, doc.bio, doc.reviewNote, doc.portraitUrl, JSON.stringify(doc.languages ?? []), doc.active, doc.updatedAt]
        );
        for (const cert of doc.certificates) {
          await client.query(
            `INSERT INTO certificates (id, doctor_id, title, issuer, year, image_url, description, uploaded_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [cert.id, doc.id, cert.title, cert.issuer, cert.year, cert.imageUrl, cert.description ?? null, cert.uploadedAt]
          );
        }
      }
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  }
}
