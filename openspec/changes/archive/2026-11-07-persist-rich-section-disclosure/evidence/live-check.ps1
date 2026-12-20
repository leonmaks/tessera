$ErrorActionPreference='Stop'
$root=(Resolve-Path -LiteralPath '.').Path
$entry=(Resolve-Path -LiteralPath 'dist/desktop/main.mjs').Path
$binary=(Resolve-Path -LiteralPath 'node_modules/electron/dist/electron.exe').Path
$owners=@(Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object {$_.CommandLine -and $_.CommandLine.Contains($entry) -and $_.CommandLine -notmatch '--type='})
if($owners.Count -gt 1){throw 'Неоднозначный список экземпляров Tessera'}
if($owners.Count -eq 1){
 if($owners[0].CommandLine -match 'remote-debugging'){throw 'Обнаружен другой тестовый процесс'}
 $old=Get-Process -Id $owners[0].ProcessId
 if($old.MainWindowTitle -notlike '*Tessera' -or !$old.CloseMainWindow() -or !$old.WaitForExit(15000)){throw 'Рабочая Tessera не закрылась штатно'}
 Write-Output 'Предыдущий экземпляр закрыт штатно'
}
$checkExit=1
try{
@'
import { randomUUID } from 'node:crypto';
import { resolve,join } from 'node:path';
import { _electron as electron, expect } from '@playwright/test';
import { parseRichDocument,stableJson } from '@tessera-ts/domain';
import { sectionDocumentFingerprint } from './apps/web/src/section-disclosure-preferences.ts';
import { ProjectJournalDriver } from './tests/support/project-journal-ui.ts';
import { awaitSaved } from './tests/support/save-state.ts';

const id='486f0a1d-e8e8-4973-9194-2481f8e46200',day='2026-10-14';
const env={...process.env};
delete env.TESSERA_USER_DATA;delete env.TESSERA_GRAPH_PATH;
let app,page,d,block,host,editor,cleanup,result;
const url='tessera://app/journal/'+day;
const target=s=>s.blocks.find(b=>b.uuid===id);
const stable=s=>({pages:s.pages,otherBlocks:s.blocks.filter(b=>b.uuid!==id),tree:s.blocks.map(b=>[b.uuid,b.parent,b.page,b.order])});
const durable=s=>stableJson({revision:s.revision,pages:s.pages,blocks:s.blocks});
const full=async()=>{await host.getByRole('button',{name:'Изменить высоту блока',exact:true}).press('End');};
const leave=async()=>{if(await editor.isVisible())await editor.press('Control+Enter');await expect(editor).toHaveCount(0);await awaitSaved(page);};
async function start(){
 app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env});
 const profile=await app.evaluate(({app})=>app.getPath('userData'));
 expect(resolve(profile).toLowerCase()).toBe(resolve(join(env.APPDATA,'Tessera')).toLowerCase());
 page=await app.firstWindow({timeout:12000});d=new ProjectJournalDriver(page);
 page.setDefaultTimeout(10000);page.setDefaultNavigationTimeout(12000);
 await expect(page.locator('.topbar')).toBeVisible({timeout:15000});
 if(page.url()!==url)await d.go(url);
 await expect(page).toHaveURL(url);
 block=page.locator('[data-block="'+id+'"]');
 host=page.locator('[data-testid="block-row"][data-uuid="'+id+'"]');
 editor=block.and(page.locator('[contenteditable=true]'));
 await expect(block).toHaveClass(/rich-readonly/);
 await full();
}
async function restart(){await app.close();app=undefined;await start();}
async function profilePreference(){
 const entries=await page.evaluate(blockId=>Object.keys(localStorage)
   .filter(key=>key.startsWith('tessera.section-disclosure.v1:')&&key.endsWith(':'+blockId))
   .map(key=>({key,raw:localStorage.getItem(key)})),id);
 expect(entries.length).toBeLessThanOrEqual(1);
 return entries[0];
}
async function checkPreference(){
 const preferences=await page.evaluate(blockId=>Object.keys(localStorage)
   .filter(key=>key.startsWith('tessera.section-disclosure.v1:')&&key.endsWith(':'+blockId))
   .map(key=>JSON.parse(localStorage.getItem(key))),id);
 expect(preferences).toHaveLength(1);
 const [record]=preferences;
 expect(Object.keys(record).sort()).toEqual(['fingerprint','flags']);
 expect(record.fingerprint).toMatch(/^[0-9a-f]{16}$/);
 expect(record.flags.every(([path,open])=>/^\d+(?:\.\d+)*$/.test(path)&&typeof open==='boolean')).toBe(true);
}
function part(path,edit=false){
 const attr=edit?'[data-rich-section]':'[data-rich-section-read]';
 const wrap=edit?':scope > div > [data-type=detailsContent]':':scope > div';
 const node=path.slice(1).reduce((el,i)=>el.locator(wrap).locator(':scope > '+attr).nth(i),block.locator(':scope > '+attr).nth(path[0]));
 return {
   node, edit,
   toggle:node.locator(edit?':scope > button':':scope > summary > [data-rich-section-read-icon]'),
   title:node.locator(edit?':scope > div > [data-type=detailsSummary]':':scope > summary'),
   body:node.locator(wrap).locator(':scope > p').first(),
 };
}
const isOpen=p=>p.node.evaluate((el,edit)=>edit?el.classList.contains('is-open'):el.open,p.edit);
async function setOpen(p,value){
 if(await isOpen(p)!==value)await p.toggle.click();
 await expect.poll(()=>isOpen(p)).toBe(value);
 if(!p.edit)await expect(block).toHaveClass(/rich-readonly/);
}
async function enterThroughTitle(p){
 await p.title.scrollIntoViewIfNeeded();
 const open=await isOpen(p);
 const {point,cursors}=await p.title.evaluate(el=>{
   const section=el.parentElement,zoom=section.currentCSSZoom??1,r=section.getBoundingClientRect();
   const text=document.createTreeWalker(el,NodeFilter.SHOW_TEXT).nextNode(),range=document.createRange();
   range.selectNodeContents(text);
   const t=range.getBoundingClientRect(),point={x:t.left+t.width/2,y:t.top+t.height/2};
   return {point,cursors:[[r.x+12*zoom,r.y+12*zoom],[r.x+22*zoom,r.y+12*zoom],[point.x,point.y]]
     .map(([x,y])=>getComputedStyle(document.elementFromPoint(x,y)).cursor)};
 });
 expect(cursors).toEqual(['pointer','text','text']);
 await page.mouse.click(point.x,point.y);
 await expect(editor).toBeVisible();
 return open;
}
try{
 await start();
 const base=await d.snapshot();
 expect(target(base)?.content.startsWith('Блок с длинным названием')).toBe(true);
 const original=parseRichDocument(target(base).document);
 const beforePreference=await profilePreference();
 const current=async()=>parseRichDocument(target(await d.snapshot()).document);
 const sections=original.content.filter(n=>n.type==='details');
 const index=sections.findIndex(n=>n.content[0]?.content?.some(x=>x.type==='text'&&x.text.trim())&&n.content[1]?.content?.some(x=>x.type==='paragraph'));
 if(index<0)throw Error('Нет исходной секции');
 const originalOpen=await isOpen(part([index]));
 await setOpen(part([index]),!originalOpen);
 await checkPreference();
 expect(await enterThroughTitle(part([index]))).toBe(!originalOpen);
 expect(await isOpen(part([index],true))).toBe(!originalOpen);
 await leave();
 await restart();
 expect(await isOpen(part([index]))).toBe(!originalOpen);
 expect(durable(await d.snapshot())===durable(base)).toBe(true);

 const text=text=>({type:'text',text}),p=value=>({type:'paragraph',content:[text(value)]});
 const section=(title,open,body,level)=>({type:'details',attrs:{open},content:[
   {type:'detailsSummary',...(level?{attrs:{level}}:{}),content:[text(title)]},{type:'detailsContent',content:body}
 ]});
 const fixture=section('Временная проверка перезапуска',false,[p('Тело внешней секции'),
   section('Временная вложенная секция А',true,[p('Тело А')],2),
   section('Временная вложенная секция Б',false,[p('Тело Б')],2)
 ]);
 const staged=parseRichDocument({...original,content:[...original.content,fixture]});
 const stagedFingerprint=sectionDocumentFingerprint(stableJson(staged));
 const originalFingerprint=sectionDocumentFingerprint(stableJson(original));
 cleanup=async()=>{
   await leave();
   const beforeUndo=await d.snapshot();
   if(JSON.stringify(await current())===JSON.stringify(original))return false;
   expect(await current()).toEqual(staged);
   expect(beforeUndo.revision).toBe(base.revision+1);
   expect(stable(beforeUndo)).toEqual(stable(base));
   await d.call({operationId:randomUUID(),revision:beforeUndo.revision,command:{kind:'block.content.set',uuid:id,document:original}});
   await expect.poll(current).toEqual(original);
   const restored=await d.snapshot();
   expect(restored.revision).toBe(beforeUndo.revision+1);
   expect(target(restored).content).toBe(target(base).content);
   expect(stable(restored)).toEqual(stable(base));
   const preference=await profilePreference();
   if(preference){
     expect([originalFingerprint,stagedFingerprint]).toContain(JSON.parse(preference.raw).fingerprint);
     const raw=beforePreference&&JSON.parse(beforePreference.raw).fingerprint!==stagedFingerprint?beforePreference.raw:null;
     if(beforePreference)expect(preference.key).toBe(beforePreference.key);
     await page.evaluate(({preference,raw})=>{
       if(localStorage.getItem(preference.key)!==preference.raw)throw Error('Preference changed during fixture cleanup');
       if(raw===null)localStorage.removeItem(preference.key);else localStorage.setItem(preference.key,raw);
     },{preference,raw});
   }
   await d.go(url);await full();
   await expect(block.locator(':scope > [data-rich-section-read]')).toHaveCount(sections.length);
   await setOpen(part([index]),originalOpen);
   expect(durable(await d.snapshot())===durable(restored)).toBe(true);
   return true;
 };
 await d.legacy({kind:'block.content.set',uuid:id,document:staged});
 await expect.poll(current).toEqual(staged);
 const expected=await d.snapshot();
 expect(expected.revision).toBe(base.revision+1);
 expect(stable(expected)).toEqual(stable(base));
 await d.go(url);await full();
 const paths=[[sections.length],[sections.length,0],[sections.length,1]];
 const states=async edit=>Promise.all(paths.map(path=>isOpen(part(path,edit))));
 expect(await states(false)).toEqual([false,true,false]);
 await setOpen(part(paths[0]),true);
 await setOpen(part(paths[1]),false);
 await setOpen(part(paths[2]),true);
 await restart();
 expect(await states(false)).toEqual([true,false,true]);
 await expect(part(paths[1]).body).toBeHidden();
 await expect(part(paths[2]).body).toBeVisible();
 expect(await enterThroughTitle(part(paths[1]))).toBe(false);
 expect(await states(true)).toEqual([true,false,true]);
 await setOpen(part(paths[1],true),true);
 await setOpen(part(paths[2],true),false);
 await checkPreference();
 await restart();
 expect(await states(false)).toEqual([true,true,false]);
 await expect(part(paths[1]).body).toBeVisible();
 await expect(part(paths[2]).body).toBeHidden();
 expect(durable(await d.snapshot())===durable(expected)).toBe(true);
 result={workingProfile:true,day,originalRestart:true,readingRestart:[true,false,true],editingRestart:[true,true,false],iconCursor:'pointer',headingCursor:'text',titleOpenedEditor:true,canonicalUnchangedByDisclosure:true};
}finally{
 try{
   if(cleanup&&!app)await start();
   const undone=cleanup?await cleanup():false;
   if(result){expect(undone).toBe(true);console.log(JSON.stringify({...result,temporaryFixtureRemoved:undone}));}
   else if(undone)console.log('Временная проверочная секция отменена после сбоя проверки');
 }finally{if(app)await app.close();}
}
'@ | node --require ./scripts/windows-user-info-shim.cjs --import tsx --input-type=module
$checkExit=$LASTEXITCODE
}finally{
 $remaining=@(Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object {$_.CommandLine -and $_.CommandLine.Contains($entry) -and $_.CommandLine -notmatch '--type='})
 if(!$remaining.Count){
  $ordinary=Start-Process -FilePath $binary -ArgumentList @($entry) -WorkingDirectory $root -WindowStyle Normal -PassThru
  $until=(Get-Date).AddSeconds(15)
  do {Start-Sleep -Milliseconds 200;$window=Get-Process -Id $ordinary.Id -ErrorAction Stop} until($window.MainWindowTitle -match '2026-10-14.*Tessera' -or (Get-Date) -ge $until)
  $window.MainWindowTitle
 }
}
exit $checkExit
