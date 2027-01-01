import { createHmac, scryptSync, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import {
  createDbSession,
  deleteDbSession,
  findAdminUserByEmail,
  verifyDbSession,
  type AdminUserRecord,
} from "@/lib/admin-users";
import { isPostgresConfigured } from "@/lib/db/pg-pool";
import type { AdminRole } from "@/lib/types";

export const SESSION_COOKIE_NAME = "venom_admin_session";
export const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const CHALLENGE_TTL_MS = 5 * 60 * 1000; // 5 minutes

export type AdminSession = {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  totpEnabled: boolean;
};

export type AuthConfigStatus = {
  configured: boolean;
  reason?: string;
};

function getSessionSecret(): string | null {
  return process.env.ADMIN_SESSION_SECRET?.trim() || null;
}

function getEnvAdminConfig(): {
  email: string | null;
  secret: string | null;
  passwordHash: string | null;
  plainPassword: string | null;
} {
  return {
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || null,
    secret: getSessionSecret(),
    passwordHash: process.env.ADMIN_PASSWORD_HASH?.trim() || null,
    plainPassword: process.env.ADMIN_PASSWORD || null,
  };
}

export function getAuthConfigStatus(): AuthConfigStatus {
  const secret = getSessionSecret();
  if (!secret || secret.length < 16) {
    return {
      configured: false,
      reason: "ADMIN_SESSION_SECRET має бути налаштований (щонайменше 16 символів).",
    };
  }
  if (isPostgresConfigured()) {
    return { configured: true };
  }
  const cfg = getEnvAdminConfig();
  if (!cfg.email) {
    return { configured: false, reason: "ADMIN_EMAIL не налаштований." };
  }
  if (!cfg.passwordHash && !cfg.plainPassword) {
    return {
      configured: false,
      reason: "Налаштуйте ADMIN_PASSWORD_HASH або ADMIN_PASSWORD у .env.local.",
    };
  }
  return { configured: true };
}

function safeCompareStrings(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

export function verifyPasswordScrypt(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [saltHex, keyHex] = parts;
  if (!saltHex || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, "hex");
    const derived = scryptSync(password, Buffer.from(saltHex, "hex"), keyBuf.length);
    if (derived.length !== keyBuf.length) return false;
    return timingSafeEqual(derived, keyBuf);
  } catch {
    return false;
  }
}

export async function authenticateAdminUser(
  email: string,
  password: string
): Promise<AdminUserRecord | null> {
  const user = await findAdminUserByEmail(email);
  if (user) {
    if (!user.active) return null;
    if (user.passwordHash && verifyPasswordScrypt(password, user.passwordHash)) {
      return user;
    }
    if (!isPostgresConfigured() && user.id === "env-admin") {
      const cfg = getEnvAdminConfig();
      const ok = cfg.passwordHash
        ? verifyPasswordScrypt(password, cfg.passwordHash)
        : cfg.plainPassword
          ? safeCompareStrings(password, cfg.plainPassword)
          : false;
      return ok ? user : null;
    }
    return null;
  }

  if (isPostgresConfigured()) {
    return null;
  }

  // Fallback for JSON mode without Postgres
  const cfg = getEnvAdminConfig();
  if (!cfg.email || !safeCompareStrings(email.trim().toLowerCase(), cfg.email)) {
    return null;
  }
  const ok = cfg.passwordHash
    ? verifyPasswordScrypt(password, cfg.passwordHash)
    : cfg.plainPassword
      ? safeCompareStrings(password, cfg.plainPassword)
      : false;
  if (!ok) return null;

  return {
    id: "env-admin",
    email: cfg.email,
    fullName: "Головний адміністратор",
    passwordHash: "",
    role: "super_admin",
    active: true,
    totpSecret: null,
    totpEnabled: false,
    totpRecoveryCodes: [],
    lastLoginAt: null,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function signPayload(payloadB64: string, secret: string): string {
  return createHmac("sha256", secret).update(payloadB64).digest("base64url");
}

export function create2faChallengeToken(userId: string, email: string): string {
  const secret = getSessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const payload = {
    purpose: "2fa",
    userId,
    email,
    exp: Date.now() + CHALLENGE_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

export function verify2faChallengeToken(
  token: string | undefined | null
): { userId: string; email: string } | null {
  if (!token) return null;
  const secret = getSessionSecret();
  if (!secret) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [payloadB64, sig] = parts;
  if (!safeCompareStrings(sig, signPayload(payloadB64, secret))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      purpose?: string;
      userId?: string;
      email?: string;
      exp?: number;
    };
    if (
      parsed.purpose !== "2fa" ||
      !parsed.userId ||
      !parsed.email ||
      typeof parsed.exp !== "number" ||
      parsed.exp < Date.now()
    ) {
      return null;
    }
    return { userId: parsed.userId, email: parsed.email };
  } catch {
    return null;
  }
}

export async function createAdminSessionToken(
  user: AdminUserRecord,
  ipAddress: string | null = null,
  userAgent: string | null = null
): Promise<string> {
  if (isPostgresConfigured()) {
    return createDbSession(user.id, ipAddress, userAgent, SESSION_TTL_MS);
  }
  const secret = getSessionSecret();
  if (!secret) throw new Error("ADMIN_SESSION_SECRET is not configured.");
  const payload = {
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    totpEnabled: user.totpEnabled,
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = signPayload(payloadB64, secret);
  return `${payloadB64}.${sig}`;
}

function getOpenAdminSession(): AdminSession {
  return {
    userId: "open-admin",
    email: process.env.ADMIN_EMAIL?.trim().toLowerCase() || "admin@venomclinic.com",
    fullName: "Головний адміністратор",
    role: "super_admin",
    totpEnabled: false,
  };
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return getOpenAdminSession();

  if (isPostgresConfigured()) {
    const user = await verifyDbSession(token);
    if (!user) return getOpenAdminSession();
    return {
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      totpEnabled: user.totpEnabled,
    };
  }

  const secret = getSessionSecret();
  if (!secret) return getOpenAdminSession();
  const parts = token.split(".");
  if (parts.length !== 2) return getOpenAdminSession();
  const [payloadB64, sig] = parts;
  if (!safeCompareStrings(sig, signPayload(payloadB64, secret))) return getOpenAdminSession();
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as AdminSession & {
      exp?: number;
    };
    if (!parsed?.email || typeof parsed.exp !== "number" || parsed.exp < Date.now()) {
      return getOpenAdminSession();
    }
    return {
      userId: parsed.userId || "env-admin",
      email: parsed.email,
      fullName: parsed.fullName || "Головний адміністратор",
      role: parsed.role || "super_admin",
      totpEnabled: Boolean(parsed.totpEnabled),
    };
  } catch {
    return getOpenAdminSession();
  }
}

export async function getCurrentSessionId(): Promise<string | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  const [sessionId] = token.split(".");
  return sessionId || null;
}

export async function revokeCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  await deleteDbSession(token);
}

export function buildSessionCookieOptions(maxAgeSeconds = SESSION_TTL_MS / 1000) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}
