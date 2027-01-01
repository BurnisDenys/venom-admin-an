# VenOM Medical Center

Next.js (App Router, TypeScript, Tailwind CSS v4) website and protected `/admin` management portal for **VenOM Medical Center** (Drohobych, Ukraine).

Source of truth: [`clinic-data.md`](./clinic-data.md) (note: `FINAL-PRODUCT.md` and `routes.md` were empty in the workspace; routes and visual rhythm were aligned with `./reference/`).

## Quick Start

```bash
npm install
cp .env.example .env.local
# Edit .env.local with your admin email, session secret, and password hash
npm run seed
npm run dev
```

Generate a strong session secret and scrypt password hash:

```bash
openssl rand -hex 32
npx tsx scripts/hash-admin-password.ts "your-strong-password"
```

Put the outputs in `.env.local`:

```env
ADMIN_EMAIL=admin@venomclinic.com
ADMIN_SESSION_SECRET=<64-hex-char-secret>
ADMIN_PASSWORD_HASH=<saltHex:hashHex>
```

> `/admin` and all `/api/admin/*` routes are strictly denied if these environment variables are missing or invalid.

## Routes

### Public
- `/` — Home (hero, split booking form, trust stats, blue services showcase, specialists grid, review theme cards, CTA banner, FAQ)
- `/about` — Clinic story, principles, and highlights
- `/services` — Categorized diagnostic services with duration, editable price label, and direct booking links
- `/doctors` — Specialists directory
- `/doctors/[slug]` — Individual doctor profile with **Certificate Gallery & Lightbox Modal** (zoom 1×–3×, prev/next, keyboard shortcuts, empty-state fallback)
- `/book-appointment` — Appointment request form (supports `?service=` and `?doctor=` preselection) + booking FAQ
- `/contact` — Inquiry form, Drohobych clinic address, hours, phone/email, and map embed
- `/legal` & `/privacy-policy` — Draft medical website privacy policy

### Admin (Auth-Guarded)
- `/admin/login` — Sign-in screen
- `/admin` — Analytics overview (total/pending requests, conversion rate, 14-day trend chart, status/source/service breakdowns, recent leads)
- `/admin/doctors` — Doctors CRUD, portrait image upload, and certificate metadata + image uploads (JPG/PNG/WebP up to 5 MB)
- `/admin/leads` — Search, filter by status/source, status updates, internal notes, delete, and CSV export

## Persistence & Swapping Storage

- Default local adapter: `src/lib/db/repository.ts` (`JsonClinicRepository`) writing atomically to `data/venom-store.json` (git-ignored) and image uploads under `public/uploads/{doctors,certificates}/`.
- To switch to PostgreSQL / Prisma or Supabase + S3 in production, implement the `ClinicRepository` interface and swap the single instance exported from `src/lib/db/index.ts`.

## Commands

- `npm run dev` — Start local dev server (Turbopack)
- `npm run seed` — Seed `data/venom-store.json` from `src/lib/clinic-seed-data.ts`
- `npm run typecheck` — Run `tsc --noEmit`
- `npm run lint` — Run ESLint
- `npm run build` — Production build

## Remaining Manual Steps Before Launch

1. Set `ADMIN_EMAIL`, `ADMIN_SESSION_SECRET`, and `ADMIN_PASSWORD_HASH` in production hosting env vars.
2. Confirm exact **Saturday closing time** (`clinic-data.md` notes 09:00–14:00 to confirm).
3. Replace placeholder service price labels (`Confirm in /admin`) and expand `clinic-data.md` / store pricing.
4. Upload real **doctor portraits**, full bios/experience years, and **certificate images** via `/admin/doctors`.
5. Replace the hero gradient backdrop with approved clinic photography if desired, and review `/legal` privacy policy with legal counsel.
6. Verify whether persistent storage requires migrating `JsonClinicRepository` + local `public/uploads/` to a managed database and object storage (recommended for serverless hosts like Vercel).
# venom-an
# venom-admin-an
