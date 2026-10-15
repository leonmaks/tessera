import { expect, test } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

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
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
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
  await awaitSaved(page);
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
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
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
  await awaitSaved(page);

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
  await awaitSaved(page);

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
  test.setTimeout(240_000);
  await openPage(page, `CaretForeign ${Date.now()}`);
  const uuid = await enterAtCharacter(page, 5);

  // A second, idle block serves as the delivery signal: when the other tab commits to it, the first
  // tab renders its new text the moment the poll delivers the revision — proof that the foreign data
  // reached THIS renderer, so the pass-survival assertions below can never pass vacuously.
  const blockCount = await page.locator('[data-block]').count();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  // `[data-block]` resolves against whatever is in the DOM right now, so addressing "the last one"
  // races the creation roundtrip and silently grabs the previous block. Wait for the NEXT index.
  const anchorRow = page.locator('[data-block]').nth(blockCount);
  await anchorRow.waitFor({ state: 'attached', timeout: 15_000 });
  const anchor = await anchorRow.getAttribute('data-block');
  if (!anchor) throw new Error('the anchor block has no uuid');
  // The fresh editor mounts with the pass open; pressSequentially focuses it itself, so no
  // focus-state assertion is needed here — only that the surface exists.
  const anchorLive = page.locator(`[data-block="${anchor}"][aria-label="Rich текст блока"]`);
  await anchorLive.waitFor({ state: 'visible', timeout: 15_000 });
  await anchorLive.pressSequentially('signal');
  await anchorLive.press('Control+Enter');
  await awaitSaved(page);

  await page.locator(`[data-block="${uuid}"][aria-label="Текст блока"]`).waitFor({ state: 'visible', timeout: 15_000 });
  await activateAtCharacter(page, uuid, 5);
  await settledEditor(page, uuid);

  await page.keyboard.press('End');
  const moved = await caretOffset(page);
  expect(moved, 'End did not move the caret to the end').toBe(11);
  await page.evaluate((uuid) => {
    const dom = document.querySelector(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
    if (!dom) throw new Error('no mounted block editor to measure');
    (dom as Element & { __foreignProbe?: number }).__foreignProbe = 1;
  }, uuid);

  // Another tab addresses the same page by the same URL and commits to BOTH blocks: the idle one
  // first (the delivery signal), then the one whose editing pass is open in the first tab. Opening a
  // second renderer over one graph is the slowest thing this harness does, so the wait is generous and
  // the failure says what the second tab actually drew.
  const other = await context.newPage();
  await other.goto(page.url());
  const appeared = await other.locator(`[data-block="${anchor}"]`)
    .waitFor({ state: 'attached', timeout: 30_000 })
    .then(() => true, () => false);
  if (!appeared) {
    throw new Error(`the second tab never showed the anchor block; it drew: ${(await other.locator('body').innerText()).slice(0, 300)}`);
  }
  await activateAtCharacter(other, anchor, 0);
  const foreignAnchor = await settledEditor(other, anchor);
  await foreignAnchor.press('End');
  await foreignAnchor.pressSequentially(' SIGNAL');
  await foreignAnchor.press('Control+Enter');
  // Positive proof that a commit really went out — the save badge alone is vacuous, it reads the same
  // when nothing was dirty. The committing tab re-reads its own snapshot and shows the new text.
  await expect.poll(() => blockText(other, anchor), { timeout: 15_000 }).toContain('SIGNAL');
  // The publish reaches the screen a beat before this tab's own commit bookkeeping finishes; that
  // trailing bookkeeping must not kill a pass opened afterwards, but here its survival is the next
  // scenario's subject — this one measures the OTHER tab's remount, so let the tail settle first.
  await other.waitForTimeout(600);

  await activateAtCharacter(other, uuid, 0);
  const foreign = await settledEditor(other, uuid);
  await foreign.press('End');
  await foreign.pressSequentially(' FROM-THERE');
  await foreign.press('Control+Enter');
  await expect.poll(() => blockText(other, uuid), { timeout: 15_000 }).toContain('FROM-THERE');
  // Back in the first tab, the delivery of the ANCHOR commit is the clock: the moment this tab shows
  // the other writer's idle-block text, its graph view contains the whole foreign batch — including
  // the commit aimed at the open pass. Two extra cycles pass before anything is asserted.
  await page.bringToFront();
  await expect.poll(() => page.evaluate(() => document.body.innerText), { timeout: 20_000 }).toContain('SIGNAL');
  await page.waitForTimeout(4_000);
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

// The tail of a commit is deferred through the save queue, and for a moment it still remembers the
// gesture that queued it. If a pass is opened in that window — on ANY block — the tail's unconditional
// "editing is over" used to tear the new pass down: the editor under the fresh caret unmounted with no
// visible cause, and the person's next keystrokes went nowhere (this is the "caret several actions
// back" report's second channel; the first is measured by the scenario above). Here the pass opens
// within one beat of the publish that confirmed the previous commit, exactly when that tail lands.
test('caret-reset: a pass opened on the heels of a commit outlives that commit', async ({ page, context }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretHeels ${Date.now()}`);
  // The first block mounts through the page-creation roundtrip; a count taken earlier races it and
  // makes nth(before) name the FIRST block — the exact mis-addressing this helper set exists to avoid.
  await page.locator('[data-block]').first().waitFor({ state: 'attached', timeout: 15_000 });
  // The neighbour is created and committed FIRST, so that the later activation has an idle target
  // whose surface swap is long over.
  const before = await page.locator('[data-block]').count();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const anchorRow = page.locator('[data-block]').nth(before);
  await anchorRow.waitFor({ state: 'attached', timeout: 15_000 });
  const anchor = await anchorRow.getAttribute('data-block');
  if (!anchor) throw new Error('the anchor block has no uuid');
  const anchorLive = page.locator(`[data-block="${anchor}"][aria-label="Rich текст блока"]`);
  await anchorLive.waitFor({ state: 'visible', timeout: 15_000 });
  await anchorLive.pressSequentially('anchor');
  await anchorLive.press('Control+Enter');
  await awaitSaved(page);

  const uuid = await enterAtCharacter(page, 5);

  // The second tab commits to the anchor and immediately opens a pass on the first block.
  const other = await context.newPage();
  await other.goto(page.url());
  await other.locator(`[data-block="${uuid}"][aria-label="Текст блока"]`).waitFor({ state: 'visible', timeout: 30_000 });
  await activateAtCharacter(other, anchor, 0);
  const editorAnchor = await settledEditor(other, anchor);
  await editorAnchor.press('End');
  await editorAnchor.pressSequentially(' SIGNAL');
  await editorAnchor.press('Control+Enter');
  await expect.poll(() => blockText(other, anchor), { timeout: 15_000 }).toContain('SIGNAL');

  await activateAtCharacter(other, uuid, 0);
  const reopened = await settledEditor(other, uuid);
  // No further input here: if the previous commit's tail tears this pass down, the element count is
  // what moves, seconds before any key would notice. On the pre-guard build the tail lands inside
  // this window and drops the editor; with the guard the pass holds and stays usable.
  await other.waitForTimeout(2_500);
  expect(await other.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`).count(), 'the previous commit tore down the pass opened right after it').toBe(1);
  await reopened.press('End');
  await reopened.pressSequentially('!');
  expect(await blockText(other, uuid)).toBe('Hello world!');
});

