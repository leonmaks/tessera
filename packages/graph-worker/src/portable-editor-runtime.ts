import type { GraphDatabase, GraphEntityProjection } from '@tessera-ts/graph-db';
import { createProjectJournalRuntime } from './project-journal-runtime.js';
import { queryWorkspace } from './workspace-queries.js';
import { projectJournalRegistry } from '@tessera-ts/domain';
import {planJournalBlockMetadata,readJournalBlockMetadata,hasMeaningfulJournalBlockMetadata,hasRichTableContent} from '@tessera-ts/domain';
import { createOutliner, semanticReferencesAttribute } from '@tessera-ts/outliner';
import { asUUID, documentToPlainText, editorRequestSchema, editorSnapshotSchema, parseRichDocument, assertRichTableProjection } from '@tessera-ts/domain';
import type { EditorReply, EditorSnapshot, InsertPosition } from '@tessera-ts/domain';
import { executePageCreate } from './portable-page-runtime.js';
import { createAuthoritativeQueryService } from './query-service.js';

/** Called only in the graph worker in production. Tests may instantiate isolated databases. */
export function createPortableEditorRuntime(ports: { graph: GraphDatabase; uuid: { next(): string }; fingerprint(input: string): Promise<string> }) {
  const { graph: authority, uuid } = ports;
  let cachedRevision = -1; let cachedSchema = -1; let cachedFacts: readonly GraphEntityProjection[] = [];
  const scan = async (pattern: unknown): Promise<readonly GraphEntityProjection[]> => {
    if (!Array.isArray(pattern) || pattern.some(item => typeof item !== 'string' || !item)) throw new Error('Pull pattern must be an attribute array');
    const revision = authority.revision; const schema = authority.schemaVersion;
    if (revision !== cachedRevision || schema !== cachedSchema) {
      const facts = await authority.scan(['*']);
      if (authority.revision !== revision || authority.schemaVersion !== schema) throw new Error('STALE_RESOURCE: reload authoritative facts');
      cachedFacts = facts; cachedRevision = revision; cachedSchema = schema;
    }
    if (pattern.includes('*')) return cachedFacts;
    const names = new Set(pattern);
    return Object.freeze(cachedFacts.map(entity => Object.freeze({ uuid: entity.uuid,
      attributes: Object.freeze(Object.fromEntries(Object.entries(entity.attributes).filter(([key]) => names.has(key)))) })));
  };
  // Only immutable read projections are cached. Every write still reaches the authoritative port.
  const db: GraphDatabase = new Proxy(authority, { get(target, key) {
    if (key === 'scan') return scan;
    const value: unknown = Reflect.get(target, key); return typeof value === 'function' ? value.bind(target) : value;
  } });
  let feature: ReturnType<typeof createProjectJournalRuntime> | undefined;
  let operationId = '';
  const outliner = createOutliner({ uuid, graph: {
    scan: pattern => db.scan(pattern),
    readEditorHistory: () => db.readEditorHistory(),
    transact: async input => {
      if (!input || typeof input !== 'object') throw new Error('Invalid transaction');
      await feature?.validateTransaction(input);
      const revision = db.revision;
      const report = await db.transact({ ...input, operationId });
      return report.revision > revision;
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
    await outliner.restoreHistory();
    await feature!.initialize();
    operationId = uuid.next();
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
    const times = new Map((await db.entityTimestamps()).map(value => [value.uuid as string, value]));
    const facts=new Map((await db.scan(['*'])).map(entity=>[entity.uuid as string,entity]));
    const blocks = state.blocks().map(block => {
      const metadata = times.get(block.uuid);
      if (!metadata) throw new Error('BLOCK_TIMESTAMPS_MISSING');
      const blockMetadata=readJournalBlockMetadata(facts.get(block.uuid)?.attributes??{});
      return { ...block, createdAt: metadata.createdAt, updatedAt: metadata.updatedAt, ...(blockMetadata?{metadata:blockMetadata}:{}) };
    });
    return editorSnapshotSchema.parse({ revision: db.revision, pages, blocks, ...outliner.history() });
  }
  feature = createProjectJournalRuntime({ graph: db, outliner, uuid, fingerprint: ports.fingerprint, snapshot, setOperationId: id => { operationId = id; } });
  return {
    read: () => serial(async () => { await maybeMigrate(); return snapshot(); }),
    createPage: (title: string) => serial(async () => {
      await maybeMigrate(); operationId = uuid.next();
      const request = editorRequestSchema.parse({ operationId, revision: db.revision, command: { kind: 'page.create', title } });
      if (request.command.kind !== 'page.create') throw new Error('INVALID_PAGE_COMMAND');
      const result = await executePageCreate(request.command.title, {
        pages: async () => (await outliner.snapshot()).pages().map(page => ({ uuid: page.uuid, content: page.content })),
        createPage: async content => { const page = await outliner.createPage(content); return { uuid: page.uuid, content }; }
      });
      return Object.freeze({ ...result, revision: db.revision });
    }),
    backlinks: (kind: 'page' | 'block', target: string) => serial(async () => {
      await maybeMigrate(); const sources = await db.scan([semanticReferencesAttribute]);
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
    query: <T = unknown>(name: string, input: unknown) => serial(async (): Promise<T> => {
      await maybeMigrate();
      return name.startsWith('workspace.') ? await queryWorkspace({ graph: db, graphId: feature!.identity(), snapshot }, name, input) as T : queryService.query<T>(name, input);
    }),
    close: () => serial(() => db.close()),
    execute: (raw: unknown): Promise<EditorReply> => serial(async () => {
      await maybeMigrate();
      if (raw && typeof raw === 'object' && !Array.isArray(raw) && (raw as { kind?: unknown }).kind === 'workspace.command') return feature!.execute(raw);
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
      const touched = 'uuids' in command ? command.uuids : ('uuid' in command && command.kind.startsWith('block.') ? [command.uuid] : []);
      if (touched.length) {
        const roots = await db.scan([`:property/value/${projectJournalRegistry.fieldRole}`]);
        if (roots.some(e => touched.includes(e.uuid) && e.attributes[`:property/value/${projectJournalRegistry.fieldRole}`]?.length)) throw new Error('EVENT_FIELD_ROOT_PROTECTED');
      }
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
          const entity = (await db.scan(['*'])).find(e => e.uuid === command.uuid); const kind = entity && feature!.kind(entity);
          if (kind) {
            const semantic = kind === 'group' || kind === 'project' || kind === 'initiative'
              ? { kind: 'project.rename', uuid: command.uuid, name: command.title }
              : { kind: 'event.rename', uuid: command.uuid, displayTitle: command.title };
            await feature!.execute({ kind: 'workspace.command', protocolVersion: 1, graphId: feature!.identity(), operationId: request.operationId, expectedRevision: request.revision, command: semantic });
            focus = command.uuid; break;
          }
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
          if(richDocument)assertRichTableProjection(richDocument);
          const insert = { content: command.content, position, ...(richDocument === undefined ? {} : { document: richDocument }) };
          focus = (await outliner.insertBlock(insert)).uuid; offset = command.content.length; break;
        }
        case 'block.update': await outliner.updateBlock(asUUID(command.uuid), command.content); break;
        case 'block.metadata.set': {
          const plan=planJournalBlockMetadata(command.uuid,command.patch,await db.scan(['*']));
          if(plan.effects.length)await(await outliner.prepareComposition({operationId:asUUID(request.operationId),steps:[],...plan})).commit();
          break;
        }
        case 'block.content.set': {const document=parseRichDocument(command.document);assertRichTableProjection(document);await outliner.updateBlockDocument(asUUID(command.uuid),document);break;}
        case 'block.content.settle': {
          // D9/(i): a document that cannot be parsed is never treated as empty, so the block survives
          // the rejection. A block that is no longer live settles into nothing — no transaction.
          const document = parseRichDocument(command.document);
          assertRichTableProjection(document);
          const state = await outliner.snapshot();
          const target = state.node(asUUID(command.uuid));
          if (target === undefined || target.kind !== 'block') break;
          const facts=(await db.scan(['*'])).find(entity=>entity.uuid===target.uuid);
          const meaningful=hasMeaningfulJournalBlockMetadata(readJournalBlockMetadata(facts?.attributes??{}));
          if (documentToPlainText(document).trim().length === 0 && !hasRichTableContent(document) && state.children(target.uuid).length === 0 && !meaningful) await outliner.deleteBlock(target.uuid);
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

type JournalScanDb = Pick<GraphDatabase, 'scan'>;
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
