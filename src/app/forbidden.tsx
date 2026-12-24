import { PublicChrome } from "@/components/layout/PublicChrome";
import { ErrorStateView } from "@/components/errors/ErrorStateView";

export default function ForbiddenPage() {
  return (
    <PublicChrome locale="uk">
      <ErrorStateView code="403" />
    </PublicChrome>
  );
}
