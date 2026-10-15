import { expect, test, type Page } from '@playwright/test';
import { editorReplySchema } from '@tessera-ts/domain';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-autosave-session-restore-zoom, design D1 (tasks 1.4).
//
// Today apps/web/src/main.tsx commits a pending rich draft ONLY from an explicit path:
// Ctrl+Enter (commitRich), Ctrl+S (task(flush)), the pre-command flush() and the desktop
// close-'save' reply. There is no idle timer, so a paused editing burst stays in the
// `pending` map forever and the status never reaches «Все изменения сохранены». Every
// expectation below therefore has to fail today on the status/revision assertions — never
// on a missing control. Production arrives in tasks 2.1; nothing here stubs it.
//
// Accessible-name note (copied from rich-save-boundary.spec.ts): getByRole name matching is
// a case-insensitive substring test, so "Текст блока" selects read-only surfaces AND the one
// mounted TipTap editor ("Rich текст блока"), always in DOM/block order.

const snapshot = async (page: Page) =>
  editorReplySchema.parse(
    await page.evaluate(async () =>
      (await fetch('/local/editor', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'null' })).json()),
  ).snapshot;

const revision = async (page: Page) => (await snapshot(page)).revision;

const blockSurface = (page: Page, index = 0) => page.getByRole('textbox', { name: 'Текст блока' }).nth(index);
const activeEditor = (page: Page) => page.getByRole('textbox', { name: 'Rich текст блока' });

async function openPage(page: Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

/** Activates the block at `index` through the shipped surface and returns the mounted editor. */
async function activate(page: Page, index = 0) {
  await blockSurface(page, index).click();
  const editor = activeEditor(page);
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

test('autosave: paused typing commits the draft without any user action', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `AutosavePause ${Date.now()}`);
  const editor = await activate(page);
  await editor.pressSequentially('Autosaved text');

  // Deliberate absence: no Control+Enter, no Ctrl+S, no blur trick, no button click anywhere
  // below. D1 promises the ~700 ms idle debounce commits through the same semantic command.
  // An idle editing burst must commit itself.
  await awaitSaved(page, { timeout: 15_000 });

  const settled = await revision(page);
  // The debounce must be coalesced, not repeating: the same document cannot be committed twice.
  await page.waitForTimeout(1_500);
  expect(await revision(page), 'the idle flush must not commit the same draft again').toBe(settled);

  await page.reload();
  await expect(blockSurface(page)).toContainText('Autosaved text');
});

test('autosave: manual save after autosave coalesces into one revision', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `AutosaveCoalesce ${Date.now()}`);
  const before = await revision(page);

  const editor = await activate(page);
  await editor.pressSequentially('Coalesced text');
  // The idle debounce must commit first.
  await awaitSaved(page, { timeout: 15_000 });
  const afterAutosave = await revision(page);
  expect(afterAutosave - before, 'one editing burst is one transaction').toBe(1);

  // An explicit Ctrl+Enter on already-settled content is a no-op for the graph: the manual
  // path coalesces with the autosave instead of re-writing identical content.
  await editor.press('Control+Enter');
  await expect(page.getByRole('alert')).toHaveCount(0);
  await awaitSaved(page, { timeout: 15_000 });
  expect(await revision(page) - before, 'a redundant manual save must not advance the revision').toBe(1);
});
