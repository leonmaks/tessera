import { expect, chromium, _electron as electron } from '@playwright/test';
import type { Page, Route, Browser, ElectronApplication, Dialog } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer, type ViteDevServer } from 'vite';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { editorReplySchema, parseWorkspaceProjection, plainTextToDocument } from '@tessera-ts/domain';
import type { EditorSnapshot, WorkspaceRequest, WorkspaceProjection } from '@tessera-ts/domain';

export const D = '2031-03-19';
export const id = randomUUID;
export const object = (raw: unknown): Record<string, unknown> => {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Expected observable object');
  return raw as Record<string, unknown>;
};
export const objects = (raw: unknown): Record<string, unknown>[] => {
  if (!Array.isArray(raw)) throw new Error('Expected observable rows'); return raw.map(object);
};
export function captureCommand(kind: 'note' | 'meeting' | 'task' = 'note', projects: string[] = []): {
  kind: 'event.create'; uuid: string; eventKind: 'note' | 'meeting' | 'task'; recordingDate: string;
  notesRoot: string; body: string; projects: string[]; minutesRoot?: string; minutesBody?: string;
} {
  return { kind: 'event.create', uuid: id(), eventKind: kind, recordingDate: D, notesRoot: id(), body: id(), projects,
    ...(kind === 'meeting' ? { minutesRoot: id(), minutesBody: id() } : {}) };
}
type Transport = (payload: unknown) => Promise<unknown>;
/** Test driver sends semantic intents only; no graph facts, SQL or UI-side graph authority. */
export class ProjectJournalDriver {
  constructor(readonly page: Page, private readonly transport?: Transport) {}
  async call(payload: unknown): Promise<unknown> {
    if (this.transport) return this.transport(payload);
    if (this.page.url().startsWith('tessera://')) return this.page.evaluate(async payload => {
      const response = await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      const raw: unknown = await response.json();
      if (!response.ok) throw new Error(JSON.stringify(raw)); return raw;
    }, payload);
    const response = await this.page.request.post('/local/editor', { data: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
    const value: unknown = await response.json();
    if (!response.ok()) throw new Error(String(object(value).error)); return value;
  }
  async snapshot(): Promise<EditorSnapshot> { return editorReplySchema.parse(await this.call(null)).snapshot; }
  async identity() { return parseWorkspaceProjection(await this.call({ kind: 'query', name: 'workspace.identity', input: {} })); }
  async query(name: string, input: Record<string, unknown> = {}) {
    return parseWorkspaceProjection(await this.call({ kind: 'query', name, input: { graphId: (await this.identity()).graphId, ...input } }));
  }
  async request(command: Record<string, unknown>, operationId = id(), revision?: number) {
    const frame = await this.identity();
    return { kind: 'workspace.command', protocolVersion: 1, graphId: frame.graphId, operationId,
      expectedRevision: revision ?? frame.revision, command };
  }
  async semantic(command: Record<string, unknown>, operationId = id()) { return object(await this.call(await this.request(command, operationId))); }
  async legacy(command: Record<string, unknown>) {
    return editorReplySchema.parse(await this.call({ operationId: id(), revision: (await this.snapshot()).revision, command }));
  }
  async project(name: string, nodeKind: 'project' | 'initiative' | 'group' = 'project', parent?: string) {
    const uuid = id(); await this.semantic({ kind: 'project.create', uuid, name, nodeKind, ...(parent ? { parent } : {}) }); return uuid;
  }
  async capture(kind: 'note' | 'meeting' | 'task' = 'note', projects: string[] = [], text = 'Общие заметки') {
    const command = captureCommand(kind, projects); await this.semantic(command);
    await this.legacy({ kind: 'block.content.set', uuid: command.body, document: plainTextToDocument(text) }); return command;
  }
  async event(uuid: string) {
    const frame = await this.query('workspace.event', { uuid });
    if (!('event' in frame)) throw new Error('Event absent'); return frame.event;
  }
  async journal(scope: Record<string, unknown> = { kind: 'all' }, extra: Record<string, unknown> = {}) {
    const frame = await this.query('workspace.journal', { scope, from: D, to: '2031-03-25', ...extra });
    if (!('rows' in frame)) throw new Error('Journal absent'); return frame;
  }
  async go(path: string) {
    await this.page.goto(path.startsWith('/') && this.page.url().startsWith('tessera://') ? `tessera://app${path}` : path);
    await expect(this.page.locator('.topbar')).toBeVisible();
  }
  async follow(path: string) {
    // A real native anchor, including the application's delegated save-before-transition.
    await this.page.locator(`a[href="${path}"]`).first().click(); await expect(this.page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  }
  card(uuid: string) { return this.page.locator(`[data-event="${uuid}"]`); }
  row(uuid: string) { return this.page.locator(`main [data-event-row="${uuid}"]`); }
  body(uuid: string) { return this.page.locator(`[data-block="${uuid}"]`); }
  async edit(uuid: string, text: string) {
    const surface = this.body(uuid); await surface.click();
    const editor = this.page.locator(`[data-block="${uuid}"][contenteditable="true"]`);
    await expect(editor).toBeFocused(); await editor.fill(text); return editor;
  }
  async save(uuid: string, text: string) {
    const editor = await this.edit(uuid, text); await editor.press('Control+Enter');
    await expect.poll(async () => (await this.snapshot()).blocks.find(b => b.uuid === uuid)?.content).toBe(text);
  }
  async quick(kind: 'note' | 'meeting' | 'task' = 'note', text?: string) {
    const button = this.page.getByRole('button', { name: { note: 'Новая заметка', meeting: 'Новая встреча', task: 'Новая задача' }[kind], exact: true });
    await expect(button).toBeVisible(); await button.click();
    const editor = this.page.getByRole('textbox', { name: 'Rich текст блока', exact: true }); await expect(editor).toBeFocused();
    const uuid = await editor.getAttribute('data-block'); expect(uuid).toMatch(/^[0-9a-f-]{36}$/);
    if (text !== undefined) await editor.fill(text); return { editor, body: uuid! };
  }
  async readyEvent(body: string, text: string) {
    await expect.poll(async () => (await this.snapshot()).blocks.find(b => b.uuid === body)?.content).toBe(text);
    const block = (await this.snapshot()).blocks.find(b => b.uuid === body)!;
    return { uuid: block.page, body };
  }
}

/** App fetch passes through the real file-backed runtime; response gating is explicitly a test adapter. */
export async function holdRequest(page: Page, predicate: (payload: Record<string, unknown>) => boolean, afterCommit = false) {
  let release!: () => void; const gate = new Promise<void>(done => { release = done; }); let entered = false;
  const callback = async (route: Route) => {
    const raw: unknown = route.request().postDataJSON();
    if (!entered && raw && typeof raw === 'object' && predicate(object(raw))) {
      entered = true;
      if (afterCommit) { const response = await route.fetch(); await gate; await route.fulfill({ response }); return; }
      await gate;
    }
    await route.fallback();
  };
  await page.route('**/local/editor', callback);
  return { entered: () => entered, release, dispose: async () => { release(); await page.unroute('**/local/editor', callback); } };
}
export async function unavailableProjects(page: Page) {
  await page.route('**/local/editor', async route => {
    const raw: unknown = route.request().postDataJSON();
    if (raw && typeof raw === 'object' && 'kind' in raw && raw.kind === 'query' && 'name' in raw && String(raw.name).startsWith('workspace.')) {
      await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'UNKNOWN_QUERY unsupported graph capability' }) });
    } else await route.fallback();
  });
}

