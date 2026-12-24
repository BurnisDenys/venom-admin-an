import { NextResponse } from "next/server";
import {
  findAdminUserById,
  listUserSessions,
  revokeOtherUserSessions,
  setUserTotp,
} from "@/lib/admin-users";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { getCurrentSessionId } from "@/lib/auth";
import { requireAdminApi } from "@/lib/auth-guard";
import { isPostgresConfigured } from "@/lib/db/pg-pool";
import { generateRecoveryCodes, generateTotpSetup, verifyTotpCode } from "@/lib/totp";
import { totpCodeSchema } from "@/lib/validation";

export async function GET() {
  const guard = await requireAdminApi();
  if (guard.response) return guard.response;

  if (!isPostgresConfigured()) {
    return NextResponse.json({
      enabled: false,
      postgresConnected: false,
      recoveryCodesRemaining: 0,
      sessions: [],
      currentSessionId: null,
    });
  }

  const user = await findAdminUserById(guard.session.userId);
  if (!user) {
    return NextResponse.json({ error: "Користувача не знайдено." }, { status: 404 });
  }

  const [sessions, currentSessionId] = await Promise.all([
    listUserSessions(user.id),
    getCurrentSessionId(),
  ]);

  if (user.totpEnabled) {
    return NextResponse.json({
      enabled: true,
      postgresConnected: true,
      recoveryCodesRemaining: user.totpRecoveryCodes.length,
      sessions,
      currentSessionId,
    });
  }

  const setup = await generateTotpSetup(user.email);
  return NextResponse.json({
    enabled: false,
    postgresConnected: true,
    recoveryCodesRemaining: 0,
    sessions,
    currentSessionId,
    secret: setup.secret,
    otpauthUrl: setup.otpauthUrl,
    qrDataUrl: setup.qrDataUrl,
  });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi();
  if (guard.response) return guard.response;

  if (!isPostgresConfigured()) {
    return NextResponse.json(
      { error: "2FA доступна лише після підключення PostgreSQL." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { secret?: string; code?: string };
    const parsed = totpCodeSchema.safeParse({ code: body.code });
    if (!parsed.success || !body.secret || body.secret.length < 16) {
      return NextResponse.json(
        { error: parsed.success ? "Некоректний секрет 2FA." : parsed.error.issues[0]?.message },
        { status: 400 }
      );
    }

    if (!verifyTotpCode(body.secret, parsed.data.code)) {
      return NextResponse.json(
        { error: "Невірний код. Перевірте час на телефоні та спробуйте ще раз." },
        { status: 400 }
      );
    }

    const { plainCodes, hashedCodes } = generateRecoveryCodes(8);
    await setUserTotp(guard.session.userId, body.secret, true, hashedCodes);

    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "2fa_enabled",
      entityType: "auth",
      entityId: guard.session.userId,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({
      ok: true,
      enabled: true,
      recoveryCodes: plainCodes,
    });
  } catch (err) {
    console.error("POST /api/admin/auth/2fa failed:", err);
    return NextResponse.json({ error: "Не вдалося увімкнути 2FA." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  const guard = await requireAdminApi();
  if (guard.response) return guard.response;

  if (!isPostgresConfigured()) {
    return NextResponse.json({ error: "PostgreSQL не підключено." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { action?: string; code?: string };

    if (body.action === "revoke_other_sessions") {
      const currentSessionId = await getCurrentSessionId();
      const revoked = await revokeOtherUserSessions(guard.session.userId, currentSessionId);
      return NextResponse.json({ ok: true, revoked });
    }

    if (body.action === "regenerate_recovery_codes") {
      const parsed = totpCodeSchema.safeParse({ code: body.code });
      if (!parsed.success) {
        return NextResponse.json(
          { error: parsed.error.issues[0]?.message ?? "Введіть 6-значний код." },
          { status: 400 }
        );
      }

      const user = await findAdminUserById(guard.session.userId);
      if (!user || !user.totpEnabled || !user.totpSecret) {
        return NextResponse.json({ error: "2FA не увімкнено." }, { status: 400 });
      }

      if (!verifyTotpCode(user.totpSecret, parsed.data.code)) {
        return NextResponse.json({ error: "Невірний 6-значний код." }, { status: 400 });
      }

      const { plainCodes, hashedCodes } = generateRecoveryCodes(8);
      await setUserTotp(user.id, user.totpSecret, true, hashedCodes);
      return NextResponse.json({ ok: true, recoveryCodes: plainCodes });
    }

    return NextResponse.json({ error: "Невідома дія." }, { status: 400 });
  } catch (err) {
    console.error("PATCH /api/admin/auth/2fa failed:", err);
    return NextResponse.json({ error: "Помилка оновлення налаштувань безпеки." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const guard = await requireAdminApi();
  if (guard.response) return guard.response;

  if (!isPostgresConfigured()) {
    return NextResponse.json({ error: "PostgreSQL не підключено." }, { status: 503 });
  }

  try {
    const body = (await request.json()) as { code?: string };
    const parsed = totpCodeSchema.safeParse({ code: body.code });
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Введіть 6-значний код." },
        { status: 400 }
      );
    }

    const user = await findAdminUserById(guard.session.userId);
    if (!user || !user.totpEnabled || !user.totpSecret) {
      return NextResponse.json({ error: "2FA вже вимкнено." }, { status: 400 });
    }

    if (!verifyTotpCode(user.totpSecret, parsed.data.code)) {
      return NextResponse.json({ error: "Невірний код підтвердження." }, { status: 400 });
    }

    await setUserTotp(user.id, null, false, []);
    await logAuditEvent({
      userId: user.id,
      userEmail: user.email,
      userRole: user.role,
      action: "2fa_disabled",
      entityType: "auth",
      entityId: user.id,
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ ok: true, enabled: false });
  } catch (err) {
    console.error("DELETE /api/admin/auth/2fa failed:", err);
    return NextResponse.json({ error: "Не вдалося вимкнути 2FA." }, { status: 500 });
  }
}
