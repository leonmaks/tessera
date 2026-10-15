import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for add-autosave-session-restore-zoom, design D5 (tasks 1.4).
//
// Pinned contract: the renderer owns one zoom factor; Ctrl+wheel over the content and
// Ctrl+'=' / Ctrl+'-' / Ctrl+'0' move it on a 0.1 grid inside [0.5 .. 2.0], it is applied as CSS
// `zoom` on <html> and persisted as localStorage['tessera.settings.v1'] =
// {"version":2,"zoom":n,"journalDateFormat":…} (codec v2 per add-journal-date-display-format — a
// registered contract amendment of the original {"version":1,"zoom":n} pin), restored on the next load.
// Today apps/web has no zoom code at all and no settings store exists,
// so every expectation below fails on "the level never moved / the key never appears". The only
// zoom affordances in the product are native Electron menu roles (apps/desktop/src/main.ts), which
// never touch documentElement.style.zoom. Production arrives in tasks 2.5.
//
// Gesture direction is deliberately NOT pinned for the wheel: D5 fixes the step, the clamp and the
// persistence, not which wheel direction means "bigger". Direction is pinned exactly where the
// contract states it — on the keyboard shortcuts below.

const SETTINGS_KEY = 'tessera.settings.v1';

const cssZoom = async (page: Page) =>
  page.evaluate(() => Number.parseFloat((getComputedStyle(document.documentElement) as unknown as { zoom?: string }).zoom ?? '') || 1);

const readSettingsRaw = async (page: Page) => page.evaluate((key: string) => localStorage.getItem(key), SETTINGS_KEY);

type SettingsV1 = { readonly version: unknown; readonly zoom: unknown };
async function readSettings(page: Page): Promise<SettingsV1 | undefined> {
  const raw = await readSettingsRaw(page);
  return raw === null ? undefined : (JSON.parse(raw) as SettingsV1);
}
const tenth = (value: number) => Math.round(value * 10) / 10;

async function openPage(page: Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

async function activate(page: Page) {
  await page.getByRole('textbox', { name: 'Текст блока' }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(1);
  await expect(editor).toBeFocused();
  return editor;
}

test('zoom: ctrl+wheel over the editor changes and persists zoom', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `ZoomWheel ${Date.now()}`);
  const editor = await activate(page);
  await editor.pressSequentially('Zoomed content');
  await editor.press('Control+Enter');
  await awaitSaved(page);

  const initial = await cssZoom(page);
  const area = await page.getByTestId('block-row').first().boundingBox();
  expect(area, 'precondition: there is an editor area to hover').not.toBeNull();
  await page.mouse.move((area?.x ?? 0) + 120, (area?.y ?? 0) + 8);

  await page.keyboard.down('Control');
  for (let step = 0; step < 3; step++) await page.mouse.wheel(0, 120);
  await page.keyboard.up('Control');

  const level = await cssZoom(page);
  expect(Math.abs(level - initial), 'ctrl+wheel must change the CSS zoom of the root element')
    .toBeGreaterThanOrEqual(0.05);
  expect(level).toBeGreaterThanOrEqual(0.5);
  expect(level).toBeLessThanOrEqual(2);

  // The same number must live in the settings store …
  const stored = await readSettings(page);
  // Codec v2 (add-journal-date-display-format D6): the writer always persists the normalized v2
  // shape; the zoom assertions below are unchanged. Registered amendment, not a loosened pin.
  expect(stored?.version, `${SETTINGS_KEY} is versioned`).toBe(2);
  expect(typeof stored?.zoom, 'zoom is stored as a number').toBe('number');
  expect(tenth(Number(stored?.zoom))).toBe(tenth(level));

  // … and be re-applied on the next load.
  await page.reload();
  await expect.poll(() => cssZoom(page), { timeout: 15_000 }).toBeCloseTo(level, 2);
});

test('zoom: keyboard shortcuts step and reset', async ({ page }) => {
  test.setTimeout(180_000);
  await openPage(page, `ZoomKeys ${Date.now()}`);
  const editor = await activate(page);
  await editor.pressSequentially('Keyboard zoom');
  await editor.press('Control+Enter');
  await awaitSaved(page);

  const initial = await cssZoom(page);

  // Ctrl+'=' twice: +0.2 on the 0.1 grid.
  await page.keyboard.press('Control+=');
  await page.keyboard.press('Control+=');
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBeCloseTo(initial + 0.2, 2);
  await expect.poll(async () => tenth(Number((await readSettings(page))?.zoom ?? Number.NaN)), { timeout: 5_000 })
    .toBeCloseTo(initial + 0.2, 2);

  // Ctrl+'-' once: net +0.1.
  await page.keyboard.press('Control+-');
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBeCloseTo(initial + 0.1, 2);
  await expect.poll(async () => tenth(Number((await readSettings(page))?.zoom ?? Number.NaN)), { timeout: 5_000 })
    .toBeCloseTo(initial + 0.1, 2);

  // Ctrl+'0': reset to exactly 1, and the store agrees.
  await page.keyboard.press('Control+0');
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBe(1);
  await expect.poll(async () => Number((await readSettings(page))?.zoom ?? Number.NaN), { timeout: 5_000 }).toBe(1);

  // The graph never learns about the zoom level.
  await expect(page.getByRole('alert')).toHaveCount(0);
});
