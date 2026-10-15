import { expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { BlockContentView } from '../../apps/web/src/block-content-view.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';

const projection = projectBlockContent({ type: 'doc', schema: 1, content: [
  { type: 'paragraph', content: [{ type: 'text', text: '<script>first</script>', marks: [{ type: 'bold' }] }] },
  { type: 'paragraph', content: [{ type: 'text', text: 'Second line' }] },
] });
const view = (folded: boolean, max = false) => renderToString(<BlockContentView uuid="parent" projection={projection} folded={folded} max={max} full="FULL CONTENT" onToggle={() => {}} onMouseDown={() => {}} onActivate={() => {}} />);

it('renders only the compact first row and an own-surface accessible control', () => {
  const html = view(true);
  expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('aria-controls="block-content-parent"');
  expect(html).toContain('data-indicator="chevron-down"');
  expect(html).toContain('<strong>&lt;script&gt;first&lt;/script&gt;</strong>');
  expect(html).not.toContain('<script>');
  expect(html).not.toContain('Second line');
  expect(html).not.toContain('FULL CONTENT');
});
it('expanded read-only shows original content and an upward folding control', () => {
  expect(view(false)).toContain('FULL CONTENT');
  expect(view(false)).toContain('data-indicator="chevron-up"');
  expect(view(false)).toContain('aria-expanded="true"');
});
it('fullscreen shows full content with no content button', () => {
  expect(view(true, true)).toContain('FULL CONTENT');
  expect(view(true, true)).not.toContain('content-fold-toggle');
});
