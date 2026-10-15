import { expect, test, type Page } from '@playwright/test';

async function drag(page: Page, x: number) {
  const handle = page.getByRole('separator', { name: 'Изменить ширину боковой панели' });
  const box = await handle.boundingBox(); if (!box) throw new Error('Missing resize handle');
  await page.mouse.move(box.x + box.width / 2, box.y + 100); await page.mouse.down();
  await page.mouse.move(x, box.y + 100, { steps: 5 }); await page.mouse.up();
}
const width = async (page: Page) => (await page.locator('.sidebar').boundingBox())!.width;

test('viewport and zoom matrix keeps the rail visible and confines calendar overflow to its overlay', async ({ page }) => {
  await page.goto('/journal');
  for (const viewport of [320, 480, 760, 1024, 1440]) {
    await page.setViewportSize({ width: viewport, height: 800 });
    for (const zoom of [.5, .7, 1, 1.3, 2]) {
      await page.evaluate(zoom => { document.documentElement.style.zoom = String(zoom); window.dispatchEvent(new Event('resize')); }, zoom);
      await expect(page.locator('.activity-bar')).toBeVisible();
      const sizes = await page.evaluate(() => ({ document: document.documentElement.scrollWidth - document.documentElement.clientWidth, main: document.querySelector('main')!.scrollWidth - document.querySelector('main')!.clientWidth }));
      expect(sizes.document).toBeLessThanOrEqual(1); expect(sizes.main).toBeLessThanOrEqual(1);
    }
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.sidebar')).toHaveCSS('transition-duration', '0s');
});

test('cancel, viewport change and section switch end resize ownership', async ({ page }) => {
  await page.goto('/journal');
  const handle = page.getByRole('separator');
  for (const action of ['cancel', 'resize', 'section']) {
    const box = await handle.boundingBox(); if (!box) throw new Error('Missing handle');
    await page.mouse.move(box.x + 7, box.y + 70); await page.mouse.down(); await page.mouse.move(420, box.y + 70);
    await expect(page.locator('body')).toHaveClass(/sidebar-resizing/);
    if (action === 'cancel') await page.evaluate(() => window.dispatchEvent(new PointerEvent('pointercancel')));
    else if (action === 'resize') await page.setViewportSize({ width: 1100, height: 740 });
    else { const link = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний' }); await link.focus(); await link.press('Enter'); }
    await expect(page.locator('body')).not.toHaveClass(/sidebar-resizing/);
    await page.mouse.up();
    await page.locator('.sidebar').evaluate(async element => { await Promise.all(element.getAnimations().map(animation => animation.finished)); });
    const before = await width(page); await page.mouse.move(650, box.y + 70); expect(await width(page)).toBe(before);
  }
});

test('search opens the narrow overlay even when desktop visibility is hidden', async ({ page }) => {
  await page.goto('/knowledge'); await page.getByRole('button', { name: 'Показать/скрыть левый сайдбар' }).click();
  await expect.poll(() => width(page)).toBe(0);
  await page.setViewportSize({ width: 360, height: 700 });
  await page.getByRole('button', { name: 'Поиск на панели' }).click();
  await expect.poll(() => width(page)).toBeGreaterThan(0);
  await expect(page.getByRole('textbox', { name: 'Поиск', exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Закрыть навигатор' }).click();
  await page.setViewportSize({ width: 1280, height: 720 }); await expect.poll(() => width(page)).toBe(0);
});

test('WS32 panes scroll independently and maximized block retains its exit', async ({ page, request }) => {
  const send = async (command: unknown) => {
    const snapshot = (await (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json()).snapshot as { revision: number };
    const response = await request.post('/local/editor', { data: { operationId: crypto.randomUUID(), revision: snapshot.revision, command } });
    expect(response.ok()).toBe(true); return (await response.json()) as { focus: string };
  };
  const title = `Independent scroll ${Date.now()}`;
  const created = await send({ kind: 'page.create', title });
  await send({ kind: 'block.insert', parent: created.focus, content: Array.from({ length: 180 }, (_, i) => `Line ${i}`).join('\n') });
  for (let i = 0; i < 25; i++) await send({ kind: 'page.create', title: `${title} ${i}` });
  await page.goto(`/pages/${created.focus}`);
  await expect(page.locator('.sidebar').getByRole('link', { name: `▤ ${title} 24`, exact: true })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue(title);
  const rail = await page.locator('.activity-bar').boundingBox();
  await page.locator('.sidebar').evaluate(element => { element.scrollTop = 150; });
  expect(await page.locator('main').evaluate(element => element.scrollTop)).toBe(0);
  await page.locator('main').evaluate(element => { element.scrollTop = 300; });
  expect(await page.locator('.sidebar').evaluate(element => element.scrollTop)).toBe(150);
  expect(await page.locator('.activity-bar').boundingBox()).toEqual(rail);
  await page.getByRole('button', { name: 'Развернуть блок на весь экран', exact: true }).click();
  const max = page.locator('.block-row.max'); await expect(max).toBeVisible();
  await max.evaluate(element => { element.scrollTop = 200; });
  await page.getByRole('button', { name: 'Выйти из полноэкранного блока', exact: true }).click();
  await expect(max).toHaveCount(0);
});

test('WS28 widths are independent per section and reset on reload', async ({ page }) => {
  await page.goto('/journal'); await drag(page, 448);
  await expect.poll(() => width(page)).toBeCloseTo(400, 0);
  const rail = page.getByRole('navigation', { name: 'Разделы' });
  await rail.getByRole('link', { name: 'База знаний', exact: true }).click();
  await drag(page, 348); expect(await width(page)).toBeCloseTo(300, 0);
  await rail.getByRole('link', { name: 'Журнал', exact: true }).click();
  await expect.poll(() => width(page)).toBeCloseTo(400, 0);
  await page.reload(); expect(await width(page)).toBeCloseTo(268, 0);
});

test('WS31 narrow shell uses a dismissible navigator overlay', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 }); await page.goto('/journal');
  await expect(page.getByRole('button', { name: 'Закрыть навигатор' })).toBeVisible();
  const rail = await page.getByRole('navigation', { name: 'Разделы' }).boundingBox();
  const main = await page.locator('main').boundingBox();
  expect(rail!.width).toBe(48); expect(main!.x).toBe(48);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.keyboard.press('Escape'); await expect.poll(() => width(page)).toBe(0);
});

test('WS33 navigator minimum uses only its active content', async ({ page }) => {
  await page.goto('/knowledge'); await drag(page, 50);
  expect(await width(page)).toBeCloseTo(180, 0);
  await expect(page.locator('.sidebar .calendar')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  await drag(page, 50);
  const calendar = await page.locator('.calendar').first().boundingBox();
  const sidebar = await page.locator('.sidebar').boundingBox();
  expect(calendar!.x).toBeGreaterThanOrEqual(sidebar!.x);
  expect(calendar!.x + calendar!.width).toBeLessThanOrEqual(sidebar!.x + sidebar!.width);
});

test('WS34 maximum preserves the usable main area', async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 700 }); await page.goto('/knowledge');
  await drag(page, 790);
  expect((await page.locator('main').boundingBox())!.width).toBeGreaterThanOrEqual(239);
});

test('Navigator cap excludes the activity bar', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await page.goto('/journal'); await drag(page, 1430);
  expect(Math.abs(await width(page) - 1008)).toBeLessThanOrEqual(2);
  expect((await page.getByRole('navigation', { name: 'Разделы' }).boundingBox())!.width).toBe(48);
});

test('Journal minimum includes the complete calendar', async ({ page }) => {
  await page.goto('/journal'); await drag(page, 40);
  const dimensions = await page.locator('.calendar').first().evaluate(element => ({ width: element.clientWidth, scroll: element.scrollWidth }));
  expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});

test('Resize pointer accounts for rail offset and zoom', async ({ page }) => {
  await page.goto('/knowledge');
  await page.evaluate(() => { document.documentElement.style.zoom = '1.3'; window.dispatchEvent(new Event('resize')); });
  await drag(page, 450);
  const box = await page.locator('.sidebar').boundingBox();
  expect(Math.abs(box!.x + box!.width - 450)).toBeLessThanOrEqual(2);
});

test('Resize highlight keeps the existing quick fade', async ({ page }) => {
  await page.goto('/journal');
  await expect(page.getByRole('status')).toHaveText('');
  await page.locator('.sidebar').evaluate(async element => { await Promise.all(element.getAnimations().map(animation => animation.finished)); });
  const handle = page.getByRole('separator', { name: 'Изменить ширину боковой панели' });
  await handle.hover();
  await expect.poll(() => handle.evaluate(element => element.matches(':hover'))).toBe(true);
  await page.waitForTimeout(400);
  await expect(handle).toHaveCSS('cursor', 'ew-resize');
  const during = await handle.evaluate(element => getComputedStyle(element, '::after').backgroundColor);
  await page.mouse.move(1000, 200); await page.waitForTimeout(400);
  const after = await handle.evaluate(element => getComputedStyle(element, '::after').backgroundColor);
  expect(during).toBe('rgb(89, 122, 97)'); expect(after).toBe('rgba(0, 0, 0, 0)');
});
