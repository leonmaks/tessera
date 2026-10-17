import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { expect, it } from 'vitest';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { plainTextToDocument } from '../../packages/domain/src/index.js';

it('persists real pages and block text across reopening and rejects stale/raw commands', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'tessera-editor-')), 'graph.sqlite');
  let runtime = createEditorRuntime(path);
  let state = await runtime.read();
  const run = async (command: unknown) => {
    const reply = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command });
    state = reply.snapshot; return reply;
  };
  try {
    const page = (await run({ kind: 'page.create', title: 'Notes' })).focus!;
    const a = (await run({ kind: 'block.insert', parent: page, content: 'Hello world' })).focus!;
    const right = (await run({ kind: 'block.split', uuid: a, offset: 6 })).focus!;
    expect(state.blocks.map(b => b.content)).toEqual(expect.arrayContaining(['Hello ', 'world']));
    await run({ kind: 'block.indent', uuids: [right] });
    expect(state.blocks.find(b => b.uuid === right)?.parent).toBe(a);
    const committed = state.revision;
    await expect(runtime.execute({ operationId: randomUUID(), revision: committed - 1, command: { kind: 'block.update', uuid: a, content: 'lost' } })).rejects.toThrow('STALE');
    await expect(runtime.execute({ operationId: randomUUID(), revision: committed, command: { kind: 'raw.datom' } })).rejects.toThrow();
    await runtime.close(); runtime = createEditorRuntime(path);
    state = await runtime.read();
    expect(state.pages.find(p => p.uuid === page)?.content).toBe('Notes');
    expect(state.blocks.find(b => b.uuid === right)).toMatchObject({ content: 'world', parent: a });
    expect(state.revision).toBe(committed);
  } finally { await runtime.close(); }
});

it('materializes semantic backlinks in the same committed block update', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const page = await runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command: { kind: 'page.create', title: 'References' } });
    const block = await runtime.execute({ operationId: randomUUID(), revision: page.snapshot.revision, command: { kind: 'block.insert', parent: page.focus!, content: 'See [[Architecture]]' } });
    expect(await runtime.backlinks('page', 'Architecture')).toEqual([block.focus]);
    await runtime.execute({ operationId: randomUUID(), revision: block.snapshot.revision, command: { kind: 'block.update', uuid: block.focus!, content: '`[[Architecture]]`' } });
    expect(await runtime.backlinks('page', 'Architecture')).toEqual([]);
  } finally { await runtime.close(); }
});

it('serializes competing commands, preserves operation identity, and supports session history', async () => {
  const runtime = createEditorRuntime(':memory:');
  try {
    const command = { kind: 'page.create', title: 'Page' };
    const request = { operationId: randomUUID(), revision: (await runtime.read()).revision, command };
    const results = await Promise.allSettled([runtime.execute(request), runtime.execute({ ...request, operationId: randomUUID() })]);
    expect(results.filter(r => r.status === 'fulfilled')).toHaveLength(1);
    const replay = await runtime.execute(request);
    expect(replay.snapshot.pages).toHaveLength(1);
    await expect(runtime.execute({ ...request, command: { ...command, title: 'Different' } })).rejects.toThrow('OPERATION_CONFLICT');
    const undo = await runtime.execute({ operationId: randomUUID(), revision: replay.snapshot.revision, command: { kind: 'history.undo' } });
    expect(undo.snapshot.pages).toHaveLength(0);
    const redo = await runtime.execute({ operationId: randomUUID(), revision: undo.snapshot.revision, command: { kind: 'history.redo' } });
    expect(redo.snapshot.pages).toHaveLength(1);
  } finally { await runtime.close(); }
});

