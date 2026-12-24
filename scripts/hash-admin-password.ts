import { randomBytes, scryptSync } from "crypto";

const password = process.argv[2];
if (!password || password.length < 8) {
  console.error("Usage: npx tsx scripts/hash-admin-password.ts <password-min-8-chars>");
  process.exit(1);
}

const salt = randomBytes(16).toString("hex");
const derived = scryptSync(password, Buffer.from(salt, "hex"), 64).toString("hex");
console.log(`ADMIN_PASSWORD_HASH=${salt}:${derived}`);
