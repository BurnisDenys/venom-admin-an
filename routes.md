ROUTES: 
Application Route Map (Next.js App Router)1. Public Routes (Minimal Copy, High Visual Clarity)RoutePageCore Sections (Reference-Aligned)/HomeHero (short value prop + booking CTA) → Core specialties → Featured doctors → Trust metrics (4.8 rating, 143+ reviews) → Location/contact strip/servicesServicesCategory filters (Ultrasound, Cardiology, Phlebology, etc.) → Compact service cards with pricing & booking CTA (based on services.html)/services/[slug]Service DetailBrief overview (3–4 bullets), what's included, price, booking CTA, matching doctors/doctorsDoctorsDoctor grid with portrait, specialty, experience, and profile link/doctors/[slug]Doctor ProfilePortrait + name + specialty + highlights + Certificates Gallery (with lightbox) + "Book with Doctor" CTA/aboutAboutMinimal copy: 2-sentence mission, clinic/equipment photos, Google review highlights/contactsContactsAddress, map embed, phone, email, working hours, compact contact formThe floating contact button (call / callback form / messengers) is rendered globally across all public routes.

2. Admin Routes (Protected)RoutePurposeCore Functionality/admin/loginSign InClinic administrator authentication/adminDashboard / AnalyticsKPI cards (leads, conversion, top services), lead volume chart/admin/leadsLeadsLead list, status filters (New, In Progress, Booked, Archived), quick actions/admin/doctorsDoctors ListTable of doctors, visibility toggles, edit links/admin/doctors/newCreate DoctorForm for doctor profile + photo and certificate uploads/admin/doctors/[id]Edit DoctorUpdate profile details, add/remove/reorder certificates/admin/servicesServices ManagerCreate/edit services, categories, and pricing/admin/settingsSettingsContact info, working hours, Telegram/Viber/Instagram links

3. API Route Handlers

POST /api/leads — submit a lead from forms or the floating contact widget.
GET /api/leads / PATCH /api/leads/[id] — list and update lead statuses (admin only).
GET /api/doctors / POST /api/doctors — list and create doctors.
GET /api/doctors/[id] / PATCH /api/doctors/[id] / DELETE /api/doctors/[id] — manage doctor profile and certificate items.
POST /api/upload — upload doctor photos and certificate files.
GET /api/analytics — aggregated lead metrics for the admin dashboard.