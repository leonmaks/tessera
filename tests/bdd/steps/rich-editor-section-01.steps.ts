import {groupedControl} from '../../support/editor-menu.js';
import {Before,BeforeStep,After,AfterAll,defineStep,type World} from '@cucumber/cucumber';
import {expect,type Page,type Locator,type ElectronApplication} from '@playwright/test';
import {readFileSync,writeFileSync,existsSync,mkdtempSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {parseRichDocument,type EditorSnapshot} from '@tessera-ts/domain';
import {openProjectJournalBdd,closeProjectJournalBdd,holdRequest,type ProjectJournalBdd,type ProjectJournalDriver} from '../../support/project-journal-ui.js';
import {awaitSaved} from '../../support/save-state.js';

// After archive, test execution must not recreate an active OpenSpec change for its reports.
const activeEvidence='openspec/changes/rich-editor-section-01/evidence';
const base=existsSync(activeEvidence)?activeEvidence:mkdtempSync(join(tmpdir(),'tessera-section-bdd-reports-'));
const fixture=JSON.parse(readFileSync('tests/fixtures/editor/rich-editor-section-caret-ack.json','utf8')) as Record<string,unknown>;
const p=(text:string,marked=false)=>({type:'paragraph',content:text?[{type:'text',text,...(marked?{marks:[{type:'bold'}]}:{})}]:[]});
const s=(title='Title',open?:boolean,level?:number,rows:unknown[]=[p('Body'),p('Body2')])=>({type:'details',...(open===undefined?{}:{attrs:{open}}),content:[{type:'detailsSummary',...(level?{attrs:{level}}:{}),content:title?[{type:'text',text:title}]:[]},{type:'detailsContent',content:rows}]});
const doc=(content:unknown[])=>({type:'doc',schema:1,content});
interface Subject {id:string;text:string;step:string;env?:ProjectJournalBdd;page?:Page;d?:ProjectJournalDriver;uuid?:string;child?:string;previous?:{uuid:string;document:unknown};before?:EditorSnapshot;original?:unknown;createdSectionDocument?:unknown;stage:number;rejected:boolean;hold?:Awaited<ReturnType<typeof holdRequest>>;apps:ElectronApplication[];protocol?:{count:number};shortcutLevels?:number[];shortcutHTML?:string;}
const subjects=new WeakMap<object,Subject>();
const subject=(world:object)=>{const value=subjects.get(world);if(!value)throw new Error('Missing section subject');return value;};
const page=(c:Subject)=>{if(!c.page)throw new Error('Missing section browser');return c.page;};
const driver=(c:Subject)=>{if(!c.d)throw new Error('Missing section driver');return c.d;};
const editor=(c:Subject)=>page(c).locator(`[data-block="${c.uuid}"][contenteditable=true]`);
const host=(c:Subject)=>page(c).locator(`[data-testid=block-row][data-uuid="${c.uuid}"]`);
const title=(c:Subject,index=0)=>editor(c).locator('[data-type=detailsSummary]').nth(index);
const body=(c:Subject)=>editor(c).locator('[data-type=detailsContent]').first();
const selector=(c:Subject)=>groupedControl(host(c),'combobox',{name:'Стиль строки',exact:true});
async function caret(target:Locator,offset=0,head=offset){await target.evaluate((el,{offset,head})=>{const walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const nodes:Text[]=[];while(walker.nextNode())nodes.push(walker.currentNode as Text);let a:Node=el,h:Node=el,ai=0,hi=0,left=offset;for(const t of nodes){if(left<=t.length){a=t;ai=left;break;}left-=t.length;}left=head;for(const t of nodes){if(left<=t.length){h=t;hi=left;break;}left-=t.length;}getSelection()!.setBaseAndExtent(a,ai,h,hi);(el.closest('[contenteditable=true]')as HTMLElement).focus();el.dispatchEvent(new KeyboardEvent('keyup',{key:'ArrowRight',bubbles:true}));},{offset,head});await expect.poll(()=>target.evaluate(el=>!!getSelection()?.anchorNode&&el.contains(getSelection()!.anchorNode))).toBe(true);}
async function activate(c:Subject){if(await editor(c).count())return;await page(c).locator(`[data-block="${c.uuid}"] p`).first().click();await expect(editor(c)).toBeFocused();}
async function menu(c:Subject){if(await host(c).locator('.rich-toolbar').count())return;await editor(c).press('Control+Shift+P');await expect(selector(c)).toBeVisible();}
async function choose(c:Subject,target:Locator,level:number,offset=0){await caret(target,offset);await menu(c);await selector(c).selectOption(String(level));}
async function saved(c:Subject){return(await driver(c).snapshot()).blocks.find(b=>b.uuid===c.uuid)?.document;}
async function commit(c:Subject){if(await editor(c).count())await editor(c).press('Control+Enter');await awaitSaved(page(c));}
async function deferIdleSave(c:Subject){
 await page(c).evaluate(()=>{
  const schedule=window.setTimeout.bind(window);
  Reflect.set(window,'setTimeout',(handler:TimerHandler,ms?:number,...args:unknown[])=>schedule(handler,ms===700?20000:ms,...args));
 });
}
async function holdAcknowledgement(c:Subject){let entered=false,release!:()=>void;const gate=new Promise<void>(done=>{release=done;});const callback=async(route:import('@playwright/test').Route)=>{const raw:unknown=route.request().postDataJSON();if(!entered&&raw&&typeof raw==='object'&&'command'in raw&&raw.command&&typeof raw.command==='object'&&Reflect.get(raw.command,'kind')==='block.content.set'){entered=true;const response=await driver(c).call(raw);await gate;await route.fulfill({contentType:'application/json',body:JSON.stringify(response)});}else await route.fallback();};await page(c).route('**/local/editor',callback);return{entered:()=>entered,release,dispose:async()=>{release();await page(c).unroute('**/local/editor',callback);}};}
const protocolIDs=new Set(['RES01-10','RES01-11','RES01-18','RES04-13']);

Before({tags:'@rich-editor-section-01',timeout:60000},async function(this:World,{pickle}){
 const id=pickle.name.match(/RES(?:01|04|20)-\d\d/)?.[0];if(!id)throw new Error('Missing BDD ID');
 const text=pickle.steps.map(step=>step.text).join('\n');const c:Subject={id,text,step:'',stage:0,rejected:false,apps:[]};subjects.set(this,c);
 if(protocolIDs.has(id)){parseRichDocument(fixture);return;}
 c.env=await openProjectJournalBdd();c.page=c.env.page;c.d=c.env.driver;const d=driver(c);await d.go('/');
 let document:unknown=structuredClone(fixture);
 if(id==='RES01-01')document=doc([p('A'),p('B')]);
 if(id.startsWith('RES20-'))document=doc([{type:'heading',attrs:{style:{fontSize:24}},content:[{type:'text',text:'Alpha Pick Omega',marks:[{type:'bold'}]}]},p('Tail')]);
 if(id==='RES01-02'&&text.includes('inside a table'))document=doc([p('Intro'),{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[p('Cell')]}]}]}]);
 if(id==='RES01-02'&&text.includes('inside a column'))document=doc([p('Intro'),{type:'columns',content:[{type:'column',content:[p('Column')]}]}]);
 if(id==='RES01-03')document=doc([p('Intro'),s('Обоснование',true,undefined,[p('Первый вариант')]),p('Tail')]);
 if(id==='RES01-04')document=doc([p('Intro'),text.includes('opaque')?{type:'details',content:[{type:'detailsSummary',content:[{type:'text',text:'Legacy'}]},{type:'detailsContent',content:[{type:'future',content:[{type:'text',text:'Opaque content'}]}]}]}:{type:'details',content:[{type:'detailsContent',content:[p('Legacy body')]},{type:'detailsSummary',content:[{type:'text',text:'Late title'}]}]},p('Tail')]);
 if(id==='RES01-06')document=doc([p('Intro'),s('Open',true),s('Closed',false),s('Absent')]);
 if(id==='RES01-07')document=doc([p('A'),{type:'details',attrs:{open:true},content:[{type:'detailsSummary',content:[{type:'text',text:'T',marks:[{type:'bold'}]}]},{type:'detailsContent',content:[{type:'paragraph',content:[{type:'text',text:'C'},{type:'hardBreak'}]},p('D',true)]}]},p('B')]);
 if(id==='RES01-08')document=doc([p('Intro'),s('',true),p('Tail')]);
 if(id==='RES01-09'||id==='RES01-16')document=doc([p('Intro')]);
 if(id==='RES04-02')document=doc([p('Intro'),s('A',true),s('B',true),p('Tail')]);
 if(id==='RES04-03')document=doc([p('Intro'),s('Title',true,undefined,[p('P1'),{type:'paragraph',content:[{type:'text',text:'P2',marks:[{type:'bold'},{type:'link',attrs:{href:'https://example.test/row'}}]}]},p('P3')]),p('Tail')]);
 if(id==='RES04-06'&&text.includes('opaque'))document=doc([p('Intro'),s('Previous',true),{type:'columns',content:[{type:'column',content:[p('Opaque context')]}]}]);
 if(['RES04-04','RES04-07','RES04-08'].includes(id))document=doc([p('Intro'),s('Alpha Beta Gamma',true,2),s('Other title',true,3,[{type:'heading',attrs:{style:{fontSize:18}},content:[{type:'text',text:'Other body'}]}]),p('Tail')]);
 if(id==='RES04-05'&&text.includes('body row'))document=doc([p('Intro'),s('Title',true,undefined,[p('Alpha Beta Gamma')]),p('Tail')]);
 if(id==='RES04-10')document=doc([p('Intro'),{type:'details',attrs:{open:true},content:[{type:'detailsSummary',attrs:{level:3},content:[{type:'text',text:'Styled',marks:[{type:'bold'}]}]},{type:'detailsContent',content:[p('Body')]}]},p('Tail')]);
 if(id==='RES04-12')document=doc([p('Intro'),{type:'details',attrs:{open:true},content:[{type:'detailsSummary',content:[{type:'text',text:'Alpha Beta Gamma'},{type:'hardBreak'},{type:'text',text:'Wrapped '.repeat(30)}]},{type:'detailsContent',content:[p('Body')]}]},p('Tail')]);
 parseRichDocument(document);
 let root:string,path:string;
 if(id==='RES01-17'&&text.includes('event field')){const event=await d.capture('note');c.uuid=event.body;root=event.notesRoot;path=`/events/${event.uuid}`;}
 else if(id.startsWith('RES20-')||id==='RES01-17'&&text.includes('ordinary page')){root=(await d.legacy({kind:'page.create',title:`BDD sections ${id} ${Date.now()}`})).focus!;path=`/pages/${root}`;}
 else{root=(await d.legacy({kind:'journal.open',date:'2041-05-09'})).focus!;path='/journal/2041-05-09';}
 c.uuid??=(await d.legacy({kind:'block.insert',parent:root,content:'Seed'})).focus!;await d.legacy({kind:'block.content.set',uuid:c.uuid,document});
 if(id==='RES01-17')c.child=(await d.legacy({kind:'block.insert',parent:c.uuid,content:'Graph child'})).focus!;
 await d.go(path);c.original=await saved(c);
 const reading=id==='RES01-05'&&text.includes('reading');
 if(reading){await groupedControl(host(c),'button',{name:'Изменить высоту блока',exact:true}).press('End');}
 else{await activate(c);await menu(c);}
 if(id==='RES01-01')await caret(editor(c).locator('p').first(),1);
 if(id.startsWith('RES20-')){
  if(['RES20-02','RES20-04','RES20-05','RES20-06'].includes(id))await caret(editor(c).locator('h2'),5);
  else await caret(editor(c).locator('h2'),10,6);
 }
 if(id==='RES04-01'&&text.includes('existing heading shortcuts'))await caret(title(c),6);
 if(id==='RES01-02'){
  if(text.includes('table'))await caret(editor(c).locator('td p').first(),1);
  else if(text.includes('column'))await editor(c).locator('[data-section-fallback]').click();
  else await caret(title(c),1);
 }
 if(id==='RES01-07'||id==='RES01-08'||id==='RES04-10')await caret(title(c));
 if(id==='RES01-09'||id==='RES01-16'){await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).click();await page(c).keyboard.type('Saved title');if(id==='RES01-09'){await caret(body(c).locator('p').first());await page(c).keyboard.press('Control+b');await page(c).keyboard.type('Saved body');await page(c).keyboard.press('Control+b');}}
 if(id==='RES01-12'){c.rejected=true;await page(c).route('**/local/editor',async route=>{const raw:unknown=route.request().postDataJSON();if(c.rejected&&raw&&typeof raw==='object'&&'command'in raw&&raw.command&&typeof raw.command==='object'&&Reflect.get(raw.command,'kind')==='block.content.set'){await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'section adapter rejection'})});return;}await route.fallback();});await choose(c,title(c),2,6);await choose(c,body(c).locator('p').first(),4,2);}
 if(id==='RES01-13'){c.hold=await holdRequest(page(c),payload=>payload.command!==null&&typeof payload.command==='object'&&Reflect.get(payload.command,'kind')==='block.content.set');await choose(c,title(c),2,6);await expect.poll(c.hold.entered).toBe(true);await d.legacy({kind:'block.update',uuid:c.uuid,content:'Foreign writer'});}
 if(id==='RES01-14')await caret(text.includes('section title')?title(c):body(c).locator('p').first(),2);
 if(id==='RES01-15')await caret(body(c).locator('p').first(),2);
 if(id==='RES04-03')await caret(body(c).locator('p').nth(1),1);
 if(id==='RES04-05')await caret(text.includes('body row')?body(c).locator('p').first():title(c),6);
 if(id==='RES04-06'){
  await caret(title(c),1);
  if(text.includes('spanning'))await editor(c).press('Control+a');
  else if(text.includes('reading mode')||text.includes('completed editing'))await commit(c);
  else if(text.includes('opaque'))await editor(c).locator('[data-section-fallback]').click();
  else {c.previous={uuid:c.uuid,document:c.original};await commit(c);const next=(await d.legacy({kind:'block.insert',parent:root,content:'Next'})).focus!;await d.legacy({kind:'block.content.set',uuid:next,document:doc([p('Intro'),{type:'columns',content:[{type:'column',content:[p('Nontext target')]}]}])});c.uuid=next;c.original=await saved(c);await d.go(path);await activate(c);await menu(c);await editor(c).locator('[data-section-fallback]').click();}
 }
 if(id==='RES04-09')await caret(title(c),3);
 if(id==='RES04-11'){c.hold=await holdAcknowledgement(c);await choose(c,title(c),2,6);await expect.poll(c.hold.entered).toBe(true);}
 if(id==='RES04-12'){await page(c).setViewportSize({width:480,height:800});await caret(title(c),22);}
 c.before=await d.snapshot();
});
BeforeStep({tags:'@rich-editor-section-01'},function(this:World,{pickleStep}){subject(this).step=pickleStep.text;});
After({tags:'@rich-editor-section-01',timeout:30000},async function(this:World){const c=subject(this);await c.hold?.dispose();for(const app of c.apps){try{await app.evaluate(({app})=>app.exit());}catch{/* closed */}}await c.env?.close();});
AfterAll(async()=>{await closeProjectJournalBdd();});

