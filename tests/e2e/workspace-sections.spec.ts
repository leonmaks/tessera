import { expect, test } from '@playwright/test';
import { parseRoute } from '../../packages/domain/src/routes.js';
import { unavailableProjects } from '../support/project-journal-ui.js';

test('WS15 clean navigation leaves the authoritative graph unchanged', async ({ page, request }) => {
  const snapshot = async () => (await (await request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json()).snapshot as unknown;
  await page.goto('/journal');
  const before = await snapshot();
  for (const name of ['Проекты', 'База знаний', 'Журнал']) {
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName(name);
  }
  expect(await snapshot()).toEqual(before);
});

test('WS17 old page addresses select Knowledge Base', async ({ page }) => {
  await page.goto('/pages');
  const title = `Existing canonical page ${Date.now()}`;
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]+$/);
  const canonical = page.url(); await page.reload();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue(title);
  await expect(page).toHaveURL(canonical);
  await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName('База знаний');
  await page.goto('/pages/00000000-0000-4000-8000-000000000171');
  await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName('База знаний');
  await expect(page.locator('.not-found')).toBeVisible();
  await expect(page).toHaveURL(/\/pages\/00000000-0000-4000-8000-000000000171$/);
});

test('WS21 explicit deep link outranks remembered Projects', async ({ page }) => {
  await page.goto('/projects'); await page.goto('/journal/2025-01-01');
  await expect(page).toHaveURL(/\/journal\/2025-01-01$/);
  await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName('Журнал');
});

test('WS01 activity bar sits below the topbar and before the navigator', async ({ page }) => {
  await page.goto('/journal');
  await expect(page.locator('.topbar')).toBeVisible();
  const rail = page.getByRole('navigation', { name: 'Разделы' });
  await expect(rail).toBeVisible();
  await expect(rail.getByRole('link')).toHaveCount(3);
  expect(await rail.getByRole('link').evaluateAll(links => links.map(link => link.getAttribute('aria-label'))))
    .toEqual(['Журнал', 'Проекты', 'База знаний']);
  await expect(rail.getByRole('link', { name: 'Журнал', exact: true })).toHaveAttribute('aria-current', 'page');
  const boxes = await Promise.all([rail.boundingBox(), page.locator('.topbar').boundingBox(), page.locator('.sidebar').boundingBox()]);
  const [bar, top, navigator] = boxes;
  if (!bar || !top || !navigator) throw new Error('Shell regions must be measurable');
  expect(bar.width).toBeCloseTo(48, 0);
  expect(bar.y).toBeGreaterThanOrEqual(top.y + top.height - 1);
  expect(navigator.x).toBeCloseTo(bar.x + bar.width, 0);
});

test('WS02 hover names a section without changing the route', async ({ page }) => {
  await page.goto('/journal');
  const link = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true });
  await link.hover();
  await expect(page.getByRole('tooltip')).toHaveText('Проекты');
  await expect(page).toHaveURL(/\/journal$/);
});

test('WS04 keyboard activates Knowledge Base', async ({ page }) => {
  await page.goto('/journal');
  const link = page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true });
  await link.focus(); await link.press('Enter');
  await expect(page).toHaveURL(/\/knowledge$/);
  await expect(link).toHaveAttribute('aria-current', 'page');
});

test('WS05 Journal replaces the ordinary page navigator', async ({ page }) => {
  await page.goto('/pages');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  await expect(page.getByRole('group', { name: 'Календарь журнала' })).toBeVisible();
  await expect(page.locator('.sidebar').getByRole('navigation', { name: 'Страницы', exact: true })).toHaveCount(0);
  await expect(page.locator('main .journal-feed')).toBeVisible();
});

test('WS06 Knowledge excludes journal pages and keeps existing UUIDs', async ({ page }) => {
  await page.goto('/pages');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Workspace identity ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]+$/);
  const path = new URL(page.url()).pathname;
  await expect(page.locator(`.sidebar a[href="${path}"]`)).toBeVisible();
  await expect(page.locator('.sidebar .calendar')).toHaveCount(0);
});

test('WS07 unavailable Projects has no invented creation control', async ({ page }) => {
  await unavailableProjects(page);
  await page.goto('/projects');
  await expect(page.locator('main')).toContainText('Раздел проектов пока недоступен');
  await expect(page.locator('.sidebar .new-page')).toHaveCount(0);
  await expect(page.locator('.sidebar .page-link')).toHaveCount(0);
});

