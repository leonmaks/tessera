import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Before, After, AfterAll, Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { Locator, ElectronApplication } from '@playwright/test';
import { createGraphDatabase } from '../../../packages/graph-db/src/index.js';
import { asUUID, plainTextToDocument, projectJournalRegistry } from '@tessera-ts/domain';
import type { EditorSnapshot } from '@tessera-ts/domain';
import { SESSION_KEY, decodeSession, encodeSession } from '../../../apps/web/src/session.js';
import type { SessionPayload } from '../../../apps/web/src/session.js';
import { openProjectJournalBdd, closeProjectJournalBdd, ProjectJournalDriver, D, id, object, objects, captureCommand, unavailableProjects, recoveryReload, projectContext } from '../../support/project-journal-ui.js';
import type { ProjectJournalBdd, EventSeed } from '../../support/project-journal-ui.js';

type World = { pj?: Scenario };
interface Scenario {
  number: number; h: ProjectJournalBdd; d: ProjectJournalDriver; before: EditorSnapshot; a: string; b: string; p: string; q: string; g: string; u: string;
  e?: EventSeed; other?: EventSeed; sentinel?: EventSeed; original?: EditorSnapshot; error?: unknown; result?: unknown; views: unknown[]; requests: Record<string, unknown>[];
  request?: Record<string, unknown>; editor?: Locator; draft?: { editor: Locator; body: string }; release?: () => void; held: boolean;
  session?: SessionPayload; oldGraph?: string; app?: ElectronApplication; address?: string; dom?: Awaited<ReturnType<Locator['elementHandle']>>; caret?: unknown;
  requestDocuments: { request: Record<string, unknown>; epoch?: string }[]; replayDocument?: string;
  positions?: { main: number; navigator: number }; beforeLate?: Awaited<ReturnType<typeof projectContext>>;
}
const ctx = (w: World) => { assert.ok(w.pj); return w.pj; };
const event = (s: Scenario) => { assert.ok(s.e); return s.e; };
const errorText = (s: Scenario) => String(s.error);
const featureTags = '@project-journals and not @runtime-carrier';
Before({ tags: featureTags, timeout: 60000 }, async function(this: World, { pickle }) {
  const match = /^PJ(\d+)/.exec(pickle.name); assert.ok(match);
  const h = await openProjectJournalBdd();
  const scenario: Scenario = { number: Number(match[1]), h, d: h.driver, before: await h.driver.snapshot(), a: '', b: '', p: '', q: '', g: '', u: '', views: [], requests: [], requestDocuments: [], held: false };
  if (scenario.number === 16) await h.page.addInitScript(() => {
    const epoch = crypto.randomUUID(); Object.assign(window, { __pjDocumentEpoch: epoch });
    const original = window.fetch.bind(window);
    window.fetch = (input, init) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.href);
      if (url.origin !== location.origin || url.pathname !== '/local/editor') return original(input, init);
      const headers = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      headers.set('X-PJ-Test-Document', epoch);
      return original(input, { ...init, headers });
    };
  });
  h.page.on('request', request => { try { const raw: unknown=request.postDataJSON();
    if(raw&&typeof raw==='object'&&'kind'in raw&&raw.kind==='workspace.command'&&'command'in raw&&object(raw.command).kind==='event.create') {
      const payload=object(raw);scenario.requests.push(payload);
      const epoch=request.headers()['x-pj-test-document'];scenario.requestDocuments.push({request:payload,...(epoch?{epoch}:{})});
    }
  } catch { /* requests without JSON are unrelated to capture */ } });
  this.pj = scenario;
});
After({ tags: featureTags, timeout: 60000 }, async function(this: World) {
  if (!this.pj) return; this.pj.release?.();
  if (this.pj.app) { try { await this.pj.app.evaluate(({ app }) => app.exit()); } catch { /* closed */ } }
  await this.pj.h.close();
});
AfterAll({ timeout: 60000 }, closeProjectJournalBdd);
async function open(s: Scenario, path = '/journal') { await s.d.go(path); }
async function projects(s: Scenario) { s.a = await s.d.project('A'); s.b = await s.d.project('B', 'initiative'); s.p = s.a; }
async function seed(s: Scenario, kind: 'note' | 'meeting' | 'task' = 'note', links: string[] = []) { s.e = await s.d.capture(kind, links); }
async function savedSession(s: Scenario, foreign = false, reverse = false) {
  const c = captureCommand(); s.e = c; s.request = await s.d.request(c);
  if (reverse) { await s.d.call(s.request); await s.d.legacy({ kind: 'history.undo' }); }
  s.session = { version: 1, pageId: null, collapsed: [], selected: [], maxBlock: null, scrollY: 0, focus: { uuid: c.body, offset: 5 },
    drafts: [{ uuid: c.body, document: plainTextToDocument('Незаменимый черновик!') }],
    pendingWorkspaceOperations: [{ ...s.request, ...(foreign ? { graphId: id() } : {}) }] };
}
async function hold(s: Scenario, commandKind: string, reject = false) {
  let release!: () => void; const gate = new Promise<void>(done => { release = done; }); s.release = release;
  await s.h.page.route('**/local/editor', async route => {
    const raw: unknown = route.request().postDataJSON();
    if (!s.held && raw && typeof raw === 'object' && 'command' in raw && object(raw.command).kind === commandKind) {
      s.held = true;
      if (reject) { await route.fulfill({ status: 409, contentType: 'application/json', body: JSON.stringify({ error: 'Injected save rejection' }) }); return; }
      await gate;
      if (route.request().failure()) return; // Deliberately replaced old document; never deliver its ACK.
    }
    await route.fallback();
  });
}
async function given(s: Scenario, args: string[]) {
  const n = s.number;
  if ([1,14,15,16,18,59,60].includes(n)) {
    await open(s); if ([16,59,60].includes(n)) await hold(s, 'event.create');
    if (n === 18) await hold(s, 'event.create', true);
    if (n === 59) await s.h.page.evaluate(() => { const original = Storage.prototype.setItem; Storage.prototype.setItem = function(k,v) { if (k === 'tessera.session.v1') throw new Error('quota'); original.call(this,k,v); }; });
    if (n === 15) s.draft = await s.d.quick();
    if (n === 60) { s.draft = await s.d.quick('note', 'Alpha beta'); await expect.poll(() => s.held).toBe(true); await s.draft.editor.press('Home'); await s.draft.editor.press('ArrowRight'); await s.draft.editor.press('ArrowRight'); await s.draft.editor.pressSequentially('!'); s.dom = await s.draft.editor.elementHandle(); s.caret = await caret(s); }
  } else if (n === 2) { s.g = await s.d.project('G', 'group'); }
  else if (n === 3) { s.p = await s.d.project('I', 'initiative'); await seed(s, 'note', [s.p]); await s.d.legacy({ kind: 'block.insert', parent: s.p, content: 'Описание инициативы' }); }
  else if (n === 4) { s.u = (await s.d.legacy({ kind: 'page.create', title: 'CRM' })).focus!; }
  else if ([5,6,43].includes(n)) { s.p = await s.d.project('P'); s.q = await s.d.project('Q', 'initiative', s.p); s.g = await s.d.project('G', 'group'); await seed(s, 'note', [s.p,s.q]); if(n===43) s.other=await s.d.capture('note',[s.q],'Только дочерний проект'); }
  else if ([7,13,37].includes(n)) { s.p = await s.d.project('P'); if(n !== 13) await seed(s,'note',[s.p]); await open(s, `/projects/${s.p}/journal`); if(n===13) await s.h.page.getByLabel('Дата новой записи',{exact:true}).fill(D); }
  else if (n === 8) { await projects(s); await seed(s, args[0] as 'note'|'meeting'|'task', [s.a,s.b]); }
  else if ([9,10,11,24,30,32,33,34,35,36,56].includes(n)) {
    await projects(s); await seed(s, n===24?'task':n===56||n===35||n===36?'note':'meeting', n===9||n===11?[s.a]:[s.a,s.b]);
    if(n===10) await s.d.legacy({kind:'block.content.set',uuid:event(s).minutesBody,document:plainTextToDocument('Решение встречи')});
    if([30,32,33,34].includes(n)) await open(s,`/projects/${s.a}/journal/${event(s).uuid}`);
    if(n===35) {
      s.other=await s.d.capture('note',[s.a],'A only'); s.sentinel=await s.d.capture('note',[s.b],'B only');
      await open(s,`/projects/${s.b}/journal`); await expect(s.d.row(s.sentinel.uuid)).toBeVisible();
      await s.d.follow(`/projects/${s.a}`); await s.d.follow(`/projects/${s.a}/journal`); await expect(s.d.row(s.other.uuid)).toBeVisible();
    }
    if(n===32) await hold(s,'block.content.set',true);
    if(n===33) await hold(s,'block.content.set');
    if(n===34) { s.request=await s.d.request({kind:'event.project.remove',uuid:event(s).uuid,projectUuid:s.a}); const c=await s.d.project('C'); await s.d.semantic({kind:'event.project.add',uuid:event(s).uuid,projectUuid:c}); }
  } else if (n===12) { s.g=await s.d.project('G','group'); await seed(s); s.u=args[0]==='group G'?s.g:id(); }
  else if (n===55) { await seed(s); await open(s,`/events/${event(s).uuid}`); }
  else if (n===17||n===57) { const c=captureCommand(); s.e=c; s.request=await s.d.request(c); await s.d.call(s.request); if(n===17) await s.h.restart(); }
  else if(n===19) { s.e={...captureCommand('meeting'),displayTitle:'Planning'} as EventSeed; s.other={...captureCommand('meeting'),displayTitle:'Planning'} as EventSeed; }
  else if(n===51||n===52) { await savedSession(s,n===51,n===52); }
  else if(n===20) { await seed(s); }
  else if(n===21) { await seed(s); await s.d.semantic({kind:'event.metadata',uuid:event(s).uuid,localTime:'10:30'}); }
  else if(n===22||n===23||n===25) { await projects(s); await seed(s,'task',[s.a,s.b]); await s.d.semantic({kind:'event.task-set',uuid:event(s).uuid,scheduled:n===22?'2031-03-21':D,deadline:n===22?'2031-03-25':D,...(n===25?{repeat:'daily'}:{})}); }
  else if(n===26||n===27||n===28) {
    const day=await s.d.legacy({kind:'journal.open',date:D}); s.p=day.focus!;
    if(n!==27) { s.u=(await s.d.legacy({kind:'block.insert',parent:s.p,content:'Первый блок'})).focus!; s.q=(await s.d.legacy({kind:'block.insert',parent:n===28?s.u:s.p,content:'Второй блок'})).focus!; }
    if(n!==28) await seed(s);
    if(n===27) await open(s,`/journal/${D}`);
  } else if(n===29) { await seed(s,'meeting'); await s.d.legacy({kind:'block.content.set',uuid:event(s).body,document:plainTextToDocument('Заметки\nХвост заметок')}); for(const root of [event(s).notesRoot,event(s).minutesRoot!]) await s.d.legacy({kind:'block.insert',parent:root,content:'Дополнительный блок'}); await open(s,`/events/${event(s).uuid}`); }
  else if(n===31) { await seed(s,'meeting'); s.u=(await s.d.legacy({kind:'page.create',title:'Участник'})).focus!; await open(s,`/events/${event(s).uuid}`); }
  else if(n===48) { await seed(s); await open(s,`/events/${event(s).uuid}`); }
  else if(n===49) { await seed(s); s.other=await s.d.capture(); }
  else if(n===58) { s.p=await s.d.project('P'); await seed(s,'note',[s.p]); await open(s,`/projects/${s.p}/journal`); await expect(s.d.row(event(s).uuid)).toBeVisible(); }
  else if(n===38) { s.p=await s.d.project('P'); await seed(s); }
  else if(n===39) { s.p=await s.d.project('P'); await seed(s,'note',[s.p]); await open(s,`/events/${event(s).uuid}`); await s.d.follow(`/projects/${s.p}/journal`); await s.d.follow(`/projects/${s.p}/journal/${event(s).uuid}`); }
  else if(n===40) {
    s.p=await s.d.project('P'); s.q=await s.d.project('Q','initiative',s.p);
    for(let i=0;i<36;i++){await s.d.project(`Tree ${i}`,'project',s.p);await s.d.capture('meeting',[s.p],`Row ${i}`);}
    s.other=await s.d.capture('note',[s.p],'Excluded by restored meeting filter');
    await open(s,`/projects/${s.p}/journal`);
    const expand=s.h.page.getByRole('button',{name:'Развернуть P',exact:true}); if(await expand.count()) await expand.click();
    await expect(s.h.page.locator(`.project-tree [data-project="${s.q}"]`)).toBeVisible();
    await s.h.page.getByRole('combobox',{name:'Виды событий',exact:true}).selectOption('meeting');
    await s.h.page.getByLabel('С даты',{exact:true}).fill(D);await s.h.page.getByLabel('По дату',{exact:true}).fill(D);
    await expect(s.h.page.locator('main [data-event-row]')).toHaveCount(36);
    s.positions=await s.h.page.evaluate(()=>{const main=document.querySelector('main')!;const navigator=document.querySelector('.sidebar')!;main.scrollTop=300;navigator.scrollTop=220;main.dispatchEvent(new Event('scroll'));navigator.dispatchEvent(new Event('scroll'));return{main:main.scrollTop,navigator:navigator.scrollTop};});
    assert.ok(s.positions.main>100&&s.positions.navigator>100,'Given must really overflow both independent panes');
    await s.d.follow('/knowledge'); await s.d.follow(`/projects/${s.p}/journal`);
    await assertProjectPreferences(s); await s.h.page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));
  }
  else if(n===41||n===54) {
    await s.h.pause(); const graph=createGraphDatabase({path:s.h.path,uuid:{next:id},clock:{now:()=>1}}); const uuid=n===41?projectJournalRegistry.group:asUUID(id());
    await graph.transact({operationId:id(),source:'editor',assertions:[{kind:'entity.create',uuid},{kind:'fact.set',entity:uuid,attribute:n===41?':class/name':':workspace/identity-version',value:n===41?'Wrong schema':1}]});
    s.result=await graph.scan(['*']); await graph.close();
    if(n===41) await s.h.restart();
  } else if(n===42) { await projects(s); await seed(s,'note',[s.a]); await s.d.semantic({kind:'event.project.add',uuid:event(s).uuid,projectUuid:s.b}); await s.d.legacy({kind:'block.content.set',uuid:event(s).body,document:plainTextToDocument('Последний текст')}); }
  else if(n===44) { await open(s); await s.h.page.getByLabel('Дата новой записи',{exact:true}).fill('2031-04-12'); }
  else if(n===45) { s.u=id(); }
  else if(n===53) { s.oldGraph=(await s.d.identity()).graphId; s.u=(await s.d.legacy({kind:'page.create',title:'Старая страница'})).focus!; await s.h.restart(); }
  else if(n===46||n===47) { await projects(s); await seed(s,n===47?'meeting':'note',[s.a,s.b]); if(n===47) await s.d.legacy({kind:'block.content.set',uuid:event(s).minutesBody,document:plainTextToDocument('Протокол')}); }
  else if(n===50) { await unavailableProjects(s.h.page); await open(s); }
  else throw new Error(`Unbound GIVEN PJ${n}`);
  if(n!==54) { s.before=await s.d.snapshot(); s.oldGraph??=(await s.d.identity()).graphId; } s.original=s.before;
}
async function caret(s: Scenario) { return s.h.page.evaluate(()=>({offset:getSelection()?.anchorOffset,text:document.querySelector('[contenteditable="true"]')?.textContent,url:location.href})); }
async function attempt(s:Scenario, action:()=>Promise<unknown>) { try{s.result=await action();}catch(e){s.error=e;} }
async function assertProjectPreferences(s:Scenario) {
  const page=s.h.page; await expect(page.getByRole('combobox',{name:'Виды событий',exact:true})).toHaveValue('meeting');
  await expect(page.getByLabel('С даты',{exact:true})).toHaveValue(D);await expect(page.getByLabel('По дату',{exact:true})).toHaveValue(D);
  await expect(page.locator(`.project-tree [data-project="${s.q}"]`)).toBeVisible();
  await expect(page.getByRole('button',{name:'Свернуть P',exact:true})).toHaveAttribute('aria-expanded','true');
  await expect.poll(()=>page.locator('main').evaluate(node=>node.scrollTop)).toBe(s.positions!.main);
  await expect.poll(()=>page.locator('.sidebar').evaluate(node=>node.scrollTop)).toBe(s.positions!.navigator);
  await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
}
async function when(s:Scenario,args:string[]) {
  const d=s.d; const page=s.h.page; const n=s.number;
  if(n===1) { await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Проекты',exact:true}).click(); s.result=await d.query('workspace.projects.tree'); }
  else if(n===2) { s.p=await d.project('I','initiative',s.g); }
  else if(n===3) await d.semantic({kind:'project.promote',uuid:s.p});
  else if(n===4) await attempt(s,()=>d.semantic({kind:'project.create',uuid:id(),name:'CRM',nodeKind:'project'}));
  else if(n===5) await d.semantic({kind:'project.move',uuid:s.p,parent:s.g});
  else if(n===6) await attempt(s,()=>d.semantic({kind:'project.move',uuid:s.p,parent:s.q}));
  else if(n===7) { for(let i=0;i<3;i++){await d.go(`/projects/${s.p}/journal`); await expect(d.row(event(s).uuid)).toBeVisible();} }
  else if(n===8||n===36) {
    for(const path of [`/events/${event(s).uuid}`,`/projects/${s.a}/journal/${event(s).uuid}`,`/projects/${s.b}/journal/${event(s).uuid}`,`/pages/${event(s).uuid}`]) { await d.go(path); await expect(d.body(event(s).body)).toHaveText('Общие заметки'); s.views.push(await d.snapshot()); }
    if(n===36) {
      await open(s);await page.getByRole('combobox',{name:'Виды событий',exact:true}).selectOption('note');await page.getByLabel('С даты',{exact:true}).fill(D);await page.getByLabel('По дату',{exact:true}).fill(D);
      await expect(d.row(event(s).uuid)).toHaveCount(1);await page.getByRole('checkbox',{name:'Без проекта',exact:true}).check();await expect(d.row(event(s).uuid)).toHaveCount(0);
      await page.getByRole('checkbox',{name:'Без проекта',exact:true}).uncheck();await expect(d.row(event(s).uuid)).toHaveCount(1);
      for(const project of [s.a,s.b]){await d.go(`/projects/${project}/journal`);await page.getByRole('combobox',{name:'Виды событий',exact:true}).selectOption('note');await page.getByLabel('С даты',{exact:true}).fill(D);await page.getByLabel('По дату',{exact:true}).fill(D);await expect(d.row(event(s).uuid)).toHaveCount(1);s.views.push(await d.snapshot());}
    }
  }
  else if(n===9) { await d.semantic({kind:'event.project.add',uuid:event(s).uuid,projectUuid:s.b}); s.original=await d.snapshot(); await d.semantic({kind:'event.project.add',uuid:event(s).uuid,projectUuid:s.b}); }
  else if(n===10||n===11) await d.semantic({kind:'event.project.remove',uuid:event(s).uuid,projectUuid:s.a});
  else if(n===12) await attempt(s,()=>d.semantic({kind:'event.project.add',uuid:event(s).uuid,projectUuid:s.u}));
  else if(n===55) { await page.getByRole('textbox',{name:'Название новой темы',exact:true}).fill('New Topic'); await page.getByRole('button',{name:'Создать и связать',exact:true}).click(); await expect.poll(async()=> (await d.event(event(s).uuid)).projects.length).toBe(1); }
  else if(n===13||n===14||n===16||n===18||n===59||n===44) {
    if(n!==44) { const date=page.getByLabel('Дата новой записи',{exact:true}); await expect(date).toBeVisible(); await date.fill(D); }
    s.draft=await d.quick(n===13?'meeting':n===44?'task':'note',n===16?'Полный текст!':'Последняя мысль');
    if([16,59].includes(n)) await expect.poll(()=>s.held).toBe(true);
    if(n===16){
      await page.evaluate(()=>window.dispatchEvent(new Event('pagehide')));const raw=await page.evaluate(()=>localStorage.getItem('tessera.session.v1'));assert.ok(raw);s.session=decodeSession(JSON.parse(raw))!;
      const originalDocument=await page.evaluate(()=>Reflect.get(window,'__pjDocumentEpoch') as unknown);assert.equal(typeof originalDocument,'string');
      try { await recoveryReload(page); } finally { s.release?.(); }
      const currentDocument=await page.evaluate(()=>Reflect.get(window,'__pjDocumentEpoch') as unknown);assert.equal(typeof currentDocument,'string');assert.notEqual(currentDocument,originalDocument);s.replayDocument=currentDocument as string;
    }
    if([18,59].includes(n)) await expect(page.getByRole('alert')).toBeVisible();
    if(![18,59].includes(n)){const saved=await d.readyEvent(s.draft.body,n===16?'Полный текст!':'Последняя мысль'); s.e={...captureCommand(n===13?'meeting':n===44?'task':'note'),uuid:saved.uuid,body:saved.body};}
  } else if(n===15) await page.getByRole('button',{name:'Закрыть запись',exact:true}).click();
  else if(n===17) { s.result=await d.call(s.request); s.original=await d.snapshot(); await d.legacy({kind:'block.content.set',uuid:event(s).body,document:plainTextToDocument('Новый черновик!')}); }
  else if(n===19) { await d.semantic(event(s)); await d.semantic(s.other!); }
  else if(n===51||n===52) { await page.addInitScript(({key,value})=>localStorage.setItem(key,value),{key:SESSION_KEY,value:encodeSession(s.session!)}); await open(s); await expect(page.getByRole('region',{name:'Восстановление черновиков'})).toContainText('Незаменимый черновик!'); }
  else if(n===57) await attempt(s,()=>d.call({...s.request,command:{...object(s.request!.command),uuid:id()}}));
  else if(n===20) { await attempt(s,()=>d.semantic({kind:'event.metadata',uuid:event(s).uuid,recordingDate:'2031-02-29'})); await assert.rejects(()=>d.semantic({...captureCommand(),recordingDate:undefined})); }
  else if(n===21) {
    await open(s);await expect(page.locator(`main [data-event-date="${D}"]`)).toContainText(D);
    await page.getByRole('button',{name:'Ещё',exact:true}).click();await page.getByRole('menuitem',{name:'Настройки',exact:true}).click();
    await page.getByRole('combobox',{name:'Формат дат журнала',exact:true}).selectOption('DD.MM.YYYY');
    await open(s);await expect(page.locator(`main [data-event-date="${D}"]`)).toContainText('19.03.2031');
  }
  else if(n===56) { await d.semantic({kind:'event.metadata',uuid:event(s).uuid,recordingDate:'2031-03-20'}); }
  else if(n===22||n===23) { s.views=[await d.journal(),await d.journal({kind:'project',uuid:s.a}),await d.journal({kind:'project',uuid:s.b})]; }
  else if(n===24) { await open(s,`/projects/${s.b}/journal/${event(s).uuid}`); await page.getByRole('combobox',{name:'Состояние задачи',exact:true}).selectOption('Doing'); await expect.poll(async()=> (await d.event(event(s).uuid)).task?.status).toBe('Doing'); }
  else if(n===25) await d.semantic({kind:'event.task-complete',uuid:event(s).uuid});
  else if(n===26) await open(s,`/journal/${D}`);
  else if(n===27) { await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Проекты',exact:true}).click(); await expect(page).toHaveURL(/\/projects$/); }
  else if(n===28) { s.e=captureCommand(); await d.semantic({kind:'event.promote-block',uuid:event(s).uuid,root:s.u,notesRoot:event(s).notesRoot,recordingDate:D}); }
  else if(n===29) {
    const before=await d.snapshot();const e=event(s);const own=page.locator(`[data-testid="block-row"][data-uuid="${e.body}"]`).getByTestId('content-fold-toggle');
    await expect(own).toBeVisible();await own.click();await expect(d.body(e.body)).toHaveAttribute('data-content-folded','true');
    for(const [label,root] of [['Заметки',e.notesRoot],['Протокол',e.minutesRoot!]] as const){
      const openButton=page.getByRole('button',{name:`Развернуть поле ${label}`,exact:true});if(await openButton.count())await openButton.click();
      const children=before.blocks.filter(b=>b.parent===root);for(const child of children)await expect(d.body(child.uuid)).toBeVisible();
      const close=page.getByRole('button',{name:`Свернуть поле ${label}`,exact:true});await expect(close).toHaveAttribute('aria-expanded','true');await close.click();
      await expect(page.getByRole('button',{name:`Развернуть поле ${label}`,exact:true})).toHaveAttribute('aria-expanded','false');for(const child of children)await expect(d.body(child.uuid)).not.toBeVisible();
      await page.getByRole('button',{name:`Развернуть поле ${label}`,exact:true}).click();for(const child of children)await expect(d.body(child.uuid)).toBeVisible();
    }
    await expect(d.body(e.body)).toHaveAttribute('data-content-folded','true');assert.deepEqual(await d.snapshot(),before);
  }
  else if(n===30) { await open(s,`/projects/${s.b}/journal/${event(s).uuid}`); await page.getByRole('button',{name:'Развернуть поле Протокол',exact:true}).click(); await d.save(event(s).minutesBody!,'Один протокол'); for(const path of [`/projects/${s.a}/journal/${event(s).uuid}`,`/events/${event(s).uuid}`]) {await d.go(path); const button=page.getByRole('button',{name:'Развернуть поле Протокол',exact:true}); if(await button.count()) await button.click(); await expect(d.body(event(s).minutesBody!)).toHaveText('Один протокол');} }
  else if(n===31) { await page.getByRole('combobox',{name:'Добавить участника',exact:true}).selectOption(s.u); await expect.poll(async()=> (await d.event(event(s).uuid)).participants).toEqual([s.u]); await d.semantic({kind:'event.metadata',uuid:event(s).uuid,participants:[s.u,s.u]}); await d.legacy({kind:'page.rename',uuid:s.u,title:'Переименованный участник'}); await page.reload(); }
  else if(n===48) { const editor=await d.edit(event(s).body,''); await editor.press('Escape'); await expect.poll(async()=> (await d.snapshot()).blocks.some(b=>b.uuid===event(s).body)).toBe(false); }
  else if(n===32) { s.editor=await d.edit(event(s).body,'Несохранённый полный текст!'); await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Журнал',exact:true}).click(); await expect(page.getByRole('alert')).toContainText('Injected save rejection'); await expect(page).toHaveURL(new RegExp(`/projects/${s.a}/journal/${event(s).uuid}$`)); await expect(s.editor).toContainText('Несохранённый полный текст!'); await page.unroute('**/local/editor'); await ownerRoute(s); await page.getByRole('button',{name:'Повторить сохранение',exact:true}).click(); await expect(page).toHaveURL(/\/journal$/); }
  else if(n===33) { s.editor=await d.edit(event(s).body,'Ранний текст'); await s.editor.press('Control+Enter'); await expect.poll(()=>s.held).toBe(true); await s.editor.fill('Более новый текст!'); await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Журнал',exact:true}).click(); s.release?.(); await expect(page).toHaveURL(/\/journal$/); }
  else if(n===34) { await attempt(s,()=>d.call(s.request)); assert.match(errorText(s),/STALE/); s.original=await d.snapshot(); const request={...s.request,expectedRevision:(await d.snapshot()).revision}; await d.call(request); }
  else if(n===35) {
    let release!:()=>void;const gate=new Promise<void>(done=>release=done);let entered=false;
    const late=page.waitForResponse(response=>{try{const raw=object(response.request().postDataJSON()??{});return raw.kind==='query'&&raw.name==='workspace.journal'&&object(object(raw.input).scope).uuid===s.a;}catch{return false;}}).then(response=>({response}),(error:unknown)=>({error}));
    await page.route('**/local/editor',async route=>{const raw=object(route.request().postDataJSON()??{});if(raw.kind==='query'&&raw.name==='workspace.journal'&&object(object(raw.input).scope).uuid===s.a){entered=true;await gate;}await route.fallback();});s.release=release;
    await page.getByRole('combobox',{name:'Виды событий',exact:true}).selectOption('note');await expect.poll(()=>entered).toBe(true);
    await d.follow(`/projects/${s.b}/journal`);s.beforeLate=await projectContext(page,s.b,(await d.identity()).graphId);
    await expect(page.locator(`.sidebar [data-project-scope="${s.b}"] [data-event-reference="${s.sentinel!.uuid}"]`)).toBeVisible();
    await expect(page.locator(`.sidebar [data-project-scope="${s.b}"] [data-event-reference="${s.other!.uuid}"]`)).toHaveCount(0);
    await expect(d.row(s.sentinel!.uuid)).toBeVisible();await expect(d.row(s.other!.uuid)).toHaveCount(0);release();
    const delivered=await late;if('error'in delivered)throw delivered.error;await delivered.response.finished();await page.evaluate(()=>new Promise<void>(done=>requestAnimationFrame(()=>done())));
  }
  else if(n===49) { s.views=[await d.journal(),await d.journal()]; await attempt(s,()=>d.journal({kind:'all'},{limit:1})); }
  else if(n===58) { await page.route('**/local/editor',async route=>{const raw=object(route.request().postDataJSON()??{}); if(raw.kind==='query'&&raw.name==='workspace.journal'){await route.fulfill({contentType:'application/json',body:JSON.stringify({protocolVersion:99,graphId:'bad',scope:{kind:'broken'}})});}else await route.fallback();}); await page.getByRole('combobox',{name:'Виды событий',exact:true}).selectOption('note'); await expect(page.getByRole('alert')).toBeVisible(); }
  else if(n===37) { const path=args[0]!.replaceAll('/P',`/${s.p}`).replaceAll('/E',`/${event(s).uuid}`); if(args[1]==='desktop'){const desktop=await s.h.desktop();s.app=desktop.app;s.d=desktop.driver;} s.address=path;await s.d.go(path);await s.d.page.reload(); }
  else if(n===38) await open(s,`/projects/${s.p}/journal/${event(s).uuid}`);
  else if(n===39) { await page.goBack(); await expect(page).toHaveURL(new RegExp(`/projects/${s.p}/journal$`)); await page.goForward(); await expect(page).toHaveURL(new RegExp(`/projects/${s.p}/journal/${event(s).uuid}$`)); await page.reload(); }
  else if(n===40) { await page.reload();await assertProjectPreferences(s);await page.evaluate(()=>localStorage.setItem('tessera.project-journal-view.v1','malformed'));await page.reload();await expect(page.getByRole('combobox',{name:'Виды событий',exact:true})).toHaveValue('all');await expect(page.getByRole('button',{name:'Новая встреча',exact:true})).toBeVisible(); }
  else if(n===41) await attempt(s,()=>d.semantic({kind:'project.create',uuid:id(),name:'New Project',nodeKind:'project'}));
  else if(n===42) { await d.legacy({kind:'history.undo'}); assert.equal((await d.snapshot()).blocks.find(b=>b.uuid===event(s).body)?.content,'Общие заметки'); await d.legacy({kind:'history.undo'}); }
  else if(n===43) {
    await open(s,`/projects/${s.p}/journal`);await page.getByLabel('С даты',{exact:true}).fill(D);await page.getByLabel('По дату',{exact:true}).fill(D);
    await expect(d.row(event(s).uuid)).toHaveCount(1);await expect(d.row(s.other!.uuid)).toHaveCount(0);
    const rollup=page.getByRole('checkbox',{name:'Включая вложенные проекты'});await rollup.check();await expect(d.row(event(s).uuid)).toHaveCount(1);await expect(d.row(s.other!.uuid)).toHaveCount(1);
    await rollup.uncheck();await expect(d.row(s.other!.uuid)).toHaveCount(0);await expect(d.row(event(s).uuid)).toHaveCount(1);await rollup.check();
  }
  else if(n===45) await open(s,`/events/${s.u}`);
  else if(n===53) { await s.h.restart(); await open(s,'/projects'); }
  else if(n===54) { await attempt(s,()=>s.h.restart()); await open(s,'/projects'); }
  else if(n===46) { const to=args[0]!.toLowerCase(); await d.semantic({kind:'event.promote',uuid:event(s).uuid,to,...(to==='meeting'?{minutesRoot:id(),minutesBody:id()}:{})}); }
  else if(n===47) await attempt(s,()=>d.semantic({kind:'event.promote',uuid:event(s).uuid,to:'task'}));
  else if(n===50) { await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Проекты',exact:true}).click(); }
  else if(n===60) s.release?.();
  else throw new Error(`Unbound WHEN PJ${n}`);
}
async function ownerRoute(s:Scenario) { await s.h.page.route('**/local/editor',async route=>{try{await route.fulfill({contentType:'application/json',body:JSON.stringify(await s.d.call(route.request().postDataJSON()))});}catch(error){await route.fulfill({status:400,contentType:'application/json',body:JSON.stringify({error:String(error)})});}}); }
async function unchanged(s:Scenario) { assert.deepEqual(await s.d.snapshot(),s.before); }
async function unchangedBodies(s:Scenario) { const ids=new Set(s.before.blocks.filter(b=>b.page===s.e?.uuid).map(b=>b.uuid)); assert.deepEqual((await s.d.snapshot()).blocks.filter(b=>ids.has(b.uuid)),s.before.blocks.filter(b=>ids.has(b.uuid))); }
async function then(s:Scenario,phrase:string) {
  const d=s.d; const page=d.page; const n=s.number;
  if(n===1) { const result=object(s.result); assert.deepEqual(result.nodes,[]); assert.equal(object(result.capabilities).createProject,true); await expect(page.getByRole('button',{name:'Создать проект',exact:true})).toBeVisible(); await unchanged(s); }
  else if(n===2) { const tree=await d.query('workspace.projects.tree'); assert.ok('nodes'in tree); assert.deepEqual(tree.nodes.find(node=>node.uuid===s.p),{uuid:s.p,nodeKind:'initiative',name:'I',parent:s.g,order:tree.nodes.find(node=>node.uuid===s.p)!.order}); assert.equal((await d.snapshot()).revision,s.before.revision+1); }
  else if(n===3) { const tree=await d.query('workspace.projects.tree'); assert.ok('nodes'in tree); assert.equal(tree.nodes.find(node=>node.uuid===s.p)?.nodeKind,'project'); assert.deepEqual((await d.event(event(s).uuid)).projects,[s.p]); await unchangedBodies(s); assert.deepEqual((await d.snapshot()).blocks.filter(b=>b.page===s.p),s.before.blocks.filter(b=>b.page===s.p)); }
  else if([4,6,12,20,41,47,57].includes(n)) { assert.ok(s.error); assert.match(errorText(s),n===4?/COLLISION/:n===6?/CYCLE/:n===12?/PROJECT|TARGET/:n===20?/DATE/:n===41?/SCHEMA/:n===57?/CONFLICT/:/PROMOTION|CONVERSION|NOTE/); await unchanged(s); }
  else if(n===5) { const tree=await d.query('workspace.projects.tree'); assert.ok('nodes'in tree); assert.equal(tree.nodes.find(node=>node.uuid===s.p)?.parent,s.g); assert.equal(tree.nodes.find(node=>node.uuid===s.q)?.parent,s.p); await unchangedBodies(s); assert.deepEqual((await d.event(event(s).uuid)).projects,[s.p,s.q].sort()); }
  else if(n===7||n===8||n===36) { await unchanged(s); const owned=s.before.blocks.filter(b=>b.page===event(s).uuid); assert.ok(owned.length>=2); for(const view of s.views){assert.deepEqual(object(view).blocks,s.before.blocks);} }
  else if(n===9) { assert.equal((await d.snapshot()).revision,s.original!.revision); for(const scope of [{kind:'all'},{kind:'project',uuid:s.a},{kind:'project',uuid:s.b}]) assert.equal((await d.journal(scope)).rows.filter(r=>r.eventUuid===event(s).uuid).length,1); }
  else if(n===10||n===11) { const info=await d.event(event(s).uuid); assert.deepEqual(info.projects,n===10?[s.b]:[]); assert.equal((await d.journal({kind:'project',uuid:s.a})).rows.length,0); assert.equal((await d.journal({kind:'all'},n===11?{withoutProject:true}:{})).rows.filter(r=>r.eventUuid===event(s).uuid).length,1); await unchangedBodies(s); }
  else if(n===55) { const info=await d.event(event(s).uuid); assert.equal(info.projects.length,1); const tree=await d.query('workspace.projects.tree'); assert.ok('nodes'in tree); assert.equal(tree.nodes.find(node=>node.uuid===info.projects[0])?.name,'New Topic'); assert.equal(tree.nodes.find(node=>node.uuid===info.projects[0])?.nodeKind,'initiative'); assert.equal((await d.snapshot()).revision,s.before.revision+1); await unchangedBodies(s); await expect(d.card(event(s).uuid)).toBeVisible(); }
  else if(n===13||n===14||n===16||n===44) {
    const e=event(s);const state=await d.snapshot();const canonical=state.pages.find(p=>p.uuid===e.uuid);assert.ok(canonical&&canonical.content.length>0);
    const text=n===16?'Полный текст!':'Последняя мысль';assert.equal(state.blocks.find(b=>b.uuid===e.body)?.content,text);
    const info=await d.event(e.uuid);assert.equal(info.recordingDate,n===44?'2031-04-12':D);assert.deepEqual(info.projects,n===13?[s.p]:[]);
    assert.equal(info.eventKind,n===13?'meeting':n===44?'task':'note');assert.equal(state.pages.length,s.before.pages.length+1);assert.equal(state.blocks.filter(b=>b.content===text).length,1);
    assert.equal(state.pages.filter(p=>p.uuid===e.uuid).length,1);assert.ok(info.fields.find(field=>field.role==='notes')?.children.includes(asUUID(e.body)));
    if(n===14)for(const withoutProject of [false,true])assert.equal((await d.journal({kind:'all'},{withoutProject})).rows.filter(row=>row.eventUuid===e.uuid).length,1);
    if(n===16){
      assert.ok(s.session?.pendingWorkspaceOperations?.length);assert.equal(s.session?.drafts[0]?.uuid,e.body);
      const persisted=object(s.session!.pendingWorkspaceOperations![0]);const initial=s.requests[0]!;assert.equal(initial.operationId,persisted.operationId);assert.equal(initial.graphId,persisted.graphId);assert.deepEqual(initial.command,persisted.command);
      const replay=s.requests.slice(1).find(request=>request.operationId===persisted.operationId);assert.ok(replay,'Reload must actually send the same frozen O');
      assert.ok(s.replayDocument);const recovered=s.requestDocuments.find(entry=>entry.epoch===s.replayDocument&&entry.request.operationId===persisted.operationId);
      assert.ok(recovered,'The replaced document must actually replay the frozen O');assert.equal(recovered.request.graphId,persisted.graphId);assert.deepEqual(recovered.request.command,persisted.command);
      assert.equal(replay.graphId,persisted.graphId);assert.deepEqual(replay.command,persisted.command);assert.equal(object(replay.command).uuid,e.uuid);assert.equal(object(replay.command).body,e.body);
      assert.equal('document'in object(persisted.command),false);assert.equal(JSON.stringify(s.session!.pendingWorkspaceOperations).includes(text),false);
    }
    if(n===44)assert.equal(state.pages.some(p=>p.journalDate==='2031-04-12'),false);
  }
  else if(n===15) await unchanged(s);
  else if(n===17) { assert.equal(object(s.result).outcome,'replayed'); assert.equal(object(s.result).revision,s.before.revision); assert.equal((await d.snapshot()).pages.filter(p=>p.uuid===event(s).uuid).length,1); assert.equal((await d.snapshot()).blocks.find(b=>b.uuid===event(s).body)?.content,'Новый черновик!'); }
  else if(n===18) { await unchanged(s); await expect(s.draft!.editor).toContainText('Последняя мысль'); assert.ok((await page.evaluate(()=>localStorage.getItem('tessera.session.v1')))?.includes('Последняя мысль')); }
  else if(n===19) { const a=await d.event(event(s).uuid),b=await d.event(s.other!.uuid); assert.equal(a.displayTitle,b.displayTitle); assert.notEqual(a.uuid,b.uuid); assert.notEqual(event(s).body,s.other!.body); assert.ok((await d.snapshot()).blocks.some(b=>b.uuid===s.other!.body)); }
  else if(n===51||n===52) { await unchanged(s); await expect(page.getByRole('region',{name:'Восстановление черновиков'})).toContainText('Незаменимый черновик!'); assert.equal((await d.snapshot()).pages.some(p=>p.uuid===event(s).uuid),false); }
  else if(n===59) { await expect(s.draft!.editor).toContainText('Последняя мысль'); await expect(page.getByRole('alert')).toContainText(/черновик|quota|хранилищ/i); await expect(page).toHaveURL(/\/journal$/); assert.notEqual(await page.getByRole('status').textContent(),'Сохранено'); }
  else if(n===21) { assert.equal((await d.event(event(s).uuid)).localTime,'10:30'); assert.equal((await d.event(event(s).uuid)).recordingDate,D);assert.equal((await d.identity()).graphId,s.oldGraph);await expect(page.locator(`main [data-event-date="${D}"]`)).toContainText('19.03.2031');await unchanged(s);await expect(page.locator('main')).toContainText('10:30'); }
  else if(n===56) { for(const scope of [{kind:'all'},{kind:'project',uuid:s.a},{kind:'project',uuid:s.b}]) assert.deepEqual((await d.journal(scope)).rows.map(r=>[r.eventUuid,r.date]),[[event(s).uuid,'2031-03-20']]); await unchangedBodies(s); }
  else if(n===22||n===23) { for(const frame of s.views) {const rows=objects(object(frame).rows); assert.deepEqual(rows.map(r=>[r.eventUuid,r.date,r.roles]),n===22?[[event(s).uuid,'2031-03-25',['Due']],[event(s).uuid,'2031-03-21',['Start']],[event(s).uuid,D,['Recorded']]]:[[event(s).uuid,D,['Recorded','Start','Due']]]);} await unchanged(s); }
  else if(n===24) { for(const scope of [{kind:'all'},{kind:'project',uuid:s.a},{kind:'project',uuid:s.b}]) assert.equal((await d.journal(scope)).rows[0]?.task?.status,'Doing'); assert.equal((await d.event(event(s).uuid)).task?.status,'Doing'); await unchangedBodies(s); }
  else if(n===25) {const info=await d.event(event(s).uuid); assert.equal(info.task?.status,'Todo'); assert.equal(info.task?.scheduled,'2031-03-20'); assert.equal(info.recordingDate,D); assert.equal((await d.snapshot()).revision,s.before.revision+1); await unchangedBodies(s); }
  else if(n===26) { await unchanged(s); await expect(d.body(s.u)).toHaveText('Первый блок'); await expect(d.body(s.q)).toHaveText('Второй блок'); await expect(d.row(event(s).uuid)).toBeVisible(); }
  else if(n===27) { assert.equal((await d.snapshot()).pages.some(p=>p.uuid===s.p),false); assert.equal((await d.journal()).rows[0]?.eventUuid,event(s).uuid); await unchangedBodies(s); }
  else if(n===28) {const after=await d.snapshot();for(const uuid of [s.u,s.q]){const old=s.before.blocks.find(b=>b.uuid===uuid)!;const now=after.blocks.find(b=>b.uuid===uuid)!;assert.equal(now.content,old.content);assert.deepEqual(now.document,old.document);assert.equal(now.page,event(s).uuid);assert.equal(now.parent,uuid===s.u?event(s).notesRoot:s.u);}assert.equal(after.revision,s.before.revision+1);}
  else if(n===29) await unchanged(s);
  else if(n===30) { assert.equal((await d.snapshot()).blocks.find(b=>b.uuid===event(s).minutesBody)?.content,'Один протокол'); assert.deepEqual((await d.snapshot()).blocks.map(b=>b.uuid),s.before.blocks.map(b=>b.uuid)); }
  else if(n===31) { assert.deepEqual((await d.event(event(s).uuid)).participants,[s.u]); await expect(page.locator('main')).toContainText('Переименованный участник'); assert.equal((await d.snapshot()).pages.filter(p=>p.uuid===s.u).length,1); }
  else if(n===48) {const state=await d.snapshot();assert.equal(state.blocks.some(b=>b.uuid===event(s).body),false);assert.ok(state.pages.some(p=>p.uuid===event(s).uuid));assert.ok(state.blocks.some(b=>b.uuid===event(s).notesRoot&&b.content.trim()));}
  else if(n===32||n===33) { assert.equal((await d.snapshot()).blocks.find(b=>b.uuid===event(s).body)?.content,n===32?'Несохранённый полный текст!':'Более новый текст!'); }
  else if(n===34) { assert.match(errorText(s),/STALE/); const links=(await d.event(event(s).uuid)).projects;assert.equal(links.includes(asUUID(s.a)),false);assert.equal(links.includes(asUUID(s.b)),true);assert.equal(links.length,2);await unchangedBodies(s); }
  else if(n===35) {
    await expect(page).toHaveURL(new RegExp(`/projects/${s.b}/journal$`));await expect(page.locator('main')).toContainText('B');await expect(d.row(event(s).uuid)).toBeVisible();
    assert.deepEqual(await projectContext(page,s.b,(await d.identity()).graphId),s.beforeLate);
    await expect(page.locator(`.sidebar [data-project-scope="${s.b}"] [data-event-reference="${s.sentinel!.uuid}"]`)).toBeVisible();await expect(page.locator(`.sidebar [data-project-scope="${s.b}"] [data-event-reference="${s.other!.uuid}"]`)).toHaveCount(0);
    await expect(d.row(s.sentinel!.uuid)).toBeVisible();await expect(d.row(s.other!.uuid)).toHaveCount(0);await unchanged(s);
  }
  else if(n===49) { assert.deepEqual(s.views[0],s.views[1]);assert.match(errorText(s),/LIMIT/); await unchanged(s); }
  else if(n===58) { await expect(d.row(event(s).uuid)).toBeVisible(); await expect(page.locator('main')).toContainText('P'); await unchanged(s); }
  else if(n===37 && phrase==='old ordinary-page and journal-day addresses must retain their behavior') { await d.go(`/pages/${event(s).uuid}`);await expect(d.body(event(s).body)).toHaveText('Общие заметки');const day=await d.legacy({kind:'journal.open',date:D});await d.go(`/journal/${D}`);assert.ok((await d.snapshot()).pages.some(p=>p.uuid===day.focus&&p.journalDate===D)); }
  else if(n===37) { await expect(page).toHaveURL(new RegExp(`${s.address}$`)); await expect(page.locator('main')).not.toContainText('Адрес не найден'); if(s.address===`/projects/${s.p}`) await expect(page.locator(`main [data-project-overview="${s.p}"]`)).toBeVisible(); else if(s.address===`/projects/${s.p}/journal`){await expect(page.locator(`main [data-project-journal="${s.p}"]`)).toBeVisible();await expect(d.row(event(s).uuid)).toBeVisible();}else{await expect(d.card(event(s).uuid)).toBeVisible();await expect(d.body(event(s).body)).toHaveText('Общие заметки');} }
  else if(n===38) { await expect(page.locator('.not-found')).toContainText('не связано');await expect(page.getByRole('link',{name:'Открыть событие',exact:true})).toHaveAttribute('href',`/events/${event(s).uuid}`);await unchanged(s); }
  else if(n===39) { await expect(page).toHaveURL(new RegExp(`/projects/${s.p}/journal/${event(s).uuid}$`));await expect(d.body(event(s).body)).toHaveText('Общие заметки');await unchanged(s); }
  else if(n===40) {await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);await expect(page.getByRole('combobox',{name:'Виды событий',exact:true})).toHaveValue('all');await expect(page.locator(`main [data-project-journal="${s.p}"]`)).toBeVisible();await expect(page.getByRole('button',{name:'Новая встреча',exact:true})).toBeVisible();assert.match(await page.getByLabel('С даты',{exact:true}).inputValue(),/^\d{4}-\d{2}-\d{2}$/);await unchanged(s); }
  else if(n===42) {assert.deepEqual((await d.event(event(s).uuid)).projects,[s.a]);assert.equal((await d.snapshot()).blocks.find(b=>b.uuid===event(s).body)?.content,'Общие заметки');}
  else if(n===43) {await expect(d.row(event(s).uuid)).toHaveCount(1);await expect(d.row(s.other!.uuid)).toHaveCount(1);await expect(page.getByRole('checkbox',{name:'Включая вложенные проекты'})).toBeChecked();assert.equal((await d.journal({kind:'project',uuid:s.p})).rows.length,1);assert.equal((await d.journal({kind:'project',uuid:s.p,includeDescendants:true})).rows.length,2);await unchanged(s);}
  else if(n===45) {await expect(page.locator('.not-found')).toBeVisible();await expect(page).toHaveURL(new RegExp(`/events/${s.u}$`));await unchanged(s);}
  else if(n===53) {assert.equal((await d.identity()).graphId,s.oldGraph);await expect(page.getByRole('button',{name:'Создать проект',exact:true})).toBeVisible();await unchanged(s);}
  else if(n===54) {assert.match(errorText(s),/IDENTITY/);await expect(page.getByRole('alert')).toContainText(/IDENTITY/);await s.h.pause();const graph=createGraphDatabase({path:s.h.path,uuid:{next:id},clock:{now:()=>1}});try{assert.deepEqual(await graph.scan(['*']),s.result);}finally{await graph.close();}}
  else if(n===46) {const info=await d.event(event(s).uuid);assert.notEqual(info.eventKind,'note');assert.deepEqual(info.projects,[s.a,s.b].sort());await unchangedBodies(s);assert.equal((await d.snapshot()).revision,s.before.revision+1);await open(s,`/events/${event(s).uuid}`);await expect(page.locator('main')).toContainText(info.eventKind==='meeting'?'Протокол':'Состояние');}
  else if(n===50) {await expect(page.locator('main')).toContainText('Раздел проектов пока недоступен');await expect(page.getByRole('button',{name:'Создать проект',exact:true})).toHaveCount(0);await unchanged(s);}
  else if(n===60) {await expect.poll(async()=> (await d.snapshot()).blocks.some(b=>b.uuid===s.draft!.body)).toBe(true);assert.equal(await s.draft!.editor.evaluate((node,old)=>node===old,s.dom),true);assert.deepEqual(await caret(s),s.caret);const saved=await d.readyEvent(s.draft!.body,'Al!pha beta');assert.equal((await d.snapshot()).pages.filter(p=>p.uuid===saved.uuid).length,1);}
  else throw new Error(`Unbound THEN PJ${n}: ${phrase}`);
}

// Literal phrases come from the immutable feature. Each binding performs a concrete Given,
// action and assertion against the real owner and browser; never a child test process or default PASS.
const source=readFileSync('tests/bdd/features/project-journals.feature','utf8');
let keyword='';const bindings=new Map<string,{kind:string;phrase:string}>();
for(const line of source.split(/\r?\n/)){const match=/^    (Given|When|Then|And) (.+)$/.exec(line);if(!match)continue;if(match[1]!=='And')keyword=match[1]!;bindings.set(keyword+':'+match[2],{kind:keyword,phrase:match[2]!});}
for(const {kind,phrase} of bindings.values()){
  const escaped=phrase.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/<[^>]+>/g,'(.*)');const pattern=new RegExp('^'+escaped+'$');
  const bind=kind==='Given'?Given:kind==='When'?When:Then;
  const invoke=async (world:World,args:string[])=>{const s=ctx(world);if(kind==='Given')await given(s,args);else if(kind==='When')await when(s,args);else await then(s,phrase);};
  const captures=(phrase.match(/<[^>]+>/g)??[]).length;
  if(captures===0)bind(pattern,{timeout:60000},async function(this:World){await invoke(this,[]);});
  else if(captures===1)bind(pattern,{timeout:60000},async function(this:World,first:string){await invoke(this,[first]);});
  else if(captures===2)bind(pattern,{timeout:60000},async function(this:World,first:string,second:string){await invoke(this,[first,second]);});
  else throw new Error(`Unsupported concrete step arity: ${phrase}`);
}
