import { NextResponse } from "next/server";
import { consumeRecoveryCode, findAdminUserById } from "@/lib/admin-users";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import {
  buildSessionCookieOptions,
  createAdminSessionToken,
  SESSION_COOKIE_NAME,
  verify2faChallengeToken,
} from "@/lib/auth";
import { checkRateLimit, recordRateLimitFailure, resetRateLimit } from "@/lib/rate-limit";
import { getDefaultRouteForRole } from "@/lib/rbac";
import { verifyTotpCode } from "@/lib/totp";
import { verify2faSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const ip = getClientIp(request);
  try {
    const body = await request.json();
    const parsed = verify2faSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректний код 2FA." },
        { status: 400 }
      );
    }

    const challenge = verify2faChallengeToken(parsed.data.challengeToken);
    if (!challenge) {
      return NextResponse.json(
        { error: "Термін дії запиту 2FA вичерпано. Увійдіть повторно." },
        { status: 401 }
      );
    }

    const rateKey = `2fa:${ip ?? "unknown"}:${challenge.userId}`;
    const limit = checkRateLimit(rateKey);
    if (!limit.allowed) {
      return NextResponse.json(
        { error: "Забагато невірних кодів 2FA. Зачекайте кілька хвилин." },
        { status: 429 }
      );
    }

    const user = await findAdminUserById(challenge.userId);
    if (!user || !user.active || !user.totpEnabled || !user.totpSecret) {
      return NextResponse.json(
        { error: "Користувача не знайдено або 2FA вимкнено." },
        { status: 401 }
      );
    }

    const code = parsed.data.code.trim();
    const isTotpFormat = /^\d{6}$/.test(code);
    let valid = false;
    let usedRecovery = false;

    if (isTotpFormat) {
      valid = verifyTotpCode(user.totpSecret, code);
    } else {
      valid = await consumeRecoveryCode(user.id, code);
      usedRecovery = valid;
    }

    if (!valid) {
      recordRateLimitFailure(rateKey);
      await logAuditEvent({
        userId: user.id,
        userEmail: user.email,
        userRole: user.role,
        action: "2fa_failed",
        entityType: "auth",
        ipAddress: ip,
      });
      return NextResponse.json(
        { error: "Невірний код підтвердження або резервний код." },
        { status: 401 }
      );
    }

    resetRateLimit(rateKey);
    const token = await createAdminSessionToken(
      user,
      ip,
      request.headers.get("user-agent")
    );
    await logAuditEvent({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: "login_2fa",
      entityType: "auth",
      details: usedRecovery ? { method: "recovery_code" } : { method: "totp" },
      ipAddress: ip,
    });

    const response = NextResponse.json({
      ok: true,
      email: user.email,
      role: user.role,
      redirectTo: getDefaultRouteForRole(user.role),
    });
    response.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions());
    return response;
  } catch (err) {
    console.error("POST /api/admin/auth/verify-2fa failed:", err);
    return NextResponse.json({ error: "Помилка перевірки 2FA." }, { status: 500 });
  }
}
