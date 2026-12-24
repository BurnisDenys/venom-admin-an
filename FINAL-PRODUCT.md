FINAL PRODUCT: VenOM Medical Center (Next.js)

1. Concept & Goal

Build a fast, modern, and visually clean web application in Next.js (App Router + TypeScript + Tailwind CSS) for VenOM Medical Center (Drohobych, Ukraine).

Design Reference: Faithfully reproduce the visual system, typography, spacing, layout grid, color palette, and UI patterns from the provided HTML references / photos (including services.html — clean medical minimalism, generous whitespace, and clear hierarchy).

Content Rule: Minimal copy. No walls of text — only concise headings, short bullets, key metrics, photos, icons, and clear CTAs.

2. Core Product Requirements

A. Floating Contact Button (Global Access)

Persistent floating contact button in the bottom-right corner across all public pages.

Opens a compact quick-action menu:

Direct call (tel:+380678049495)

Quick callback form (Name + Phone, 2 fields)

Messengers (Telegram / Viber)

B. Doctors & Certificates

/doctors — clean doctor cards: photo, name, specialty, experience.

/doctors/[slug] — doctor profile view must include a "Certificates & Diplomas" section:

Thumbnail gallery of certificates.

Full-screen lightbox modal with navigation and zoom support.

Ability to upload, reorder, and manage certificates in the admin panel.

C. Simple & Intuitive Admin Panel (/admin)

A minimal, low-friction back office where clinic staff can complete tasks in 1–2 clicks:

Overview & Analytics (/admin)

KPI cards: new leads today, monthly leads, active doctors, top services.

Simple lead volume chart over time (Recharts).

Lead source breakdown (website form, floating button, doctor profile).

Leads (/admin/leads)

Lead table: Name, Phone, Requested Service/Doctor, Date/Time, Status.

One-click status updates: New → In Progress → Booked → Archived.

Search and status filtering.

Doctors Management (/admin/doctors)

Full doctor list with Add / Edit / Hide / Delete actions.

Fields: Full name, photo, specialty, experience, short bio (2–3 sentences), schedule, linked services.

Certificates block: drag-and-drop image/PDF upload, title/year label, reordering, deletion.

Services & Pricing (/admin/services)

Categories and service items with price and duration.

Fast price updates and visibility toggles.

Clinic Settings (/admin/settings)

Phone, email, address, working hours, social/messenger links.

3. Tech Stack

Frontend: Next.js 14/15 (App Router), React, TypeScript

Styling: Tailwind CSS (aligned with the HTML/photo reference tokens)

Icons: Lucide React

Database / Backend: PostgreSQL / Supabase (or Prisma + SQLite/Postgres)

Auth: NextAuth / Supabase Auth (protected /admin routes)

Media Storage: Cloudinary / Supabase Storage / UploadThing (doctor portraits & certificates)

Charts: Recharts (admin analytics)

4. Implementation Steps for Developer / AI

Port the layout shell, header, footer, typography, and card components from the HTML/photo references into Next.js.

Populate initial clinic data from CLINIC_DATA.md while keeping copy minimal.

Implement all public routes from ROUTES.md, including the certificate lightbox on doctor pages and the global floating contact button.

Build the /admin panel with CRUD for doctors (including certificates), services, leads, and basic analytics.