import { expect, it } from 'vitest';
import { parseRichDocument, stableJson } from '@tessera-ts/domain';
import { sectionDisclosureDocumentKey } from '../../apps/web/src/section-disclosure-preferences.js';

it('uses the acknowledged canonical key for a draft with empty paragraph defaults', () => {
  const draft = {
    type: 'doc',
    schema: 1,
    content: [
      { type: 'details', content: [
        { type: 'detailsSummary', content: [{ type: 'text', text: 'Section' }] },
        { type: 'detailsContent', content: [{ type: 'paragraph' }] },
      ] },
      { type: 'paragraph' },
    ],
  };
  const saved = parseRichDocument(draft);
  expect(sectionDisclosureDocumentKey(draft)).toBe(stableJson(saved));
  expect(sectionDisclosureDocumentKey(saved)).toBe(sectionDisclosureDocumentKey(draft));
  expect(sectionDisclosureDocumentKey({ ...saved, content: saved.content.slice(0, 1) })).not.toBe(sectionDisclosureDocumentKey(draft));
  expect(sectionDisclosureDocumentKey({ type: 'doc', content: [] })).toBeUndefined();
});
