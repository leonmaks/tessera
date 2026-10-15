import { expect, it } from 'vitest';
import fc from 'fast-check';
import { decodeWorkspaceViewState, encodeWorkspaceViewState } from '../../apps/web/src/workspace-view-state.js';

it('unknown view preferences decode totally without promoting data to authority', () => {
  fc.assert(fc.property(fc.jsonValue(), input => {
    const decoded = decodeWorkspaceViewState(input);
    if (decoded !== null) {
      expect(Object.keys(decoded).sort()).toEqual(['activeSection', 'sections', 'version']);
      expect(decodeWorkspaceViewState(JSON.parse(encodeWorkspaceViewState(decoded)))).toEqual(decoded);
    }
  }), { numRuns: 500 });
});

it('independent admitted scroll positions round trip and cannot mutate their input', () => {
  fc.assert(fc.property(fc.nat(1_000_000), fc.nat(1_000_000), (journalY, knowledgeY) => {
    const value = { version: 1, activeSection: 'journal', sections: {
      journal: { href: '/journal', mainScrollY: journalY, navigatorScrollY: 2, expandedNodeIds: [], selectedEntityId: null },
      knowledge: { href: '/knowledge', mainScrollY: knowledgeY, navigatorScrollY: 9, expandedNodeIds: [], selectedEntityId: null },
    } } as const;
    const decoded = decodeWorkspaceViewState(value); expect(decoded).toEqual(value);
    expect(decoded?.sections.journal).not.toBe(value.sections.journal);
    expect(decodeWorkspaceViewState(JSON.parse(encodeWorkspaceViewState(decoded!)))).toEqual(value);
  }), { numRuns: 100 });
});
