import {test,expect} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRichTable} from '@tessera-ts/domain';
import {ProjectJournalDriver} from '../../../../tests/support/project-journal-ui.js';
import {awaitSaved} from '../../../../tests/support/save-state.js';
test('CPU diagnosis of local sort paint on the unchanged 100x50 fixture',async({page,context})=>{
 test.setTimeout(180000);const p=(text:string)=>({type:'paragraph' as const,content:[{type:'text' as const,text}]}),base=createRichTable({rows:100,columns:50,headers:'both'}),words=Array.from({length:9},(_,i)=>String.fromCharCode(98+i)).join(' '),input={...base,content:base.content.map((row,r)=>({...row,content:row.content.map((cell,c)=>{const paragraph=p(`${String(100-r).padStart(3,'0')} ${words}`);return{...cell,content:(r*50+c)%10===0?[{type:'bulletList',content:[{type:'listItem',content:[paragraph]}]}]:[paragraph]};})}))};
 const d=new ProjectJournalDriver(page);await d.go('/');const root=(await d.legacy({kind:'page.create',title:`Sort profile ${Date.now()}`})).focus!,id=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;await d.legacy({kind:'block.content.set',uuid:id,document:{type:'doc',schema:1,content:[p('Intro'),input,p('Tail')]}});await d.go(`/pages/${root}`);
 const host=page.locator(`[data-testid=block-row][data-uuid="${id}"]`);await host.locator('.rich-readonly > p').first().click();const editor=host.locator('.rich-block[contenteditable=true]'),panel=host.getByRole('group',{name:'Личный вид таблицы 1',exact:true});await panel.locator('summary').click();await panel.getByLabel('Столбец сортировки',{exact:true}).selectOption('0');await panel.getByLabel('Тип сортировки',{exact:true}).selectOption('text');const cdp=await context.newCDPSession(page);await cdp.send('Profiler.enable');const measurements:number[]=[];
 for(let i=0;i<30;i++){
  const action=i%2===0?'Сортировать по возрастанию':'Сортировать по убыванию';
  await panel.evaluate((element,action)=>{const button=[...element.querySelectorAll('button')].find(b=>b.textContent===action);if(!button)throw Error('Missing sort');const editor=element.parentElement!.querySelector('.rich-block')!,before=editor.querySelector('tr:nth-child(2)')?.textContent,metric={start:0,end:0,done:false};Reflect.set(window,'__sortProfileMetric',metric);button.addEventListener('click',()=>{metric.start=performance.now();const observer=new MutationObserver(()=>{if(editor.querySelector('tr:nth-child(2)')?.textContent!==before){observer.disconnect();requestAnimationFrame(()=>setTimeout(()=>{metric.end=performance.now();metric.done=true;},0));}});observer.observe(editor,{subtree:true,childList:true,characterData:true});},{once:true,capture:true});},action);
  if(i>=20)await cdp.send('Profiler.start');await panel.getByRole('button',{name:action,exact:true}).click();await page.waitForFunction(()=>{const m:unknown=Reflect.get(window,'__sortProfileMetric');return!!m&&typeof m==='object'&&'done'in m&&m.done===true;});
  if(i>=20){const profile=(await cdp.send('Profiler.stop')).profile;writeFileSync(test.info().outputPath(`sort-${i}.cpuprofile`),JSON.stringify(profile));}
  measurements.push(await page.evaluate(()=>{const m=Reflect.get(window,'__sortProfileMetric') as {start:number;end:number};return m.end-m.start;}));await awaitSaved(page);
 }
 expect(await editor.locator('td,th').count()).toBe(5000);writeFileSync(test.info().outputPath('diagnostic.json'),JSON.stringify({acceptanceEvidence:false,instrumented:true,fixtureSHA256:createHash('sha256').update(JSON.stringify(input)).digest('hex'),warmup:20,profiles:10,measurements},null,2));
});
