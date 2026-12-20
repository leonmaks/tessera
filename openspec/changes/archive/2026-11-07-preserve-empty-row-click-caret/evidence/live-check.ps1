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
import { stableJson } from '@tessera-ts/domain';
import { ProjectJournalDriver } from './tests/support/project-journal-ui.ts';
import { awaitSaved } from './tests/support/save-state.ts';

const id='486f0a1d-e8e8-4973-9194-2481f8e46200',day='2026-10-14';
const env={...process.env};
delete env.TESSERA_USER_DATA;delete env.TESSERA_GRAPH_PATH;
let app,page,d,block,host,editor;
const url='tessera://app/journal/'+day;
const target=s=>s.blocks.find(b=>b.uuid===id);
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
try{
 await start();
 const before=await d.snapshot();
 expect(target(before)?.content.startsWith('Блок с длинным названием')).toBe(true);
 const point=await block.evaluate(surface=>{
   for(const target of surface.querySelectorAll(':scope > [data-rich-empty-caret-row^="|"]')){
     const tree=document.createTreeWalker(target,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
     let offset=0,blank=true;
     while(tree.nextNode()){
       const node=tree.currentNode;
       if(node.nodeType===Node.TEXT_NODE){
         offset+=node.length;
         if(node.length)blank=false;
       }else if(node instanceof HTMLBRElement){
         if(blank&&offset>0){
           node.scrollIntoView({block:'center',inline:'nearest'});
           const box=node.getBoundingClientRect();
           if(box.height<=0)continue;
           return {row:Number(target.getAttribute('data-rich-empty-caret-row').slice(1)),offset,x:box.x+14,y:box.y+box.height/2};
         }
         if(!node.hasAttribute('data-rich-read-line-end'))offset++;
         blank=true;
       }
     }
   }
   return null;
 });
 expect(point).not.toBeNull();
 await page.mouse.click(point.x,point.y);
 await expect(editor).toBeFocused();
 const position=()=>editor.evaluate((el,index)=>{
   const rows=Array.from(el.children).filter(node=>node.matches('p,h1,h2,h3,h4,h5,h6'));
   const target=rows[index],selection=document.getSelection();
   if(!target||!selection?.isCollapsed||!selection.anchorNode||!target.contains(selection.anchorNode))return null;
   const prefix=document.createRange();
   prefix.setStart(target,0);prefix.setEnd(selection.anchorNode,selection.anchorOffset);
   const fragment=prefix.cloneContents();
   return (fragment.textContent??'').length+fragment.querySelectorAll('br:not(.ProseMirror-trailingBreak)').length;
 },point.row);
 await expect.poll(position).toBe(point.offset);
 expect(durable(await d.snapshot())===durable(before)).toBe(true);
 await leave();
 expect(durable(await d.snapshot())===durable(before)).toBe(true);
 console.log(JSON.stringify({workingProfile:true,day,caretReachedClickedBlank:true,matchedInlineOffset:point.offset,graphUnchanged:true}));
}finally{if(app)await app.close();}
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
