import { richDocumentSchema, stableJson } from '@tessera-ts/domain';

export type SectionDisclosureSnapshot = {
  readonly documentKey: string;
  readonly flags: ReadonlyMap<string, boolean>;
};

type PersistedSectionDisclosure = { readonly fingerprint: string; readonly flags: ReadonlyMap<string, boolean> };

/** Apply the same defaults as the worker before comparing drafts and saved documents. */
export function sectionDisclosureDocumentKey(document: unknown): string | undefined {
  const parsed = richDocumentSchema.safeParse(document);
  return parsed.success ? stableJson(parsed.data) : undefined;
}

// Fingerprint the exact canonical key locally without storing a second copy of the document.
export function sectionDocumentFingerprint(documentKey: string): string {
  let hash = 0xcbf29ce484222325n;
  for (let index = 0; index < documentKey.length; index++) {
    hash = BigInt.asUintN(64, (hash ^ BigInt(documentKey.charCodeAt(index))) * 0x100000001b3n);
  }
  return hash.toString(16).padStart(16, '0');
}

const keyFor = (graphId: string, blockId: string) =>
  `tessera.section-disclosure.v1:${encodeURIComponent(graphId)}:${encodeURIComponent(blockId)}`;

export function readSectionDisclosurePreference(graphId: string, blockId: string): PersistedSectionDisclosure | undefined {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(keyFor(graphId, blockId)) ?? 'null');
    if (!raw || typeof raw !== 'object' || !('fingerprint' in raw) || typeof raw.fingerprint !== 'string' || !/^[0-9a-f]{16}$/.test(raw.fingerprint) ||
      !('flags' in raw) || !Array.isArray(raw.flags)) return undefined;
    const flags = new Map<string, boolean>();
    for (const entry of raw.flags) {
      if (!Array.isArray(entry) || entry.length !== 2) return undefined;
      const [path, open]: unknown[] = entry;
      if (typeof path !== 'string' || !/^\d+(?:\.\d+)*$/.test(path) || typeof open !== 'boolean' || flags.has(path)) return undefined;
      flags.set(path, open);
    }
    return flags.size > 0 ? { fingerprint: raw.fingerprint, flags } : undefined;
  } catch {
    return undefined;
  }
}

export function saveSectionDisclosurePreference(graphId: string, blockId: string, snapshot: SectionDisclosureSnapshot): PersistedSectionDisclosure {
  const fingerprint = sectionDocumentFingerprint(snapshot.documentKey);
  try {
    localStorage.setItem(keyFor(graphId, blockId), JSON.stringify({ fingerprint, flags: [...snapshot.flags] }));
  } catch { /* Storage is optional; the mounted block keeps its local disclosure. */ }
  return { fingerprint, flags: snapshot.flags };
}
