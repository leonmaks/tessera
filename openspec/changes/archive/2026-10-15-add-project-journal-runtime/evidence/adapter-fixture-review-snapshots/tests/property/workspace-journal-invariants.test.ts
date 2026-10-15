import { expect, it } from 'vitest';
import fc from 'fast-check';
import { createEditorRuntime } from '../../packages/graph-worker/src/editor-runtime.js';
import { pathFor, run, capture, project, journal, rows, record } from '../support/project-journal-runtime.js';

it('PR03 PR08 membership date projections never duplicate ownership or mutate on read', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.tuple(fc.boolean(), fc.boolean(), fc.boolean()), { minLength: 1, maxLength: 6 }), async entries => {
    const runtime = createEditorRuntime(pathFor());
    try {
      const a = await project(runtime, 'A'); const b = await project(runtime, 'B'); const expected: string[] = [];
      for (const [linkA, linkB, equalDates] of entries) {
        const e = await capture(runtime, 'task', [...(linkA ? [a] : []), ...(linkB ? [b] : [])]); expected.push(e.uuid);
        await run(runtime, { kind: 'event.task-set', uuid: e.uuid, scheduled: '2031-03-19', deadline: equalDates ? '2031-03-19' : '2031-03-20' });
      }
      const before = await runtime.read(); const output = await journal(runtime, { kind: 'all' }, { to: '2031-03-20' }); const result = rows(output.rows);
      expect(new Set(result.map(x => `${x.eventUuid}/${x.date}`)).size).toBe(result.length);
      expect(new Set(result.map(x => x.eventUuid))).toEqual(new Set(expected));
      for (const row of result) expect(new Set(row.roles as string[]).size).toBe((row.roles as string[]).length);
      expect(before.pages.filter(p => expected.includes(p.uuid))).toHaveLength(entries.length);
      expect(rows((await journal(runtime, { kind: 'project', uuid: a })).rows).every(x => (x.projects as string[]).includes(a))).toBe(true);
      expect(record(output.snapshot).revision).toBe(output.revision); expect(await runtime.read()).toEqual(before);
    } finally { await runtime.close(); }
  }), { seed: 20310320, numRuns: 12 });
});
