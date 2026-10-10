import { expect, test } from '@playwright/test';

// Fixture for the caret finding that survived 54eeee8: the caret resets to the position it was placed at
// when the editing pass was ENTERED. Measured cause: a commit whose content this renderer did not write
// itself — another tab, another client, a sync apply — raises the block's mount epoch, React then replaces
// the contenteditable under the still-open pass, and the fresh editor restores the caret from `focus.offset`,
// which is where the pass was entered. The last scenario here measures exactly that: on the pre-fix surface
// the editor element of the open pass comes back replaced and the caret is no longer where the person left
// it; with the open pass kept out of the mount key both hold, and the other writer's text appears the moment
// the pass ends instead.
//
// The other five scenarios are guards rather than reproductions — they were green before the change too:
// the poll republish, the autosave commit of the block being typed into (on a page and on a journal day)
// and a hard break must move neither the element nor the caret. Every case records the element identity
// next to the caret, because only the pair tells a remount from a placement that happened to agree.

const block = (page: import('@playwright/test').Page, index = 0) => page.locator('[data-block]').nth(index);

/** The block's own visible text, whether it is mounted as an editor or as the read-only surface. */
const blockText = (page: import('@playwright/test').Page, uuid: string) => page.evaluate((uuid) => {
  const node = document.querySelector(`[data-block="${uuid}"][aria-label="Rich текст блока"]`)
    ?? document.querySelector(`[data-block="${uuid}"][aria-label="Текст блока"]`);
  if (!node) throw new Error(`block ${uuid} is not on screen`);
  return (node as HTMLElement).innerText;
}, uuid);

const caretOffset = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const selection = document.getSelection();
  return selection && selection.isCollapsed && selection.anchorNode?.nodeType === Node.TEXT_NODE ? selection.anchorOffset : -1;
});

const mountEpoch = async (page: import('@playwright/test').Page): Promise<number> => {
  const epoch = await page.evaluate(() => {
    const dom = document.querySelector('[data-block][aria-label="Rich текст блока"]');
    if (!dom) return null;
    const marked = dom as Element & { __tesseraMountEpoch?: number };
    marked.__tesseraMountEpoch = (marked.__tesseraMountEpoch ?? 0) + 1;
    return marked.__tesseraMountEpoch;
  });
  if (epoch === null) throw new Error('no mounted block editor to measure');
  return epoch;
};

/**
 * Activates a block by dispatching the very event its read-only surface listens to, at the point of
 * character `index`. A real `page.mouse.click` cannot be used here: the activation itself mounts the
 * toolbar above the surface, the layout shifts under the pointer, and the `mouseup`/`click` half of the
 * gesture lands on a toolbar button — measured in a full run as the block turning into an H1. The
 * surface handler is on `mousedown` and reads the point out of the event, so this exercises the same
 * activation path without the pointer travelling anywhere.
 */
const activateAtCharacter = async (page: import('@playwright/test').Page, uuid: string, index: number) => {
  const dispatched = await page.evaluate(({ uuid, index }) => {
    const surface = document.querySelector<HTMLElement>(`[data-block="${uuid}"][aria-label="Текст блока"]`);
    const text = surface?.firstChild;
    if (!surface || !text || text.nodeType !== Node.TEXT_NODE || (text as Text).data.length <= index) return false;
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    const box = range.getBoundingClientRect();
    surface.dispatchEvent(new MouseEvent('mousedown', {
      bubbles: true,
      cancelable: true,
      button: 0,
      clientX: (box.left + box.right) / 2,
      clientY: box.top + box.height / 2
    }));
    return true;
  }, { uuid, index });
  if (!dispatched) throw new Error(`character ${index} of block ${uuid} has no box`);
};

