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
const openStates=[true,true,false];
const textNode=value=>({type:'text',text:value});
const p=value=>({type:'paragraph',content:[textNode(value)]});
const section=(title,open,body,level)=>({type:'details',attrs:{open},content:[
 {type:'detailsSummary',...(level?{attrs:{level}}:{}),content:[textNode(title)]},
 {type:'detailsContent',content:body}
]});
const titleOf=section=>{
 const summary=section.content?.[0];
 return summary?.type==='detailsSummary'&&summary.content.length===1&&summary.content[0].type==='text'
   ?summary.content[0].text:undefined;
};
const children=section=>section.content?.[1]?.type==='detailsContent'?section.content[1].content:[];
const allowedMarks=new Set(['bold','italic','strike','code','link','fontFamily','fontSize','foreground','background','highlight']);
const inlineSafe=value=>value.type==='hardBreak'||value.type==='text'&&(value.marks??[]).every(mark=>allowedMarks.has(mark.type));
const editable=node=>node.type==='details'&&node.content.length===2&&node.content[0].type==='detailsSummary'
 &&node.content[0].content.every(inlineSafe)&&node.content[1].type==='detailsContent'&&children(node).length>0
 &&children(node).every(row=>row.type==='details'?editable(row):['paragraph','heading'].includes(row.type)&&Array.isArray(row.content)&&row.content.every(inlineSafe));
