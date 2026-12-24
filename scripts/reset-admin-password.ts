import { randomUUID } from "crypto";
import { config } from "dotenv";
config({ path: ".env.local" });
config();

import { getPool, isPostgresConfigured } from "../src/lib/db/pg-pool";
import { ensurePostgresReady, hashPasswordScrypt } from "../src/lib/db/pg-schema";

async function main() {
  if (!isPostgresConfigured()) {
    console.error("DATABASE_URL is not set in .env.local");
    process.exit(1);
  }

  const email = (process.env.ADMIN_EMAIL?.trim() || "admin@venomclinic.com").toLowerCase();
  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim();
  const envPass = process.env.ADMIN_PASSWORD;

  if (!envHash && !envPass) {
    console.error("Set ADMIN_PASSWORD or ADMIN_PASSWORD_HASH in .env.local");
    process.exit(1);
  }

  const passwordHash = envHash || hashPasswordScrypt(envPass!);
  const pool = getPool();
  await ensurePostgresReady(pool);

  await pool.query(
    `INSERT INTO admin_users (id, email, full_name, password_hash, role, active, updated_at)
     VALUES ($1, $2, 'Головний адміністратор', $3, 'super_admin', TRUE, NOW())
     ON CONFLICT (email) DO UPDATE
     SET password_hash = EXCLUDED.password_hash,
         active = TRUE,
         updated_at = NOW()`,
    [randomUUID(), email, passwordHash]
  );

  console.log(`Admin password synced for ${email} (role: super_admin).`);
  await pool.end();
}

main().catch((err) => {
  console.error("Failed to reset admin password:", err);
  process.exit(1);
});
