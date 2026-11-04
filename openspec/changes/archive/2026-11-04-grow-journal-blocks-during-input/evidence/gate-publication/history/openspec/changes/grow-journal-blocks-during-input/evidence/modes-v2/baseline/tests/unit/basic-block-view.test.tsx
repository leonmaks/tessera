import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { BasicBlockView, BasicDescendantControl } from '../../apps/web/src/basic-block-view.js';
import { projectBlockContent } from '../../apps/web/src/block-content-folding.js';
import { RichReadonlyView } from '../../apps/web/src/rich-readonly-view.js';
import type { BasicBlockState } from '../../apps/web/src/basic-block-presentation.js';
const projection = projectBlockContent({ type: 'doc', schema: 1, content: [
  { type: 'paragraph', content: [{ type: 'text', text: '<script>First</script>', marks: [{ type: 'bold' }] }] },
  { type: 'paragraph', content: [{ type: 'text', text: 'Tail' }] },
] });
const render = (state: BasicBlockState) => renderToStaticMarkup(<BasicBlockView uuid="example" projection={projection} state={state} full="COMPLETE DOCUMENT" onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} />);
it('renders full rich content safely inside a height-constrained viewport without legacy buttons', () => {
  const html = renderToStaticMarkup(<BasicBlockView uuid="example" projection={projection} state={{mode:'line',height:84}} full={<RichReadonlyView document={{type:'doc',schema:1,content:[projection.firstRow!]}} />} onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} />);
  expect(html).toContain('<strong>&lt;script&gt;First&lt;/script&gt;</strong>');
  expect(html).not.toContain('<script>');expect(html).not.toContain('content-fold-toggle');expect(html).not.toContain('block-expand');
  expect(html).toContain('data-basic-resize="example"');expect(html).toContain('--basic-height:38px');
});
it('chosen height and natural full height share the same sizing edge', () => {
  expect(render({ mode: 'preview', height: 173 })).toContain('--basic-height:173px');
  expect(render({ mode: 'full', height: 173 })).toContain('--basic-height:auto');
  expect(render({ mode: 'full', height: 173 })).toContain('data-basic-resize="example"');
});
it('full editing has a native left marker outside the content and the same resize edge', () => {
  const html=renderToStaticMarkup(<BasicBlockView uuid="example" projection={projection} state={{mode:'full',height:173}} full="READ" editing={{content:<div contentEditable suppressContentEditableWarning>EDIT</div>,menu:null,host:{current:null},handlers:{}}} onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} />);
  expect(html).toContain('data-direction="left"');expect(html).toContain('Вернуть выбранную высоту блока');
  expect(html.indexOf('EDIT</div>')).toBeLessThan(html.indexOf('basic-text-disclosure'));
  expect(html).toContain('data-basic-resize="example"');expect(html).not.toContain('<svg');
});
it('native triangle exists only for actual descendants without a round bullet', () => {
  const parent = renderToStaticMarkup(<BasicDescendantControl hasChildren expanded onToggle={() => {}} />);
  const leaf = renderToStaticMarkup(<BasicDescendantControl hasChildren={false} expanded onToggle={() => {}} />);
  expect(parent).toContain('<details'); expect(parent).toContain('<summary'); expect(parent).toContain('aria-expanded="true"');
  expect(parent).not.toContain('<svg'); expect(parent).not.toContain('•');
  expect(leaf).not.toContain('<summary'); expect(leaf).not.toContain('<svg');
});
it('places the parent marker inside the block surface and reserves no marker for leaves', () => {
  const withChildren = (hasChildren: boolean) => renderToStaticMarkup(<BasicBlockView uuid="example" projection={projection} state={{ mode: 'line', height: 84 }} full="COMPLETE DOCUMENT" descendants={{ hasChildren, expanded: true, onToggle() {} }} onChange={() => {}} onMouseDown={() => {}} onActivate={() => {}} />);
  const parent = withChildren(true), leaf = withChildren(false);
  expect(parent).toContain('<details class="basic-descendants"');
  expect(parent.indexOf('basic-descendants')).toBeLessThan(parent.indexOf('id="block-content-example"'));
  for (const html of [parent, leaf]) {
    expect(html).not.toContain('basic-tree-gutter'); expect(html).not.toContain('basic-block-handle'); expect(html).not.toContain('Выбрать блок');
  }
  expect(leaf).not.toContain('<details'); expect(leaf).not.toContain('<summary');
});
