import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { getAdminSession, revokeCurrentSession, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getAdminSession();
  await revokeCurrentSession();
  if (session) {
    await logAuditEvent({
      userId: session.userId,
      userEmail: session.email,
      userRole: session.role,
      action: "logout",
      entityType: "auth",
      ipAddress: getClientIp(request),
    });
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
  return response;
}
