import { describe, expect, it } from "vitest";
import { SETTINGS_KEY, ZOOM_MIN, ZOOM_MAX, ZOOM_STEP, clampZoom, nextZoom, decodeSettings, encodeSettings } from "../../apps/web/src/settings.js";
import { DEFAULT_JOURNAL_DATE_FORMAT } from "../../apps/web/src/journal-date-format.js";

// Red baseline for add-autosave-session-restore-zoom (tasks 1.2): apps/web/src/settings.ts does not
// exist yet, so this file MUST fail on module resolution — never on a weakened assertion.
// Pinned contract choices: an out-of-bounds stored zoom is clamped IN on decode (not rejected), and
// every clamp/step result lands back on the one-decimal grid, so ctrl+wheel accumulation cannot drift.

const onGrid = (value: number): boolean => Math.abs(value * 10 - Math.round(value * 10)) < 1e-9;

describe("settings storage contract", () => {
  it("is the versioned tessera settings key with bounded zoom limits", () => {
    expect(SETTINGS_KEY).toBe("tessera.settings.v1");
    expect(ZOOM_MIN).toBe(0.5);
    expect(ZOOM_MAX).toBe(2.0);
    expect(ZOOM_STEP).toBe(0.1);
  });
});

describe("clampZoom", () => {
  it("keeps an in-range level and pins the limits", () => {
    expect(clampZoom(1)).toBe(1);
    expect(clampZoom(1.4)).toBe(1.4);
    expect(clampZoom(ZOOM_MIN)).toBe(0.5);
    expect(clampZoom(ZOOM_MAX)).toBe(2);
  });

  it("clamps below the floor and above the ceiling", () => {
    expect(clampZoom(0.49)).toBe(0.5);
    expect(clampZoom(0)).toBe(0.5);
    expect(clampZoom(-3)).toBe(0.5);
    expect(clampZoom(2.01)).toBe(2);
    expect(clampZoom(9)).toBe(2);
  });

  it("falls back to 1 for a value that is not a usable number", () => {
    for (const junk of [Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY]) {
      expect(clampZoom(junk)).toBe(1);
    }
  });

  it("snaps to the one-decimal grid so float drift never reaches the DOM", () => {
    expect(clampZoom(1.234)).toBe(1.2);
    expect(clampZoom(1.29999)).toBe(1.3);
    expect(clampZoom(0.9999999)).toBe(1);
    expect(onGrid(clampZoom(1.777777))).toBe(true);
  });

  it("honours explicit bounds", () => {
    expect(clampZoom(0.9, 1.0, 1.5)).toBe(1);
    expect(clampZoom(1.8, 1.0, 1.5)).toBe(1.5);
    // An in-range value must survive untouched even under custom bounds; an above-bound value
    // clamps down to the ceiling (the original red draft pinned clampZoom(0.3, 0.2, 0.4) to 0.4,
    // which contradicts the clamp semantics the property suite pins — corrected BEFORE any
    // implementation existed, recorded in evidence/implementation-run-2026-10-08.md).
    expect(clampZoom(0.3, 0.2, 0.4)).toBe(0.3);
    expect(clampZoom(0.5, 0.2, 0.4)).toBe(0.4);
  });
});

