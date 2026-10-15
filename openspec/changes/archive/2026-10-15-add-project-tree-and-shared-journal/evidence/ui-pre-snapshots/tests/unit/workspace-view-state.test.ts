import { expect, it } from 'vitest';
import { decodeWorkspaceViewState, encodeWorkspaceViewState, resolveWorkspaceTarget, persistWorkspaceViewState } from '../../apps/web/src/workspace-view-state.js';

const valid = { version: 1, activeSection: 'knowledge', sections: { knowledge: {
  href: '/knowledge', mainScrollY: 12, navigatorScrollY: 34, expandedNodeIds: [], selectedEntityId: null,
} } } as const;

it('WS24 round trips only presentation fields', () => {
  const decoded = decodeWorkspaceViewState({ ...valid, drafts: ['secret'], width: 500 });
  expect(decoded).toEqual(valid);
  expect(JSON.parse(encodeWorkspaceViewState(decoded!))).toEqual(valid);
});
it('WS25 rejects unknown versions and mismatched section routes', () => {
  for (const input of [null, [], 'x', { ...valid, version: 99 }, { ...valid, sections: { knowledge: { ...valid.sections.knowledge, href: '/projects' } } }]) {
    expect(decodeWorkspaceViewState(input)).toBeNull();
  }
});
it('WS25 rejects nonfinite or negative positions', () => {
  for (const mainScrollY of [NaN, Infinity, -1]) {
    expect(decodeWorkspaceViewState({ ...valid, sections: { knowledge: { ...valid.sections.knowledge, mainScrollY } } })).toBeNull();
  }
});

it('WS26 deleted remembered pages fall back without recreating entities', () => {
  const href = '/pages/00000000-0000-4000-8000-000000000101';
  expect(resolveWorkspaceTarget('knowledge', href, [])).toBe('/knowledge');
  expect(resolveWorkspaceTarget('knowledge', href, [{ uuid: href.slice(7) }])).toBe(href);
  expect(resolveWorkspaceTarget('knowledge', '/projects', [])).toBe('/knowledge');
});

it('WS27 optional storage failure returns failure without changing the caller state', () => {
  expect(persistWorkspaceViewState({ setItem() { throw new Error('quota'); } }, valid)).toBe(false);
  expect(valid.sections.knowledge.mainScrollY).toBe(12);
});

it('WS25 bounded encoding discards oldest optional expansions and never serializes content', () => {
  const expandedNodeIds = Array.from({ length: 400 }, (_, i) => `node:${String(i).padStart(4, '0')}`);
  const encoded = encodeWorkspaceViewState({ ...valid, sections: { knowledge: { ...valid.sections.knowledge, expandedNodeIds } } });
  expect(new TextEncoder().encode(encoded).byteLength).toBeLessThanOrEqual(16384);
  expect(decodeWorkspaceViewState(JSON.parse(encoded))?.sections.knowledge?.expandedNodeIds).toEqual(expandedNodeIds.slice(-128));
});
