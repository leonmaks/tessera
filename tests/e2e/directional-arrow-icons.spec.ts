import { expect, test, type Locator } from '@playwright/test';
import { ProjectJournalDriver } from '../support/project-journal-ui.js';
import { documentToPlainText, parseRichDocument } from '@tessera-ts/domain';
const path='M0 384.662V127.338c0-17.818 21.543-26.741 34.142-14.142l128.662 128.662c7.81 7.81 7.81 20.474 0 28.284L34.142 398.804C21.543 411.404 0 402.48 0 384.662z';
async function arrow(button:Locator,direction:string){
  const svg=button.locator('svg');await expect(svg).toHaveCount(1);await expect(svg).toHaveAttribute('data-direction',direction);
  await expect(svg).toHaveAttribute('viewBox','0 0 192 512');await expect(svg.locator('path')).toHaveCount(1);await expect(svg.locator('path')).toHaveAttribute('d',path);
  await expect(svg).toHaveAttribute('aria-hidden','true');await expect(svg).toHaveAttribute('fill','currentColor');return svg;
}
test('navigation and calendar buttons use one geometry without graph mutations',async({page})=>{
  const d=new ProjectJournalDriver(page);await d.go('/journal');const before=await d.snapshot();
  await arrow(page.getByRole('button',{name:'Назад',exact:true}),'left');await arrow(page.getByRole('button',{name:'Вперёд',exact:true}),'right');
  const previous=page.getByRole('button',{name:'Предыдущий месяц',exact:true});const next=page.getByRole('button',{name:'Следующий месяц',exact:true});
  await arrow(previous,'left');await arrow(next,'right');await previous.click();await next.click();expect(await d.snapshot()).toEqual(before);
});
test('project tree and universal fields rotate the same SVG with keyboard disclosure',async({page})=>{
  const d=new ProjectJournalDriver(page);const p=await d.project(`Arrow project ${crypto.randomUUID()}`);const e=await d.capture('meeting',[p]);const before=await d.snapshot();
  await d.go(`/projects/${p}/journal/${e.uuid}`);
  const tree=page.locator(`[data-project="${p}"] > .project-node > button`);const expanded=(await tree.getAttribute('aria-expanded'))==='true';
  const svg=await arrow(tree,expanded?'down':'right');await svg.evaluate(el=>el.setAttribute('data-arrow-probe','tree'));
  await tree.focus();await tree.press('Space');await arrow(tree,expanded?'right':'down');await expect(tree.locator('svg')).toHaveAttribute('data-arrow-probe','tree');
  const field=d.card(e.uuid).locator('button.field-heading').first();const open=(await field.getAttribute('aria-expanded'))==='true';
  const fieldSvg=await arrow(field,open?'down':'right');await fieldSvg.evaluate(el=>el.setAttribute('data-arrow-probe','field'));
  await field.focus();await field.press('Enter');await arrow(field,open?'right':'down');await expect(field.locator('svg')).toHaveAttribute('data-arrow-probe','field');
  await expect(page.locator(`#${await field.getAttribute('aria-controls')}`))[open?'toBeHidden':'toBeVisible']();expect(await d.snapshot()).toEqual(before);
});
test('block descendant and own-content disclosure retain their SVG and documents',async({page})=>{
  const d=new ProjectJournalDriver(page);const created=await d.legacy({kind:'page.create',title:`Arrow blocks ${crypto.randomUUID()}`});const owner=created.focus!;
  const document=parseRichDocument({type:'doc',schema:1,content:[{type:'paragraph',content:[{type:'text',text:'First'}]},{type:'paragraph',content:[{type:'text',text:'Second'}]}]});
  const inserted=await d.legacy({kind:'block.insert',parent:owner,content:documentToPlainText(document),document});const parent=inserted.focus!;
  const child=(await d.legacy({kind:'block.insert',parent,content:'Child'})).focus!;const before=await d.snapshot();await d.go(`/pages/${owner}`);
  const row=page.locator(`[data-testid="block-row"][data-uuid="${parent}"]`);const fold=row.locator('button.fold');await arrow(fold,'down');
  await fold.locator('svg').evaluate(el=>el.setAttribute('data-arrow-probe','block'));await fold.click();await arrow(fold,'right');await expect(fold.locator('svg')).toHaveAttribute('data-arrow-probe','block');await expect(d.body(child)).toHaveCount(0);await fold.click();await expect(d.body(child)).toBeVisible();
  await fold.click();const counter=row.locator('.child-count');await arrow(counter,'right');await expect(counter).toHaveText('1');await expect(counter).toHaveAccessibleName('1 ↳');await counter.click();await expect(d.body(child)).toBeVisible();expect(await d.snapshot()).toEqual(before);
  await fold.click();const initialViewport=page.viewportSize()!;await page.setViewportSize({width:400,height:850});const sidebar=page.getByRole('button',{name:'Показать/скрыть левый сайдбар',exact:true});if(await sidebar.getAttribute('aria-expanded')==='true')await sidebar.click();
  await arrow(counter,'right');await counter.click();await expect(d.body(child)).toBeVisible();expect(await d.snapshot()).toEqual(before);await page.setViewportSize(initialViewport);
  const content=row.getByTestId('content-fold-toggle');const compact=(await content.getAttribute('aria-expanded'))==='false';const svg=await arrow(content,compact?'down':'up');await svg.evaluate(el=>el.setAttribute('data-arrow-probe','content'));
  await content.click();await arrow(content,compact?'up':'down');await expect(content.locator('svg')).toHaveAttribute('data-arrow-probe','content');
  const expand=row.locator('.block-expand');await arrow(expand,'up');await expand.locator('svg').evaluate(el=>el.setAttribute('data-arrow-probe','expand'));
  await expand.click();await arrow(expand,'down');await expect(expand.locator('svg')).toHaveAttribute('data-arrow-probe','expand');await expand.click();
  await d.body(parent).click();await d.body(parent).press('Control+Shift+P');const toolbar=row.getByRole('toolbar');
  const maximize=toolbar.getByRole('button',{name:'Развернуть блок на весь экран',exact:true});await arrow(maximize,'up');await maximize.locator('svg').evaluate(el=>el.setAttribute('data-arrow-probe','max'));
  await maximize.click();const restore=toolbar.getByRole('button',{name:'Свернуть блок',exact:true});await arrow(restore,'down');await expect(restore.locator('svg')).toHaveAttribute('data-arrow-probe','max');await restore.click();await d.body(parent).press('Control+Enter');expect(await d.snapshot()).toEqual(before);
});
test('journal entry and expand-all rotate one arrow and retain legacy feed behavior',async({page})=>{
  const d=new ProjectJournalDriver(page);const day=await d.legacy({kind:'journal.open',date:'2032-02-03'});await d.legacy({kind:'block.insert',parent:day.focus!,content:'Arrow feed entry'});
  const before=await d.snapshot();await d.go('/journal');const entry=page.locator('.feed-entry').filter({has:page.locator('a[href="/journal/2032-02-03"]')});const button=entry.locator('.feed-fold');await arrow(button,'right');
  await button.locator('svg').evaluate(el=>el.setAttribute('data-arrow-probe','feed'));await button.click();await arrow(button,'down');await expect(button.locator('svg')).toHaveAttribute('data-arrow-probe','feed');await expect(entry.locator('.feed-blocks')).toContainText('Arrow feed entry');await button.click();
  const all=page.locator('.feed-toggle-all');await arrow(all,'down');await all.locator('svg').evaluate(el=>el.setAttribute('data-arrow-probe','all'));await all.click();await arrow(all,'up');await expect(all.locator('svg')).toHaveAttribute('data-arrow-probe','all');await expect(all).toHaveAccessibleName('Свернуть всё');await all.click();await arrow(all,'down');expect(await d.snapshot()).toEqual(before);
});
