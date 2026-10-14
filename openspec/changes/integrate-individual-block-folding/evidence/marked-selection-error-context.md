# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: block-content-folding.spec.ts >> supported marked text and hard breaks survive edit exit, compact viewing and full recovery
- Location: tests\e2e\block-content-folding.spec.ts:326:1

# Error details

```
Error: expect(locator).toHaveText(expected) failed

Locator:  locator('[data-block="612c2892-b67a-43f4-bd8f-c9cdd911e5ca"]').locator('em strong').first()
Expected: "<script>literal</script>"
Received: "<script>literal</script"
Timeout:  5000ms

Call log:
  - Expect "toHaveText" locator('[data-block="612c2892-b67a-43f4-bd8f-c9cdd911e5ca"]').locator('em strong').first() with timeout 5000ms
  - waiting for locator('[data-block="612c2892-b67a-43f4-bd8f-c9cdd911e5ca"]').locator('em strong').first()
    14 × locator resolved to <strong><script>literal</script</strong>
       - unexpected value "<script>literal</script"

```

```yaml
- strong: <script>literal</script
```

# Test source

```ts
  239 |   await expect(surface(page, id!)).toContainText('Retained First');
  240 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).not.toContain('Retained');
  241 |   await page.unroute('**/local/editor'); await page.getByRole('button', { name: 'Повторить сохранение', exact: true }).click();
  242 |   await awaitSaved(page); await expect(page.getByRole('alert')).toHaveCount(0);
  243 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Retained First');
  244 | });
  245 | 
  246 | test('restored draft opens fully and filters deleted own preferences independently of tree state', async ({ page }) => {
  247 |   const [id, parent, child] = await seed(page, [doc(p('First'), p('Second')), doc(p('Tree parent')), doc(p('Tree child'))]);
  248 |   await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  249 |   await page.reload(); await row(page, parent!).getByRole('button', { name: 'Свернуть блок', exact: true }).click();
  250 |   const document = doc(p('Restored draft'), p('Draft tail'));
  251 |   await page.addInitScript(({ uuid, document }) => {
  252 |     const value = JSON.parse(localStorage.getItem('tessera.session.v1')!);
  253 |     value.foldedBlocks = [uuid, 'deleted-uuid']; value.focus = { uuid, offset: 3 }; value.drafts = [{ uuid, document }];
  254 |     localStorage.setItem('tessera.session.v1', JSON.stringify(value));
  255 |   }, { uuid: id!, document });
  256 |   await page.reload();
  257 |   const edit = page.locator('[contenteditable="true"]');
  258 |   await expect(edit).toContainText('Draft tail'); await expect(toggle(page, id!)).toHaveCount(0);
  259 |   await expect(surface(page, child!)).toHaveCount(0);
  260 |   await edit.press('Control+Enter'); await awaitSaved(page);
  261 |   await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
  262 |   await expect(surface(page, id!)).toContainText('Restored draft');
  263 |   await row(page, parent!).getByRole('button', { name: 'Развернуть блок', exact: true }).click();
  264 |   await expect(surface(page, child!)).toBeVisible();
  265 | });
  266 | 
  267 | test('focused own button takes shortcut priority and retains focus through Enter and Space', async ({ page }) => {
  268 |   const [selected, focused] = await seed(page, [doc(p('Selected'), p('Tail')), doc(p('Focused'), p('Tail'))]);
  269 |   await row(page, selected!).getByRole('button', { name: 'Выбрать блок', exact: true }).click();
  270 |   await toggle(page, focused!).focus(); await page.keyboard.press('Control+Shift+Space');
  271 |   await expect(surface(page, focused!)).toHaveAttribute('data-content-folded', 'true');
  272 |   await expect(surface(page, selected!)).toHaveAttribute('data-content-folded', 'false');
  273 |   await expect(toggle(page, focused!)).toBeFocused();
  274 |   await page.keyboard.press('Enter'); await expect(toggle(page, focused!)).toHaveAttribute('aria-expanded', 'true');
  275 |   await expect(toggle(page, focused!)).toBeFocused();
  276 |   await page.keyboard.press('Space'); await expect(toggle(page, focused!)).toHaveAttribute('aria-expanded', 'false');
  277 |   await expect(toggle(page, focused!)).toBeFocused(); await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  278 | });
  279 | 
  280 | test('invalid view shortcut targets leave the keyboard event uncancelled and all preferences unchanged', async ({ page }) => {
  281 |   const [short, first, second] = await seed(page, [doc(p('Short')), doc(p('First'), p('Tail')), doc(p('Second'), p('Tail'))]);
  282 |   const key = () => page.evaluate(() => {
  283 |     const event = new KeyboardEvent('keydown', { code: 'Space', key: ' ', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true });
  284 |     document.activeElement!.dispatchEvent(event); return event.defaultPrevented;
  285 |   });
  286 |   await row(page, short!).getByRole('button', { name: 'Выбрать блок', exact: true }).click(); expect(await key()).toBe(false);
  287 |   await row(page, first!).getByRole('button', { name: 'Выбрать блок', exact: true }).click();
  288 |   await row(page, second!).getByRole('button', { name: 'Выбрать блок', exact: true }).click({ modifiers: ['Control'] }); expect(await key()).toBe(false);
  289 |   await surface(page, first!).click(); expect(await key()).toBe(false);
  290 |   await expect(toggle(page, second!)).toHaveAttribute('aria-expanded', 'true');
  291 |   await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
  292 |   await expect(surface(page, first!)).toHaveAttribute('data-content-folded', 'false');
  293 | });
  294 | 
  295 | test('font width changes remeasure the same row and preserve preference without a button feedback loop', async ({ page }) => {
  296 |   await page.setViewportSize({ width: 1500, height: 900 });
  297 |   const [id] = await seed(page, [doc(p('m'.repeat(24)))]);
  298 |   const before = await snapshot(page); await expect(toggle(page, id!)).toHaveCount(0);
  299 |   const font = await page.addStyleTag({ content: '.rich-block{font-size:100px!important;font-family:monospace!important}' });
  300 |   await expect(toggle(page, id!)).toHaveCount(1); await toggle(page, id!).click();
  301 |   await expect(toggle(page, id!)).toHaveAttribute('data-indicator', 'arrow-right');
  302 |   await font.evaluate(element => element.parentNode?.removeChild(element)); await expect(toggle(page, id!)).toHaveCount(0);
  303 |   await page.getByRole('button', { name: 'Показать/скрыть левый сайдбар', exact: true }).click();
  304 |   await expect(toggle(page, id!)).toHaveCount(0);
  305 |   await page.addStyleTag({ content: '.rich-block{font-size:100px!important;font-family:monospace!important}' });
  306 |   await expect(toggle(page, id!)).toHaveAttribute('data-indicator', 'arrow-right');
  307 |   expect(await snapshot(page)).toEqual(before);
  308 | });
  309 | 
  310 | test('empty opaque content stays identifiable and folding preserves opaque payloads byte for byte', async ({ page }) => {
  311 |   const [empty, list] = await seed(page, [doc({ type: 'futureContainer', content: [], attrs: { sentinel: 'preserved' } }), doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('Item')] }] })]);
  312 |   const before = await snapshot(page);
  313 |   await toggle(page, empty!).click(); await expect(surface(page, empty!)).toContainText('Содержимое');
  314 |   await toggle(page, list!).click(); await toggle(page, list!).click();
  315 |   await surface(page, list!).click(); await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click(); await awaitSaved(page);
  316 |   expect(await snapshot(page)).toEqual(before);
  317 |   await surface(page, list!).click(); await page.locator('[contenteditable="true"]').press('Control+Enter'); await awaitSaved(page);
  318 |   expect(await snapshot(page)).toEqual(before);
  319 |   await surface(page, list!).click(); const editor = page.locator('[contenteditable="true"]');
  320 |   await editor.press('Control+Home'); await editor.pressSequentially('Edited '); await editor.press('Control+Enter'); await awaitSaved(page);
  321 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === list)!.content).toContain('Edited Item');
  322 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === empty)!.document).toEqual(before.snapshot.blocks.find(block => block.uuid === empty)!.document);
  323 |   await page.reload(); await expect(surface(page, empty!)).toContainText('Содержимое');
  324 | });
  325 | 
  326 | test('supported marked text and hard breaks survive edit exit, compact viewing and full recovery', async ({ page }) => {
  327 |   const [id] = await seed(page, [doc({ type: 'paragraph', content: [
  328 |     { type: 'text', text: '<script>literal</script>', },
  329 |     { type: 'hardBreak' }, { type: 'text', text: 'Second' }, { type: 'hardBreak' }, { type: 'text', text: 'Third' },
  330 |   ] })]);
  331 |   await surface(page, id!).click();
  332 |   const editor = page.locator('[contenteditable="true"]');
  333 |   await editor.press('Control+Home');
  334 |   // Apply supported text marks to text only; hardBreak nodes have no marks in the canonical schema.
  335 |   for (let index = 0; index < '<script>literal</script>'.length; index++) await editor.press('Shift+ArrowRight');
  336 |   await editor.press('Control+b'); await editor.press('Control+i');
  337 |   await editor.press('Control+Enter'); await awaitSaved(page);
  338 |   const before = await snapshot(page);
> 339 |   await expect(surface(page, id!).locator('em strong').first()).toHaveText('<script>literal</script>');
      |                                                                 ^ Error: expect(locator).toHaveText(expected) failed
  340 |   expect(await surface(page, id!).locator('strong').first().evaluate(element => Number(getComputedStyle(element).fontWeight))).toBeGreaterThanOrEqual(600);
  341 |   await expect(surface(page, id!).locator('br')).toHaveCount(2);
  342 |   await toggle(page, id!).click(); await expect(surface(page, id!).locator('em strong').first()).toHaveText('<script>literal</script>');
  343 |   await expect(surface(page, id!)).not.toContainText('Second'); await expect(surface(page, id!).locator('script')).toHaveCount(0);
  344 |   await toggle(page, id!).click(); await expect(surface(page, id!)).toContainText('Third');
  345 |   expect((await snapshot(page)).snapshot.blocks).toEqual(before.snapshot.blocks);
  346 | });
  347 | 
  348 | test('a delayed rejected ending cannot overwrite a newer draft in the same block', async ({ page }) => {
  349 |   const [id] = await seed(page, [doc(p('First'), p('Second'))]);
  350 |   let release = () => {};
  351 |   const delayed = new Promise<void>(resolve => { release = resolve; });
  352 |   let calls = 0;
  353 |   await page.route('**/local/editor', async route => {
  354 |     const body = route.request().postDataJSON() as { command?: { kind: string } } | null;
  355 |     if (body?.command?.kind.startsWith('block.content.')) {
  356 |       calls += 1; if (calls === 1) await delayed;
  357 |       await route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Delayed rejection' }) });
  358 |     } else await route.continue();
  359 |   });
  360 |   try {
  361 |     await toggle(page, id!).click(); await surface(page, id!).click();
  362 |     await page.locator('[contenteditable="true"]').press('Control+Home'); await page.keyboard.type('Older ');
  363 |     await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
  364 |     await expect.poll(() => calls).toBe(1);
  365 |     await surface(page, id!).click(); const edit = page.locator('[contenteditable="true"]');
  366 |     await edit.press('Control+Home'); await page.keyboard.type('Newer ');
  367 |     release(); await expect(page.getByRole('alert')).toBeVisible();
  368 |     await expect(edit).toContainText('Newer First');
  369 |     await page.getByRole('textbox', { name: 'Название страницы', exact: true }).click();
  370 |     await expect(surface(page, id!)).toContainText('Newer First');
  371 |     await expect(surface(page, id!)).not.toContainText('Older First');
  372 |     await page.unroute('**/local/editor'); await page.getByRole('button', { name: 'Повторить сохранение', exact: true }).click();
  373 |     await awaitSaved(page); await expect(page.getByRole('alert')).toHaveCount(0);
  374 |     expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Newer First');
  375 |   } finally { release(); }
  376 | });
  377 | 
  378 | test('pass mutation capture preserves native input, clipboard, history, list keymaps and toolbar changes', async ({ page }) => {
  379 |   const [id, list] = await seed(page, [doc(p('Original')), doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('One')] }, { type: 'listItem', content: [p('Two')] }] })]);
  380 |   await surface(page, id!).click(); let editor = page.locator('[contenteditable="true"]');
  381 |   await editor.press('Control+Home'); await page.keyboard.insertText('Native ');
  382 |   await editor.press('Control+Enter'); await awaitSaved(page);
  383 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Native Original');
  384 |   await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  385 |   await editor.press('Control+Home');
  386 |   await editor.evaluate(element => {
  387 |     const clipboard = new DataTransfer(); clipboard.setData('text/plain', 'Pasted ');
  388 |     element.dispatchEvent(new ClipboardEvent('paste', { clipboardData: clipboard, bubbles: true, cancelable: true }));
  389 |   });
  390 |   await editor.press('Control+Enter'); await awaitSaved(page);
  391 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Pasted Native Original');
  392 |   await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  393 |   await editor.press('Control+Home'); await editor.pressSequentially('Undo ');
  394 |   await editor.press('Control+z'); await expect(editor).not.toContainText('Undo');
  395 |   await editor.press('Control+y'); await expect(editor).toContainText('Undo');
  396 |   await editor.press('Control+Enter'); await awaitSaved(page);
  397 |   await surface(page, list!).click(); editor = page.locator('[contenteditable="true"]');
  398 |   await editor.locator('li').nth(1).click(); await editor.press('Tab');
  399 |   await expect(editor.locator('li li')).toHaveCount(1);
  400 |   await editor.press('Control+Enter'); await awaitSaved(page);
  401 |   const stored = (await snapshot(page)).snapshot.blocks.find(block => block.uuid === list)!.document;
  402 |   expect(JSON.stringify(stored)).toContain('Two');
  403 |   await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  404 |   await editor.press('Control+Home'); for (let index = 0; index < 4; index++) await editor.press('Shift+ArrowRight');
  405 |   await editor.press('Control+Shift+P'); await row(page, id!).getByRole('button', { name: 'Жирный', exact: true }).click();
  406 |   await editor.press('Control+Enter'); await awaitSaved(page);
  407 |   await expect(surface(page, id!).locator('strong')).toHaveText('Undo');
  408 |   await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  409 |   await editor.press('Control+Home'); for (let index = 0; index < 4; index++) await editor.press('Shift+ArrowRight');
  410 |   await editor.evaluate(element => element.dispatchEvent(new ClipboardEvent('cut', { clipboardData: new DataTransfer(), bubbles: true, cancelable: true })));
  411 |   await expect(editor).not.toContainText('Undo'); await editor.press('Control+Enter'); await awaitSaved(page);
  412 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).not.toContain('Undo');
  413 |   await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  414 |   await editor.evaluate(element => {
  415 |     const box = element.getBoundingClientRect(); const transfer = new DataTransfer(); transfer.setData('text/plain', 'Dropped ');
  416 |     element.dispatchEvent(new DragEvent('drop', { dataTransfer: transfer, clientX: box.left + 8, clientY: box.top + 8, bubbles: true, cancelable: true }));
  417 |   });
  418 |   await expect(editor).toContainText('Dropped'); await editor.press('Control+Enter'); await awaitSaved(page);
  419 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('Dropped');
  420 |   await surface(page, id!).click(); editor = page.locator('[contenteditable="true"]');
  421 |   await editor.press('Control+Home'); await editor.evaluate(element => element.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true })));
  422 |   await page.keyboard.insertText('漢字');
  423 |   await editor.evaluate(element => element.dispatchEvent(new CompositionEvent('compositionend', { data: '漢字', bubbles: true })));
  424 |   await editor.press('Control+Enter'); await awaitSaved(page);
  425 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)!.content).toContain('漢字');
  426 |   const [untouched] = await seed(page, [doc({ type: 'bulletList', content: [{ type: 'listItem', content: [p('Untouched')] }] })]);
  427 |   const before = await snapshot(page); await surface(page, untouched!).click(); editor = page.locator('[contenteditable="true"]');
  428 |   await editor.press('Control+Home'); await editor.press('ArrowRight'); await editor.press('Control+Shift+P');
  429 |   await row(page, untouched!).getByRole('button', { name: 'Развернуть блок на весь экран', exact: true }).click();
  430 |   await row(page, untouched!).getByRole('toolbar').getByRole('button', { name: 'Свернуть блок', exact: true }).click();
  431 |   await editor.press('Control+Shift+P'); await editor.press('Control+Enter'); await awaitSaved(page);
  432 |   expect(await snapshot(page)).toEqual(before);
  433 | });
  434 | 
  435 | test('untouched empty confirmation removes a leaf and retains a parent with children', async ({ page }) => {
  436 |   const [leaf, parent, child] = await seed(page, [doc(p('')), doc(p('')), doc(p('Child'), p('Child tail'))]);
  437 |   await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  438 |   await page.reload();
  439 |   await toggle(page, child!).click();
```