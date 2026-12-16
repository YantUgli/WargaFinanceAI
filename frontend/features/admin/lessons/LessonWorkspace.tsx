"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, RefreshCw } from "lucide-react";
import { parseModule } from "@/lib/lessons/parseModule";
import type { LessonRow, LessonVersionRow } from "@/lib/lessons/types";
import { localISODate } from "@/lib/period";
import { useAdminUnsavedGuard } from "../AdminShell";
import LessonBadges from "./LessonBadges";
import LessonEditor from "./LessonEditor";
import {
  createEmptyLessonForm,
  formStateFromVersion,
  metaSnapshotKey,
  metaStateFromLesson,
  moduleFromFormState,
  parseSortOrder,
  validateLessonForm,
  versionSnapshotKey,
  type LessonFormState,
  type LessonMetaState,
} from "./lessonForm";
import LessonPreview from "./LessonPreview";
import {
  archiveLesson,
  createLessonWithVersion,
  getAdminLesson,
  getNextLessonSortOrder,
  publishLesson,
  saveLessonVersion,
  updateLessonMeta,
} from "./lessonsApi";
import { lessonBadges, parseSourceLines, pickLatestVersion, publishChecklist, versionTitle } from "./lessonStatus";
import PublishPanel from "./PublishPanel";
import VersionHistory from "./VersionHistory";

export interface LessonWorkspaceProps {
  lessonId: string;
}

/**
 * Coordinates the create/edit lesson form, live owner preview, publish checklist, and version history.
 */
