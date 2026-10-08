import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { After, Given, When, Then } from '@cucumber/cucumber';
import { createEditorRuntime } from '../../../packages/graph-worker/src/editor-runtime.js';
import { createGraphDatabase } from '../../../packages/graph-db/src/index.js';

interface JournalWorld {
  runtime?: ReturnType<typeof createEditorRuntime>;
  path?: string;
  journalPage?: string;
  block?: string;
  revision: number;
  renameError?: string;
  revisionBeforeRename?: number;
}
Given('an empty local editor graph', function (this: JournalWorld) {
  this.path = join(mkdtempSync(join(tmpdir(), 'tessera-journal-bdd-')), 'graph.sqlite');
  this.runtime = createEditorRuntime(this.path);
  this.revision = 0;
});
When('I open journal day {string}', async function (this: JournalWorld, date: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'journal.open', date } });
  assert.ok(reply.focus);
  this.journalPage = reply.focus;
  this.revision = reply.snapshot.revision;
});
Then('the editor focus is on a page', async function (this: JournalWorld) {
  const state = await this.runtime!.read();
  assert.ok(state.pages.some(page => page.uuid === this.journalPage));
});
Then("that day page's stored title is {string}", async function (this: JournalWorld, title: string) {
  const state = await this.runtime!.read();
  assert.equal(state.pages.find(page => page.uuid === this.journalPage)?.content, title);
});
Then("that day page's stored title is still {string}", async function (this: JournalWorld, title: string) {
  const state = await this.runtime!.read();
  assert.equal(state.pages.find(page => page.uuid === this.journalPage)?.content, title);
});
Then('the snapshot marks that page as journal day {string}', async function (this: JournalWorld, date: string) {
  const state = await this.runtime!.read();
  const page = state.pages.find(p => p.uuid === this.journalPage) as { journalDate?: string } | undefined;
  assert.equal(page?.journalDate, date);
});
Then('that page is discoverable by canonical date {string}', async function (this: JournalWorld, date: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'journal.open', date } });
  assert.equal(reply.focus, this.journalPage);
  this.revision = reply.snapshot.revision;
});
Then('I can add a block to the journal page', async function (this: JournalWorld) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.insert', parent: this.journalPage, content: '' } });
  assert.ok(reply.focus); this.block = reply.focus; this.revision = reply.snapshot.revision;
});
When('I write {string} into the journal page', async function (this: JournalWorld, content: string) {
  if (!this.block) {
    const inserted = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.insert', parent: this.journalPage, content: '' } });
    assert.ok(inserted.focus); this.block = inserted.focus; this.revision = inserted.snapshot.revision;
  }
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.update', uuid: this.block, content } });
  this.revision = reply.snapshot.revision;
});
When('the stored day page title is rewritten to {string} like pre-fix storage', async function (this: JournalWorld, title: string) {
  // GIVEN fixture only: reproduces the storage a pre-fix build left behind (localized :outliner/content).
  // Assertions never travel through this path — they use the public editor command surface above.
  await this.runtime!.close();
  const db = createGraphDatabase({ path: this.path!, uuid: { next: randomUUID }, clock: { now: Date.now } });
  await db.transact({ operationId: randomUUID(), source: 'editor', assertions: [
    { kind: 'fact.replace', entity: this.journalPage!, attribute: ':outliner/content', value: title }
  ] });
  await db.close();
  this.runtime = createEditorRuntime(this.path!);
  this.revision = (await this.runtime.read()).revision;
});
When('the journal data store is reopened', async function (this: JournalWorld) {
  await this.runtime!.close();
  this.runtime = createEditorRuntime(this.path!);
  this.revision = (await this.runtime.read()).revision;
});
Then('the reopened journal page is the same journal page', async function (this: JournalWorld) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'journal.open', date: '2026-09-14' } });
  assert.equal(reply.focus, this.journalPage);
  this.revision = reply.snapshot.revision;
});
Then('exactly one page carries canonical date {string}', async function (this: JournalWorld, date: string) {
  const state = await this.runtime!.read();
  const matches = state.pages.filter(page => page.content === date);
  assert.equal(matches.length, 1);
  assert.equal(matches[0]!.uuid, this.journalPage);
});
Then('that journal page still contains {string}', async function (this: JournalWorld, content: string) {
  const state = await this.runtime!.read();
  assert.equal(state.blocks.find(block => block.uuid === this.block)?.content, content);
});
When('I try to rename the journal day page to {string}', async function (this: JournalWorld, title: string) {
  this.revisionBeforeRename = this.revision;
  try {
    const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'page.rename', uuid: this.journalPage!, title } });
    this.renameError = '';
    this.revision = reply.snapshot.revision;
  } catch (error) {
    this.renameError = error instanceof Error ? error.message : String(error);
  }
});
Then('the rename is rejected with an explanation', async function (this: JournalWorld) {
  assert.ok(this.renameError && this.renameError.trim().length > 0, 'expected a rejection with an actionable reason');
  const state = await this.runtime!.read();
  assert.equal(state.revision, this.revisionBeforeRename, 'rejected rename must not advance the graph revision');
});
After({ tags: '@journal' }, async function (this: JournalWorld) { await this.runtime?.close(); });