function executeProtocol(c:Subject){if(c.protocol)return;let file='tests/contracts/rich-editor-section.test.ts',pattern=`^${c.id}`;
 if(c.id==='RES01-18')file='tests/unit/rich-editor-section-save.test.ts';
 if(c.id==='RES01-11')pattern+=`.*children=${!c.text.includes('no graph descendants')}$`;
 if(c.id==='RES04-13'){const level=c.text.includes('integer zero')?'0':c.text.includes('integer seven')?'7':c.text.includes('negative')?'-1':c.text.includes('fraction')?'1.5':c.text.includes('string')?'2':'null';pattern+=` invalid level ${level.replace('.','\\.')} is rejected`;}
 const reportPath=base+'/bdd-protocol-'+c.id+'-'+createHash('sha256').update(c.text).digest('hex').slice(0,12)+'.json';const raw=execFileSync(process.execPath,['--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run',file,'--testNamePattern',pattern,'--reporter=json','--outputFile',reportPath,'--maxWorkers=1'],{encoding:'utf8',timeout:60000,windowsHide:true});const report=JSON.parse(readFileSync(reportPath,'utf8')) as {numFailedTests:number;testResults:{assertionResults:{fullName:string;status:string}[]}[]};const selected=report.testResults.flatMap(r=>r.assertionResults).filter(r=>new RegExp(pattern).test(r.fullName));expect(selected).toHaveLength(1);expect(selected[0]!.status).toBe('passed');expect(report.numFailedTests).toBe(0);c.protocol={count:1};writeFileSync(`${base}/bdd-${c.id}-${pattern.includes('children=true')?'children':c.id==='RES04-13'?c.text.match(/level (.+)/)?.[1]?.replace(/[^a-z0-9]/gi,'_'):'case'}.log`,raw);
}

