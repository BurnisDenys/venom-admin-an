import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth-guard";
import { getAutoReplySettings, saveAutoReplySettings } from "@/lib/tracking-store";

export async function GET() {
  const guard = await requireAdminApi("leads:read");
  if (guard.response) return guard.response;

  const settings = await getAutoReplySettings();
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const guard = await requireAdminApi("leads:write");
  if (guard.response) return guard.response;

  try {
    const body = (await request.json().catch(() => null)) as {
      enabled?: boolean;
      subject?: string;
      message?: string;
      sendEmail?: boolean;
    } | null;

    if (!body || typeof body.message !== "string" || body.message.trim().length < 3) {
      return NextResponse.json(
        { error: "Введіть текст автовідповіді (мінімум 3 символи)." },
        { status: 400 }
      );
    }

    const updated = await saveAutoReplySettings({
      enabled: Boolean(body.enabled),
      subject:
        typeof body.subject === "string" && body.subject.trim()
          ? body.subject.trim().slice(0, 160)
          : "Дякуємо за звернення до медичного центру VenOM",
      message: body.message.trim().slice(0, 2000),
      sendEmail: body.sendEmail !== false,
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("PUT /api/admin/auto-reply failed:", err);
    return NextResponse.json({ error: "Не вдалося зберегти автовідповідь." }, { status: 500 });
  }
}