describe("nextZoom", () => {
  it("steps up on the grid without float drift", () => {
    expect(nextZoom(1, 1)).toBe(1.1);
    expect(nextZoom(1.1, 1)).toBe(1.2);
    expect(nextZoom(1.2, 1)).toBe(1.3);
    expect(nextZoom(1.9, 1)).toBe(2);
  });

  it("steps down on the grid", () => {
    expect(nextZoom(1, -1)).toBe(0.9);
    expect(nextZoom(1.2, -1)).toBe(1.1);
    expect(nextZoom(0.6, -1)).toBe(0.5);
  });

  it("saturates at the limits instead of wrapping or escaping", () => {
    expect(nextZoom(ZOOM_MAX, 1)).toBe(2);
    expect(nextZoom(2.4, 1)).toBe(2);
    expect(nextZoom(ZOOM_MIN, -1)).toBe(0.5);
    expect(nextZoom(0.2, -1)).toBe(0.5);
  });

  it("resets to 1.0 for direction zero from any level", () => {
    expect(nextZoom(1.7, 0)).toBe(1);
    expect(nextZoom(0.5, 0)).toBe(1);
    expect(nextZoom(2, 0)).toBe(1);
    expect(nextZoom(1, 0)).toBe(1);
  });

  it("walks the whole range and stays legal at every step", () => {
    let zoom = 1;
    for (let i = 0; i < 20; i++) {
      zoom = nextZoom(zoom, 1);
      expect(zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
      expect(zoom).toBeLessThanOrEqual(ZOOM_MAX);
      expect(onGrid(zoom)).toBe(true);
    }
    expect(zoom).toBe(2);
    for (let i = 0; i < 40; i++) {
      zoom = nextZoom(zoom, -1);
      expect(zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
      expect(zoom).toBeLessThanOrEqual(ZOOM_MAX);
      expect(onGrid(zoom)).toBe(true);
    }
    expect(zoom).toBe(0.5);
  });

  it("honours explicit bounds and step", () => {
    expect(nextZoom(1.6, 1, 1.5, 1.8, ZOOM_STEP)).toBe(1.7);
    expect(nextZoom(1.8, 1, 1.5, 1.8, ZOOM_STEP)).toBe(1.8);
    expect(nextZoom(1.5, -1, 1.5, 1.8, ZOOM_STEP)).toBe(1.5);
    expect(nextZoom(1, 1, 1, 3, 0.5)).toBe(1.5);
  });
});

describe("decodeSettings", () => {
  // Contract amendment add-journal-date-display-format (tasks 1.3, design D6): the codec moves to
  // version 2 carrying journalDateFormat. This intentionally REVERSES the old pins that rejected
  // version 2 and returned version 1 objects — a registered contract change, not a weakened check:
  // legacy v1 stores decode to normalized v2 with the default format, unknown/invalid formats fall
  // back to the default, and every zoom rejection/clamp pin survives unchanged in v2 shape.
  it("accepts a pinned-good stored level and defaults the format", () => {
    expect(decodeSettings({ version: 2, zoom: 1.4, journalDateFormat: "DD.MM.YYYY" })).toEqual({ version: 2, zoom: 1.4, journalDateFormat: "DD.MM.YYYY" });
    expect(decodeSettings({ version: 2, zoom: 1 })).toEqual({ version: 2, zoom: 1, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
  });

  it("decodes a legacy v1 store into normalized v2 with the default format", () => {
    expect(decodeSettings({ version: 1, zoom: 1.4 })).toEqual({ version: 2, zoom: 1.4, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
    expect(decodeSettings({ version: 1, zoom: 9.0 })).toEqual({ version: 2, zoom: 2, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
  });

  it("falls back to the default format for an invalid or unknown stored format key (pinned decode choice)", () => {
    expect(decodeSettings({ version: 2, zoom: 1, journalDateFormat: "MM/DD/YYYY" })).toEqual({ version: 2, zoom: 1, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
    expect(decodeSettings({ version: 2, zoom: 1, journalDateFormat: 42 })).toEqual({ version: 2, zoom: 1, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
  });

  it("rejects a wrong version, a missing field and a non-numeric zoom", () => {
    expect(decodeSettings({ version: 3, zoom: 1 })).toBeNull();
    expect(decodeSettings({ zoom: 1 })).toBeNull();
    expect(decodeSettings({ version: 2 })).toBeNull();
    expect(decodeSettings({ zoom: "1" })).toBeNull();
    expect(decodeSettings({ version: 1, zoom: "1" })).toBeNull();
    expect(decodeSettings({ version: 1 })).toBeNull();
    expect(decodeSettings({ version: 2, zoom: null })).toBeNull();
    expect(decodeSettings({ version: 2, zoom: true })).toBeNull();
  });

  it("rejects a non-finite or non-object store", () => {
    expect(decodeSettings({ version: 2, zoom: Number.POSITIVE_INFINITY })).toBeNull();
    expect(decodeSettings({ version: 2, zoom: Number.NEGATIVE_INFINITY })).toBeNull();
    expect(decodeSettings({ version: 2, zoom: Number.NaN })).toBeNull();
    for (const junk of [undefined, null, "tessera", 42, [], [{ version: 2, zoom: 1 }]]) {
      expect(decodeSettings(junk)).toBeNull();
    }
  });

  it("clamps an out-of-bounds stored level in (pinned decode choice)", () => {
    expect(decodeSettings({ version: 2, zoom: 9.0 })).toEqual({ version: 2, zoom: 2, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
    expect(decodeSettings({ version: 2, zoom: 0.1 })).toEqual({ version: 2, zoom: 0.5, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
    expect(decodeSettings({ version: 2, zoom: 1.37 })).toEqual({ version: 2, zoom: 1.4, journalDateFormat: DEFAULT_JOURNAL_DATE_FORMAT });
  });

  it("encodes exactly the decoded v2 shape so a page reload round-trips the format choice", () => {
    const decoded = decodeSettings({ version: 2, zoom: 1, journalDateFormat: "D MMMM YYYY" })!;
    expect(JSON.parse(encodeSettings(decoded))).toEqual({ version: 2, zoom: 1, journalDateFormat: "D MMMM YYYY" });
    expect(decodeSettings(JSON.parse(encodeSettings(decoded)))).toEqual(decoded);
  });
});
