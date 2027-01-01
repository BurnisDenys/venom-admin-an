import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { isSmtpConfigured, sendNewsletterConfirmationEmail } from "@/lib/mailer";
import { newsletterSchema } from "@/lib/validation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = newsletterSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Введіть коректну електронну пошту." },
        { status: 400 }
      );
    }

    const repo = getRepository();
    const { alreadySubscribed } = await repo.addSubscriber(parsed.data.email);

    let emailSent = false;
    let emailReason: string | undefined;

    if (!alreadySubscribed && isSmtpConfigured()) {
      const clinic = await repo.getClinic();
      const confirmRes = await sendNewsletterConfirmationEmail(parsed.data.email, clinic);
      emailSent = confirmRes.sent;
      emailReason = confirmRes.reason;
      revalidatePath("/admin/blog");
    } else if (!alreadySubscribed) {
      revalidatePath("/admin/blog");
      emailReason = "SMTP не налаштовано";
    }

    return NextResponse.json(
      {
        ok: true,
        alreadySubscribed,
        emailSent,
        ...(emailReason ? { emailReason } : {}),
        message: alreadySubscribed
          ? "Ця адреса вже підписана на оновлення ВенОм."
          : emailSent
            ? "Дякуємо! Ми надіслали лист-підтвердження на вашу пошту."
            : "Дякуємо за підписку на оновлення ВенОм!",
      },
      { status: alreadySubscribed ? 200 : 201 }
    );
  } catch (err) {
    console.error("POST /api/newsletter failed:", err);
    return NextResponse.json(
      { error: "Не вдалося оформити підписку. Спробуйте ще раз." },
      { status: 500 }
    );
  }
}
