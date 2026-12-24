import dotenv from "dotenv";
import { createSeedStore } from "../src/lib/clinic-seed-data";
import { getRepository } from "../src/lib/db";

dotenv.config({ path: ".env.local" });
dotenv.config();

async function main() {
  const store = createSeedStore();
  const repo = getRepository();
  const existingLeads = await repo.listLeads().catch(() => []);
  if (existingLeads.length > 0) {
    store.leads = existingLeads;
  }
  await repo.resetWithSeed(store);

  console.log(
    `Seeded VenOM store: ${store.services.length} services, ${store.doctors.length} doctors, ${store.leads.length} leads.`
  );
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
