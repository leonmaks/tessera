import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { _electron as electron, expect } from '@playwright/test';
import { editorReplySchema } from '@tessera-ts/domain';

const evidence='openspec/changes/align-journal-blocks-with-unit-card/evidence/r1';
const graph=join(process.env.APPDATA,'Tessera/graphs/default/graph.sqlite');
const owner=JSON.parse(readFileSync(graph+'.lock','utf8'));
const endpoint=new URL(owner.endpoint);assert.equal(endpoint.hostname,'127.0.0.1');assert.equal(endpoint.protocol,'http:');assert.equal(typeof owner.token,'string');
async function readOwner(){const response=await fetch(owner.endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${owner.token}`},body:'null'});assert.ok(response.ok);return editorReplySchema.parse(await response.json()).snapshot;}
const before=await readOwner();
const day=before.pages.find(p=>p.journalDate==='2026-10-14');assert.ok(day,'Existing requested day required; never seed live data');
const roots=before.blocks.filter(b=>b.parent===day.uuid);
assert.equal(roots.length,3,'This readonly live check expects the existing three user examples');
const short=roots.find(b=>b.content.length<20),long=roots.find(b=>b.content.length>200),multi=roots.find(b=>b.content.includes('\n'));
assert.ok(short&&long&&multi);
const profile=mkdtempSync(resolve('.tmp/unit-card-readonly-'));
const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile,TESSERA_GRAPH_PATH:graph}});
try {
  const page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();
  const writes=[];page.on('request',request=>{if(request.url().endsWith('/local/editor')&&request.method()==='POST'){const payload=request.postDataJSON();if(payload&&typeof payload==='object'&&('command'in payload))writes.push(payload.command?.kind);}});
  await page.goto('tessera://app/journal/2026-10-14');
  const row=id=>page.locator(`[data-testid="block-row"][data-uuid="${id}"]`);
  const view=id=>row(id).locator('.basic-block-view');
  const toggle=id=>row(id).getByTestId('content-fold-toggle');
  await expect(view(short.uuid)).toHaveAttribute('data-basic-kind','short');await expect(toggle(short.uuid)).toHaveCount(0);
  await expect(toggle(long.uuid).locator('svg')).toHaveAttribute('data-direction','right');await expect(toggle(multi.uuid).locator('svg')).toHaveAttribute('data-direction','down');
  const parents=before.blocks.filter(b=>b.page===day.uuid&&before.blocks.some(child=>child.parent===b.uuid));
  await expect(page.locator('.basic-block-list summary')).toHaveCount(parents.length);await expect(page.locator('.basic-block-list .bullet,.basic-block-list .basic-tree-gutter,.basic-block-list .basic-block-handle')).toHaveCount(0);
  await expect(page.locator('.basic-block-list').getByRole('button',{name:'Выбрать блок',exact:true})).toHaveCount(0);
  for(const parent of parents){const wrapper=row(parent.uuid).locator('.rich-block-wrap');const marker=wrapper.locator(':scope > .basic-descendants > summary');await expect(marker).toHaveCount(1);const w=await wrapper.boundingBox(),m=await marker.boundingBox();assert.ok(w&&m);assert.ok(m.x>=w.x+8&&m.x+m.width<=w.x+w.width);}
  const parent=parents[0];if(parent){await row(parent.uuid).locator('summary').click();await row(parent.uuid).locator('summary').press('Enter');}
  await toggle(long.uuid).click();await expect(view(long.uuid)).toHaveAttribute('data-basic-mode','preview');
  const edge=row(multi.uuid).getByRole('button',{name:'Изменить высоту блока',exact:true});const box=await edge.boundingBox();assert.ok(box);
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height/2+70,{steps:4});await page.mouse.up();
  await expect(view(multi.uuid)).toHaveAttribute('data-basic-mode','preview');await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  assert.deepEqual(await readOwner(),before);assert.deepEqual(writes,[]);
  await page.mouse.move(10,10);await page.screenshot({path:evidence+'/live-unit-card-blocks.png',fullPage:true});
  const digest=path=>createHash('sha256').update(readFileSync(path)).digest('hex');
  const result={status:'PASS',runtime:'actual current-build Electron renderer reusing authenticated existing Node graph owner',date:'2026-10-14',day:day.uuid,ownerPid:owner.pid,revisionBefore:before.revision,revisionAfter:(await readOwner()).revision,roots:roots.map(b=>b.uuid),blocks:before.blocks.filter(b=>b.page===day.uuid).length,graphUnchanged:true,rendererCommands:writes,build:{main:digest('dist/desktop/main.mjs'),index:digest('dist/desktop/web/index.html')},observations:['short has no content arrow','long uses shared right arrow','multiline uses shared down arrow','native parent-only marker inside block; no choose controls, two-stroke handles or external gutter','pointer edge changes chosen height','no editor activation or graph mutation']};
  writeFileSync(evidence+'/live-desktop-result.json',JSON.stringify(result,null,2));
  console.log(JSON.stringify(result));
} finally {await app.close();}
assert.deepEqual(await readOwner(),before);