it('renames pages, moves complete subtrees and deletes multi-selection atomically with undo', async () => {
  const runtime = createEditorRuntime(':memory:');
  const run = async (command: unknown) => runtime.execute({ operationId: randomUUID(), revision: (await runtime.read()).revision, command });
  try {
    const source = (await run({ kind: 'page.create', title: 'Source' })).focus!;
    const destination = (await run({ kind: 'page.create', title: 'Destination' })).focus!;
    await run({ kind: 'page.rename', uuid: source, title: 'Renamed' });
    expect((await runtime.read()).pages.find(p => p.uuid === source)?.content).toBe('Renamed');
    await expect(run({ kind: 'page.rename', uuid: source, title: 'destination' })).rejects.toThrow('уже существует');
    const parent = (await run({ kind: 'block.insert', parent: source, content: 'Parent' })).focus!;
    const child = (await run({ kind: 'block.insert', parent, content: 'Child' })).focus!;
    const sibling = (await run({ kind: 'block.insert', parent: source, content: 'Sibling' })).focus!;
    const move = await run({ kind: 'block.move', uuids: [parent], target: destination, placement: 'inside' });
    expect(move.snapshot.blocks.find(b => b.uuid === child)).toMatchObject({ parent, page: destination });
    await expect(run({ kind: 'block.move', uuids: [parent], target: child, placement: 'inside' })).rejects.toThrow();
    const deleted = await run({ kind: 'block.delete', uuids: [parent, child, sibling] });
    expect(deleted.snapshot.revision).toBe(move.snapshot.revision + 1);
    expect(deleted.snapshot.blocks).toHaveLength(0);
    const undone = await run({ kind: 'history.undo' });
    // Undo restores every prior graph/content field. Its new commit advances modification time.
    const contentOnly = (blocks: typeof move.snapshot.blocks) => blocks.map(({ createdAt: _created, updatedAt: _updated, ...block }) => block);
    expect(contentOnly(undone.snapshot.blocks)).toEqual(contentOnly(move.snapshot.blocks));
    for (const block of undone.snapshot.blocks) {
      const previous = move.snapshot.blocks.find(item => item.uuid === block.uuid)!;
      expect(block.createdAt).toBe(previous.createdAt);
      expect(block.updatedAt).toBeGreaterThanOrEqual(previous.updatedAt!);
    }
  } finally { await runtime.close(); }
});

it('opens a canonical journal day idempotently and persists across reopening', async () => {
  const path = join(mkdtempSync(join(tmpdir(), 'tessera-journal-')), 'graph.sqlite');
  let runtime = createEditorRuntime(path);
  let state = await runtime.read();
  const run = async (command: unknown) => { const reply = await runtime.execute({ operationId: randomUUID(), revision: state.revision, command }); state = reply.snapshot; return reply; };
  try {
    const first = await run({ kind: 'journal.open', date: '2026-09-14' });
    expect(first.focus).toBeTruthy();
    const page = first.focus!;
    expect(state.pages.find(p => p.uuid === page)?.content).toBe('2026-09-14');
    const created = state.revision;
    const second = await run({ kind: 'journal.open', date: '2026-09-14' });
    expect(second.focus).toBe(page);
    // A canonically titled day is a pure focus: no repairing transaction fires.
    expect(state.revision).toBe(created);
    const block = (await run({ kind: 'block.insert', parent: page, content: 'Дневник' })).focus!;
    const committed = state.revision;
    await runtime.close(); runtime = createEditorRuntime(path);
    state = await runtime.read();
    const reopened = await run({ kind: 'journal.open', date: '2026-09-14' });
    expect(reopened.focus).toBe(page);
    expect(state.blocks.find(b => b.uuid === block)?.content).toBe('Дневник');
    expect(state.revision).toBe(committed);
    const different = await run({ kind: 'journal.open', date: '2026-09-15' });
    expect(different.focus).not.toBe(page);
  } finally { await runtime.close(); }
});

const emptyDoc = plainTextToDocument('');
const doc = (text: string) => plainTextToDocument(text);
const rejectedByProtocol = (error: unknown) => Array.isArray((error as { issues?: unknown })?.issues);

async function editor() {
  const runtime = createEditorRuntime(':memory:');
  const view = { state: await runtime.read() };
  const run = async (command: unknown) => {
    const reply = await runtime.execute({ operationId: randomUUID(), revision: view.state.revision, command });
    view.state = reply.snapshot;
    return reply;
  };
  return { runtime, view, run };
}

const liveOrder = (snapshot: { blocks: readonly { parent: string; order: string; content: string }[] }, parent: string) =>
  snapshot.blocks.filter(block => block.parent === parent).sort((a, b) => a.order.localeCompare(b.order)).map(block => block.content);

