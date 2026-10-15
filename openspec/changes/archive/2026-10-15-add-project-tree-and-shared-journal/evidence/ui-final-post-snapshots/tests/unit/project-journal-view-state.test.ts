import { it, expect } from 'vitest';
import { decodeWorkspaceViewState, resolveWorkspaceTarget } from '../../apps/web/src/workspace-view-state.js';
import { readProjectJournalView, persistProjectJournalView } from '../../apps/web/src/project-journal-view-state.js';
const id = '00000000-0000-4000-8000-000000000101';
it('project preferences accept only literal scopes and enforce the UTF8 byte bound',()=>{
  const malformed={version:1,graphId:id,expanded:[id],scopes:{'editable text is not a scope':{kind:'all',from:'2031-03-19',to:'2031-03-20',selectedDate:'2031-03-19',includeDescendants:false,withoutProject:false}},fields:{}};
  expect(readProjectJournalView({getItem:()=>JSON.stringify(malformed)},id).scopes).toEqual({});
  const fields=Object.fromEntries(Array.from({length:600},(_,n)=>[`/events/${id}/${String(n).padStart(36,'я')}`,true]));
  expect(new TextEncoder().encode(JSON.stringify(fields)).length).toBeGreaterThan(65536);
  let written=false;expect(persistProjectJournalView({setItem:()=>{written=true;}},{version:1,graphId:id,expanded:[],scopes:{},fields})).toBe(false);expect(written).toBe(false);
});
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
