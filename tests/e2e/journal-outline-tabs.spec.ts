import {expect,test,type Page} from '@playwright/test';
import type {EditorReply,EditorCommand} from '@tessera-ts/domain';
const read=async(page:Page)=>(await page.request.post('/local/editor',{data:null})).json() as Promise<EditorReply>;
async function seed(page:Page,date:string){
  await page.goto('/');
  const run=async(command:EditorCommand)=>{
    const response=await page.request.post('/local/editor',{data:{operationId:crypto.randomUUID(),revision:(await read(page)).snapshot.revision,command}});
    expect(response.ok()).toBe(true);
    return ((await response.json()) as EditorReply).focus!;
  };
  const day=await run({kind:'journal.open',date});
  const parent=await run({kind:'block.insert',parent:day,content:'Выставка'});
  const child=await run({kind:'block.insert',parent,content:'Маршрут'});
  const leaf=await run({kind:'block.insert',parent:child,content:'Свет в зале'});
  const sibling=await run({kind:'block.insert',parent,content:'Смета'});
  await page.goto('/journal/'+date);
  const row=(id:string)=>page.locator('[data-uuid="'+id+'"][data-testid=block-row]');
  return {parent:row(parent),child:row(child),leaf:row(leaf),sibling:row(sibling),childId:child};
}

test('bullet geometry matches measured Logseq sizes and keeps the guide aligned',async({page})=>{
  const {parent,child,leaf}=await seed(page,'2037-01-16');
  const guide=child.locator(':scope > .basic-level-guide');
  await expect(guide).toHaveCSS('border-left-width','2px');
  await expect(guide).toHaveCSS('border-left-color','rgb(236, 234, 232)');
  const before=await read(page);

  for(const row of [parent,leaf]){
    const dot=row.locator('.journal-bullet');
    const measure=()=>dot.evaluate(el=>{
      const button=getComputedStyle(el);
      const circle=getComputedStyle(el,'::after');
      const scale=circle.transform==='none'?1:new DOMMatrixReadOnly(circle.transform).a;
      const width=el.getBoundingClientRect().width;
      const inset=button.backgroundClip==='content-box'
        ? parseFloat(button.paddingLeft)+parseFloat(button.paddingRight)+parseFloat(button.borderLeftWidth)+parseFloat(button.borderRightWidth)
        : 0;
      return {dot:Math.round(parseFloat(circle.width)*scale*100)/100,halo:width-inset,hitWidth:width};
    });
    await page.mouse.move(0,0);
    await expect.poll(measure).toMatchObject({dot:6,hitWidth:16});
    const position=await dot.boundingBox();
    await dot.hover();
    await expect.poll(measure).toEqual({dot:7.2,halo:14,hitWidth:16});
    await expect(dot).toHaveCSS('background-color','rgb(222, 222, 222)');
    expect(await dot.boundingBox()).toEqual(position);
  }
  const bulletBox=(await parent.locator('.journal-bullet').boundingBox())!;
  const guideBox=(await guide.boundingBox())!;
  expect(bulletBox.x+bulletBox.width/2).toBeCloseTo(guideBox.x+guideBox.width/2,2);
  expect((await read(page)).snapshot.revision).toBe(before.snapshot.revision);
});

