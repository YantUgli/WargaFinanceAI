import AdminShell from "@/features/admin/AdminShell";
import LessonList from "@/features/admin/lessons/LessonList";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function AdminMateriListPage() {
  const { ownerName, email } = await requireServerRole("admin");

  return (
    <AdminShell ownerName={ownerName} email={email} activeNav="materi">
      <LessonList />
    </AdminShell>
  );
}
