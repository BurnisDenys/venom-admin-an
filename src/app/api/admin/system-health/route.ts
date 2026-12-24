import { statfs } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getRepository } from "@/lib/db";
import { isPostgresConfigured } from "@/lib/db/pg-pool";
import { isSmtpConfigured } from "@/lib/mailer";

export async function GET() {
  const guard = await requireAdminApi("analytics:read");
  if (guard.response) return guard.response;

  let dbOk = false;
  const dbMode = isPostgresConfigured() ? "PostgreSQL" : "JSON Store";
  try {
    await getRepository().getClinic();
    dbOk = true;
  } catch {
    dbOk = false;
  }

  let freeMb: number | null = null;
  let totalMb: number | null = null;
  try {
    const stats = await statfs(path.join(process.cwd(), "public"));
    freeMb = Math.round((Number(stats.bavail) * Number(stats.bsize)) / (1024 * 1024));
    totalMb = Math.round((Number(stats.blocks) * Number(stats.bsize)) / (1024 * 1024));
  } catch {
    freeMb = null;
    totalMb = null;
  }

  return NextResponse.json({
    db: { ok: dbOk, mode: dbMode },
    leadForm: { ok: dbOk },
    smtp: { configured: isSmtpConfigured() },
    storage: {
      ok: freeMb === null ? true : freeMb > 256,
      freeMb,
      totalMb,
    },
  });
}
