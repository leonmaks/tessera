// D5 (add-autosave-session-restore-zoom): one persisted zoom level owned by the renderer, shared
// by both shells. Pure module — storage access and DOM application live in main.tsx; the grid and
// bounds contract is pinned by tests/unit/settings-zoom.test.ts and tests/property.
// D6 (add-journal-date-display-format): the store moves to version 2 carrying journalDateFormat.
// A registered contract change (not a softening): legacy v1 stores decode to a normalized v2 with
// the default format, an unknown stored format decodes to the default, and every zoom pin holds.

import { DEFAULT_JOURNAL_DATE_FORMAT, isJournalDateFormat } from './journal-date-format.js';
import type { JournalDateFormat } from './journal-date-format.js';

export interface AppSettings {
  version: 2;
  zoom: number;
  journalDateFormat: JournalDateFormat;
}

export const SETTINGS_KEY = 'tessera.settings.v1';
export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 2.0;
export const ZOOM_STEP = 0.1;

const onGrid = (value: number): number => Math.round(value * 10) / 10;

export function clampZoom(value: number, min: number = ZOOM_MIN, max: number = ZOOM_MAX): number {
  if (!Number.isFinite(value)) return onGrid(Math.min(Math.max(1, min), max));
  return onGrid(Math.min(Math.max(value, min), max));
}

export function nextZoom(current: number, direction: -1 | 0 | 1, min?: number, max?: number, step: number = ZOOM_STEP): number {
  // The menu's reset intent arrives as direction 0 and lands on exactly 1.0.
  if (direction === 0) return clampZoom(1, min, max);
  return clampZoom(clampZoom(current, min, max) + direction * step, min, max);
}

export function encodeSettings(settings: AppSettings): string {
  return JSON.stringify(settings);
}

export function decodeSettings(raw: unknown): AppSettings | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const value = raw as Record<string, unknown>;
  if (value.version !== 1 && value.version !== 2) return null;
  const zoom = value.zoom;
  if (typeof zoom !== 'number' || !Number.isFinite(zoom)) return null;
  // A stored level outside today's bounds is clamped in (pinned decode choice), never rejected:
  // the user's persisted preference stays as close as possible. A v1 store lacks the format and a
  // format outside the closed registry is not a reason to lose the whole store — both decode to
  // the default (pinned), so normalization to v2 is total.
  const journalDateFormat = isJournalDateFormat(value.journalDateFormat) ? value.journalDateFormat : DEFAULT_JOURNAL_DATE_FORMAT;
  return { version: 2, zoom: clampZoom(zoom), journalDateFormat };
}
