import { expect, it } from 'vitest';
import fc from 'fast-check';
import { createGraphDatabase } from '../../packages/graph-db/src/index.js';
import { createOutliner } from '../../packages/outliner/src/index.js';
import { asUUID } from '../../packages/domain/src/index.js';

it('compound history roundtrips random content metadata and subtree moves without changing UUIDs', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.record({ content: fc.string({ maxLength: 50 }), linked: fc.boolean(), nested: fc.boolean(), commitFailure: fc.boolean(), inverseFailure: fc.boolean(), redoFailure: fc.boolean() }), { minLength: 1, maxLength: 12 }), async edits => {
    let counter = 0;
    const uuid = { next: () => `20000000-0000-4000-8000-${(++counter).toString().padStart(12, '0')}` };
    const graph = createGraphDatabase({ path: ':memory:', uuid, clock: { now: () => 1 } });
    let reject = false;
    const outliner = createOutliner({ graph: { scan: pattern => graph.scan(pattern), transact: input => reject ? Promise.reject(new Error('injected persistence failure')) : graph.transact(input) }, uuid });
    const service = outliner as unknown as { prepareComposition: (input: unknown) => Promise<{ commit(): Promise<void> }> };
    const p = asUUID('30000000-0000-4000-8000-000000000001'), b = asUUID('30000000-0000-4000-8000-000000000002'), c = asUUID('30000000-0000-4000-8000-000000000003');
    const observable = async () => {
      const state = await outliner.snapshot();
      return { nodes: [state.node(p), state.block(b), state.block(c)], marker: await graph.pull([':test/linked'], b) };
    };
    try {
      await (await service.prepareComposition({ operationId: asUUID(uuid.next()), steps: [
        { kind: 'page.create', uuid: p, content: 'P' },
        { kind: 'block.insert', uuid: b, input: { content: 'B', position: { kind: 'last-child', parent: p } } },
        { kind: 'block.insert', uuid: c, input: { content: 'C', position: { kind: 'last-child', parent: b } } },
      ], effects: [{ kind: 'fact.set', entity: b, attribute: ':test/linked', value: false }] })).commit();
      for (const edit of edits) {
        const before = await observable();
        const state = await outliner.snapshot();
        const changed = state.block(b).content !== edit.content || state.block(c).parent !== (edit.nested ? b : p)
          || (before.marker.status === 'found' ? before.marker.entity.attributes[':test/linked']?.[0] : undefined) !== edit.linked;
        const candidate = await service.prepareComposition({ operationId: asUUID(uuid.next()), steps: [
          { kind: 'block.update', uuid: b, content: edit.content },
          { kind: 'block.move', uuid: c, position: { kind: 'last-child', parent: edit.nested ? b : p } },
        ], effects: [{ kind: 'fact.replace', entity: b, attribute: ':test/linked', value: edit.linked }] });
        expect(await observable()).toEqual(before);
        const revision = graph.revision;
        if (edit.commitFailure && changed) {
          const facts = await graph.scan(['*']); const history = outliner.history(); reject = true;
          await expect(candidate.commit()).rejects.toThrow('injected persistence failure'); reject = false;
          expect(await graph.scan(['*'])).toEqual(facts); expect(outliner.history()).toEqual(history); expect(graph.revision).toBe(revision);
        }
        await candidate.commit();
        const after = await observable();
        expect(after.nodes[1]).toMatchObject({ uuid: b, parent: p, page: p, content: edit.content });
        expect(after.nodes[2]).toMatchObject({ uuid: c, parent: edit.nested ? b : p, page: p });
        if (graph.revision !== revision) {
          expect(graph.revision).toBe(revision + 1);
          await graph.transact({ operationId: asUUID(uuid.next()), source: 'sync', assertions: [{ kind: 'fact.replace', entity: b, attribute: ':test/foreign', value: true }] });
          if (edit.inverseFailure) {
            const facts = await graph.scan(['*']); const history = outliner.history(); reject = true;
            await expect(outliner.undo()).rejects.toThrow('injected persistence failure'); reject = false;
            expect(await graph.scan(['*'])).toEqual(facts); expect(outliner.history()).toEqual(history);
          }
          await outliner.undo(); expect(await observable()).toEqual(before);
          expect(await graph.pull([':test/foreign'], b)).toMatchObject({ status: 'found', entity: { attributes: { ':test/foreign': [true] } } });
          if (edit.redoFailure) {
            const facts = await graph.scan(['*']); const history = outliner.history(); reject = true;
            await expect(outliner.redo()).rejects.toThrow('injected persistence failure'); reject = false;
            expect(await graph.scan(['*'])).toEqual(facts); expect(outliner.history()).toEqual(history);
          }
          await outliner.redo(); expect(await observable()).toEqual(after);
          expect(await graph.pull([':test/foreign'], b)).toMatchObject({ status: 'found', entity: { attributes: { ':test/foreign': [true] } } });
        } else { expect(after).toEqual(before); }
      }
    } finally { await graph.close(); }
  }), { seed: 20261014, numRuns: 50 });
});