/** Only deliberate reload of already persisted recovery input accepts the retained unload prompt. */
export async function recoveryReload(page: Page) {
  const before = await page.evaluate(() => performance.timeOrigin);
  const accept = (dialog: Dialog) => { expect(dialog.type()).toBe('beforeunload'); void dialog.accept(); };
  page.once('dialog', accept);
  try {
    await page.reload(); await expect(page.locator('.topbar')).toBeVisible();
    expect(await page.evaluate(() => performance.timeOrigin)).not.toBe(before);
  } finally { page.off('dialog', accept); }
}

export async function projectContext(page: Page, project: string, graphId: string) {
  const navigator = page.locator(`.sidebar [data-project-scope="${project}"]`).first();
  const main = page.locator(`main [data-project-journal="${project}"]`).first();
  await expect(navigator).toBeVisible(); await expect(main).toBeVisible();
  const frame = async (locator: ReturnType<Page['locator']>) => {
    const graph = await locator.getAttribute('data-graph-id'); const revision = await locator.getAttribute('data-revision'); const generation = await locator.getAttribute('data-generation');
    expect(graph).toBe(graphId); expect(revision).toMatch(/^\d+$/); expect(generation).toMatch(/^\d+$/);
    return { graph, revision, generation };
  };
  const left = await frame(navigator); expect(await frame(main)).toEqual(left); return left;
}

