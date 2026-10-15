import { randomUUID } from 'node:crypto';
import { createGraphDatabase } from '@tessera-ts/graph-db';
import { createOutliner, semanticReferencesAttribute } from '@tessera-ts/outliner';
import { asUUID, documentToPlainText, editorRequestSchema, editorSnapshotSchema, parseRichDocument } from '@tessera-ts/domain';
import type { EditorReply, EditorSnapshot, InsertPosition } from '@tessera-ts/domain';
import { executePageCreate } from './portable-page-runtime.js';
import { createAuthoritativeQueryService } from './query-service.js';

/** Called only in the graph worker in production. Tests may instantiate isolated databases. */
export function createEditorRuntime(path: string) {
  const uuid = { next: randomUUID };
  const db = createGraphDatabase({ path, uuid, clock: { now: Date.now } });
  let operationId = '';
  const outliner = createOutliner({ uuid, graph: {
    scan: pattern => db.scan(pattern),
    transact: input => {
      if (!input || typeof input !== 'object') throw new Error('Invalid transaction');
      return db.transact({ ...input, operationId });
    }
  } });
  const queryService = createAuthoritativeQueryService({ scan: pattern => db.scan(pattern) });
  let tail: Promise<unknown> = Promise.resolve();
  const completed = new Map<string, { fingerprint: string; focus?: string; offset?: number }>();
  function serial<T>(action: () => Promise<T>): Promise<T> {
    const next = tail.then(action); tail = next.catch(() => undefined); return next;
  }
  let migrated = false;
  async function maybeMigrate(): Promise<void> {
    if (migrated) return;
    operationId = randomUUID();
    await outliner.ensureDocuments();
    migrated = true;
  }
  async function snapshot(): Promise<EditorSnapshot> {
    const state = await outliner.snapshot();
    const journaled = await db.scan([':journal/date']);
    const dates = new Map(journaled.flatMap(entry => {
      const date = entry.attributes[':journal/date']?.[0];
      return typeof date === 'string' ? [[entry.uuid, date] as const] : [];
    }));
    const pages = state.pages().map(page => {
      const journalDate = dates.get(page.uuid);
      return journalDate === undefined ? page : { ...page, journalDate };
    });
    return editorSnapshotSchema.parse({ revision: db.revision, pages, blocks: state.blocks(), ...outliner.history() });
  }
  return {
    read: () => serial(async () => { await maybeMigrate(); return snapshot(); }),
    backlinks: (kind: 'page' | 'block', target: string) => serial(async () => {
      const sources = await db.scan([semanticReferencesAttribute]);
      return Object.freeze(sources.flatMap(source => {
        const raw = source.attributes[semanticReferencesAttribute]?.[0];
        if (typeof raw !== 'string') return [];
        try {
          const value = JSON.parse(raw) as { pages?: unknown; blocks?: unknown };
          const values = kind === 'page' ? value.pages : value.blocks;
          return Array.isArray(values) && values.includes(target) ? [source.uuid] : [];
        } catch { return []; }
      }).sort());
    }),
    query: <T = unknown>(name: string, input: unknown) => serial(() => queryService.query<T>(name, input)),
    close: () => serial(() => db.close()),
    execute: (raw: unknown): Promise<EditorReply> => serial(async () => {
      await maybeMigrate();
      const request = editorRequestSchema.parse(raw);
      const fingerprint = JSON.stringify(request);
      const previous = completed.get(request.operationId);
      if (previous) {
        if (previous.fingerprint !== fingerprint) throw new Error('OPERATION_CONFLICT');
        return { snapshot: await snapshot(), ...(previous.focus ? { focus: previous.focus } : {}), ...(previous.offset !== undefined ? { offset: previous.offset } : {}) };
      }
      if (request.revision !== db.revision) throw new Error('STALE: граф изменился в другой вкладке. Повторите сохранение.');
      operationId = request.operationId;
      const command = request.command;
      let focus: string | undefined;
      let offset: number | undefined;
      switch (command.kind) {
        case 'page.create': {
          focus = (await executePageCreate(command.title, {
            pages: async () => (await outliner.snapshot()).pages().map(page => ({ uuid: page.uuid, content: page.content })),
            createPage: async title => { const page = await outliner.createPage(title); return { uuid: page.uuid, content: title }; }
          })).focus;
          break;
        }
        case 'page.rename': {
          const journaled = await db.scan([':journal/date']);
          if (journaled.some(entry => entry.uuid === command.uuid && typeof entry.attributes[':journal/date']?.[0] === 'string')) throw new Error('Заголовок дня журнала формируется автоматически');
          const duplicate = (await outliner.snapshot()).pages().some(p => p.uuid !== command.uuid && p.content.toLocaleLowerCase() === command.title.toLocaleLowerCase());
          if (duplicate) throw new Error('Страница с таким названием уже существует');
          await outliner.renamePage(asUUID(command.uuid), command.title); focus = command.uuid; break;
        }
        case 'block.insert': {
          // The anchor names the structural neighbor the renderer asked for; the declared parent
          // must agree with the anchor block, so a lying payload is refused before any mutation.
          let position: InsertPosition;
          if (command.anchor === undefined) {
            position = { kind: 'last-child', parent: asUUID(command.parent) };
          } else if (command.anchor.placement === 'first-child') {
            if (asUUID(command.anchor.block) !== asUUID(command.parent)) throw new Error('Родитель вставки не согласован с якорем first-child');
            position = { kind: 'first-child', parent: asUUID(command.anchor.block) };
          } else {
            const anchorNode = (await outliner.snapshot()).block(asUUID(command.anchor.block));
            if (anchorNode.parent !== asUUID(command.parent)) throw new Error('Родитель вставки не согласован с родителем якоря');
            position = { kind: command.anchor.placement, block: anchorNode.uuid };
          }
          const richDocument = command.document === undefined ? undefined : parseRichDocument(command.document);
          const insert = { content: command.content, position, ...(richDocument === undefined ? {} : { document: richDocument }) };
          focus = (await outliner.insertBlock(insert)).uuid; offset = command.content.length; break;
        }
        case 'block.update': await outliner.updateBlock(asUUID(command.uuid), command.content); break;
        case 'block.content.set': await outliner.updateBlockDocument(asUUID(command.uuid), parseRichDocument(command.document)); break;
        case 'block.content.settle': {
          // D9/(i): a document that cannot be parsed is never treated as empty, so the block survives
          // the rejection. A block that is no longer live settles into nothing — no transaction.
          const document = parseRichDocument(command.document);
          const state = await outliner.snapshot();
          const target = state.node(asUUID(command.uuid));
          if (target === undefined || target.kind !== 'block') break;
          if (documentToPlainText(document).trim().length === 0 && state.children(target.uuid).length === 0) await outliner.deleteBlock(target.uuid);
          else await outliner.updateBlockDocument(target.uuid, document);
          break;
        }
        case 'page.delete': {
          const journaled = await db.scan([':journal/date']);
          if (!journaled.some(entry => entry.uuid === command.uuid && typeof entry.attributes[':journal/date']?.[0] === 'string')) throw new Error('Удалять можно только страницу журнала');
          const state = await outliner.snapshot();
          // D3: a day that still carries blocks is left alone, and leaving it empty is not an error.
          if (state.blocks().some(block => block.page === command.uuid)) break;
          await outliner.deletePage(asUUID(command.uuid));
          break;
        }
        case 'block.split': focus = (await outliner.splitBlock({ uuid: asUUID(command.uuid), offset: command.offset })).right; offset = 0; break;
        case 'block.merge': {
          const state = await outliner.snapshot();
          const block = state.block(asUUID(command.uuid));
          const siblings = state.children(block.parent);
          const index = siblings.findIndex(b => b.uuid === block.uuid);
          if (index === 0) { focus = block.uuid; offset = 0; break; }
          offset = siblings[index - 1]!.content.length;
          focus = (await outliner.mergeWithPrevious(block.uuid)).survivor; break;
        }
        case 'block.delete': await outliner.deleteBlocks(command.uuids.map(id => asUUID(id))); break;
        case 'block.indent': await outliner.indent(command.uuids.map(id => asUUID(id))); focus = command.uuids[0]; break;
        case 'block.outdent': await outliner.outdent(command.uuids.map(id => asUUID(id))); focus = command.uuids[0]; break;
        case 'block.move': await outliner.moveBlocks(command.uuids.map(id => asUUID(id)), command.placement === 'inside' ? { kind: 'last-child', parent: asUUID(command.target) } : { kind: command.placement, block: asUUID(command.target) }); focus = command.uuids[0]; break;
        case 'history.undo': await outliner.undo(); break;
        case 'history.redo': await outliner.redo(); break;
        case 'journal.open': {
          const existing = await journalPageForDate(db, command.date);
          if (existing) {
            focus = existing;
            const pages = (await outliner.snapshot()).pages();
            const stored = pages.find(p => p.uuid === existing)?.content;
            const canonicalNameTaken = pages.some(p => p.uuid !== existing && p.content.toLocaleLowerCase() === command.date.toLocaleLowerCase());
            if (stored !== undefined && stored !== command.date && !canonicalNameTaken) await outliner.renamePage(asUUID(existing), command.date);
            break;
          }
          const journalUuid = uuid.next();
          await db.transact({
            operationId: request.operationId, source: 'editor', assertions: [
              { kind: 'entity.create', uuid: asUUID(journalUuid) },
              { kind: 'fact.set', entity: asUUID(journalUuid), attribute: ':outliner/kind', value: 'page' },
              { kind: 'fact.set', entity: asUUID(journalUuid), attribute: ':outliner/content', value: command.date },
              { kind: 'fact.set', entity: asUUID(journalUuid), attribute: ':outliner/deleted', value: false },
              { kind: 'fact.set', entity: asUUID(journalUuid), attribute: ':journal/date', value: command.date }
            ]
          });
          focus = journalUuid;
          break;
        }
      }
      const metadata = { ...(focus ? { focus } : {}), ...(offset !== undefined ? { offset } : {}) };
      completed.set(request.operationId, { fingerprint, ...metadata });
      return { snapshot: await snapshot(), ...metadata };
    })
  };
}

type JournalScanDb = Pick<ReturnType<typeof createGraphDatabase>, 'scan'>;
const deletedAttribute = ':outliner/deleted';
// D5: a removed day stops being the identity of its date, so the lookup only resolves live pages.
async function liveJournalPages(db: JournalScanDb) {
  const removed = await db.scan([deletedAttribute]);
  const gone = new Set(removed.filter(entry => entry.attributes[deletedAttribute]?.includes(true) === true).map(entry => entry.uuid));
  const pages = await db.scan([':journal/date']);
  return pages.filter(page => !gone.has(page.uuid));
}
async function journalPageForDate(db: JournalScanDb, date: string): Promise<string | undefined> {
  const found = (await liveJournalPages(db)).find(page => page.attributes[':journal/date']?.includes(date));
  return found?.uuid;
}
