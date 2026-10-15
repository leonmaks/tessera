# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: project-routes.spec.ts >> removed project preserves held capture text and its intent as read-only recovery input
- Location: tests\e2e\project-routes.spec.ts:4:1

# Error details

```
Error: expect(locator).toHaveValue(expected) failed

Locator: getByRole('textbox', { name: 'Сохранённое изменение', exact: true })
Expected pattern: /event.create/
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveValue" getByRole('textbox', { name: 'Сохранённое изменение', exact: true }) with timeout 5000ms
  - waiting for getByRole('textbox', { name: 'Сохранённое изменение', exact: true })

```

```yaml
- banner:
  - button "Показать/скрыть левый сайдбар" [expanded]
  - button "Назад"
  - button "Вперёд"
  - button "Поиск на панели"
  - status: Сохранение…
  - button "Ещё"
  - button "Показать/скрыть правый сайдбар" [disabled]
- navigation "Разделы":
  - link "Журнал":
    - /url: /journal
  - link "Проекты":
    - /url: /projects
  - link "База знаний":
    - /url: /knowledge
- complementary:
  - link "▧ Tessera":
    - /url: /journal
  - text: ⌕
  - textbox "Поиск":
    - /placeholder: Найти страницу или текст…
  - navigation "Дерево проектов":
    - link "Проекты":
      - /url: /projects
    - list
- separator "Изменить ширину боковой панели"
- main:
  - region "Восстановление черновиков":
    - heading "Восстановление черновиков" [level=2]
    - paragraph: Эти записи требуют вашего решения перед привязкой к графу.
    - textbox "Текст восстановленного черновика": Сохранить при исчезновении проекта
  - alert:
    - text: PROJECT_NOT_FOUND
    - button "Повторить сохранение"
  - heading "Проекты" [level=1]
  - text: Название
  - textbox "Название нового проекта"
  - text: Тип
  - combobox "Тип нового проекта":
    - option "Проект" [selected]
    - option "Инициатива"
    - option "Группа"
  - text: Родитель
  - combobox "Родитель нового проекта":
    - option "Проекты" [selected]
  - button "Создать проект" [disabled]
  - paragraph: Проектов пока нет. Начните с проекта, инициативы или группы.
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { ProjectJournalDriver, recoveryReload, id, holdRequest } from '../support/project-journal-ui.js';
  3  | 
  4  | test('removed project preserves held capture text and its intent as read-only recovery input', async ({ page }) => {
  5  |   const d = new ProjectJournalDriver(page); const p = await d.project(`Held removed scope ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  6  |   const gate = await holdRequest(page, raw => raw.kind === 'workspace.command' && typeof raw.command === 'object' && raw.command !== null && 'kind' in raw.command && raw.command.kind === 'event.create');
  7  |   try {
  8  |     const text = 'Сохранить при исчезновении проекта'; await d.quick('note', text); await expect.poll(gate.entered).toBe(true);
  9  |     await d.legacy({ kind: 'history.undo' }); const after = await d.snapshot(); gate.release();
  10 |     await expect(page.locator('main .not-found')).toContainText('Проект');
  11 |     await expect(page.getByRole('textbox', { name: 'Текст черновика недоступного журнала', exact: true })).toHaveValue(text);
  12 |     await expect(page.getByRole('textbox', { name: 'Создание недоступного журнала', exact: true })).toHaveValue(/event.create/);
  13 |     await expect(page.locator('[contenteditable="true"]')).toHaveCount(0); await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0);
  14 |     expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain(text); expect(await d.snapshot()).toEqual(after);
  15 |     await expect(page.getByRole('button', { name: 'Оставить для восстановления', exact: true })).toBeVisible();
  16 |     await page.getByRole('button', { name: 'Оставить для восстановления', exact: true }).click();
  17 |     await page.getByRole('link', { name: 'Открыть проекты', exact: true }).click(); await expect(page).toHaveURL(url => url.pathname === '/projects');
  18 |     await expect(page.getByRole('textbox', { name: 'Текст восстановленного черновика', exact: true })).toHaveValue(text);
  19 |     expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain(text);
  20 |     expect(await page.evaluate(() => localStorage.getItem('tessera.session.v1'))).toContain('event.create'); expect(await d.snapshot()).toEqual(after);
  21 |     await recoveryReload(page); await expect(page.getByRole('textbox', { name: 'Текст восстановленного черновика', exact: true })).toHaveValue(text);
