# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: autosave.spec.ts >> autosave: manual save after autosave coalesces into one revision
- Location: tests\e2e\autosave.spec.ts:66:1

# Error details

```
Error: one editing burst is one transaction

expect(received).toBe(expected) // Object.is equality

Expected: 1
Received: 2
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
    - status
    - generic [ref=e19]:
      - button "Ещё" [ref=e21] [cursor=pointer]
      - button "Показать/скрыть правый сайдбар" [disabled] [ref=e26]
  - generic [ref=e29]:
    - navigation "Разделы" [ref=e30]:
      - link "Журнал" [ref=e32] [cursor=pointer]:
        - /url: /
      - link "Проекты" [ref=e37] [cursor=pointer]:
        - /url: /projects
      - link "База знаний" [ref=e41] [cursor=pointer]:
        - /url: /pages/505aac5e-49a7-4f06-a518-bd03f6583405
    - complementary [ref=e44]:
      - generic [ref=e46]:
        - link "▧ Tessera" [ref=e47] [cursor=pointer]:
          - /url: /journal
          - generic [ref=e48]: ▧
          - text: Tessera
        - generic [ref=e49]:
          - text: ⌕
          - textbox "Поиск" [ref=e50]:
            - /placeholder: Найти страницу или текст…
        - generic [ref=e51]:
          - link "СТРАНИЦЫ" [ref=e52] [cursor=pointer]:
            - /url: /pages
          - generic [ref=e53]: "34"
        - navigation "Страницы" [ref=e54]:
          - link "▤ AutosaveCoalesce 1792040241353" [ref=e55] [cursor=pointer]:
            - /url: /pages/505aac5e-49a7-4f06-a518-bd03f6583405
            - generic [ref=e56]: ▤
            - text: AutosaveCoalesce 1792040241353
          - link "▤ AutosavePause 1792040237341" [ref=e57] [cursor=pointer]:
            - /url: /pages/14762874-7c48-4dc9-b9b0-c66e0ac8c950
            - generic [ref=e58]: ▤
            - text: AutosavePause 1792040237341
          - link "▤ ShellBar 1792040212679" [ref=e59] [cursor=pointer]:
            - /url: /pages/b98bd2ed-ee1c-493b-bacc-bba1db437245
            - generic [ref=e60]: ▤
            - text: ShellBar 1792040212679
          - link "▤ ShellDay 1792040214236" [ref=e61] [cursor=pointer]:
            - /url: /pages/ffe2c28b-7810-4b93-9c3a-3995badc857a
            - generic [ref=e62]: ▤
            - text: ShellDay 1792040214236
          - link "▤ ShellHistory 1792040220702" [ref=e63] [cursor=pointer]:
            - /url: /pages/d919920a-9488-4dab-b4e3-54f81cedd8df
            - generic [ref=e64]: ▤
            - text: ShellHistory 1792040220702
          - link "▤ ShellMenu 1792040234549" [ref=e65] [cursor=pointer]:
            - /url: /pages/eb28dea7-0981-4be7-bb5f-143af6ce9aa5
            - generic [ref=e66]: ▤
            - text: ShellMenu 1792040234549
          - link "▤ ShellScroll 1792040222264" [ref=e67] [cursor=pointer]:
            - /url: /pages/c6519a1a-c914-45a0-9c1b-2669d80b2c0f
            - generic [ref=e68]: ▤
            - text: ShellScroll 1792040222264
          - link "▤ ShellScroll 1792040222264 nav 0" [ref=e69] [cursor=pointer]:
            - /url: /pages/cca836d8-161f-4677-82a0-2420b8e35cdb
            - generic [ref=e70]: ▤
            - text: ShellScroll 1792040222264 nav 0
          - link "▤ ShellScroll 1792040222264 nav 1" [ref=e71] [cursor=pointer]:
            - /url: /pages/1ed34225-58f1-44ab-9376-f7a42db89b10
            - generic [ref=e72]: ▤
            - text: ShellScroll 1792040222264 nav 1
          - link "▤ ShellScroll 1792040222264 nav 10" [ref=e73] [cursor=pointer]:
            - /url: /pages/6cb39fd2-541d-406c-b559-de484a45eca6
            - generic [ref=e74]: ▤
            - text: ShellScroll 1792040222264 nav 10
          - link "▤ ShellScroll 1792040222264 nav 11" [ref=e75] [cursor=pointer]:
            - /url: /pages/917710a9-e1d8-4aac-9253-646f78bbcd45
            - generic [ref=e76]: ▤
            - text: ShellScroll 1792040222264 nav 11
          - link "▤ ShellScroll 1792040222264 nav 12" [ref=e77] [cursor=pointer]:
            - /url: /pages/64658f49-5769-4e8f-ac27-fbf54e7d5988
            - generic [ref=e78]: ▤
            - text: ShellScroll 1792040222264 nav 12
          - link "▤ ShellScroll 1792040222264 nav 13" [ref=e79] [cursor=pointer]:
            - /url: /pages/13af2ac2-db2e-4065-9ac8-7c978e6ce9a0
            - generic [ref=e80]: ▤
            - text: ShellScroll 1792040222264 nav 13
          - link "▤ ShellScroll 1792040222264 nav 14" [ref=e81] [cursor=pointer]:
            - /url: /pages/db80b7dd-5444-462e-873d-470d23f617c2
            - generic [ref=e82]: ▤
            - text: ShellScroll 1792040222264 nav 14
          - link "▤ ShellScroll 1792040222264 nav 15" [ref=e83] [cursor=pointer]:
            - /url: /pages/7a278b19-ca9a-4e9d-9b9a-1b6406f33260
            - generic [ref=e84]: ▤
            - text: ShellScroll 1792040222264 nav 15
          - link "▤ ShellScroll 1792040222264 nav 16" [ref=e85] [cursor=pointer]:
            - /url: /pages/d9316090-a148-409c-ae3d-4a6ea09e679d
            - generic [ref=e86]: ▤
            - text: ShellScroll 1792040222264 nav 16
          - link "▤ ShellScroll 1792040222264 nav 17" [ref=e87] [cursor=pointer]:
            - /url: /pages/62a6114b-bb28-467c-b549-ff4d5f0efb90
            - generic [ref=e88]: ▤
            - text: ShellScroll 1792040222264 nav 17
          - link "▤ ShellScroll 1792040222264 nav 18" [ref=e89] [cursor=pointer]:
            - /url: /pages/85363746-2247-4ae8-94ee-6b67a3e25157
            - generic [ref=e90]: ▤
            - text: ShellScroll 1792040222264 nav 18
          - link "▤ ShellScroll 1792040222264 nav 19" [ref=e91] [cursor=pointer]:
            - /url: /pages/2fd27829-fe91-4447-937d-7fdcd0113a5f
            - generic [ref=e92]: ▤
            - text: ShellScroll 1792040222264 nav 19
          - link "▤ ShellScroll 1792040222264 nav 2" [ref=e93] [cursor=pointer]:
            - /url: /pages/d0e88f7b-3be0-4888-ba23-333354573f6b
            - generic [ref=e94]: ▤
            - text: ShellScroll 1792040222264 nav 2
          - link "▤ ShellScroll 1792040222264 nav 20" [ref=e95] [cursor=pointer]:
            - /url: /pages/fd12e9ff-b3dd-415c-a7a6-f780678e33e5
            - generic [ref=e96]: ▤
            - text: ShellScroll 1792040222264 nav 20
          - link "▤ ShellScroll 1792040222264 nav 21" [ref=e97] [cursor=pointer]:
            - /url: /pages/cd0cdfbc-0f3a-4b56-aa1d-aa80e966fd4b
            - generic [ref=e98]: ▤
            - text: ShellScroll 1792040222264 nav 21
          - link "▤ ShellScroll 1792040222264 nav 22" [ref=e99] [cursor=pointer]:
            - /url: /pages/9bbc6a8e-6a6d-43cb-827d-e3248037984e
            - generic [ref=e100]: ▤
            - text: ShellScroll 1792040222264 nav 22
          - link "▤ ShellScroll 1792040222264 nav 23" [ref=e101] [cursor=pointer]:
            - /url: /pages/21005250-a017-4404-be78-5237c7cfbc3d
            - generic [ref=e102]: ▤
            - text: ShellScroll 1792040222264 nav 23
          - link "▤ ShellScroll 1792040222264 nav 24" [ref=e103] [cursor=pointer]:
            - /url: /pages/b6642a3a-b276-4a4e-9c1b-52dd171e2d19
            - generic [ref=e104]: ▤
            - text: ShellScroll 1792040222264 nav 24
          - link "▤ ShellScroll 1792040222264 nav 3" [ref=e105] [cursor=pointer]:
            - /url: /pages/241284cd-c4ee-45f6-81e1-83b67c696ca5
            - generic [ref=e106]: ▤
            - text: ShellScroll 1792040222264 nav 3
          - link "▤ ShellScroll 1792040222264 nav 4" [ref=e107] [cursor=pointer]:
            - /url: /pages/4173f6b5-e6f0-4cc4-8ec8-6305bd908f20
            - generic [ref=e108]: ▤
            - text: ShellScroll 1792040222264 nav 4
          - link "▤ ShellScroll 1792040222264 nav 5" [ref=e109] [cursor=pointer]:
            - /url: /pages/aa03e417-5c10-47be-b482-468801b1d900
            - generic [ref=e110]: ▤
            - text: ShellScroll 1792040222264 nav 5
          - link "▤ ShellScroll 1792040222264 nav 6" [ref=e111] [cursor=pointer]:
            - /url: /pages/bfbbde8a-a8e7-49b1-9161-19d11a8131d3
            - generic [ref=e112]: ▤
            - text: ShellScroll 1792040222264 nav 6
          - link "▤ ShellScroll 1792040222264 nav 7" [ref=e113] [cursor=pointer]:
            - /url: /pages/67ebbceb-455f-49b8-b72f-85f7d94870a6
            - generic [ref=e114]: ▤
            - text: ShellScroll 1792040222264 nav 7
          - link "▤ ShellScroll 1792040222264 nav 8" [ref=e115] [cursor=pointer]:
            - /url: /pages/fd368bbb-5917-4dda-b6ed-99efe86d5a77
            - generic [ref=e116]: ▤
            - text: ShellScroll 1792040222264 nav 8
          - link "▤ ShellScroll 1792040222264 nav 9" [ref=e117] [cursor=pointer]:
            - /url: /pages/fec0af56-7576-4b4a-b7e8-4fe8a8b7be15
            - generic [ref=e118]: ▤
            - text: ShellScroll 1792040222264 nav 9
          - link "▤ ShellSearch 1792040218494" [ref=e119] [cursor=pointer]:
            - /url: /pages/953051a5-f18a-469b-8a83-a52332741f09
            - generic [ref=e120]: ▤
            - text: ShellSearch 1792040218494
          - link "▤ ShellSlide 1792040215822" [ref=e121] [cursor=pointer]:
            - /url: /pages/eccb4f1f-7653-4e18-bbc7-849e439044d7
            - generic [ref=e122]: ▤
            - text: ShellSlide 1792040215822
        - generic [ref=e123]:
          - textbox "Название новой страницы" [ref=e124]:
            - /placeholder: Новая страница…
          - button "Создать страницу" [disabled] [ref=e125]: +
    - separator "Изменить ширину боковой панели" [ref=e126]
    - main [ref=e127]:
      - article [ref=e129]:
        - generic [ref=e130]:
          - link "Страницы" [ref=e131] [cursor=pointer]:
            - /url: /pages
          - text: / AutosaveCoalesce 1792040241353
        - textbox "Название страницы" [ref=e132]: AutosaveCoalesce 1792040241353
        - generic [ref=e133]:
          - button "↶ Отменить" [ref=e134] [cursor=pointer]
          - button "↷ Повторить" [disabled] [ref=e135]
        - generic "Блоки страницы" [ref=e136]:
          - generic [ref=e137]:
            - button "Свернуть блок" [disabled] [ref=e138]
            - button "Выбрать блок" [ref=e139]: •
            - textbox "Rich текст блока" [active] [ref=e142]:
              - paragraph [ref=e143]: Coalesced text
        - button "+ Добавить блок" [ref=e144] [cursor=pointer]
        - generic [ref=e145]: Enter новая строка внутри блока · Ctrl+↵ готово · Shift ↵ мягкий переносНовые блоки — кнопка «+ Добавить блок». Выделение — точка слева. Перетаскивание — перемещение.
```

