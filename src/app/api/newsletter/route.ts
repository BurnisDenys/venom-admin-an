import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getRepository } from "@/lib/db";
import { sendNewsletterConfirmationEmail } from "@/lib/mailer";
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

    if (!alreadySubscribed) {
      const clinic = await repo.getClinic();
      void sendNewsletterConfirmationEmail(parsed.data.email, clinic).catch(() => undefined);
      revalidatePath("/admin/blog");
    }

    return NextResponse.json(
      {
        ok: true,
        alreadySubscribed,
        message: alreadySubscribed
          ? "Ця адреса вже підписана на оновлення ВенОм."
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
