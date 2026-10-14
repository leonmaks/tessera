# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: block-content-folding.spec.ts >> untouched folded confirmation reveals the delivered foreign document without replacing the open editor
- Location: tests\e2e\block-content-folding.spec.ts:506:1

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('[data-block="0d65d676-8558-4cfd-b886-0a021b2cf6d4"]')
Expected substring: "Foreign first"
Received string:    "Before"
Timeout: 5000ms

Call log:
  - Expect "toContainText" locator('[data-block="0d65d676-8558-4cfd-b886-0a021b2cf6d4"]') with timeout 5000ms
  - waiting for locator('[data-block="0d65d676-8558-4cfd-b886-0a021b2cf6d4"]')
    14 × locator resolved to <div tabindex="0" role="textbox" aria-label="Текст блока" data-content-folded="true" data-block="0d65d676-8558-4cfd-b886-0a021b2cf6d4" id="block-content-0d65d676-8558-4cfd-b886-0a021b2cf6d4" class="rich-block rich-readonly content-compact content-foldable">…</div>
       - unexpected value "Before"

```

```yaml
- textbox "Текст блока":
  - paragraph: Before
```

# Test source

```ts
  431 |   await editor.press('Control+Shift+P'); await editor.press('Control+Enter'); await awaitSaved(page);
  432 |   expect(await snapshot(page)).toEqual(before);
  433 | });
  434 | 
  435 | test('untouched empty confirmation removes a leaf and retains a parent with children', async ({ page }) => {
  436 |   const [leaf, parent, child] = await seed(page, [doc(p('')), doc(p('')), doc(p('Child'), p('Child tail'))]);
  437 |   await command(page, { kind: 'block.move', uuids: [child!], target: parent!, placement: 'inside' });
  438 |   await page.reload();
  439 |   await toggle(page, child!).click();
  440 |   const before = await snapshot(page);
  441 |   await surface(page, leaf!).click();
  442 |   await page.locator('[contenteditable="true"]').press('Control+Enter');
  443 |   await expect(surface(page, leaf!)).toHaveCount(0);
  444 |   await awaitSaved(page);
  445 |   const afterLeaf = await snapshot(page);
  446 |   expect(afterLeaf.snapshot.blocks.some(block => block.uuid === leaf)).toBe(false);
  447 |   expect(afterLeaf.snapshot.blocks.find(block => block.uuid === child)).toEqual(before.snapshot.blocks.find(block => block.uuid === child));
  448 |   await surface(page, parent!).click();
  449 |   await page.locator('[contenteditable="true"]').press('Control+Enter');
  450 |   await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  451 |   await awaitSaved(page);
  452 |   const afterParent = await snapshot(page);
  453 |   expect(afterParent.snapshot.blocks.find(block => block.uuid === parent)).toEqual(afterLeaf.snapshot.blocks.find(block => block.uuid === parent));
  454 |   expect(afterParent.snapshot.blocks.find(block => block.uuid === child)).toEqual(afterLeaf.snapshot.blocks.find(block => block.uuid === child));
  455 |   await expect(surface(page, child!)).toBeVisible();
  456 |   await expect(surface(page, child!)).toHaveAttribute('data-content-folded', 'true');
  457 | });
  458 | 
  459 | 
  460 | test('spaces and tabs retain actual first-row width and compact whitespace', async ({ page }) => {
  461 |   const texts = ['A' + ' '.repeat(300) + 'B', 'A' + '\t'.repeat(80) + 'B'];
  462 |   const ids = await seed(page, texts.map(text => doc(p(text))));
  463 |   const before = await snapshot(page);
  464 |   for (const [index, id] of ids.entries()) {
  465 |     await expect(toggle(page, id)).toHaveAttribute('data-indicator', 'chevron-up');
  466 |     await toggle(page, id).click();
  467 |     await expect(toggle(page, id)).toHaveAttribute('data-indicator', 'arrow-right');
  468 |     expect(await surface(page, id).textContent()).toBe(texts[index]);
  469 |     const positions = await surface(page, id).evaluate(element => {
  470 |       const paragraph = element.querySelector('p')!;
  471 |       const node = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT).nextNode()!;
  472 |       const first = document.createRange(); first.setStart(node, 0); first.setEnd(node, 1);
  473 |       const last = document.createRange(); last.setStart(node, node.textContent!.length - 1); last.setEnd(node, node.textContent!.length);
  474 |       return { first: first.getBoundingClientRect().y, last: last.getBoundingClientRect().y,
  475 |         lastX: last.getBoundingClientRect().x, right: element.getBoundingClientRect().right };
  476 |     });
  477 |     expect(Math.abs(positions.first - positions.last)).toBeLessThan(1);
  478 |     expect(positions.lastX).toBeGreaterThan(positions.right);
  479 |     await toggle(page, id).click();
  480 |     await expect(surface(page, id)).toHaveAttribute('data-content-folded', 'false');
  481 |   }
  482 |   expect(await snapshot(page)).toEqual(before);
  483 | });
  484 | 
  485 | 
  486 | test('multiline inline attachment and opaque labels fold to one logical row without changing payloads', async ({ page }) => {
  487 |   const ids = await seed(page, [doc({ type: 'paragraph', content: [
  488 |     { type: 'text', text: 'Before ' }, { type: 'attachment', attrs: { asset: 'asset', label: 'First\nSecond' } }, { type: 'text', text: 'After' },
  489 |   ] }), doc({ type: 'paragraph', content: [
  490 |     { type: 'text', text: 'Before ' }, { type: 'futureInline', content: [{ type: 'text', text: 'First\nSecond' }] }, { type: 'text', text: 'After' },
  491 |   ] })]);
  492 |   const before = await snapshot(page);
  493 |   for (const id of ids) {
  494 |     await toggle(page, id).click();
  495 |     await expect(toggle(page, id)).toHaveAttribute('data-indicator', 'chevron-down');
  496 |     expect(await surface(page, id).textContent()).toBe('Before First');
  497 |     const heights = await surface(page, id).evaluate(element => ({
  498 |       height: element.getBoundingClientRect().height, line: parseFloat(getComputedStyle(element).lineHeight),
  499 |     }));
  500 |     expect(heights.height).toBeLessThan(heights.line * 2);
  501 |     await toggle(page, id).click(); await expect(surface(page, id)).toContainText('Second');
  502 |   }
  503 |   expect(await snapshot(page)).toEqual(before);
  504 | });
  505 | 
  506 | test('untouched folded confirmation reveals the delivered foreign document without replacing the open editor', async ({ page }) => {
  507 |   const [id, signal] = await seed(page, [doc(p('Before'), p('Second')), doc(p('signal'))]);
  508 |   await toggle(page, id!).click();
  509 |   await surface(page, id!).click();
  510 |   const editor = page.locator(`[data-block="${id}"][aria-label="Rich текст блока"]`);
  511 |   await expect(editor).toBeVisible();
  512 |   await editor.press('End');
  513 |   const caret = await editor.evaluate(element => {
  514 |     element.setAttribute('data-foreign-folded-probe', '1');
  515 |     const selection = document.getSelection();
  516 |     return { text: selection?.anchorNode?.textContent, offset: selection?.anchorOffset };
  517 |   });
  518 |   const latest = doc(p('Foreign first'), p('Foreign second'));
  519 |   await command(page, { kind: 'block.content.set', uuid: id!, document: latest });
  520 |   await command(page, { kind: 'block.content.set', uuid: signal!, document: doc(p('DELIVERED')) });
  521 |   await expect(surface(page, signal!)).toContainText('DELIVERED', { timeout: 15000 });
  522 |   await expect(editor).toHaveAttribute('data-foreign-folded-probe', '1');
  523 |   await expect(editor).toContainText('Before');
  524 |   expect(await editor.evaluate(() => {
  525 |     const selection = document.getSelection();
  526 |     return { text: selection?.anchorNode?.textContent, offset: selection?.anchorOffset };
  527 |   })).toEqual(caret);
  528 |   await editor.press('Control+Enter');
  529 |   await expect(surface(page, id!)).toHaveAttribute('aria-label', 'Текст блока');
  530 |   await expect(surface(page, id!)).toHaveAttribute('data-content-folded', 'true');
> 531 |   await expect(surface(page, id!)).toContainText('Foreign first');
      |                                    ^ Error: expect(locator).toContainText(expected) failed
  532 |   expect((await snapshot(page)).snapshot.blocks.find(block => block.uuid === id)?.document).toEqual(latest);
  533 | });
  534 | 
```