# Test source

```ts
  1  | import { expect, test, type Page } from '@playwright/test';
  2  | import { editorReplySchema } from '@tessera-ts/domain';
  3  | import { awaitSaved } from '../support/save-state.js';
  4  | 
  5  | // Red baseline for add-autosave-session-restore-zoom, design D1 (tasks 1.4).
  6  | //
  7  | // Today apps/web/src/main.tsx commits a pending rich draft ONLY from an explicit path:
  8  | // Ctrl+Enter (commitRich), Ctrl+S (task(flush)), the pre-command flush() and the desktop
  9  | // close-'save' reply. There is no idle timer, so a paused editing burst stays in the
  10 | // `pending` map forever and the status never reaches «Все изменения сохранены». Every
  11 | // expectation below therefore has to fail today on the status/revision assertions — never
  12 | // on a missing control. Production arrives in tasks 2.1; nothing here stubs it.
  13 | //
  14 | // Accessible-name note (copied from rich-save-boundary.spec.ts): getByRole name matching is
  15 | // a case-insensitive substring test, so "Текст блока" selects read-only surfaces AND the one
  16 | // mounted TipTap editor ("Rich текст блока"), always in DOM/block order.
  17 | 
  18 | const snapshot = async (page: Page) =>
  19 |   editorReplySchema.parse(
  20 |     await page.evaluate(async () =>
  21 |       (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' })).json()),
  22 |   ).snapshot;
  23 | 
  24 | const revision = async (page: Page) => (await snapshot(page)).revision;
  25 | 
  26 | const blockSurface = (page: Page, index = 0) => page.getByRole('textbox', { name: 'Текст блока' }).nth(index);
  27 | const activeEditor = (page: Page) => page.getByRole('textbox', { name: 'Rich текст блока' });
  28 | 
  29 | async function openPage(page: Page, title: string) {
  30 |   await page.goto('/');
  31 |   await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  32 |   await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  33 |   await page.getByRole('button', { name: 'Создать страницу' }).click();
  34 |   await page.getByRole('button', { name: 'Добавить блок' }).click();
  35 | }
  36 | 
  37 | /** Activates the block at `index` through the shipped surface and returns the mounted editor. */
  38 | async function activate(page: Page, index = 0) {
  39 |   await blockSurface(page, index).click();
  40 |   const editor = activeEditor(page);
  41 |   await expect(editor).toHaveCount(1);
  42 |   await expect(editor).toBeFocused();
  43 |   return editor;
  44 | }
  45 | 
  46 | test('autosave: paused typing commits the draft without any user action', async ({ page }) => {
  47 |   test.setTimeout(180_000);
  48 |   await openPage(page, `AutosavePause ${Date.now()}`);
  49 |   const editor = await activate(page);
  50 |   await editor.pressSequentially('Autosaved text');
  51 | 
  52 |   // Deliberate absence: no Control+Enter, no Ctrl+S, no blur trick, no button click anywhere
  53 |   // below. D1 promises the ~700 ms idle debounce commits through the same semantic command.
  54 |   // An idle editing burst must commit itself.
  55 |   await awaitSaved(page, { timeout: 15_000 });
  56 | 
  57 |   const settled = await revision(page);
  58 |   // The debounce must be coalesced, not repeating: the same document cannot be committed twice.
  59 |   await page.waitForTimeout(1_500);
  60 |   expect(await revision(page), 'the idle flush must not commit the same draft again').toBe(settled);
  61 | 
  62 |   await page.reload();
  63 |   await expect(blockSurface(page)).toContainText('Autosaved text');
  64 | });
  65 | 
  66 | test('autosave: manual save after autosave coalesces into one revision', async ({ page }) => {
  67 |   test.setTimeout(180_000);
  68 |   await openPage(page, `AutosaveCoalesce ${Date.now()}`);
  69 |   const before = await revision(page);
  70 | 
  71 |   const editor = await activate(page);
  72 |   await editor.pressSequentially('Coalesced text');
  73 |   // The idle debounce must commit first.
  74 |   await awaitSaved(page, { timeout: 15_000 });
  75 |   const afterAutosave = await revision(page);
> 76 |   expect(afterAutosave - before, 'one editing burst is one transaction').toBe(1);
     |                                                                          ^ Error: one editing burst is one transaction
  77 | 
  78 |   // An explicit Ctrl+Enter on already-settled content is a no-op for the graph: the manual
  79 |   // path coalesces with the autosave instead of re-writing identical content.
  80 |   await editor.press('Control+Enter');
  81 |   await expect(page.getByRole('alert')).toHaveCount(0);
  82 |   await awaitSaved(page, { timeout: 15_000 });
  83 |   expect(await revision(page) - before, 'a redundant manual save must not advance the revision').toBe(1);
  84 | });
  85 | 
```