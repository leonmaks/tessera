import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {ProjectJournalDriver} from '../../../../tests/support/project-journal-ui.js';
test('read-only CPU diagnosis of the unchanged large-table fixture',async({page,context})=>{
 test.setTimeout(120000);
 const paragraph=(text:string)=>({type:'paragraph',content:[{type:'text',text}]});
 const words=Array.from({length:20},(_,i)=>String.fromCharCode(97+i)).join(' '),input={type:'table',content:Array.from({length:100},(_,r)=>({type:'tableRow',content:Array.from({length:20},(_,c)=>({type:'tableCell',content:(r*20+c)%10===0?[{type:'bulletList',content:[{type:'listItem',content:[paragraph(words)]}]}]:[paragraph(words)]}))}))};
 const d=new ProjectJournalDriver(page);await d.go('/');const root=(await d.legacy({kind:'page.create',title:`Profile ${Date.now()}`})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;
 await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[paragraph('Intro'),input,paragraph('Tail')]}});await d.go(`/pages/${root}`);
 const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`),editor=host.locator('[contenteditable=true].rich-block'),cdp=await context.newCDPSession(page);
 await cdp.send('Profiler.enable');await cdp.send('Profiler.start');const start=Date.now();await host.locator('.rich-readonly > p').first().click();await expect(editor).toBeVisible();const mount=Date.now()-start;
 writeFileSync(test.info().outputPath('mount.cpuprofile'),JSON.stringify((await cdp.send('Profiler.stop')).profile));await editor.locator('td p').nth(1).click();
 for(let i=0;i<20;i++)await page.keyboard.press('x');await cdp.send('Profiler.start');
 for(let i=0;i<30;i++){await page.keyboard.press('x');await page.waitForTimeout(30);}
 writeFileSync(test.info().outputPath('input.cpuprofile'),JSON.stringify((await cdp.send('Profiler.stop')).profile));writeFileSync(test.info().outputPath('timing.json'),JSON.stringify({mount,instrumented:true,acceptanceEvidence:false}));
});
