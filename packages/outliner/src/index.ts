import { EntityNotFoundError, OutlinerCycleError, asUUID, documentToPlainText, isSafeRichHref, mergeRichDocuments, parseGraphValue, parseRichDocument, parseTransactionInput, plainTextToDocument, splitRichDocument, richDocumentToString, stableJson } from "@tessera-ts/domain";
import { createParser } from "@tessera-ts/parser";
import type { BlockAst, InlineNode } from "@tessera-ts/parser";
import { extractReferences } from "@tessera-ts/references";
import type { GraphValue, InsertPosition, RichDocument, TransactionAssertion, UUID } from "@tessera-ts/domain";

const kindAttribute = ":outliner/kind";
const contentAttribute = ":outliner/content";
const parentAttribute = ":outliner/parent";
const pageAttribute = ":outliner/page";
const orderAttribute = ":outliner/order";
const deletedAttribute = ":outliner/deleted";
export const documentAttribute = ":block/content/document";
export const semanticReferencesAttribute = ":references/semantic-json";
const outlinerPattern = [kindAttribute, contentAttribute, parentAttribute, pageAttribute, orderAttribute, deletedAttribute, semanticReferencesAttribute, documentAttribute];

export interface InsertBlockInput { readonly content: string; readonly document?: RichDocument; readonly position: InsertPosition; }
export interface SplitBlockInput { readonly uuid: UUID; readonly offset: number; }
export interface OutlinerGraph {
  /** A persistent owner may return false when the operation was already committed. */
  transact(input: unknown): Promise<unknown>;
  scan(pattern: unknown): Promise<readonly { readonly uuid: UUID; readonly attributes: Readonly<Record<string, readonly GraphValue[]>> }[]>;
  readEditorHistory?(): Promise<readonly unknown[]>;
}
export interface OutlinerOptions { readonly graph: OutlinerGraph; readonly uuid: { next(): string }; }

/** Trusted worker/domain capability. Never expose assertions or candidates over RPC. */
export type CompositionStep =
  | { readonly kind: "page.create"; readonly uuid: UUID; readonly content: string }
  | { readonly kind: "page.rename"; readonly uuid: UUID; readonly content: string }
  | { readonly kind: "block.insert"; readonly uuid: UUID; readonly input: InsertBlockInput }
  | { readonly kind: "block.move"; readonly uuid: UUID; readonly position: InsertPosition }
  | { readonly kind: "block.update"; readonly uuid: UUID; readonly content: string }
  | { readonly kind: "block.document.set"; readonly uuid: UUID; readonly document: RichDocument }
  | { readonly kind: "block.delete"; readonly uuid: UUID };
export interface OutlinerCompositionInput {
  readonly operationId: UUID;
  readonly steps: readonly CompositionStep[];
  readonly effects: readonly TransactionAssertion[];
  readonly retainedEffects?: readonly TransactionAssertion[];
}
export interface PreparedOutlinerOperation {
  readonly snapshot: OutlinerSnapshot;
  commit(): Promise<void>;
}

export interface OutlinerPage { readonly uuid: UUID; readonly kind: "page"; readonly content: string; }
export interface OutlinerBlock { readonly uuid: UUID; readonly kind: "block"; readonly content: string; readonly document?: RichDocument; readonly parent: UUID; readonly page: UUID; readonly order: string; }
export type OutlinerNode = OutlinerPage | OutlinerBlock;
export interface OutlinerSnapshot {
  pages(): readonly OutlinerPage[];
  node(uuid: UUID): OutlinerNode | undefined;
  block(uuid: UUID): OutlinerBlock;
  children(parent: UUID): readonly OutlinerBlock[];
  blocks(): readonly OutlinerBlock[];
}
export interface OutlinerService {
  restoreHistory(): Promise<void>;
  prepareComposition(input: OutlinerCompositionInput): Promise<PreparedOutlinerOperation>;
  renamePage(uuid: UUID, content: string): Promise<void>;
  deletePage(uuid: UUID): Promise<void>;
  deleteBlocks(uuids: readonly UUID[]): Promise<void>;
  history(): { canUndo: boolean; canRedo: boolean };
  createPage(content: string): Promise<{ uuid: UUID }>;
  insertBlock(input: InsertBlockInput): Promise<{ uuid: UUID }>;
  updateBlock(uuid: UUID, content: string): Promise<void>;
  updateBlockDocument(uuid: UUID, document: RichDocument): Promise<void>;
  ensureDocuments(): Promise<{ migrated: number; backup: ReadonlyMap<string, string | undefined> }>;
  restoreDocuments(backup: ReadonlyMap<string, string | undefined>): Promise<number>;
  deleteBlock(uuid: UUID): Promise<void>;
  moveBlock(uuid: UUID, position: InsertPosition): Promise<void>;
  moveBlocks(uuids: readonly UUID[], position: InsertPosition): Promise<void>;
  indent(uuids: readonly UUID[]): Promise<void>;
  outdent(uuids: readonly UUID[]): Promise<void>;
  splitBlock(input: SplitBlockInput): Promise<{ left: UUID; right: UUID }>;
  mergeWithPrevious(uuid: UUID): Promise<{ survivor: UUID }>;
  undo(): Promise<void>;
  redo(): Promise<void>;
  snapshot(): Promise<OutlinerSnapshot>;
}