test('WS09 right panel stays disabled in every section', async ({ page }) => {
  for (const path of ['/journal', '/projects', '/knowledge']) {
    await page.goto(path);
    await expect(page.getByRole('button', { name: 'Показать/скрыть правый сайдбар' })).toBeDisabled();
    await expect(page.locator('.right-sidebar')).toHaveCount(0);
    const main = await page.locator('main').boundingBox();
    expect(main).not.toBeNull();
    expect(Math.abs(main!.x + main!.width - page.viewportSize()!.width)).toBeLessThanOrEqual(2);
  }
});

for (const [path, section] of [['/projects', 'Проекты'], ['/knowledge', 'База знаний']] as const) {
  test(`WS18 ${path} resolves only the literal first-party root`, async ({ page }) => {
    await page.goto(path); await page.reload();
    await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName(section);
    for (const refused of ['/projects/extra', '/Projects', '/knowledge?x=1', '/knowledge%2f', '//knowledge', '/foreign']) expect(parseRoute(refused)).toBeUndefined();
  });
}

test('WS19 back and forward restore the committed context', async ({ page }) => {
  await page.goto('/journal');
  const rail = page.getByRole('navigation', { name: 'Разделы' });
  await rail.getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await rail.getByRole('link', { name: 'База знаний', exact: true }).click();
  await expect(page).toHaveURL(/\/knowledge$/);
  await page.goBack(); await expect(rail.locator('[aria-current="page"]')).toHaveAccessibleName('Проекты');
  await page.goForward(); await expect(rail.locator('[aria-current="page"]')).toHaveAccessibleName('База знаний');
});

test('WS20 modified clicks are not consumed by local routing', async ({ page }) => {
  await page.goto('/journal');
  const values = await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).evaluate(anchor => {
    const observed: boolean[] = [];
    for (const modifiers of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { altKey: true }, { button: 1 }]) {
      const event = new MouseEvent('click', { bubbles: true, cancelable: true, ...modifiers });
      const preventNative = (e: MouseEvent) => { observed.push(e.defaultPrevented); e.preventDefault(); };
      document.addEventListener('click', preventNative, { once: true }); anchor.dispatchEvent(event);
    }
    return observed;
  });
  expect(values).toEqual([false, false, false, false, false]);
  await expect(page).toHaveURL(/\/journal$/);
});

test('WS22 Settings keeps Knowledge context and cold defaults to Journal', async ({ page }) => {
  await page.goto('/knowledge');
  await page.getByRole('button', { name: 'Ещё', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Настройки', exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName('База знаний');
  await page.addInitScript(() => localStorage.removeItem('tessera.workspace.v1'));  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName('Журнал');
});

test('WS29 hidden navigator remains hidden while sections switch', async ({ page }) => {
  await page.goto('/journal');
  await page.getByRole('button', { name: 'Показать/скрыть левый сайдбар' }).click();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect.poll(async () => (await page.locator('.sidebar').boundingBox())?.width).toBe(0);
});

test('WS30 search reveals the active navigator and unavailable search is disabled', async ({ page }) => {
  await unavailableProjects(page);
  await page.goto('/knowledge');
  await page.getByRole('button', { name: 'Показать/скрыть левый сайдбар' }).click();
  await page.getByRole('button', { name: 'Поиск на панели' }).click();
  await expect(page.getByRole('textbox', { name: 'Поиск', exact: true })).toBeFocused();
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Поиск на панели' })).toBeDisabled();
});

test('WS03 clicking Projects commits a coherent unavailable section', async ({ page }) => {
  await unavailableProjects(page);
  await page.goto('/journal');
  const rail = page.getByRole('navigation', { name: 'Разделы' });
  await rail.getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  await expect(rail.locator('[aria-current="page"]')).toHaveAccessibleName('Проекты');
  await expect(page.locator('main')).toContainText('Раздел проектов пока недоступен');
  await expect(page.locator('.sidebar')).toContainText('Раздел проектов пока недоступен');
  await expect(page.getByRole('button', { name: 'Поиск на панели' })).toBeDisabled();
});
