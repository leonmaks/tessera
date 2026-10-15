import { expect, it } from 'vitest';
import fc from 'fast-check';
import { projectBlockContent, contentViewMode, toggleContentFold } from '../../apps/web/src/block-content-folding.js';

it('arbitrary own toggles preserve children, independent preferences and canonical content', () => {
  fc.assert(fc.property(fc.array(fc.constantFrom('parent', 'child', 'other')), fc.string(), (sequence, text) => {
    const document = { type: 'doc', schema: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] };
    const before = JSON.stringify(document);
    const tree = new Set(['ancestor']);
    let prefs: ReadonlySet<string> = new Set(['untouched']);
    const counts = new Map<string, number>();
    for (const id of sequence) {
      const old = prefs;
      prefs = toggleContentFold(prefs, id);
      expect(old.has('untouched')).toBe(true);
      counts.set(id, (counts.get(id) ?? 0) + 1);
      const projection = projectBlockContent(document);
      contentViewMode(projection, true, prefs.has(id), false, false);
      expect(JSON.stringify(document)).toBe(before);
      expect([...tree]).toEqual(['ancestor']);
    }
    for (const id of ['parent', 'child', 'other']) expect(prefs.has(id)).toBe(((counts.get(id) ?? 0) % 2) === 1);
    expect(prefs.has('untouched')).toBe(true);
  }));
});

it('editing overrides any folded view while the canonical first row remains a prefix', () => {
  fc.assert(fc.property(fc.array(fc.string({ maxLength: 80 }), { minLength: 1, maxLength: 12 }), lines => {
    const document = { type: 'doc', schema: 1, content: lines.map(text => ({ type: 'paragraph', content: [{ type: 'text', text }] })) };
    const before = JSON.stringify(document);
    const projection = projectBlockContent(document);
    expect(lines[0]?.startsWith(projection.text)).toBe(true);
    expect(contentViewMode(projection, true, true, true, false).compact).toBe(false);
    expect(JSON.stringify(document)).toBe(before);
  }));
});


it('arbitrary inline labels yield one logical row and leave their canonical payload untouched', () => {
  fc.assert(fc.property(fc.oneof(fc.string(), fc.tuple(fc.string(), fc.constantFrom('\n', '\r', '\u2028', '\u2029'), fc.string()).map(parts => parts.join(''))), fc.constantFrom('attachment', 'futureInline'), (label, type) => {
    const document = { type: 'doc', schema: 1, content: [{ type: 'paragraph', content: [
      { type, attrs: { asset: 'asset', label } }, { type: 'text', text: 'After' },
    ] }] };
    const before = JSON.stringify(document);
    const projection = projectBlockContent(document);
    expect(projection.valid).toBe(true);
    expect(projection.text).not.toMatch(/[\n\r\u2028\u2029]/u);
    const first = label.split(/[\n\r\u2028\u2029]/u)[0]!;
    expect(projection.text).toBe(first.length !== label.length ? first : label + 'After');
    expect(JSON.stringify(document)).toBe(before);
  }));
});
