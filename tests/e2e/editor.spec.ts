import { expect, test } from '@playwright/test';

test('@phase-07 Ctrl+Enter commits and Enter keeps the block', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Split ' + Date.now());
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const blocks = page.locator('[data-block]');
  await blocks.first().click();
  await blocks.first().pressSequentially('Hello world');
  await blocks.first().press('Enter');
  // Plain Enter adds a line inside the same block; the block count must stay 1.
  await expect(blocks).toHaveCount(1);
  // Ctrl+Enter confirms and persists the document.
  await blocks.first().press('Control+Enter');
  await expect(page.getByRole('status')).toHaveText('Все изменения сохранены');
  await page.reload();
  await expect(blocks.first()).toContainText('Hello world');
});

test('@phase-07 collapse is renderer-local', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Collapse ' + Date.now());
  await page.getByRole('button', { name: 'Создать страницу' }).click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  const blocks = page.locator('[data-block]');
  await blocks.first().click();
  await blocks.first().pressSequentially('Parent');
  await blocks.first().press('Control+Enter');
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await blocks.nth(1).click();
  await blocks.nth(1).pressSequentially('Child');
  await blocks.nth(1).press('Control+Enter');
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).nth(1).click();
  await page.getByRole('button', { name: 'Вложить' }).click();
  await expect(page.getByTestId('block-row').nth(1)).toHaveAttribute('data-depth', '1');
  const read = async () => (await page.request.post('/local/editor', { data: 'null', headers: { 'Content-Type': 'application/json' } })).json();
  const before = await read();
  await page.getByRole('button', { name: 'Свернуть блок' }).first().click();
  await expect(page.locator('[data-block]')).toHaveCount(1);
  expect((await read()).snapshot).toEqual(before.snapshot);
  await page.getByRole('button', { name: 'Развернуть блок' }).first().click();
});

// TODO(fixme): the rich block editor does not yet render [[wiki-link]] as a clickable
// link; backlink derivation itself is worker-verified by tests/unit/editor-runtime.test.ts
// ("materializes semantic backlinks in the same committed block update"). UI link
// rendering for wiki references in rich blocks is a follow-up.
test.fixme('@phase-07 backlink panel is derived from the worker semantic projection', async ({ page }) => {
  await page.goto('/');
  const suffix = Date.now().toString();
  const create = page.getByRole('button', { name: 'Создать страницу' });
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Architecture ${suffix}`);
  await create.click();
  await expect(page.getByRole('textbox', { name: 'Название страницы', exact: true })).toHaveValue(`Architecture ${suffix}`);
  await page.getByRole('textbox', { name: 'Название новой страницы' }).fill(`Notes ${suffix}`);
  await create.click();
  await page.getByRole('button', { name: 'Добавить блок' }).click();
  await page.locator('[data-block]').first().click();
  await page.locator('[data-block]').first().pressSequentially(`See [[Architecture ${suffix}]]`);
  await page.locator('[data-block]').first().press('Control+Enter');
  await page.getByRole('button', { name: 'Выбрать блок', exact: true }).first().click();
  await page.getByRole('button', { name: 'Вложить' }).click();
  await page.getByRole('link', { name: `Architecture ${suffix}` }).click();
  await expect(page.getByRole('region', { name: 'Связанные ссылки' })).toContainText(`See [[Architecture ${suffix}]]`);
});
