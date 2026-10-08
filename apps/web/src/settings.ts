// D5 (add-autosave-session-restore-zoom): one persisted zoom level owned by the renderer, shared
// by both shells. Pure module — storage access and DOM application live in main.tsx; the grid and
// bounds contract is pinned by tests/unit/settings-zoom.test.ts and tests/property.

export interface AppSettings {
  version: 1;
  zoom: number;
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
  if (value.version !== 1) return null;
  const zoom = value.zoom;
  if (typeof zoom !== 'number' || !Number.isFinite(zoom)) return null;
  // A stored level outside today's bounds is clamped in (pinned decode choice), never rejected:
  // the user's persisted preference stays as close as possible.
  return { version: 1, zoom: clampZoom(zoom) };
}
