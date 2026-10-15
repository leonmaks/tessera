import { DatabaseSync } from "node:sqlite";
import { copyFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import type { GraphDatabase } from "./contracts.js";

export interface GraphBackupAdapter {
  /** Produces a SQLite-consistent, restorable snapshot file from the live graph. */
  backup(db: GraphDatabase): Promise<string>;
  /** Restores a working graph file at `targetPath` from a previously produced snapshot. */
  restore(targetPath: string, snapshotPath: string): Promise<void>;
}

function quote(path: string): string { return `'${path.replaceAll("'", "''")}'`; }

function uniqueSnapshotPath(dbPath: string): string {
  return `${dbPath}.backup-${Date.now()}.sqlite`;
}

export function createBackupAdapter(): GraphBackupAdapter {
  return {
    async backup(db: GraphDatabase): Promise<string> {
      const snapshotPath = uniqueSnapshotPath(db.path);
      // A second readonly connection issues VACUUM INTO, which snapshots the committed
      // state of the live database into a fresh, self-contained SQLite file.
      const copy = new DatabaseSync(db.path, { readOnly: true });
      try {
        copy.exec(`VACUUM INTO ${quote(snapshotPath)}`);
      } finally {
        copy.close();
      }
      return snapshotPath;
    },
    async restore(targetPath: string, snapshotPath: string): Promise<void> {
      // The snapshot is already a complete SQLite database; a byte copy yields a
      // consistent working graph without touching the live connection.
      mkdirSync(dirname(targetPath), { recursive: true });
      copyFileSync(snapshotPath, targetPath);
    }
  };
}