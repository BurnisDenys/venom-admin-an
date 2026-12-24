import { NextResponse } from "next/server";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import {
  authenticateAdminUser,
  buildSessionCookieOptions,
  create2faChallengeToken,
  createAdminSessionToken,
  getAuthConfigStatus,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";
import { checkRateLimit, recordRateLimitFailure, resetRateLimit } from "@/lib/rate-limit";
import { getDefaultRouteForRole } from "@/lib/rbac";
import { loginSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const status = getAuthConfigStatus();
  if (!status.configured) {
    return NextResponse.json(
      { error: `Авторизацію не налаштовано: ${status.reason}` },
      { status: 503 }
    );
  }

  const ip = getClientIp(request);

  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані входу." },
        { status: 400 }
      );
    }

    const email = parsed.data.email.trim().toLowerCase();
    const rateKey = `login:${ip ?? "unknown"}:${email}`;
    const limit = checkRateLimit(rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        {
          error: `Забагато невдалих спроб входу. Спробуйте знову через ${Math.ceil(limit.retryAfterSec / 60)} хв.`,
        },
        { status: 429 }
      );
    }

    const user = await authenticateAdminUser(email, parsed.data.password);
    if (!user) {
      recordRateLimitFailure(rateKey);
      await logAuditEvent({
        userEmail: email,
        userRole: "unknown",
        action: "login_failed",
        entityType: "auth",
        details: { reason: "invalid_credentials" },
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Невірний email або пароль." },
        { status: 401 }
      );
    }

    resetRateLimit(rateKey);

    if (user.totpEnabled && user.totpSecret) {
      const challengeToken = create2faChallengeToken(user.id, user.email);
      return NextResponse.json({
        ok: true,
        requires2fa: true,
        challengeToken,
      });
    }

    const token = await createAdminSessionToken(
      user,
      ip,
      request.headers.get("user-agent")
    );
    await logAuditEvent({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: "login",
      entityType: "auth",
      ipAddress: ip,
    });

    const response = NextResponse.json({
      ok: true,
      requires2fa: false,
      email: user.email,
      role: user.role,
      redirectTo: getDefaultRouteForRole(user.role),
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());
    return response;
  } catch (err) {
    console.error("POST /api/admin/auth/login failed:", err);
    return NextResponse.json({ error: "Помилка входу в систему." }, { status: 500 });
  }
}
