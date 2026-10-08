import { expect, test } from '@playwright/test';

// Red baseline for TESSERA-RICH-SAVE-BOUNDARY (design D4/D5): expanding a block to the whole
// window must stay readable and reversible, and the page column must follow the window width.
// title prefix "block-layout:" marks these as the tasks-1.5 layout guards.

async function openPageWithBlock(page: import('@playwright/test').Page, title: string) {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(title);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
}

test.describe('expanded block stays scrollable and operable', () => {
  // Setup happens in a normal viewport (the sidebar controls must stay reachable); the
  // deliberately short viewport is applied before expansion, so the committed block already
  // exceeds the visible height at the moment the expanded state is entered.
  test.use({ viewport: { width: 1280, height: 720 } });

  test('block-layout: expanded long block scrolls to first and last line and keeps controls reachable', async ({ page }) => {
    test.setTimeout(180_000);
    await openPageWithBlock(page, `LayoutScroll ${Date.now()}`);
    await page.getByRole('textbox', { name: 'Текст блока' }).click();
    const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
    await expect(editor).toBeFocused();
    for (let line = 1; line <= 15; line++) {
      await editor.pressSequentially(`Line ${line}: some longer content to make the expanded block overflow the viewport.`);
      if (line < 15) await editor.press('Enter');
    }
    await editor.press('Control+Enter');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');

    // Shrink the window: now the rendered block height exceeds the viewport, then expand it.
    await page.setViewportSize({ width: 1280, height: 320 });
    const expand = page.locator('.block-expand').first();
    await expand.scrollIntoViewIfNeeded();
    await expand.hover();
    await expand.click();
    await expect(page.locator('.block-row.max')).toBeAttached();

    const probe = await page.evaluate(() => {
      const candidates = [...document.querySelectorAll('.block-row.max, .block-row.max .rich-block-wrap')] as HTMLElement[];
      const scroller = candidates.find((el) => { el.scrollTop = el.scrollHeight; return el.scrollTop > 0; });
      if (!scroller) return { scrolled: false, bottomInViewport: false, topBackInViewport: false };
      const bottomInViewport = scroller.getBoundingClientRect().bottom <= window.innerHeight + 4;
      scroller.scrollTop = 0;
      const topBackInViewport = scroller.getBoundingClientRect().top >= -4;
      return { scrolled: true, bottomInViewport, topBackInViewport };
    });
    expect(probe.scrolled, 'the expanded surface provides working vertical scrolling').toBe(true);
    expect(probe.bottomInViewport, 'scrolling reaches the last line of the block').toBe(true);
    expect(probe.topBackInViewport, 'scrolling returns to the first line of the block').toBe(true);

    // The control that ends the expanded state is visible without scrolling the page itself.
    await expect(page.locator('.block-row.max .block-expand')).toBeInViewport();

    // Page chrome stays reachable — the overlay must not seal the top bar away.
    const topbarReachable = await page.evaluate(() =>
      !!document.elementFromPoint(window.innerWidth - 120, 20)?.closest('.topbar'));
    expect(topbarReachable, 'the top bar is not unreachable behind the expanded overlay').toBe(true);
  });
});

test.describe('page column follows the window width', () => {
  test.use({ viewport: { width: 2400, height: 900 } });

  test('block-layout: wide window widens the column and nesting indentation stays visible', async ({ page }) => {
    test.setTimeout(180_000);
    await openPageWithBlock(page, `LayoutWidth ${Date.now()}`);
    await page.getByRole('textbox', { name: 'Текст блока' }).click();
    const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
    await editor.pressSequentially('A long enough sentence so the rendered block visibly uses the horizontal space available to the page column.');
    await editor.press('Control+Enter');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');

    const metrics = await page.evaluate(() => {
      const main = document.querySelector('main')!.getBoundingClientRect();
      const column = document.querySelector('.document')!.getBoundingClientRect();
      const styles = getComputedStyle(document.querySelector('.document')!);
      const sidebar = document.querySelector('.sidebar')!.getBoundingClientRect();
      const calendar = document.querySelector('.calendar')!.getBoundingClientRect();
      return {
        available: main.width,
        column: column.width,
        padLeft: Number.parseFloat(styles.paddingLeft),
        padRight: Number.parseFloat(styles.paddingRight),
        calendarGutter: calendar.x - sidebar.x
      };
    });
    // Product decision (operator, 2026-10-09): the column is NOT clipped by any fixed maximum;
    // it spans the window with side gutters equal to the calendar's left gutter in the navigator.
    expect(metrics.calendarGutter, 'the navigator calendar gutter is the reference gutter').toBeGreaterThan(0);
    expect(metrics.padLeft, 'left editor gutter matches the navigator calendar gutter').toBe(metrics.calendarGutter);
    expect(metrics.padRight, 'right editor gutter mirrors the left one').toBe(metrics.padLeft);
    expect(metrics.column, 'no fixed maximum clips the column on a wide window')
      .toBeGreaterThanOrEqual(metrics.available - metrics.padLeft - metrics.padRight - 1);

    // Nesting indentation survives the width change.
    await page.getByRole('button', { name: 'Добавить блок' }).click();
    const blocks = page.getByRole('textbox', { name: 'Текст блока' });
    await blocks.nth(1).click();
    const editor2 = page.getByRole('textbox', { name: 'Rich текст блока' });
    await editor2.pressSequentially('Child block');
    await editor2.press('Control+Enter');
    await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
    await page.getByRole('button', { name: 'Выбрать блок', exact: true }).nth(1).click();
    await page.getByRole('button', { name: 'Вложить' }).click();
    const rows = page.getByTestId('block-row');
    await expect(rows.nth(1)).toHaveAttribute('data-depth', '1');
    // Depth indents the row's CONTENT (inline padding-left); the row border box itself spans
    // the column in both rows, so visibility of the indent is measured on the block surface.
    const parentBox = await rows.nth(0).locator('.rich-block-wrap').boundingBox();
    const childBox = await rows.nth(1).locator('.rich-block-wrap').boundingBox();
    expect(childBox!.x - parentBox!.x, 'nested block is visibly indented').toBeGreaterThan(10);
  });
});
