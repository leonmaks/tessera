import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';

// Red baseline for add-journal-date-display-format (tasks 1.2). Every failing assertion here must fail
// because the behavior does not exist yet — never because a check was softened. The legacy-storage
// fixture below rewrites :outliner/content through the storage adapter directly and is used only in
// GIVEN position; all expectations travel through the public editor command surface.

type PageEntry = { uuid: string; content: string; journalDate?: string | undefined };
const tmpDb = () => join(mkdtempSync(join(tmpdir(), 'tessera-journal-runtime-')), 'graph.sqlite');
const rewriteStoredTitle = async (path: string, entity: string, title: string): Promise<void> => {
  const db = createGraphDatabase({ path, uuid: { next: randomUUID }, clock: { now: Date.now } });
  await db.transact({ operationId: randomUUID(), source: 'editor', assertions: [
    { kind: 'fact.replace', entity, attribute: ':outliner/content', value: title }
  ] });
  await db.close();
};

it('rejects a journal.open payload that still carries the retired display field', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    await expect(runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command: { kind: 'journal.open', date: '2026-09-14', display: '14 Sep' } })).rejects.toThrow();
    const state = await runtime.read();
    expect(state.pages).toHaveLength(0);
  } finally { await runtime.close(); }
});

it('stores the canonical ISO title on create and marks the snapshot page with journalDate', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const opened = await runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command: { kind: 'journal.open', date: '2026-09-14' } });
    const page = opened.snapshot.pages.find((p: PageEntry) => p.uuid === opened.focus) as PageEntry | undefined;
    expect(page?.content).toBe('2026-09-14');
    expect(page?.journalDate).toBe('2026-09-14');
    const plain = await runtime.execute({ operationId: randomUUID(), revision: opened.snapshot.revision, command: { kind: 'page.create', title: 'Обычная страница' } });
    const plainPage = plain.snapshot.pages.find(p => p.uuid === plain.focus)! as PageEntry;
    expect(plainPage.journalDate).toBeUndefined();
  } finally { await runtime.close(); }
});

it('rejects renaming a journal day page without touching the graph while ordinary rename works', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    let state = await runtime.read();
    const run = async (command: unknown) => { const reply = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command }); state = reply.snapshot; return reply; };
    const day = (await run({ kind: 'journal.open', date: '2026-09-14' })).focus!;
    const before = state.revision;
    await expect(run({ kind: 'page.rename', uuid: day, title: 'Переименованный день' })).rejects.toThrow(/журнал/i);
    expect(state.revision).toBe(before);
    expect(state.pages.find(p => p.uuid === day)?.content).toBe('2026-09-14');
    const other = (await run({ kind: 'page.create', title: 'Заметка' })).focus!;
    await run({ kind: 'page.rename', uuid: other, title: 'Заметка новая' });
    expect(state.pages.find(p => p.uuid === other)?.content).toBe('Заметка новая');
  } finally { await runtime.close(); }
});

it('repairs a legacy localized title into canonical ISO with exactly one transaction on reopen', async () => {
  const path = tmpDb();
  let runtime = createEditorRuntime(path);
  try {
    const first = await runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command: { kind: 'journal.open', date: '2026-09-14' } });
    const page = first.focus!;
    await runtime.close();
    await rewriteStoredTitle(path, page, '8 октября 2026 г.');
    runtime = createEditorRuntime(path);
    const before = (await runtime.read()).revision;
    const reopened = await runtime.execute({ operationId: randomUUID(), revision: before, command: { kind: 'journal.open', date: '2026-09-14' } });
    expect(reopened.focus).toBe(page);
    expect(reopened.snapshot.revision).toBe(before + 1);
    const stored = reopened.snapshot.pages.find((p: PageEntry) => p.uuid === page) as PageEntry | undefined;
    expect(stored?.content).toBe('2026-09-14');
    expect(reopened.snapshot.pages.filter((p: PageEntry) => p.content === '2026-09-14')).toHaveLength(1);
    // Undo of the repairing open reverts the whole domain operation — pinned accepted behavior
    // (PRE nonCritical #7): the repair shares the open's operationId, so undo restores the stored
    // title while identity keeps resolving by :journal/date.
    const undone = await runtime.execute({ operationId: randomUUID(), revision: reopened.snapshot.revision, command: { kind: 'history.undo' } });
    expect((undone.snapshot.pages.find((p: PageEntry) => p.uuid === page) as PageEntry | undefined)?.content).toBe('8 октября 2026 г.');
  } finally { await runtime.close(); }
});

it('skips the legacy repair when the canonical title name is taken, keeping identity and revision', async () => {
  const path = tmpDb();
  let runtime = createEditorRuntime(path);
  try {
    const first = await runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command: { kind: 'journal.open', date: '2026-09-14' } });
    const page = first.focus!;
    await runtime.close();
    await rewriteStoredTitle(path, page, '8 октября 2026 г.');
    runtime = createEditorRuntime(path);
    let state = await runtime.read();
    const squatter = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command: { kind: 'page.create', title: '2026-09-14' } });
    state = squatter.snapshot;
    const before = state.revision;
    const reopened = await runtime.execute({ operationId: randomUUID(), revision: before, command: { kind: 'journal.open', date: '2026-09-14' } });
    expect(reopened.focus).toBe(page);
    expect(reopened.snapshot.revision).toBe(before);
    expect((reopened.snapshot.pages.find((p: PageEntry) => p.uuid === page) as PageEntry | undefined)?.content).toBe('8 октября 2026 г.');
  } finally { await runtime.close(); }
});