function findPlan(doc){
 const titles=new Map();
 const walk=nodes=>{for(const node of nodes){if(node.type!=='details')continue;const title=titleOf(node);if(title)titles.set(title,(titles.get(title)??0)+1);walk(children(node));}};
 walk(doc.content);
 const named=node=>titleOf(node)&&titles.get(titleOf(node))===1;
 for(const [parentIndex,parent] of doc.content.entries()){
   if(!editable(parent)||!named(parent))continue;
   const nested=children(parent).map((node,index)=>({node,index})).filter(({node})=>editable(node)&&named(node));
   for(const {node,index} of nested){
     const row=children(node)[0];
     const sibling=nested.find(item=>item.index!==index);
     if(sibling&&row?.type==='paragraph'&&row.content.length===1&&row.content[0].type==='text'
       &&row.content[0].text.trim().length>0&&row.content[0].text.length<44&&!row.content[0].marks?.length){
       return {names:[titleOf(parent),titleOf(node),titleOf(sibling.node)],parentIndex,nestedIndex:index,seed:row.content[0].text};
     }
   }
 }
}
const equal=(a,b)=>stableJson(a)===stableJson(b);
const check=(value,label)=>{if(!value)throw Error(label);};
const current=async()=>parseRichDocument(target(await d.snapshot()).document);
async function replaceContent(document,revision){
 await d.call({operationId:randomUUID(),revision,command:{kind:'block.content.set',uuid:id,document}});
 await expect.poll(async()=>equal(await current(),document),{message:'Exact expected canonical block document'}).toBe(true);
}
function part(title,edit=false){
 const safe=title.replace(/[.*+?^$${}()|[\]\\]/g,'\\$&');
 const name=new RegExp('^'+safe+'$','u');
 const titleNode=block.locator(edit?'[data-type="detailsSummary"]':'[data-rich-section-read]>summary').filter({hasText:name});
 const node=titleNode.locator(edit?'xpath=../..':'xpath=..');
 const wrap=edit?':scope > div > [data-type=detailsContent]':':scope > div';
 return {node,titleNode,toggle:node.locator(edit?':scope > button':':scope > summary > [data-rich-section-read-icon]'),
   body:node.locator(wrap).locator(':scope > p').first(),edit};
}
const isOpen=part=>part.node.evaluate((el,edit)=>edit?el.classList.contains('is-open'):el.open,part.edit);
async function openTo(title,value){
 const item=part(title);
 if(await isOpen(item)!==value)await item.toggle.click();
 await expect.poll(()=>isOpen(item)).toBe(value);
 await expect(block).toHaveClass(/rich-readonly/);
}
const freshPreferences=async()=>await profilePreference()??null;
let stage='startup';
try{
 await start();
 const base=await d.snapshot(),baseBlock=target(base);
 check(baseBlock?.content.startsWith('Блок с длинным названием'),'Wrong target block');
 const original=parseRichDocument(baseBlock.document),beforePreference=await freshPreferences();
 const suffix=randomUUID().slice(0,6),marker=' [проверка-'+suffix+']';
 let selected=findPlan(original),staged=original;
 const usedExisting=selected!==undefined;
 if(!selected){
   const names=['Проверка секций '+suffix,'Проверка открытой '+suffix,'Проверка закрытой '+suffix];
   const seed='Проверочный текст во вложенной секции';
   selected={names,parentIndex:original.content.length,nestedIndex:1,seed};
   staged=parseRichDocument({...original,content:[...original.content,section(names[0],false,[p('Внешняя секция'),
     section(names[1],false,[p(seed)],2),section(names[2],true,[p('Закрытая секция')],2)])]});
 }
 const {names,parentIndex,nestedIndex,seed}=selected;
 const editedCopy=structuredClone(staged);
 editedCopy.content[parentIndex].content[1].content[nestedIndex].content[1].content[0].content[0].text+=marker;
 // StarterKit appends an empty terminal paragraph when the edited document ends in details.
 if(editedCopy.content.at(-1)?.type==='details')editedCopy.content.push({type:'paragraph',content:[]});
 const edited=parseRichDocument(editedCopy),changedText=seed+marker;
 const stagedRevision=base.revision+Number(!usedExisting);
 const allowedFingerprints=[original,staged,edited].map(value=>sectionDocumentFingerprint(stableJson(value)));
 cleanup=async()=>{
   await leave();
   const before=await d.snapshot(),document=parseRichDocument(target(before).document);
   if(!equal(document,original)){
     check(equal(stable(before),stable(base)),'Surrounding graph changed, refused cleanup');
     check(equal(document,edited)&&before.revision===stagedRevision+1 ||
       !usedExisting&&equal(document,staged)&&before.revision===stagedRevision,'Unexpected target revision or content, refused cleanup');
     await replaceContent(original,before.revision);
     check((await d.snapshot()).revision===before.revision+1,'Unexpected revision during restoration');
   }
   const restored=await d.snapshot();
   check(equal(stable(restored),stable(base))&&equal(parseRichDocument(target(restored).document),original)
     &&target(restored).content===baseBlock.content,'Original content or surrounding graph was not restored');
   const preference=await freshPreferences();
   if(!equal(preference,beforePreference)){
     check(preference!==null&&(!beforePreference||beforePreference.key===preference.key)
       &&allowedFingerprints.includes(JSON.parse(preference.raw).fingerprint),'Unexpected profile preference, refused to overwrite it');
     await page.evaluate(({preference,beforePreference})=>{
       if(localStorage.getItem(preference.key)!==preference.raw)throw Error('Profile preference changed');
       if(beforePreference===null)localStorage.removeItem(preference.key);
       else localStorage.setItem(preference.key,beforePreference.raw);
     },{preference,beforePreference});
   }
   check(equal(await freshPreferences(),beforePreference),'Original preference was not restored');
   await d.go(url);await full();
   check(equal(parseRichDocument(target(await d.snapshot()).document),original),'Reload did not show the restored document');
   return true;
 };
 stage='set up nested sections';
 if(!usedExisting){
   await replaceContent(staged,base.revision);
   await d.go(url);await full();
 }
 check((await d.snapshot()).revision===stagedRevision,'Unexpected setup revision');
 for(let i=0;i<names.length;i++)await openTo(names[i],openStates[i]);
 const states=async edit=>await Promise.all(names.map(name=>isOpen(part(name,edit))));
 await expect.poll(()=>states(false)).toEqual(openStates);
 check((await d.snapshot()).revision===stagedRevision,'Disclosure changed the graph revision');
 stage='edit nested text through the UI';
 await part(names[1]).body.click();
 await expect(editor).toBeVisible();
 await expect.poll(()=>states(true)).toEqual(openStates);
 const editBody=part(names[1],true).body;
 await expect(editBody).toHaveText(seed);
 await editBody.click();
 await page.keyboard.press('End');
 await expect.poll(()=>editBody.evaluate((el,length)=>{
   const s=document.getSelection();return !!s?.anchorNode&&el.contains(s.anchorNode)&&s.anchorOffset===length;
 },seed.length),{message:'Caret at end of the nested paragraph'}).toBe(true);
 await page.keyboard.insertText(marker);
 await expect(editBody).toHaveText(changedText);
 await leave();await full();
 stage='confirm semantic save';
 await expect.poll(async()=>equal(await current(),edited),{message:'Only the expected nested body text changed'}).toBe(true);
 const committed=await d.snapshot();
 check(committed.revision===stagedRevision+1&&equal(stable(committed),stable(base)),'Unexpected save revision or surrounding graph changes');
 const beforeRestart=await states(false);
 const preferenceAfterSave=await freshPreferences();
 check(preferenceAfterSave&&JSON.parse(preferenceAfterSave.raw).fingerprint===sectionDocumentFingerprint(stableJson(edited)),
   'Disclosure fingerprint did not match the saved canonical document');
 stage='restart and read persisted content';
 await restart();
 const reopened=await d.snapshot();
 check(durable(reopened)===durable(committed),'Durable graph content changed on restart');
 const afterRestart=await states(false);
 const textVisible=await part(names[1]).body.isVisible();
 const closedBodyHidden=!(await part(names[2]).body.isVisible());
 check(equal(await current(),edited),'Nested text was not saved');
 check(equal(beforeRestart,openStates),'Disclosure changed immediately after saving the edit');
 check(equal(afterRestart,openStates),'Disclosure was not restored after restart');
 check(textVisible&&closedBodyHidden,'Nested visibility did not match saved disclosure');
 await expect(part(names[1]).body).toHaveText(changedText);
 result={workingProfile:true,day,existingNestedUsed:usedExisting,textSaved:true,beforeRestart,afterRestart,closedBodyHidden,preferenceMatchedSavedDocument:true};
} catch(error){
 console.log(JSON.stringify({stage,verification:'FAIL',message:String(error.message).split('\n')[0]}));
 process.exitCode=1;
} finally{
 try{
   if(cleanup&&!app)await start();
   const restored=cleanup?await cleanup():false;
   if(result){check(restored,'Cleanup not verified');console.log(JSON.stringify({...result,originalContentAndPreferenceRestored:true}));}
   else if(restored)console.log('Исходное содержимое и настройки раскрытия восстановлены');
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
