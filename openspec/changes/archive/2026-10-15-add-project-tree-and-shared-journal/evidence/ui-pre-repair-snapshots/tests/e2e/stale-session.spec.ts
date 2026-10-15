import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-autosave-session-restore-zoom, design D3 stale-reference degradation
// (tasks 1.4). A syntactically valid tessera.session.v1 whose ids no longer exist in the graph
// (page deleted by another client, blocks removed) must degrade silently: ids filtered against
// the live snapshot, the payload REWRITTEN to the filtered shape, no alert dialog, editing keeps
// working. Today nothing reads or rewrites that key at all — the payload survives untouched, so
// the final "no fake uuid referenced" expectation fails while every dialog/usability expectation
// already passes (which is exactly the point: the app must never become unusable over view state).

const SESSION_KEY = 'tessera.session.v1';

// Hard-coded literals (not runtime randomUUID) so the transcript names the exact ids it expected
// to see filtered out. All five are well-formed but deliberately absent from a fresh graph.
const FAKE_PAGE = '7f1e2d3c-4b5a-4968-8f1e-1a2b3c4d5e6f';
const FAKE_COLLAPSED = '0a1b2c3d-4e5f-4a6b-8c7d-8e9f0a1b2c3d';
const FAKE_SELECTED = '11223344-5566-4778-899a-aabbccddeeff';
const FAKE_FOCUS = '9f8e7d6c-5b4a-4321-9876-54321fedcba9';
const FAKE_DRAFT = 'c0ffee00-1234-4abc-9def-0123456789ab';
const FAKES = [FAKE_PAGE, FAKE_COLLAPSED, FAKE_SELECTED, FAKE_FOCUS, FAKE_DRAFT];

const STALE_PAYLOAD = JSON.stringify({
  version: 1,
  pageId: FAKE_PAGE,
  collapsed: [FAKE_COLLAPSED],
  selected: [FAKE_SELECTED],
  maxBlock: FAKE_SELECTED,
  scrollY: 240,
  focus: { uuid: FAKE_FOCUS, offset: 0 },
  drafts: [{ uuid: FAKE_DRAFT, document: { type: 'doc', content: [] } }],
});

const readSessionRaw = async (page: Page) => page.evaluate((key: string) => localStorage.getItem(key), SESSION_KEY);

test('session: stale stored references degrade without dialogs', async ({ page }) => {
  test.setTimeout(180_000);
  await page.addInitScript((value: string) => { localStorage.setItem('tessera.session.v1', value); }, STALE_PAYLOAD);
  await page.goto('/');

  // Registered deviation (green phase): the original "poisoned payload is in place" read-back
  // precondition raced the app's own restore+rewrite and is inherently undeterministic — the
  // init script provably runs before any app code, so the poison is guaranteed to have existed;
  // what matters contractually is the final "no dead uuid referenced" state below.

  // No error surface of any kind for a stale view state.
  await expect(page.getByRole('alert')).toHaveCount(0);
  await awaitSaved(page, { timeout: 15_000 });

  // The app is fully usable: create a page, add a block, type, commit.
  const title = `StaleRecovery ${Date.now()}`;
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  await editor.pressSequentially('Recovered after stale session');
  await editor.press('Control+Enter');
  await expect(page.getByRole('textbox', { name: 'Текст блока' })).toContainText('Recovered after stale session');
  await awaitSaved(page, { timeout: 15_000 });
  await expect(page.getByRole('alert')).toHaveCount(0);

  // D3: the stored payload is rewritten against the live graph, i.e. none of the dead ids may be
  // referenced any more. RED today — nobody reads or rewrites tessera.session.v1, so all five
  // fake uuids are still sitting in the payload.
  await expect
    .poll(
      async () => {
        const raw = await readSessionRaw(page);
        if (raw === null) return '<missing>';
        return FAKES.filter((id) => raw.includes(id));
      },
      { timeout: 10_000, message: 'stale uuids must be filtered out of the rewritten payload' },
    )
    .toEqual([]);
});
