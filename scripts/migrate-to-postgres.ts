import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { getPool, isPostgresConfigured } from "../src/lib/db/pg-pool";
import { ensurePostgresReady } from "../src/lib/db/pg-schema";

async function main() {
  if (!isPostgresConfigured()) {
    console.error("DATABASE_URL is not set. Add it to .env.local and try again.");
    process.exit(1);
  }
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rows } = await pool.query<{
    doctors: string;
    services: string;
    posts: string;
    leads: string;
    users: string;
  }>(`
    SELECT
      (SELECT COUNT(*) FROM doctors)::text AS doctors,
      (SELECT COUNT(*) FROM services)::text AS services,
      (SELECT COUNT(*) FROM blog_posts)::text AS posts,
      (SELECT COUNT(*) FROM leads)::text AS leads,
      (SELECT COUNT(*) FROM admin_users)::text AS users
  `);
  console.log("PostgreSQL migration & seed complete:", rows[0]);
  await pool.end();
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
