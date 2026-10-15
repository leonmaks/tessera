# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: event-card.spec.ts >> task offers no forbidden participant edit and leaves through clean acknowledged navigation
- Location: tests\e2e\event-card.spec.ts:4:47

# Error details

```
Error: expect(locator).toHaveCount(expected) failed

Locator:  getByRole('combobox', { name: 'Добавить участника', exact: true })
Expected: 0
Received: 1
Timeout:  5000ms

Call log:
  - Expect "toHaveCount" getByRole('combobox', { name: 'Добавить участника', exact: true }) with timeout 5000ms
  - waiting for getByRole('combobox', { name: 'Добавить участника', exact: true })
    14 × locator resolved to 1 element
       - unexpected value "1"

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - banner [ref=e4]:
    - generic [ref=e5]:
      - button "Показать/скрыть левый сайдбар" [expanded] [ref=e6] [cursor=pointer]
      - button "Назад" [ref=e9] [cursor=pointer]
      - button "Вперёд" [ref=e12] [cursor=pointer]
      - button "Поиск на панели" [ref=e15] [cursor=pointer]
    - status
    - generic [ref=e19]:
      - button "Ещё" [ref=e21] [cursor=pointer]
      - button "Показать/скрыть правый сайдбар" [disabled] [ref=e26]
  - generic [ref=e29]:
    - navigation "Разделы" [ref=e30]:
      - link "Журнал" [ref=e32] [cursor=pointer]:
        - /url: /events/cd6ee089-0c09-4c1f-a065-f07cf2d10dc6
      - link "Проекты" [ref=e37] [cursor=pointer]:
        - /url: /projects
      - link "База знаний" [ref=e41] [cursor=pointer]:
        - /url: /knowledge
    - complementary [ref=e44]:
      - generic [ref=e46]:
        - link "▧ Tessera" [ref=e47] [cursor=pointer]:
          - /url: /journal
          - generic [ref=e48]: ▧
          - text: Tessera
        - generic [ref=e49]:
          - text: ⌕
          - textbox "Поиск" [ref=e50]:
            - /placeholder: Найти страницу или текст…
        - generic [ref=e51]:
          - generic [ref=e52]:
            - link "ЖУРНАЛ" [ref=e53] [cursor=pointer]:
              - /url: /journal
            - button "Открыть сегодняшний день" [ref=e54] [cursor=pointer]: Сегодня
          - generic [ref=e55]:
            - button "Предыдущий месяц" [ref=e56] [cursor=pointer]: ◀
            - generic [ref=e57]: октябрь 2026 г.
            - button "Следующий месяц" [ref=e58] [cursor=pointer]: ▶
          - group "Календарь журнала" [ref=e60]:
            - generic [ref=e61]: октябрь 2026 г.
            - generic [ref=e62]:
              - generic [ref=e63]: Пн
              - generic [ref=e64]: Вт
              - generic [ref=e65]: Ср
              - generic [ref=e66]: Чт
              - generic [ref=e67]: Пт
              - generic [ref=e68]: Сб
              - generic [ref=e69]: Вс
              - button "Открыть журнал за 01.10.2026" [ref=e73] [cursor=pointer]: "1"
              - button "Открыть журнал за 02.10.2026" [ref=e74] [cursor=pointer]: "2"
              - button "Открыть журнал за 03.10.2026" [ref=e75] [cursor=pointer]: "3"
              - button "Открыть журнал за 04.10.2026" [ref=e76] [cursor=pointer]: "4"
              - button "Открыть журнал за 05.10.2026" [ref=e77] [cursor=pointer]: "5"
              - button "Открыть журнал за 06.10.2026" [ref=e78] [cursor=pointer]: "6"
              - button "Открыть журнал за 07.10.2026" [ref=e79] [cursor=pointer]: "7"
              - button "Открыть журнал за 08.10.2026" [ref=e80] [cursor=pointer]: "8"
              - button "Открыть журнал за 09.10.2026" [ref=e81] [cursor=pointer]: "9"
              - button "Открыть журнал за 10.10.2026" [ref=e82] [cursor=pointer]: "10"
              - button "Открыть журнал за 11.10.2026" [ref=e83] [cursor=pointer]: "11"
              - button "Открыть журнал за 12.10.2026" [ref=e84] [cursor=pointer]: "12"
              - button "Открыть журнал за 13.10.2026" [ref=e85] [cursor=pointer]: "13"
              - button "Открыть журнал за 14.10.2026" [ref=e86] [cursor=pointer]: "14"
              - button "Открыть журнал за 15.10.2026" [ref=e87] [cursor=pointer]: "15"
              - button "Открыть журнал за 16.10.2026" [ref=e88] [cursor=pointer]: "16"
              - button "Открыть журнал за 17.10.2026" [ref=e89] [cursor=pointer]: "17"
              - button "Открыть журнал за 18.10.2026" [ref=e90] [cursor=pointer]: "18"
              - button "Открыть журнал за 19.10.2026" [ref=e91] [cursor=pointer]: "19"
              - button "Открыть журнал за 20.10.2026" [ref=e92] [cursor=pointer]: "20"
              - button "Открыть журнал за 21.10.2026" [ref=e93] [cursor=pointer]: "21"
              - button "Открыть журнал за 22.10.2026" [ref=e94] [cursor=pointer]: "22"
              - button "Открыть журнал за 23.10.2026" [ref=e95] [cursor=pointer]: "23"
              - button "Открыть журнал за 24.10.2026" [ref=e96] [cursor=pointer]: "24"
              - button "Открыть журнал за 25.10.2026" [ref=e97] [cursor=pointer]: "25"
              - button "Открыть журнал за 26.10.2026" [ref=e98] [cursor=pointer]: "26"
              - button "Открыть журнал за 27.10.2026" [ref=e99] [cursor=pointer]: "27"
              - button "Открыть журнал за 28.10.2026" [ref=e100] [cursor=pointer]: "28"
              - button "Открыть журнал за 29.10.2026" [ref=e101] [cursor=pointer]: "29"
              - button "Открыть журнал за 30.10.2026" [ref=e102] [cursor=pointer]: "30"
              - button "Открыть журнал за 31.10.2026" [ref=e103] [cursor=pointer]: "31"
    - separator "Изменить ширину боковой панели" [ref=e104]
    - main [ref=e105]:
      - article [ref=e107]:
        - generic [ref=e108]:
          - link "Журнал" [ref=e109] [cursor=pointer]:
            - /url: /journal
          - text: /
          - link "Задача" [ref=e110] [cursor=pointer]:
            - /url: /events/cd6ee089-0c09-4c1f-a065-f07cf2d10dc6
          - text: ·
          - link "Страница события" [ref=e111] [cursor=pointer]:
            - /url: /pages/cd6ee089-0c09-4c1f-a065-f07cf2d10dc6
        - generic [ref=e112]: Задача
        - generic [ref=e114]:
          - text: Название события
          - textbox "Название события" [ref=e115]: Задача
        - generic [ref=e116]:
          - generic [ref=e117]:
            - text: Дата записи
            - textbox "Дата записи" [ref=e118]: 2031-03-19
          - generic [ref=e119]:
            - text: Время встречи
            - textbox "Время встречи" [ref=e120]
          - region "Связанные проекты" [ref=e121]:
            - heading "Проекты и инициативы" [level=3] [ref=e122]
            - combobox "Добавить проект" [ref=e123]:
              - option "Связать с проектом…" [selected]
            - generic [ref=e124]:
              - textbox "Название новой темы" [ref=e125]:
                - /placeholder: Новая тема…
              - combobox "Тип новой темы" [ref=e126]:
                - option "Инициатива" [selected]
                - option "Проект"
              - button "Создать и связать" [disabled] [ref=e127]
          - region "Участники" [ref=e128]:
            - heading "Участники" [level=3] [ref=e129]
            - combobox "Добавить участника" [ref=e130]:
              - option "Выбрать участника…" [selected]
              - option "Задача"
              - option "Заметка"
          - generic [ref=e131]:
            - generic [ref=e132]:
              - text: Состояние задачи
              - combobox "Состояние задачи" [ref=e133]:
                - option "Todo" [selected]
                - option "Doing"
                - option "Done"
            - generic [ref=e134]:
              - text: Начало задачи
              - textbox "Начало задачи" [ref=e135]
            - generic [ref=e136]:
              - text: Срок задачи
              - textbox "Срок задачи" [ref=e137]
            - generic [ref=e138]:
              - text: Приоритет задачи
              - textbox "Приоритет задачи" [ref=e139]
            - generic [ref=e140]:
              - checkbox "Повторять ежедневно" [ref=e141]
              - text: Повторять ежедневно
            - button "Завершить задачу" [ref=e142] [cursor=pointer]
        - generic [ref=e143]:
          - button "Свернуть поле Заметки" [expanded] [ref=e144] [cursor=pointer]:
            - generic [ref=e145]: ⌄
            - strong [ref=e146]: Заметки
          - generic "Блоки поля" [ref=e148]:
            - generic [ref=e149]:
              - button "Свернуть блок" [disabled] [ref=e150]
              - button "Выбрать блок" [ref=e151]: •
              - generic [ref=e152]:
                - textbox "Текст блока" [ref=e153]
                - button "Развернуть блок на весь экран" [ref=e154] [cursor=pointer]: ⛶
            - button "+ Добавить блок" [ref=e155] [cursor=pointer]
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { ProjectJournalDriver, holdRequest } from '../support/project-journal-ui.js';
  3   | 
  4   | for (const kind of ['note', 'task'] as const) test(`${kind} offers no forbidden participant edit and leaves through clean acknowledged navigation`, async ({ page }) => {
  5   |   const d = new ProjectJournalDriver(page); const e = await d.capture(kind); const before = await d.snapshot(); await d.go(`/events/${e.uuid}`);
> 6   |   await expect(d.card(e.uuid)).toBeVisible(); await expect(page.getByRole('combobox', { name: 'Добавить участника', exact: true })).toHaveCount(0);
      |                                                                                                                                     ^ Error: expect(locator).toHaveCount(expected) failed
  7   |   await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click();
  8   |   await expect(page).toHaveURL(url => url.pathname === '/projects'); await expect(page.getByRole('alert')).toHaveCount(0); expect(await d.snapshot()).toEqual(before);
  9   | });
  10  | 
  11  | test('meeting retains valid participant UUID editing after kind-specific controls', async ({ page }) => {
  12  |   const d = new ProjectJournalDriver(page); const person = (await d.legacy({ kind: 'page.create', title: `Meeting person ${Date.now()}` })).focus!; const e = await d.capture('meeting');
  13  |   await d.go(`/events/${e.uuid}`); await page.getByRole('combobox', { name: 'Добавить участника', exact: true }).selectOption(person);
  14  |   await expect.poll(async () => (await d.event(e.uuid))?.participants).toEqual([person]); await expect(page.getByRole('alert')).toHaveCount(0);
  15  |   await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Проекты', exact: true }).click(); await expect(page).toHaveURL(url => url.pathname === '/projects');
  16  | });
  17  | 
  18  | test('raw layout fallback exposes every canonical block without opening protected headers for editing',async({page})=>{
  19  |   const d=new ProjectJournalDriver(page);const e=await d.capture('meeting');const extra=(await d.legacy({kind:'block.insert',parent:e.uuid,content:'Дополнительный материал'})).focus!;
  20  |   expect((await d.event(e.uuid)).fieldStatus).toBe('raw-fallback');const before=await d.snapshot();await d.go(`/events/${e.uuid}`);
  21  |   await expect(d.body(e.body)).toContainText('Общие заметки');await expect(d.body(extra)).toHaveText('Дополнительный материал');await expect(d.body(e.notesRoot)).toHaveText('Заметки');
  22  |   await d.body(e.notesRoot).click();await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);expect(await d.snapshot()).toEqual(before);
  23  | });
  24  | 
  25  | test('inline topic creation follows a held notes save and keeps the same body and card',async({page})=>{
  26  |   const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);
  27  |   const gate=await holdRequest(page,payload=>(payload.command as {kind?:string})?.kind==='block.content.set',true);
  28  |   try{await d.edit(e.body,'Заметки до новой темы');await page.getByRole('textbox',{name:'Название новой темы',exact:true}).fill(`Тема после save ${Date.now()}`);await expect.poll(gate.entered).toBe(true);
  29  |     await page.getByRole('button',{name:'Создать и связать',exact:true}).click();gate.release();await expect.poll(async()=>(await d.event(e.uuid)).projects.length).toBe(1);
  30  |     expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Заметки до новой темы');await expect(d.card(e.uuid)).toBeVisible();await expect(page).toHaveURL(new RegExp(`/events/${e.uuid}$`));
  31  |   }finally{await gate.dispose();}
  32  | });
  33  | 
  34  | test('note promotion drains pending notes before adding meeting semantics without a false stale conflict',async({page})=>{
  35  |   const d=new ProjectJournalDriver(page);const e=await d.capture();await d.go(`/events/${e.uuid}`);await d.edit(e.body,'Последняя мысль до преобразования');
  36  |   await page.getByRole('button',{name:'Преобразовать во встречу',exact:true}).click();await expect.poll(async()=>(await d.event(e.uuid)).eventKind).toBe('meeting');
  37  |   expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Последняя мысль до преобразования');
  38  |   await expect(page.getByRole('button',{name:'Развернуть поле Протокол',exact:true})).toBeVisible();
  39  | });
  40  | 
  41  | test('scoped unlink waits for a rejected body save and explicit retry completes the original intent',async({page})=>{
  42  |   const d=new ProjectJournalDriver(page);const aName=`Reject unlink A ${Date.now()}`;const a=await d.project(aName);const b=await d.project(`Reject unlink B ${Date.now()}`);const e=await d.capture('meeting',[a,b]);const source=`/projects/${a}/journal/${e.uuid}`;await d.go(source);let reject=true;
  43  |   await page.route('**/local/editor',async route=>{const text=route.request().postData()??'';if(reject&&text.includes('block.content.set'))await route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({error:'Rejected body before unlink'})});else await route.fallback();});
  44  |   await d.edit(e.body,'Последнее слово нельзя потерять!');await page.getByRole('button',{name:`Убрать из проекта ${aName}`,exact:true}).click();await expect(page.getByRole('alert')).toContainText('Rejected body before unlink');
  45  |   expect((await d.event(e.uuid)).projects).toEqual([a,b].sort());await expect(page).toHaveURL(new RegExp(`${source}$`));await expect(d.body(e.body)).toContainText('Последнее слово нельзя потерять!');
  46  |   reject=false;await page.getByRole('button',{name:'Повторить сохранение',exact:true}).click();await expect(page).toHaveURL(new RegExp(`/projects/${a}/journal$`));
  47  |   expect((await d.event(e.uuid)).projects).toEqual([b]);expect((await d.snapshot()).blocks.find(block=>block.uuid===e.body)?.content).toBe('Последнее слово нельзя потерять!');
  48  | });
  49  | 
  50  | test('universal card keeps tree controls and fullscreen accessible across viewport widths',async({page},info)=>{
  51  |   const d=new ProjectJournalDriver(page);const e=await d.capture('meeting',[],'Длинный материал '+ 'W'.repeat(900)+'\nПоследняя строка');
  52  |   await d.legacy({kind:'block.insert',parent:e.body,content:'Дочерний блок'});const before=await d.snapshot();await d.go(`/events/${e.uuid}`);
  53  |   for(const width of [1280,700,420]){
  54  |     await page.setViewportSize({width,height:820});const row=page.locator(`[data-uuid="${e.body}"]`);const fold=row.locator(':scope > .fold');await expect(fold).toBeEnabled();
  55  |     await fold.scrollIntoViewIfNeeded();const main=await page.locator('main').boundingBox();const box=await fold.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(main!.x);
  56  |     expect(await page.locator('main').evaluate(node=>node.scrollWidth<=node.clientWidth+2)).toBe(true);
  57  |     await page.screenshot({path:info.outputPath(`universal-card-${width}.png`)});
  58  |     await row.getByRole('button',{name:'Развернуть блок на весь экран',exact:true}).click();await expect(row).toHaveClass(/\bmax\b/);
  59  |     await row.getByRole('button',{name:'Выйти из полноэкранного блока',exact:true}).click();await expect(row).not.toHaveClass(/\bmax\b/);
  60  |   }
  61  |   expect(await d.snapshot()).toEqual(before);
  62  | });
  63  | 
  64  | test('canonical field selection exposes existing semantic indent controls', async({page})=>{
  65  |   const d=new ProjectJournalDriver(page);const e=await d.capture();const second=(await d.legacy({kind:'block.insert',parent:e.notesRoot,content:'Второй'})).focus!;
  66  |   await d.go(`/events/${e.uuid}`);await page.locator(`[data-uuid="${second}"]`).getByRole('button',{name:'Выбрать блок',exact:true}).click();
  67  |   await page.getByRole('button',{name:'Вложить',exact:true}).click();
  68  |   await expect.poll(async()=>(await d.snapshot()).blocks.find(b=>b.uuid===second)?.parent).toBe(e.body);
  69  | });
  70  | 
  71  | test('canonical field structural keys insert a first child when the body already has descendants', async ({ page }) => {
  72  |   const d = new ProjectJournalDriver(page); const e = await d.capture();
  73  |   const child = (await d.legacy({kind:'block.insert',parent:e.body,content:'Потомок'})).focus!;
  74  |   await d.go(`/events/${e.uuid}`); const editor = await d.edit(e.body,'Родитель'); await editor.press('Control+Shift+ArrowDown');
  75  |   await expect.poll(async () => (await d.snapshot()).blocks.filter(b => b.parent === e.body).length).toBe(2);
  76  |   expect((await d.snapshot()).blocks.find(b => b.uuid === child)?.parent).toBe(e.body);
  77  | });
  78  | 
  79  | test('Knowledge shows the stored ordinary title verbatim while the card retains display title', async ({ page }) => {
  80  |   const d = new ProjectJournalDriver(page); await d.capture(); const e = await d.capture(); const stored=(await d.snapshot()).pages.find(p=>p.uuid===e.uuid)!.content;
  81  |   expect(stored).not.toBe((await d.event(e.uuid)).displayTitle);
  82  |   await d.go(`/pages/${e.uuid}`); await expect(page.locator('main [data-canonical-title]')).toHaveText(stored);
  83  |   await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue('Заметка');
  84  |   const gate=await holdRequest(page,payload=>payload.kind==='query'&&payload.name==='workspace.event');
  85  |   try{
  86  |     const displayTitle=`Внешнее название ${Date.now()}`;await d.semantic({kind:'event.rename',uuid:e.uuid,displayTitle});await expect.poll(gate.entered).toBe(true);
  87  |     await expect(page.locator('main [data-canonical-title]')).toHaveText(stored);await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue('Заметка');
  88  |     gate.release();await expect(page.locator('main [data-canonical-title]')).toHaveText(displayTitle);await expect(page.getByRole('textbox',{name:'Название события',exact:true})).toHaveValue(displayTitle);
  89  |   }finally{await gate.dispose();}
  90  | });
  91  | test('PJ29/30/31 universal fields share canonical Minutes and use reference labels', async ({ page }) => {
  92  |   const d = new ProjectJournalDriver(page); const a = await d.project(`Card A ${Date.now()}`); const b = await d.project(`Card B ${Date.now()}`);
  93  |   const e = await d.capture('meeting', [a, b]); const u = (await d.legacy({ kind: 'page.create', title: `Участник ${Date.now()}` })).focus!;
  94  |   await d.go(`/projects/${b}/journal/${e.uuid}`); const before = await d.snapshot();
  95  |   const minutes = page.getByRole('button', { name: 'Развернуть поле Протокол', exact: true }); await minutes.focus(); await minutes.press('Space');
  96  |   await d.save(e.minutesBody!, 'Решили начать');
  97  |   await page.getByRole('combobox', { name: 'Добавить участника', exact: true }).selectOption(u);
  98  |   await expect.poll(async () => (await d.event(e.uuid)).participants).toEqual([u]);
  99  |   await d.legacy({ kind: 'page.rename', uuid: u, title: 'Новый участник' }); await page.reload(); await expect(page.locator('main')).toContainText('Новый участник');
  100 |   await d.go(`/projects/${a}/journal/${e.uuid}`); await page.getByRole('button', { name: 'Развернуть поле Протокол', exact: true }).click(); await expect(d.body(e.minutesBody!)).toHaveText('Решили начать');
  101 |   expect((await d.snapshot()).blocks.map(b => b.uuid)).toEqual(before.blocks.map(b => b.uuid));
  102 | });
  103 | 
  104 | test('PJ55 inline initiative creation/link commits once and retains card context', async ({ page }) => {
  105 |   const d = new ProjectJournalDriver(page); const e = await d.capture(); await d.go(`/events/${e.uuid}`); const before = await d.snapshot();
  106 |   await page.getByRole('textbox', { name: 'Название новой темы', exact: true }).fill(`New Topic ${Date.now()}`);
```