# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: project-routes.spec.ts >> removed project preserves held capture text and its intent as read-only recovery input
- Location: tests\e2e\project-routes.spec.ts:4:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: page.unroute: Target page, context or browser has been closed
```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - button "Показать/скрыть левый сайдбар" [expanded] [ref=e6] [cursor=pointer]
      - button "Назад" [ref=e9] [cursor=pointer]
      - button "Вперёд" [ref=e12] [cursor=pointer]
      - button "Поиск на панели" [ref=e15] [cursor=pointer]
    - status [ref=e19]: Сохранение…
    - generic [ref=e20]:
      - button "Ещё" [ref=e22] [cursor=pointer]
      - button "Показать/скрыть правый сайдбар" [disabled] [ref=e27]
  - generic [ref=e30]:
    - navigation "Разделы" [ref=e31]:
      - link "Журнал" [ref=e33] [cursor=pointer]:
        - /url: /journal
      - link "Проекты" [ref=e38] [cursor=pointer]:
        - /url: /projects/5fadba4b-2f0a-4713-af63-4ae71b98557b/journal
      - link "База знаний" [ref=e42] [cursor=pointer]:
        - /url: /knowledge
    - complementary [ref=e45]:
      - generic [ref=e47]:
        - link "▧ Tessera" [ref=e48] [cursor=pointer]:
          - /url: /journal
          - generic [ref=e49]: ▧
          - text: Tessera
        - generic [ref=e50]:
          - text: ⌕
          - textbox "Поиск" [ref=e51]:
            - /placeholder: Найти страницу или текст…
        - navigation "Дерево проектов" [ref=e52]:
          - link "Проекты" [ref=e53] [cursor=pointer]:
            - /url: /projects
          - list
    - separator "Изменить ширину боковой панели" [ref=e54]
    - main [ref=e55]:
      - alert [ref=e56]:
        - generic [ref=e57]: PROJECT_NOT_FOUND
        - button "Повторить сохранение" [ref=e58] [cursor=pointer]
      - generic [ref=e60]:
        - heading "Адрес не найден" [level=1] [ref=e61]
        - paragraph [ref=e62]: Проект или инициатива для этого журнала не найдены.
        - link "Открыть проекты" [ref=e63] [cursor=pointer]:
          - /url: /projects
        - generic [ref=e64]:
          - text: Черновик
          - textbox "Текст черновика недоступного журнала" [ref=e65]: Сохранить при исчезновении проекта
        - textbox "Создание недоступного журнала" [ref=e66]: "{\"kind\":\"event.create\",\"uuid\":\"9dd6272b-69ff-41c6-ac75-bbb792f24863\",\"eventKind\":\"note\",\"recordingDate\":\"2026-10-15\",\"projects\":[\"5fadba4b-2f0a-4713-af63-4ae71b98557b\"],\"notesRoot\":\"6cd59e7c-abf0-4d09-9fa3-9d9b4c9f4dbd\",\"body\":\"d38c850f-8df8-441d-841a-4ae01bc01920\"}"
```

# Test source

