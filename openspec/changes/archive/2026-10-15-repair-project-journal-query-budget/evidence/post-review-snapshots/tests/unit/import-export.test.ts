import { expect, it } from "vitest";
import { createImportExport } from "../../packages/import-export/src/index.js";

it("round-trips semantic references and rejects bounded input", () => {
  const io = createImportExport({ maxChars: 100, maxDepth: 2 });
  const imported = io.importMarkdown("- Discuss [[Architecture]]\n  - ![logo](assets/logo.png)");
  expect(io.importMarkdown(io.exportMarkdown(imported))).toEqual(imported);
  expect(() => io.importMarkdown("      - too deep")).toThrow("IMPORT_LIMIT");
});

it("round-trips node properties through Logseq-compatible export", () => {
  const io = createImportExport();
  const doc = io.importMarkdown("- Owner:: Alice\n  - note [[Architecture]]");
  expect(doc.blocks[0]!.properties).toEqual([{ key: "Owner", rawValue: "Alice" }]);
  const reimported = io.importMarkdown(io.exportMarkdown(doc));
  expect(reimported.blocks[0]!.properties).toEqual([{ key: "Owner", rawValue: "Alice" }]);
});

it("round-trips tags and task markers through Logseq-compatible export", () => {
  const io = createImportExport();
  const doc = io.importMarkdown("- TODO Fix #urgent issue");
  expect(doc.blocks[0]!.inline.some(node => node.kind === "tag" && node.title === "urgent")).toBe(true);
  const reimported = io.importMarkdown(io.exportMarkdown(doc));
  expect(reimported.blocks[0]!.inline.some(node => node.kind === "tag" && node.title === "urgent")).toBe(true);
  expect(reimported.blocks[0]!.text).toContain("TODO");
});

it("preserves asset references as portable metadata", () => {
  const io = createImportExport();
  const doc = io.importMarkdown("- see ![logo](assets/logo.png)");
  expect(doc.assets).toContain("assets/logo.png");
  expect(io.importMarkdown(io.exportMarkdown(doc)).assets).toContain("assets/logo.png");
});

it("rejects input beyond the configured depth limit deterministically", () => {
  const io = createImportExport({ maxDepth: 2 });
  expect(() => io.importMarkdown("      - too deep")).toThrow("IMPORT_LIMIT");
});