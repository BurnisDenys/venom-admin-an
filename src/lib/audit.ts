import { randomUUID } from "crypto";
import { mkdir, readFile, rename, writeFile } from "fs/promises";
import path from "path";
import { getPool, isPostgresConfigured } from "@/lib/db/pg-pool";
import { ensurePostgresReady } from "@/lib/db/pg-schema";
import type { AuditLogEntry } from "@/lib/types";

const LOCAL_AUDIT_PATH = path.join(process.cwd(), "data", "venom-audit.json");

async function readLocalAuditLogs(): Promise<AuditLogEntry[]> {
  try {
    const raw = await readFile(LOCAL_AUDIT_PATH, "utf8");
    const parsed = JSON.parse(raw) as AuditLogEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeLocalAuditLogs(logs: AuditLogEntry[]): Promise<void> {
  await mkdir(path.dirname(LOCAL_AUDIT_PATH), { recursive: true });
  const tmp = `${LOCAL_AUDIT_PATH}.${randomUUID()}.tmp`;
  await writeFile(tmp, JSON.stringify(logs.slice(0, 300), null, 2), "utf8");
  await rename(tmp, LOCAL_AUDIT_PATH);
}

export function getClientIp(request: Request): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    return forwarded.split(",")[0]?.trim() || null;
  }
  return request.headers.get("x-real-ip")?.trim() || null;
}

export async function logAuditEvent(input: {
  userId?: string | null;
  userEmail: string;
  userRole: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: Record<string, unknown>;
  ipAddress?: string | null;
}): Promise<void> {
  if (!isPostgresConfigured()) {
    try {
      const logs = await readLocalAuditLogs();
      logs.unshift({
        id: randomUUID(),
        userId: input.userId ?? null,
        userEmail: input.userEmail,
        userRole: input.userRole,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        details: input.details ?? {},
        ipAddress: input.ipAddress ?? null,
        createdAt: new Date().toISOString(),
      });
      await writeLocalAuditLogs(logs);
    } catch (err) {
      console.error("Failed to write local audit log:", err);
    }
    return;
  }
  try {
    const pool = getPool();
    await ensurePostgresReady(pool);
    await pool.query(
      `INSERT INTO audit_logs (id, user_id, user_email, user_role, action, entity_type, entity_id, details, ip_address, created_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, NOW())`,
      [
        randomUUID(),
        input.userId ?? null,
        input.userEmail,
        input.userRole,
        input.action,
        input.entityType,
        input.entityId ?? null,
        JSON.stringify(input.details ?? {}),
        input.ipAddress ?? null,
      ]
    );
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

export async function listAuditLogs(options?: {
  limit?: number;
  entityType?: string;
}): Promise<AuditLogEntry[]> {
  const limit = Math.min(200, Math.max(1, options?.limit ?? 100));
  if (!isPostgresConfigured()) {
    const logs = await readLocalAuditLogs();
    const filtered = options?.entityType
      ? logs.filter((l) => l.entityType === options.entityType)
      : logs;
    return filtered.slice(0, limit);
  }
  const pool = getPool();
  await ensurePostgresReady(pool);

  const params: unknown[] = [];
  let where = "";
  if (options?.entityType) {
    params.push(options.entityType);
    where = `WHERE entity_type = $${params.length}`;
  }
  params.push(limit);

  const { rows } = await pool.query<{
    id: string;
    user_id: string | null;
    user_email: string;
    user_role: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details: Record<string, unknown>;
    ip_address: string | null;
    created_at: Date | string;
  }>(
    `SELECT * FROM audit_logs ${where} ORDER BY created_at DESC LIMIT $${params.length}`,
    params
  );

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    userEmail: r.user_email,
    userRole: r.user_role,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    details: r.details ?? {},
    ipAddress: r.ip_address,
    createdAt:
      r.created_at instanceof Date
        ? r.created_at.toISOString()
        : new Date(r.created_at).toISOString(),
  }));
}
