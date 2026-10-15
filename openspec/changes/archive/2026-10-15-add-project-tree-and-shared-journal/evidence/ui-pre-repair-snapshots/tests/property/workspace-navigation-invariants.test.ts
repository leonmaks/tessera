import { expect, it, vi } from 'vitest';
import fc from 'fast-check';
import { createWorkspaceNavigation } from '../../apps/web/src/workspace-navigation.js';
import { createSectionProviderController } from '../../apps/web/src/workspace-sections.js';

it('history cancellation and refused traversal keep address, view and source index coherent', async () => {
  await fc.assert(fc.asyncProperty(fc.boolean(), fc.boolean(), async (reject, returnToSource) => {
    vi.resetModules();
    const entries = [
      { path: '/journal', state: { tesseraHistoryIndex: 0, foreign: 'journal' } },
      { path: '/knowledge', state: { tesseraHistoryIndex: 1, foreign: 'knowledge' } },
    ];
    let cursor = 1;
    const pop = new Set<() => void>();
    const location = { pathname: '/knowledge', href: 'http://workspace.test/knowledge' };
    const point = () => { location.pathname = entries[cursor]!.path; location.href = `http://workspace.test${location.pathname}`; };
    const history = {
      get state() { return entries[cursor]!.state; },
      replaceState(state: typeof entries[number]['state'], _unused: string, href: string) { entries[cursor] = { state, path: new URL(href, location.href).pathname }; point(); },
      pushState(state: typeof entries[number]['state'], _unused: string, href: string) { entries.splice(cursor + 1); entries.push({ state, path: new URL(href, location.href).pathname }); cursor++; point(); },
      go(delta: number) { const next = cursor + delta; if (next < 0 || next >= entries.length) return; cursor = next; point(); queueMicrotask(() => { for (const callback of pop) callback(); }); },
    };
    vi.stubGlobal('window', { location, history, addEventListener: (_name: string, callback: () => void) => pop.add(callback) });
    try {
      const router = await import('../../apps/web/src/router.js');
      let finish!: () => void;
      let started!: () => void;
      const begun = new Promise<void>(resolve => { started = resolve; });
      const pending = new Promise<void>((resolve, refuse) => { finish = () => reject ? refuse(new Error('refused')) : resolve(); });
      let retry = false;
      router.configureNavigation({ leave: () => { started(); return retry ? Promise.resolve() : pending; }, commit() {}, error() {} });
      history.go(-1); await begun;
      if (returnToSource) router.goTo({ kind: 'knowledge-index' });
      finish();
      for (let i = 0; i < 30; i++) await Promise.resolve();
      const expected = reject || returnToSource ? '/knowledge' : '/journal';
      expect(router.currentPath()).toBe(expected); expect(location.pathname).toBe(expected);
      expect(entries.length).toBe(2);
      if (reject && !returnToSource) {
        retry = true; await router.retryNavigation();
        for (let i = 0; i < 30; i++) await Promise.resolve();
        expect(router.currentPath()).toBe('/journal'); expect(location.pathname).toBe('/journal');
        expect(entries.length).toBe(2); expect(history.state.foreign).toBe('journal');
      }
    } finally { vi.unstubAllGlobals(); }
  }), { numRuns: 24 });
});

it('rejected random destination batches retain source identity and retry only the last target', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom('/projects', '/knowledge'), { minLength: 1, maxLength: 20 }), fc.string(), async (targets, text) => {
    const source = { uuid: '00000000-0000-4000-8000-000000000123', text };
    const durable = new Map([[source.uuid, source]]);
    let refused = true;
    const captured: typeof source[] = [];
    const nav = createWorkspaceNavigation({ initialPath: '/journal', leave: async () => {
      captured.push(durable.get(source.uuid)!);
      if (refused) throw new Error('refused');
      durable.delete(source.uuid);
    }, publish() { expect(durable.size).toBe(0); } });
    const replies = await Promise.allSettled(targets.map(target => nav.request(target)));
    expect(replies.every(reply => reply.status === 'rejected')).toBe(true);
    expect(nav.currentPath()).toBe('/journal'); expect(durable.get(source.uuid)).toBe(source);
    refused = false; await nav.retry(); expect(nav.currentPath()).toBe(targets.at(-1));
    expect(captured).toEqual([source, source]);
  }), { numRuns: 100 });
});

it('provider completion permutations cannot replace the latest committed context', async () => {
  await fc.assert(fc.asyncProperty(fc.shuffledSubarray([0, 1, 2, 3], { minLength: 4, maxLength: 4 }), async order => {
    const controller = createSectionProviderController();
    const releases: (() => void)[] = [];
    const jobs = [0, 1, 2, 3].map(generation => controller.load({ section: 'projects', path: '/projects', revision: 1, generation }, () => new Promise(resolve => { releases.push(() => resolve({ status: 'ready', nodes: [{ uuid: '00000000-0000-4000-8000-000000000123', title: String(generation) }] })); })));
    for (const index of order) { releases[index]!(); await jobs[index]; }
    expect(controller.snapshot()?.context.generation).toBe(3);
    expect(controller.snapshot()?.projection).toEqual({ status: 'ready', nodes: [{ uuid: '00000000-0000-4000-8000-000000000123', title: '3' }] });
  }), { numRuns: 50 });
});

it('arbitrary pending target sequences share one leave and publish only their latest target', async () => {
  await fc.assert(fc.asyncProperty(fc.array(fc.constantFrom('/projects', '/knowledge', '/pages'), { minLength: 1, maxLength: 30 }), async targets => {
    let release!: () => void; let saves = 0;
    const publications: string[] = [];
    const nav = createWorkspaceNavigation({ initialPath: '/journal', leave: () => { saves++; return new Promise<void>(done => { release = done; }); }, publish: href => { publications.push(href); } });
    const pending = targets.map(target => nav.request(target));
    await Promise.resolve();
    expect(nav.currentPath()).toBe('/journal'); expect(publications).toEqual([]);
    release(); await Promise.all(pending);
    expect(saves).toBe(1); expect(publications).toEqual([targets.at(-1)]);
  }), { numRuns: 100 });
});