it('settles an emptied leaf block as one removal that one undo reverses', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Notes' })).focus!;
    await run({ kind: 'block.insert', parent: page, content: 'Первая строка' });
    const leaf = (await run({ kind: 'block.insert', parent: page, content: 'Вторая строка' })).focus!;
    const before = view.state.revision;
    const settled = await run({ kind: 'block.content.settle', uuid: leaf, document: emptyDoc });
    expect(settled.snapshot.blocks.some(b => b.uuid === leaf)).toBe(false);
    expect(settled.snapshot.revision).toBe(before + 1);
    expect(liveOrder(settled.snapshot, page)).toEqual(['Первая строка']);
    const undone = await run({ kind: 'history.undo' });
    expect(undone.snapshot.blocks.find(b => b.uuid === leaf)).toMatchObject({ content: 'Вторая строка', parent: page, page });
    expect(liveOrder(undone.snapshot, page)).toEqual(['Первая строка', 'Вторая строка']);
  } finally { await runtime.close(); }
});

it('keeps a block that ends its editing pass with text and stores that content', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Notes' })).focus!;
    const block = (await run({ kind: 'block.insert', parent: page, content: 'Черновик' })).focus!;
    const before = view.state.revision;
    const settled = await run({ kind: 'block.content.settle', uuid: block, document: doc('Итоговый текст') });
    expect(settled.snapshot.blocks.find(b => b.uuid === block)?.content).toBe('Итоговый текст');
    expect(settled.snapshot.revision).toBe(before + 1);
    const stored = await run({ kind: 'block.content.set', uuid: block, document: doc('Итоговый текст') });
    expect(stored.snapshot.revision).toBe(settled.snapshot.revision);
  } finally { await runtime.close(); }
});

it('empties a block that has children without orphaning or reparenting them', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Notes' })).focus!;
    const parent = (await run({ kind: 'block.insert', parent: page, content: 'Родитель' })).focus!;
    const child = (await run({ kind: 'block.insert', parent, content: 'Потомок' })).focus!;
    const before = view.state.revision;
    const settled = await run({ kind: 'block.content.settle', uuid: parent, document: emptyDoc });
    expect(settled.snapshot.blocks.find(b => b.uuid === parent)?.content).toBe('');
    expect(settled.snapshot.blocks.find(b => b.uuid === child)).toMatchObject({ parent, page });
    expect(settled.snapshot.revision).toBe(before + 1);
  } finally { await runtime.close(); }
});

it('ignores a settle for a block that is already gone and validates the settle payload', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Notes' })).focus!;
    const block = (await run({ kind: 'block.insert', parent: page, content: 'Исчезнет' })).focus!;
    const deleted = await run({ kind: 'block.delete', uuids: [block] });
    const before = deleted.snapshot.revision;
    const settled = await run({ kind: 'block.content.settle', uuid: block, document: emptyDoc });
    expect(settled.snapshot.revision).toBe(before);
    await expect(runtime.execute({ operationId: randomUUID(), revision: before, command: { kind: 'block.content.settle', uuid: block } })).rejects.toThrow();
    await expect(runtime.execute({ operationId: randomUUID(), revision: before, command: { kind: 'block.content.settle', uuid: block, document: emptyDoc, extra: true } })).rejects.toThrow();
  } finally { await runtime.close(); }
});

it('keeps a block whose settle document cannot be parsed and reports the rejection', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Notes' })).focus!;
    const block = (await run({ kind: 'block.insert', parent: page, content: 'Текст' })).focus!;
    const before = view.state.revision;
    // Protocol-shaped but graph-invalid: an empty content array cannot be projected to a document.
    await expect(runtime.execute({ operationId: randomUUID(), revision: before, command: { kind: 'block.content.settle', uuid: block, document: { type: 'doc', content: [] } } }))
      .rejects.toThrow(/rich block document/i);
    const state = await runtime.read();
    expect(state.blocks.some(b => b.uuid === block)).toBe(true);
    expect(state.revision).toBe(before);
  } finally { await runtime.close(); }
});

it('rejects a page removal targeting an ordinary page without moving the revision', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Обычная страница' })).focus!;
    const before = view.state.revision;
    const error = await run({ kind: 'page.delete', uuid: page }).then(() => undefined, reason => reason);
    expect(error).toBeDefined();
    expect(rejectedByProtocol(error)).toBe(false);
    expect(String(error && (error as Error).message).trim().length).toBeGreaterThan(0);
    const state = await runtime.read();
    expect(state.pages.some(p => p.uuid === page)).toBe(true);
    expect(state.revision).toBe(before);
  } finally { await runtime.close(); }
});

