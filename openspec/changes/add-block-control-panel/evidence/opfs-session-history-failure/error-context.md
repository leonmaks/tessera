# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: basic-journal-blocks.spec.ts >> OPFS timestamp projection persists authoritative block dates across replay and reopen
- Location: tests\e2e\basic-journal-blocks.spec.ts:24:1

# Error details

```
Error: expect(received).toEqual(expected) // deep equality

- Expected  - 1
+ Received  + 1

@@ -25,11 +25,11 @@
        "updatedAt": 1792262429780,
        "uuid": "2cece634-aeb9-4725-9729-bc015255017c",
      },
    ],
    "canRedo": false,
-   "canUndo": true,
+   "canUndo": false,
    "pages": Array [
      Object {
        "content": "OPFS metadata",
        "kind": "page",
        "uuid": "73d450ba-7516-46b1-ae11-1b552eed4469",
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
        - /url: /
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
            - button "Предыдущий месяц" [ref=e56] [cursor=pointer]
            - generic [ref=e59]: октябрь 2026 г.
            - button "Следующий месяц" [ref=e60] [cursor=pointer]
          - group "Календарь журнала" [ref=e64]:
            - generic [ref=e65]: октябрь 2026 г.
            - generic [ref=e66]:
              - generic [ref=e67]: Пн
              - generic [ref=e68]: Вт
              - generic [ref=e69]: Ср
              - generic [ref=e70]: Чт
              - generic [ref=e71]: Пт
              - generic [ref=e72]: Сб
              - generic [ref=e73]: Вс
              - button "Открыть журнал за 01.10.2026" [ref=e77] [cursor=pointer]: "1"
              - button "Открыть журнал за 02.10.2026" [ref=e78] [cursor=pointer]: "2"
              - button "Открыть журнал за 03.10.2026" [ref=e79] [cursor=pointer]: "3"
              - button "Открыть журнал за 04.10.2026" [ref=e80] [cursor=pointer]: "4"
              - button "Открыть журнал за 05.10.2026" [ref=e81] [cursor=pointer]: "5"
              - button "Открыть журнал за 06.10.2026" [ref=e82] [cursor=pointer]: "6"
              - button "Открыть журнал за 07.10.2026" [ref=e83] [cursor=pointer]: "7"
              - button "Открыть журнал за 08.10.2026" [ref=e84] [cursor=pointer]: "8"
              - button "Открыть журнал за 09.10.2026" [ref=e85] [cursor=pointer]: "9"
              - button "Открыть журнал за 10.10.2026" [ref=e86] [cursor=pointer]: "10"
              - button "Открыть журнал за 11.10.2026" [ref=e87] [cursor=pointer]: "11"
              - button "Открыть журнал за 12.10.2026" [ref=e88] [cursor=pointer]: "12"
              - button "Открыть журнал за 13.10.2026" [ref=e89] [cursor=pointer]: "13"
              - button "Открыть журнал за 14.10.2026" [ref=e90] [cursor=pointer]: "14"
              - button "Открыть журнал за 15.10.2026" [ref=e91] [cursor=pointer]: "15"
              - button "Открыть журнал за 16.10.2026" [ref=e92] [cursor=pointer]: "16"
              - button "Открыть журнал за 17.10.2026" [ref=e93] [cursor=pointer]: "17"
              - button "Открыть журнал за 18.10.2026" [ref=e94] [cursor=pointer]: "18"
              - button "Открыть журнал за 19.10.2026" [ref=e95] [cursor=pointer]: "19"
              - button "Открыть журнал за 20.10.2026" [ref=e96] [cursor=pointer]: "20"
              - button "Открыть журнал за 21.10.2026" [ref=e97] [cursor=pointer]: "21"
              - button "Открыть журнал за 22.10.2026" [ref=e98] [cursor=pointer]: "22"
              - button "Открыть журнал за 23.10.2026" [ref=e99] [cursor=pointer]: "23"
              - button "Открыть журнал за 24.10.2026" [ref=e100] [cursor=pointer]: "24"
              - button "Открыть журнал за 25.10.2026" [ref=e101] [cursor=pointer]: "25"
              - button "Открыть журнал за 26.10.2026" [ref=e102] [cursor=pointer]: "26"
              - button "Открыть журнал за 27.10.2026" [ref=e103] [cursor=pointer]: "27"
              - button "Открыть журнал за 28.10.2026" [ref=e104] [cursor=pointer]: "28"
              - button "Открыть журнал за 29.10.2026" [ref=e105] [cursor=pointer]: "29"
              - button "Открыть журнал за 30.10.2026" [ref=e106] [cursor=pointer]: "30"
              - button "Открыть журнал за 31.10.2026" [ref=e107] [cursor=pointer]: "31"
    - separator "Изменить ширину боковой панели" [ref=e108]
    - main [ref=e109]:
      - navigation "Лента журнала" [ref=e111]:
        - heading "Журнал" [level=1] [ref=e112]
        - generic [ref=e113]:
          - generic [ref=e114]:
            - text: Виды событий
            - combobox "Виды событий" [ref=e115]:
              - option "Все" [selected]
              - option "Встречи"
              - option "Задачи"
              - option "Заметки"
          - generic [ref=e116]:
            - text: С даты
            - textbox "С даты" [ref=e117]: 2016-01-01
          - generic [ref=e118]:
            - text: По дату
            - textbox "По дату" [ref=e119]: 2036-12-31
          - generic [ref=e120]:
            - checkbox "Без проекта" [ref=e121]
            - text: Без проекта
          - generic [ref=e122]:
            - generic [ref=e123]:
              - text: Дата новой записи
              - textbox "Дата новой записи" [ref=e124]: 2026-10-17
            - button "Новая заметка" [ref=e125] [cursor=pointer]
            - button "Новая встреча" [ref=e126] [cursor=pointer]
            - button "Новая задача" [ref=e127] [cursor=pointer]
        - generic [ref=e128]:
          - generic [ref=e129]: ▧
          - heading "Место для ваших мыслей" [level=1] [ref=e130]
          - paragraph [ref=e131]: Создайте первую страницу слева.Записывайте идеи, стройте планы и связывайте заметки.
          - paragraph [ref=e132]: Tessera сохраняет изменения автоматически.
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test';
  2   | import { documentToPlainText, parseRichDocument, type EditorCommand, type EditorReply } from '@tessera-ts/domain';
  3   | import { awaitSaved } from '../support/save-state.js';
  4   | import { ProjectJournalDriver } from '../support/project-journal-ui.js';
  5   | const p = (text: string) => ({ type: 'paragraph', content: text ? [{ type: 'text', text }] : [] });
  6   | const doc = (...content: unknown[]) => ({ type: 'doc', schema: 1, content });
  7   | async function snapshot(page: Page): Promise<EditorReply> { const response=await page.request.post('/local/editor',{data:null}); expect(response.ok()).toBe(true); return await response.json() as EditorReply; }
  8   | async function command(page: Page, command: EditorCommand): Promise<EditorReply> { const before=await snapshot(page); const response=await page.request.post('/local/editor',{data:{operationId:crypto.randomUUID(),revision:before.snapshot.revision,command}}); expect(response.ok()).toBe(true); return await response.json() as EditorReply; }
  9   | async function seed(page: Page, documents: unknown[]) {
  10  |   await page.goto('/'); const day=(await command(page,{kind:'journal.open',date:'2026-10-14'})).focus!;
  11  |   const ids: string[]=[];
  12  |   for(const document of documents) ids.push((await command(page,{kind:'block.insert',parent:day,content:documentToPlainText(parseRichDocument(document)),document})).focus!);
  13  |   await page.goto('/journal/2026-10-14');
  14  |   for(const id of ids) await expect(surface(page,id)).toBeVisible();
  15  |   return ids;
  16  | }
  17  | const row=(page:Page,id:string)=>page.locator(`[data-testid="block-row"][data-uuid="${id}"]`);
  18  | const surface=(page:Page,id:string)=>page.locator(`[data-block="${id}"]`);
  19  | const view=(page:Page,id:string)=>row(page,id).locator('.basic-block-view');
  20  | const toggle=(page:Page,id:string)=>row(page,id).locator('.basic-text-disclosure > summary');
  21  | const edge=(page:Page,id:string)=>row(page,id).getByRole('button',{name:'Изменить высоту блока',exact:true});
  22  | const multi=()=>doc(p('Первая строка'),p('Вторая строка'),p('Последняя строка'));
  23  | 
  24  | test('OPFS timestamp projection persists authoritative block dates across replay and reopen',async({page})=>{
  25  |  await page.goto('/');
  26  |  const result=await page.evaluate(async()=>{
  27  |   const worker=new Worker('/src/browser-sqlite.worker.ts',{type:'module'}),graphName=`timestamps-${crypto.randomUUID()}`;
  28  |   const invoke=(payload:Record<string,unknown>)=>new Promise<EditorReply>((resolve,reject)=>{
  29  |    const id=crypto.randomUUID(),timeout=setTimeout(()=>reject(new Error('timestamp worker timeout')),15000);
  30  |    const listen=(event:MessageEvent)=>{if(event.data?.id!==id)return;clearTimeout(timeout);worker.removeEventListener('message',listen);if(!event.data.ok)reject(new Error(String(event.data.error)));else resolve(event.data.result as EditorReply);};
  31  |    worker.addEventListener('message',listen);worker.postMessage({id,graphName,...payload});
  32  |   });
  33  |   const read=()=>invoke({query:{name:'workspace.identity',input:{}}});
  34  |   try {
  35  |    let state=await read();
  36  |    const page=await invoke({command:{operationId:crypto.randomUUID(),revision:state.snapshot.revision,command:{kind:'page.create',title:'OPFS metadata'}}});state=page;
  37  |    const inserted=await invoke({command:{operationId:crypto.randomUUID(),revision:state.snapshot.revision,command:{kind:'block.insert',parent:page.focus!,content:'Before'}}});
  38  |    const uuid=inserted.focus!,created=inserted.snapshot.blocks.find(block=>block.uuid===uuid)!;
  39  |    const request={operationId:crypto.randomUUID(),revision:inserted.snapshot.revision,command:{kind:'block.update',uuid,content:'After'}};
  40  |    const edited=await invoke({command:request}),replayed=await invoke({command:request}),observed=await read();
  41  |    await invoke({close:true});const reopened=await read();
  42  |    return {created,edited:edited.snapshot.blocks.find(block=>block.uuid===uuid)!,replayed:replayed.snapshot,observed:observed.snapshot,reopened:reopened.snapshot};
  43  |   } finally {await invoke({close:true});worker.terminate();}
  44  |  });
  45  |  expect(Number.isSafeInteger(result.created.createdAt)).toBe(true);expect(result.created.createdAt).toBeGreaterThan(0);expect(result.created.updatedAt).toBeGreaterThanOrEqual(result.created.createdAt!);
  46  |  expect(result.edited).toMatchObject({uuid:result.created.uuid,content:'After',createdAt:result.created.createdAt});expect(result.edited.updatedAt).toBeGreaterThanOrEqual(result.created.updatedAt!);
> 47  |  expect(result.replayed).toEqual(result.observed);expect(result.reopened).toEqual(result.observed);
      |                                                                           ^ Error: expect(received).toEqual(expected) // deep equality
  48  | });
  49  | 
  50  | async function dragEdge(page:Page,id:string,distance:number) { await edge(page,id).scrollIntoViewIfNeeded(); const b=(await edge(page,id).boundingBox())!; await page.mouse.move(b.x+b.width/2,b.y+b.height/2); await page.mouse.down(); await page.mouse.move(b.x+b.width/2,b.y+b.height/2+distance,{steps:4}); await page.mouse.up(); }
  51  | 
  52  | test('block control panel stays twenty pixels below text with real timestamps and descendant actions',async({page})=>{
  53  |  const [parent,long,mult,child]=await seed(page,[doc(p('Короткая')),doc(p('Длинная строка '.repeat(45))),multi(),doc(p('Лист'))]);
  54  |  await command(page,{kind:'block.move',uuids:[child!],target:parent!,placement:'inside'});await page.reload();
  55  |  const before=await snapshot(page),footer=(id:string)=>row(page,id).locator('.basic-block-controls');
  56  |  const format=(value:number)=>{
  57  |   const parts=new Intl.DateTimeFormat('sv-SE',{year:'2-digit',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(value));
  58  |   const get=(type:string)=>parts.find(part=>part.type===type)!.value;
  59  |   return `${get('year')}.${get('month')}.${get('day')} ${get('hour')}:${get('minute')}`;
  60  |  };
  61  |  const check=async(id:string)=>{
  62  |   const block=(await snapshot(page)).snapshot.blocks.find(block=>block.uuid===id)!;
  63  |   const f=footer(id);await expect(f).toHaveCount(1);await expect(f).toHaveCSS('height','20px');
  64  |   await expect(f.locator('.basic-block-timestamps')).toHaveCSS('font-size','10px');
  65  |   await expect(f.locator('.basic-block-timestamps')).toHaveCSS('color',await page.locator('.document > .breadcrumb').evaluate(el=>getComputedStyle(el).color));
  66  |   await expect(f).toContainText(`Создан: ${format(block.createdAt!)}`);await expect(f).toContainText(`Изменен: ${format(block.updatedAt!)}`);
  67  |   await expect(f.locator('time').first()).toHaveAttribute('datetime',new Date(block.createdAt!).toISOString());await expect(f.locator('time').last()).toHaveAttribute('datetime',new Date(block.updatedAt!).toISOString());
  68  |   const fb=(await f.boundingBox())!,text=(await surface(page,id).boundingBox())!,wrap=(await view(page,id).boundingBox())!;
  69  |   expect(fb.y).toBeCloseTo(text.y+text.height,0);expect(fb.x).toBeCloseTo(wrap.x,0);expect(fb.width).toBeCloseTo(wrap.width,0);expect(text.x).toBeCloseTo(wrap.x,0);
  70  |   const labels=(await f.locator('.basic-block-timestamps').boundingBox())!;expect(fb.x+fb.width-labels.x-labels.width).toBeLessThanOrEqual(5);
  71  |  };
  72  |  for(const id of [parent!,long!,mult!,child!])await check(id);
  73  |  await expect(footer(parent!).locator('.basic-descendants')).toHaveCount(1);await expect(footer(child!).locator('.basic-descendants')).toHaveCount(0);
  74  |  const marker=()=>footer(parent!).locator('summary');await marker().click();await expect(row(page,child!)).toHaveCount(0);await marker().press('Enter');await expect(row(page,child!)).toBeVisible();await marker().press('Space');await expect(row(page,child!)).toHaveCount(0);await marker().click();await expect(row(page,child!)).toBeVisible();
  75  |  await page.screenshot({path:test.info().outputPath('block-control-panel-reading.png'),fullPage:true});
  76  |  await dragEdge(page,mult!,80);const chosen=(await surface(page,mult!).boundingBox())!.height;await check(mult!);
  77  |  await surface(page,mult!).click({position:{x:30,y:12}});const editor=surface(page,mult!);await expect(editor).toHaveAttribute('contenteditable','true');await editor.evaluate(el=>Reflect.set(window,'__panelEditor',el));
  78  |  await editor.press('Control+Shift+P');await expect(row(page,mult!).getByRole('toolbar')).toBeVisible();await check(mult!);
  79  |  expect(await editor.evaluate(el=>Reflect.get(window,'__panelEditor')===el)).toBe(true);
  80  |  await editor.press('Control+Shift+P');await edge(page,mult!).dblclick();await expect(view(page,mult!)).toHaveAttribute('data-basic-height-mode','auto');await edge(page,mult!).dblclick();await expect(view(page,mult!)).toHaveAttribute('data-basic-height-mode','fixed');expect((await surface(page,mult!).boundingBox())!.height).toBeCloseTo(chosen,0);await check(mult!);
  81  |  await page.screenshot({path:test.info().outputPath('block-control-panel-editing.png'),fullPage:true});
  82  |  await editor.press('Control+Enter');expect(await snapshot(page)).toEqual(before);
  83  |  await surface(page,mult!).click({position:{x:30,y:12}});await surface(page,mult!).fill('Сохранённое изменение');await surface(page,mult!).press('Control+Enter');await awaitSaved(page);
  84  |  const saved=(await snapshot(page)).snapshot.blocks.find(block=>block.uuid===mult!)!,original=before.snapshot.blocks.find(block=>block.uuid===mult!)!;
  85  |  expect(saved.createdAt).toBe(original.createdAt);expect(saved.updatedAt).toBeGreaterThan(original.updatedAt!);await check(mult!);
  86  |  await page.reload();await check(mult!);expect((await snapshot(page)).snapshot.blocks.find(block=>block.uuid===mult!)).toEqual(saved);
  87  | });
  88  | 
  89  | test('chosen height and full-width square resize edge survive editing focus navigation and reload',async({page})=>{
  90  |   const [id,other]=await seed(page,[doc(...Array.from({length:15},(_,i)=>p(`Строка ${i}`))),doc(p('Другой блок'))]);
  91  |   const before=await snapshot(page);
  92  |   await dragEdge(page,id!,105);const chosen=(await surface(page,id!).boundingBox())!.height;
  93  |   await surface(page,id!).click({position:{x:20,y:15}});
  94  |   await expect(row(page,id!).locator('[contenteditable=true]')).toBeVisible();
  95  |   await expect(edge(page,id!)).toHaveCount(1);
  96  |   expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  97  |   for(const active of [true,false,true]) {
  98  |     if(active)await surface(page,id!).click({position:{x:20,y:15}});else await surface(page,other!).click();
  99  |     await edge(page,id!).hover();
  100 |     await expect.poll(()=>edge(page,id!).evaluate(el=>({height:getComputedStyle(el,'::after').height,left:getComputedStyle(el,'::after').left,right:getComputedStyle(el,'::after').right,color:getComputedStyle(el,'::after').backgroundColor}))).toEqual({height:'3px',left:'0px',right:'0px',color:'rgb(89, 122, 97)'});
  101 |     const corners=await view(page,id!).evaluate(el=>{const c=getComputedStyle(el);return [c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomLeftRadius,c.borderBottomRightRadius];});
  102 |     expect(corners).toEqual(['0px','0px','0px','0px']);
  103 |     expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  104 |   }
  105 |   await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  106 |   await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  107 |   expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  108 |   await page.getByRole('link',{name:'Проекты',exact:true}).click();await page.getByRole('link',{name:'Журнал',exact:true}).first().click();
  109 |   await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  110 |   await page.reload();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  111 |   expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  112 |   expect(await snapshot(page)).toEqual(before);
  113 | });
  114 | 
  115 | test('text-end triangle only for clipped text expands all and returns to chosen height in editing',async({page})=>{
  116 |   const [short,id]=await seed(page,[doc(p('Всё видно')),doc(...Array.from({length:90},(_,i)=>p(i===89?'Последняя строка':`Строка ${i} ${'текст '.repeat(25)}`)))]);
  117 |   const before=await snapshot(page);
  118 |   const disclosure=()=>row(page,id!).locator('.basic-text-disclosure > summary');
  119 |   await expect(row(page,short!).locator('.basic-text-disclosure')).toHaveCount(0);
  120 |   await expect(row(page,id!).locator('.content-fold-toggle,.block-expand')).toHaveCount(0);
  121 |   await dragEdge(page,id!,97);const chosen=(await surface(page,id!).boundingBox())!.height;
  122 |   await expect(disclosure()).toHaveAttribute('data-direction','right');
  123 |   await expect(disclosure()).toHaveCSS('color','rgb(148, 163, 184)');
  124 |   await disclosure().click();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  125 |   await expect(disclosure()).toHaveCount(0);
  126 |   expect((await surface(page,id!).boundingBox())!.height).toBeGreaterThan(2000);
  127 |   await surface(page,id!).locator('p').first().click();const editor=row(page,id!).locator('[contenteditable=true]');
  128 |   await expect(disclosure()).toHaveAttribute('data-direction','left');
  129 |   await editor.evaluate(el=>Reflect.set(window,'__heightEditor',el));
  130 |   await disclosure().scrollIntoViewIfNeeded();
  131 |   const marker=(await disclosure().boundingBox())!,last=await editor.locator('p').last().evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);const b=r.getBoundingClientRect();return {right:b.right,top:b.top,bottom:b.bottom};});
  132 |   expect(marker.x).toBeGreaterThanOrEqual(last.right);expect(marker.x-last.right).toBeLessThan(8);
  133 |   expect(marker.y+marker.height/2).toBeGreaterThan(last.top);expect(marker.y+marker.height/2).toBeLessThan(last.bottom);
  134 |   await disclosure().click();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','preview');
  135 |   expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  136 |   expect(await editor.evaluate(el=>Reflect.get(window,'__heightEditor')===el)).toBe(true);await expect(editor).toBeFocused();
  137 |   await edge(page,id!).dblclick();await expect(view(page,id!)).toHaveAttribute('data-basic-mode','full');
  138 |   await edge(page,id!).dblclick();expect((await surface(page,id!).boundingBox())!.height).toBeCloseTo(chosen,0);
  139 |   expect(await snapshot(page)).toEqual(before);
  140 | });
  141 | 
  142 | test('text-end disclosure tracks fitting content width font and editing without serializing controls',async({page})=>{
  143 |   const [id]=await seed(page,[multi()]);
  144 |   const marker=()=>row(page,id!).locator('.basic-text-disclosure > summary');
  145 |   await expect(marker()).toHaveAttribute('data-direction','right');
  146 |   const first=await surface(page,id!).locator('p').first().evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);return r.getBoundingClientRect().right;});
  147 |   expect((await marker().boundingBox())!.x-first).toBeGreaterThanOrEqual(0);expect((await marker().boundingBox())!.x-first).toBeLessThan(8);
```