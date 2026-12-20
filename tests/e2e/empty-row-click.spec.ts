import { test } from '@playwright/test';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';
import { clickEmptyRow, emptyRowCases, emptyRowFixture, typeOnClickedEmptyRow } from '../support/empty-row-click.js';

for (const kind of emptyRowCases) {
  test(`RCE01 click and type on the ${kind} blank row`, async ({ page }) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    const fixture = await emptyRowFixture(page, driver, kind);
    await clickEmptyRow(fixture);
    await typeOnClickedEmptyRow(fixture);
  });
}