it('treats a page removal of a day that still has blocks as a no-op without a transaction', async () => {
  const { runtime, view, run } = await editor();
  try {
    const day = (await run({ kind: 'journal.open', date: '2026-09-14' })).focus!;
    await run({ kind: 'block.insert', parent: day, content: 'Заметка' });
    const before = view.state.revision;
    const reply = await run({ kind: 'page.delete', uuid: day });
    expect(reply.snapshot.revision).toBe(before);
    expect(reply.snapshot.pages.some(p => p.uuid === day)).toBe(true);
  } finally { await runtime.close(); }
});

it('removes an emptied journal day as one operation and restores it on undo', async () => {
  const { runtime, view, run } = await editor();
  try {
    const day = (await run({ kind: 'journal.open', date: '2026-09-14' })).focus!;
    const block = (await run({ kind: 'block.insert', parent: day, content: 'Черновик' })).focus!;
    const emptied = await run({ kind: 'block.delete', uuids: [block] });
    const before = emptied.snapshot.revision;
    const removed = await run({ kind: 'page.delete', uuid: day });
    expect(removed.snapshot.pages.some(p => p.uuid === day)).toBe(false);
    expect(removed.snapshot.blocks.some(b => b.uuid === block)).toBe(false);
    expect(removed.snapshot.revision).toBe(before + 1);
    const undone = await run({ kind: 'history.undo' });
    expect(undone.snapshot.pages.find(p => p.uuid === day)).toMatchObject({ content: '2026-09-14' });
  } finally { await runtime.close(); }
});

// Tasks 3.1a: the race between the background save and the end of an editing pass, plus the two
// rejection channels D9 separates. Both are pinned at the command contract because that is where the
// renderer classifies them: a protocol rejection is visible, a graph-state rejection is quiet.
it('settles content the background save already committed as a second transaction and stays idempotent', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Гонка' })).focus!;
    const leaf = (await run({ kind: 'block.insert', parent: page, content: 'Строка до стирания' })).focus!;
    const saved = await run({ kind: 'block.content.set', uuid: leaf, document: emptyDoc });
    expect(saved.snapshot.revision).toBe(view.state.revision);
    const settled = await run({ kind: 'block.content.settle', uuid: leaf, document: emptyDoc });
    expect(settled.snapshot.revision, 'автосейв и settle — две разные транзакции').toBe(saved.snapshot.revision + 1);
    expect(settled.snapshot.blocks.some(b => b.uuid === leaf)).toBe(false);
    const again = await run({ kind: 'block.content.settle', uuid: leaf, document: emptyDoc });
    expect(again.snapshot.revision, 'повторный settle уже удалённого листа ничего не добавляет').toBe(settled.snapshot.revision);
    const undone = await run({ kind: 'history.undo' });
    expect(undone.snapshot.blocks.find(b => b.uuid === leaf)).toMatchObject({ content: '', parent: page, page });
  } finally { await runtime.close(); }
});

it('separates the quiet graph-state rejection from the visible protocol rejection of a settle', async () => {
  const { runtime, view, run } = await editor();
  try {
    const day = (await run({ kind: 'journal.open', date: '2026-09-14' })).focus!;
    await run({ kind: 'page.delete', uuid: day });
    const before = view.state.revision;
    const gone = await run({ kind: 'page.delete', uuid: day }).then(() => undefined, reason => reason);
    expect(gone).toBeDefined();
    expect(rejectedByProtocol(gone), 'отказ по состоянию графа не является схемным').toBe(false);
    const invalid = await run({ kind: 'block.content.settle', uuid: day, document: { type: 'doc', content: [] }, extra: 1 } as unknown as Record<string, unknown>)
      .then(() => undefined, reason => reason);
    expect(invalid).toBeDefined();
    expect(rejectedByProtocol(invalid), 'схемный отказ остаётся в видимом канале').toBe(true);
    expect((await runtime.read()).revision).toBe(before);
  } finally { await runtime.close(); }
});