test('only the active ancestry follows the caret and disclosure is view-only',async({page})=>{
  const {parent,child,leaf,sibling}=await seed(page,'2037-01-17');
  const dot=parent.locator('.journal-bullet'),fold=parent.locator('.basic-descendants summary');
  await expect(dot).toBeVisible();
  const before=await read(page);
  await leaf.locator('[data-block]').click();
  await sibling.hover();
  await expect(page.locator('.journal-bullet[data-path=true]')).toHaveCount(3);
  await expect(sibling.locator('.journal-bullet')).not.toHaveAttribute('data-path','true');
  await expect(page.locator('.journal-path path')).toHaveCount(2);
  await expect(page.locator('[data-path-ancestor=true]')).toHaveCount(2);
  expect(await dot.evaluate(el=>getComputedStyle(el,'::before').height)).toBe('14px');
  await expect(parent.locator('.basic-resize-edge')).toHaveCSS('opacity','0');
  const first=page.locator('.journal-path path').first();
  await expect(first).toHaveCSS('stroke','rgb(16, 107, 163)');
  await expect(first).toHaveCSS('stroke-width','2px');
  await expect(first).toHaveAttribute('d',/a8 8 0 0 0 8 8/);
  await page.screenshot({path:test.info().outputPath('journal-path.png')});
  await expect(fold).toHaveCSS('opacity','0');
  await expect(leaf.locator('.basic-descendants')).toHaveCount(0);
  await dot.hover();
  await expect(dot).toHaveCSS('background-color','rgb(222, 222, 222)');
  await expect(fold).toHaveCSS('opacity','1');
  await fold.click();
  await expect(child).toHaveCount(0);
  await expect(fold).toHaveAttribute('aria-expanded','false');
  await fold.click();
  await expect(page.locator('.journal-path path')).toHaveCount(2);
  await sibling.locator('[data-block]').click();
  await expect(page.locator('.journal-path path')).toHaveCount(1);
  await expect(sibling.locator('.journal-bullet')).toHaveAttribute('data-path','true');
  await expect(child.locator('.journal-bullet')).not.toHaveAttribute('data-path','true');
  await expect(page.locator('.basic-block-controls')).toHaveCount(0);
  expect((await read(page)).snapshot.revision).toBe(before.snapshot.revision);
});
test('context menu changes kind and a single block tab edits the original, exactly once',async({page})=>{
  const {child,childId}=await seed(page,'2037-01-18');
  const day=page.getByRole('tab',{name:'2037-01-18',exact:true});
  await expect(day).toBeVisible();
  const bullet=child.locator('.journal-bullet');
  await bullet.click({button:'right'});
  const menu=page.getByRole('menu',{name:'Действия блока'});
  await page.keyboard.press('Shift+Tab');
  await expect(menu.getByLabel('Тип блока')).toBeFocused();
  await menu.getByLabel('Тип блока').selectOption('meeting');
  await expect(menu.getByLabel('Тип блока')).toHaveValue('meeting');
  await expect(menu.getByLabel('Тип блока')).toBeFocused();
  await page.screenshot({path:test.info().outputPath('journal-menu.png')});
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  await expect(page.getByRole('tab')).toHaveCount(1);
  await bullet.click();
  await expect(page.locator('[data-testid=block-row]')).toHaveCount(1);
  await expect(page.locator('.basic-block-timestamps time')).toHaveCount(2);
  const editor=child.locator('[contenteditable=true].rich-block');
  await expect(editor).toBeFocused();
  await page.screenshot({path:test.info().outputPath('single-block.png')});
  await page.keyboard.press('End');
  await page.keyboard.insertText(' готов');
  await day.click();
  await expect(page.locator('[data-testid=block-row]')).toHaveCount(4);
  await expect(page.locator('.basic-block-timestamps')).toHaveCount(0);
  expect((await read(page)).snapshot.blocks.find(b=>b.uuid===childId)).toMatchObject({content:'Маршрут готов',metadata:{kind:'meeting'}});
  await bullet.click();
  await expect(page.getByRole('tab')).toHaveCount(2);
  await page.getByRole('button',{name:'Закрыть вкладку Маршрут готов'}).click();
  await expect(day).toHaveAttribute('aria-selected','true');
  await expect(page.getByRole('tab')).toHaveCount(1);
});

test('calendar, retained single block and ISO tabs round trip across days',async({page})=>{
  const {child}=await seed(page,'2037-01-19');
  const date=(name:string)=>page.getByRole('tab',{name,exact:true});
  await child.locator('.journal-bullet').click();
  await expect(date('Маршрут')).toHaveAttribute('aria-selected','true');
  await page.getByRole('button',{name:'Открыть журнал за 19.01.2037'}).click();
  await expect(date('2037-01-19')).toHaveAttribute('aria-selected','true');
  await date('Маршрут').click();
  await page.getByRole('button',{name:'Открыть журнал за 20.01.2037'}).click();
  await expect(date('2037-01-20')).toHaveAttribute('aria-selected','true');
  await page.locator('.document>.add-block').click();
  await page.locator('.rich-block[contenteditable=true]').fill('Другой день');
  await date('Маршрут').click();
  await expect(page).toHaveURL(/journal\/2037-01-19$/);
  await expect(child.locator('[contenteditable=true].rich-block')).toBeFocused();
  await expect(page.locator('[data-testid=block-row]')).toHaveCount(1);
  await expect(page.getByRole('tab')).toHaveCount(3);
  await date('2037-01-20').click();
  await expect(page.locator('.document [data-block]')).toHaveText('Другой день');
  await page.getByRole('button',{name:'Закрыть вкладку 2037-01-20'}).click();
  await expect(date('2037-01-20')).toHaveCount(0);
  await expect(date('Маршрут')).toHaveAttribute('aria-selected','true');
  await date('2037-01-19').click();
  await expect(page.locator('[data-testid=block-row]')).toHaveCount(4);
});

