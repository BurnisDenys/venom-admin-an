import { redirect } from "next/navigation";
import { SecurityManager } from "@/components/admin/SecurityManager";
import { findAdminUserById, listUserSessions } from "@/lib/admin-users";
import { getAdminSession, getCurrentSessionId } from "@/lib/auth";
import { isPostgresConfigured } from "@/lib/db/pg-pool";
import { generateTotpSetup } from "@/lib/totp";

export const dynamic = "force-dynamic";

export default async function AdminSecurityPage() {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const postgresConnected = isPostgresConfigured();
  if (!postgresConnected) {
    return (
      <SecurityManager
        email={session.email}
        postgresConnected={false}
        initialEnabled={false}
        initialRecoveryRemaining={0}
        initialQrDataUrl={null}
        initialSecret={null}
        initialSessions={[]}
        currentSessionId={null}
      />
    );
  }

  const [user, sessions, currentSessionId] = await Promise.all([
    findAdminUserById(session.userId),
    listUserSessions(session.userId),
    getCurrentSessionId(),
  ]);

  const enabled = Boolean(user?.totpEnabled);
  const setup = !enabled ? await generateTotpSetup(session.email) : null;

  return (
    <SecurityManager
      email={session.email}
      postgresConnected={true}
      initialEnabled={enabled}
      initialRecoveryRemaining={user?.totpRecoveryCodes.length ?? 0}
      initialQrDataUrl={setup?.qrDataUrl ?? null}
      initialSecret={setup?.secret ?? null}
      initialSessions={sessions}
      currentSessionId={currentSessionId}
    />
  );
}
