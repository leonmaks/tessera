import { it, expect } from 'vitest';
import { decodeWorkspaceViewState, resolveWorkspaceTarget } from '../../apps/web/src/workspace-view-state.js';
const id = '00000000-0000-4000-8000-000000000101';
it('PJ40 remembers literal scoped addresses without serializing content', () => {
  const value = { version: 1, activeSection: 'projects', sections: { projects: {
    href: `/projects/${id}/journal`, mainScrollY: 12, navigatorScrollY: 34,
    expandedNodeIds: [id], selectedEntityId: id,
  } }, drafts: ['must never be stored'] };
  const result = decodeWorkspaceViewState(value);
  expect(result?.sections.projects?.href).toBe(value.sections.projects.href);
  expect(JSON.stringify(result)).not.toContain('must never');
});
it('PJ45 deleted remembered event falls back rather than authorizing creation', () => {
  expect(resolveWorkspaceTarget('journal', `/events/${id}`, [])).toBe('/journal');
});
