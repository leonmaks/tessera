import { expect, test } from '@playwright/test';

test('WS24 default entry restores the remembered section while explicit roots win', async ({ page }) => {
  await page.goto('/projects');
  await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName('Проекты');
  await page.goto('/');
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto('/journal');
  await expect(page).toHaveURL(/\/journal$/);
  await expect(page.locator('.journal-feed')).toBeVisible();
});

test('WS23 section return restores its page and reading position without activating an editor', async ({ page }) => {
  await page.goto('/knowledge');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Workspace scroll ${Date.now()}`);
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await expect(page).toHaveURL(/\/pages\/[0-9a-f-]+$/);
  const source = page.url();
  await page.getByRole('button', { name: '+ Добавить блок', exact: true }).click();
  const editor = page.getByRole('textbox', { name: 'Rich текст блока' });
  await editor.fill(Array.from({ length: 300 }, (_, i) => `Reading line ${i}`).join('\n'));
  await editor.press('Control+Enter');
  await expect(editor).toHaveCount(0);
  await page.locator('main').evaluate(main => { main.scrollTop = 500; });
  const sourceScroll = await page.locator('main').evaluate(main => main.scrollTop);
  expect(sourceScroll).toBeGreaterThan(100);
  const rail = page.getByRole('navigation', { name: 'Разделы' });
  await rail.getByRole('link', { name: 'Проекты', exact: true }).click();
  await expect(page).toHaveURL(/\/projects$/);
  const knowledge = rail.getByRole('link', { name: 'База знаний', exact: true });
  await knowledge.click();
  await expect(page).toHaveURL(source);
  await expect.poll(() => page.locator('main').evaluate(main => main.scrollTop)).toBe(sourceScroll);
  await expect(editor).toHaveCount(0); await expect(knowledge).toBeFocused();
});
