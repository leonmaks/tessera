import { describe, expect, it } from "vitest";
import { LAYOUT_KEY, decodeLayout, encodeLayout } from "../../apps/web/src/layout.js";

// The sidebar's collapsed/expanded state is a renderer layout preference. It persists like the zoom
// store does (mirror of settings.ts), but deliberately outside the settings schema: visibility is not
// an editor setting, and this carrier must not bump the settings contract for it. Decode is total — a
// missing or malformed payload degrades to the default (open) instead of breaking the shell.

describe("layout preference store", () => {
  it("round-trips an encoded preference", () => {
    const stored = encodeLayout({ version: 1, sidebarOpen: false });
    expect(decodeLayout(JSON.parse(stored))).toEqual({ version: 1, sidebarOpen: false });
  });

  it("defaults to an open sidebar when nothing is stored", () => {
    expect(decodeLayout(undefined)).toEqual({ version: 1, sidebarOpen: true });
    expect(decodeLayout(null)).toEqual({ version: 1, sidebarOpen: true });
    expect(decodeLayout("")).toEqual({ version: 1, sidebarOpen: true });
  });

  it("degrades malformed payloads to the default instead of throwing", () => {
    expect(decodeLayout({ version: 2, sidebarOpen: false })).toEqual({ version: 1, sidebarOpen: true });
    expect(decodeLayout({ version: 1, sidebarOpen: "no" })).toEqual({ version: 1, sidebarOpen: true });
    expect(decodeLayout(42)).toEqual({ version: 1, sidebarOpen: true });
    expect(decodeLayout(["x"])).toEqual({ version: 1, sidebarOpen: true });
  });

  it("keeps the documented storage key", () => {
    expect(LAYOUT_KEY).toBe("tessera.layout.v1");
  });
});
