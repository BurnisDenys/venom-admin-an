import { PublicChrome } from "@/components/layout/PublicChrome";
import { ErrorStateView } from "@/components/errors/ErrorStateView";

export default function NotFoundPage() {
  return (
    <PublicChrome locale="uk">
      <ErrorStateView code="404" />
    </PublicChrome>
  );
}
