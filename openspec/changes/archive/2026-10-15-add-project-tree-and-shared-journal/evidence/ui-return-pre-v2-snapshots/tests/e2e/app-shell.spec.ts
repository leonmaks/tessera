import { expect, test, type Page } from '@playwright/test';
import { awaitSaved } from '../support/save-state.js';

// The application shell contract (add-app-shell-nav-bar): one full-width navigation bar above the left
// sidebar, Logseq-style icon groups pinned to its ends, a sidebar that slides away and back with its
// state persisted, independently scrolling panes, and a More menu that owns page export. Placement is
// measured through bounding boxes — never through style inspection. Second operator iteration: the bar
// has no fixed height, hosts no breadcrumbs and no idle saved-state label, and its right group reads
// More, Toggle right sidebar.

const toggleLeft = 'Показать/скрыть левый сайдбар';
const goBack = 'Назад';
const goForward = 'Вперёд';
const searchButton = 'Поиск на панели';
const toggleRight = 'Показать/скрыть правый сайдбар';
const moreButton = 'Ещё';

async function createPage(page: Page, title: string) {
  await page.goto('/');
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  // A fresh page carries no blocks yet — the first one is added explicitly, like every other fixture.
  await page.getByRole('button', { name: '+ Добавить блок' }).click();
  await expect(page.locator('[data-block]').first()).toBeAttached({ timeout: 15_000 });
  await awaitSaved(page);
}

async function sidebarWidth(page: Page): Promise<number> {
  const box = await page.locator('.sidebar').boundingBox();
  return box ? Math.round(box.width) : 0;
}

test.beforeEach(async ({ page }) => {
  // Every scenario starts from a clean layout preference. This must happen exactly once per test —
  // an init-script hook would also fire on the in-test RELOADS whose whole point is to prove that the
  // stored preference survives them.
  await page.goto('/');
  await page.evaluate(() => localStorage.removeItem('tessera.layout.v1'));
});

test('shell: the navigation bar spans the viewport above the sidebar and carries both groups in order', async ({ page }) => {
  const title = `ShellBar ${Date.now()}`;
  await createPage(page, title);
  const viewport = page.viewportSize()!;

  const bar = await page.locator('.topbar').boundingBox();
  const side = await page.locator('.sidebar').boundingBox();
  if (!bar || !side) throw new Error('shell boxes are not measurable');
  expect(Math.round(bar.x), 'the bar is not flush with the left edge').toBe(0);
  expect(Math.abs(bar.width - viewport.width)).toBeLessThanOrEqual(1);
  expect(side.y, 'the sidebar must start below the bar, not beside it').toBeGreaterThanOrEqual(bar.y + bar.height - 1);

  // Second iteration D11: the bar owns no fixed height — its box follows its content (S16 since:
  // buttons + 4px vertical padding + 1px bottom border).
  const button = await page.locator('.topbar .nav-btn').first().boundingBox();
  if (!button) throw new Error('nav button is not measurable');
  // add-sidebar-resize S16: панель жмётся к контенту — паддинг 2px сверху и снизу плюс нижняя рамка 1px.
  expect(Math.abs(bar.height - (button.height + 5)), 'the bar height follows from its content').toBeLessThanOrEqual(1);

  const labels = await page.locator('.topbar button').evaluateAll(buttons => buttons.map(b => b.getAttribute('aria-label')));
  const left = labels.slice(0, 4);
  expect(left).toEqual([toggleLeft, goBack, goForward, searchButton]);
  expect(labels.at(-2)).toBe(moreButton);
  expect(labels.at(-1)).toBe(toggleRight);

  // D13: no idle saved-state label in the bar; the live region carries only transient states.
  await expect(page.locator('.topbar [role="status"]')).toHaveText('');

  // D12: the breadcrumbs live in the document header now, not in the bar.
  await expect(page.locator('.topbar .breadcrumb')).toHaveCount(0);
  const crumbs = page.locator('main .breadcrumb');
  await expect(crumbs.getByRole('link', { name: 'Страницы' })).toBeVisible();
  await expect(crumbs).toContainText(title);

  await expect(page.getByRole('button', { name: toggleRight })).toBeDisabled();
});

