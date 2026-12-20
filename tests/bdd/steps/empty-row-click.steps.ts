import { After, AfterAll, Given, Then, When, type World } from '@cucumber/cucumber';
import { closeProjectJournalBdd, openProjectJournalBdd, type ProjectJournalBdd } from '../../support/project-journal-ui.js';
import { clickEmptyRow, emptyRowCases, emptyRowFixture, type EmptyRowFixture, typeOnClickedEmptyRow } from '../../support/empty-row-click.js';

const fixtures = new WeakMap<World, { env: ProjectJournalBdd; fixture: EmptyRowFixture }>();
const getFixture = (world: World) => {
  const record = fixtures.get(world);
  if (!record) throw Error('Missing empty-row fixture');
  return record.fixture;
};

Given('a reading block with the {word} blank-row fixture', async function(this: World, value: string) {
  const kind = emptyRowCases.find(candidate => candidate === value);
  if (kind === undefined) throw Error('Unknown empty-row fixture');
  const env = await openProjectJournalBdd();
  try { fixtures.set(this, { env, fixture: await emptyRowFixture(env.page, env.driver, kind) }); }
  catch (error) { await env.close(); throw error; }
});
When('I click its empty row', async function(this: World) {
  await clickEmptyRow(getFixture(this));
});
Then('typing saves text on the clicked row with the surrounding content unchanged', async function(this: World) {
  await typeOnClickedEmptyRow(getFixture(this));
});
After({ tags: '@empty-row-click' }, async function(this: World) {
  await fixtures.get(this)?.env.close();
});
AfterAll(async () => { await closeProjectJournalBdd(); });
