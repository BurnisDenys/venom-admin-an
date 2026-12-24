import Link from "next/link";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/LoginForm";
import { getAdminSession, getAuthConfigStatus } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin");
  }
  const status = getAuthConfigStatus();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f9fafb] px-4 py-12">
      <Link
        href="/"
        className="mb-7 inline-flex items-center justify-center transition-transform duration-200 hover:scale-[1.02]"
        aria-label="Медичний центр ВенОм — на головну"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/venom-logo.png"
          alt="Медичний центр ВенОМ"
          width={144}
          height={130}
          className="h-28 w-auto object-contain sm:h-32"
        />
      </Link>
      <LoginForm configured={status.configured} configReason={status.reason} />
    </div>
  );
}