test('shell: a journal day shows its own breadcrumbs above the title', async ({ page }) => {
  await createPage(page, `ShellDay ${Date.now()}`);
  await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click();
  await page.getByRole('button', { name: 'Открыть сегодняшний день' }).click();
  const day = page.locator('[data-journal-date]');
  await expect(day).toBeAttached({ timeout: 15_000 });
  const iso = await day.getAttribute('data-journal-date');
  expect(iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const crumbs = page.locator('main .breadcrumb');
  await expect(crumbs.getByRole('link', { name: 'Журнал' })).toBeVisible();
  // The crumb names the day exactly as the title renders it (the display format setting decides
  // what that looks like — with the default ISO format the two coincide by design).
  const title = (await day.textContent())?.trim() ?? '';
  expect(title, 'the day renders a display title').not.toBe('');
  await expect(crumbs).toContainText(title);
});

test('shell: the sidebar slides away and back, and the state survives a reload', async ({ page }) => {
  await createPage(page, `ShellSlide ${Date.now()}`);
  expect(await sidebarWidth(page)).toBeGreaterThan(200);

  // The transition is part of the contract (smooth slide): the computed style must carry a nonzero
  // duration before any width is asserted.
  const duration = await page.locator('.sidebar').evaluate(node => getComputedStyle(node).transitionDuration);
  expect(parseFloat(duration), 'the sidebar must animate, not snap').toBeGreaterThan(0);

  await page.getByRole('button', { name: toggleLeft }).click();
  await expect.poll(() => sidebarWidth(page), { timeout: 3_000 }).toBe(0);

  await page.reload();
  await expect.poll(() => sidebarWidth(page), { timeout: 5_000 }).toBe(0);

  await page.getByRole('button', { name: toggleLeft }).click();
  await expect.poll(() => sidebarWidth(page), { timeout: 3_000 }).toBeGreaterThan(200);
  await page.reload();
  await expect.poll(() => sidebarWidth(page), { timeout: 5_000 }).toBeGreaterThan(200);
});

test('shell: Search reveals a hidden sidebar and focuses its field', async ({ page }) => {
  await createPage(page, `ShellSearch ${Date.now()}`);
  await page.getByRole('button', { name: toggleLeft }).click();
  await expect.poll(() => sidebarWidth(page), { timeout: 3_000 }).toBe(0);

  await page.getByRole('button', { name: searchButton }).click();
  await expect.poll(() => sidebarWidth(page), { timeout: 3_000 }).toBeGreaterThan(200);
  await expect(page.locator('input[aria-label="Поиск"]'), 'the sidebar search field must take focus').toBeFocused({ timeout: 3_000 });
});

test('shell: back and forward traverse the addressed views', async ({ page }) => {
  const title = `ShellHistory ${Date.now()}`;
  await createPage(page, title);
  // The breadcrumb's root link leads to the pages index; the sidebar hosts another «Страницы» link,
  // so the bar's own link is addressed explicitly.
  await page.locator('.breadcrumb').getByRole('link').click();
  await expect(page.getByRole('heading', { name: 'Страницы' })).toBeVisible();

  await page.getByRole('button', { name: goBack }).click();
  await expect.poll(() => page.evaluate(() => document.body.innerText), { timeout: 10_000 }).toContain(title);
  await page.getByRole('button', { name: goForward }).click();
  await expect(page.getByRole('heading', { name: 'Страницы' })).toBeVisible({ timeout: 10_000 });
});

test('shell: the main pane and the sidebar scroll independently', async ({ page }) => {
  const title = `ShellScroll ${Date.now()}`;
  await createPage(page, title);
  // A long main pane: non-empty blocks only — the cleanup removes committed empty ones, so the length
  // must come from real content that survives.
  for (let i = 0; i < 20; i++) {
    await page.getByRole('button', { name: '+ Добавить блок' }).click();
    await page.keyboard.type(`Строка ${i} для высоты`);
    await page.keyboard.press('Control+Enter');
  }
  await awaitSaved(page);
  // A long sidebar: enough ordinary pages that the navigator overflows. Creating a page navigates to
  // it, so every iteration returns to the original page through the shell's own back control — no
  // ambiguity in which link is which.
  for (let i = 0; i < 25; i++) {
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
    await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`${title} nav ${i}`);
    await page.getByRole('button', { name: 'Создать страницу' }).click();
    await expect(page.locator('.page-link', { hasText: `${title} nav ${i}` })).toBeVisible({ timeout: 15_000 });
    await page.getByRole('button', { name: goBack }).click();
    await expect(page.getByRole('button', { name: '+ Добавить блок' })).toBeVisible({ timeout: 15_000 });
  }

  const scrollOf = (selector: string) => page.evaluate(selectorText => {
    const node = document.querySelector(selectorText);
    return node ? node.scrollTop : -1;
  }, selector);

  const mainBox = await page.locator('main').boundingBox();
  const sideBox = await page.locator('.sidebar').boundingBox();
  if (!mainBox || !sideBox) throw new Error('pane boxes are not measurable');

  const mainBefore = await scrollOf('main');
  // The sidebar may already carry scroll from Playwright's own visibility checks during seeding —
  // independence means its position does not CHANGE while the other pane scrolls, not that it is 0.
  const sideBefore = await scrollOf('.sidebar');
  await page.mouse.move(mainBox.x + mainBox.width / 2, mainBox.y + mainBox.height / 2);
  await page.mouse.wheel(0, 900);
  await page.waitForTimeout(400);
  expect(await scrollOf('main'), 'the main pane must scroll under the wheel').toBeGreaterThan(mainBefore);
  expect(await scrollOf('.sidebar'), 'scrolling the main pane must not move the sidebar').toBe(sideBefore);

  await page.mouse.move(sideBox.x + sideBox.width / 2, sideBox.y + sideBox.height / 2);
  await page.mouse.wheel(0, 600);
  await page.waitForTimeout(400);
  expect(await scrollOf('.sidebar'), 'the sidebar must scroll under the wheel').toBeGreaterThan(sideBefore);
  expect(await scrollOf('main'), 'scrolling the sidebar must not move the main pane').toBeGreaterThan(mainBefore);
});

