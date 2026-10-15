import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { After, Given, Then, When } from '@cucumber/cucumber';
import { createEditorRuntime } from '../../../packages/graph-worker/src/editor-runtime.js';
import { plainTextToDocument } from '../../../packages/domain/src/index.js';

interface SettleWorld {
  runtime?: ReturnType<typeof createEditorRuntime>;
  path?: string;
  page?: string;
  block?: string;
  child?: string;
  childBefore?: { parent: string; page: string; order: string };
  revision: number;
  revisionBeforeSettle?: number;
}

const emptyDocument = plainTextToDocument('');

Given('an editor graph holding a page {string}', async function (this: SettleWorld, title: string) {
  this.path = join(mkdtempSync(join(tmpdir(), 'tessera-settle-bdd-')), 'graph.sqlite');
  this.runtime = createEditorRuntime(this.path);
  this.revision = (await this.runtime.read()).revision;
  const reply = await this.runtime.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'page.create', title } });
  assert.ok(reply.focus);
  this.page = reply.focus;
  this.revision = reply.snapshot.revision;
});
Given('a page block {string}', async function (this: SettleWorld, content: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.insert', parent: this.page!, content } });
  assert.ok(reply.focus);
  this.block = reply.focus;
  this.revision = reply.snapshot.revision;
});
Given('a child block {string} of the tracked block', async function (this: SettleWorld, content: string) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.insert', parent: this.block!, content } });
  assert.ok(reply.focus);
  this.child = reply.focus;
  this.revision = reply.snapshot.revision;
  const stored = reply.snapshot.blocks.find(node => node.uuid === this.child);
  assert.ok(stored);
  this.childBefore = { parent: stored.parent, page: stored.page, order: stored.order };
});
When('I settle the tracked block with an empty document', async function (this: SettleWorld) {
  this.revisionBeforeSettle = this.revision;
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.content.settle', uuid: this.block!, document: emptyDocument } });
  this.revision = reply.snapshot.revision;
});
When('I settle the tracked block with the document {string}', async function (this: SettleWorld, text: string) {
  this.revisionBeforeSettle = this.revision;
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.content.settle', uuid: this.block!, document: plainTextToDocument(text) } });
  this.revision = reply.snapshot.revision;
});
When('I delete the tracked block', async function (this: SettleWorld) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'block.delete', uuids: [this.block!] } });
  this.revision = reply.snapshot.revision;
});
When('I undo the settle in the editor graph', async function (this: SettleWorld) {
  const reply = await this.runtime!.execute({ operationId: randomUUID(), revision: this.revision, command: { kind: 'history.undo' } });
  this.revision = reply.snapshot.revision;
});
Then('the tracked block is not a live block', async function (this: SettleWorld) {
  const state = await this.runtime!.read();
  assert.equal(state.blocks.some(node => node.uuid === this.block), false, 'an emptied leaf block must not stay on the page');
});
Then('the tracked block is a live block again', async function (this: SettleWorld) {
  const state = await this.runtime!.read();
  assert.ok(state.blocks.some(node => node.uuid === this.block), 'one undo must restore the removed block');
});
Then('the tracked block is a live block with content {string}', async function (this: SettleWorld, content: string) {
  const state = await this.runtime!.read();
  assert.equal(state.blocks.find(node => node.uuid === this.block)?.content, content);
});
Then('the live page blocks are {string}', async function (this: SettleWorld, contents: string) {
  const state = await this.runtime!.read();
  const live = state.blocks.filter(node => node.parent === this.page).sort((a, b) => a.order.localeCompare(b.order)).map(node => node.content);
  assert.deepEqual(live, contents === '' ? [] : contents.split(','));
});
Then('the child block keeps its parent and order', async function (this: SettleWorld) {
  const state = await this.runtime!.read();
  const stored = state.blocks.find(node => node.uuid === this.child);
  assert.deepEqual({ parent: stored?.parent, page: stored?.page, order: stored?.order }, this.childBefore);
});
Then('the settle advanced the graph revision by exactly one', function (this: SettleWorld) {
  assert.equal(this.revision, this.revisionBeforeSettle! + 1, 'settling a block must be one graph transaction');
});
Then('the settle did not change the graph revision', function (this: SettleWorld) {
  assert.equal(this.revision, this.revisionBeforeSettle, 'settling a block that is gone must not advance the graph revision');
});
After({ tags: '@block-settle' }, async function (this: SettleWorld) { await this.runtime?.close(); });