async function openPage(page: import('@playwright/test').Page, title: string) {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

/**
 * The editor an activation mounted, once the activation itself is over. The placement is applied after
 * the pointer event settles (see `RichBlockEditor`), and keys dispatched in the same breath as the
 * click belong to neither the read-only surface that is gone nor the editor that is not focused yet —
 * so every scenario waits here before measuring. What it then asserts happens minutes of typing later.
 */
async function settledEditor(page: import('@playwright/test').Page, uuid: string) {
  const mounted = page.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  await expect(mounted).toHaveCount(1);
  await expect(mounted).toBeFocused();
  await page.waitForTimeout(300);
  return mounted;
}

/**
 * Opens an editing pass on a block, at character `index` of what is on screen. A block that already
 * holds a pass — a freshly added one does — is left exactly as it is; one showing its read-only
 * surface is activated through that surface's own pointer event rather than a real mouse click, which
 * lands its second half on the toolbar the activation itself just mounted (see `activateAtCharacter`).
 */
const enterBlock = async (page: import('@playwright/test').Page, uuid: string, index: number) => {
  if (await page.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`).count() === 0) {
    await activateAtCharacter(page, uuid, index);
  }
  return settledEditor(page, uuid);
};

/**
 * Types into a freshly activated block, commits, and re-enters it at character `index` of the result.
 * Returns the block's uuid so each scenario can address exactly that block afterwards.
 */
async function enterAtCharacter(page: import('@playwright/test').Page, index: number) {
  const uuid = await block(page, 0).getAttribute('data-block');
  if (!uuid) throw new Error('block has no uuid');
  const live = await enterBlock(page, uuid, 0);
  await live.pressSequentially('Hello world');
  await live.press('Control+Enter');
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
  await activateAtCharacter(page, uuid, index);
  await settledEditor(page, uuid);
  return uuid;
}

test('caret-reset: an interior caret survives a poll republish with nothing pending', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretPoll ${Date.now()}`);
  // Enter the block at character 2, so the activation offset is provably different from anywhere the
  // person moves afterwards.
  const uuid = await enterAtCharacter(page, 2);
  const activation = await caretOffset(page);
  expect(Math.abs(activation - 2), `activation landed at ${activation}`).toBeLessThanOrEqual(1);

  await page.keyboard.press('End');
  const moved = await caretOffset(page);
  expect(moved, 'End did not move the caret to the end').toBe(11);
  const before = await mountEpoch(page);

  // The 2 s reload publishes a brand new snapshot object tree while nothing is pending. Two cycles
  // must not touch either the element or the caret the user just moved.
  await page.waitForTimeout(5_000);
  expect(await mountEpoch(page), 'the reload poll remounted the open editor').toBe(before + 1);
  expect(await caretOffset(page), 'the caret moved while the user was not editing').toBe(moved);
});

test('caret-reset: an interior caret survives the autosave commit of the block being typed into', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretAutosaveActivation ${Date.now()}`);
  const uuid = await enterAtCharacter(page, 2);

  await page.keyboard.press('End');
  expect(await caretOffset(page)).toBe(11);
  const before = await mountEpoch(page);

  // One keystroke makes the pass dirty, so the 700 ms autosave commits this very block under the
  // still-open editing pass.
  await page.keyboard.type('!');
  await page.waitForTimeout(2_500);

  expect(await mountEpoch(page), 'the autosave commit remounted the open editor').toBe(before + 1);
  expect(await caretOffset(page), 'the autosave commit relocated the caret').toBe(12);
  expect(await blockText(page, uuid), 'the next keystroke did not land at the caret').toBe('Hello world!');
});

test('caret-reset: a hard break typed inside the block keeps the caret at the caret', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretHardBreak ${Date.now()}`);
  const uuid = await enterAtCharacter(page, 2);

  // `Enter` inside a block adds a line here (TESSERA-RICH-BLOCK-KEYBOARD), so the live draft grows a
  // break shape that the graph projects differently from the way this renderer serializes it.
  await page.keyboard.press('End');
  expect(await caretOffset(page), 'End did not move the caret to the end').toBe(11);
  await page.keyboard.press('Enter');
  await page.keyboard.type('again');
  const before = await mountEpoch(page);
  const moved = await caretOffset(page);
  expect(moved, 'the caret did not land inside the second line').toBe(5);

  // The autosave commit of that structure must not relocate the caret to where the pass was entered.
  await page.waitForTimeout(2_500);
  expect(await mountEpoch(page), 'the autosave commit of a hard break remounted the open editor').toBe(before + 1);
  expect(await caretOffset(page), 'a hard break commit sent the caret back to the activation point').toBe(5);
  await page.keyboard.type('.');
  expect(await blockText(page, uuid)).toBe('Hello world\nagain.');
});

// A journal day renders its body through a different component tree, so it gets its own coverage of the
// same rule: the offset an editing pass was entered with is applied once, and never again behind the
// person typing — not by the 2 s reload publish, not by a save badge flip, not by another block's commit.
async function openTodayWithBlock(page: import('@playwright/test').Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  const iso = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; })();
  await expect.poll(() => page.locator('[data-journal-date]').getAttribute('data-journal-date'), { timeout: 10_000 }).toBe(iso);
  const blocks = page.locator('[data-block]');
  const before = await blocks.count();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await expect(blocks).toHaveCount(before + 1);
  // Today's day is shared by every scenario in this file, so the block is addressed by its uuid, never by index.
  const uuid = await blocks.last().getAttribute('data-block');
  if (!uuid) throw new Error('the new day block has no uuid');
  const editor = await enterBlock(page, uuid, 0);
  return { editor, uuid };
}

