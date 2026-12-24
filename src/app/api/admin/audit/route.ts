import { NextResponse } from "next/server";
import { listAuditLogs } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";

export async function GET(request: Request) {
  const guard = await requireAdminApi("audit:read");
  if (guard.response) return guard.response;

  const { searchParams } = new URL(request.url);
  const entityType = searchParams.get("entityType") || undefined;
  const limit = Number(searchParams.get("limit") || "100");

  const logs = await listAuditLogs({
    limit: Number.isFinite(limit) ? limit : 100,
    entityType,
  });
  return NextResponse.json({ logs });
}
