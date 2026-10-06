import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { After, Given, When, Then } from '@cucumber/cucumber';
import { createEditorRuntime } from '../../../packages/graph-worker/src/editor-runtime.js';

interface JournalWorld {
  runtime?: ReturnType<typeof createEditorRuntime>;
  path?: string;
  journalPage?: string;
  block?: string;
  revision: number;
}
Given('an empty local editor graph', function (this: JournalWorld) {
  this.path = join(mkdtempSync(join(tmpdir(), 'tessera-journal-bdd-')), 'graph.sqlite');
  this.runtime = createEditorRuntime(this.path);
  this.revision = 0;
});
When('I open journal day {string} displayed as {string}', async function (this: JournalWorld, date: string, display: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'journal.open', date, display } });
  assert.ok(reply.focus);
  this.journalPage = reply.focus;
  this.revision = reply.snapshot.revision;
});
Then('the editor focus is on a page', async function (this: JournalWorld) {
  const state = await this.runtime!.read();
  assert.ok(state.pages.some(page => page.uuid === this.journalPage));
});
Then('that page is discoverable by canonical date {string}', async function (this: JournalWorld, date: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'journal.open', date, display: date } });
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
When('the journal data store is reopened', async function (this: JournalWorld) {
  await this.runtime!.close();
  this.runtime = createEditorRuntime(this.path!);
  this.revision = (await this.runtime.read()).revision;
});
Then('the reopened journal page is the same journal page', async function (this: JournalWorld) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'journal.open', date: '2026-09-14', display: '2026/09/14' } });
  assert.equal(reply.focus, this.journalPage);
  this.revision = reply.snapshot.revision;
});
Then('that journal page still contains {string}', async function (this: JournalWorld, content: string) {
  const state = await this.runtime!.read();
  assert.equal(state.blocks.find(block => block.uuid === this.block)?.content, content);
});
After({ tags: '@journal' }, async function (this: JournalWorld) { await this.runtime?.close(); });