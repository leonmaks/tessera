import { describe, expect, it } from 'vitest';
import { projectBlockContent, contentViewMode, toggleContentFold, recoverRejectedContent, contentMutationKey } from '../../apps/web/src/block-content-folding.js';

const doc = (...content: unknown[]) => ({ type: 'doc', schema: 1, content });
const p = (text: string) => ({ type: 'paragraph', content: [{ type: 'text', text }] });

describe('own content projection', () => {
  it('keeps a fitting short row in its only presentation, independently of children', () => {
    const projection = projectBlockContent(doc(p('В работе')));
    expect(projection.text).toBe('В работе');
    expect(projection.hasMore).toBe(false);
    expect(contentViewMode(projection, false, true, false, false)).toEqual({ foldable: false, compact: false, indicator: null });
  });
  it('distinguishes logical rows from soft wrapping and takes multiline priority', () => {
    const single = projectBlockContent(doc(p('Long '.repeat(100))));
    expect(contentViewMode(single, true, true, false, false)).toEqual({ foldable: true, compact: true, indicator: 'arrow-right' });
    const multi = projectBlockContent(doc(p('Long '.repeat(100)), p('Second')));
    expect(contentViewMode(multi, true, true, false, false).indicator).toBe('chevron-down');
    expect(contentViewMode(single, true, false, false, false).indicator).toBe('chevron-up');
  });
  it('stops at the first hard break without changing marks or the input', () => {
    const input = doc({ type: 'paragraph', content: [
      { type: 'text', text: 'First', marks: [{ type: 'bold' }, { type: 'italic' }] },
      { type: 'hardBreak' }, { type: 'text', text: 'Second' },
    ] });
    const original = JSON.stringify(input);
    const projection = projectBlockContent(input);
    expect(projection.text).toBe('First');
    expect(projection.firstRow?.content).toEqual([{ type: 'text', text: 'First', marks: [{ type: 'bold' }, { type: 'italic' }] }]);
    expect(projection.hasMore).toBe(true);
    expect(JSON.stringify(input)).toBe(original);
  });
  it('retains an empty first row instead of substituting the second paragraph', () => {
    expect(projectBlockContent(doc(p(''), p('Second')))).toMatchObject({ text: '', hasMore: true });
    expect(contentViewMode(projectBlockContent(doc(p(''))), false, false, false, false).foldable).toBe(false);
  });
  it.each(['bulletList', 'blockquote', 'codeBlock', 'futureContainer'])('uses readable projection for %s without graph children', type => {
    const input = doc({ type, content: [p('Первый'), p('Второй')] });
    const original = JSON.stringify(input);
    expect(projectBlockContent(input)).toMatchObject({ text: 'Первый', hasMore: true, valid: true });
    expect(JSON.stringify(input)).toBe(original);
  });
  it.each(['image', 'attachment'])('identifies a nontext %s and preserves its original payload', type => {
    const input = doc({ type, attrs: { asset: 'asset-uuid' } });
    const projection = projectBlockContent(input);
    expect(projection.text.length).toBeGreaterThan(0);
    expect(projection.hasMore).toBe(true);
    expect(input.content[0]).toEqual({ type, attrs: { asset: 'asset-uuid' } });
  });
  it('fails safely to full fallback for malformed draft data', () => {
    const projection = projectBlockContent({ type: 'doc', content: 'bad' }, 'draft retained');
    expect(projection).toMatchObject({ valid: false, text: 'draft retained' });
    expect(contentViewMode(projection, true, true, false, false).foldable).toBe(false);
  });
  it('editing and fullscreen always reveal full content without rewriting preference', () => {
    const projection = projectBlockContent(doc(p('one'), p('two')));
    expect(contentViewMode(projection, false, true, true, false)).toEqual({ foldable: true, compact: false, indicator: null });
    expect(contentViewMode(projection, false, true, false, true)).toEqual({ foldable: true, compact: false, indicator: null });
    expect(contentViewMode(projection, false, true, false, false).compact).toBe(true);
  });
});

