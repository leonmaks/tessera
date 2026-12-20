import {writeFileSync} from 'node:fs';
import {createRichTable} from '@tessera-ts/domain';
import {openProjectJournalBdd,closeProjectJournalBdd} from '../../../../tests/support/project-journal-ui.js';
const base='openspec/changes/fix-rich-table-view-panel-space/evidence';
const env=await openProjectJournalBdd();
try{
 const {page,driver:d}=env;await page.setViewportSize({width:1280,height:900});await d.go('/');
 const root=(await d.legacy({kind:'page.create',title:'Panel height diagnostic'})).focus!;
 const id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;
 const p=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
 await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[p('Intro'),createRichTable({rows:20,columns:3,headers:'both'}),p('Tail')]}});await d.go(`/pages/${root}`);
 const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();await host.locator('[contenteditable=true] td p').first().click();
 const owned=page.locator(`[data-table-owner-block="${id}"]`),trigger=owned.locator('[data-table-view-trigger]');
 await trigger.waitFor({state:'visible'});const before=await d.snapshot();
 // A raw browser expression avoids tsx's Node-only __name transform inside evaluate.
 await page.evaluate(String.raw`(()=>{
  const samples=[],started=performance.now();
  Reflect.set(window,'__panelHeightSamples',samples);
  const sample=()=>{const form=document.querySelector('.rich-table-view-dialog'),body=form?.querySelector('.rich-table-view-dialog-body');if(form&&body)samples.push({time:performance.now()-started,height:form.getBoundingClientRect().height,scrollHeight:form.scrollHeight,bodyHeight:body.getBoundingClientRect().height,bodyScrollHeight:body.scrollHeight});if(performance.now()-started<2600)requestAnimationFrame(sample);else Reflect.set(window,'__panelHeightDone',true);};
  requestAnimationFrame(sample);document.querySelector('[data-table-view-trigger]').click();
 })()`);
 await page.waitForFunction(()=>Reflect.get(window,'__panelHeightDone')===true);
 const samples=await page.evaluate(()=>Reflect.get(window,'__panelHeightSamples') as unknown),after=await d.snapshot();
 await page.screenshot({path:base+'/height-after.png'});
 writeFileSync(base+'/height-observation.json',JSON.stringify({kind:'read-only-diagnostic-against-unchanged-production',viewport:{width:1280,height:900},rows:20,samples,graphUnchanged:JSON.stringify(before)===JSON.stringify(after)},null,2)+'\n');
}finally{await env.close();await closeProjectJournalBdd();}
