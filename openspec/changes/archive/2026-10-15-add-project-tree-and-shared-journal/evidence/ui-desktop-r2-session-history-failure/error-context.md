# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: project-journals.spec.ts >> PJ37 Electron literal project/event routes retain canonical UUIDs through reload and restart
- Location: tests\desktop\project-journals.spec.ts:24:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 1

@@ -87,11 +87,11 @@
        "parent": "97b70569-b95b-424b-87f6-b1aee429275c",
        "uuid": "ad639d5a-0019-4808-a433-53acbc82c11a",
      },
    ],
    "canRedo": false,
-   "canUndo": true,
+   "canUndo": false,
    "pages": Array [
      Object {
        "content": "Desktop Project",
        "kind": "page",
        "uuid": "a8dac145-1a96-43af-aa8c-c7692702ed39",
```

# Test source

```ts
  1  | import { test, expect, _electron as electron } from '@playwright/test';
  2  | import { mkdtempSync } from 'node:fs';
  3  | import { tmpdir } from 'node:os';
  4  | import { join, resolve } from 'node:path';
  5  | import { ProjectJournalDriver } from '../support/project-journal-ui.js';
  6  | async function launchReadyProjectDesktop(profile:string) {
  7  |   const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});
  8  |   const page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();return app;
  9  | }
  10 | 
  11 | 
  12 | test('Electron close waits for held metadata acknowledgement and restart retains the same event and notes',async()=>{
  13 |   const profile=mkdtempSync(join(tmpdir(),'tessera-metadata-close-'));const launch=()=>launchReadyProjectDesktop(profile);let app=await launch();
  14 |   try{let page=await app.firstWindow();let d=new ProjectJournalDriver(page);await d.go('tessera://app/journal');const e=await d.capture('note',[],'Неизменные заметки');await d.go(`tessera://app/events/${e.uuid}`);
  15 |     await page.evaluate(()=>{const original=window.fetch.bind(window);let held=false;let release!:()=>void;const gate=new Promise<void>(done=>{release=done;});Reflect.set(window,'__releaseMetadata',release);window.fetch=async(input,init)=>{const raw:unknown=JSON.parse(String(init?.body??'null'));if(!held&&raw&&typeof raw==='object'&&'kind'in raw&&raw.kind==='workspace.command'&&'command'in raw&&raw.command&&typeof raw.command==='object'&&'kind'in raw.command&&raw.command.kind==='event.rename'){held=true;Reflect.set(window,'__heldMetadata',raw);await gate;}return original(input,init);};});
  16 |     await page.getByRole('textbox',{name:'Название события',exact:true}).fill('Метаданные перед закрытием');await expect.poll(()=>page.evaluate(()=>Reflect.get(window,'__heldMetadata')!==undefined)).toBe(true);
  17 |     const closed=app.waitForEvent('close');await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]!.close());await expect.poll(()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0]?.isEnabled())).toBe(false);expect(page.isClosed()).toBe(false);
  18 |     await page.evaluate(()=>{const release=Reflect.get(window,'__releaseMetadata');if(typeof release!=='function')throw new Error('No metadata release');release();});await closed;
  19 |     app=await launch();page=await app.firstWindow();d=new ProjectJournalDriver(page);await d.go(`tessera://app/events/${e.uuid}`);await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue('Метаданные перед закрытием');
  20 |     expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Неизменные заметки');expect((await d.snapshot()).pages.filter(page=>page.uuid===e.uuid)).toHaveLength(1);
  21 |   }finally{try{await app.evaluate(({app})=>app.exit());}catch{/* closed */}}
  22 | });
  23 | 
  24 | test('PJ37 Electron literal project/event routes retain canonical UUIDs through reload and restart', async () => {
  25 |   const profile = mkdtempSync(join(tmpdir(), 'tessera-project-desktop-'));
  26 |   const launch = () => launchReadyProjectDesktop(profile);
  27 |   let app = await launch();
  28 |   try {
  29 |     let page = await app.firstWindow(); let d = new ProjectJournalDriver(page); await d.go('tessera://app/projects');
  30 |     const p = await d.project('Desktop Project'); const e = await d.capture('meeting', [p], 'Общий desktop текст');
  31 |     for (const path of [`/projects/${p}`, `/projects/${p}/journal`, `/projects/${p}/journal/${e.uuid}`, `/events/${e.uuid}`]) {
  32 |       await d.go(`tessera://app${path}`); await page.reload(); await expect(page.locator('main')).not.toContainText('Адрес не найден');
  33 |       if (path === `/projects/${p}`) await expect(page.locator(`main [data-project-overview="${p}"]`)).toBeVisible();
  34 |       else if (path === `/projects/${p}/journal`) { await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await expect(d.row(e.uuid)).toBeVisible(); }
  35 |       else { await expect(d.card(e.uuid)).toBeVisible(); await expect(d.body(e.body)).toHaveText('Общий desktop текст'); }
  36 |     }
  37 |     const before = await d.snapshot(); await app.close(); app = await launch(); page = await app.firstWindow(); d = new ProjectJournalDriver(page);
> 38 |     await d.go(`tessera://app/events/${e.uuid}`); await expect(d.body(e.body)).toHaveText('Общий desktop текст'); expect(await d.snapshot()).toEqual(before);
     |                                                                                                                                              ^ Error: expect(received).toEqual(expected) // deep equality
  39 |   } finally { try { await app.evaluate(({ app }) => app.exit()); } catch { /* closed */ } }
  40 | });
  41 | 
  42 | test('PJ16/33 Electron close drains pending capture and restores latest text', async () => {
  43 |   const profile = mkdtempSync(join(tmpdir(), 'tessera-project-close-'));
  44 |   const launch = () => launchReadyProjectDesktop(profile);
  45 |   let app = await launch();
  46 |   try {
  47 |     let page = await app.firstWindow(); let d = new ProjectJournalDriver(page); await d.go('tessera://app/journal');
  48 |     await page.evaluate(() => {
  49 |       const original = window.fetch.bind(window); let held = false; let release!: () => void;
  50 |       const gate = new Promise<void>(done => { release = done; }); Reflect.set(window, '__pjReleaseCapture', release);
  51 |       window.fetch = async (input, init) => {
  52 |         const raw: unknown = JSON.parse(String(init?.body ?? 'null'));
  53 |         if (!held && raw && typeof raw === 'object' && 'kind' in raw && raw.kind === 'workspace.command'
  54 |           && 'command' in raw && raw.command && typeof raw.command === 'object' && 'kind' in raw.command && raw.command.kind === 'event.create') {
  55 |           held = true; Reflect.set(window, '__pjHeldCapture', raw); await gate;
  56 |         }
  57 |         return original(input, init);
  58 |       };
  59 |     });
  60 |     const capture = await d.quick('note', 'Ранний текст');
  61 |     await expect.poll(() => page.evaluate(() => Reflect.get(window, '__pjHeldCapture') !== undefined)).toBe(true);
  62 |     await capture.editor.fill('Последняя буква!');
  63 |     const closing = app.waitForEvent('close');
  64 |     await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.close());
  65 |     await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]?.isEnabled())).toBe(false);
  66 |     expect(page.isClosed()).toBe(false); expect(app.windows()).toHaveLength(1);
  67 |     await expect(capture.editor).toContainText('Последняя буква!');
  68 |     await page.evaluate(() => { const release = Reflect.get(window, '__pjReleaseCapture'); if (typeof release !== 'function') throw new Error('Missing held request'); release(); });
  69 |     await closing; app = await launch(); page = await app.firstWindow(); d = new ProjectJournalDriver(page);
  70 |     await d.go('tessera://app/journal'); expect((await d.snapshot()).blocks.find(b => b.uuid === capture.body)?.content).toBe('Последняя буква!');
  71 |   } finally { try { await app.evaluate(({ app }) => app.exit()); } catch { /* closed */ } }
  72 | });
  73 | 
```