it('toggles one UUID immutably and leaves children and other preferences intact', () => {
  const initial = new Set(['child', 'unrelated']);
  const result = toggleContentFold(initial, 'parent');
  expect([...initial]).toEqual(['child', 'unrelated']);
  expect([...result]).toEqual(['child', 'unrelated', 'parent']);
  expect(toggleContentFold(result, 'parent')).toEqual(initial);
});

it.each(['futureContainer', 'codeBlock', 'bulletList', 'horizontalRule'])('identifies empty opaque %s while retaining the empty first text row', type => {
  const input = doc({ type, content: [] });
  expect(projectBlockContent(input).text.length).toBeGreaterThan(0);
  expect(projectBlockContent(input).hasMore).toBe(true);
  expect(projectBlockContent(doc(p(''), p('later'))).text).toBe('');
});

it('a rejected ending restores its recoverable document and releases only its own claim', () => {
  const failed = doc(p('Failed draft'));
  const claim = { content: 'Failed draft' };
  const pending = new Map<string, unknown>();
  const writes = new Map([['block', claim], ['other', { content: 'Other' }]]);
  recoverRejectedContent(pending, writes, 'block', failed, claim);
  expect(pending.get('block')).toBe(failed);
  expect(writes.has('block')).toBe(false);
  expect(writes.get('other')?.content).toBe('Other');
});
it('an older rejection preserves newer input and a newer claim even with identical plain text', () => {
  const oldDocument = doc(p('Same text'));
  const newerDocument = doc(p('Same text'), p('New structure'));
  const oldClaim = { content: 'Same text' }, newerClaim = { content: 'Same text' };
  const pending = new Map<string, unknown>([['block', newerDocument]]);
  const writes = new Map([['block', newerClaim]]);
  recoverRejectedContent(pending, writes, 'block', oldDocument, oldClaim);
  expect(pending.get('block')).toBe(newerDocument);
  expect(writes.get('block')).toBe(newerClaim);
});

it.each([
  ['a', 'KeyA', false, false, false, true], ['Enter', 'Enter', false, false, false, true],
  ['Tab', 'Tab', false, false, false, true], ['Backspace', 'Backspace', true, false, false, true],
  ['b', 'KeyB', true, false, false, true], ['z', 'KeyZ', true, false, false, true],
  ['y', 'KeyY', true, false, false, true], ['s', 'KeyS', true, true, false, true],
  ['1', 'Digit1', true, false, true, true], ['8', 'Digit8', true, true, false, true],
  ['c', 'KeyC', true, false, true, true], ['a', 'KeyA', true, false, false, false],
  ['p', 'KeyP', true, true, false, false], ['Home', 'Home', true, false, false, false],
  ['Enter', 'Enter', true, false, false, false], ['Tab', 'Tab', true, false, false, false],
  ['ArrowDown', 'ArrowDown', true, true, false, false], ['Escape', 'Escape', false, false, false, false],
])('distinguishes editing mutation key %s/%s from navigation and controls', (key, code, ctrlKey, shiftKey, altKey, expected) => {
  expect(contentMutationKey({ key, code, ctrlKey, shiftKey, altKey, metaKey: false })).toBe(expected);
});

it.each(['\n', '\r', '\r\n', '\u2028', '\u2029'])('nontext labels stop at the first logical separator %j without changing payloads', separator => {
  for (const type of ['attachment', 'futureInline']) {
    const input = doc({ type: 'paragraph', content: [
      { type: 'text', text: 'Before ', marks: [{ type: 'bold' }] },
      { type, attrs: { asset: 'asset', label: 'First' + separator + 'Second' } },
      { type: 'text', text: 'After' },
    ] });
    const before = JSON.stringify(input);
    const result = projectBlockContent(input);
    expect(result.valid).toBe(true);
    expect(result.text).toBe('Before First');
    expect(result.firstRow?.content).toEqual([{ type: 'text', text: 'Before ', marks: [{ type: 'bold' }] }, { type: 'text', text: 'First' }]);
    expect(result.hasMore).toBe(true);
    expect(JSON.stringify(input)).toBe(before);
  }
});
