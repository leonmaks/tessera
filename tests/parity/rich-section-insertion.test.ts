import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';
import { z } from 'zod';
import { documentToPlainText, type EditorSnapshot } from '@tessera-ts/domain';
import { inspectPinnedUpstream } from '../../packages/compatibility-oracle/src/index.js';
import { baseline, sha } from '../support/harness.js';
import { openProjectJournalBdd, closeProjectJournalBdd } from '../support/project-journal-ui.js';
import { creationCaret, creationDocument, chooseNestedCreation } from '../support/rich-section-insertion.js';
import { awaitSaved } from '../support/save-state.js';

const record = z.strictObject({ uuid: z.uuid(), title: z.string() });
const fixtureSchema = z.strictObject({
  page: record, root: record.extend({ edited: z.string() }), child: record, sibling: record,
});
const node = z.strictObject({
  uuid: z.uuid(), kind: z.enum(['page', 'block']), content: z.string(),
  children: z.array(z.uuid()), parent: z.uuid().optional(), page: z.uuid().optional(),
});
const finalLine = (output: string): unknown => JSON.parse(output.trim().split(/\r?\n/).at(-1)!);

it('RES19-04 candidate menu insertion and shared undo match pinned native graph semantics', async () => {
  inspectPinnedUpstream(baseline, resolve('.reference/logseq'));
  const fixtureText = readFileSync('tests/fixtures/parity/rich-section-insertion.json', 'utf8');
  const fixture = fixtureSchema.parse(JSON.parse(fixtureText));
  const { page: rootPage, root, child, sibling } = fixture;
  const options = { depth: 3, heading: true };
  expect(documentToPlainText(creationDocument(options))).toBe(root.title);
  expect(documentToPlainText(creationDocument(options, true))).toBe(root.edited);
  // Reuse the pinned native worker; compare graph semantics, not native rich UI.
  const validated = execFileSync(process.execPath, ['tests/fixtures/parity/rich-editor-section/run-native.mjs'], {
    encoding: 'utf8', windowsHide: true, timeout: 300000, maxBuffer: 8 * 1024 * 1024,
  });
  const { provenance } = z.object({ provenance: z.strictObject({
    engine: z.literal('pinned-shadow-native-worker'), commit: z.literal(sha),
    adapterSHA256: z.string(), compiledSHA256: z.string(),
  }) }).parse(finalLine(validated));
  const hash = (p: string) => createHash('sha256').update(readFileSync(p)).digest('hex');
  const executable = resolve('.reference/logseq/static/section-native-oracle.cjs');
  expect(provenance.adapterSHA256).toBe(hash('tests/fixtures/parity/rich-editor-section/native_oracle.cljs'));
  expect(provenance.compiledSHA256).toBe(hash(executable));
  const native = z.strictObject({
    before: z.array(node), updated: z.array(node), undone: z.array(node),
    updateCommits: z.number(), undoCommits: z.number(), tokensPreserved: z.boolean(),
  }).parse(finalLine(execFileSync(process.execPath, [executable, Buffer.from(fixtureText).toString('base64')], {
    cwd: resolve('.reference/logseq'), encoding: 'utf8', windowsHide: true, timeout: 60000,
    maxBuffer: 8 * 1024 * 1024,
  })));
  expect(native.before).toEqual(native.undone);
  expect(native.tokensPreserved).toBe(true);
  expect(native.updateCommits).toBe(1);
  expect(native.undoCommits).toBe(1);

  const env = await openProjectJournalBdd();
  try {
    const { driver: d, page } = env;
    const parent = (await d.legacy({ kind: 'page.create', title: rootPage.title })).focus!;
    const id = (await d.legacy({ kind: 'block.insert', parent, content: root.title, document: creationDocument(options) })).focus!;
    const childId = (await d.legacy({ kind: 'block.insert', parent: id, content: child.title })).focus!;
    const siblingId = (await d.legacy({ kind: 'block.insert', parent, content: sibling.title })).focus!;
    // Public semantic commands generate candidate UUIDs. Normalize only this bijection.
    const ids = [parent, id, childId, siblingId];
    const idMap = new Map(ids.map((actual, i) => [actual, Object.values(fixture)[i]!.uuid]));
    const normalized = (snapshot: EditorSnapshot) => ids.map(actual => {
      const x = [...snapshot.pages, ...snapshot.blocks].find(b => b.uuid === actual)!;
      const children = snapshot.blocks.filter(b => b.parent === actual)
        .sort((a, b) => a.order < b.order ? -1 : a.order > b.order ? 1 : 0)
        .map(b => idMap.get(b.uuid));
      return { uuid: idMap.get(actual), kind: x.kind, content: x.content, children,
        ...(x.kind === 'block' ? { parent: idMap.get(x.parent), page: idMap.get(x.page) } : {}) };
    });
    const before = await d.snapshot();
    expect(normalized(before)).toEqual(native.before);
    const path = '/pages/' + parent;
    await d.go(path);
    await page.locator(`[data-block="${id}"] p`).first().click();
    const editor = page.locator(`[data-block="${id}"][contenteditable=true]`);
    const host = page.locator(`[data-testid=block-row][data-uuid="${id}"]`);
    const sections = editor.locator('[data-rich-section]');
    const parentSection = sections.nth(2);
    const body = parentSection.locator(':scope > div > [data-type=detailsContent]');
    const row = body.locator(':scope > :first-child');
    await creationCaret(row, 5);
    await editor.press('Control+Shift+P');
    const insert = host.getByRole('button', { name: 'Вставить секцию', exact: true });
    await chooseNestedCreation({ d, page, id, parent, path, editor, host, sections, parentSection, body, row, insert, options });
    await editor.press('Control+Enter');
    await awaitSaved(page);
    const updated = await d.snapshot();
    expect(updated.revision - before.revision).toBe(native.updateCommits);
    expect(updated.blocks.find(b => b.uuid === id)?.document).toEqual(creationDocument(options, true));
    expect(normalized(updated)).toEqual(native.updated);
    const undone = (await d.legacy({ kind: 'history.undo' })).snapshot;
    expect(undone.revision - updated.revision).toBe(native.undoCommits);
    expect(undone.blocks.find(b => b.uuid === id)?.document).toEqual(creationDocument(options));
    expect(normalized(undone)).toEqual(native.undone);
    for (const snapshot of [updated, undone]) {
      expect(snapshot.blocks.map(b => [b.uuid, b.order])).toEqual(before.blocks.map(b => [b.uuid, b.order]));
    }
  } finally {
    await env.close();
    await closeProjectJournalBdd();
  }
}, 360000);
