# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: close-autosave.spec.ts >> close: a cleared block and its journal day are left alone and come back
- Location: tests\desktop\close-autosave.spec.ts:145:1

# Error details

```
Error: на закрытии не удаляется ни блок, ни страница

expect(locator).toHaveCount(expected) failed

Locator:  locator('[data-block]')
Expected: 2
Received: 1
Timeout:  10000ms

Call log:
  - на закрытии не удаляется ни блок, ни страница locator('[data-block]') with timeout 10000ms
  - waiting for locator('[data-block]')
    23 × locator resolved to 1 element
       - unexpected value "1"

```

# Test source

```ts
  86  |   test.setTimeout(180_000);
  87  |   const profile = mkdtempSync(join(tmpdir(), 'tessera-close-autosave-'));
  88  |   const markerFile = join(profile, 'dialog-calls.log');
  89  |   let app = await launchApp(profile);
  90  |   try {
  91  |     const page = await seed(app);
  92  |     await installDialogSpy(app, markerFile);
  93  | 
  94  |     const editor = await activateEditor(page);
  95  |     await editor.fill('Flushed before exit');
  96  |     // Precondition: there genuinely is an unacknowledged draft at close time.
  97  |     await expect(page.getByRole('status')).toHaveText('Сохранение…');
  98  |     await expect(page.getByRole('alert')).toHaveCount(0);
  99  | 
  100 |     const closed = await closeWindow(app);
  101 |     // While the window is still open the counter is readable; after an exit the exit itself is the
  102 |     // proof that nothing was asked.
  103 |     const consultations = closed ? 0 : await readDialogCalls(app);
  104 |     expect(closed, `a dirty draft must be flushed and the app must exit without asking (dialog consultations: ${consultations})`).toBe(true);
  105 |     expect(consultations, 'close must not consult dialog.showMessageBox').toBe(0);
  106 |     expect(existsSync(markerFile), 'dialog.showMessageBox was consulted on close').toBe(false);
  107 | 
  108 |     app = await launchApp(profile);
  109 |     await expect((await app.firstWindow()).getByRole('textbox', { name: 'Текст блока' }))
  110 |       .toContainText('Flushed before exit', { timeout: 20_000 });
  111 |   } finally { await cleanup(app); }
  112 | });
  113 | 
  114 | test('close: acknowledged content never asks anything', async () => {
  115 |   test.setTimeout(180_000);
  116 |   const profile = mkdtempSync(join(tmpdir(), 'tessera-close-clean-'));
  117 |   let app = await launchApp(profile);
  118 |   try {
  119 |     const page = await seed(app);
  120 |     const editor = await activateEditor(page);
  121 |     await editor.fill('Acknowledged before exit');
  122 |     await editor.press('Control+Enter');
  123 |     await awaitSaved(page);
  124 |     await expect(page.getByRole('alert')).toHaveCount(0);
  125 | 
  126 |     await installDialogSpy(app, join(profile, 'dialog-calls.log'));
  127 |     const closed = await closeWindow(app);
  128 |     expect(closed, 'fully saved content closes the app immediately').toBe(true);
  129 |     expect(existsSync(join(profile, 'dialog-calls.log')), 'dialog.showMessageBox was consulted on close').toBe(false);
  130 | 
  131 |     const relaunched = await launchApp(profile);
  132 |     try {
  133 |       await expect((await relaunched.firstWindow()).getByRole('textbox', { name: 'Текст блока' }))
  134 |         .toContainText('Acknowledged before exit', { timeout: 20_000 });
  135 |     } finally { await cleanup(relaunched); }
  136 |   } finally { await cleanup(app); }
  137 | });
  138 | 
  139 | // Карв-аут add-active-day-marking-and-empty-cleanup (tasks 1.7). Очистка пустых страниц привязана к
  140 | // уходу со страницы внутри приложения; закрытие окна остаётся путём flush'а черновика (autosave D2),
  141 | // а не точкой удаления. Пин ставит на дне два блока, второй очищает до нуля и закрывает окно без
  142 | // явного сохранения: ни блок, ни страница не должны исчезнуть, состояние обязано вернуться после
  143 | // перезапуска. Дня достаточно двух строк, потому что journal.open при повторном открытии сам создаёт
  144 | // один пустой блок — одна строка не различила бы живую страницу и заново созданную.
  145 | test('close: a cleared block and its journal day are left alone and come back', async () => {
  146 |   test.setTimeout(240_000);
  147 |   const profile = mkdtempSync(join(tmpdir(), 'tessera-close-journal-'));
  148 |   const graphPath = join(profile, 'graph.sqlite');
  149 |   let app = await launchApp(profile, { TESSERA_GRAPH_PATH: graphPath });
  150 |   try {
  151 |     const page = await app.firstWindow();
  152 |     await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  153 |     await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  154 |     await expect(page.locator('[data-journal-date]')).toHaveCount(1, { timeout: 20_000 });
  155 |     // День открывается пустым (journal.open не создаёт блоков), поэтому обе строки ставятся через
  156 |     // «Добавить блок»: одна строка не различила бы живую страницу и заново созданный день.
  157 |     await page.getByRole('button', { name: 'Добавить блок' }).click();
  158 |     const witness = page.getByRole('textbox', { name: 'Rich текст блока' });
  159 |     await expect(witness).toBeFocused();
  160 |     await witness.fill('Свидетель выхода');
  161 |     await witness.press('Control+Enter');
  162 |     await awaitSaved(page);
  163 |     await page.getByRole('button', { name: 'Добавить блок' }).click();
  164 |     const second = page.getByRole('textbox', { name: 'Rich текст блока' });
  165 |     await expect(second).toBeFocused();
  166 |     await second.fill('Вторая строка');
  167 |     await second.press('Control+Enter');
  168 |     await awaitSaved(page);
  169 | 
  170 |     // Второй блок очищается полностью, и окно закрывается без Ctrl+Enter: черновик ещё не подтверждён.
  171 |     await page.locator('[data-block]').nth(1).click();
  172 |     const again = page.getByRole('textbox', { name: 'Rich текст блока' });
  173 |     await expect(again).toBeFocused();
  174 |     await again.press('Control+A');
  175 |     await again.press('Backspace');
  176 |     await expect(again).toHaveText('');
  177 |     expect(await closeWindow(app), 'окно закрывается').toBe(true);
  178 | 
  179 |     app = await launchApp(profile, { TESSERA_GRAPH_PATH: graphPath });
  180 |     const back = await app.firstWindow();
  181 |     await back.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  182 |     await back.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  183 |     await expect(back.getByRole('textbox', { name: 'Текст блока' }).filter({ hasText: 'Свидетель выхода' }))
  184 |       .toHaveCount(1, { timeout: 20_000 });
  185 |     await expect(back.locator('[data-block]'), 'на закрытии не удаляется ни блок, ни страница')
> 186 |       .toHaveCount(2);
      |        ^ Error: на закрытии не удаляется ни блок, ни страница
  187 |   } finally { await cleanup(app); }
  188 | });
  189 | 
```