interface StoredNode { uuid: UUID; kind: "page" | "block"; content: string; document?: string | undefined; parent?: UUID | undefined; page?: UUID | undefined; order?: string | undefined; deleted: boolean; }
type State = Map<UUID, StoredNode>;
interface FactCell { readonly uuid: UUID; readonly attribute: string; readonly values: readonly GraphValue[]; }
type FactCells = Map<string, FactCell>;
interface FactPatch { readonly key: string; readonly before: FactCell; readonly after: FactCell; }
interface HistoryEntry { readonly patches: readonly FactPatch[]; readonly created: ReadonlySet<UUID>; readonly retained: ReadonlySet<string>; }
type HistoryDirection = "undo" | "redo";
type HistoryEvent = { readonly kind: "push"; readonly entry: HistoryEntry } | { readonly kind: HistoryDirection };
const historyMarker = "tessera.outlinerHistory";

function historyMetadata(event: HistoryEvent): Readonly<Record<string, unknown>> {
  const body = event.kind === "push"
    ? { kind: event.kind, patches: event.entry.patches, created: [...event.entry.created], retained: [...event.entry.retained] }
    : event;
  return { [historyMarker]: { version: 1, ...body } };
}

function parseHistoryEvent(raw: unknown): HistoryEvent {
  const event = record(raw, ["version", "kind", "patches", "created", "retained"]);
  if (event.version !== 1) throw new Error("Unsupported editor history version");
  if ((event.kind === "undo" || event.kind === "redo") && Object.keys(event).length === 2) return { kind: event.kind };
  if (event.kind !== "push" || !Array.isArray(event.patches) || event.patches.length === 0 || !Array.isArray(event.created) || !Array.isArray(event.retained)) throw new Error("Invalid editor history event");
  const parseCell = (value: unknown): FactCell => {
    const cell = record(value, ["uuid", "attribute", "values"]);
    if (typeof cell.attribute !== "string" || !cell.attribute || /\s/.test(cell.attribute) || !Array.isArray(cell.values)) throw new Error("Invalid editor history cell");
    const values = sortedValues(cell.values.map(parseGraphValue));
    if (stableJson(values) !== stableJson(cell.values)) throw new Error("Invalid editor history value order");
    return { uuid: asUUID(cell.uuid), attribute: cell.attribute, values };
  };
  const patches = event.patches.map((rawPatch: unknown): FactPatch => {
    const patch = record(rawPatch, ["key", "before", "after"]);
    const before = parseCell(patch.before), after = parseCell(patch.after);
    const key = cellKey(before.uuid, before.attribute);
    if (patch.key !== key || cellKey(after.uuid, after.attribute) !== key || stableJson(before.values) === stableJson(after.values)) throw new Error("Invalid editor history patch");
    return { key, before, after };
  });
  const created = new Set(event.created.map((value: unknown) => asUUID(value)));
  const retained = new Set(event.retained.map((value: unknown) => {
    if (typeof value !== "string") throw new Error("Invalid retained editor history cell");
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed) || parsed.length !== 2 || typeof parsed[1] !== "string" || !/^:(property|class|workspace|receipt)\//.test(parsed[1]) || parsed[1].startsWith(":property/value") || value !== cellKey(asUUID(parsed[0]), parsed[1])) throw new Error("Invalid retained editor history cell");
    return value;
  }));
  const owned = new Map(patches.map(patch => [patch.key, patch]));
  if (owned.size !== patches.length || created.size !== event.created.length || retained.size !== event.retained.length || [...retained].some(key => owned.has(key))) throw new Error("Invalid editor history ownership");
  const createdNodes = patches.filter(patch => patch.before.attribute === kindAttribute
    && patch.before.values.length === 0 && patch.after.values.some(value => value === "page" || value === "block"));
  if (createdNodes.length !== created.size || createdNodes.some(patch => !created.has(patch.before.uuid))) throw new Error("Invalid editor history creation");
  return { kind: "push", entry: { patches, created, retained } };
}

class Snapshot implements OutlinerSnapshot {
  private readonly visible: ReadonlyMap<UUID, OutlinerNode>;
  constructor(state: State) {
    const visible = new Map<UUID, OutlinerNode>();
    for (const stored of state.values()) if (!stored.deleted) {
      const node: OutlinerNode = stored.kind === "page"
        ? freeze({ uuid: stored.uuid, kind: "page", content: stored.content })
        : freeze(buildBlock(stored));
      visible.set(node.uuid, node);
    }
    this.visible = visible;
    Object.freeze(this);
  }
  node(uuid: UUID): OutlinerNode | undefined { return this.visible.get(uuid); }
  pages(): readonly OutlinerPage[] { return freeze([...this.visible.values()].filter((node): node is OutlinerPage => node.kind === 'page').sort((a, b) => a.content.localeCompare(b.content))); }
  block(uuid: UUID): OutlinerBlock { const node = this.node(uuid); if (!node || node.kind !== "block") throw new EntityNotFoundError(`Live block not found: ${uuid}`); return node; }
  children(parent: UUID): readonly OutlinerBlock[] { return freeze([...this.visible.values()].filter((node): node is OutlinerBlock => node.kind === "block" && node.parent === parent).sort(compareBlocks)); }
  blocks(): readonly OutlinerBlock[] { return freeze([...this.visible.values()].filter((node): node is OutlinerBlock => node.kind === "block").sort((a, b) => a.uuid.localeCompare(b.uuid))); }
}