let bddServer: ViteDevServer | undefined; let bddBrowser: Browser | undefined;
export async function openProjectJournalBdd() {
  if (!bddServer) {
    bddServer = await createServer({ configFile: false, root: resolve('apps/web'),
      resolve: { alias: { '@tessera-ts/editor-ui': resolve('packages/editor-ui/src/index.ts'),
        '@tessera-ts/domain': resolve('packages/domain/src/index.ts'), '@tessera-ts/graph-client': resolve('packages/graph-client/src/index.ts') } },
      server: { host: '127.0.0.1', port: 0, fs: { allow: [resolve('.')] } } });
    await bddServer.listen();
  }
  bddBrowser ??= await chromium.launch({ channel: 'msedge' });
  const baseURL = bddServer.resolvedUrls?.local[0]; if (!baseURL) throw new Error('BDD Vite has no listening URL');
  const context = await bddBrowser.newContext({ baseURL }); const page = await context.newPage();
  const path = join(mkdtempSync(join(tmpdir(), 'tessera-pj-ui-bdd-')), 'graph.sqlite');
  let runtime = createEditorRuntime(path); let paused = false;
  const transport: Transport = async payload => {
    if (payload === null) return { snapshot: await runtime.read() };
    const raw = object(payload);
    if (raw.kind === 'query') return runtime.query(String(raw.name), raw.input);
    return runtime.execute(payload);
  };
  await page.route('**/local/editor', async route => {
    try { await route.fulfill({ contentType: 'application/json', body: JSON.stringify(await transport(route.request().postDataJSON())) }); }
    catch (error) { await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: String(error) }) }); }
  });
  const driver = new ProjectJournalDriver(page, transport); await driver.identity();
  return { page, driver, path, get runtime() { return runtime; },
    async pause() { if (!paused) { await runtime.close(); paused = true; } },
    async restart() { if (!paused) await runtime.close(); runtime = createEditorRuntime(path); paused = false; await driver.identity(); },
    async close() { await context.close(); if (!paused) { await runtime.close(); paused = true; } },
    async desktop(): Promise<{ app: ElectronApplication; driver: ProjectJournalDriver }> {
      // Close the seeded owner before Electron takes the same file. No concurrent DB authority.
      if (!paused) { await runtime.close(); paused = true; }
      const app = await electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: {
        ...process.env, TESSERA_GRAPH_PATH: path, TESSERA_USER_DATA: mkdtempSync(join(tmpdir(), 'tessera-pj-electron-bdd-')),
      } });
      const window = await app.firstWindow(); await expect(window.locator('.topbar')).toBeVisible();
      return { app, driver: new ProjectJournalDriver(window) };
    },
  };
}
export async function closeProjectJournalBdd() { await bddBrowser?.close(); await bddServer?.close(); bddBrowser = undefined; bddServer = undefined; }
export type ProjectJournalBdd = Awaited<ReturnType<typeof openProjectJournalBdd>>;
export type EventSeed = ReturnType<typeof captureCommand>;
export type Frame = WorkspaceProjection;
export type Pending = WorkspaceRequest;
