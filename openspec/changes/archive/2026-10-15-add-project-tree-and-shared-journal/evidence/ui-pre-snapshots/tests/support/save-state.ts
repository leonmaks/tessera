import { expect, type Page } from '@playwright/test';

// add-app-shell-nav-bar (second operator iteration, D13): the navigation bar no longer announces
// «Все изменения сохранены». The only texts its live region ever carries are the transient ones —
// «Сохранение…» while unacknowledged writes exist and «Загрузка…» before the graph first answers —
// so "everything is acknowledged" is observed as that region's silence. Save failures keep their own
// surface: the `role="alert"` banner inside the main pane.
export const saveStatus = (page: Page) => page.getByRole('status');

export async function awaitSaved(page: Page, options?: { timeout?: number }): Promise<void> {
  await expect(saveStatus(page)).toHaveText('', { timeout: options?.timeout ?? 10_000 });
}
