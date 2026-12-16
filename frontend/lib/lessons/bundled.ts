import educationData from "@/content/education.json";
import type { Module } from "@/features/education/types";

// Lesson content lives in frontend/content/education.json so the Flutter app can bundle the same file.
export const BUNDLED_MODULES = educationData as Module[];
