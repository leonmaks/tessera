import { expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
// Red baseline for refine-zoom-and-journal-pages (tasks 1.1): the module does not exist yet, so this
// file MUST fail on the unresolved import — never because an assertion was softened.
// Pinned contract: the read-only block surface renders the canonical rich document as REACT
// ELEMENTS only — no HTML string sink exists — so markup typed into a block can never become an
// element, marks/headings/hard breaks keep the editor's visual vocabulary, and schema-opaque but
// editor-native containers (the StarterKit list/quote family) render as their natural tags.
import { RichReadonlyView } from '../../apps/web/src/rich-readonly-view.js';

const doc = (content: unknown[]) => ({ type: 'doc', schema: 1, content });

it('renders missing empty inline content inside opaque lists without changing the payload', () => {
  const document = doc([{ type: 'bulletList', content: [{ type: 'listItem', content: [
    { type: 'paragraph' }, { type: 'paragraph', content: [{ type: 'text', text: 'Edited Item' }] },
  ] }] }]);
  const before = JSON.stringify(document);
  const html = renderToString(<RichReadonlyView document={document} />);
  expect(html).toContain('<p></p>');
  expect(html).toContain('Edited Item');
  expect(JSON.stringify(document)).toBe(before);
});

it('renders marks as semantic elements', () => {
  const html = renderToString(<RichReadonlyView document={doc([
    { type: 'paragraph', content: [
      { type: 'text', text: 'a', marks: [{ type: 'bold' }] },
      { type: 'text', text: 'b', marks: [{ type: 'italic' }] },
      { type: 'text', text: 'c', marks: [{ type: 'strike' }] },
    ] },
  ])} />);
  expect(html).toContain('<strong>a</strong>');
  expect(html).toContain('<em>b</em>');
  expect(html).toContain('<s>c</s>');
});

it('maps heading font sizes to heading elements like the editor does', () => {
  const html = renderToString(<RichReadonlyView document={doc([
    { type: 'heading', attrs: { style: { fontSize: 28 } }, content: [{ type: 'text', text: 'Заголовок' }] },
    { type: 'heading', attrs: { style: { fontSize: 24 } }, content: [{ type: 'text', text: 'Подзаголовок' }] },
  ])} />);
  expect(html).toContain('<h1>Заголовок</h1>');
  expect(html).toContain('<h2>Подзаголовок</h2>');
});

it('renders hard breaks as break elements', () => {
  const html = renderToString(<RichReadonlyView document={doc([
    { type: 'paragraph', content: [{ type: 'text', text: 'один' }, { type: 'hardBreak' }, { type: 'text', text: 'два' }] },
  ])} />);
  expect(html).toContain('<br');
  expect(html).toContain('один');
  expect(html).toContain('два');
});

it('renders editor-native list containers (schema-opaque) as natural tags', () => {
  const html = renderToString(<RichReadonlyView document={doc([
    {
      // The StarterKit bullet list is NOT part of the canonical schema vocabulary; the boundary
      // stores it verbatim as an opaque node. The view still renders it as a list.
      type: 'bulletList',
      content: [
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'пункт' }] }] },
        { type: 'listItem', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'ещё' }] }] },
      ],
    },
  ])} />);
  expect(html).toContain('<ul>');
  expect(html).toContain('<li>');
  expect(html).toContain('пункт');
});

it('renders blockquote container as a quote element', () => {
  const html = renderToString(<RichReadonlyView document={doc([
    {
      type: 'blockquote',
      content: [{ type: 'paragraph', content: [{ type: 'text', text: 'цитата' }] }],
    },
  ])} />);
  expect(html).toContain('<blockquote');
  expect(html).toContain('цитата');
});

it('never turns markup typed into a block into elements', () => {
  const html = renderToString(<RichReadonlyView document={doc([
    { type: 'paragraph', content: [{ type: 'text', text: '<script>alert(1)</script><img src=x onerror=alert(2)>' }] },
  ])} />);
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('<img');
  expect(html).toContain('&lt;script&gt;');
});

it('applies paragraph alignment and allow-listed styles only', () => {
  const styled = renderToString(<RichReadonlyView document={doc([
    {
      type: 'paragraph',
      attrs: {
        align: 'center',
        style: { foreground: '#0a7d3f', fontFamily: 'Georgia, serif' },
      },
      content: [{ type: 'text', text: 'оформлено' }],
    },
  ])} />);
  expect(styled).toContain('text-align:center');
  expect(styled).toContain('color:#0a7d3f');
  expect(styled).toContain('Georgia');

  // A color value outside the allow-list is dropped rather than passed through.
  const hostile = renderToString(<RichReadonlyView document={doc([
    {
      type: 'paragraph',
      attrs: { style: { foreground: 'red;background:url(javascript:x)' } },
      content: [{ type: 'text', text: 'враждебный' }],
    },
  ])} />);
  expect(hostile).not.toContain('background:url');
  expect(hostile).not.toContain('javascript:');
  expect(hostile).toContain('враждебный');
});

it('renders empty documents without crashing', () => {
  const html = renderToString(<RichReadonlyView document={doc([{ type: 'paragraph', content: [] }])} />);
  expect(html).toContain('<p');
});
