import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import AdminShell from "@/features/admin/AdminShell";
import { requireServerRole } from "@/lib/supabase/requireRole";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const { ownerName, email } = await requireServerRole("admin");

  return (
    <AdminShell ownerName={ownerName} email={email} activeNav="home">
      <div className="mx-auto flex max-w-3xl flex-col gap-6">
        <section className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold leading-tight text-ink">Halo, {ownerName}</h1>
          {email && <p className="text-sm text-ink-muted break-all">{email}</p>}
        </section>

        <section
          aria-labelledby="admin-materi-card-title"
          className="flex flex-col gap-4 rounded-sheet bg-surface-raised p-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-2 text-accent-catat">
              <BookOpen aria-hidden="true" className="h-5 w-5" />
              <h2 id="admin-materi-card-title" className="text-xl font-bold text-ink">
                Materi Belajar
              </h2>
            </div>
            <p className="max-w-[55ch] text-base text-ink-muted">
              Buat materi baru, periksa bahasa dan sumber rujukan, terbitkan ke pemilik warung, atau lihat riwayat
              versinya.
            </p>
          </div>
          <Link
            href="/admin/materi"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-control bg-accent-catat px-5 text-base font-semibold text-on-accent hover:bg-accent-catat-deep"
          >
            Kelola Materi
            <ArrowRight aria-hidden="true" className="h-5 w-5" />
          </Link>
        </section>

        <p className="rounded-sheet bg-surface-raised px-5 py-4 text-base text-ink-muted">
          Segera hadir — pengelolaan profil pengguna, tiket bantuan, pengumuman, dan statistik akan tersedia di sini.
        </p>
      </div>
    </AdminShell>
  );
}
