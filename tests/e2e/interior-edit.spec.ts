import { expect, test } from '@playwright/test';
import { editorReplySchema } from '@tessera-ts/domain';

// Permanent regression fixture for the open finding TESSERA-INTERIOR-EDIT-LINEBREAK:
// an ordinary character edit at an interior caret must not introduce a structural line
// break into the persisted block content. The caret position is proven through the DOM
// selection before each edit, because a silently drifted offset would turn an interior
// edit into an append and weaken what this test claims.
//
// title prefix "interior-edit:" is significant — tasks/BDD spawn this file with a grep on
// that substring to prove the scenario actually executed (see tests/bdd/steps/editor.steps.ts).

const edited = (page: import('@playwright/test').Page) =>
  page.evaluate(async () =>
    (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' }))
      .json());

/** Reads the persisted plain-text content of the block whose content starts with a given fragment. */
const persistedContent = async (page: import('@playwright/test').Page, prefix: string) => {
  const reply = editorReplySchema.parse(await edited(page));
  return reply.snapshot.blocks.find((b) => b.content.startsWith(prefix))?.content ?? '<absent>';
};

const block = (page: import('@playwright/test').Page, index = 0) => page.locator('[data-block]').nth(index);
const activeEditor = (page: import('@playwright/test').Page) => page.locator('[data-block][aria-label="Rich текст блока"]');

/** Collapsed caret offset inside its text node; -1 unless the caret is a collapsed text-node caret. */
const caretOffset = (page: import('@playwright/test').Page) => page.evaluate(() => {
  const selection = document.getSelection();
  return selection && selection.isCollapsed && selection.anchorNode?.nodeType === Node.TEXT_NODE ? selection.anchorOffset : -1;
});

/** Activates a block through the shipped surface and returns the mounted TipTap editor. */
async function activate(page: import('@playwright/test').Page, index: number) {
  const uuid = await block(page, index).getAttribute('data-block');
  await block(page, index).click();
  const editor = page.locator(`[data-block="${uuid}"][aria-label="Rich текст блока"]`);
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

/** Commits through the shipped surface (Ctrl+Enter, wait for saved) and asserts the editor unmounts. */
async function commit(page: import('@playwright/test').Page, editor: import('@playwright/test').Locator) {
  await editor.press('Control+Enter');
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
  await expect(activeEditor(page)).toHaveCount(0);
}

async function openPage(page: import('@playwright/test').Page, title: string) {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

test('interior-edit: an interior Delete removes exactly one character with no extra line break', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `InteriorDelete ${Date.now()}`);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Enter');
  await editor.pressSequentially('again');
  await commit(page, editor);
  // Persisted before the interior edit: two lines inside the same block (byte-pinned from green output —
  // the fixed build carries no trailing hardBreak, so there is no trailing "\n").
  expect(await persistedContent(page, 'Hello')).toBe('Hello world\nagain');

  // Second pass: prove interior caret (offset 6 of the first line) and delete the 'w'.
  const editor2 = await activate(page, 0);
  await editor2.press('Control+Home');
  await expect.poll(() => caretOffset(page)).toBe(0);
  for (let i = 0; i < 6; i++) await editor2.press('ArrowRight', { delay: 40 });
  await expect.poll(() => caretOffset(page)).toBe(6);
  await editor2.press('Delete');
  await commit(page, editor2);

  // Exactly the character is gone; NO line break appeared at the edit position.
  expect(await persistedContent(page, 'Hello')).toBe('Hello orld\nagain');
  await expect(block(page)).toHaveText('Hello orld\nagain');
});

test('interior-edit: an interior Backspace removes exactly one character with no extra line break', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `InteriorBackspace ${Date.now()}`);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Enter');
  await editor.pressSequentially('again');
  await commit(page, editor);

  // Caret at offset 7 (after 'Hello w'), Backspace removes the 'w'.
  const editor2 = await activate(page, 0);
  await editor2.press('Control+Home');
  await expect.poll(() => caretOffset(page)).toBe(0);
  for (let i = 0; i < 7; i++) await editor2.press('ArrowRight', { delay: 40 });
  await expect.poll(() => caretOffset(page)).toBe(7);
  await editor2.press('Backspace');
  await commit(page, editor2);

  expect(await persistedContent(page, 'Hello')).toBe('Hello orld\nagain');
  await expect(block(page)).toHaveText('Hello orld\nagain');
});

test('interior-edit: a plain insertion at an interior caret persists exactly the edited text', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `InteriorInsert ${Date.now()}`);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Enter');
  await editor.pressSequentially('again');
  await commit(page, editor);

  // Caret at offset 6 (after "Hello "), insert ',' → "Hello ,world".
  const editor2 = await activate(page, 0);
  await editor2.press('Control+Home');
  await expect.poll(() => caretOffset(page)).toBe(0);
  for (let i = 0; i < 6; i++) await editor2.press('ArrowRight', { delay: 40 });
  await expect.poll(() => caretOffset(page)).toBe(6);
  await editor2.type(',');
  await commit(page, editor2);

  expect(await persistedContent(page, 'Hello')).toBe('Hello ,world\nagain');
  await expect(block(page)).toHaveText('Hello ,world\nagain');
});

test('interior-edit: recommitting an unchanged block preserves persisted content byte-for-byte', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `Reopen ${Date.now()}`);
  const editor = await activate(page, 0);
  await editor.pressSequentially('Hello world');
  await editor.press('Enter');
  await editor.pressSequentially('again');
  await commit(page, editor);
  const before = await persistedContent(page, 'Hello');

  // Re-activate and commit again without any edit.
  const editor2 = await activate(page, 0);
  await commit(page, editor2);

  expect(await persistedContent(page, 'Hello')).toBe(before);
});