async function act(c:Subject){if(protocolIDs.has(c.id)){executeProtocol(c);return;}const text=c.step;
 switch(c.id){
  case'RES01-01':await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).click();break;
  case'RES01-02':expect(await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).isDisabled()).toBe(true);break;
  case'RES20-01':case'RES20-02':case'RES20-03':{
   await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).click({timeout:3000});
   if(c.id==='RES20-03')await groupedControl(page(c),'button',{name:'↶ Отменить',exact:true}).click();
   break;
  }
  case'RES20-04':{
   await page(c).keyboard.insertText('X');
   await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).click();
   await expect.poll(async()=>JSON.stringify(await saved(c))).toContain('"type":"details"');
   await awaitSaved(page(c));
   await groupedControl(page(c),'button',{name:'↶ Отменить',exact:true}).click();
   break;
  }
  case'RES20-05':{
   await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).click();
   await expect.poll(async()=>JSON.stringify(await saved(c))).toContain('"type":"details"');
   await awaitSaved(page(c));
   await groupedControl(host(c),'button',{name:'Действия блока',exact:true}).click();
   await groupedControl(page(c),'menuitem',{name:'Отменить действие',exact:true}).click();
   break;
  }
  case'RES20-06':{
   await deferIdleSave(c);
   await page(c).keyboard.insertText('X');
   const insert=groupedControl(host(c),'button',{name:'Вставить секцию',exact:true});
   const undo=groupedControl(page(c),'button',{name:'↶ Отменить',exact:true});
   await insert.click();
   await caret(editor(c).locator(':scope > h2').first(),2);
   await insert.click();
   await expect(editor(c).locator('[data-rich-section]')).toHaveCount(2);
   await undo.click();
   await undo.click();
   await expect(editor(c).locator('[data-rich-section]')).toHaveCount(0);
   await commit(c);
   break;
  }
  case'RES20-07':{
   await deferIdleSave(c);
   const insert=groupedControl(host(c),'button',{name:'Вставить секцию',exact:true});
   await insert.click();
   await commit(c);
   await expect.poll(async()=>JSON.stringify(await saved(c))).toContain('"type":"details"');
   c.createdSectionDocument=await saved(c);
   await groupedControl(page(c),'button',{name:'↶ Отменить',exact:true}).click();
   await expect.poll(()=>saved(c)).toEqual(c.original);
   await activate(c);
   await menu(c);
   await caret(editor(c).locator('h2'),10,6);
   await insert.click();
   await expect(body(c)).toHaveText('Pick');
   await commit(c);
   break;
  }
  case'RES01-03':await caret(title(c),3);await page(c).keyboard.type('X');await page(c).keyboard.press('Shift+Enter');await page(c).keyboard.type('Y');await caret(body(c).locator('p').first(),0,3);await page(c).keyboard.press('Control+b');break;
  case'RES01-04':await commit(c);await activate(c);break;
  case'RES01-05':{const toggle=c.text.includes('reading')?page(c).locator(`[data-block="${c.uuid}"] [data-rich-section-read-icon]`).first():editor(c).locator('.rich-section-toggle').first();await toggle.click();if(!c.text.includes('reading'))await expect(body(c)).toBeHidden();await toggle.click();break;}
  case'RES01-06':await expect(editor(c).locator('[data-type=detailsContent]')).toHaveCount(3);break;
  case'RES01-07':if(text.includes('undo')){await page(c).keyboard.press('Control+z');if(!await editor(c).count()){await expect.poll(()=>saved(c)).toEqual(c.original);await activate(c);}c.stage=2;}else{await groupedControl(host(c),'button',{name:'Убрать секцию',exact:true}).click();c.stage=1;}break;
  case'RES01-08':case'RES04-10':if(text.includes('undo')){await page(c).keyboard.press('Control+z');if(!await editor(c).count()){await expect.poll(()=>saved(c)).toEqual(c.original);await activate(c);}c.stage=2;}else{await groupedControl(host(c),'button',{name:'Убрать секцию',exact:true}).click();c.stage=1;}break;
  case'RES01-09':case'RES04-08':await commit(c);if(c.text.includes('desktop host')){const first=await c.env!.desktop();c.apps.push(first.app);await first.app.close();const restarted=await c.env!.desktop();c.apps.push(restarted.app);c.d=restarted.driver;c.page=restarted.driver.page;await driver(c).go('tessera://app/journal/2041-05-09');}else await page(c).reload();await activate(c);break;
  case'RES01-12':if(text.includes('retry')){c.rejected=false;await groupedControl(page(c),'button',{name:/Повторить/}).first().click();await awaitSaved(page(c));c.stage=2;}else{await expect(groupedControl(page(c),'alert').filter({hasText:'section adapter rejection'})).toBeVisible();c.stage=1;}break;
  case'RES01-13':c.hold!.release();await expect(groupedControl(page(c),'alert').filter({hasText:/STALE/})).toBeVisible();break;
  case'RES01-14':await page(c).keyboard.press(c.text.includes('Shift+Enter')?'Shift+Enter':'Enter');await commit(c);break;
  case'RES01-15':{const toggle=editor(c).locator('.rich-section-toggle').first();if(text.includes('keyboard')){await toggle.press('Space');c.stage=2;}else{await toggle.click();c.stage=1;}break;}
  case'RES01-16':await editor(c).press('Control+End');await page(c).keyboard.type('После секции');break;
  case'RES01-17':{const toggle=editor(c).locator('.rich-section-toggle').first();await toggle.click();await expect(body(c)).toBeHidden();await toggle.click();await expect(body(c)).toBeVisible();const descendant=host(c).locator('.basic-descendants > summary, .fold').first(),child=page(c).locator(`[data-testid=block-row][data-uuid="${c.child}"]`),wasVisible=await child.isVisible();await descendant.click();if(wasVisible)await expect(child).toBeHidden();else await expect(child).toBeVisible();await descendant.click();if(wasVisible)await expect(child).toBeVisible();else await expect(child).toBeHidden();await activate(c);await menu(c);if(c.text.includes('journal day')){await groupedControl(host(c),'button',{name:'Изменить высоту блока',exact:true}).press('End');await editor(c).focus();}else if(c.text.includes('ordinary page'))await groupedControl(host(c),'button',{name:'Развернуть блок на весь экран',exact:true}).click();break;}
  case'RES04-01':if(text.includes('multiple logical rows')){await editor(c).press('Control+a');c.shortcutHTML=await editor(c).innerHTML();await page(c).keyboard.press('Control+Alt+2');}else if(text.includes('existing heading shortcuts')){c.shortcutLevels=[];for(const level of [1,2,3,4,5,6,0]){await page(c).keyboard.press(`Control+Alt+${level}`);await expect(selector(c)).toHaveValue(String(level));c.shortcutLevels.push(Number(await selector(c).inputValue()));}}else await expect(host(c).locator('.rich-toolbar')).toBeVisible();break;
  case'RES04-02':if(text.includes('another section')){await caret(editor(c).locator(':scope > p').last());await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).click();c.stage=3;}else if(text.includes('title B')){await choose(c,title(c,1),3);c.stage=2;}else{await choose(c,title(c),2);c.stage=1;}break;
  case'RES04-03':await selector(c).selectOption('4');break;
  case'RES04-04':await caret(title(c),2);await expect(selector(c)).toHaveValue('2');await caret(title(c,1),2);await expect(selector(c)).toHaveValue('3');if(c.text.includes('keyboard'))await editor(c).press('Control+Home');else await caret(editor(c).locator('p').first(),1);break;
  case'RES04-05':await selector(c).click();await selector(c).selectOption('2');await page(c).keyboard.type('X');break;
  case'RES04-06':if(await selector(c).count())await expect(selector(c)).toBeDisabled();break;
  case'RES04-07':if(text.includes('undo')){await commit(c);await driver(c).legacy({kind:'history.undo'});c.stage=2;}else{await choose(c,title(c),4,6);await awaitSaved(page(c));c.before=await driver(c).snapshot();await selector(c).selectOption('4');c.stage=1;}break;
  case'RES04-09':await expect(selector(c)).toHaveValue('0');break;
  case'RES04-11':c.hold!.release();await awaitSaved(page(c));await page(c).keyboard.type('X');break;
  case'RES04-12':await selector(c).selectOption('2');break;
  default:throw new Error(`Unimplemented BDD action ${c.id}`);
 }
}

