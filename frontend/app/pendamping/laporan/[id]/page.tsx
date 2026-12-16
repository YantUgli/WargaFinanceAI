import PendampingShell from "@/features/pendamping/PendampingShell";
import ReportView from "@/features/pendamping/ReportView";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function PendampingReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ ownerName, email }, { id }] = await Promise.all([
    requireServerRole("pendamping"),
    params,
  ]);
  const decodedId = decodeURIComponent(id);

  return (
    <PendampingShell ownerName={ownerName} email={email}>
      <ReportView reportId={decodedId} />
    </PendampingShell>
  );
}
