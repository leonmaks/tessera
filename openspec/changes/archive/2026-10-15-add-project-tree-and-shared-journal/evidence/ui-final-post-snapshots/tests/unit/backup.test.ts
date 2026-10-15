import { describe, expect, it } from "vitest";
import { mkdtempSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createGraphDatabase } from "../../packages/graph-db/src/index.js";
// fail-first: the SQLite-consistent backup/restore adapter is a Phase 09 task 7.1 deliverable.
// The export below does not exist yet, which is what makes this test file red.
// eslint-disable-next-line import/no-unresolved
import { createBackupAdapter } from "../../packages/graph-db/src/backup.js";

const entity = "00000000-0000-4000-8000-000000000071";
const entityForRestore = "00000000-0000-4000-8000-000000000072";
const operation = "00000000-0000-4000-8000-000000000070";
const operationForRestore = "00000000-0000-4000-8000-000000000080";
const options = { clock: { now: () => 1 }, uuid: { next: () => entity } };

describe("desktop CLI runtime backup adapter (phase 09, task 7.1)", () => {
  it("produces a SQLite-consistent, restorable backup file from a live graph", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tessera-backup-"));
    const path = join(dir, "graph.sqlite");
    const db = createGraphDatabase({ ...options, path });
    const backup = createBackupAdapter();
    try {
      await db.transact({ operationId: operation, source: "editor", assertions: [{ kind: "entity.create", uuid: entity }] });
      const snapshotPath = await backup.backup(db);
      expect(typeof snapshotPath).toBe("string");
      expect(snapshotPath.length).toBeGreaterThan(0);
      expect(existsSync(snapshotPath)).toBe(true);
      // The snapshot must itself open as a valid, current graph — not a partial copy.
      const snapshotDb = createGraphDatabase({ ...options, path: snapshotPath });
      try {
        expect(snapshotDb.revision).toBe(1);
        await expect(snapshotDb.pull(["*"], entity)).resolves.toMatchObject({ status: "found" });
      } finally { await snapshotDb.close(); }
    } finally { await db.close(); }
  });

  it("restores a working graph from a backup snapshot preserving revision and facts", async () => {
    const dir = mkdtempSync(join(tmpdir(), "tessera-restore-"));
    const sourcePath = join(dir, "source.sqlite");
    const db = createGraphDatabase({ ...options, path: sourcePath });
    const backup = createBackupAdapter();
    try {
      await db.transact({
        operationId: operationForRestore,
        source: "editor",
        assertions: [
          { kind: "entity.create", uuid: entityForRestore },
          { kind: "fact.set", entity: entityForRestore, attribute: ":block/title", value: "Backed up" }
        ]
      });
      const snapshotPath = await backup.backup(db);
      const restoredPath = join(dir, "restored.sqlite");
      await backup.restore(restoredPath, snapshotPath);
      expect(existsSync(restoredPath)).toBe(true);
      const restored = createGraphDatabase({ ...options, path: restoredPath });
      try {
        expect(restored.revision).toBe(1);
        await expect(restored.pull(["*"], entityForRestore)).resolves.toMatchObject({
          status: "found",
          entity: { attributes: { ":block/title": ["Backed up"] } }
        });
      } finally { await restored.close(); }
    } finally { await db.close(); }
  });
});