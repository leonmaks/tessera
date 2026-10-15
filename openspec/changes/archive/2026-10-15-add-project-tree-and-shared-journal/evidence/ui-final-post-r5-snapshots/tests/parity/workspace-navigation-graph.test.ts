import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import { inspectPinnedUpstream } from '../../packages/compatibility-oracle/src/index.js';
import { createWorkspaceNavigation } from '../../apps/web/src/workspace-navigation.js';
import { baseline } from '../support/harness.js';

// The rail is a Tessera product extension. The reference oracle covers canonical graph contents,
// not a claim that upstream has Tessera's section URLs. Both adapters consume this semantic fixture.
const fixture = { page: { uuid: '00000000-0000-4000-8000-000000000101', title: 'Workspace parity' },
  block: { uuid: '00000000-0000-4000-8000-000000000103', title: 'Canonical note' } };
const script = `(ns workspace-oracle
  (:require [datascript.core :as d] [logseq.db.sqlite.build :as build] [logseq.db.test.helper :as helper]))
(defn -main [& args]
(let [f (js->clj (js/JSON.parse (.toString (js/Buffer.from (first args) "base64") "utf8")) :keywordize-keys true)
      conn (helper/create-conn)
      page-id (uuid (get-in f [:page :uuid])) block-id (uuid (get-in f [:block :uuid]))]
  (build/create-blocks conn [{:page {:block/title (get-in f [:page :title]) :block/uuid page-id}
                             :blocks [{:block/title (get-in f [:block :title]) :block/uuid block-id}]}])
  (let [read-view (fn [] (mapv (fn [id] (let [e (d/entity @conn [:block/uuid id])]
                            {:uuid (str (:block/uuid e)) :content (:block/title e)})) [page-id block-id]))
        before (read-view) after (do (read-view) (read-view) (read-view))]
    (println (js/JSON.stringify (clj->js {:before before :after after}))))))`;

it('section navigation preserves canonical UUID/content against the pinned DB oracle', async () => {
  inspectPinnedUpstream(baseline, resolve('.reference/logseq'));
  const oraclePath = join(mkdtempSync(join(tmpdir(), 'tessera-workspace-oracle-')), 'workspace_oracle.cljs');
  writeFileSync(oraclePath, script);
  const output = execFileSync(process.execPath, ['scripts/run-pinned-upstream.mjs', '--', 'pnpm', '--dir', 'deps/db', 'exec', 'nbb-logseq', '-cp', ['test', 'script', resolve(oraclePath, '..')].join(process.platform === 'win32' ? ';' : ':'), '-m', 'workspace-oracle', Buffer.from(JSON.stringify(fixture)).toString('base64')],
    { encoding: 'utf8', env: { ...process.env, PATH: `${resolve('.reference/tools/babashka')}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH ?? ''}` } });
  const reference: unknown = JSON.parse(output.trim().split(/\r?\n/).at(-1) ?? 'null');
  let counter = 100;
  const uuid = { next: () => `00000000-0000-4000-8000-${(++counter).toString().padStart(12, '0')}` };
  const graph = createGraphDatabase({ path: ':memory:', clock: { now: () => 1 }, uuid });
  const outliner = createOutliner({ graph, uuid });
  try {
    const page = await outliner.createPage(fixture.page.title);
    const block = await outliner.insertBlock({ content: fixture.block.title, position: { kind: 'last-child', parent: page.uuid } });
    expect(page.uuid).toBe(fixture.page.uuid); expect(block.uuid).toBe(fixture.block.uuid);
    const snapshot = async () => { const state = await outliner.snapshot(); return [state.node(page.uuid)!, state.block(block.uuid)].map(node => ({ uuid: node.uuid, content: node.content })); };
    const before = await snapshot();
    const allFacts = await graph.scan(['*']);
    const navigation = createWorkspaceNavigation({ initialPath: '/journal', leave: async () => {}, publish: () => {} });
    await navigation.request('/projects'); await navigation.request('/knowledge'); await navigation.request('/journal');
    const after = await snapshot();
    expect(after).toEqual(before); expect(await graph.scan(['*'])).toEqual(allFacts);
    expect({ before, after }).toEqual(reference);
  } finally { await graph.close(); }
}, 30_000);
