import { randomBytes, randomUUID, scryptSync } from "crypto";
import { readFile } from "fs/promises";
import path from "path";
import type { Pool } from "pg";
import { createDefaultBlogPosts } from "@/lib/blog-data";
import { createSeedStore } from "@/lib/clinic-seed-data";
import { GOOGLE_REVIEWS_UK } from "@/lib/home-uk";
import type { ClinicStore } from "@/lib/types";
import { getInitPromise, setInitPromise } from "./pg-pool";

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS clinic_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  data JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_categories (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  short_title TEXT NOT NULL,
  summary TEXT NOT NULL,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL REFERENCES service_categories(slug) ON DELETE RESTRICT,
  title TEXT NOT NULL,
  note TEXT NOT NULL,
  price_label TEXT NOT NULL,
  duration_min INT,
  icon TEXT NOT NULL DEFAULT 'stethoscope',
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order INT NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS doctors (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  short_role TEXT NOT NULL,
  focus TEXT NOT NULL,
  specialty_badge TEXT NOT NULL,
  experience_years INT,
  bio TEXT NOT NULL DEFAULT '',
  review_note TEXT NOT NULL DEFAULT '',
  portrait_url TEXT,
  languages JSONB NOT NULL DEFAULT '[]'::jsonb,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS certificates (
  id TEXT PRIMARY KEY,
  doctor_id TEXT NOT NULL REFERENCES doctors(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  issuer TEXT NOT NULL,
  year INT NOT NULL,
  image_url TEXT NOT NULL,
  description TEXT,
  is_public BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INT NOT NULL DEFAULT 0,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE certificates ADD COLUMN IF NOT EXISTS is_public BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE certificates ADD COLUMN IF NOT EXISTS sort_order INT NOT NULL DEFAULT 0;
ALTER TABLE doctors ADD COLUMN IF NOT EXISTS education TEXT NOT NULL DEFAULT '';
ALTER TABLE services ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE services ADD COLUMN IF NOT EXISTS prep_note TEXT;
ALTER TABLE services ADD COLUMN IF NOT EXISTS detail_content JSONB;

CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT,
  service_id TEXT,
  service_name TEXT,
  doctor_id TEXT,
  doctor_name TEXT,
  preferred_date TEXT,
  subject TEXT,
  message TEXT,
  source TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at ON leads(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_status ON leads(status);

CREATE TABLE IF NOT EXISTS blog_posts (
  id TEXT PRIMARY KEY,
  slug TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL,
  tags JSONB NOT NULL DEFAULT '[]'::jsonb,
  read_time_minutes INT NOT NULL DEFAULT 3,
  read_time TEXT NOT NULL,
  title TEXT NOT NULL,
  excerpt TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  cover_image_url TEXT NOT NULL,
  cover_image_alt TEXT NOT NULL DEFAULT '',
  published_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  published BOOLEAN NOT NULL DEFAULT TRUE,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  tone TEXT NOT NULL DEFAULT 'blue',
  sections JSONB NOT NULL DEFAULT '[]'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_blog_posts_published_at ON blog_posts(published_at DESC);

CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  subscribed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  totp_secret TEXT,
  totp_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  totp_recovery_codes JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE admin_users
  ADD COLUMN IF NOT EXISTS totp_recovery_codes JSONB NOT NULL DEFAULT '[]'::jsonb;

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires_at ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  user_email TEXT NOT NULL,
  user_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY,
  author_name TEXT NOT NULL,
  service_label TEXT NOT NULL DEFAULT 'Пацієнт клініки',
  rating INT NOT NULL DEFAULT 5,
  quote TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  source TEXT NOT NULL DEFAULT 'site_form',
  date_label TEXT NOT NULL DEFAULT 'Відгук пацієнта',
  avatar_bg TEXT NOT NULL DEFAULT 'bg-[#e8f0fe]',
  avatar_text TEXT NOT NULL DEFAULT 'text-[#0b63f6]',
  avatar_url TEXT,
  google_maps_url TEXT,
  verified_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE reviews
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

CREATE INDEX IF NOT EXISTS idx_reviews_status ON reviews(status);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON reviews(created_at DESC);
`;

export function hashPasswordScrypt(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, Buffer.from(salt, "hex"), 64).toString("hex");
  return `${salt}:${derived}`;
}

async function loadInitialStore(): Promise<ClinicStore> {
  const jsonPath = process.env.DATA_STORE_PATH?.trim()
    ? path.resolve(process.cwd(), process.env.DATA_STORE_PATH.trim())
    : path.join(process.cwd(), "data", "venom-store.json");
  try {
    const raw = await readFile(jsonPath, "utf8");
    const parsed = JSON.parse(raw) as ClinicStore;
    if (parsed && Array.isArray(parsed.doctors)) {
      if (!Array.isArray(parsed.blogPosts)) {
        parsed.blogPosts = createDefaultBlogPosts();
      }
      if (!Array.isArray(parsed.subscribers)) {
        parsed.subscribers = [];
      }
      return parsed;
    }
  } catch {
    // Fallback to seed store when JSON file is absent
  }
  const seed = createSeedStore();
  if (!Array.isArray(seed.blogPosts)) {
    seed.blogPosts = createDefaultBlogPosts();
  }
  return seed;
}

export async function ensurePostgresReady(pool: Pool): Promise<void> {
  const existing = getInitPromise();
  if (existing) {
    return existing;
  }

  const init = (async () => {
    await pool.query(SCHEMA_SQL);

    // Seed clinic data if clinic_settings is empty
    const { rows: clinicRows } = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM clinic_settings"
    );
    if (Number(clinicRows[0]?.count ?? "0") === 0) {
      const store = await loadInitialStore();
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        await client.query(
          `INSERT INTO clinic_settings (id, data) VALUES ('default', $1::jsonb)
           ON CONFLICT (id) DO NOTHING`,
          [JSON.stringify(store.clinic)]
        );

        for (let i = 0; i < store.serviceCategories.length; i++) {
          const cat = store.serviceCategories[i];
          await client.query(
            `INSERT INTO service_categories (slug, title, short_title, summary, sort_order)
             VALUES ($1, $2, $3, $4, $5) ON CONFLICT (slug) DO NOTHING`,
            [cat.slug, cat.title, cat.shortTitle, cat.summary, i]
          );
        }

        for (let i = 0; i < store.services.length; i++) {
          const s = store.services[i];
          await client.query(
            `INSERT INTO services (id, slug, category, title, note, price_label, duration_min, icon, featured, sort_order)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING`,
            [
              s.id,
              s.slug,
              s.category,
              s.title,
              s.note,
              s.priceLabel,
              s.durationMin ?? null,
              s.icon,
              Boolean(s.featured),
              i,
            ]
          );
        }

        for (const doc of store.doctors) {
          await client.query(
            `INSERT INTO doctors (id, slug, full_name, short_role, focus, specialty_badge, experience_years, bio, review_note, portrait_url, languages, active, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12, $13) ON CONFLICT (id) DO NOTHING`,
            [
              doc.id,
              doc.slug,
              doc.fullName,
              doc.shortRole,
              doc.focus,
              doc.specialtyBadge,
              doc.experienceYears,
              doc.bio,
              doc.reviewNote,
              doc.portraitUrl,
              JSON.stringify(doc.languages ?? ["Українська"]),
              doc.active,
              doc.updatedAt || new Date().toISOString(),
            ]
          );
          for (const cert of doc.certificates ?? []) {
            await client.query(
              `INSERT INTO certificates (id, doctor_id, title, issuer, year, image_url, description, uploaded_at)
               VALUES ($1, $2, $3, $4, $5, $6, $7, $8) ON CONFLICT (id) DO NOTHING`,
              [
                cert.id,
                doc.id,
                cert.title,
                cert.issuer,
                cert.year,
                cert.imageUrl,
                cert.description ?? null,
                cert.uploadedAt || new Date().toISOString(),
              ]
            );
          }
        }

        for (const lead of store.leads ?? []) {
          await client.query(
            `INSERT INTO leads (id, full_name, phone, email, service_id, service_name, doctor_id, doctor_name, preferred_date, subject, message, source, status, notes, created_at, updated_at)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16) ON CONFLICT (id) DO NOTHING`,
            [
              lead.id,
              lead.fullName,
              lead.phone,
              lead.email ?? null,
              lead.serviceId ?? null,
              lead.serviceName ?? null,
              lead.doctorId ?? null,
              lead.doctorName ?? null,
              lead.preferredDate ?? null,
              lead.subject ?? null,
              lead.message ?? null,
              lead.source,
              lead.status,
              lead.notes ?? "",
              lead.createdAt || new Date().toISOString(),
              lead.updatedAt || new Date().toISOString(),
            ]
          );
        }

        for (const post of store.blogPosts ?? []) {
          await client.query(
            `INSERT INTO blog_posts (id, slug, category, tags, read_time_minutes, read_time, title, excerpt, author_name, author_role, cover_image_url, cover_image_alt, published_at, updated_at, published, featured, tone, sections)
             VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18::jsonb) ON CONFLICT (id) DO NOTHING`,
            [
              post.id,
              post.slug,
              post.category,
              JSON.stringify(post.tags ?? []),
              post.readTimeMinutes,
              post.readTime,
              post.title,
              post.excerpt,
              post.authorName,
              post.authorRole,
              post.coverImageUrl,
              post.coverImageAlt ?? "",
              post.publishedAt || new Date().toISOString(),
              post.updatedAt || new Date().toISOString(),
              post.published,
              Boolean(post.featured),
              post.tone || "blue",
              JSON.stringify(post.sections ?? []),
            ]
          );
        }

        for (const sub of store.subscribers ?? []) {
          await client.query(
            `INSERT INTO newsletter_subscribers (id, email, subscribed_at)
             VALUES ($1, $2, $3) ON CONFLICT (email) DO NOTHING`,
            [sub.id, sub.email, sub.subscribedAt || new Date().toISOString()]
          );
        }

        await client.query("COMMIT");
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      } finally {
        client.release();
      }
    }

    // Seed blog posts once for existing databases upgraded from pre-blog schema
    const { rows: blogCountRows } = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM blog_posts"
    );
    const { rows: seededFlagRows } = await pool.query<{ seeded: boolean }>(
      "SELECT COALESCE((data->>'blogSeeded')::boolean, FALSE) AS seeded FROM clinic_settings WHERE id = 'default'"
    );
    if (Number(blogCountRows[0]?.count ?? "0") === 0 && !seededFlagRows[0]?.seeded) {
      const store = await loadInitialStore();
      for (const post of store.blogPosts ?? []) {
        await pool.query(
          `INSERT INTO blog_posts (id, slug, category, tags, read_time_minutes, read_time, title, excerpt, author_name, author_role, cover_image_url, cover_image_alt, published_at, updated_at, published, featured, tone, sections)
           VALUES ($1, $2, $3, $4::jsonb, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18::jsonb) ON CONFLICT (id) DO NOTHING`,
          [
            post.id,
            post.slug,
            post.category,
            JSON.stringify(post.tags ?? []),
            post.readTimeMinutes,
            post.readTime,
            post.title,
            post.excerpt,
            post.authorName,
            post.authorRole,
            post.coverImageUrl,
            post.coverImageAlt ?? "",
            post.publishedAt || new Date().toISOString(),
            post.updatedAt || new Date().toISOString(),
            post.published,
            Boolean(post.featured),
            post.tone || "blue",
            JSON.stringify(post.sections ?? []),
          ]
        );
      }
      await pool.query(
        `UPDATE clinic_settings SET data = jsonb_set(data, '{blogSeeded}', 'true'::jsonb) WHERE id = 'default'`
      );
    }

    // Seed initial curated reviews once when reviews table is empty
    const { rows: reviewCountRows } = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM reviews"
    );
    const { rows: reviewsSeededRows } = await pool.query<{ seeded: boolean }>(
      "SELECT COALESCE((data->>'reviewsSeeded')::boolean, FALSE) AS seeded FROM clinic_settings WHERE id = 'default'"
    );
    if (Number(reviewCountRows[0]?.count ?? "0") === 0 && !reviewsSeededRows[0]?.seeded) {
      const now = new Date().toISOString();
      for (const rev of GOOGLE_REVIEWS_UK) {
        await pool.query(
          `INSERT INTO reviews (id, author_name, service_label, rating, quote, status, source, date_label, avatar_bg, avatar_text, google_maps_url, verified_label, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, 'approved', 'google_seed', $6, $7, $8, $9, $10, $11, $12) ON CONFLICT (id) DO NOTHING`,
          [
            rev.id,
            rev.authorName,
            rev.serviceLabel,
            rev.rating,
            rev.quote,
            rev.dateLabel,
            rev.avatarBg,
            rev.avatarText,
            rev.googleMapsUrl,
            rev.verifiedLabel,
            now,
            now,
          ]
        );
      }
      await pool.query(
        `UPDATE clinic_settings SET data = jsonb_set(data, '{reviewsSeeded}', 'true'::jsonb) WHERE id = 'default'`
      );
    }

    // Seed initial super_admin if admin_users is empty
    const { rows: userRows } = await pool.query<{ count: string }>(
      "SELECT COUNT(*)::text AS count FROM admin_users"
    );
    if (Number(userRows[0]?.count ?? "0") === 0) {
      const email = (process.env.ADMIN_EMAIL?.trim() || "admin@venomclinic.com").toLowerCase();
      const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
      const envPass = process.env.ADMIN_PASSWORD || "change-me-in-env-local";
      const passwordHash = envHash || hashPasswordScrypt(envPass);
      await pool.query(
        `INSERT INTO admin_users (id, email, full_name, password_hash, role, active)
         VALUES ($1, $2, $3, $4, 'super_admin', TRUE)
         ON CONFLICT (email) DO NOTHING`,
        [randomUUID(), email, "Головний адміністратор", passwordHash]
      );
    }
  })();

  setInitPromise(init);
  return init;
}
