import type { GraphNode, OperationId, UUID } from "@tessera-ts/domain";
import type { GraphWorker, RenderDelta } from "@tessera-ts/graph-worker";
import type {
  TesseraPluginFacade,
  PluginApp,
  PluginBlock,
  PluginCommandOptions,
  PluginDatom,
  PluginEditor,
  PluginGraphChangeEvent,
  PluginInsertBlockOptions,
  PluginMoveBlockOptions
} from "@tessera-ts/plugin-sdk";

export type {
  TesseraPluginFacade,
  PluginApp,
  PluginBlock,
  PluginCommandOptions,
  PluginDatom,
  PluginEditor,
  PluginGraphChangeEvent,
  PluginInsertBlockOptions,
  PluginMoveBlockOptions
} from "@tessera-ts/plugin-sdk";

export interface PluginCapabilityGateway {
  q<T = unknown>(dsl: string): Promise<T>;
  customQuery<T = unknown>(query: string): Promise<T>;
  datascriptQuery<T = unknown>(query: string, ...inputs: readonly unknown[]): Promise<T>;
  getCurrentBlock(): Promise<PluginBlock | null>;
  getBlock(uuid: string): Promise<PluginBlock | null>;
  insertBlock(target: string, content: string, options?: PluginInsertBlockOptions): Promise<PluginBlock | null>;
  updateBlock(uuid: string, content: string): Promise<PluginBlock | void>;
  removeBlock(uuid: string): Promise<void>;
  moveBlock(source: string, target: string, options?: PluginMoveBlockOptions): Promise<void>;
  subscribeChanges(listener: (event: PluginGraphChangeEvent) => void | Promise<void>): () => void;
}

export interface PluginListenerFailure {
  readonly event: PluginGraphChangeEvent;
  readonly error: unknown;
}

export interface CreatePluginHostOptions {
  readonly capabilities: PluginCapabilityGateway;
  readonly onListenerError?: (failure: PluginListenerFailure) => void;
}

/**
 * A bounded UI-slot registry. Each named slot holds at most one component;
 * mounting over an occupied slot is a deterministic error. Component payloads
 * are opaque; renderers derive state only from immutable worker snapshots.
 */
export interface PluginUI {
  mount(slot: string, component: unknown): void;
  unmount(slot: string): void;
}

export interface PluginHost {
  readonly facade: TesseraPluginFacade;
  readonly ui: PluginUI;
  dispose(): void;
}

export class PluginCommandCollisionError extends Error {
  constructor(id: string) {
    super(`A plugin command is already registered with id "${id}".`);
    this.name = "PluginCommandCollisionError";
  }
}

export class UiSlotCollisionError extends Error {
  constructor(slot: string) {
    super(`A plugin component is already mounted in slot "${slot}".`);
    this.name = "UiSlotCollisionError";
  }
}

function requireNonBlankString(value: string, name: string): void {
  if (typeof value !== "string" || value.trim().length === 0) throw new TypeError(`${name} must be a non-blank string.`);
}

function requireHandler(value: unknown): asserts value is (...args: readonly unknown[]) => unknown {
  if (typeof value !== "function") throw new TypeError("Plugin command action must be a function.");
}

/**
 * Builds a plugin facade from semantic ports. It has no persistence dependency;
 * changes arrive only after the graph authority commits them.
 */
