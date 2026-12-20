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
import { resolve,join } from 'node:path';
import { _electron as electron, expect } from '@playwright/test';
import { parseRichDocument } from '@tessera-ts/domain';
import { ProjectJournalDriver } from './tests/support/project-journal-ui.ts';
import { awaitSaved } from './tests/support/save-state.ts';

const id='486f0a1d-e8e8-4973-9194-2481f8e46200',day='2026-10-14';
const env={...process.env};
delete env.TESSERA_USER_DATA;delete env.TESSERA_GRAPH_PATH;
const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env});
let cleanup, result;
try{
 const profile=await app.evaluate(({app})=>app.getPath('userData'));
 expect(resolve(profile).toLowerCase()).toBe(resolve(join(env.APPDATA,'Tessera')).toLowerCase());
 const page=await app.firstWindow({timeout:12000}),d=new ProjectJournalDriver(page);
 page.setDefaultTimeout(10000);page.setDefaultNavigationTimeout(12000);
 await expect(page.locator('.topbar')).toBeVisible({timeout:15000});
 if(!page.url().endsWith('/journal/'+day))await d.go('tessera://app/journal/'+day);
 await expect(page).toHaveURL('tessera://app/journal/'+day);
 const block=page.locator('[data-block="'+id+'"]'),host=page.locator('[data-testid="block-row"][data-uuid="'+id+'"]');
 const editor=block.and(page.locator('[contenteditable=true]'));
 const leave=async()=>{if(await editor.isVisible())await editor.press('Control+Enter');await expect(editor).toHaveCount(0);await awaitSaved(page);};
 const full=async()=>{await host.getByRole('button',{name:'Изменить высоту блока',exact:true}).press('End');};
 const enter=async()=>{await block.locator('p').first().click();await expect(editor).toBeVisible();};
 await leave();await full();
 const base=await d.snapshot(),target=s=>s.blocks.find(b=>b.uuid===id);
 expect(target(base)?.content.startsWith('Блок с длинным названием')).toBe(true);
 const original=parseRichDocument(target(base).document);
 const current=async()=>parseRichDocument(target(await d.snapshot()).document);
 const stable=s=>({pages:s.pages,otherBlocks:s.blocks.filter(b=>b.uuid!==id),tree:s.blocks.map(b=>[b.uuid,b.parent,b.page,b.order])});
 const sections=(doc)=>doc.content.filter(n=>n.type==='details');
 const titleText=n=>n?.content?.[0]?.content?.map(x=>x.text??'').join('')??'';
 const usable=n=>n?.type==='details'&&n.content[0]?.type==='detailsSummary'&&n.content[1]?.type==='detailsContent'&&titleText(n)&&n.content[1].content[0]?.type==='paragraph'&&n.content[1].content[0].content.some(x=>x.type==='text'&&x.text.length);
 function parts(mode,path){
   const edit=mode==='edit',attr=edit?'[data-rich-section]':'[data-rich-section-read]';
   const wrap=edit?':scope > div > [data-type=detailsContent]':':scope > div';
   const node=path.slice(1).reduce((el,j)=>el.locator(wrap).locator(':scope > '+attr).nth(j),block.locator(':scope > '+attr).nth(path[0]));
   const toggle=node.locator(edit?':scope > button':':scope > summary');
   const title=edit?node.locator(':scope > div > [data-type=detailsSummary]'):toggle;
   return{node,toggle,title,body:node.locator(wrap).locator(':scope > p').first(),edit};
 }
 const isOpen=async p=>p.node.evaluate((el,edit)=>edit?el.classList.contains('is-open'):el.hasAttribute('open'),p.edit);
 const geom=async p=>{
   const shape=await p.node.evaluate(el=>{
     const r=el.getBoundingClientRect(),base=el.closest('.rich-block').getBoundingClientRect(),guide=getComputedStyle(el,'::after');
     return {x:r.x-base.x,y:r.y-base.y,w:r.width,h:r.height,
       rail:guide.content==='none'?null:{x:parseFloat(guide.left),y:parseFloat(guide.top),width:parseFloat(guide.width),height:parseFloat(guide.height)},
       zoom:el.currentCSSZoom??1,border:getComputedStyle(el).borderLeftWidth};
   });
   const glyph=await p.toggle.evaluate(el=>{
     const css=getComputedStyle(el,'::before');
     return {mask:decodeURIComponent(css.maskImage),x:parseFloat(css.left),y:parseFloat(css.top),width:parseFloat(css.width),height:parseFloat(css.height)};
   });
   return {...shape,glyph};
 };
 async function setOpen(p,open){
   if(await isOpen(p)===open)return;
   await p.toggle.scrollIntoViewIfNeeded();
   const r=await p.node.boundingBox(),g=await geom(p);
   if(!r)throw Error('Не виден значок секции');
   await page.mouse.click(r.x+(g.glyph.x+g.glyph.width/2)*g.zoom,r.y+(g.glyph.y+g.glyph.height/2)*g.zoom);
   await expect(p.node).toBeVisible();
   await expect.poll(()=>isOpen(p)).toBe(open);
 }
 const existing=sections(original);
 const index=existing.findIndex(usable);
 if(index<0)throw Error('Нет существующей секции для проверки');
 const path=[index],read=parts('read',path);
 const originalOpen=await isOpen(read);
 await enter();
 await setOpen(parts('edit',path),!originalOpen);
 await leave();
 await full();
 expect(await isOpen(read)).toBe(!originalOpen);
 await enter();
 expect(await isOpen(parts('edit',path))).toBe(!originalOpen);
 await setOpen(parts('edit',path),originalOpen);
 await leave();
 await full();
 expect(await isOpen(read)).toBe(originalOpen);
 expect(await d.snapshot()).toEqual(base);

 const t=text=>({type:'text',text});
 const p=text=>({type:'paragraph',content:[t(text)]});
 const section=(title,open,body,level)=>({
   type:'details',attrs:{open},content:[
     {type:'detailsSummary',...(level?{attrs:{level}}:{}),content:[t(title)]},
     {type:'detailsContent',content:body}
   ]
 });
 const fixture=section('Временная проверка выхода',false,[
   p('Тело внешней секции'),
   section('Временная вложенная секция A',true,[p('Тело вложенной секции A')],2),
   section('Временная вложенная секция B',false,[p('Тело вложенной секции B')],2)
 ]);
 const staged=parseRichDocument({...original,content:[...original.content,fixture]});
 cleanup=async()=>{
   await leave();
   const now=await d.snapshot(),doc=parseRichDocument(target(now).document);
   if(JSON.stringify(doc)===JSON.stringify(original))return false;
   expect(doc).toEqual(staged);
   expect(now.revision).toBe(base.revision+1);
   expect(stable(now)).toEqual(stable(base));
   await d.legacy({kind:'history.undo'});
   await expect.poll(current).toEqual(original);
   const restored=await d.snapshot();
   expect(restored.revision).toBe(now.revision+1);
   expect(target(restored).content).toBe(target(base).content);
   expect(stable(restored)).toEqual(stable(base));
   return true;
 };
 await d.legacy({kind:'block.content.set',uuid:id,document:staged});
 await expect.poll(current).toEqual(staged);
 const expected=await d.snapshot();
 expect(expected.revision).toBe(base.revision+1);
 expect(stable(expected)).toEqual(stable(base));
 await d.go('tessera://app/journal/'+day);
 await full();
 await enter();
 const parent=[existing.length],childA=[existing.length,0],childB=[existing.length,1];
 const states=async mode=>Promise.all([parent,childA,childB].map(path=>isOpen(parts(mode,path))));
 expect(await states('edit')).toEqual([false,true,false]);
 await setOpen(parts('edit',parent),true);
 await setOpen(parts('edit',childA),false);
 await setOpen(parts('edit',childB),true);
 await leave();
 await full();
 expect(await states('read')).toEqual([true,false,true]);
 await expect(parts('read',childA).body).toBeHidden();
 await expect(parts('read',childB).body).toBeVisible();
 await enter();
 expect(await states('edit')).toEqual([true,false,true]);
 await setOpen(parts('edit',childB),false);
 await setOpen(parts('edit',childA),true);
 await page.locator('.topbar button:visible:enabled').first().focus();
 await expect(editor).toHaveCount(0);
 await awaitSaved(page);
 await full();
 expect(await states('read')).toEqual([true,true,false]);
 expect(await d.snapshot()).toEqual(expected);
 result={workingProfile:true,day,originalSectionRoundTrip:true,confirmReading:[true,false,true],reentry:[true,false,true],focusExitReading:[true,true,false],canonicalUnchangedByDisclosure:true};
}finally{
 try{
   const undone=cleanup?await cleanup():false;
   if(result){expect(undone).toBe(true);console.log(JSON.stringify({...result,temporaryFixtureUndone:undone}));}
   else if(undone)console.log('Временные секции отменены после сбоя проверки');
 }finally{await app.close();}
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
