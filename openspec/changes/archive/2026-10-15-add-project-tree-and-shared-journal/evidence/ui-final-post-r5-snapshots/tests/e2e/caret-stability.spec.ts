import { expect, test } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Permanent regression fixture for the open finding TESSERA-CARET-JUMPS-TO-START: while an editing
// pass stays open, nothing the renderer does around the editor may relocate the caret. The operator's
// observation is "as soon as I start editing a block the cursor keeps jumping back to the beginning",
// which is the one caret class no earlier suite covered: every caret assertion in interior-edit.spec.ts
// finishes its edit and commits BEFORE an autosave burst can land, and none of them ever checked that
// the caret belongs where the pointer clicked.

const block = (page: import('@playwright/test').Page, index = 0) => page.locator('[data-block]').nth(index);

/** Collapsed caret offset inside its text node; -1 unless the caret is a collapsed text-node caret. */
const caretOffset = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const selection = document.getSelection();
  return selection && selection.isCollapsed && selection.anchorNode?.nodeType === Node.TEXT_NODE ? selection.anchorOffset : -1;
});

/**
 * Mount epoch of the live editor surface. The counter lives on the contenteditable element itself,
 * so a value that keeps growing proves the SAME element survived and a value that falls back to 1
 * proves React replaced the element (an editor remount) under the open editing pass.
 */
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

/** Viewport point at the middle of the character at `index` of the block's rendered text. */
const characterPoint = async (page: import('@playwright/test').Page, uuid: string, index: number) => {
  const point = await page.evaluate(({ uuid, index }) => {
    const surface = document.querySelector(`[data-block="${uuid}"][aria-label="Текст блока"]`);
    const text = surface?.firstChild;
    if (!text || text.nodeType !== Node.TEXT_NODE || (text as Text).data.length <= index) return null;
    const range = document.createRange();
    range.setStart(text, index);
    range.setEnd(text, index + 1);
    const box = range.getBoundingClientRect();
    return { x: (box.left + box.right) / 2, y: box.top + box.height / 2 };
  }, { uuid, index });
  if (!point) throw new Error(`character ${index} of block ${uuid} has no box`);
  return point;
};

async function activate(page: import('@playwright/test').Page, index: number) {
  const uuid = await block(page, index).getAttribute('data-block');
  await block(page, index).click();
  const editor = page.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

async function openPage(page: import('@playwright/test').Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

test('caret-stability: caret stays put across a background autosave commit of the same block', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretAutosave ${Date.now()}`);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');

  // The caret is proven interior AFTER a pause longer than the 700 ms autosave window, so the
  // background commit has definitely landed under the still-open editing pass.
  await expect.poll(() => caretOffset(page)).toBe(11);
  const before = await mountEpoch(page);
  await page.waitForTimeout(2_500);

  // The background commit must not replace the editor element the user is typing into.
  expect(await mountEpoch(page), 'background autosave remounted the open editor').toBe(before + 1);
  await expect.poll(() => caretOffset(page)).toBe(11);

  // Move to an interior caret and let another autosave burst land after the edit.
  await editor.press('Home');
  for (let i = 0; i < 6; i++) await editor.press('ArrowRight', { delay: 40 });
  await expect.poll(() => caretOffset(page)).toBe(6);
  await editor.pressSequentially(',');
  await page.waitForTimeout(2_500);

  // The user's caret position survives the background commit.
  expect(await caretOffset(page)).toBe(7);

  // The next keystroke lands where the user left the caret, not at the start of the block.
  await editor.pressSequentially('!');
  await expect(block(page)).toHaveText('Hello ,!world');
});

test('caret-stability: clicking inside a committed block puts the caret where it was clicked', async ({ page }) => {
  test.setTimeout(180_000);
  const title = `CaretClick ${Date.now()}`;
  await openPage(page, title);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Control+Enter');
  await awaitSaved(page);

  // Click into the middle of the character 'w' — index 6 of "Hello world".
  const uuid = await block(page).getAttribute('data-block');
  if (!uuid) throw new Error('block has no uuid');
  const point = await characterPoint(page, uuid, 6);
  await page.mouse.click(point.x, point.y);

  const mounted = page.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  await expect(mounted).toHaveCount(1);
  await expect(mounted).toBeFocused();

  // The caret belongs at the clicked character, not at the beginning of the block.
  const offset = await caretOffset(page);
  expect(Math.abs(offset - 6), `caret landed at ${offset} instead of the clicked character`).toBeLessThanOrEqual(1);

  // And it is a real caret: what the user types next goes there, not at the start of the block.
  await page.keyboard.type('-X-');
  const typed = await block(page).innerText();
  expect(typed).toMatch(/^Hello /);
  expect(typed).toContain('-X-');
});

test('caret-stability: Ctrl+Home and Ctrl+End move the caret to the ends of the block', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `CaretJump ${Date.now()}`);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Enter');
  await editor.pressSequentially('again');

  // After typing, the caret sits at the end of the second line — inside the "again" run.
  await expect.poll(() => caretOffset(page)).toBe(5);

  // The whole-block jumps belong to the user: neither ProseMirror nor the browser performs them
  // inside a contenteditable on its own, and a silent key is indistinguishable from a frozen editor.
  await editor.press('Control+Home');
  await expect.poll(() => caretOffset(page)).toBe(0);
  await editor.pressSequentially('>');
  await editor.press('Control+End');
  await expect.poll(() => caretOffset(page)).toBe(5);
  await editor.pressSequentially('.');

  const text = await block(page).innerText();
  expect(text.startsWith('>Hello world'), text).toBe(true);
  expect(text.endsWith('again.'), text).toBe(true);
});
