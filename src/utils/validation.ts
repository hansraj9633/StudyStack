/**
 * Volumetric & format guards synchronized with firebase-blueprint.json & firestore.rules.
 */
export const FIELD_LIMITS = {
  idMax: 128,
  displayNameMax: 100,
  courseTitleMax: 140,
  courseDescriptionMax: 1000,
  courseCategoryMax: 80,
  courseGoalMax: 300,
  moduleTitleMax: 140,
  lessonTitleMax: 180,
  youtubeUrlMax: 300,
  noteTitleMax: 180,
  noteContentMax: 50000,
  bookmarkLabelMax: 140,
  bookmarkNoteMax: 500,
  plannerTitleMax: 160,
  maxTags: 10,
  tagMaxLength: 60,
} as const;

export const VALID_ID_REGEX = /^[a-zA-Z0-9_-]+$/;

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, FIELD_LIMITS.idMax);
  return cleaned || `id-${Date.now()}`;
}

export function generateRecordId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}

export function clampString(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export function sanitizeTags(tags: string[]): string[] {
  const out: string[] = [];
  for (const tag of tags) {
    const clean = clampString(tag, FIELD_LIMITS.tagMaxLength);
    if (clean && !out.includes(clean)) {
      out.push(clean);
    }
    if (out.length >= FIELD_LIMITS.maxTags) break;
  }
  return out;
}