> 22 |     await expect(page.getByRole('textbox', { name: 'Сохранённое изменение', exact: true })).toHaveValue(/event.create/);
     |                                                                                             ^ Error: expect(locator).toHaveValue(expected) failed
  23 |     await page.getByRole('navigation', { name: 'Разделы' }).getByRole('link', { name: 'Журнал', exact: true }).click(); await expect(page).toHaveURL(url => url.pathname === '/journal');
  24 |     expect(await d.snapshot()).toEqual(after);
  25 |   } finally { await gate.dispose(); }
  26 | });
  27 | 
  28 | for (const detail of [false, true]) test(`cold missing project ${detail ? 'event' : 'journal'} offers explicit recovery without mutation`, async ({ page }) => {
  29 |   const d = new ProjectJournalDriver(page); const e = await d.capture(); const missing = id(); const before = await d.snapshot();
  30 |   await d.go(`/projects/${missing}/journal${detail ? `/${e.uuid}` : ''}`);
  31 |   await expect(page.locator('main .not-found')).toContainText('Проект');
  32 |   await expect(page.getByRole('link', { name: 'Открыть проекты', exact: true })).toHaveAttribute('href', '/projects');
  33 |   await expect(page.locator('main [data-event], main [data-project-journal]')).toHaveCount(0);
  34 |   await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0);
  35 |   expect(await d.snapshot()).toEqual(before);
  36 | });
  37 | 
  38 | test('same-path project undo replaces the old journal with not-found and no capture controls', async ({ page }) => {
  39 |   const d = new ProjectJournalDriver(page); const p = await d.project(`Removed scope ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  40 |   await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await d.legacy({ kind: 'history.undo' }); const after = await d.snapshot();
  41 |   await expect(page.locator('main .not-found')).toContainText('Проект'); await expect(page.locator('main [data-project-journal]')).toHaveCount(0);
  42 |   await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0); expect(await d.snapshot()).toEqual(after);
  43 | });
  44 | 
  45 | for (const detail of [false, true]) test(`group ${detail ? 'event' : 'journal'} address cannot use descendant preferences as a project owner`, async ({ page }) => {
  46 |   const d = new ProjectJournalDriver(page); const g = await d.project(`Group scope ${Date.now()}`, 'group'); const p = await d.project(`Child scope ${Date.now()}`, 'project', g); const e = await d.capture('note', [p]);
  47 |   const graphId = (await d.identity()).graphId; const before = await d.snapshot();
  48 |   await page.addInitScript(({ graphId, g }) => localStorage.setItem('tessera.project-journal-view.v1', JSON.stringify({ version: 1, graphId, expanded: [g], fields: {}, scopes: {
  49 |     [g]: { kind: 'all', from: '2031-01-01', to: '2031-12-31', selectedDate: '2031-03-19', includeDescendants: true, withoutProject: false },
  50 |   } })), { graphId, g });
  51 |   await d.go(`/projects/${g}/journal${detail ? `/${e.uuid}` : ''}`); await expect(page.locator('main .not-found')).toContainText('Проект');
  52 |   await expect(d.card(e.uuid)).toHaveCount(0); await expect(page.locator('main [data-project-journal]')).toHaveCount(0);
  53 |   await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0); expect(await d.snapshot()).toEqual(before);
  54 | });
  55 | test('project move drains its pending canonical description before changing the hierarchy',async({page})=>{
  56 |   const d=new ProjectJournalDriver(page);const p=await d.project(`Move draft ${Date.now()}`);const g=await d.project(`Move group ${Date.now()}`,'group');const body=(await d.legacy({kind:'block.insert',parent:p,content:'Описание'})).focus!;await d.go(`/projects/${p}`);
  57 |   await d.edit(body,'Последнее описание');await page.getByRole('combobox',{name:'Родитель проекта',exact:true}).selectOption(g);
  58 |   await expect.poll(async()=>{const frame=await d.query('workspace.projects.tree');return 'nodes'in frame?frame.nodes.find(node=>node.uuid===p)?.parent:undefined;}).toBe(g);
  59 |   expect((await d.snapshot()).blocks.find(block=>block.uuid===body)?.content).toBe('Последнее описание');
  60 | });
  61 | test('a rejected project move can be left for deliberate recovery without blocking navigation',async({page})=>{
  62 |   const d=new ProjectJournalDriver(page);const p=await d.project(`Cycle parent ${Date.now()}`);const q=await d.project(`Cycle child ${Date.now()}`,'project',p);await d.go(`/projects/${p}`);const before=await d.snapshot();
  63 |   await page.getByRole('combobox',{name:'Родитель проекта',exact:true}).selectOption(q);await expect(page.getByRole('alert')).toContainText(/CYCLE/);
  64 |   await page.getByRole('button',{name:'Оставить для восстановления',exact:true}).click();
  65 |   await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Журнал',exact:true}).click();await expect(page).toHaveURL(url=>url.pathname==='/journal');
  66 |   await expect(page.getByRole('textbox',{name:'Сохранённое изменение'})).toHaveValue(/project.move/);expect(await d.snapshot()).toEqual(before);
  67 | });
  68 | test('project name input persists before blur and recovers through its semantic operation',async({page})=>{
  69 |   const d=new ProjectJournalDriver(page);const p=await d.project(`Rename draft ${Date.now()}`);await d.go(`/projects/${p}`);
  70 |   await page.getByRole('textbox',{name:'Название проекта',exact:true}).fill('Название проекта до blur');
  71 |   expect(await page.evaluate(()=>localStorage.getItem('tessera.session.v1'))).toContain('Название проекта до blur');
  72 |   await recoveryReload(page);await expect(page.getByRole('textbox',{name:'Название проекта',exact:true})).toHaveValue('Название проекта до blur');
  73 |   expect((await d.snapshot()).pages.find(page=>page.uuid===p)?.content).toBe('Название проекта до blur');
  74 | });
  75 | test('PJ37/38/39 direct project/event routes survive reload and scope mismatch cannot link', async ({ page }) => {
  76 |   const d = new ProjectJournalDriver(page); const p = await d.project(`Routes ${Date.now()}`); const e = await d.capture('note', [p]); const foreign = await d.capture(); const before = await d.snapshot();
  77 |   for (const path of [`/projects/${p}`, `/projects/${p}/journal`, `/projects/${p}/journal/${e.uuid}`, `/events/${e.uuid}`]) {
  78 |     await d.go(path); await page.reload(); await expect(page.locator('main')).not.toContainText('Адрес не найден');
  79 |     await expect(page).toHaveURL(new RegExp(`${path}$`));
  80 |     if (path === `/projects/${p}`) await expect(page.locator(`main [data-project-overview="${p}"]`)).toBeVisible();
  81 |     else if (path === `/projects/${p}/journal`) { await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await expect(d.row(e.uuid)).toBeVisible(); }
  82 |     else { await expect(d.card(e.uuid)).toBeVisible(); await expect(d.body(e.body)).toHaveText('Общие заметки'); }
  83 |   }
  84 |   await d.go(`/projects/${p}/journal/${foreign.uuid}`); await expect(page.locator('.not-found')).toContainText('не связано');
  85 |   await expect(page.getByRole('link', { name: 'Открыть событие', exact: true })).toHaveAttribute('href', `/events/${foreign.uuid}`);
  86 |   expect(await d.snapshot()).toEqual(before);
  87 | });
  88 | test('PJ40 project search and preferences restore without activating editors', async ({ page }) => {
  89 |   const d = new ProjectJournalDriver(page); const p = await d.project(`Preference ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  90 |   await page.getByRole('combobox', { name: 'Виды событий', exact: true }).selectOption('meeting'); await page.getByLabel('С даты', { exact: true }).fill('2031-03-19');
  91 |   await page.getByRole('button', { name: 'Поиск на панели' }).click(); await expect(page.getByRole('textbox', { name: 'Поиск', exact: true })).toBeFocused();
  92 |   await page.reload(); await expect(page.getByRole('combobox', { name: 'Виды событий', exact: true })).toHaveValue('meeting');
  93 |   await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  94 | });
  95 | 
```