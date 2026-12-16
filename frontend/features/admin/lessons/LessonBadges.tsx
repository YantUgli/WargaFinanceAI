import React from "react";
import type { LessonBadge } from "./lessonStatus";

const BADGE_CLASSES: Record<LessonBadge, string> = {
  Terbit: "bg-income-tint text-income",
  Draf: "bg-surface-sunk text-ink",
  Diarsipkan: "bg-surface-sunk text-ink-muted",
  "Ada perubahan belum terbit": "bg-accent-catat-tint text-accent-catat-deep",
  "Perlu dicek": "bg-accent-belajar-tint text-accent-belajar-deep",
  "Belum ada sumber": "bg-expense-tint text-expense",
};

/**
 * Renders status and quality badges for an admin lesson row or header.
 */
export default function LessonBadges({ badges }: { badges: readonly LessonBadge[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5" aria-label="Status materi">
      {badges.map((badge) => (
        <li
          key={badge}
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${BADGE_CLASSES[badge]}`}
        >
          {badge}
        </li>
      ))}
    </ul>
  );
}
