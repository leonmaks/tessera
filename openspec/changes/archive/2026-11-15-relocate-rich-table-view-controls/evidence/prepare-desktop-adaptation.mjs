import{readFileSync,writeFileSync,mkdirSync,existsSync,copyFileSync}from'node:fs';import{dirname}from'node:path';import{createHash}from'node:crypto';
const ev='openspec/changes/relocate-rich-table-view-controls/evidence',hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex'),changes={};
const replaceOnce=(s,a,b)=>{if(s.split(a).length!==2)throw Error('Expected unique edit '+a);return s.replace(a,()=>b);};
for(const path of ['tests/desktop/rich-block-table-views.spec.ts','tests/desktop/rich-table-view-overlay.spec.ts']){
 let s=readFileSync(path,'utf8');const beforeSHA256=hash(path);
 if(path.endsWith('rich-block-table-views.spec.ts'))s=replaceOnce(s,"await page.reload();await expect(page.locator('.topbar')).toBeVisible();await expect(host().locator('tr').first().locator('th:visible')).toHaveCount(3);","await page.reload();await expect(page.locator('.topbar')).toBeVisible();if(surface==='journal')await page.locator(`[data-testid=block-row][data-uuid=\"${id}\"] .basic-text-disclosure > summary`).click();await expect(host().locator('tr').first().locator('th:visible')).toHaveCount(3);");
 else{
  s=replaceOnce(s,"import {createRichTable} from '@tessera-ts/domain';","import {createRichTable,type EditorSnapshot} from '@tessera-ts/domain';");
  s=replaceOnce(s,"const paragraph=(text:string)","const durable=({canUndo:_canUndo,canRedo:_canRedo,...graph}:EditorSnapshot)=>graph;\nconst paragraph=(text:string)");
  s=replaceOnce(s,"await host().locator('td p').first().click();","await host().locator('.rich-readonly > p').first().click();");
  s=replaceOnce(s,".selectOption('2');",".selectOption({value:'2'});");
  s=replaceOnce(s,"await expect(host().locator('tr').first().locator('th:visible')).toHaveCount(2);expect(await d.snapshot()).toEqual(before);","if(surface==='journal')await host().locator('.basic-text-disclosure > summary').click();await expect(host().locator('tr').first().locator('th:visible')).toHaveCount(2);const restarted=await d.snapshot();expect(durable(restarted)).toEqual(durable(before));expect(restarted.canUndo).toBe(false);expect(restarted.canRedo).toBe(false);");
  s=replaceOnce(s,"await page.keyboard.press('Escape');expect(await d.snapshot()).toEqual(before);","await page.keyboard.press('Escape');expect(await d.snapshot()).toEqual(restarted);");
  const end="await expect(host().locator('table')).toHaveCount(1);await expect(page.getByRole('dialog')).toHaveCount(0);expect(await d.snapshot()).toEqual(empty);";
  s=replaceOnce(s,end,"await expect(host().locator('table')).toHaveCount(1);await expect(page.getByRole('dialog')).toHaveCount(0);const emptyRestarted=await d.snapshot();expect(durable(emptyRestarted)).toEqual(durable(empty));expect(emptyRestarted.canUndo).toBe(false);expect(emptyRestarted.canRedo).toBe(false);");
 }
 const proposed=ev+'/desktop-adaptation-proposed/'+path;if(existsSync(proposed))throw Error('Never overwrite');mkdirSync(dirname(proposed),{recursive:true});writeFileSync(proposed,s);changes[path]={beforeSHA256,proposed,afterSHA256:hash(proposed)};
}
writeFileSync(ev+'/desktop-adaptation.json',JSON.stringify({productionChange:false,changes},null,2)+'\n');
const design='openspec/changes/relocate-rich-table-view-controls/design.md';const addition='\n\n## Bounded desktop fixture adaptation\n\nThe exact two desktop test adaptations, runtime-history boundary and unaffected prior-evidence qualification are defined in evidence/desktop-adaptation-plan.md and its fingerprinted proposed files. No production change or history persistence is introduced. A fresh bounded PRE and actual machine PRE precede these edits; all9 desktop identities and remaining acceptance checks must pass. Historical25-source qualifiers stay immutable; the new explicit qualifier admits only the reviewed two desktop test diffs.\n';writeFileSync(design,readFileSync(design,'utf8')+addition);
console.log(JSON.stringify(changes));
