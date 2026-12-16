import RolePlaceholder from "@/features/workspace/RolePlaceholder";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { ownerName, email } = await requireServerRole("admin");

  return (
    <RolePlaceholder
      expectedRole="admin"
      title="Halaman Admin"
      ownerName={ownerName}
      email={email}
      description="pengelolaan materi Belajar, profil pengguna, tiket bantuan, dan pengumuman akan tersedia di sini."
    />
  );
}