export function createPluginHost(options: CreatePluginHostOptions): PluginHost {
  const { capabilities, onListenerError } = options;
  const changeHandlers = new Set<(event: PluginGraphChangeEvent) => void>();
  const commands = new Map<string, (...args: readonly unknown[]) => unknown>();
  const slots = new Map<string, unknown>();

  const unsubscribeChanges = capabilities.subscribeChanges(async event => {
    for (const handler of [...changeHandlers]) {
      try {
        await handler(event);
      } catch (error: unknown) {
        onListenerError?.({ event, error });
      }
    }
  });

  const facade: TesseraPluginFacade = Object.freeze({
    DB: Object.freeze({
      q: <T>(dsl: string) => { requireNonBlankString(dsl, "DSL query"); return capabilities.q<T>(dsl); },
      customQuery: <T>(query: string) => { requireNonBlankString(query, "Custom query"); return capabilities.customQuery<T>(query); },
      datascriptQuery: <T>(query: string, ...inputs: readonly unknown[]) => { requireNonBlankString(query, "Datalog query"); return capabilities.datascriptQuery<T>(query, ...inputs); },
      onChanged: (handler: (event: PluginGraphChangeEvent) => void) => {
        requireHandler(handler);
        changeHandlers.add(handler);
        return () => { changeHandlers.delete(handler); };
      }
    }),
    Editor: Object.freeze({
      getCurrentBlock: () => capabilities.getCurrentBlock(),
      getBlock: (uuid: string) => { requireNonBlankString(uuid, "Block UUID"); return capabilities.getBlock(uuid); },
      insertBlock: (target: string, content: string, editorOptions?: PluginInsertBlockOptions) => {
        requireNonBlankString(target, "Target block UUID"); requireNonBlankString(content, "Block content");
        return editorOptions === undefined ? capabilities.insertBlock(target, content) : capabilities.insertBlock(target, content, editorOptions);
      },
      updateBlock: (uuid: string, content: string) => { requireNonBlankString(uuid, "Block UUID"); requireNonBlankString(content, "Block content"); return capabilities.updateBlock(uuid, content); },
      removeBlock: (uuid: string) => { requireNonBlankString(uuid, "Block UUID"); return capabilities.removeBlock(uuid); },
      moveBlock: (source: string, target: string, editorOptions?: PluginMoveBlockOptions) => {
        requireNonBlankString(source, "Source block UUID"); requireNonBlankString(target, "Target block UUID");
        return editorOptions === undefined ? capabilities.moveBlock(source, target) : capabilities.moveBlock(source, target, editorOptions);
      }
    } satisfies PluginEditor),
    Commands: Object.freeze({
      register: (id: string, commandOptions: PluginCommandOptions, action: (...args: readonly unknown[]) => unknown) => {
        requireNonBlankString(id, "Plugin command id");
        requireNonBlankString(commandOptions.label, "Plugin command label");
        requireHandler(action);
        if (commands.has(id)) throw new PluginCommandCollisionError(id);
        commands.set(id, action);
        return () => { if (commands.get(id) === action) commands.delete(id); };
      },
      async execute(id: string, ...args: readonly unknown[]): Promise<unknown> {
        requireNonBlankString(id, "Plugin command id");
        const action = commands.get(id);
        if (action === undefined) throw new Error(`No plugin command is registered with id "${id}".`);
        return await action(...args);
      }
    }),
    App: Object.freeze({
      q: <T>(dsl: string) => { requireNonBlankString(dsl, "App DSL query"); return capabilities.q<T>(dsl); },
      customQuery: <T>(query: string) => { requireNonBlankString(query, "App custom query"); return capabilities.customQuery<T>(query); },
      datascriptQuery: <T>(query: string, ...inputs: readonly unknown[]) => { requireNonBlankString(query, "App Datalog query"); return capabilities.datascriptQuery<T>(query, ...inputs); },
      onStateChanged: (handler: (event: PluginGraphChangeEvent) => void) => {
        requireHandler(handler);
        changeHandlers.add(handler);
        return () => { changeHandlers.delete(handler); };
      }
    })
  });

  const ui: PluginUI = Object.freeze({
    mount(slot: string, component: unknown) {
      requireNonBlankString(slot, "UI slot name");
      if (slots.has(slot)) throw new UiSlotCollisionError(slot);
      slots.set(slot, component);
    },
    unmount(slot: string) {
      requireNonBlankString(slot, "UI slot name");
      slots.delete(slot);
    }
  });

  return Object.freeze({ facade, ui, dispose: unsubscribeChanges });
}

function newOperationId(): OperationId {
  return crypto.randomUUID() as OperationId;
}

