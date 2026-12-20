import { After, AfterAll, Given, Then, When, type World } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import { closeProjectJournalBdd, openProjectJournalBdd, type ProjectJournalBdd } from '../../support/project-journal-ui.js';
import { checkCarriedDisclosure, checkDisclosureTextSave, checkExpandedGutters, checkReadingDisclosure, cycleChildGutter, disclosureFixture, editDisclosureFixtureText, enterDisclosureEditor, enterThroughTextAfterBlankRows, leaveDisclosureEditor, measureSectionRows, toggleDisclosureInEditor, toggleOppositeSavedDisclosure, type DisclosureFixture, type DisclosureMode } from '../../support/rich-section-disclosure-layout.js';
import { checkLinkedTitle, checkReadingHitTargets, reloadDisclosure, replaceDisclosureDocument } from '../../support/rich-section-disclosure-layout.js';
import { checkReloadedNestedText, saveNestedTextAndReload } from '../../support/rich-section-disclosure-layout.js';

type Subject = { env: ProjectJournalBdd; f: DisclosureFixture; mode: DisclosureMode; reading?: Awaited<ReturnType<typeof checkExpandedGutters>>; rows?: Awaited<ReturnType<typeof measureSectionRows>> };
const subjects = new WeakMap<World,Subject>();
const get = (w: World) => {const s=subjects.get(w);if(!s)throw Error('Missing section fixture');return s;};
Given('a block with expanded ordinary and nested Heading 2 sections', async function(this: World) {
  const env=await openProjectJournalBdd();
  try { subjects.set(this,{env,f:await disclosureFixture(env.page,env.driver),mode:'reading'}); }
  catch(error) { await env.close(); throw error; }
});
When('I inspect disclosure in {word}', async function(this: World, mode: string) {
  if(mode!=='reading'&&mode!=='editing')throw Error('Unknown section mode');
  const s=get(this);s.mode=mode;if(mode==='editing')await enterDisclosureEditor(s.f);
});
Then('both sections use a shared text inset and their own centered guides', async function(this: World) {
  const {f,mode}=get(this);await checkExpandedGutters(f,mode);
});
Then('closing and reopening the child swaps its icon and guide without a graph write', async function(this: World) {
  const {f,mode}=get(this);await cycleChildGutter(f,mode);
});
When('I click the block to enter its editor', async function(this: World) {
  const s=get(this);s.reading=await checkExpandedGutters(s.f,'reading');await enterDisclosureEditor(s.f);
});
Then('section typography and geometry match the reading surface', async function(this: World) {
  const {f,reading}=get(this);expect(await checkExpandedGutters(f,'editing')).toEqual(reading);expect(await f.driver.snapshot()).toEqual(f.before);
});
Given('a block with locally reversed parent and child disclosure', async function(this: World) {
  const env = await openProjectJournalBdd();
  try {
    const f = await disclosureFixture(env.page, env.driver, 'local-state');
    await toggleOppositeSavedDisclosure(f);
    subjects.set(this, { env, f, mode: 'reading' });
  } catch (error) { await env.close(); throw error; }
});
Given('expanded sections with terminal hard breaks and an empty row', async function(this: World) {
  const env = await openProjectJournalBdd();
  try {
    const f = await disclosureFixture(env.page, env.driver, 'blank-lines');
    subjects.set(this, { env, f, mode: 'reading', rows: await measureSectionRows(f, 'reading') });
  } catch (error) { await env.close(); throw error; }
});
When('I enter its editor without changing the reading disclosure', async function(this: World) {
  await enterDisclosureEditor(get(this).f);
});
When('I click text after the blank rows to place the caret', async function(this: World) {
  await enterThroughTextAfterBlankRows(get(this).f);
});
Then('the parent stays open and the child stays closed without a graph write', async function(this: World) {
  await checkCarriedDisclosure(get(this).f);
});
Then('section bounds match the reading surface without a graph write', async function(this: World) {
  const { f, rows } = get(this);
  expect(await measureSectionRows(f, 'editing')).toEqual(rows);
  expect(await f.driver.snapshot()).toEqual(f.before);
});
Given('a saved-closed parent and saved-open child in the editor', async function(this: World) {
  const env = await openProjectJournalBdd();
  try {
    const f = await disclosureFixture(env.page, env.driver, 'local-state');
    await enterDisclosureEditor(f);
    subjects.set(this, { env, f, mode: 'editing' });
  } catch (error) { await env.close(); throw error; }
});
When('I reverse both disclosures and leave the editor by {word}', async function(this: World, method: string) {
  if (method !== 'confirm' && method !== 'other-block') throw Error('Unknown exit method');
  const { f } = get(this);
  await toggleDisclosureInEditor(f);
  await leaveDisclosureEditor(f, method);
  expect(await f.driver.snapshot()).toEqual(f.before);
});
Then('the reading parent is open and the child is closed without a disclosure write', async function(this: World) {
  await checkReadingDisclosure(get(this).f);
});
When('I reverse both disclosures, edit the text and confirm', async function(this: World) {
  const { f } = get(this);
  await toggleDisclosureInEditor(f);
  await editDisclosureFixtureText(f);
  await leaveDisclosureEditor(f, 'confirm');
});
Then('reading shows the updated text and local disclosure with the original saved flags', async function(this: World) {
  await checkDisclosureTextSave(get(this).f);
});
Given('a saved-closed parent and saved-open child in reading', async function(this: World) {
  const env = await openProjectJournalBdd();
  try { subjects.set(this, { env, f: await disclosureFixture(env.page, env.driver, 'local-state'), mode: 'reading' }); }
  catch (error) { await env.close(); throw error; }
});
Then('local changes in {word} survive reloading the application', async function(this: World, mode: string) {
  if (mode !== 'reading' && mode !== 'editing') throw Error('Unknown disclosure mode');
  await reloadDisclosure(get(this).f, mode);
});
When('I change local disclosure in the mounted reader', async function(this: World) {
  await toggleOppositeSavedDisclosure(get(this).f);
});
Then('a replacement document starts with its saved disclosure', async function(this: World) {
  await replaceDisclosureDocument(get(this).f);
});
Then('the nested reading icon toggles and its title click places the caret', async function(this: World) {
  await checkReadingHitTargets(get(this).f, 1);
});
Given('a block with a linked nested Heading 2 title', async function(this: World) {
  const env = await openProjectJournalBdd();
  try {
    await env.driver.go('/');
    subjects.set(this, { env, f: await disclosureFixture(env.page, env.driver, 'linked-title'), mode: 'reading' });
  }
  catch (error) { await env.close(); throw error; }
});
Then('ordinary title clicks place the caret and explicit link gestures open the link', async function(this: World) {
  await checkLinkedTitle(get(this).f);
});
Given('a block ending in a section with two nested siblings and an empty paragraph', async function(this: World) {
  const env = await openProjectJournalBdd();
  try { subjects.set(this, { env, f: await disclosureFixture(env.page, env.driver, 'nested-save'), mode: 'reading' }); }
  catch (error) { await env.close(); throw error; }
});
When('I change disclosure, edit the nested body, save by {word} and reload', async function(this: World, method: string) {
  if (method !== 'confirm' && method !== 'autosave') throw Error('Unknown save method');
  await saveNestedTextAndReload(get(this).f, method);
});
Then('the nested edit and all local open and closed states are restored', async function(this: World) {
  await checkReloadedNestedText(get(this).f);
});
After({tags:'@rich-section-disclosure-layout'},async function(this: World){await subjects.get(this)?.env.close();});
AfterAll(async()=>{await closeProjectJournalBdd();});
