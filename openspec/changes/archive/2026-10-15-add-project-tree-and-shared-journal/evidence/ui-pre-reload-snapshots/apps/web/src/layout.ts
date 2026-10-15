// D4 (add-app-shell-nav-bar): the sidebar's collapsed/expanded state is a renderer layout preference.
// It persists like the zoom store does (mirror of settings.ts) but deliberately outside the settings
// schema — visibility is not an editor setting, and this carrier must not bump the settings contract
// for it. Decode is total: a missing or malformed payload degrades to the default (open) instead of
// breaking the shell, the same normalization choice the settings store pins.

export interface LayoutPrefs {
  version: 1;
  sidebarOpen: boolean;
}

export const LAYOUT_KEY = 'tessera.layout.v1';

export function encodeLayout(prefs: LayoutPrefs): string {
  return JSON.stringify(prefs);
}

export function decodeLayout(raw: unknown): LayoutPrefs {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return { version: 1, sidebarOpen: true };
  const value = raw as Record<string, unknown>;
  // Anything that is not an explicit version-1 payload with a strict boolean decodes to the default.
  // An unknown stored state is not a reason to lose the whole shell.
  if (value.version !== 1 || typeof value.sidebarOpen !== 'boolean') return { version: 1, sidebarOpen: true };
  return { version: 1, sidebarOpen: value.sidebarOpen };
}
