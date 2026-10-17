import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {_electron as electron,expect} from '@playwright/test';
import {editorReplySchema} from '@tessera-ts/domain';
const evidence='openspec/changes/retain-journal-block-height-and-inline-disclosure/evidence';
const graph=join(process.env.APPDATA,'Tessera/graphs/default/graph.sqlite');
const owner=JSON.parse(readFileSync(graph+'.lock','utf8'));
const endpoint=new URL(owner.endpoint);assert.equal(endpoint.hostname,'127.0.0.1');assert.equal(endpoint.protocol,'http:');
async function snapshot(){const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${owner.token}`},body:'null'});assert.ok(r.ok);return editorReplySchema.parse(await r.json()).snapshot;}
const before=await snapshot(), day=before.pages.find(p=>p.journalDate==='2026-10-14');assert.ok(day);
const roots=before.blocks.filter(b=>b.parent===day.uuid);assert.ok(roots.length>=3);
const short=roots.find(b=>b.content.length<20),long=roots.find(b=>b.content.length>200),multi=roots.find(b=>b.content.includes('\n'));assert.ok(short&&long&&multi);
const profile=mkdtempSync(resolve('.tmp/journal-height-readonly-'));
const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile,TESSERA_GRAPH_PATH:graph}});
try{
 const page=await app.firstWindow();await expect(page.locator('.topbar')).toBeVisible();await page.goto('tessera://app/journal/2026-10-14');
 const row=id=>page.locator(`[data-testid="block-row"][data-uuid="${id}"]`),surface=id=>row(id).locator(`[data-block="${id}"]`),edge=id=>row(id).getByRole('button',{name:'Изменить высоту блока',exact:true});
 await expect(surface(short.uuid)).toBeVisible();await expect(row(short.uuid).locator('.basic-text-disclosure')).toHaveCount(0);
 await expect(row(long.uuid).locator('.basic-text-disclosure > summary')).toHaveAttribute('data-direction','right');
 await expect(page.locator('.basic-block-list .block-expand,.basic-block-list .content-fold-toggle,.basic-block-list .bullet')).toHaveCount(0);
 const b=await edge(multi.uuid).boundingBox();assert.ok(b);await page.mouse.move(b.x+b.width/2,b.y+4);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+100,{steps:4});await page.mouse.up();
 const chosen=(await surface(multi.uuid).boundingBox()).height;
 await surface(multi.uuid).click({position:{x:20,y:15}});await expect(row(multi.uuid).locator('[contenteditable=true]')).toBeVisible();await expect(edge(multi.uuid)).toHaveCount(1);assert.ok(Math.abs((await surface(multi.uuid).boundingBox()).height-chosen)<1);
 await edge(multi.uuid).dblclick();await edge(multi.uuid).dblclick();assert.ok(Math.abs((await surface(multi.uuid).boundingBox()).height-chosen)<1);
 await surface(multi.uuid).press('Control+Enter');await edge(multi.uuid).hover();
 await page.screenshot({path:evidence+'/live-journal-blocks.png',fullPage:true});
 assert.deepEqual(await snapshot(),before);
 const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
 writeFileSync(evidence+'/live-result.json',JSON.stringify({status:'PASS',date:'2026-10-14',revisionBefore:before.revision,revisionAfter:(await snapshot()).revision,graphUnchanged:true,roots:roots.map(b=>b.uuid),chosenHeight:chosen,build:{main:hash('dist/desktop/main.mjs'),index:hash('dist/desktop/web/index.html')},observations:['no legacy right buttons or choose handles','pale native inline overflow marker','resize edge present while editing','chosen height survives editing and double clicks','only temporary renderer profile changed; existing desktop left running']},null,2));
 console.log('PASS: actual day, current desktop build, graph unchanged');
}finally{await app.close();}
assert.deepEqual(await snapshot(),before);
