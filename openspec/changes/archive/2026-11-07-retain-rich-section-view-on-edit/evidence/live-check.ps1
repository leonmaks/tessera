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
 const fontBox=el=>el.evaluate(root=>{
   const n=document.createTreeWalker(root,NodeFilter.SHOW_TEXT).nextNode();
   if(!n?.parentElement)throw Error('Текст секции недоступен');
   const range=document.createRange();range.selectNodeContents(n);
   const a=range.getBoundingClientRect(),base=root.closest('.rich-block').getBoundingClientRect(),css=getComputedStyle(n.parentElement);
   return {x:a.x-base.x,y:a.y-base.y,w:a.width,h:a.height,family:css.fontFamily,size:css.fontSize,weight:css.fontWeight,line:css.lineHeight,color:css.color};
 });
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
 async function icon(p,open){
   await p.toggle.scrollIntoViewIfNeeded();
   await expect.poll(()=>isOpen(p)).toBe(open);
   const g=await geom(p);
   expect(g.glyph.mask).toContain('M8 12h8');
   expect(g.glyph.mask.includes('M12 8v8')).toBe(!open);
   expect(g.border).toBe('0px');
   expect([g.glyph.width,g.glyph.height]).toEqual([12,12]);
   const units=Number(g.glyph.mask.match(/viewBox=['"]0 0 (\d+) \d+['"]/)?.[1]);
   const stroke=Number(g.glyph.mask.match(/stroke-width=['"]([\d.]+)['"]/)?.[1]);
   expect(stroke*g.glyph.width/units).toBe(1);
   if(open)expect(g.rail.width).toBe(1);
   expect(!!g.rail).toBe(open);
   if(open)expect(g.rail.x+g.rail.width/2).toBe(g.glyph.x+g.glyph.width/2);
   const rect=await p.node.boundingBox();
   if(!rect)throw Error('Нет координат значка');
   const h=open&&g.rail.height>=6?32:24;
   const png=await page.screenshot({clip:{x:rect.x,y:rect.y,width:24*g.zoom,height:h*g.zoom}});
   const sample=await page.evaluate(async ({data,h})=>{
     const im=new Image();im.src='data:image/png;base64,'+data;await im.decode();
     const canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height;
     const ctx=canvas.getContext('2d');ctx.drawImage(im,0,0);
     const coords=[[12,7],[12,12],[12,10],...(h===32?[[8,28],[16,28],[11,28],[12,28]]:[])];
     const pix=coords.map(([x,y])=>Array.from(ctx.getImageData(Math.floor(x*im.width/24),Math.floor(y*im.height/h),1,1).data).slice(0,3));
     const [left,right,c1,c2]=pix.slice(3).map(x=>x.reduce((a,b)=>a+b,0)/3);
     return {ink:pix.slice(0,3).map(rgb=>Math.max(...rgb)<205),contrast:h===32?Math.min(left,right)-Math.min(c1,c2):null};
   },{data:png.toString('base64'),h});
   expect(sample.ink).toEqual([true,true,!open]);
   if(h===32)expect(sample.contrast).toBeGreaterThan(5);
   return g;
 }
 async function setOpen(p,open){
   if(await isOpen(p)===open)return;
   await p.toggle.scrollIntoViewIfNeeded();
   const r=await p.node.boundingBox(),g=await geom(p);
   if(!r)throw Error('Не виден значок секции');
   await page.mouse.click(r.x+(g.glyph.x+g.glyph.width/2)*g.zoom,r.y+(g.glyph.y+g.glyph.height/2)*g.zoom);
   await expect(p.node).toBeVisible();
   await expect.poll(()=>isOpen(p)).toBe(open);
 }
 async function cycle(p){
   await setOpen(p,false);await icon(p,false);await expect(p.body).toBeHidden();
   await setOpen(p,true);const g=await icon(p,true);await expect(p.body).toBeVisible();
   const title=await fontBox(p.title),body=await fontBox(p.body);
   expect(title.x).toBeCloseTo(body.x,1);
   return {g,title,body};
 }
 const existing=sections(original);
 const oi=existing.findIndex(usable);
 if(oi<0)throw Error('Не найдена существующая секция с текстом для проверки');
 const readOuter=parts('read',[oi]);
 await expect(readOuter.title).toHaveText(titleText(existing[oi]));
 const readingOriginal=await cycle(readOuter);
 await enter();
 const editOuter=parts('edit',[oi]);
 await expect(editOuter.title).toHaveText(titleText(existing[oi]));
 const carried=await isOpen(editOuter);
 expect(carried).toBe(true);
 const editingOriginal=await cycle(editOuter);
 expect(editingOriginal).toEqual(readingOriginal);
 expect(await d.snapshot()).toEqual(base);
 console.log(JSON.stringify({originalSection:true,naturalTransitionKeptLocalOpen:carried,originalMatchedGeometry:true}));

 await leave();await full();
 let outerIndex=-1,childIndex=-1,prepared=false,expected=base;
 for(const [k,outer] of existing.entries()){
   if(!usable(outer)||outer.attrs?.open!==true)continue;
   const children=outer.content[1].content.filter(n=>n.type==='details');
   const j=children.findIndex(n=>usable(n)&&n.attrs?.open===true);
   if(j>=0){outerIndex=k;childIndex=j;break;}
 }
 if(outerIndex<0){
   const t=value=>({type:'text',text:value});
   const p=value=>({type:'paragraph',content:[t(value),{type:'hardBreak'},{type:'hardBreak'}]});
   const section=(title,children,attrs)=>({type:'details',attrs:{open:false},content:[{type:'detailsSummary',...(attrs?{attrs}:{}),content:[t(title)]},{type:'detailsContent',content:children}]});
   const fixture=section('Временная проверка оформления',[p('Тело внешней секции'),
     section('Временный вложенный Heading 2',[p('Тело вложенной секции')],{level:2,style:{fontFamily:'serif',fontSizeOverride:20}})]);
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
   expected=await d.snapshot();
   expect(expected.revision).toBe(base.revision+1);
   expect(stable(expected)).toEqual(stable(base));
   await d.go('tessera://app/journal/'+day);
   await leave();await full();
   outerIndex=existing.length;childIndex=0;prepared=true;
 }
 const outerPath=[outerIndex],childPath=[outerIndex,childIndex];
 // Measure the parent with the same child visibility on both surfaces.
 await setOpen(parts('read',outerPath),true);
 await setOpen(parts('read',childPath),true);
 const reading=[await cycle(parts('read',outerPath)),await cycle(parts('read',childPath))];
 await enter();
 expect(await isOpen(parts('edit',outerPath))).toBe(true);
 expect(await isOpen(parts('edit',childPath))).toBe(true);
 const editing=[await cycle(parts('edit',outerPath)),await cycle(parts('edit',childPath))];
 expect(editing).toEqual(reading);
 expect(await d.snapshot()).toEqual(expected);
 result={workingProfile:true,day,originalMatchedGeometry:true,naturalTransitionKeptLocalOpen:carried,nestedMatchedGeometry:true,preparedNested:prepared,
   glyphDimensions:[editingOriginal.g.glyph.width,editingOriginal.g.glyph.height],strokeWidth:1,railWidth:editingOriginal.g.rail.width,
   originalSectionHeights:[readingOriginal.g.h,editingOriginal.g.h],nestedSectionTops:[reading[1].g.y,editing[1].g.y],
   railCenters:[editingOriginal.g.rail.x+editingOriginal.g.rail.width/2,editing[1].g.rail.x+editing[1].g.rail.width/2],
   textInsets:[editingOriginal.title.x-editingOriginal.g.x,editing[1].title.x-editing[1].g.x],zoom:editingOriginal.g.zoom};
 await leave();
}finally{
 try{
   const restored=cleanup?await cleanup():false;
   if(result){expect(restored).toBe(result.preparedNested);console.log(JSON.stringify({...result,temporaryChangeUndone:restored}));}
   else if(restored)console.log('Временная проверочная секция отменена после сбоя проверки');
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
