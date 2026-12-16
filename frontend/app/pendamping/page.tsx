import RolePlaceholder from "@/features/workspace/RolePlaceholder";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function PendampingPage() {
  const { ownerName, email } = await requireServerRole("pendamping");

  return (
    <RolePlaceholder
      expectedRole="pendamping"
      title="Halaman Pendamping"
      ownerName={ownerName}
      email={email}
      description="tempat membaca laporan usaha yang dibagikan pemilik dan memberi catatan pendampingan."
    />
  );
}
