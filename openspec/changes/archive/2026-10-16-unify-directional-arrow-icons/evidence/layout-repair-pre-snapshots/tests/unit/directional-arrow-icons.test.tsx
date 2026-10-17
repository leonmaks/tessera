import { expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DirectionalArrowIcon } from '../../apps/web/src/icons.js';
import { UniversalField } from '../../apps/web/src/universal-field.js';

const path = 'M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z';
it.each([['right',0],['down',90],['left',180],['up',270]] as const)('uses the supplied filled path for %s with rotation %s', (direction, degrees) => {
  const html=renderToStaticMarkup(createElement(DirectionalArrowIcon,{direction}));
  expect(html).toContain(`d="${path}"`); expect(html.match(/<path /g)).toHaveLength(1);
  expect(html).toContain('viewBox="0 0 192 512"');expect(html).toContain('fill="currentColor"');expect(html).toContain('fill-rule="evenodd"');
  expect(html).toContain('aria-hidden="true"');expect(html).toContain('focusable="false"');expect(html).toContain('margin-left:2px');
  expect(html).toContain(`rotate(${degrees}deg)`);expect(html).not.toContain('stroke=');
});
it('universal disclosure keeps the same path and accessible semantics in both states',()=>{
  for(const expanded of [false,true]){
    const html=renderToStaticMarkup(createElement(UniversalField,{fieldKey:'notes',label:'Notes',expanded,change:()=>{},children:'Content'}));
    expect(html).toContain(`d="${path}"`);expect(html).toContain(`rotate(${expanded?90:0}deg)`);
    expect(html).toContain(`aria-expanded="${expanded}"`);expect(html).toContain('aria-controls="field-notes"');
  }
});