// The operator pins a stronger rule than "the caret stays": while a pass is open the renderer must not
// repaint anything OUTSIDE the edited block (measured in the live UI as the "+ Добавить блок" button
// below the block flickering on every save/repaint cycle), unless the block itself changes height. The
// typed text is deliberately Cyrillic — that is the IME-shaped input path the report comes from — and
// each keystroke is followed by an exact caret check, because the reported jump lands a few actions
// back, not at the activation point.
test('caret-reset: rapid cyrillic typing across autosave commits moves neither the caret nor the page around it', async ({ page }) => {
  test.setTimeout(240_000);
  await openPage(page, `CaretRapid ${Date.now()}`);
  // A second read-only block below, so the "outside the block" surface exists to watch. Its creation
  // takes the pass and briefly replaces the first block's surface (editor↔read-only swap), so the
  // first block is entered only once its own surface is stably back on screen.
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const first = await page.locator('[data-block]').first().getAttribute('data-block');
  if (!first) throw new Error('the first block has no uuid');
  await expect(page.locator(`[data-block="${first}"][aria-label="Текст блока"]`)).toBeVisible({ timeout: 15_000 });
  await enterAtCharacter(page, 3);
  await expect(page.locator(`[data-block="${first}"][aria-label="Rich текст блока"]`)).toBeVisible({ timeout: 15_000 });
  const mountedOnce = await mountEpoch(page);
  // 'Hello world' is on screen; End pins the caret to its end regardless of where the entry landed.
  await page.keyboard.press('End');
  const base = await caretOffset(page);
  expect(base, 'End did not move the caret to the end').toBe(11);

  // Nodes outside the edited block that must survive the whole pass untouched: the read-only
  // neighbour below and the add-block control under the list. They are marked through their own
  // element handles once Playwright sees them, so the marking cannot race a re-render.
  const neighbour = page.locator('[data-block][aria-label="Текст блока"]').first();
  const addButton = page.getByRole('button', { name: 'Добавить блок' });
  await expect(neighbour).toHaveCount(1);
  await expect(addButton).toHaveCount(1);
  await neighbour.evaluate(element => { (element as Element & { __caretSentinel?: number }).__caretSentinel = 1; });
  await addButton.evaluate(element => { (element as Element & { __caretSentinel?: number }).__caretSentinel = 2; });
  const sentinelIds = [1, 2];
  const sentinelState = () => page.evaluate(() => [...document.querySelectorAll('[data-block], button')]
    .filter(node => (node as Element & { __caretSentinel?: number }).__caretSentinel)
    .map(node => ({
      id: (node as Element & { __caretSentinel?: number }).__caretSentinel,
      rect: (({ width, height, top }) => ({ width, height, top }))(node.getBoundingClientRect())
    })));
  const before = await sentinelState();

  // Ten Cyrillic characters, one at a time, straight through two autosave windows. After every
  // keystroke the caret must sit exactly one further — never a few actions back.
  let typed = 0;
  for (const character of 'доброеутро') {
    await page.keyboard.insertText(character);
    typed += 1;
    await page.waitForTimeout(120);
    const expected = base + typed;
    const now = await caretOffset(page);
    expect(now, `after inserting '${character}' the caret sat at ${now}, not ${expected}`).toBe(expected);
  }

  // Arrow navigation inside the same pass, then more typing over it.
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  const afterArrows = await caretOffset(page);
  expect(afterArrows, 'three ArrowLeft presses did not move the caret back by three').toBe(base + typed - 3);
  await page.keyboard.insertText('X');
  expect(await caretOffset(page), 'typing over an arrow-moved caret did not land after the X').toBe(afterArrows + 1);

  // Two save cycles and a background publish later, everything holds: the caret, the editor element
  // itself, and the geometry of every node below the block.
  await page.waitForTimeout(2_500);
  expect(await caretOffset(page), 'the save/publish cycle relocated the caret').toBe(afterArrows + 1);
  expect(await mountEpoch(page), 'the save/publish cycle remounted the open editor').toBe(mountedOnce + 1);
  const after = await sentinelState();
  for (let index = 0; index < sentinelIds.length; index++) {
    expect(after[index]?.id, `sentinel ${index + 1} lost its identity during the pass`).toBe(sentinelIds[index]);
    expect(after[index]?.rect, `sentinel ${index + 1} was redrawn (geometry changed) during the pass`).toEqual(before[index]?.rect);
  }
  await page.keyboard.type('!');
  // The X went in three characters before the end ('…у|тро'), and the '!' right after it.
  expect(await blockText(page, first)).toContain('доброеуX!тро');
});