test('caret-reset: a caret moved inside a journal-day block survives a background publish', async ({ page }) => {
  test.setTimeout(180_000);
  const { editor, uuid } = await openTodayWithBlock(page);
  await editor.pressSequentially('Hello world');
  await editor.press('Control+Enter');
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');

  await activateAtCharacter(page, uuid, 2);
  await settledEditor(page, uuid);
  const activation = await caretOffset(page);
  expect(Math.abs(activation - 2), `activation landed at ${activation}`).toBeLessThanOrEqual(1);

  await page.keyboard.press('End');
  const moved = await caretOffset(page);
  expect(moved, 'End did not move the caret to the end').toBe(11);
  const before = await mountEpoch(page);

  // Nothing about this wait touches the document: the 2 s reload republishes the same graph, which
  // re-renders the day body. The remembered entry offset must not be applied a second time.
  await page.waitForTimeout(5_000);
  expect(await mountEpoch(page), 'a background publish remounted the open editor on a day page').toBe(before + 1);
  expect(await caretOffset(page), 'a background publish re-applied the offset the pass was entered at').toBe(moved);
});

test('caret-reset: a journal-day autosave commit keeps the caret at the caret while typing', async ({ page }) => {
  test.setTimeout(180_000);
  const { editor, uuid } = await openTodayWithBlock(page);
  await editor.pressSequentially('Hello world');
  await editor.press('Control+Enter');
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');

  await activateAtCharacter(page, uuid, 2);
  await settledEditor(page, uuid);
  expect(Math.abs((await caretOffset(page)) - 2), 'activation did not land on the activated character').toBeLessThanOrEqual(1);

  await page.keyboard.press('End');
  const before = await mountEpoch(page);
  await page.keyboard.type('!');
  await page.waitForTimeout(2_500);

  expect(await mountEpoch(page), 'the autosave commit remounted the open editor on a day page').toBe(before + 1);
  expect(await caretOffset(page), 'the autosave commit relocated the caret on a day page').toBe(12);
  await page.keyboard.type('?');
  expect(await blockText(page, uuid)).toBe('Hello world!?');
});

// The case that reproduced the report in measurement rather than in theory: a SECOND tab over the same
// graph commits this very block while the first tab is inside a pass. The 2 s reload then delivers a
// block whose content differs from everything this renderer wrote, which used to raise the mount epoch
// under the open pass — measured on the pre-fix surface as `epoch 2 → 1` (the element was replaced) and
// the caret back at the offset the pass was entered at (`16 → 5`). An editing pass must survive it with
// the caret exactly where the person left it; what the other tab wrote reaches them when the pass ends.
test('caret-reset: a foreign commit to the same block leaves the open pass alone', async ({ page, context }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretForeign ${Date.now()}`);
  const uuid = await enterAtCharacter(page, 5);

  await page.keyboard.press('End');
  const moved = await caretOffset(page);
  expect(moved, 'End did not move the caret to the end').toBe(11);
  await page.evaluate((uuid) => {
    const dom = document.querySelector(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
    if (!dom) throw new Error('no mounted block editor to measure');
    (dom as Element & { __foreignProbe?: number }).__foreignProbe = 1;
  }, uuid);

  // Another tab addresses the same page by the same URL and commits a change to the same block. Opening a
  // second renderer over one graph is the slowest thing this harness does, so the wait is generous and the
  // failure says what the second tab actually drew.
  const other = await context.newPage();
  await other.goto(page.url());
  const appeared = await other.locator(`[data-block="${uuid}"]`)
    .waitFor({ state: 'attached', timeout: 30_000 })
    .then(() => true, () => false);
  if (!appeared) {
    throw new Error(`the second tab never showed block ${uuid}; it drew: ${(await other.locator('body').innerText()).slice(0, 300)}`);
  }
  await activateAtCharacter(other, uuid, 0);
  const foreign = await settledEditor(other, uuid);
  await foreign.press('End');
  await foreign.pressSequentially(' FROM-THERE');
  await foreign.press('Control+Enter');
  // Positive proof that a commit really went out — the save badge alone is vacuous, it reads the same
  // when nothing was dirty. The committing tab re-reads its own snapshot and shows the new text.
  await expect.poll(() => blockText(other, uuid), { timeout: 15_000 }).toContain('FROM-THERE');

  // Back in the first tab, two reload cycles go by. Its editor must survive them untouched: what the
  // other writer did may not rebuild the surface this pass is typing into.
  await page.bringToFront();
  await page.waitForTimeout(5_000);

  const sameElement = await page.evaluate((uuid) => {
    const dom = document.querySelector(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
    return (dom as Element & { __foreignProbe?: number } | null)?.__foreignProbe === 1;
  }, uuid);
  expect(sameElement, 'a foreign commit replaced the editor of the open pass').toBe(true);
  expect(await caretOffset(page), 'a foreign commit sent the caret back to where the pass was entered').toBe(moved);

  // And the other writer's text really had arrived in this tab during that wait — it reaches the screen
  // the moment the pass ends rather than under it. Without that, the two assertions above would only
  // prove nothing ever came in.
  await page.keyboard.press('Control+Enter');
  await expect.poll(() => blockText(page, uuid), { timeout: 15_000 }).toContain('FROM-THERE');
});
