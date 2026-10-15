import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { After, Given, When, Then } from '@cucumber/cucumber';
import { createEditorRuntime } from '../../../packages/graph-worker/src/editor-runtime.js';

interface ProjectJournalWorld {
  projectRuntime?: ReturnType<typeof createEditorRuntime>;
  projectRevision?: number;
  projectResult?: unknown;
  projectFailure?: unknown;
  projectEvent?: string;
  projectBody?: string;
  projectGraphId?: string;
}
async function initialize(world: ProjectJournalWorld): Promise<void> {
  world.projectRuntime = createEditorRuntime(':memory:');
  world.projectRevision = (await world.projectRuntime.read()).revision;
  world.projectGraphId = String(record(await world.projectRuntime.query('workspace.identity', {})).graphId);
}
function runtime(world: ProjectJournalWorld) {
  assert.ok(world.projectRuntime, 'The scenario must own a real runtime');
  return world.projectRuntime;
}
function record(value: unknown): Record<string, unknown> {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), 'Expected validated projection object');
  return value as Record<string, unknown>;
}
Given('an open DB graph without project nodes', async function(this: ProjectJournalWorld) { await initialize(this); });
Given('the general journal is open at D', async function(this: ProjectJournalWorld) { await initialize(this); });
When('Projects is selected', async function(this: ProjectJournalWorld) {
  try { this.projectResult = await runtime(this).query('workspace.projects.tree', { graphId: this.projectGraphId }); }
  catch (error: unknown) { this.projectFailure = error; }
});
Then('its catalog must be empty and offer creation', function(this: ProjectJournalWorld) {
  assert.equal(this.projectFailure, undefined, `Ready project catalog rejected: ${String(this.projectFailure)}`);
  const result = record(this.projectResult);
  assert.deepEqual(result.nodes, []);
  assert.equal(record(result.capabilities).createProject, true);
});
Then('graph revision must remain unchanged', async function(this: ProjectJournalWorld) {
  assert.equal((await runtime(this).read()).revision, this.projectRevision);
});
When('the user starts a note and immediately types text without a title or project', async function(this: ProjectJournalWorld) {
  this.projectEvent = randomUUID(); this.projectBody = randomUUID();
  try {
    const result = await runtime(this).execute({ kind: 'workspace.command', protocolVersion: 1, graphId: this.projectGraphId, operationId: randomUUID(), expectedRevision: this.projectRevision,
      command: { kind: 'event.create', uuid: this.projectEvent, eventKind: 'note', recordingDate: '2031-03-19',
        notesRoot: randomUUID(), body: this.projectBody, projects: [] } });
    this.projectResult = await runtime(this).execute({ operationId: randomUUID(), revision: result.snapshot.revision,
      command: { kind: 'block.update', uuid: this.projectBody, content: 'Последняя мысль' } });
  } catch (error: unknown) { this.projectFailure = error; }
});
Then('a dated note with an automatic title must be saved', async function(this: ProjectJournalWorld) {
  assert.equal(this.projectFailure, undefined, `Semantic capture rejected: ${String(this.projectFailure)}`);
  const snapshot = await runtime(this).read();
  const page = snapshot.pages.find(p => p.uuid === this.projectEvent);
  assert.ok(page && page.content.length > 0, 'Canonical page must have an automatic stored title');
  assert.equal(snapshot.blocks.find(b => b.uuid === this.projectBody)?.content, 'Последняя мысль');
});
Then('it must appear in the general journal and Without Project selection', async function(this: ProjectJournalWorld) {
  for (const withoutProject of [false, true]) {
    const result = record(await runtime(this).query('workspace.journal', {
      graphId: this.projectGraphId, scope: { kind: 'all' }, from: '2031-03-19', to: '2031-03-19', withoutProject,
    }));
    assert.ok(Array.isArray(result.rows), 'Journal rows must be an array');
    assert.equal(result.rows.filter((row: unknown) => record(row).eventUuid === this.projectEvent).length, 1);
  }
});
After({ tags: '@project-journals' }, async function(this: ProjectJournalWorld) { await this.projectRuntime?.close(); });