it('opens a fresh canonical day page after the previous one was removed', async () => {
  const { runtime, run } = await editor();
  try {
    const day = (await run({ kind: 'journal.open', date: '2026-09-14' })).focus!;
    await run({ kind: 'page.delete', uuid: day });
    const reopened = await run({ kind: 'journal.open', date: '2026-09-14' });
    expect(reopened.focus).toBeTruthy();
    expect(reopened.focus).not.toBe(day);
    const state = await runtime.read();
    const page = state.pages.find(p => p.uuid === reopened.focus);
    expect(page).toMatchObject({ content: '2026-09-14', journalDate: '2026-09-14' });
    expect(state.pages.some(p => p.uuid === day)).toBe(false);
  } finally { await runtime.close(); }
});

// add-block-structure-keys: the block.insert anchor carries the renderer's structural neighbor
// keys. Translation is pinned at the command boundary — the outliner primitives themselves are
// already contracted by the outliner spec.
it('inserts through the anchor placements after, before and first-child', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Порядок' })).focus!;
    const a = (await run({ kind: 'block.insert', parent: page, content: 'А' })).focus!;
    const b = (await run({ kind: 'block.insert', parent: page, content: 'Б' })).focus!;
    const c = (await run({ kind: 'block.insert', parent: page, content: 'В' })).focus!;
    const below = (await run({ kind: 'block.insert', parent: page, content: 'Ниже А', anchor: { block: a, placement: 'after' } })).focus!;
    expect(liveOrder(view.state, page), 'after ставит блок сразу за якорем').toEqual(['А', 'Ниже А', 'Б', 'В']);
    expect(view.state.blocks.find(x => x.uuid === below)?.content).toBe('Ниже А');
    const above = (await run({ kind: 'block.insert', parent: page, content: 'Выше В', anchor: { block: c, placement: 'before' } })).focus!;
    expect(liveOrder(view.state, page), 'before ставит блок непосредственно перед якорем').toEqual(['А', 'Ниже А', 'Б', 'Выше В', 'В']);
    const firstNested = (await run({ kind: 'block.insert', parent: b, content: 'Первый вложенный', anchor: { block: b, placement: 'first-child' } })).focus!;
    expect(liveOrder(view.state, b), 'first-child ставит блок первым ребёнком якоря').toEqual(['Первый вложенный']);
    expect(view.state.blocks.find(x => x.uuid === firstNested)?.parent).toBe(b);
  } finally { await runtime.close(); }
});

it('rejects an anchor whose parent disagrees with the anchor block without changing the graph', async () => {
  const { runtime, view, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Согласованность' })).focus!;
    const a = (await run({ kind: 'block.insert', parent: page, content: 'А' })).focus!;
    const b = (await run({ kind: 'block.insert', parent: page, content: 'Б' })).focus!;
    const before = view.state.revision;
    // parent names Б, but the anchor Б sits at the page level — the payload lies and must be refused.
    await expect(run({ kind: 'block.insert', parent: b, content: 'Ложь', anchor: { block: a, placement: 'after' } })).rejects.toThrow();
    expect((await runtime.read()).revision, 'отказ не двигает ревизию').toBe(before);
    expect(liveOrder((await runtime.read()), page), 'структура без изменений').toEqual(['А', 'Б']);
    // first-child requires the anchor block itself to be the declared parent.
    await expect(run({ kind: 'block.insert', parent: page, content: 'Ложь', anchor: { block: a, placement: 'first-child' } })).rejects.toThrow();
    expect((await runtime.read()).revision).toBe(before);
  } finally { await runtime.close(); }
});

it('validates the anchor shape at the protocol boundary and keeps payloads without one intact', async () => {
  const { runtime, run } = await editor();
  try {
    const page = (await run({ kind: 'page.create', title: 'Схема' })).focus!;
    const error = await run({ kind: 'block.insert', parent: page, content: 'Плохо', anchor: { block: page, placement: 'inside' } })
      .then(() => undefined, reason => reason);
    expect(error, 'неизвестная placement отклоняется схемой').toBeDefined();
    expect(rejectedByProtocol(error), 'это схемный отказ видимого канала').toBe(true);
    const plain = await run({ kind: 'block.insert', parent: page, content: 'Без якоря' });
    expect(plain.focus, 'payload без anchor исполняется как раньше').toBeTruthy();
  } finally { await runtime.close(); }
});