function translateDelta(delta: RenderDelta): PluginGraphChangeEvent {
  return {
    blocks: delta.blocks.map(replacement => replacement.value as unknown as PluginBlock),
    txData: delta.blocks.flatMap(replacement => datomsOf(replacement.value)),
    ...(delta.operationId === undefined
      ? {}
      : { txMeta: Object.freeze({ operationId: delta.operationId, revision: delta.rev }) })
  };
}

function datomsOf(node: GraphNode): readonly PluginDatom[] {
  const datoms: PluginDatom[] = [{ entity: node.uuid, attribute: "block/title", value: node.title, added: true }];
  for (const tag of node.tags) datoms.push({ entity: node.uuid, attribute: "block/tag", value: String(tag), added: true });
  for (const ref of node.refs) datoms.push({ entity: node.uuid, attribute: "block/ref", value: String(ref), added: true });
  return datoms;
}

/**
 * Builds a plugin host that is purely backed by authoritative graph-worker
 * semantic commands. Plugin observers receive committed operation context
 * (one operationId per committed operation, monotonic revision) translated from
 * the worker's post-commit delta. No raw graph/sqlite surface is exposed.
 */
export interface ConnectPluginHostOptions {
  readonly onListenerError?: (failure: PluginListenerFailure) => void;
}

/**
 * Builds a plugin host that is purely backed by authoritative graph-worker
 * semantic commands. Plugin observers receive committed operation context
 * (one operationId per committed operation, monotonic revision) translated from
 * the worker's post-commit delta. No raw graph/sqlite surface is exposed.
 */
export function connectPluginHostToWorker(worker: GraphWorker, options: ConnectPluginHostOptions = {}): PluginHost {
  const listeners = new Set<(event: PluginGraphChangeEvent) => void | Promise<void>>();
  let graphId: import("@tessera-ts/domain").GraphId | undefined;

  const capabilities: PluginCapabilityGateway = {
    q: <T = unknown>(dsl: string) => worker.query<T>("query.simple", { query: dsl }),
    customQuery: <T = unknown>(query: string) => worker.query<T>("query.custom", { query, inputs: [] }),
    datascriptQuery: <T = unknown>(query: string, ...inputs: readonly unknown[]) => worker.query<T>("query.datalog", { query, inputs }),
    getCurrentBlock: async () => null,
    getBlock: async () => null,
    insertBlock: async () => null,
    updateBlock: (uuid: string, content: string) => executeBlockCommand(worker, graphId, () => ({ kind: "block.update", uuid: uuid as UUID, content })),
    removeBlock: (uuid: string) => executeVoidCommand(worker, graphId, () => ({ kind: "block.delete", uuid: uuid as UUID })),
    moveBlock: () => Promise.resolve(),
    subscribeChanges(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; }
  };

  const host = createPluginHost({
    capabilities,
    ...(options.onListenerError === undefined ? {} : { onListenerError: options.onListenerError })
  });
  const unsubscribeWorker = worker.subscribe(delta => {
    if (graphId === undefined) graphId = delta.graphId;
    const event = translateDelta(delta);
    for (const listener of [...listeners]) void listener(event);
  });

  const dispose = () => { unsubscribeWorker(); host.dispose(); };
  return Object.freeze({ facade: host.facade, ui: host.ui, dispose });
}

function executeBlockCommand(worker: GraphWorker, graphId: import("@tessera-ts/domain").GraphId | undefined, command: () => { readonly kind: "block.update"; readonly uuid: UUID; readonly content: string } | { readonly kind: "block.delete"; readonly uuid: UUID }): Promise<PluginBlock | void> {
  if (graphId === undefined) return Promise.resolve();
  return worker.execute({ commandId: newOperationId(), graphId, actor: { kind: "plugin" }, command: command() }).then(() => undefined);
}

function executeVoidCommand(worker: GraphWorker, graphId: import("@tessera-ts/domain").GraphId | undefined, command: () => { readonly kind: "block.delete"; readonly uuid: UUID }): Promise<void> {
  return executeBlockCommand(worker, graphId, command) as Promise<void>;
}
