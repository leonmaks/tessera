import { expect, test, _electron as electron } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

for (const [path, section] of [['/projects', 'Проекты'], ['/knowledge', 'База знаний']] as const) {
  test(`WS18 ${path} desktop serves and reloads the literal section root`, async () => {
    const app = await electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: mkdtempSync(join(tmpdir(), 'tessera-workspace-')) } });
    try {
      const page = await app.firstWindow();
      await expect(page.getByRole('navigation', { name: 'Разделы' })).toBeVisible();
      await page.goto(`tessera://app${path}`); await page.reload();
      await expect(page.getByRole('navigation', { name: 'Разделы' }).locator('[aria-current="page"]')).toHaveAccessibleName(section);
      for (const path of ['/projects/extra', '/knowledge?x=1', '/knowledge%2f', '/foreign']) {
        const result = await page.evaluate(async path => { try { return (await fetch(path)).ok; } catch { return false; } }, path);
        expect(result).toBe(false);
      }
    } finally { await app.evaluate(({ app }) => app.exit()); }
  });
}

test('desktop closes during a section transition and restores the acknowledged draft', async () => {
  const profile = mkdtempSync(join(tmpdir(), 'tessera-workspace-close-'));
  const launch = () => electron.launch({ args: [resolve('dist/desktop/main.mjs')], env: { ...process.env, TESSERA_USER_DATA: profile } });
  let app = await launch();
  try {
    let page = await app.firstWindow();
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'База знаний', exact: true }).click();
    await page.getByRole('textbox', { name: 'Название новой страницы' }).fill('Desktop workspace draft');
    await page.getByRole('button', { name: 'Создать страницу' }).click();
    await expect(page).toHaveURL(/\/pages\/[0-9a-f-]+$/);
    const source = page.url();
    await page.getByRole('button', { name: '+ Добавить блок', exact: true }).click();
    await page.getByRole('textbox', { name: 'Rich текст блока' }).fill('Last desktop character!');
    await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
    const closed = app.waitForEvent('close'); await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0]!.close(); }); await closed;
    app = await launch(); page = await app.firstWindow();
    await expect(page.getByRole('navigation', { name: 'Разделы' })).toBeVisible();
    await page.goto(source);
    await expect(page.getByRole('textbox', { name: 'Текст блока', exact: true })).toContainText('Last desktop character!');
  } finally { try { await app.evaluate(({ app }) => app.exit()); } catch { /* orderly close already finished */ } }
});