```ts
  19  |   if (!Array.isArray(raw)) throw new Error('Expected observable rows'); return raw.map(object);
  20  | };
  21  | export function captureCommand(kind: 'note' | 'meeting' | 'task' = 'note', projects: string[] = []): {
  22  |   kind: 'event.create'; uuid: string; eventKind: 'note' | 'meeting' | 'task'; recordingDate: string;
  23  |   notesRoot: string; body: string; projects: string[]; minutesRoot?: string; minutesBody?: string;
  24  | } {
  25  |   return { kind: 'event.create', uuid: id(), eventKind: kind, recordingDate: D, notesRoot: id(), body: id(), projects,
  26  |     ...(kind === 'meeting' ? { minutesRoot: id(), minutesBody: id() } : {}) };
  27  | }
  28  | type Transport = (payload: unknown) => Promise<unknown>;
  29  | /** Test driver sends semantic intents only; no graph facts, SQL or UI-side graph authority. */
  30  | export class ProjectJournalDriver {
  31  |   constructor(readonly page: Page, private readonly transport?: Transport) {}
  32  |   async call(payload: unknown): Promise<unknown> {
  33  |     if (this.transport) return this.transport(payload);
  34  |     if (this.page.url().startsWith('tessera://')) return this.page.evaluate(async payload => {
  35  |       const response = await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
  36  |       const raw: unknown = await response.json();
  37  |       if (!response.ok) throw new Error(JSON.stringify(raw)); return raw;
  38  |     }, payload);
  39  |     const response = await this.page.request.post('/local/editor', { data: JSON.stringify(payload), headers: { 'Content-Type': 'application/json' } });
  40  |     const value: unknown = await response.json();
  41  |     if (!response.ok()) throw new Error(String(object(value).error)); return value;
  42  |   }
  43  |   async snapshot(): Promise<EditorSnapshot> { return editorReplySchema.parse(await this.call(null)).snapshot; }
  44  |   async identity() { return parseWorkspaceProjection(await this.call({ kind: 'query', name: 'workspace.identity', input: {} })); }
  45  |   async query(name: string, input: Record<string, unknown> = {}) {
  46  |     return parseWorkspaceProjection(await this.call({ kind: 'query', name, input: { graphId: (await this.identity()).graphId, ...input } }));
  47  |   }
  48  |   async request(command: Record<string, unknown>, operationId = id(), revision?: number) {
  49  |     const frame = await this.identity();
  50  |     return { kind: 'workspace.command', protocolVersion: 1, graphId: frame.graphId, operationId,
  51  |       expectedRevision: revision ?? frame.revision, command };
  52  |   }
  53  |   async semantic(command: Record<string, unknown>, operationId = id()) { return object(await this.call(await this.request(command, operationId))); }
  54  |   async legacy(command: Record<string, unknown>) {
  55  |     return editorReplySchema.parse(await this.call({ operationId: id(), revision: (await this.snapshot()).revision, command }));
  56  |   }
  57  |   async project(name: string, nodeKind: 'project' | 'initiative' | 'group' = 'project', parent?: string) {
  58  |     const uuid = id(); await this.semantic({ kind: 'project.create', uuid, name, nodeKind, ...(parent ? { parent } : {}) }); return uuid;
  59  |   }
  60  |   async capture(kind: 'note' | 'meeting' | 'task' = 'note', projects: string[] = [], text = 'Общие заметки') {
  61  |     const command = captureCommand(kind, projects); await this.semantic(command);
  62  |     await this.legacy({ kind: 'block.content.set', uuid: command.body, document: plainTextToDocument(text) }); return command;
  63  |   }
  64  |   async event(uuid: string) {
  65  |     const frame = await this.query('workspace.event', { uuid });
  66  |     if (!('event' in frame)) throw new Error('Event absent'); return frame.event;
  67  |   }
  68  |   async journal(scope: Record<string, unknown> = { kind: 'all' }, extra: Record<string, unknown> = {}) {
  69  |     const frame = await this.query('workspace.journal', { scope, from: D, to: '2031-03-25', ...extra });
  70  |     if (!('rows' in frame)) throw new Error('Journal absent'); return frame;
  71  |   }
  72  |   async go(path: string) {
  73  |     await this.page.goto(path.startsWith('/') && this.page.url().startsWith('tessera://') ? `tessera://app${path}` : path);
  74  |     await expect(this.page.locator('.topbar')).toBeVisible();
  75  |   }
  76  |   async follow(path: string) {
  77  |     // A real native anchor, including the application's delegated save-before-transition.
  78  |     await this.page.locator(`a[href="${path}"]`).first().click(); await expect(this.page).toHaveURL(new RegExp(`${path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
  79  |   }
  80  |   card(uuid: string) { return this.page.locator(`[data-event="${uuid}"]`); }
  81  |   row(uuid: string) { return this.page.locator(`main [data-event-row="${uuid}"]`); }
  82  |   body(uuid: string) { return this.page.locator(`[data-block="${uuid}"]`); }
  83  |   async edit(uuid: string, text: string) {
  84  |     const surface = this.body(uuid); await surface.click();
  85  |     const editor = this.page.locator(`[data-block="${uuid}"][contenteditable="true"]`);
  86  |     await expect(editor).toBeFocused(); await editor.fill(text); return editor;
  87  |   }
  88  |   async save(uuid: string, text: string) {
  89  |     const editor = await this.edit(uuid, text); await editor.press('Control+Enter');
  90  |     await expect.poll(async () => (await this.snapshot()).blocks.find(b => b.uuid === uuid)?.content).toBe(text);
  91  |   }
  92  |   async quick(kind: 'note' | 'meeting' | 'task' = 'note', text?: string) {
  93  |     const button = this.page.getByRole('button', { name: { note: 'Новая заметка', meeting: 'Новая встреча', task: 'Новая задача' }[kind], exact: true });
  94  |     await expect(button).toBeVisible(); await button.click();
  95  |     const editor = this.page.getByRole('textbox', { name: 'Rich текст блока', exact: true }); await expect(editor).toBeFocused();
  96  |     const uuid = await editor.getAttribute('data-block'); expect(uuid).toMatch(/^[0-9a-f-]{36}$/);
  97  |     if (text !== undefined) await editor.fill(text); return { editor, body: uuid! };
  98  |   }
  99  |   async readyEvent(body: string, text: string) {
  100 |     await expect.poll(async () => (await this.snapshot()).blocks.find(b => b.uuid === body)?.content).toBe(text);
  101 |     const block = (await this.snapshot()).blocks.find(b => b.uuid === body)!;
  102 |     return { uuid: block.page, body };
  103 |   }
  104 | }
  105 | 
  106 | /** App fetch passes through the real file-backed runtime; response gating is explicitly a test adapter. */
  107 | export async function holdRequest(page: Page, predicate: (payload: Record<string, unknown>) => boolean, afterCommit = false) {
  108 |   let release!: () => void; const gate = new Promise<void>(done => { release = done; }); let entered = false;
  109 |   const callback = async (route: Route) => {
  110 |     const raw: unknown = route.request().postDataJSON();
  111 |     if (!entered && raw && typeof raw === 'object' && predicate(object(raw))) {
  112 |       entered = true;
  113 |       if (afterCommit) { const response = await route.fetch(); await gate; await route.fulfill({ response }); return; }
  114 |       await gate;
  115 |     }
  116 |     await route.fallback();
  117 |   };
  118 |   await page.route('**/local/editor', callback);
> 119 |   return { entered: () => entered, release, dispose: async () => { release(); await page.unroute('**/local/editor', callback); } };
      |                                                                                          ^ Error: page.unroute: Target page, context or browser has been closed
  120 | }
  121 | export async function unavailableProjects(page: Page) {
  122 |   await page.route('**/local/editor', async route => {
  123 |     const raw: unknown = route.request().postDataJSON();
  124 |     if (raw && typeof raw === 'object' && 'kind' in raw && raw.kind === 'query' && 'name' in raw && String(raw.name).startsWith('workspace.')) {
  125 |       await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: 'UNKNOWN_QUERY unsupported graph capability' }) });
  126 |     } else await route.fallback();
  127 |   });
  128 | }
  129 | 
  130 | /** Only deliberate reload of already persisted recovery input accepts the retained unload prompt. */
  131 | export async function recoveryReload(page: Page) {
  132 |   const before = await page.evaluate(() => performance.timeOrigin);
  133 |   const accept = (dialog: Dialog) => { expect(dialog.type()).toBe('beforeunload'); void dialog.accept(); };
  134 |   page.once('dialog', accept);
  135 |   try {
  136 |     await page.reload(); await expect(page.locator('.topbar')).toBeVisible();
  137 |     expect(await page.evaluate(() => performance.timeOrigin)).not.toBe(before);
  138 |   } finally { page.off('dialog', accept); }
  139 | }
  140 | 
  141 | export async function projectContext(page: Page, project: string, graphId: string) {
  142 |   const navigator = page.locator(`.sidebar [data-project-scope="${project}"]`).first();
  143 |   const main = page.locator(`main [data-project-journal="${project}"]`).first();
  144 |   await expect(navigator).toBeVisible(); await expect(main).toBeVisible();
  145 |   const frame = async (locator: ReturnType<Page['locator']>) => {
  146 |     const graph = await locator.getAttribute('data-graph-id'); const revision = await locator.getAttribute('data-revision'); const generation = await locator.getAttribute('data-generation');
  147 |     expect(graph).toBe(graphId); expect(revision).toMatch(/^\d+$/); expect(generation).toMatch(/^\d+$/);
  148 |     return { graph, revision, generation };
  149 |   };
  150 |   const left = await frame(navigator); expect(await frame(main)).toEqual(left); return left;
  151 | }
  152 | 
  153 | let bddServer: ViteDevServer | undefined; let bddBrowser: Browser | undefined;
  154 | export async function openProjectJournalBdd() {
  155 |   if (!bddServer) {
  156 |     bddServer = await createServer({ configFile: false, root: resolve('apps/web'),
  157 |       resolve: { alias: { '@tessera-ts/editor-ui': resolve('packages/editor-ui/src/index.ts'),
  158 |         '@tessera-ts/domain': resolve('packages/domain/src/index.ts'), '@tessera-ts/graph-client': resolve('packages/graph-client/src/index.ts') } },
  159 |       server: { host: '127.0.0.1', port: 0, fs: { allow: [resolve('.')] } } });
  160 |     await bddServer.listen();
  161 |   }
  162 |   bddBrowser ??= await chromium.launch({ channel: 'msedge' });
  163 |   const baseURL = bddServer.resolvedUrls?.local[0]; if (!baseURL) throw new Error('BDD Vite has no listening URL');
  164 |   const context = await bddBrowser.newContext({ baseURL }); const page = await context.newPage();
  165 |   const path = join(mkdtempSync(join(tmpdir(), 'tessera-pj-ui-bdd-')), 'graph.sqlite');
  166 |   let runtime = createEditorRuntime(path); let paused = false;
  167 |   const transport: Transport = async payload => {
  168 |     if (payload === null) return { snapshot: await runtime.read() };
  169 |     const raw = object(payload);
  170 |     if (raw.kind === 'query') return runtime.query(String(raw.name), raw.input);
  171 |     return runtime.execute(payload);
  172 |   };
  173 |   await page.route('**/local/editor', async route => {
  174 |     try { await route.fulfill({ contentType: 'application/json', body: JSON.stringify(await transport(route.request().postDataJSON())) }); }
  175 |     catch (error) { await route.fulfill({ status: 400, contentType: 'application/json', body: JSON.stringify({ error: String(error) }) }); }
  176 |   });
  177 |   const driver = new ProjectJournalDriver(page, transport); await driver.identity();
  178 |   return { page, driver, path, get runtime() { return runtime; },
  179 |     async pause() { if (!paused) { await runtime.close(); paused = true; } },
  180 |     async restart() { if (!paused) await runtime.close(); runtime = createEditorRuntime(path); paused = false; await driver.identity(); },
  181 |     async close() { await context.close(); if (!paused) { await runtime.close(); paused = true; } },
  182 |     async desktop(): Promise<{ app: ElectronApplication; driver: ProjectJournalDriver }> {
  183 |       // Close the seeded owner before Electron takes the same file. No concurrent DB authority.
  184 |       if (!paused) { await runtime.close(); paused = true; }
  185 |       const app = await electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: {
  186 |         ...process.env, TESSERA_GRAPH_PATH: path, TESSERA_USER_DATA: mkdtempSync(join(tmpdir(), 'tessera-pj-electron-bdd-')),
  187 |       } });
  188 |       const window = await app.firstWindow(); await expect(window.locator('.topbar')).toBeVisible();
  189 |       return { app, driver: new ProjectJournalDriver(window) };
  190 |     },
  191 |   };
  192 | }
  193 | export async function closeProjectJournalBdd() { await bddBrowser?.close(); await bddServer?.close(); bddBrowser = undefined; bddServer = undefined; }
  194 | export type ProjectJournalBdd = Awaited<ReturnType<typeof openProjectJournalBdd>>;
  195 | export type EventSeed = ReturnType<typeof captureCommand>;
  196 | export type Frame = WorkspaceProjection;
  197 | export type Pending = WorkspaceRequest;
  198 | 
```