async function assertOutcome(c:Subject){if(protocolIDs.has(c.id)){expect(c.protocol?.count).toBe(1);return;}
 switch(c.id){
  case'RES01-01':{await expect(title(c)).toHaveText('');await expect(body(c)).toBeVisible();expect(await title(c).evaluate(el=>el.contains(getSelection()?.anchorNode??null))).toBe(true);const identity=(snapshot:EditorSnapshot)=>snapshot.blocks.map(b=>({uuid:b.uuid,parent:b.parent,page:b.page,order:b.order,metadata:b.metadata}));expect(identity(await driver(c).snapshot())).toEqual(identity(c.before!));await expect(editor(c).locator(':scope > p').first()).toHaveText('A');await expect(editor(c).locator(':scope > p').last()).toHaveText('B');break;}
  case'RES01-02':await expect(groupedControl(host(c),'button',{name:'Вставить секцию',exact:true})).toBeDisabled();expect(await groupedControl(host(c),'button',{name:'Вставить секцию',exact:true}).getAttribute('title')).toBeTruthy();expect(await saved(c)).toEqual(c.original);break;
  case'RES20-01':case'RES20-02':{
   await expect(editor(c).locator(':scope > *')).toHaveCount(4);
   await expect(editor(c).locator(':scope > h2 strong')).toHaveText(c.id==='RES20-01'?['Alpha','Omega']:['Alpha','Pick Omega']);
   await expect(body(c)).toBeVisible();
   await expect(body(c)).toHaveText(c.id==='RES20-01'?'Pick':'');
   expect(await title(c).evaluate(el=>el.contains(getSelection()?.focusNode??null))).toBe(true);
   break;
  }
  case'RES20-03':{
   await expect(editor(c)).toBeFocused();
   await expect(editor(c).locator('[data-rich-section]')).toHaveCount(0);
   await expect(editor(c).locator('h2 strong')).toHaveText('Alpha Pick Omega');
   expect(await editor(c).evaluate(()=>[getSelection()?.anchorOffset,getSelection()?.focusOffset])).toEqual([10,6]);
   expect(await saved(c)).toEqual(c.original);
   break;
  }
  case'RES20-04':case'RES20-06':{
   const expected=doc([{type:'heading',attrs:{style:{fontSize:24}},content:[{type:'text',text:'AlphaX Pick Omega',marks:[{type:'bold'}]}]},p('Tail')]);
   await expect.poll(()=>saved(c)).toEqual(expected);
   if(c.id==='RES20-06'){
    expect((await driver(c).snapshot()).revision).toBe(c.before!.revision+1);
    await groupedControl(page(c),'button',{name:'↶ Отменить',exact:true}).click();
    await expect.poll(()=>saved(c)).toEqual(c.original);
   }
   break;
  }
  case'RES20-05':{
   await expect.poll(()=>saved(c)).toEqual(c.original);
   await expect(host(c).locator('[data-rich-section], [data-rich-section-read]')).toHaveCount(0);
   break;
  }
  case'RES20-07':{
   expect(c.createdSectionDocument).toBeDefined();
   await expect.poll(()=>saved(c)).toEqual(c.createdSectionDocument);
   break;
  }
  case'RES01-03':await commit(c);expect(JSON.stringify(await saved(c))).toContain('hardBreak');expect(JSON.stringify(await saved(c))).toContain('bold');break;
  case'RES01-04':expect(await saved(c)).toEqual(c.original);await expect(editor(c).locator('[data-section-fallback]')).toContainText('только для чтения');break;
  case'RES01-05':expect(await driver(c).snapshot()).toEqual(c.before);if(c.text.includes('reading'))await expect(editor(c)).toHaveCount(0);else await expect(body(c)).toBeVisible();break;
  case'RES01-06':await expect(editor(c).locator('[data-type=detailsContent]').nth(0)).toBeVisible();await expect(editor(c).locator('[data-type=detailsContent]').nth(1)).toBeHidden();await expect(editor(c).locator('[data-type=detailsContent]').nth(2)).toBeHidden();expect(await driver(c).snapshot()).toEqual(c.before);break;
  case'RES01-07':if(c.stage===2)await expect(title(c)).toHaveText('T');else{await expect(editor(c).locator('[data-rich-section]')).toHaveCount(0);await expect(editor(c)).toHaveText('ATCDB');expect(await editor(c).evaluate(()=>{const selection=getSelection();return{row:selection?.anchorNode?.parentElement?.closest('p')?.textContent,offset:selection?.anchorOffset};})).toEqual({row:'C',offset:0});}break;
  case'RES01-08':await expect(editor(c).locator('[data-rich-section]')).toHaveCount(0);await expect(editor(c)).toHaveText('IntroBodyBody2Tail');break;
  case'RES01-09':await expect(title(c)).toHaveText('Saved title');await expect(body(c).locator('strong')).toHaveText('Saved body');break;
  case'RES01-12':if(c.stage===2)await activate(c);await expect(title(c).locator('h2')).toHaveText('Alpha Beta Gamma');await expect(body(c).locator('h4')).toHaveText('Body');if(c.stage===1)expect(await saved(c)).toEqual(c.original);else expect(JSON.stringify(await saved(c))).toContain('"level":2');break;
  case'RES01-13':expect((await driver(c).snapshot()).blocks.find(b=>b.uuid===c.uuid)?.content).toBe('Foreign writer');await expect(title(c).locator('h2')).toHaveText('Alpha Beta Gamma');break;
  case'RES01-14':expect(JSON.stringify(await saved(c)).match(/hardBreak/g)).toHaveLength(1);expect((await driver(c).snapshot()).blocks.map(b=>b.uuid)).toEqual(c.before!.blocks.map(b=>b.uuid));break;
  case'RES01-15':if(c.stage===1){await expect(editor(c).locator('.rich-section-toggle').first()).toBeFocused();await expect(body(c)).toBeHidden();}else await expect(body(c)).toBeVisible();expect(await driver(c).snapshot()).toEqual(c.before);break;
  case'RES01-16':await expect(editor(c).locator(':scope > p').last()).toHaveText('После секции');await caret(title(c),0);await page(c).keyboard.press('Backspace');await expect(title(c)).toHaveText('Saved title');break;
  case'RES01-17':await expect(body(c)).toBeVisible();expect((await driver(c).snapshot()).blocks.find(b=>b.uuid===c.child)?.parent).toBe(c.uuid);expect(await driver(c).snapshot()).toEqual(c.before);break;
  case'RES04-01':if(c.shortcutHTML!==undefined){expect(await editor(c).innerHTML()).toBe(c.shortcutHTML);await expect(selector(c)).toBeDisabled();}else if(c.shortcutLevels){expect(c.shortcutLevels).toEqual([1,2,3,4,5,6,0]);await expect(title(c)).toHaveText('Alpha Beta Gamma');await expect(title(c,1).locator('h3')).toHaveText('Other title');await expect(body(c).locator('p').first()).toHaveText('Body');expect(await title(c).evaluate(()=>getSelection()?.focusOffset)).toBe(6);}else{await expect(selector(c)).toHaveCount(1);expect(await selector(c).locator('option').allTextContents()).toEqual(['Обычный текст','Heading 1','Heading 2','Heading 3','Heading 4','Heading 5','Heading 6']);await expect(editor(c).locator('select')).toHaveCount(0);}break;
  case'RES04-02':if(c.stage===3)await expect(selector(c)).toHaveValue('0');else{await expect(title(c).locator('h2')).toHaveText('A');await expect(title(c,1).locator('h3')).toHaveText('B');}break;
  case'RES04-03':await expect(body(c).locator('h4 strong')).toHaveText('P2');await expect(body(c).locator('h4 a')).toHaveAttribute('href','https://example.test/row');await expect(body(c).locator('p').first()).toHaveText('P1');await expect(body(c).locator('p').last()).toHaveText('P3');break;
  case'RES04-04':await expect(selector(c)).toHaveValue('0');expect(await driver(c).snapshot()).toEqual(c.before);break;
  case'RES04-05':{const target=c.text.includes('body row')?body(c).locator('h2'):title(c);await expect(target).toHaveText('Alpha XBeta Gamma');expect(await target.evaluate(()=>getSelection()?.focusOffset)).toBe(7);break;}
  case'RES04-06':if(await selector(c).count())await expect(selector(c)).toBeDisabled();expect(await saved(c)).toEqual(c.original);if(c.previous)expect((await driver(c).snapshot()).blocks.find(b=>b.uuid===c.previous!.uuid)?.document).toEqual(c.previous.document);break;
  case'RES04-07':if(c.stage===1)expect((await driver(c).snapshot()).revision).toBe(c.before!.revision);else expect(await saved(c)).toEqual(c.original);break;
  case'RES04-08':await expect(title(c).locator('h2')).toHaveText('Alpha Beta Gamma');await expect(title(c,1).locator('h3')).toHaveText('Other title');await expect(editor(c).locator('[data-type=detailsContent]').nth(1).locator('h4')).toHaveText('Other body');break;
  case'RES04-09':await expect(selector(c)).toHaveValue('0');expect(await driver(c).snapshot()).toEqual(c.before);break;
  case'RES04-10':if(c.stage===2)await expect(title(c).locator('h3')).toHaveText('Styled');else await expect(editor(c).locator(':scope > h3')).toHaveText('Styled');break;
  case'RES04-11':await expect(title(c)).toHaveText(c.text.includes('manually move')?'Alpha Beta GammaX':'Alpha XBeta Gamma');break;
  case'RES04-12':await expect(title(c).locator('h2')).toContainText('Wrapped');await expect(title(c).locator('br')).toHaveCount(1);await expect(body(c)).toHaveText('Body');break;
  default:throw new Error(`Unimplemented BDD assertion ${c.id}`);
 }
}