test('refused save keeps solo editor and draft for retry',async({page})=>{
  const {child}=await seed(page,'2037-01-21');
  await child.locator('.journal-bullet').click();
  const editor=child.locator('[contenteditable=true].rich-block');
  await expect(editor).toBeFocused();
  let reject=true;
  await page.route('**/local/editor',async route=>{
    if(reject&&route.request().postDataJSON()?.command?.kind==='block.content.set'){
      await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'STALE: обновите граф'})});
    }else await route.continue();
  });
  await editor.fill('Новый маршрут');
  const day=page.getByRole('tab',{name:'2037-01-21',exact:true});
  await day.click();
  await expect(page.getByRole('alert').first()).toContainText('STALE');
  await expect(editor).toHaveText('Новый маршрут');
  await expect(day).toHaveAttribute('aria-selected','false');
  reject=false;
  await day.click();
  await expect(day).toHaveAttribute('aria-selected','true');
  await expect(child.locator('[data-block]')).toHaveText('Новый маршрут');
});

test('restart restores ordered day and single block tabs and respects explicit addresses',async({page})=>{
  const {child, sibling}=await seed(page,'2037-02-10');
  const tab=(name:string)=>page.getByRole('tab',{name,exact:true});
  await child.locator('.journal-bullet').click();
  await tab('2037-02-10').click();
  await sibling.locator('.journal-bullet').click();
  await page.getByRole('button',{name:'Открыть журнал за 11.02.2037'}).click();
  await page.locator('.document>.add-block').click();
  await page.locator('.rich-block[contenteditable=true]').fill('После перезапуска');
  await tab('Маршрут').click();
  await page.getByRole('button',{name:'Закрыть вкладку Смета'}).click();
  await expect(tab('Маршрут')).toHaveAttribute('aria-selected','true');
  const before=await read(page);

  await page.goto('/');
  await expect(page.getByRole('tab')).toHaveText(['2037-02-10','Маршрут','2037-02-11']);
  await expect(tab('Маршрут')).toHaveAttribute('aria-selected','true');
  await expect(child.locator('[contenteditable=true]')).toBeFocused();
  await expect(page.getByTestId('block-row')).toHaveCount(1);
  expect((await read(page)).snapshot.revision).toBe(before.snapshot.revision);

  await tab('2037-02-11').click();
  await page.goto('/');
  await expect(tab('2037-02-11')).toHaveAttribute('aria-selected','true');
  await expect(page.locator('.document [data-block]')).toHaveText('После перезапуска');

  await tab('Маршрут').click();
  await expect(tab('Маршрут')).toHaveAttribute('aria-selected','true');
  await page.goto('/journal/2037-02-11');
  await expect(tab('2037-02-11')).toHaveAttribute('aria-selected','true');
  await expect(tab('Маршрут')).toHaveAttribute('aria-selected','false');
  await expect(page.getByRole('tab')).toHaveText(['2037-02-10','Маршрут','2037-02-11']);
});

test('restart leaves closed journal tabs closed',async({page})=>{
  await seed(page,'2037-02-12');
  await page.getByRole('button',{name:'Закрыть вкладку 2037-02-12'}).click();
  await expect(page).toHaveURL(/\/journal$/);
  await page.goto('/');
  await expect(page).toHaveURL(/\/journal$/);
  await expect(page.getByRole('tab')).toHaveCount(0);
});

test('restart falls back to the remembered day when stored tab IDs are malformed',async({page})=>{
  await seed(page,'2037-02-14');
  await expect(page.getByRole('tab',{name:'2037-02-14'})).toHaveAttribute('aria-selected','true');
  await page.evaluate(()=>{
    const key=Object.keys(localStorage).find(key=>key.startsWith('tessera.journal-tabs.v1.'));
    if(!key)throw new Error('Expected the graph-scoped tab preference to be saved');
    localStorage.setItem(key,JSON.stringify({version:1,ids:['bad'],active:'bad'}));
  });
  await page.goto('/');
  await expect(page).toHaveURL(/\/journal\/2037-02-14$/);
  await expect(page.getByRole('tab',{name:'2037-02-14'})).toHaveAttribute('aria-selected','true');
});

test('restart prunes a deleted active block and keeps its surviving day tab',async({page})=>{
  const {child, childId}=await seed(page,'2037-02-13');
  await child.locator('.journal-bullet').click();
  await expect(page.getByRole('tab',{name:'Маршрут'})).toHaveAttribute('aria-selected','true');
  const {snapshot}=await read(page);
  const response=await page.request.post('/local/editor',{data:{
    operationId:crypto.randomUUID(),
    revision:snapshot.revision,
    command:{kind:'block.delete',uuids:[childId]},
  }});
  expect(response.ok()).toBe(true);
  const deleted=(await response.json()) as EditorReply;
  await page.goto('/');
  await expect(page.getByRole('tab')).toHaveText(['2037-02-13']);
  await expect(page.getByRole('tab',{name:'2037-02-13'})).toHaveAttribute('aria-selected','true');
  await expect(child).toHaveCount(0);
  await expect(page.getByText('Смета')).toBeVisible();
  expect((await read(page)).snapshot.revision).toBe(deleted.snapshot.revision);
});