test('shell: the More menu holds export and the live settings entry, and dismisses cleanly', async ({ page }) => {
  const title = `ShellMenu ${Date.now()}`;
  await createPage(page, title);
  await page.getByRole('button', { name: '+ Добавить блок' }).click();
  await page.keyboard.type('Экспортируемая строка');
  await page.keyboard.press('Control+Enter');
  await awaitSaved(page);

  const more = page.getByRole('button', { name: moreButton });
  await more.click();
  const menu = page.getByRole('menu');
  await expect(menu).toBeVisible();
  await expect(more).toHaveAttribute('aria-expanded', 'true');
  const groups = menu.getByRole('group');
  await expect(groups).toHaveCount(2);
  await expect(menu.getByRole('separator')).toHaveCount(1);
  await expect(menu.getByRole('menuitem', { name: 'Экспорт страницы' })).toBeEnabled();
  // add-sidebar-resize S14 (слово оператора): пункт «Настройки» больше не инертный — он ведёт на
  // первосторонний адрес /settings; прежний пин об инертной заглушке заменён этим контрактом.
  const settingsItem = menu.getByRole('menuitem', { name: 'Настройки' });
  await expect(settingsItem).toBeEnabled();
  await expect(settingsItem).toHaveAttribute('href', '/settings');

  // Escape dismisses without firing anything.
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(more).toHaveAttribute('aria-expanded', 'false');

  // An outside press dismisses too.
  await more.click();
  await expect(menu).toBeVisible();
  await page.mouse.click(60, 300);
  await expect(menu).toBeHidden();

  // Export offers the same markdown download the old toolbar button did.
  await more.click();
  await expect(menu).toBeVisible();
  const downloadPromise = page.waitForEvent('download', { timeout: 15_000 });
  await menu.getByRole('menuitem', { name: 'Экспорт страницы' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe(`${title}.md`);
  await expect(menu).toBeHidden();

  // The export control no longer lives in the article toolbar.
  await expect(page.locator('.toolbar').getByRole('button', { name: '↓ Markdown' })).toHaveCount(0);

  // S14: и сам переход — меню открывает экран настроек по первостороннему адресу.
  await more.click();
  await expect(menu).toBeVisible();
  await menu.getByRole('menuitem', { name: 'Настройки' }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.locator('.settings')).toBeVisible();
});

// add-sidebar-resize S16 (слово оператора: «уменьши вертикальный паддинг topbar py=2px»): панель
// прижимается к кнопкам, а переменная высоты, от которой оверлей развёрнутого блока отсчитывает свой
// inset, обязана оставаться синхронной фактической высоте панели.
test('shell: the navigation bar hugs its content with a 2px vertical padding', async ({ page }) => {
  await page.goto('/');
  const bar = await page.evaluate(() => {
    const topbar = document.querySelector('.topbar');
    if (!topbar) throw new Error('нет панели навигации');
    const cs = getComputedStyle(topbar);
    return { pt: cs.paddingTop, pb: cs.paddingBottom, h: topbar.getBoundingClientRect().height };
  });
  expect(bar.pt, 'верхний вертикальный паддинг панели ровно 2px').toBe('2px');
  expect(bar.pb, 'нижний вертикальный паддинг панели ровно 2px').toBe('2px');
  expect(Math.round(bar.h), 'высота панели следует за кнопками (32px + 4px паддинга + 1px рамка)').toBe(37);
  const declared = await page.evaluate(() =>
    getComputedStyle(document.documentElement).getPropertyValue('--topbar-height').trim());
  expect(declared, '--topbar-height синхронна фактической высоте').toBe('37px');
});