export default function LessonWorkspace({ lessonId }: LessonWorkspaceProps) {
  const router = useRouter();
  const isNew = lessonId === "new";

  const [loading, setLoading] = useState(!isNew);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [lesson, setLesson] = useState<LessonRow | null>(null);
  const [versions, setVersions] = useState<LessonVersionRow[]>([]);
  const [authorNamesById, setAuthorNamesById] = useState<Record<string, string>>({});
  const [loadedVersionId, setLoadedVersionId] = useState<string | null>(null);

  const [form, setForm] = useState<LessonFormState>(() => createEmptyLessonForm(""));
  const [meta, setMeta] = useState<LessonMetaState>({ sortOrder: "1", segments: [] });

  const [savedVersionKey, setSavedVersionKey] = useState<string>(() =>
    versionSnapshotKey(createEmptyLessonForm("")),
  );
  const [savedMetaKey, setSavedMetaKey] = useState<string>(() =>
    metaSnapshotKey({ sortOrder: "1", segments: [] }),
  );

  const [triedSave, setTriedSave] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [savingMeta, setSavingMeta] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saveSuccess, setSaveSuccess] = useState("");
  const [metaError, setMetaError] = useState("");
  const [metaSuccess, setMetaSuccess] = useState("");

  const [languageConfirmed, setLanguageConfirmed] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [publishError, setPublishError] = useState("");
  const [publishSuccess, setPublishSuccess] = useState("");

  const [previewVersionId, setPreviewVersionId] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<"editor" | "preview">("editor");

  const loadExisting = useCallback(async () => {
    if (isNew) return;
    setLoading(true);
    setLoadError(null);
    const res = await getAdminLesson(lessonId);
    if (res.error !== undefined) {
      setLoadError(res.error);
      setLoading(false);
      return;
    }

    const { lesson: fetchedLesson, versions: fetchedVersions, authorNamesById: authors } = res.data;
    const latest = pickLatestVersion(fetchedVersions);
    const initialForm = formStateFromVersion(fetchedLesson.id, latest);
    const initialMeta = metaStateFromLesson(fetchedLesson);

    setLesson(fetchedLesson);
    setVersions(fetchedVersions);
    setAuthorNamesById(authors);
    setLoadedVersionId(latest?.id ?? null);
    setForm(initialForm);
    setMeta(initialMeta);
    setSavedVersionKey(versionSnapshotKey(initialForm));
    setSavedMetaKey(metaSnapshotKey(initialMeta));
    setLanguageConfirmed(false);
    setPreviewVersionId(null);
    setLoading(false);
  }, [isNew, lessonId]);

  useEffect(() => {
    if (isNew) {
      let active = true;
      void getNextLessonSortOrder().then((nextOrder) => {
        if (!active) return;
        const initialMeta = { sortOrder: String(nextOrder), segments: [] };
        setMeta((prev) => {
          // Preserve user input if they already started editing sortOrder before fetch resolved
          if (metaSnapshotKey(prev) !== metaSnapshotKey({ sortOrder: "1", segments: [] })) {
            return prev;
          }
          setSavedMetaKey(metaSnapshotKey(initialMeta));
          return initialMeta;
        });
      });
      return () => {
        active = false;
      };
    } else {
      void loadExisting();
    }
  }, [isNew, loadExisting]);

  const currentVersionKey = useMemo(() => versionSnapshotKey(form), [form]);
  const currentMetaKey = useMemo(() => metaSnapshotKey(meta), [meta]);
  const hasUnsavedVersionEdits = currentVersionKey !== savedVersionKey;
  const hasUnsavedMetaEdits = currentMetaKey !== savedMetaKey;
  const hasAnyUnsavedChanges = isNew
    ? currentVersionKey !== versionSnapshotKey(createEmptyLessonForm("")) || form.note.trim().length > 0
    : hasUnsavedVersionEdits || hasUnsavedMetaEdits;

  useAdminUnsavedGuard(hasAnyUnsavedChanges);

  const today = localISODate();
  const candidateModule = useMemo(() => moduleFromFormState(form), [form]);
  const formErrors = useMemo(() => validateLessonForm(form, meta, { isNew }), [form, meta, isNew]);
  const sourcesList = useMemo(() => parseSourceLines(form.sourcesText), [form.sourcesText]);

  const checklist = useMemo(
    () =>
      publishChecklist({
        content: candidateModule,
        sources: sourcesList,
        checkedAt: form.checkedAt || null,
        languageConfirmed,
        today,
      }),
    [candidateModule, sourcesList, form.checkedAt, languageConfirmed, today],
  );

  const activeSavedVersion = useMemo(
    () => (loadedVersionId ? versions.find((v) => v.id === loadedVersionId) ?? null : pickLatestVersion(versions)),
    [loadedVersionId, versions],
  );

  const previewVersion = useMemo(
    () => (previewVersionId ? versions.find((v) => v.id === previewVersionId) ?? null : null),
    [previewVersionId, versions],
  );

  const previewModule = useMemo(() => {
    if (!previewVersion) return candidateModule;
    return (
      parseModule(previewVersion.content) ??
      moduleFromFormState(formStateFromVersion(lessonId, previewVersion))
    );
  }, [previewVersion, lessonId, candidateModule]);

  const previewVersionLabel = useMemo(() => {
    if (!previewVersion) return null;
    const idx = versions.findIndex((v) => v.id === previewVersion.id);
    const verNum = idx >= 0 ? versions.length - idx : null;
    return verNum ? `Versi ${verNum}` : "versi lama";
  }, [previewVersion, versions]);

  const handleFormChange = (
    updater: (prev: LessonFormState) => LessonFormState,
    options?: { contentEdited?: boolean },
  ) => {
    setForm(updater);
    setSaveError("");
    setSaveSuccess("");
    setPublishError("");
    setPublishSuccess("");
    if (options?.contentEdited) {
      setLanguageConfirmed(false);
    }
    if (previewVersionId) {
      setPreviewVersionId(null);
    }
  };

  const handleMetaChange = (updater: (prev: LessonMetaState) => LessonMetaState) => {
    setMeta(updater);
    setMetaError("");
    setMetaSuccess("");
  };

  const handleSaveMeta = async () => {
    if (!lesson || isNew) return;
    const sortNum = parseSortOrder(meta.sortOrder);
    if (sortNum === null) {
      setMetaError("Urutan harus berupa angka bulat.");
      return;
    }

    setSavingMeta(true);
    setMetaError("");
    setMetaSuccess("");
    const res = await updateLessonMeta(lesson.id, {
      sortOrder: sortNum,
      segments: meta.segments,
    });
    setSavingMeta(false);

    if (res.error !== undefined) {
      setMetaError(res.error);
      return;
    }
    setLesson(res.data);
    const nextMeta = metaStateFromLesson(res.data);
    setMeta(nextMeta);
    setSavedMetaKey(metaSnapshotKey(nextMeta));
    setMetaSuccess("Urutan dan jenis usaha berhasil disimpan.");
  };

  const handleSaveDraft = async () => {
    setTriedSave(true);
    setSaveError("");
    setSaveSuccess("");
    setPublishError("");
    setPublishSuccess("");

    if (formErrors.allMessages.length > 0) {
      setSaveError("Masih ada isian yang perlu dilengkapi sebelum menyimpan draf.");
      return;
    }

    const sortNum = parseSortOrder(meta.sortOrder);
    if (sortNum === null) {
      setSaveError("Urutan materi harus berupa angka bulat.");
      return;
    }

    setSavingDraft(true);
    try {
      if (isNew) {
        const slug = form.id.trim();
        const res = await createLessonWithVersion({
          id: slug,
          sortOrder: sortNum,
          segments: meta.segments,
          content: { ...candidateModule, id: slug },
          sources: sourcesList,
          checkedAt: form.checkedAt || null,
          note: form.note.trim(),
        });
        if (res.error !== undefined) {
          setSaveError(res.error);
          return;
        }
        const savedForm = formStateFromVersion(res.data.lesson.id, res.data.version);
        const savedMeta = metaStateFromLesson(res.data.lesson);
        setSavedVersionKey(versionSnapshotKey(savedForm));
        setSavedMetaKey(metaSnapshotKey(savedMeta));
        setForm(savedForm);
        setTriedSave(false);
        router.replace(`/admin/materi/${encodeURIComponent(res.data.lesson.id)}`);
        return;
      }

      if (!lesson) return;

      if (hasUnsavedMetaEdits) {
        const metaRes = await updateLessonMeta(lesson.id, {
          sortOrder: sortNum,
          segments: meta.segments,
        });
        if (metaRes.error !== undefined) {
          setSaveError(metaRes.error);
          return;
        }
        setLesson(metaRes.data);
        setSavedMetaKey(metaSnapshotKey(metaStateFromLesson(metaRes.data)));
      }

      const res = await saveLessonVersion({
        lessonId: lesson.id,
        content: { ...candidateModule, id: lesson.id },
        sources: sourcesList,
        checkedAt: form.checkedAt || null,
        note: form.note.trim(),
      });

      if (res.error !== undefined) {
        setSaveError(res.error);
        return;
      }

      const createdVersion = res.data;
      const nextVersions = [createdVersion, ...versions];
      const nextForm = formStateFromVersion(lesson.id, createdVersion);

      setVersions(nextVersions);
      setLoadedVersionId(createdVersion.id);
      setForm(nextForm);
      setSavedVersionKey(versionSnapshotKey(nextForm));
      setTriedSave(false);
      setSaveSuccess("Draf versi baru berhasil disimpan.");

      // Refresh author name map silently if needed
      const detailRes = await getAdminLesson(lesson.id);
      if (detailRes.error === undefined) {
        setLesson(detailRes.data.lesson);
        setVersions(detailRes.data.versions);
        setAuthorNamesById(detailRes.data.authorNamesById);
      }
    } finally {
      setSavingDraft(false);
    }
  };

  const handlePublish = async () => {
    if (!lesson || !activeSavedVersion || hasUnsavedVersionEdits || hasUnsavedMetaEdits || !checklist.canPublish) {
      return;
    }
    setPublishing(true);
    setPublishError("");
    setPublishSuccess("");
    try {
      const res = await publishLesson(lesson.id, activeSavedVersion.id);
      if (res.error !== undefined) {
        setPublishError(res.error);
        return;
      }
      setLesson(res.data);
      setPublishSuccess("Materi berhasil diterbitkan dan sudah tampil untuk pemilik warung.");
    } finally {
      setPublishing(false);
    }
  };

  const handleArchive = async () => {
    if (!lesson) return;
    setArchiving(true);
    setPublishError("");
    setPublishSuccess("");
    try {
      const res = await archiveLesson(lesson.id);
      if (res.error !== undefined) {
        setPublishError(res.error);
        return;
      }
      setLesson(res.data);
      setPublishSuccess("Materi diarsipkan. Pemilik warung tidak lagi melihat materi ini.");
    } finally {
      setArchiving(false);
    }
  };

  const handlePreviewVersion = (v: LessonVersionRow) => {
    setPreviewVersionId(v.id);
    setMobileTab("preview");
  };

  const handleLoadAsBase = (v: LessonVersionRow) => {
    if (
      hasUnsavedVersionEdits &&
      !window.confirm("Isian yang belum disimpan akan diganti dengan isi versi ini. Lanjutkan?")
    ) {
      return;
    }
    if (!lesson) return;
    const loaded = formStateFromVersion(lesson.id, v);
    setForm(loaded);
    setLoadedVersionId(v.id);
    setSavedVersionKey(versionSnapshotKey(loaded));
    setLanguageConfirmed(false);
    setPreviewVersionId(null);
    setSaveError("");
    setSaveSuccess("Versi dipilih dimuat ke editor. Ubah seperlunya lalu klik Simpan draf.");
    setPublishError("");
    setPublishSuccess("");
    setMobileTab("editor");
  };

  const handleRollbackPublish = async (v: LessonVersionRow): Promise<boolean> => {
    if (!lesson) return false;
    setPublishError("");
    setPublishSuccess("");
    const res = await publishLesson(lesson.id, v.id);
    if (res.error !== undefined) {
      setPublishError(res.error);
      return false;
    }
    setLesson(res.data);
    const loaded = formStateFromVersion(lesson.id, v);
    setForm(loaded);
    setLoadedVersionId(v.id);
    setSavedVersionKey(versionSnapshotKey(loaded));
    setLanguageConfirmed(false);
    setPreviewVersionId(null);
    setPublishSuccess("Versi pilihan berhasil diterbitkan ulang.");
    return true;
  };

  const handleBackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (
      hasAnyUnsavedChanges &&
      !window.confirm("Ada perubahan yang belum disimpan. Yakin ingin kembali ke daftar materi?")
    ) {
      e.preventDefault();
    }
  };

  if (loading) {
    return (
      <div role="status" className="mx-auto max-w-4xl rounded-sheet bg-surface-raised p-6 text-base text-ink-muted">
        Memuat materi...
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto flex max-w-3xl flex-col gap-4">
        <Link
          href="/admin/materi"
          className="inline-flex h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          Kembali ke daftar materi
        </Link>
        <div role="alert" className="flex flex-col gap-4 rounded-sheet bg-expense-tint p-6 text-expense">
          <p className="text-base font-semibold">{loadError}</p>
          <div>
            <button
              type="button"
              onClick={() => void loadExisting()}
              className="inline-flex h-11 items-center gap-2 rounded-control border-[1.5px] border-expense bg-surface-raised px-4 text-base font-semibold text-expense hover:bg-expense-tint"
            >
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
              Coba lagi
            </button>
          </div>
        </div>
      </div>
    );
  }

  const headerTitle = isNew ? "Materi Baru" : versionTitle(activeSavedVersion, lesson?.id ?? lessonId);
  const badges = lesson ? lessonBadges(lesson, versions, today) : (["Draf"] as const);

  return (
    <div className="flex flex-col gap-6">
      {/* Page header */}
      <div className="flex flex-col gap-3">
        <Link
          href="/admin/materi"
          onClick={handleBackClick}
          className="-ml-2 inline-flex h-11 items-center gap-2 self-start rounded-control px-2 text-base font-semibold text-accent-catat hover:bg-accent-catat-tint"
        >
          <ArrowLeft aria-hidden="true" className="h-5 w-5" />
          Kembali ke daftar materi
        </Link>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold leading-tight text-ink">{headerTitle}</h1>
            {!isNew && lesson && (
              <p className="mt-0.5 text-sm text-ink-muted">
                Kode: {lesson.id} · Urutan {lesson.sort_order}
              </p>
            )}
          </div>
          <LessonBadges badges={badges} />
        </div>
      </div>

      {/* Narrow-screen tab switch between Editor and Preview */}
      <div role="tablist" aria-label="Tampilan halaman materi" className="grid grid-cols-2 gap-2 lg:hidden">
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "editor"}
          onClick={() => setMobileTab("editor")}
          className={`h-12 rounded-control text-base font-semibold ${
            mobileTab === "editor"
              ? "bg-accent-catat text-on-accent"
              : "border-[1.5px] border-line-strong bg-surface-raised text-ink"
          }`}
        >
          Editor
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mobileTab === "preview"}
          onClick={() => setMobileTab("preview")}
          className={`h-12 rounded-control text-base font-semibold ${
            mobileTab === "preview"
              ? "bg-accent-catat text-on-accent"
              : "border-[1.5px] border-line-strong bg-surface-raised text-ink"
          }`}
        >
          Pratinjau
        </button>
      </div>

      {/* Single DOM layout: mobile shows selected tab; desktop (>= lg) places Editor/Publish/History left and Preview sticky right */}
      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:items-start">
        <div className={mobileTab === "editor" ? "lg:col-start-1 lg:row-start-1" : "hidden lg:col-start-1 lg:row-start-1 lg:block"}>
          <LessonEditor
            isNew={isNew}
            form={form}
            meta={meta}
            errors={formErrors}
            triedSave={triedSave}
            savingDraft={savingDraft}
            savingMeta={savingMeta}
            hasUnsavedMetaEdits={hasUnsavedMetaEdits}
            saveError={saveError}
            saveSuccess={saveSuccess}
            metaError={metaError}
            metaSuccess={metaSuccess}
            onFormChange={handleFormChange}
            onMetaChange={handleMetaChange}
            onSaveDraft={handleSaveDraft}
            onSaveMeta={handleSaveMeta}
          />
        </div>

        <div className={mobileTab === "editor" ? "lg:col-start-1 lg:row-start-2" : "hidden lg:col-start-1 lg:row-start-2 lg:block"}>
          <PublishPanel
            lesson={lesson}
            activeVersion={activeSavedVersion}
            hasUnsavedVersionEdits={hasUnsavedVersionEdits}
            hasUnsavedMetaEdits={hasUnsavedMetaEdits}
            checklist={checklist}
            languageConfirmed={languageConfirmed}
            onLanguageConfirmedChange={setLanguageConfirmed}
            publishing={publishing}
            archiving={archiving}
            publishError={publishError}
            publishSuccess={publishSuccess}
            onPublish={handlePublish}
            onArchive={handleArchive}
          />
        </div>

        {!isNew && lesson && (
          <div className={mobileTab === "editor" ? "lg:col-start-1 lg:row-start-3" : "hidden lg:col-start-1 lg:row-start-3 lg:block"}>
            <VersionHistory
              lesson={lesson}
              versions={versions}
              authorNamesById={authorNamesById}
              activePreviewVersionId={previewVersionId}
              today={today}
              onPreviewVersion={handlePreviewVersion}
              onLoadAsBase={handleLoadAsBase}
              onRollbackPublish={handleRollbackPublish}
            />
          </div>
        )}

        <div
          className={
            mobileTab === "preview"
              ? "lg:sticky lg:top-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
              : "hidden lg:sticky lg:top-6 lg:col-start-2 lg:row-span-3 lg:row-start-1 lg:block lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
          }
        >
          <LessonPreview
            module={previewModule}
            segments={meta.segments}
            previewVersionLabel={previewVersionLabel}
            onExitVersionPreview={() => setPreviewVersionId(null)}
          />
        </div>
      </div>
    </div>
  );
}
