import PendampingShell from "@/features/pendamping/PendampingShell";
import ReportList from "@/features/pendamping/ReportList";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function PendampingPage() {
  const { ownerName, email } = await requireServerRole("pendamping");

  return (
    <PendampingShell ownerName={ownerName} email={email}>
      <ReportList email={email} />
    </PendampingShell>
  );
}
