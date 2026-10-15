import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// Red baseline for refine-zoom-and-journal-pages (tasks 1.2).
//
// Pinned contract: zoom keeps its renderer-owned settings-store mechanism, but the shell now
// RELAYOUTS at every level — the viewport-locked column equals the real window height above and
// below level one (today `100vh` ignores root zoom: at 1.3 the app renders 936px in a 720px window
// and the bottom is clipped; at 0.7 it leaves a dead band), and ctrl+wheel deltas accumulate so a
// trackpad-style glide of twelve deltaY=25 events moves the level by exactly two 0.1 steps instead
// of twelve. The pointer-to-caret mapping over zoomed text stays exact.
//
// Before production every assertion below fails on the measured geometry, never on infrastructure.

const cssZoom = async (page: Page) =>
  page.evaluate(() => Number.parseFloat((getComputedStyle(document.documentElement) as unknown as { zoom?: string }).zoom ?? '') || 1);

async function seedBlock(page: Page, title: string, text: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await page.getByRole('textbox', { name: 'Текст блока' }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await expect(editor).toHaveCount(1);
  await editor.fill(text);
  await editor.press('Control+Enter');
  await awaitSaved(page);
}

async function shellGeometry(page: Page) {
  return page.evaluate(() => {
    const app = document.querySelector('.app')!.getBoundingClientRect();
    return { appHeight: app.height, appBottom: app.bottom, innerHeight: window.innerHeight, scrollH: document.documentElement.scrollHeight };
  });
}

test('zoom: the shell fills the viewport above and below level one', async ({ page }) => {
  test.setTimeout(180_000);
  await seedBlock(page, `ZoomShell ${Date.now()}`, 'Геометрия при зуме');

  for (let step = 0; step < 3; step++) await page.keyboard.press('Control+=');
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBeCloseTo(1.3, 2);
  await expect.poll(async () => (await shellGeometry(page)).appHeight, { timeout: 5_000 })
    .toBeCloseTo((await shellGeometry(page)).innerHeight, 0);
  const raised = await shellGeometry(page);
  expect(Math.abs(raised.appHeight - raised.innerHeight), 'оболочка равна окну при зуме 1.3').toBeLessThanOrEqual(2);
  expect(raised.scrollH, 'документ не даёт вертикального переполнения при зуме 1.3').toBeLessThanOrEqual(raised.innerHeight + 2);

  for (let step = 0; step < 6; step++) await page.keyboard.press('Control+-');
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBeCloseTo(0.7, 2);
  await expect.poll(async () => (await shellGeometry(page)).appHeight, { timeout: 5_000 })
    .toBeCloseTo((await shellGeometry(page)).innerHeight, 0);
  const lowered = await shellGeometry(page);
  expect(Math.abs(lowered.appHeight - lowered.innerHeight), 'оболочка равна окну при зуме 0.7').toBeLessThanOrEqual(2);
});

test('zoom: trackpad-style wheel deltas accumulate into grid steps', async ({ page }) => {
  test.setTimeout(180_000);
  await seedBlock(page, `ZoomWheelAccum ${Date.now()}`, 'Накопление колеса');

  const area = await page.getByTestId('block-row').first().boundingBox();
  expect(area).not.toBeNull();
  await page.mouse.move((area?.x ?? 0) + 120, (area?.y ?? 0) + 8);
  await page.keyboard.down('Control');
  for (let step = 0; step < 12; step++) await page.mouse.wheel(0, 25);
  await page.keyboard.up('Control');

  // 12 × 25 = 300 units = 2.5 classic notches: exactly two 0.1 steps are applied, the half-notch
  // leftover waits for future ticks. Twelve full steps (the old behaviour) would slam the clamp.
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBeCloseTo(0.8, 2);
});

test('zoom: pointer-to-caret mapping stays exact under zoom', async ({ page }) => {
  test.setTimeout(180_000);
  await seedBlock(page, `ZoomCaret ${Date.now()}`, 'abcdefghij');

  for (let step = 0; step < 3; step++) await page.keyboard.press('Control+=');
  await expect.poll(() => cssZoom(page), { timeout: 5_000 }).toBeCloseTo(1.3, 2);

  const surface = page.getByRole('textbox', { name: 'Текст блока' }).first();
  const point = await surface.evaluate((el: HTMLElement) => {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let node: Text | null = null;
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if ((t as Text).data.trim().length > 0) { node = t as Text; break; }
    }
    if (!node) throw new Error('нет текстового узла в поверхности');
    const range = document.createRange();
    range.selectNodeContents(node);
    const rect = range.getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
  });
  await page.mouse.click(point.x, point.y);
  await expect(page.getByRole('textbox', { name: 'Rich текст блока' })).toHaveCount(1);

  const caret = await page.evaluate(() => {
    const ed = document.querySelector('[aria-label="Rich текст блока"]');
    if (!ed) return null;
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    const range = sel.getRangeAt(0);
    const walker = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT);
    let before = 0;
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      if (t === range.startContainer) return before + range.startOffset;
      before += (t as Text).data.length;
    }
    return null;
  });
  expect(caret, 'каретка при зуме 1.3 остаётся под точкой клика (±2 символа)').not.toBeNull();
  expect(Math.abs((caret ?? 0) - 5)).toBeLessThanOrEqual(2);
});
