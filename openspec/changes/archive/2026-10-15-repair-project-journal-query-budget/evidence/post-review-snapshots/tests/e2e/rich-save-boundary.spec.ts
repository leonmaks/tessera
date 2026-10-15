import { expect, test } from '@playwright/test';
import { editorReplySchema } from '@tessera-ts/domain';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (fix-rich-save-boundary-and-layout).
// title prefix "save-boundary:" is significant — tasks/BDD spawn this file with a grep on
// these exact titles (see tests/bdd/steps/editor.steps.ts), so a renamed or unexecuted test
// cannot turn the BDD gate green silently.

const edited = (page: import('@playwright/test').Page) =>
  page.evaluate(async () =>
    (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' }))
      .json());

const persistedContent = async (page: import('@playwright/test').Page, pageUuid: string, prefix: string) => {
  const reply = editorReplySchema.parse(await edited(page));
  return reply.snapshot.blocks.find((b) => b.page === pageUuid && b.content.startsWith(prefix))?.content ?? '<absent>';
};

const pageUuid = async (page: import('@playwright/test').Page, title: string) => {
  const reply = editorReplySchema.parse(await edited(page));
  const found = reply.snapshot.pages.find((p) => p.content === title);
  if (!found) throw new Error(`page "${title}" not found in snapshot`);
  return found.uuid;
};

const readonlyBlock = (page: import('@playwright/test').Page, index = 0) =>
  page.getByRole('textbox', { name: 'Текст блока' }).nth(index);
const activeEditor = (page: import('@playwright/test').Page) =>
  page.getByRole('textbox', { name: 'Rich текст блока' });

async function openPage(page: import('@playwright/test').Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

/** Activates the block at `index` through the shipped surface and returns the mounted editor. */
async function activate(page: import('@playwright/test').Page, index = 0) {
  await readonlyBlock(page, index).click();
  const editor = activeEditor(page);
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

async function commit(page: import('@playwright/test').Page, editor: import('@playwright/test').Locator) {
  await editor.press('Control+Enter');
  await awaitSaved(page);
  await expect(activeEditor(page)).toHaveCount(0);
}

// The wire-level rejection text the worker really produces for an out-of-schema mark
// (measured at proposal time: link/code marks are rejected with this string).
const REJECTION = 'Invalid rich block document: content.0 Invalid input';

test('save-boundary: default shortcut formatting cannot break the block save', async ({ page }) => {
  test.setTimeout(180_000);
  const title = `ShortcutGuard ${Date.now()}`;
  await openPage(page, title);
  const pageId = await pageUuid(page, title);
  const editor = await activate(page);
  await editor.pressSequentially('Guard text');
  // Select the first word and apply every default mark shortcut whose mark the canonical
  // schema cannot represent (Ctrl+E code, Ctrl+U underline). The contract: none of them may
  // leave a document the boundary rejects — the commit must simply succeed.
  await editor.press('Home');
  for (let i = 0; i < 5; i++) await editor.press('Shift+ArrowRight');
  await editor.press('Control+e');
  await editor.press('Control+u');
  await commit(page, editor);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await persistedContent(page, pageId, 'Guard')).toBe('Guard text');
});

test('save-boundary: a rejected save is reported with its reason and retry stays honest', async ({ page }) => {
  test.setTimeout(180_000);
  await page.route('**/local/editor', async (route) => {
    const request = route.request();
    const body = request.postData() ?? '';
    if (request.method() === 'POST' && body.includes('block.content.set')) {
      await route.fulfill({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: REJECTION }) });
      return;
    }
    await route.continue();
  });
  await openPage(page, `RejectedSave ${Date.now()}`);
  const editor = await activate(page);
  await editor.pressSequentially('Rejected draft');
  await editor.press('Control+Enter');

  // The save failure surfaces through the alert banner (the bar itself stays silent about saving).
  await expect(page.getByRole('alert')).toBeVisible();
  // The server reason must stay in the report …
  await expect(page.getByRole('alert')).toContainText(REJECTION);
  // … and it must be explained to the user as a rejected block save, not dumped as a bare
  // parser string (RED today: the renderer forwards the raw exception text verbatim).
  await expect(page.getByRole('alert')).toContainText(/отклон|отверг/i);

  // Retrying the very same rejected content must not masquerade as progress.
  await page.getByRole('button', { name: 'Повторить сохранение' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page.getByRole('alert')).toContainText(REJECTION);
});

test('save-boundary: committed list content is visible again after reload without activation', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `OpaqueView ${Date.now()}`);
  const editor = await activate(page);
  await editor.pressSequentially('Alpha item');
  await editor.press('Enter');
  await editor.pressSequentially('Beta item');
  // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  await page.locator('.rich-toolbar button[aria-label="Список"]').click();
  // bulletList is stored opaque and IS accepted by the boundary today; what is lost is its
  // readable projection (documentToPlainText returns ""), so the read view goes blank.
  await commit(page, editor);
  await page.reload();
  const shown = readonlyBlock(page);
  await expect(shown).toBeVisible();
  await expect(shown).toContainText(/Alpha item/);
  await expect(shown).toContainText(/Beta item/);
  // Projection must not "fix" blankness by silently activating the editor.
  await expect(activeEditor(page)).toHaveCount(0);
});

test('save-boundary: heading toolbar edits persist through the boundary', async ({ page }) => {
  test.setTimeout(180_000);
  // The H2 button produces TipTap's editor-native `attrs.level` shape; §3 of
  // TESSERA-IMMEDIATE-SAVE-STATE-RESTORE-ZOOM pins that the draft boundary canonicalizes it to
  // the domain's style.fontSize vocabulary, so a heading edit saves like any other edit instead
  // of becoming a permanently rejected draft that dead-locks every later command.
  const title = `HeadingSave ${Date.now()}`;
  await openPage(page, title);
  const pageId = await pageUuid(page, title);
  const editor = await activate(page);
  // add-editor-menu: панель форматирования теперь скрыта по умолчанию — раскрываем её шорткатом.
  await page.keyboard.press('Control+Shift+p');
  await expect(page.locator('.rich-block-wrap .rich-toolbar')).toHaveCount(1);
  await page.locator('.rich-toolbar button[aria-label="Заголовок 2"]').click();
  await editor.pressSequentially('Savable heading');
  await commit(page, editor);
  await expect(page.getByRole('alert')).toHaveCount(0);
  expect(await persistedContent(page, pageId, 'Savable')).toBe('Savable heading');
  const reply = editorReplySchema.parse(await edited(page));
  const stored = reply.snapshot.blocks.find((b) => b.page === pageId && b.content.startsWith('Savable')) as unknown as { document?: unknown } | undefined;
  expect(stored?.document).toBeDefined();
  expect(JSON.stringify(stored!.document)).not.toContain('"level"');
  await page.reload();
  await expect(readonlyBlock(page)).toContainText('Savable heading');
});
