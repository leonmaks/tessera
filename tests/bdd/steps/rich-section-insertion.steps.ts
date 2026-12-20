import{Given,When,Then,After,AfterAll,type World}from'@cucumber/cucumber';import{expect,type Locator}from'@playwright/test';import{randomUUID}from'node:crypto';import{documentToPlainText,type EditorSnapshot}from'@tessera-ts/domain';import{openProjectJournalBdd,closeProjectJournalBdd,type ProjectJournalBdd}from'../../support/project-journal-ui.js';import{creationFixture,openCreationFixture,creationCaret,creationDocument,chooseNestedCreation,commitCreation,createdTitle,rejectCreationThenRetry,assertStaleCreation,inspectPendingCreationPreview,typeCreatedBlankRows,inspectCreatedBlankRows,type CreationOptions,type CreationFixture}from'../../support/rich-section-insertion.js';import{awaitSaved}from'../../support/save-state.js';
interface Subject{env:ProjectJournalBdd;f:CreationFixture;before:EditorSnapshot;offset?:number;other?:{id:string;options:CreationOptions;origin:number};next?:CreationFixture;navigationRow?:Locator;}
const subjects=new WeakMap<object,Subject>();const get=(w:object)=>{const s=subjects.get(w);if(!s)throw Error('Missing nested creation subject');return s;};
async function setUp(w:World,options:CreationOptions){const env=await openProjectJournalBdd();try{const f=await creationFixture(env.page,env.driver,options,true);subjects.set(w,{env,f,before:await f.d.snapshot()});}catch(error){await env.close();throw error;}}
Given('an editable section body at depth {int} with {word} and caret at {int}',async function(this:World,depth:number,row:string,offset:number){if(!['paragraph','heading','empty','breaks'].includes(row))throw Error('Unknown creation row');await setUp(this,{depth,offset,heading:row==='heading',empty:row==='empty',breaks:row==='breaks'});});
When('I use the existing block menu to create a nested section',async function(this:World){const {f}=get(this);await chooseNestedCreation(f);await f.editor.press('Control+Enter');await awaitSaved(f.page);});
Then('the exact split document and one semantic save are observed',async function(this:World){const{f,before}=get(this),after=await f.d.snapshot();expect(after.blocks.find(b=>b.uuid===f.id)!.document).toEqual(creationDocument(f.options,true));expect(after.revision).toBe(before.revision+1);expect(after.blocks.map(b=>b.uuid)).toEqual(before.blocks.map(b=>b.uuid));});
When('I move the caret to the owning section title',async function(this:World){const{f}=get(this);await creationCaret(f.parentSection.locator(':scope > div > [data-type=detailsSummary]'),2);});
Then('nested creation is unavailable and the original snapshot is unchanged',async function(this:World){const{f,before}=get(this);await expect(f.insert).toBeDisabled();await expect(f.insert).toHaveAttribute('title',/тел[ео]/);expect(await f.d.snapshot()).toEqual(before);});
Then('one shared undo restores the original nested document',async function(this:World){const{f}=get(this);await f.d.legacy({kind:'history.undo'});expect((await f.d.snapshot()).blocks.find(b=>b.uuid===f.id)!.document).toEqual(creationDocument(f.options));});
When('I move to offset {int} while the same editing menu is open',async function(this:World,offset:number){const s=get(this);await expect(s.f.insert).toBeVisible();await creationCaret(s.f.row,offset);await expect(s.f.insert).toBeVisible();s.offset=offset;});
Then('insertion splits at the latest caret, not the original position',async function(this:World){const{f,offset,before}=get(this);if(offset===undefined)throw Error('Missing latest caret');await chooseNestedCreation(f);await commitCreation(f,'',{...f.options,offset});expect((await f.d.snapshot()).revision).toBe(before.revision+1);});
Given('two editable blocks on the same page and the first menu open at offset 1',async function(this:World){
 const env=await openProjectJournalBdd(),{page,driver:d}=env;
 try{
  const parent=(await d.legacy({kind:'page.create',title:'Insertion passes '+randomUUID()})).focus!,path='/pages/'+parent;
  const first={depth:1,offset:1},second={depth:2,offset:7,heading:true};
  const seed=async(options:CreationOptions)=>{const document=creationDocument(options);return(await d.legacy({kind:'block.insert',parent,content:documentToPlainText(document),document})).focus!;};
  const id=await seed(first),otherId=await seed(second);await d.go(path);
  const f=await openCreationFixture(page,d,{id,parent,path},first);
  subjects.set(this,{env,f,before:await d.snapshot(),other:{id:otherId,options:second,origin:await page.evaluate(()=>performance.timeOrigin)}});
 }catch(error){await env.close();throw error;}
});
When('I end that pass and open the second menu at a different caret without reloading',async function(this:World){
 const s=get(this),{f,other}=s;if(!other)throw Error('Missing second block');
 await f.editor.press('Control+Enter');await expect(f.editor).toHaveCount(0);await expect(f.insert).toHaveCount(0);
 expect(await f.d.snapshot()).toEqual(s.before);
 s.next=await openCreationFixture(f.page,f.d,{id:other.id,parent:f.parent,path:f.path},other.options);
 expect(await f.page.evaluate(()=>performance.timeOrigin)).toBe(other.origin);
 await expect(f.editor).toHaveCount(0);await expect(f.insert).toHaveCount(0);
});
Then('insertion changes only the active block and uses its caret',async function(this:World){const{f,next,before}=get(this);if(!next)throw Error('Missing second pass');const baseline=await next.d.snapshot();await chooseNestedCreation(next);await commitCreation(next);const after=await f.d.snapshot();expect(after.revision).toBe(baseline.revision+1);expect(after.blocks.find(b=>b.uuid===f.id)).toEqual(before.blocks.find(b=>b.uuid===f.id));});
Given('a saved closed ancestor locally expanded over a marked heading',async function(this:World){await setUp(this,{depth:3,heading:true,localParent:true});});
When('I create a nested section from the menu with the keyboard',async function(this:World){await chooseNestedCreation(get(this).f,true);});
Then('the new title takes plain text and the ancestor stays locally open',async function(this:World){const{f}=get(this);await expect(f.sections.first().locator(':scope > button')).toHaveAttribute('aria-expanded','true');await expect(f.editor).toBeFocused();await f.page.keyboard.type('Created');await expect(createdTitle(f)).toHaveText('Created');await commitCreation(f,'Created');});
Then('a rejected creation is kept locally and an explicit retry persists it',async function(this:World){await rejectCreationThenRetry(get(this).f);});
Then('ending the pass while the creation save is pending shows an empty readable title and retains the draft',async function(this:World){await inspectPendingCreationPreview(get(this).f);});
Then('a concurrent content change prevents the nested draft from overwriting it',async function(this:World){await assertStaleCreation(get(this).f);});
When('I create a nested section and type a blank line in its {word}',async function(this:World,part:string){if(part!=='title'&&part!=='body')throw Error('Unknown created row');const s=get(this);await chooseNestedCreation(s.f);s.navigationRow=await typeCreatedBlankRows(s.f,part);});
Then('vertical arrows visit the blank line in both directions with stable font, size and caret height',async function(this:World){const{f,navigationRow}=get(this);if(!navigationRow)throw Error('Missing created row');await inspectCreatedBlankRows(f,navigationRow);});
After({tags:'@rich-section-insertion'},async function(this:World){await subjects.get(this)?.env.close();});AfterAll(async()=>{await closeProjectJournalBdd();});
