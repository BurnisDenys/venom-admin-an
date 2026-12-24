import { createHash, randomBytes, randomUUID } from "crypto";
import { mkdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";
import { getPool, isPostgresConfigured } from "@/lib/db/pg-pool";
import { ensurePostgresReady, hashPasswordScrypt } from "@/lib/db/pg-schema";
import { hashRecoveryCode } from "@/lib/totp";
import type { AdminRole, AdminUser } from "@/lib/types";

const LOCAL_USERS_PATH = path.join(process.cwd(), "data", "venom-users.json");

async function readLocalUsers(): Promise<AdminUserRecord[]> {
  try {
    const raw = await readFile(LOCAL_USERS_PATH, "utf8");
    const parsed = JSON.parse(raw) as AdminUserRecord[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Initialize seed below
  }

  const now = new Date().toISOString();
  const envEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@venomclinic.com";
  const envPass = process.env.ADMIN_PASSWORD || "";
  const envHash = process.env.ADMIN_PASSWORD_HASH?.trim() || (envPass ? hashPasswordScrypt(envPass) : "");

  const seed: AdminUserRecord[] = [
    {
      id: "env-admin",
      email: envEmail,
      fullName: "Головний адміністратор",
      passwordHash: envHash,
      role: "super_admin",
      active: true,
      totpSecret: null,
      totpEnabled: false,
      totpRecoveryCodes: [],
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
  await writeLocalUsers(seed);
  return seed;
}

async function writeLocalUsers(users: AdminUserRecord[]): Promise<void> {
  await mkdir(path.dirname(LOCAL_USERS_PATH), { recursive: true });
  const tmp = `${LOCAL_USERS_PATH}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(users, null, 2), "utf8");
  await rename(tmp, LOCAL_USERS_PATH);
}

export type AdminUserRecord = AdminUser & {
  passwordHash: string;
  totpSecret: string | null;
  totpRecoveryCodes: string[];
};

export type AdminSessionInfo = {
  id: string;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  expiresAt: string;
};

type AdminUserRow = {
  id: string;
  email: string;
  full_name: string;
  password_hash: string;
  role: AdminRole;
  active: boolean;
  totp_secret: string | null;
  totp_enabled: boolean;
  totp_recovery_codes?: string[];
  last_login_at: Date | string | null;
  created_at: Date | string;
  updated_at: Date | string;
};

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function mapUser(row: AdminUserRow): AdminUserRecord {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    passwordHash: row.password_hash,
    role: row.role,
    active: row.active,
    totpSecret: row.totp_secret,
    totpEnabled: row.totp_enabled,
    totpRecoveryCodes: Array.isArray(row.totp_recovery_codes) ? row.totp_recovery_codes : [],
    lastLoginAt: toIso(row.last_login_at),
    createdAt: toIso(row.created_at) ?? new Date().toISOString(),
    updatedAt: toIso(row.updated_at) ?? new Date().toISOString(),
  };
}

export function toPublicAdminUser(u: AdminUserRecord): AdminUser {
  return {
    id: u.id,
    email: u.email,
    fullName: u.fullName,
    role: u.role,
    active: u.active,
    totpEnabled: u.totpEnabled,
    lastLoginAt: u.lastLoginAt,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

function hashToken(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export async function findAdminUserByEmail(email: string): Promise<AdminUserRecord | null> {
  const normalized = email.trim().toLowerCase();
  if (!isPostgresConfigured()) {
    const users = await readLocalUsers();
    return users.find((u) => u.email.toLowerCase() === normalized) ?? null;
  }
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rows } = await pool.query<AdminUserRow>(
    "SELECT * FROM admin_users WHERE email = $1",
    [normalized]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function findAdminUserById(id: string): Promise<AdminUserRecord | null> {
  if (!isPostgresConfigured()) {
    const users = await readLocalUsers();
    return users.find((u) => u.id === id) ?? null;
  }
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rows } = await pool.query<AdminUserRow>(
    "SELECT * FROM admin_users WHERE id = $1",
    [id]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function listAdminUsers(): Promise<AdminUser[]> {
  if (!isPostgresConfigured()) {
    const users = await readLocalUsers();
    return users.map(toPublicAdminUser);
  }
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rows } = await pool.query<AdminUserRow>(
    "SELECT * FROM admin_users ORDER BY created_at ASC"
  );
  return rows.map((r) => toPublicAdminUser(mapUser(r)));
}

export async function createAdminUser(input: {
  email: string;
  fullName: string;
  password: string;
  role: AdminRole;
  active?: boolean;
}): Promise<AdminUser> {
  const id = randomUUID();
  const passwordHash = hashPasswordScrypt(input.password);
  if (!isPostgresConfigured()) {
    const users = await readLocalUsers();
    const now = new Date().toISOString();
    const record: AdminUserRecord = {
      id,
      email: input.email.trim().toLowerCase(),
      fullName: input.fullName.trim(),
      passwordHash,
      role: input.role,
      active: input.active ?? true,
      totpSecret: null,
      totpEnabled: false,
      totpRecoveryCodes: [],
      lastLoginAt: null,
      createdAt: now,
      updatedAt: now,
    };
    users.push(record);
    await writeLocalUsers(users);
    return toPublicAdminUser(record);
  }
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rows } = await pool.query<AdminUserRow>(
    `INSERT INTO admin_users (id, email, full_name, password_hash, role, active, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
     RETURNING *`,
    [
      id,
      input.email.trim().toLowerCase(),
      input.fullName.trim(),
      passwordHash,
      input.role,
      input.active ?? true,
    ]
  );
  return toPublicAdminUser(mapUser(rows[0]));
}

export async function updateAdminUser(
  id: string,
  input: {
    fullName?: string;
    role?: AdminRole;
    active?: boolean;
    password?: string;
    reset2fa?: boolean;
  }
): Promise<AdminUser | null> {
  if (!isPostgresConfigured()) {
    const users = await readLocalUsers();
    const idx = users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    const current = users[idx];
    const updated: AdminUserRecord = {
      ...current,
      fullName: input.fullName !== undefined ? input.fullName.trim() : current.fullName,
      role: input.role ?? current.role,
      active: input.active !== undefined ? input.active : current.active,
      passwordHash: input.password ? hashPasswordScrypt(input.password) : current.passwordHash,
      totpSecret: input.reset2fa ? null : current.totpSecret,
      totpEnabled: input.reset2fa ? false : current.totpEnabled,
      updatedAt: new Date().toISOString(),
    };
    users[idx] = updated;
    await writeLocalUsers(users);
    return toPublicAdminUser(updated);
  }

  const pool = getPool();
  await ensurePostgresReady(pool);
  const current = await findAdminUserById(id);
  if (!current) return null;

  const passwordHash = input.password ? hashPasswordScrypt(input.password) : current.passwordHash;
  const totpSecret = input.reset2fa ? null : current.totpSecret;
  const totpEnabled = input.reset2fa ? false : current.totpEnabled;

  const { rows } = await pool.query<AdminUserRow>(
    `UPDATE admin_users
     SET full_name = $2,
         role = $3,
         active = $4,
         password_hash = $5,
         totp_secret = $6,
         totp_enabled = $7,
         updated_at = NOW()
     WHERE id = $1
     RETURNING *`,
    [
      id,
      input.fullName !== undefined ? input.fullName.trim() : current.fullName,
      input.role ?? current.role,
      input.active !== undefined ? input.active : current.active,
      passwordHash,
      totpSecret,
      totpEnabled,
    ]
  );

  // Revoke existing sessions if role changed, user deactivated, or password changed
  if (
    input.active === false ||
    (input.role && input.role !== current.role) ||
    Boolean(input.password)
  ) {
    await pool.query("DELETE FROM admin_sessions WHERE user_id = $1", [id]);
  }

  return toPublicAdminUser(mapUser(rows[0]));
}

export async function deleteAdminUser(id: string): Promise<boolean> {
  if (!isPostgresConfigured()) {
    const users = await readLocalUsers();
    const next = users.filter((u) => u.id !== id);
    if (next.length === users.length) return false;
    await writeLocalUsers(next);
    return true;
  }
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rowCount } = await pool.query("DELETE FROM admin_users WHERE id = $1", [id]);
  return (rowCount ?? 0) > 0;
}

export async function setUserTotp(
  userId: string,
  secret: string | null,
  enabled: boolean,
  hashedRecoveryCodes: string[] = []
): Promise<void> {
  const pool = getPool();
  await ensurePostgresReady(pool);
  await pool.query(
    `UPDATE admin_users
     SET totp_secret = $2,
         totp_enabled = $3,
         totp_recovery_codes = $4::jsonb,
         updated_at = NOW()
     WHERE id = $1`,
    [userId, secret, enabled, JSON.stringify(hashedRecoveryCodes)]
  );
}

export async function consumeRecoveryCode(userId: string, plainCode: string): Promise<boolean> {
  const pool = getPool();
  await ensurePostgresReady(pool);
  const user = await findAdminUserById(userId);
  if (!user || !user.totpEnabled || user.totpRecoveryCodes.length === 0) return false;

  const targetHash = hashRecoveryCode(plainCode);
  const idx = user.totpRecoveryCodes.indexOf(targetHash);
  if (idx === -1) return false;

  const nextCodes = user.totpRecoveryCodes.filter((_, i) => i !== idx);
  await pool.query(
    `UPDATE admin_users SET totp_recovery_codes = $2::jsonb, updated_at = NOW() WHERE id = $1`,
    [userId, JSON.stringify(nextCodes)]
  );
  return true;
}

export async function listUserSessions(userId: string): Promise<AdminSessionInfo[]> {
  if (!isPostgresConfigured()) return [];
  const pool = getPool();
  await ensurePostgresReady(pool);
  const { rows } = await pool.query<{
    id: string;
    ip_address: string | null;
    user_agent: string | null;
    created_at: Date | string;
    expires_at: Date | string;
  }>(
    `SELECT id, ip_address, user_agent, created_at, expires_at
     FROM admin_sessions
     WHERE user_id = $1 AND expires_at > NOW()
     ORDER BY created_at DESC`,
    [userId]
  );
  return rows.map((r) => ({
    id: r.id,
    ipAddress: r.ip_address,
    userAgent: r.user_agent,
    createdAt: toIso(r.created_at) ?? new Date().toISOString(),
    expiresAt: toIso(r.expires_at) ?? new Date().toISOString(),
  }));
}

export async function revokeOtherUserSessions(
  userId: string,
  currentSessionId: string | null
): Promise<number> {
  if (!isPostgresConfigured()) return 0;
  const pool = getPool();
  await ensurePostgresReady(pool);
  if (currentSessionId) {
    const { rowCount } = await pool.query(
      "DELETE FROM admin_sessions WHERE user_id = $1 AND id <> $2",
      [userId, currentSessionId]
    );
    return rowCount ?? 0;
  }
  return 0;
}

export async function createDbSession(
  userId: string,
  ipAddress: string | null,
  userAgent: string | null,
  ttlMs: number
): Promise<string> {
  const pool = getPool();
  await ensurePostgresReady(pool);
  const sessionId = randomUUID();
  const secret = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(secret);
  const expiresAt = new Date(Date.now() + ttlMs);

  await pool.query(
    `INSERT INTO admin_sessions (id, user_id, token_hash, ip_address, user_agent, expires_at, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
    [sessionId, userId, tokenHash, ipAddress, userAgent, expiresAt]
  );
  await pool.query("UPDATE admin_users SET last_login_at = NOW() WHERE id = $1", [userId]);

  // Opportunistic cleanup of expired sessions
  pool.query("DELETE FROM admin_sessions WHERE expires_at < NOW()").catch(() => undefined);

  return `${sessionId}.${secret}`;
}

export async function verifyDbSession(rawToken: string): Promise<AdminUserRecord | null> {
  if (!isPostgresConfigured()) return null;
  const parts = rawToken.split(".");
  if (parts.length !== 2) return null;
  const [sessionId, secret] = parts;
  if (!sessionId || !secret) return null;

  const pool = getPool();
  await ensurePostgresReady(pool);
  const tokenHash = hashToken(secret);

  const { rows } = await pool.query<AdminUserRow>(
    `SELECT u.*
     FROM admin_sessions s
     JOIN admin_users u ON u.id = s.user_id
     WHERE s.id = $1 AND s.token_hash = $2 AND s.expires_at > NOW() AND u.active = TRUE`,
    [sessionId, tokenHash]
  );
  return rows[0] ? mapUser(rows[0]) : null;
}

export async function deleteDbSession(rawToken: string | undefined | null): Promise<void> {
  if (!rawToken || !isPostgresConfigured()) return;
  const [sessionId] = rawToken.split(".");
  if (!sessionId) return;
  const pool = getPool();
  await ensurePostgresReady(pool);
  await pool.query("DELETE FROM admin_sessions WHERE id = $1", [sessionId]).catch(() => undefined);
}
