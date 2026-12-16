import AdminShell from "@/features/admin/AdminShell";
import LessonWorkspace from "@/features/admin/lessons/LessonWorkspace";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function AdminMateriDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const [{ ownerName, email }, { id }] = await Promise.all([
    requireServerRole("admin"),
    params,
  ]);
  const decodedId = decodeURIComponent(id);

  return (
    <AdminShell ownerName={ownerName} email={email} activeNav="materi">
      <LessonWorkspace lessonId={decodedId} />
    </AdminShell>
  );
}
