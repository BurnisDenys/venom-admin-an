import { NextResponse } from "next/server";
import { getAdminSession, type AdminSession } from "@/lib/auth";
import { hasPermission, type AdminPermission } from "@/lib/rbac";

export async function requireAdminApi(
  permission?: AdminPermission
): Promise<
  { session: AdminSession; response?: never } | { session?: never; response: NextResponse }
> {
  const session = await getAdminSession();
  if (!session) {
    return {
      response: NextResponse.json({ error: "Необхідна автентифікація." }, { status: 401 }),
    };
  }
  if (permission && !hasPermission(session.role, permission)) {
    return {
      response: NextResponse.json(
        { error: "Недостатньо прав для виконання цієї дії." },
        { status: 403 }
      ),
    };
  }
  return { session };
}
