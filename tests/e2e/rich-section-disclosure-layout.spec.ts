import { expect, test } from '@playwright/test';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';
import { checkCarriedDisclosure, checkDisclosureTextSave, checkExpandedGutters, checkReadingDisclosure, cycleChildGutter, disclosureFixture, editDisclosureFixtureText, enterDisclosureEditor, enterThroughTextAfterBlankRows, leaveDisclosureEditor, measureSectionRows, toggleDisclosureInEditor, toggleOppositeSavedDisclosure } from '../support/rich-section-disclosure-layout.js';
import { checkLinkedTitle, checkReadingHitTargets, reloadDisclosure, replaceDisclosureDocument } from '../support/rich-section-disclosure-layout.js';
import { checkReloadedNestedText, saveNestedTextAndReload } from '../support/rich-section-disclosure-layout.js';

for (const mode of ['reading','editing'] as const) {
  test(`RSD01 RSD02 ${mode} uses circle icons and centered per-section gutters`, async ({page}) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    const f = await disclosureFixture(page,driver);
    if (mode === 'editing') await enterDisclosureEditor(f);
    await checkExpandedGutters(f,mode);
    await cycleChildGutter(f,mode);
    await checkExpandedGutters(f,mode);
  });
}
test('RSD03 entering the editor keeps section formatting and geometry', async ({page}) => {
  const driver = new ProjectJournalDriver(page);
  await driver.go('/');
  const f = await disclosureFixture(page,driver);
  const reading = await checkExpandedGutters(f,'reading');
  await enterDisclosureEditor(f);
  expect(await checkExpandedGutters(f,'editing')).toEqual(reading);
  expect(await driver.snapshot()).toEqual(f.before);
});

for (const entry of ['pointer', 'keyboard'] as const) {
  test(`RST01 ${entry} entry transfers mixed local disclosure`, async ({page}) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    const f = await disclosureFixture(page, driver, 'local-state');
    await toggleOppositeSavedDisclosure(f);
    if (entry === 'pointer') await enterDisclosureEditor(f);
    else await f.block.focus();
    await checkCarriedDisclosure(f);
  });
}

test('RST02 trailing breaks and empty rows keep section positions', async ({page}) => {
  const driver = new ProjectJournalDriver(page);
  await driver.go('/');
  const f = await disclosureFixture(page, driver, 'blank-lines');
  const reading = await measureSectionRows(f, 'reading');
  await enterThroughTextAfterBlankRows(f);
  expect(await measureSectionRows(f, 'editing')).toEqual(reading);
  expect(await driver.snapshot()).toEqual(f.before);
});

for (const method of ['confirm', 'other-block'] as const) {
  test(`RST04 ${method} exit retains local disclosure in both directions`, async ({page}) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    const f = await disclosureFixture(page, driver, 'local-state');
    await enterDisclosureEditor(f);
    await toggleDisclosureInEditor(f);
    await leaveDisclosureEditor(f, method);
    await checkReadingDisclosure(f);
    expect(await driver.snapshot()).toEqual(f.before);
    await enterDisclosureEditor(f);
    await checkCarriedDisclosure(f);
  });
}

test('RST05 saving text retains local disclosure without changing saved flags', async ({page}) => {
  const driver = new ProjectJournalDriver(page);
  await driver.go('/');
  const f = await disclosureFixture(page, driver, 'local-state');
  await enterDisclosureEditor(f);
  await toggleDisclosureInEditor(f);
  await editDisclosureFixtureText(f);
  await leaveDisclosureEditor(f, 'confirm');
  await checkDisclosureTextSave(f);
});

for (const mode of ['reading', 'editing'] as const) {
  test(`RST06 ${mode} disclosure survives renderer reload`, async ({page}) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    await reloadDisclosure(await disclosureFixture(page, driver, 'local-state'), mode);
  });
}

test('RST07 a replaced document uses its own defaults', async ({page}) => {
  const driver = new ProjectJournalDriver(page);
  await driver.go('/');
  const f = await disclosureFixture(page, driver, 'local-state');
  await toggleOppositeSavedDisclosure(f);
  await replaceDisclosureDocument(f);
});

for (const depth of [0,1]) {
  test(`RST08 reading icon and heading own distinct pointer actions at depth ${depth + 1}`, async ({page}) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    await checkReadingHitTargets(await disclosureFixture(page, driver), depth);
  });
}

test('RST08 linked Heading 2 still places the caret on ordinary click', async ({page}) => {
  const driver = new ProjectJournalDriver(page);
  await driver.go('/');
  await checkLinkedTitle(await disclosureFixture(page, driver, 'linked-title'));
});

for (const method of ['confirm', 'autosave'] as const) {
  test(`RST09 nested text and local disclosure survive reload after ${method}`, async ({page}) => {
    const driver = new ProjectJournalDriver(page);
    await driver.go('/');
    const f = await disclosureFixture(page, driver, 'nested-save');
    await saveNestedTextAndReload(f, method);
    await checkReloadedNestedText(f);
  });
}
