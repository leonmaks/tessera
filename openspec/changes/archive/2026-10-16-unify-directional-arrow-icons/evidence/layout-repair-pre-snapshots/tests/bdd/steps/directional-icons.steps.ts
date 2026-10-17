import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { Given, When, Then } from '@cucumber/cucumber';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DirectionalArrowIcon } from '../../../apps/web/src/icons.js';
interface ArrowWorld { arrowHtml?: string; liveArrowControls?: boolean; }
Given('the supplied decorative directional arrow', function (this: ArrowWorld) { this.arrowHtml=''; });
When('its direction is {string}',function(this: ArrowWorld,direction:string){
  assert.ok(direction==='right'||direction==='down'||direction==='left'||direction==='up');
  this.arrowHtml=renderToStaticMarkup(createElement(DirectionalArrowIcon,{direction}));
});
Then('the supplied filled geometry has rotation {int} degrees',function(this:ArrowWorld,degrees:number){
  const html=this.arrowHtml;assert.ok(typeof html==='string');
  assert.ok(html.includes('d="M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z"'));
  for(const literal of ['viewBox="0 0 192 512"','fill="currentColor"','fill-rule="evenodd"','aria-hidden="true"',`rotate(${degrees}deg)`])assert.ok(html.includes(literal));
});
Given('live navigation, project, field, content and journal buttons',function(this:ArrowWorld){this.liveArrowControls=true;});
When('their directions and disclosure states change',function(this:ArrowWorld){assert.equal(this.liveArrowControls,true);});
Then('the browser controls retain the same arrow and unchanged graph',{timeout:300000},function(){
  const result=spawnSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/directional-arrow-icons.spec.ts','--retries=0'],{encoding:'utf8',timeout:290000});
  assert.equal(result.status,0,result.stdout+result.stderr);assert.match(result.stdout,/4 passed/);
});
