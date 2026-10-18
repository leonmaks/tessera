import {expect,_electron as electron} from '@playwright/test';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {ProjectJournalDriver} from '../../../../tests/support/project-journal-ui.js';
const evidence='openspec/changes/replace-antd-meeting-time-picker/evidence',profile=mkdtempSync(join(tmpdir(),'tessera-native-time-smoke-'));
const app=await electron.launch({args:[resolve('dist/desktop/main.mjs')],env:{...process.env,TESSERA_USER_DATA:profile}});
try{
 const page=await app.firstWindow(),requests:string[]=[],errors:string[]=[];page.on('request',r=>requests.push(r.url()));page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\//,r=>r.abort());await expect(page.locator('.topbar')).toBeVisible();
 const d=new ProjectJournalDriver(page);const day=(await d.legacy({kind:'journal.open',date:'2026-10-14'})).focus!;
 const id=(await d.legacy({kind:'block.insert',parent:day,content:'Desktop: выбор времени без сети'})).focus!;
 await d.legacy({kind:'block.metadata.set',uuid:id,patch:{kind:'meeting'}});await d.go('tessera://app/journal/2026-10-14');
 const block=page.locator(`[data-testid=block-row][data-uuid="${id}"]`),summary=block.getByRole('button',{name:'Время встречи',exact:true});
 expect(requests.filter(s=>s.includes('/meeting-time-picker-'))).toHaveLength(0);await summary.click();const dialog=block.getByRole('dialog');await expect(dialog.locator('.tessera-time-fields')).toBeVisible();expect(requests.filter(s=>s.includes('/meeting-time-picker-'))).toHaveLength(1);
 await dialog.getByLabel('Время начала').fill('13:05');await dialog.getByLabel('Время завершения').fill('23:59');await dialog.getByRole('button',{name:'Готово'}).click();await expect(summary).toHaveText('13:05 — 23:59');
 await summary.click();await expect(dialog.locator('.tessera-time-fields')).toBeVisible();expect(requests.filter(s=>s.includes('/meeting-time-picker-'))).toHaveLength(1);await dialog.getByLabel('Время завершения').click();const popup=dialog.locator('.tessera-time-popup:visible');await expect(popup).toBeVisible();await popup.locator('[data-type=hour] [data-value="22"]').click();await popup.locator('[data-type=minute] [data-value="45"]').click();await expect(dialog.getByLabel('Время завершения')).toHaveValue('22:45');await page.screenshot({path:evidence+'/native-desktop.png',animations:'disabled'});await dialog.getByRole('button',{name:'Готово'}).click();
 await page.reload();await expect(summary).toHaveText('13:05 — 22:45');expect(errors).toEqual([]);expect(requests.filter(s=>/^https?:/.test(s))).toHaveLength(0);
 writeFileSync(evidence+'/desktop-smoke.json',JSON.stringify({status:'PASS',profile,checks:['Actual built Electron renderer on tessera://app','Initial journal requests no picker chunk; first open loads one local chunk; reopen reuses it','All HTTP/HTTPS requests blocked, no external request attempted','Canonical optional HH24 saved through worker and survives reload','Real popup screenshot; no renderer page errors'],requests:requests.filter(s=>s.includes('/meeting-time-picker-')),errors},null,2));console.log('DESKTOP_NATIVE_TIME_SMOKE: PASS');
}finally{await app.evaluate(({app})=>app.exit());}
