import { _electron as electron, expect } from '@playwright/test';
import {mkdirSync,mkdtempSync,writeFileSync} from 'node:fs';
import {resolve,join} from 'node:path';
const evidence=resolve('openspec/changes/refine-journal-appearance-and-sidebar-toggle/evidence');
mkdirSync('.tmp',{recursive:true});const profile=mkdtempSync(resolve('.tmp/inter-desktop-'));
const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});
try{
 const page=await app.firstWindow();await page.waitForURL('tessera://app/**');
 const send=command=>page.evaluate(async command=>{const before=await(await fetch('/local/editor',{method:'POST',headers:{'Content-Type':'application/json'},body:'null'})).json();if(command===null)return before;const response=await fetch('/local/editor',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operationId:crypto.randomUUID(),revision:before.snapshot.revision,command})});if(!response.ok)throw new Error(await response.text());return response.json();},command);
 const day=(await send({kind:'journal.open',date:'2026-10-14'})).focus;
 const content=[{type:'paragraph',content:[{type:'text',text:'Локальный Inter — обычная кириллица'}]},{type:'paragraph',content:[{type:'text',text:'Курсив и заметки',marks:[{type:'italic'}]}]}];
 const id=(await send({kind:'block.insert',parent:day,content:'Локальный Inter — обычная кириллица\nКурсив и заметки',document:{type:'doc',schema:1,content}})).focus;
 const responses=[];page.on('response',response=>{if(response.url().includes('.woff2'))responses.push({url:response.url(),status:response.status(),type:response.headers()['content-type']});});
 await page.goto('tessera://app/journal/2026-10-14');const block=page.locator(`[data-block="${id}"]`);await expect(block).toBeVisible();await block.click();await page.evaluate(()=>document.fonts.ready.then(()=>undefined));
 await expect(block).toHaveCSS('font-family','Inter');await expect(block).toHaveCSS('font-size','14px');
 const session=await page.context().newCDPSession(page);await session.send('DOM.enable');await session.send('CSS.enable');const {root}=await session.send('DOM.getDocument');const fonts=[];
 for(const suffix of ['p','em']){const {nodeId}=await session.send('DOM.querySelector',{nodeId:root.nodeId,selector:`[data-block="${id}"] ${suffix}`});const result=await session.send('CSS.getPlatformFontsForNode',{nodeId});expect(result.fonts.length).toBeGreaterThan(0);for(const font of result.fonts){expect(font.isCustomFont).toBe(true);expect(font.familyName).toMatch(/Inter/);}fonts.push({suffix,...result});}
 expect(responses.length).toBeGreaterThanOrEqual(2);for(const response of responses){expect(response.status).toBe(200);expect(response.type).toBe('font/woff2');expect(response.url.startsWith('tessera://app/')).toBe(true);}
 const notice=await page.evaluate(()=>fetch('/fonts/Inter-OFL.txt').then(r=>r.text()));expect(notice).toContain('SIL OPEN FONT LICENSE');
 const before=await send(null);await page.getByRole('separator').dblclick();await expect(page.locator('.sidebar')).toHaveClass(/closed/);await page.getByRole('separator').dblclick();await expect(page.locator('.sidebar')).not.toHaveClass(/closed/);expect(await send(null)).toEqual(before);
 await page.screenshot({path:join(evidence,'packaged-inter.png')});writeFileSync(join(evidence,'desktop-font-result.json'),JSON.stringify({status:'PASS',profile,fonts,responses,license:true,graphUnchanged:true},null,2));
 await session.detach();
}finally{await app.close();}