// Exact declared Gherkin phrases only. Each action and outcome drives/observes this scenario's subject.
const feature=readFileSync('tests/bdd/features/rich-editor-section-01.feature','utf8');
const expressions=new Map<string,'Given'|'When'|'Then'>();let kind:'Given'|'When'|'Then'='Given';
for(const line of feature.split(/\r?\n/)){const match=/^\s+(Given|When|Then|And) (.+)$/.exec(line);if(!match)continue;if(match[1]!=='And')kind=match[1] as typeof kind;expressions.set(match[2]!,kind);}
const escape=(text:string)=>text.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
for(const[phrase,type]of expressions){const pattern=phrase==='<manualMove>'?'(?:I keep the caret at its original position|I manually move the caret to the end before acknowledgement)':escape(phrase).replace(/<[^>]+>/g,'(?:.+)');const expression=new RegExp('^'+pattern+'$');defineStep(expression,{timeout:120000},async function(this:World){const c=subject(this);if(type==='Given'){
  if(protocolIDs.has(c.id)){expect(parseRichDocument(fixture).content.length).toBeGreaterThan(0);return;}
  expect((await driver(c).snapshot()).blocks.some(b=>b.uuid===c.uuid)).toBe(true);
  if(c.id==='RES04-11'&&c.step.includes('manually move'))await caret(title(c),16);
 }else if(type==='When')await act(c);else await assertOutcome(c);});}

