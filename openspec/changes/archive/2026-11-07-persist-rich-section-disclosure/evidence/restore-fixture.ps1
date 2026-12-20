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
import { documentToPlainText,parseRichDocument } from '@tessera-ts/domain';
import { ProjectJournalDriver } from './tests/support/project-journal-ui.ts';
import { awaitSaved } from './tests/support/save-state.ts';

const id='486f0a1d-e8e8-4973-9194-2481f8e46200',day='2026-10-14';
const env={...process.env};
delete env.TESSERA_USER_DATA;delete env.TESSERA_GRAPH_PATH;
let app,page,d,block,host,editor,cleanup,result;
const url='tessera://app/journal/'+day;
const target=s=>s.blocks.find(b=>b.uuid===id);
const stable=s=>({pages:s.pages,otherBlocks:s.blocks.filter(b=>b.uuid!==id),tree:s.blocks.map(b=>[b.uuid,b.parent,b.page,b.order])});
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
 const before=await d.snapshot(),entry=target(before);
 const staged=parseRichDocument(entry.document);
 const text=text=>({type:'text',text}),p=value=>({type:'paragraph',content:[text(value)]});
 const section=(title,open,body,level)=>({type:'details',attrs:{open},content:[
   {type:'detailsSummary',...(level?{attrs:{level}}:{}),content:[text(title)]},{type:'detailsContent',content:body}
 ]});
 const fixture=section('Временная проверка перезапуска',false,[p('Тело внешней секции'),
   section('Временная вложенная секция А',true,[p('Тело А')],2),
   section('Временная вложенная секция Б',false,[p('Тело Б')],2)
 ]);

 if(JSON.stringify(staged.content.at(-1))!==JSON.stringify(parseRichDocument({type:'doc',schema:1,content:[fixture]}).content[0])) {
   throw Error('Последняя секция не совпадает с известной тестовой вставкой');
 }
 expect(entry.content).toBe(documentToPlainText(staged));
 const original=parseRichDocument({...staged,content:staged.content.slice(0,-1)});
 expect(documentToPlainText(original).startsWith('Блок с длинным названием')).toBe(true);
 await d.call({operationId:randomUUID(),revision:before.revision,command:{kind:'block.content.set',uuid:id,document:original}});
 await expect.poll(async()=>parseRichDocument(target(await d.snapshot()).document)).toEqual(original);
 const after=await d.snapshot();
 expect(after.revision).toBe(before.revision+1);
 expect(target(after).content).toBe(documentToPlainText(original));
 expect(stable(after)).toEqual(stable(before));
 console.log(JSON.stringify({recovery:'PASS',knownFixtureRemoved:true,surroundingGraphUnchanged:true}));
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
