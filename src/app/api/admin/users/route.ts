import { NextResponse } from "next/server";
import { createAdminUser, findAdminUserByEmail, listAdminUsers } from "@/lib/admin-users";
import { getClientIp, logAuditEvent } from "@/lib/audit";
import { requireAdminApi } from "@/lib/auth-guard";
import { createUserSchema } from "@/lib/validation";

export async function GET() {
  const guard = await requireAdminApi("users:manage");
  if (guard.response) return guard.response;

  const users = await listAdminUsers();
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const guard = await requireAdminApi("users:manage");
  if (guard.response) return guard.response;

  try {
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Некоректні дані користувача." },
        { status: 400 }
      );
    }

    const existing = await findAdminUserByEmail(parsed.data.email);
    if (existing) {
      return NextResponse.json(
        { error: "Користувач із такою поштою вже існує." },
        { status: 409 }
      );
    }

    const user = await createAdminUser(parsed.data);
    await logAuditEvent({
      userId: guard.session.userId,
      userEmail: guard.session.email,
      userRole: guard.session.role,
      action: "user_create",
      entityType: "user",
      entityId: user.id,
      details: { email: user.email, role: user.role },
      ipAddress: getClientIp(request),
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    console.error("POST /api/admin/users failed:", err);
    return NextResponse.json({ error: "Не вдалося створити користувача." }, { status: 500 });
  }
}
