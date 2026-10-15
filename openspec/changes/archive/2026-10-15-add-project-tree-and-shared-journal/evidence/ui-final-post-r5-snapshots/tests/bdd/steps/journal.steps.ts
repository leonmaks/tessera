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
  ordinaryPage?: string;
  removalTarget?: string;
  revision: number;
  renameError?: string;
  revisionBeforeRename?: number;
  removalError?: string | undefined;
  removalRejectedBySchema?: boolean;
  revisionBeforeRemoval?: number;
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
async function removePage(world: JournalWorld, uuid: string, tolerant: boolean): Promise<void> {
  world.removalTarget = uuid;
  world.revisionBeforeRemoval = world.revision;
  world.removalError = undefined;
  world.removalRejectedBySchema = false;
  try {
    const reply = await world.runtime!.execute({ operationId: randomUUID(), revision: world.revision, command: { kind: 'page.delete', uuid } });
    world.revision = reply.snapshot.revision;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    world.removalError = message;
    // A protocol schema rejection means the command never reached the graph worker at all.
    world.removalRejectedBySchema = error !== null && typeof error === 'object' && Array.isArray((error as { issues?: unknown }).issues);
    if (!tolerant) throw error;
  }
}
Given('an ordinary page {string}', async function (this: JournalWorld, title: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'page.create', title } });
  assert.ok(reply.focus);
  this.ordinaryPage = reply.focus;
  this.revision = reply.snapshot.revision;
});
When('I remove the open journal day', async function (this: JournalWorld) { await removePage(this, this.journalPage!, false); });
When('I try to remove the open journal day', async function (this: JournalWorld) { await removePage(this, this.journalPage!, true); });
When('I try to remove that ordinary page', async function (this: JournalWorld) { await removePage(this, this.ordinaryPage!, true); });
When('I undo the last editor command', async function (this: JournalWorld) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'history.undo' } });
  this.revision = reply.snapshot.revision;
});
Then('the removed day page is not a live page', async function (this: JournalWorld) {
  const state = await this.runtime!.read();
  assert.equal(state.pages.some(page => page.uuid === this.removalTarget), false, 'removed day page must not resolve as a live page');
});
Then('the removed day page is live again', async function (this: JournalWorld) {
  const state = await this.runtime!.read();
  assert.ok(state.pages.some(page => page.uuid === this.removalTarget), 'one undo must bring the removed day page back');
});
Then('the day page is still a live page', async function (this: JournalWorld) {
  const state = await this.runtime!.read();
  assert.ok(state.pages.some(page => page.uuid === this.journalPage), 'a day with blocks must stay live');
});
Then('that ordinary page is still live', async function (this: JournalWorld) {
  const state = await this.runtime!.read();
  assert.ok(state.pages.some(page => page.uuid === this.ordinaryPage), 'an ordinary page must survive a rejected removal');
});
Then('the reopened day page is not the removed page', async function (this: JournalWorld) {
  assert.notEqual(this.journalPage, this.removalTarget, 'a removed day must not be returned as the identity of its date');
  const state = await this.runtime!.read();
  assert.ok(state.pages.some(page => page.uuid === this.journalPage), 'reopening a removed day must yield a live page');
});
Then('the removal advanced the graph revision by exactly one', function (this: JournalWorld) {
  assert.equal(this.revision, this.revisionBeforeRemoval! + 1, 'page removal must be one graph transaction');
});
Then('the removal did not change the graph revision', function (this: JournalWorld) {
  assert.equal(this.revision, this.revisionBeforeRemoval, 'a rejected or no-op removal must not advance the graph revision');
});
Then('the removal was not rejected', function (this: JournalWorld) {
  assert.equal(this.removalError, undefined, `expected the removal command to be accepted, got: ${this.removalError}`);
});
Then('the removal is rejected with an explanation', function (this: JournalWorld) {
  assert.ok(this.removalError && this.removalError.trim().length > 0, 'expected a rejection with an actionable reason');
  assert.equal(this.removalRejectedBySchema, false, `the removal command must reach the graph worker, but the protocol rejected it: ${this.removalError}`);
});
After({ tags: '@journal' }, async function (this: JournalWorld) { await this.runtime?.close(); });
