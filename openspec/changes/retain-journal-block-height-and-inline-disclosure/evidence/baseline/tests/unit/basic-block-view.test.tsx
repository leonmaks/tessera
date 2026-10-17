import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BasicBlockView, BasicDescendantControl } from '../../apps/web/src/basic-block-view.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';
import type { BasicBlockState } from '../../apps/web/src/basic-block-presentation.js';
const projection = projectBlockContent({ type: 'doc', schema: 1, content: [
  { type: 'paragraph', content: [{ type: 'text', text: '<script>First</script>', marks: [{ type: 'bold' }] }] },
  { type: 'paragraph', content: [{ type: 'text', text: 'Tail' }] },
] });
const render = (state: BasicBlockState, max = false) => renderToStaticMarkup(<BasicBlockView uuid="example" projection={projection} state={state} max={max} full="COMPLETE DOCUMENT" onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} onToggleMax={() => {}} />);
it('shows an inert rich first row and the downward shared arrow', () => {
  const html = render({ mode: 'line', height: 84 });
  expect(html).toContain('<strong>&lt;script&gt;First&lt;/script&gt;</strong>');
  expect(html).not.toContain('<script>'); expect(html).not.toContain('COMPLETE DOCUMENT');
  expect(html).toContain('data-direction="down"'); expect(html).toContain('aria-expanded="false"');
  expect(html).toContain('aria-controls="block-content-example"');
  expect(html).toContain('data-basic-resize="example"');
});
it('chosen-height preview uses the entire document and full removes clipping', () => {
  expect(render({ mode: 'preview', height: 173 })).toContain('height:173px');
  expect(render({ mode: 'preview', height: 173 })).toContain('COMPLETE DOCUMENT');
  expect(render({ mode: 'full', height: 173 })).not.toContain('height:173px');
  expect(render({ mode: 'full', height: 173 })).toContain('data-direction="up"');
});
it('short content has no right content or fullscreen arrow', () => {
  const html = renderToStaticMarkup(<BasicBlockView uuid="short" projection={projectBlockContent({ type: 'doc', schema: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Short' }] }] })} state={{ mode: 'line', height: 84 }} max={false} full="Short" onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} onToggleMax={() => {}} />);
  expect(html).not.toContain('<svg'); expect(html).not.toContain('content-fold-toggle');
});
it('fullscreen temporarily reveals all text without content or sizing controls', () => {
  const html = render({ mode: 'line', height: 84 }, true);
  expect(html).toContain('COMPLETE DOCUMENT'); expect(html).not.toContain('content-fold-toggle');
  expect(html).not.toContain('data-basic-resize'); expect(html).toContain('Выйти из полноэкранного блока');
});
it('native triangle exists only for actual descendants without a round bullet', () => {
  const parent = renderToStaticMarkup(<BasicDescendantControl hasChildren expanded onToggle={() => {}} />);
  const leaf = renderToStaticMarkup(<BasicDescendantControl hasChildren={false} expanded onToggle={() => {}} />);
  expect(parent).toContain('<details'); expect(parent).toContain('<summary'); expect(parent).toContain('aria-expanded="true"');
  expect(parent).not.toContain('<svg'); expect(parent).not.toContain('•');
  expect(leaf).not.toContain('<summary'); expect(leaf).not.toContain('<svg');
});
it('places the parent marker inside the block surface and reserves no marker for leaves', () => {
  const withChildren = (hasChildren: boolean) => renderToStaticMarkup(<BasicBlockView uuid="example" projection={projection} state={{ mode: 'line', height: 84 }} max={false} full="COMPLETE DOCUMENT" descendants={{ hasChildren, expanded: true, onToggle() {} }} onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} onToggleMax={() => {}} />);
  const parent = withChildren(true), leaf = withChildren(false);
  expect(parent).toContain('<details class="basic-descendants"');
  expect(parent.indexOf('basic-descendants')).toBeLessThan(parent.indexOf('id="block-content-example"'));
  for (const html of [parent, leaf]) {
    expect(html).not.toContain('basic-tree-gutter'); expect(html).not.toContain('basic-block-handle'); expect(html).not.toContain('Выбрать блок');
  }
  expect(leaf).not.toContain('<details'); expect(leaf).not.toContain('<summary');
});