class GraphOutliner implements OutlinerService {
  private readonly undoStack: HistoryEntry[] = [];
  private readonly redoStack: HistoryEntry[] = [];
  private historyGeneration = 0;
  private historyRestored = false;
  private mutationTail: Promise<unknown> = Promise.resolve();
  constructor(private readonly options: OutlinerOptions, private staged?: State) {}
  history() { return { canUndo: this.undoStack.length > 0, canRedo: this.redoStack.length > 0 }; }
  async restoreHistory(): Promise<void> {
    if (!this.options.graph.readEditorHistory) return;
    await this.serializeMutation(async () => {
      if (this.historyRestored) return;
      if (this.historyGeneration !== 0) throw new Error("Editor history must be restored before mutation");
      const undo: HistoryEntry[] = [], redo: HistoryEntry[] = [];
      for (const raw of await this.options.graph.readEditorHistory!()) {
        const event = parseHistoryEvent(raw);
        if (event.kind === "push") { undo.push(event.entry); redo.length = 0; continue; }
        const [from, to] = event.kind === "undo" ? [undo, redo] : [redo, undo];
        const entry = from.pop();
        if (!entry) throw new Error("Invalid editor history transition");
        to.push(entry);
      }
      for (const entry of undo) this.undoStack.push(entry);
      for (const entry of redo) this.redoStack.push(entry);
      this.historyRestored = true;
    });
  }
  async prepareComposition(raw: OutlinerCompositionInput): Promise<PreparedOutlinerOperation> {
    const input = parseComposition(raw);
    return this.serializeMutation(async () => {
      const base = await this.options.graph.scan(["*"]);
      const baseCells = factCells(base);
      const before = await this.read();
      const generation = this.historyGeneration;
      const allocated = new Set(base.map(entity => entity.uuid));
      const structuralIds = input.steps.flatMap(step => step.kind === "page.create" || step.kind === "block.insert" ? [step.uuid] : []);
      const declaredIds = [...structuralIds, ...[...input.effects, ...input.retainedEffects].flatMap(effect => effect.kind === "entity.create" ? [required(effect.uuid, "effect UUID")] : [])];
      for (const uuid of declaredIds) { if (allocated.has(uuid)) throw new Error(`Entity UUID already exists: ${uuid}`); allocated.add(uuid); }
      const seeds = [...structuralIds];
      const draft = new GraphOutliner({ graph: this.options.graph, uuid: { next: () => required(seeds.shift(), "structural seed") } }, cloneState(before));
      for (const step of input.steps) {
        switch (step.kind) {
          case "page.create": await draft.createPage(step.content); break;
          case "page.rename": await draft.renamePage(step.uuid, step.content); break;
          case "block.insert": await draft.insertBlock(step.input); break;
          case "block.move": await draft.moveBlock(step.uuid, step.position); break;
          case "block.update": await draft.updateBlock(step.uuid, step.content); break;
          case "block.document.set": await draft.updateBlockDocument(step.uuid, step.document); break;
          case "block.delete": await draft.deleteBlock(step.uuid); break;
        }
      }
      const after = await draft.read();
      const retained = new Set<string>();
      const reversible = new Set(input.effects.flatMap(effect => effect.kind === "entity.create" ? [] : [cellKey(effect.entity, effect.attribute)]));
      for (const effect of [...input.effects, ...input.retainedEffects]) {
        if (effect.kind !== "entity.create" && (effect.attribute.startsWith(":outliner/") || effect.attribute === documentAttribute || effect.attribute === semanticReferencesAttribute)) throw new Error("Composition effects cannot bypass structural semantics");
      }
      for (const effect of input.retainedEffects) {
        if (effect.kind === "entity.create") continue;
        if (!/^:(property|class|workspace|receipt)\//.test(effect.attribute) || effect.attribute.startsWith(":property/value")) throw new Error("Only system schema, identity and receipt effects can be retained");
        if (!effect.attribute.startsWith(":receipt/") && after.has(effect.entity)) throw new Error("Cannot retain system definitions on user content");
        const key = cellKey(effect.entity, effect.attribute);
        if (reversible.has(key)) throw new Error("Retained and reversible effects cannot share a cell");
        retained.add(key);
      }
      const assertions = [...this.structuralAssertions(after, before), ...input.effects, ...input.retainedEffects];
      const snapshot = new Snapshot(after);
      let committed = false;
      let pending: Promise<void> | undefined;
      return Object.freeze({ snapshot, commit: (): Promise<void> => {
        if (committed) return Promise.resolve();
        if (pending) return pending;
        pending = this.serializeMutation(async () => {
          const current = await this.options.graph.scan(["*"]);
          if (generation !== this.historyGeneration || stableJson(current) !== stableJson(base)) throw new Error("STALE_COMPOSITION: prepare again from current authority");
          await this.commitAssertions(assertions, input.operationId, baseCells, retained, true);
          committed = true;
        }).finally(() => { pending = undefined; });
        return pending;
      } });
    });
  }
  async renamePage(uuid: UUID, content: string): Promise<void> { await this.mutate(state => { const page = this.liveNode(state, uuid); if (page.kind !== 'page') throw new Error('Not a page'); page.content = content; }); }
  async deletePage(uuid: UUID): Promise<void> { await this.mutate(state => { const page = this.liveNode(state, uuid); if (page.kind !== 'page') throw new Error('Not a page'); for (const node of state.values()) if (!node.deleted && (node.uuid === uuid || node.page === uuid)) node.deleted = true; }); }
  async deleteBlocks(uuids: readonly UUID[]): Promise<void> { await this.mutate(state => { const roots = this.roots(state, uuids); const parents = new Set(roots.map(uuid => this.liveBlock(state, uuid).parent)); for (const uuid of roots) for (const node of this.descendants(state, uuid)) node.deleted = true; for (const parent of parents) this.assignChildren(state, parent, this.children(state, parent)); }); }
  async createPage(content: string): Promise<{ uuid: UUID }> { const uuid = this.nextUuid(); await this.mutate(state => { state.set(uuid, { uuid, kind: "page", content, deleted: false }); }); return { uuid }; }
  async insertBlock(input: InsertBlockInput): Promise<{ uuid: UUID }> {
    const uuid = this.nextUuid();
    await this.mutate(state => { const placement = this.placement(state, input.position, new Set()); state.set(uuid, { uuid, kind: "block", content: input.content, document: input.document === undefined ? richDocumentToString(plainTextToDocument(input.content)) : richDocumentToString(input.document), parent: placement.parent, page: placement.page, order: "", deleted: false }); placement.children.splice(placement.index, 0, uuid); this.assignChildren(state, placement.parent, placement.children); });
    return { uuid };
  }
  async updateBlock(uuid: UUID, content: string): Promise<void> { await this.mutate(state => { const node = this.liveBlock(state, uuid); node.content = content; node.document = richDocumentToString(plainTextToDocument(content)); }); }
  async updateBlockDocument(uuid: UUID, document: RichDocument): Promise<void> { await this.mutate(state => { const node = this.liveBlock(state, uuid); const normalized = parseRichDocument(document); node.document = richDocumentToString(normalized); node.content = documentToPlainText(normalized); }); }
  async deleteBlock(uuid: UUID): Promise<void> { await this.mutate(state => { const root = this.liveBlock(state, uuid); const parent = root.parent; for (const descendant of this.descendants(state, uuid)) descendant.deleted = true; this.assignChildren(state, parent, this.children(state, parent).filter(child => child !== uuid)); }); }
  async moveBlock(uuid: UUID, position: InsertPosition): Promise<void> { await this.moveBlocks([uuid], position); }
  async moveBlocks(uuids: readonly UUID[], position: InsertPosition): Promise<void> { await this.mutate(state => this.move(state, uuids, position)); }
  async indent(uuids: readonly UUID[]): Promise<void> { await this.mutate(state => { const roots = this.roots(state, uuids); if (roots.length === 0) return; const first = this.liveBlock(state, roots[0]!); const siblings = this.children(state, first.parent); const index = siblings.indexOf(first.uuid); if (index > 0) this.move(state, roots, { kind: "last-child", parent: siblings[index - 1]! }); }); }
  async outdent(uuids: readonly UUID[]): Promise<void> { await this.mutate(state => { const roots = this.roots(state, uuids); if (roots.length === 0) return; const parentNode = this.liveNode(state, this.liveBlock(state, roots[0]!).parent); if (parentNode.kind === "page") return; this.move(state, roots, { kind: "after", block: parentNode.uuid }); }); }
  async ensureDocuments(): Promise<{ migrated: number; backup: ReadonlyMap<string, string | undefined> }> {
    const current = await this.read();
    const backup = new Map<string, string | undefined>();
    const migrated: StoredNode[] = [];
    for (const node of current.values()) {
      if (node.kind === "block" && node.content.length > 0) backup.set(node.uuid, node.document);
      if (node.kind === "block" && node.document === undefined && node.content.length > 0) migrated.push({ ...node, document: richDocumentToString(plainTextToDocument(node.content)) });
    }
    if (migrated.length === 0) return { migrated: 0, backup };
    const target = new Map(current);
    for (const node of migrated) target.set(node.uuid, node);
    await this.write(target, current);
    return { migrated: migrated.length, backup };
  }
  async restoreDocuments(backup: ReadonlyMap<string, string | undefined>): Promise<number> {
    if (backup.size === 0) return 0;
    const current = await this.read();
    const restored: StoredNode[] = [];
    for (const [uuid, document] of backup) {
      const node = current.get(uuid as UUID);
      if (!node || node.kind !== "block") continue;
      restored.push({ ...node, document });
    }
    if (restored.length === 0) return 0;
    const target = new Map(current);
    for (const node of restored) target.set(node.uuid, node);
    await this.write(target, current);
    return restored.length;
  }
  async splitBlock(input: SplitBlockInput): Promise<{ left: UUID; right: UUID }> {
    const right = this.nextUuid();
    await this.mutate(state => { const leftNode = this.liveBlock(state, input.uuid); const sourceDoc = leftNode.document === undefined ? plainTextToDocument(leftNode.content) : parseRichDocument(JSON.parse(leftNode.document) as unknown); const split = splitRichDocument(sourceDoc, input.offset); leftNode.content = documentToPlainText(split.left); leftNode.document = richDocumentToString(split.left); state.set(right, { uuid: right, kind: "block", content: documentToPlainText(split.right), document: richDocumentToString(split.right), parent: leftNode.parent, page: leftNode.page, order: "", deleted: false }); const children = this.children(state, leftNode.parent); children.splice(children.indexOf(leftNode.uuid) + 1, 0, right); this.assignChildren(state, leftNode.parent, children); });
    return { left: input.uuid, right };
  }
  async mergeWithPrevious(uuid: UUID): Promise<{ survivor: UUID }> {
    let survivor: UUID | undefined;
    await this.mutate(state => { const current = this.liveBlock(state, uuid); const siblings = this.children(state, current.parent); const index = siblings.indexOf(uuid); if (index <= 0) throw new Error("Block has no previous sibling to merge with"); const previous = this.liveBlock(state, siblings[index - 1]!); const previousDoc = previous.document === undefined ? plainTextToDocument(previous.content) : parseRichDocument(JSON.parse(previous.document) as unknown); const currentDoc = current.document === undefined ? plainTextToDocument(current.content) : parseRichDocument(JSON.parse(current.document) as unknown); const merged = mergeRichDocuments(previousDoc, currentDoc); previous.content = documentToPlainText(merged); previous.document = richDocumentToString(merged); const movedChildren = this.children(state, current.uuid); const previousChildren = this.children(state, previous.uuid); for (const child of movedChildren) this.liveBlock(state, child).parent = previous.uuid; this.assignChildren(state, previous.uuid, [...previousChildren, ...movedChildren]); current.deleted = true; siblings.splice(index, 1); this.assignChildren(state, current.parent, siblings); survivor = previous.uuid; });
    return { survivor: survivor! };
  }
  async undo(): Promise<void> { await this.transitionHistory("undo"); }
  async redo(): Promise<void> { await this.transitionHistory("redo"); }
  async snapshot(): Promise<OutlinerSnapshot> { return new Snapshot(await this.read()); }

  private async mutate(change: (state: State) => void): Promise<void> {
    const action = async () => {
      const before = await this.read(); const after = cloneState(before); change(after);
      if (this.staged) { this.staged = after; return; }
      const assertions = this.structuralAssertions(after, before);
      if (assertions.length > 0) await this.commitAssertions(assertions, this.nextUuid(), factCells(await this.options.graph.scan(["*"])), new Set(), true);
    };
    if (this.staged) await action(); else await this.serializeMutation(action);
  }
  private async write(target: State, knownCurrent?: State): Promise<void> {
    await this.serializeMutation(async () => {
      const current = await this.read();
      if (knownCurrent && (this.structuralAssertions(current, knownCurrent).length > 0 || this.structuralAssertions(knownCurrent, current).length > 0)) throw new Error("STALE_COMPOSITION: migration input changed; read again");
      const assertions = this.structuralAssertions(target, current);
      if (assertions.length > 0) await this.commitAssertions(assertions, this.nextUuid(), factCells(await this.options.graph.scan(["*"])), new Set(), false);
    });
  }
  private serializeMutation<T>(action: () => Promise<T>): Promise<T> {
    const pending = this.mutationTail.then(action);
    this.mutationTail = pending.catch(() => undefined);
    return pending;
  }
  private structuralAssertions(target: State, current: State): TransactionAssertion[] {
    const assertions: TransactionAssertion[] = [];
    for (const uuid of [...new Set([...current.keys(), ...target.keys()])].sort()) {
      const before = current.get(uuid); const after = target.get(uuid);
      if (!after) { if (before && !before.deleted) assertions.push({ kind: "fact.replace", entity: uuid, attribute: deletedAttribute, value: true }); continue; }
      if (!before) assertions.push({ kind: "entity.create", uuid });
      for (const [attribute, value] of attributes(after)) { const old = before ? attributeValue(before, attribute) : undefined; if (old === undefined) assertions.push({ kind: "fact.set", entity: uuid, attribute, value }); else if (!sameValue(old, value)) assertions.push({ kind: "fact.replace", entity: uuid, attribute, value }); }
    }
    return assertions;
  }
  private async commitAssertions(input: readonly TransactionAssertion[], operationId: UUID, before: FactCells, retained: ReadonlySet<string>, history: boolean): Promise<void> {
    const after = simulateCells(before, input);
    const patches = cellPatches(before, after);
    const creations = input.filter((assertion): assertion is Extract<TransactionAssertion, { kind: "entity.create" }> => assertion.kind === "entity.create");
    const assertions: TransactionAssertion[] = [...creations, ...patches.flatMap(patch => patchAssertions(patch.before, patch.after))];
    if (assertions.length === 0) return;
    const owned = patches.filter(patch => !retained.has(patch.key));
    let entry: HistoryEntry | undefined;
    if (history && owned.length > 0) {
      const created = new Set(creations.flatMap(assertion => {
        const uuid = required(assertion.uuid, "created UUID");
        return after.get(cellKey(uuid, kindAttribute))?.values.some(value => value === "page" || value === "block") ? [uuid] : [];
      }));
      entry = { patches: owned, created, retained: new Set(retained) };
    }
    if (await this.commitWithHistory(operationId, assertions, entry && { kind: "push", entry }) && entry) {
      this.undoStack.push(entry); this.redoStack.length = 0; this.historyGeneration++;
    }
  }
  private async commitWithHistory(operationId: UUID, assertions: readonly TransactionAssertion[], event?: HistoryEvent): Promise<boolean> {
    const metadata = this.options.graph.readEditorHistory && event ? historyMetadata(event) : undefined;
    return (await this.options.graph.transact({ operationId, source: "editor", assertions, ...(metadata && { metadata }) })) !== false;
  }
  private async transitionHistory(direction: HistoryDirection): Promise<void> {
    await this.serializeMutation(async () => {
      const [from, to] = direction === "undo" ? [this.undoStack, this.redoStack] : [this.redoStack, this.undoStack];
      const entry = from.at(-1);
      if (entry && await this.applyHistory(entry, direction)) {
        from.pop(); to.push(entry); this.historyGeneration++;
      }
    });
  }
  private async applyHistory(entry: HistoryEntry, direction: HistoryDirection): Promise<boolean> {
    const current = factCells(await this.options.graph.scan(["*"]));
    const owned = new Set(entry.patches.map(patch => patch.key));
    for (const patch of entry.patches) {
      const expected = direction === "undo" ? patch.after : patch.before;
      if (stableJson(current.get(patch.key)?.values ?? []) !== stableJson(expected.values)) throw new Error("HISTORY_CONFLICT: owned facts changed outside this history");
    }
    if (direction === "undo" && entry.created.size > 0) {
      for (const [key, cell] of current) {
        if (owned.has(key) || entry.retained.has(key)) continue;
        if (entry.created.has(cell.uuid) || cell.values.some(value => typeof value === "object" && value.type === "entity" && entry.created.has(value.uuid))) throw new Error("HISTORY_CONFLICT: foreign facts would be orphaned");
      }
    }
    const assertions = entry.patches.flatMap(patch => direction === "undo" ? patchAssertions(patch.after, patch.before) : patchAssertions(patch.before, patch.after));
    return assertions.length > 0 && this.commitWithHistory(this.nextUuid(), assertions, { kind: direction });
  }
  private async read(): Promise<State> {
    if (this.staged) return cloneState(this.staged);
    const state: State = new Map();
    for (const entity of await this.options.graph.scan(outlinerPattern)) {
      const kind = firstString(entity.attributes[kindAttribute]); if (kind !== "page" && kind !== "block") continue;
      const uuid = asUUID(entity.uuid); state.set(uuid, { uuid, kind, content: firstString(entity.attributes[contentAttribute]) ?? "", document: firstString(entity.attributes[documentAttribute]), parent: reference(entity.attributes[parentAttribute]), page: reference(entity.attributes[pageAttribute]), order: firstString(entity.attributes[orderAttribute]), deleted: entity.attributes[deletedAttribute]?.[0] === true });
    }
    return state;
  }
  private move(state: State, uuids: readonly UUID[], position: InsertPosition): void {
    const roots = this.roots(state, uuids); if (roots.length === 0) return; const rootSet = new Set(roots); const placement = this.placement(state, position, rootSet);
    for (const root of roots) if (root === placement.parent || this.descendants(state, root).some(node => node.uuid === placement.parent)) throw new OutlinerCycleError(`Cannot move ${root} under its descendant`);
    const sourceParents = new Set(roots.map(root => this.liveBlock(state, root).parent)); for (const parent of sourceParents) this.assignChildren(state, parent, this.children(state, parent).filter(child => !rootSet.has(child)));
    const destination = this.children(state, placement.parent).filter(child => !rootSet.has(child)); destination.splice(placement.index, 0, ...roots);
    for (const root of roots) for (const node of this.descendants(state, root)) { node.page = placement.page; if (node.uuid === root) node.parent = placement.parent; }
    this.assignChildren(state, placement.parent, destination);
  }
  private placement(state: State, position: InsertPosition, excluded: ReadonlySet<UUID>): { readonly parent: UUID; readonly page: UUID; readonly children: UUID[]; readonly index: number } {
    if (position.kind === "before" || position.kind === "after") { const anchor = this.liveBlock(state, position.block); if (excluded.has(anchor.uuid)) throw new Error("A moved block cannot be its own anchor"); const children = this.children(state, anchor.parent).filter(child => !excluded.has(child)); const index = children.indexOf(anchor.uuid); return { parent: anchor.parent, page: anchor.page, children, index: position.kind === "before" ? index : index + 1 }; }
    const parent = this.liveNode(state, position.parent); const children = this.children(state, parent.uuid).filter(child => !excluded.has(child)); return { parent: parent.uuid, page: parent.kind === "page" ? parent.uuid : parent.page!, children, index: position.kind === "first-child" ? 0 : children.length };
  }
  private roots(state: State, uuids: readonly UUID[]): UUID[] { const unique = [...new Set(uuids)]; for (const uuid of unique) this.liveBlock(state, uuid); const selected = new Set(unique); return unique.filter(uuid => !this.ancestors(state, uuid).some(parent => selected.has(parent))).sort((a, b) => compareBlocks(this.liveBlock(state, a), this.liveBlock(state, b))); }
  private ancestors(state: State, uuid: UUID): UUID[] { const result: UUID[] = []; let current = this.liveBlock(state, uuid); while (true) { result.push(current.parent); const parent = this.liveNode(state, current.parent); if (parent.kind === "page") return result; current = this.liveBlock(state, parent.uuid); } }
  private descendants(state: State, uuid: UUID): StoredNode[] { const root = this.liveNode(state, uuid); const result = [root]; for (const child of this.children(state, uuid)) result.push(...this.descendants(state, child)); return result; }
  private children(state: State, parent: UUID): UUID[] { return [...state.values()].filter(node => !node.deleted && node.kind === "block" && node.parent === parent).sort((a, b) => compareBlocks(a as Pick<OutlinerBlock, "order" | "uuid">, b as Pick<OutlinerBlock, "order" | "uuid">)).map(node => node.uuid); }
  private assignChildren(state: State, parent: UUID, children: readonly UUID[]): void { children.forEach((uuid, index) => { const child = this.liveBlock(state, uuid); child.parent = parent; child.order = String(index).padStart(12, "0"); }); }
  private liveNode(state: State, uuid: UUID): StoredNode { const node = state.get(uuid); if (!node || node.deleted) throw new EntityNotFoundError(`Live outliner node not found: ${uuid}`); return node; }
  private liveBlock(state: State, uuid: UUID): StoredNode & { kind: "block"; parent: UUID; page: UUID; order: string } { const node = this.liveNode(state, uuid); if (node.kind !== "block" || !node.parent || !node.page || node.order === undefined) throw new EntityNotFoundError(`Live block not found: ${uuid}`); return node as StoredNode & { kind: "block"; parent: UUID; page: UUID; order: string }; }
  private nextUuid(): UUID { return asUUID(this.options.uuid.next()); }
}

function attributes(node: StoredNode): readonly [string, GraphValue][] {
  const values: [string, GraphValue][] = [[kindAttribute, node.kind], [contentAttribute, node.content], [deletedAttribute, node.deleted]];
  if (node.kind === "block") values.push(
    [parentAttribute, { type: "entity", uuid: required(node.parent, "parent") }],
    [pageAttribute, { type: "entity", uuid: required(node.page, "page") }],
    [orderAttribute, required(node.order, "order")],
    [semanticReferencesAttribute, semanticReferences(node.content, node.document)]
  );
  if (node.document !== undefined) values.push([documentAttribute, node.document]);
  return values;
}

function cellKey(uuid: UUID, attribute: string): string { return JSON.stringify([uuid, attribute]); }
function sortedValues(values: readonly GraphValue[]): readonly GraphValue[] {
  return [...new Map(values.map(value => [stableJson(value), parseGraphValue(value)] as const)).entries()].sort(([a], [b]) => a.localeCompare(b)).map(([, value]) => value);
}
function factCells(source: readonly { readonly uuid: UUID; readonly attributes: Readonly<Record<string, readonly GraphValue[]>> }[]): FactCells {
  const cells: FactCells = new Map();
  for (const entity of source) for (const [attribute, values] of Object.entries(entity.attributes)) {
    if (values.length > 0) cells.set(cellKey(entity.uuid, attribute), { uuid: entity.uuid, attribute, values: sortedValues(values) });
  }
  return cells;
}
function simulateCells(before: FactCells, assertions: readonly TransactionAssertion[]): FactCells {
  const after = new Map(before);
  for (const assertion of assertions) {
    if (assertion.kind === "entity.create") continue;
    const key = cellKey(assertion.entity, assertion.attribute);
    const prior = after.get(key)?.values ?? [];
    const values = assertion.kind === "fact.replace" ? [assertion.value]
      : assertion.kind === "fact.set" ? [...prior, assertion.value]
      : prior.filter(value => stableJson(value) !== stableJson(assertion.value));
    if (values.length === 0) after.delete(key);
    else after.set(key, { uuid: assertion.entity, attribute: assertion.attribute, values: sortedValues(values) });
  }
  return after;
}
function cellPatches(before: FactCells, after: FactCells): FactPatch[] {
  const result: FactPatch[] = [];
  for (const key of [...new Set([...before.keys(), ...after.keys()])].sort()) {
    const previous = before.get(key), next = after.get(key);
    const identity = required(previous ?? next, "patch identity");
    const left = previous ?? { ...identity, values: [] }, right = next ?? { ...identity, values: [] };
    if (stableJson(left.values) !== stableJson(right.values)) result.push({ key, before: left, after: right });
  }
  return result;
}
function patchAssertions(before: FactCell, after: FactCell): TransactionAssertion[] {
  return [
    ...before.values.filter(value => !after.values.some(next => stableJson(next) === stableJson(value))).map(value => ({ kind: "fact.retract" as const, entity: before.uuid, attribute: before.attribute, value })),
    ...after.values.filter(value => !before.values.some(previous => stableJson(previous) === stableJson(value))).map(value => ({ kind: "fact.set" as const, entity: after.uuid, attribute: after.attribute, value })),
  ];
}
function record(value: unknown, allowed: readonly string[]): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value) || Object.keys(value).some(key => !allowed.includes(key))) throw new Error("Invalid composition input");
  return value as Record<string, unknown>;
}
function textValue(value: unknown): string { if (typeof value !== "string") throw new Error("Composition content must be text"); return value; }
function compositionPosition(value: unknown): InsertPosition {
  const input = record(value, ["kind", "block", "parent"]);
  if (input.kind === "before" || input.kind === "after") {
    if (input.parent !== undefined) throw new Error("Invalid sibling position");
    return { kind: input.kind, block: asUUID(input.block) };
  }
  if (input.kind === "first-child" || input.kind === "last-child") {
    if (input.block !== undefined) throw new Error("Invalid child position");
    return { kind: input.kind, parent: asUUID(input.parent) };
  }
  throw new Error("Invalid semantic position; order tokens are not accepted");
}
function parseComposition(value: unknown): { operationId: UUID; steps: readonly CompositionStep[]; effects: readonly TransactionAssertion[]; retainedEffects: readonly TransactionAssertion[] } {
  const input = record(value, ["operationId", "steps", "effects", "retainedEffects"]);
  const operationId = asUUID(input.operationId);
  if (!Array.isArray(input.steps) || !Array.isArray(input.effects) || (input.retainedEffects !== undefined && !Array.isArray(input.retainedEffects))) throw new Error("Composition steps/effects must be arrays");
  const steps: CompositionStep[] = input.steps.map((raw: unknown): CompositionStep => {
    const step = record(raw, ["kind", "uuid", "content", "input", "position", "document"]);
    const uuid = asUUID(step.uuid);
    switch (step.kind) {
      case "page.create": case "page.rename": case "block.update":
        record(raw, ["kind", "uuid", "content"]); return { kind: step.kind, uuid, content: textValue(step.content) };
      case "block.insert": {
        record(raw, ["kind", "uuid", "input"]);
        const insert = record(step.input, ["content", "position", "document"]);
        const document = insert.document === undefined ? undefined : parseRichDocument(insert.document);
        return { kind: step.kind, uuid, input: { content: textValue(insert.content), position: compositionPosition(insert.position), ...(document === undefined ? {} : { document }) } };
      }
      case "block.move": record(raw, ["kind", "uuid", "position"]); return { kind: step.kind, uuid, position: compositionPosition(step.position) };
      case "block.document.set": record(raw, ["kind", "uuid", "document"]); return { kind: step.kind, uuid, document: parseRichDocument(step.document) };
      case "block.delete": record(raw, ["kind", "uuid"]); return { kind: step.kind, uuid };
      default: throw new Error("Unsupported composition semantic step");
    }
  });
  const parseEffects = (assertions: readonly unknown[]) => {
    const parsed = parseTransactionInput({ operationId, source: "editor", assertions }).assertions;
    if (parsed.some(effect => effect.kind === "entity.create" && effect.uuid === undefined)) throw new Error("Composition entity creation requires an explicit UUID");
    return parsed;
  };
  return { operationId, steps, effects: parseEffects(input.effects), retainedEffects: parseEffects(input.retainedEffects ?? []) };
}
function buildBlock(stored: StoredNode): OutlinerBlock {
  const base = { uuid: stored.uuid, kind: "block" as const, content: stored.content, parent: required(stored.parent, "parent"), page: required(stored.page, "page"), order: required(stored.order, "order") };
  return stored.document === undefined ? base : { ...base, document: parseRichDocument(JSON.parse(stored.document) as unknown) };
}
function semanticReferences(content: string, document?: string): string {
  if (document === undefined) {
    const block = createParser().parseMarkdown(`- ${content}`).blocks[0];
    return JSON.stringify(extractReferences(block?.inline ?? []));
  }
  const parser = createParser(), inline: InlineNode[] = [];
  let run = "";
  const flush = () => {
    if (!run) return;
    const blocks: BlockAst[] = [...parser.parseMarkdown(run).blocks].reverse();
    run = "";
    while (blocks.length) {
      const block = blocks.pop()!;
      for (const node of block.inline) inline.push(node);
      for (let index = block.children.length - 1; index >= 0; index--) blocks.push(block.children[index]!);
    }
  };
  // Null marks a structural boundary. Only standard content is traversed;
  // private attributes and opaque payload fields never become reference input.
  const stack: unknown[] = [parseRichDocument(JSON.parse(document) as unknown)];
  while (stack.length) {
    const raw = stack.pop();
    if (raw === null) { flush(); continue; }
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) continue;
    const node = raw as Record<string, unknown>;
    if (node.type === "codeBlock") { flush(); continue; }
    if (node.type === "hardBreak") { run += "\n"; continue; }
    if (node.type === "text" && typeof node.text === "string") {
      const marks = Array.isArray(node.marks) ? node.marks : [];
      const markRecords = marks.filter((mark): mark is Record<string, unknown> => !!mark && typeof mark === "object" && !Array.isArray(mark));
      if (markRecords.some(mark => mark.type === "code")) { flush(); continue; }
      const link = markRecords.find(mark => mark.type === "link");
      if (link) {
        flush();
        const attrs = link.attrs;
        if (attrs && typeof attrs === "object" && !Array.isArray(attrs)) {
          const href = (attrs as Record<string, unknown>).href;
          if (isSafeRichHref(href)) inline.push({ kind: "link", label: node.text, url: href });
        }
      } else run += node.text;
      continue;
    }
    flush();
    if (Array.isArray(node.content)) {
      stack.push(null);
      for (let index = node.content.length - 1; index >= 0; index--) stack.push(node.content[index]);
    }
  }
  flush();
  return JSON.stringify(extractReferences(inline));
}
function attributeValue(node: StoredNode, attribute: string): GraphValue | undefined { return new Map(attributes(node)).get(attribute); }
function reference(values: readonly GraphValue[] | undefined): UUID | undefined { const value = values?.[0]; return typeof value === "object" && value !== null && value.type === "entity" ? value.uuid : undefined; }
function firstString(values: readonly GraphValue[] | undefined): string | undefined { const value = values?.[0]; return typeof value === "string" ? value : undefined; }
function sameValue(left: GraphValue, right: GraphValue): boolean { return JSON.stringify(left) === JSON.stringify(right); }
function cloneState(state: State): State { return new Map([...state].map(([uuid, node]) => [uuid, { ...node }])); }
function required<T>(value: T | undefined, label: string): T { if (value === undefined) throw new Error(`Outliner node is missing ${label}`); return value; }
function compareBlocks(left: Pick<OutlinerBlock, "order" | "uuid">, right: Pick<OutlinerBlock, "order" | "uuid">): number { return left.order.localeCompare(right.order) || left.uuid.localeCompare(right.uuid); }
function freeze<T>(value: T): T { if (value && typeof value === "object" && !Object.isFrozen(value)) { for (const child of Object.values(value as Record<string, unknown>)) freeze(child); Object.freeze(value); } return value; }
export function createOutliner(options: OutlinerOptions): OutlinerService { return new GraphOutliner(options); }
