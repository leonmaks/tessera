# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: project-routes.spec.ts >> group event address cannot use descendant preferences as a project owner
- Location: tests\e2e\project-routes.spec.ts:21:37

# Error details

```
Error: expect(locator).toContainText(expected) failed

Locator: locator('main .not-found')
Expected substring: "Проект"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toContainText" locator('main .not-found') with timeout 5000ms
  - waiting for locator('main .not-found')

```

```yaml
- banner:
  - button "Показать/скрыть левый сайдбар" [expanded]
  - button "Назад"
  - button "Вперёд"
  - button "Поиск на панели"
  - status
  - button "Ещё"
  - button "Показать/скрыть правый сайдбар" [disabled]
- navigation "Разделы":
  - link "Журнал":
    - /url: /journal
  - link "Проекты":
    - /url: /projects/e8fa519a-84fe-496a-8a2d-3824261a05f7/journal/7fc597c2-86f0-44a2-b973-dc2651703d16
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
    - list:
      - listitem:
        - button "Свернуть Group scope 1792047055894" [expanded]: ⌄
        - link "Group scope 1792047055894":
          - /url: /projects/e8fa519a-84fe-496a-8a2d-3824261a05f7
        - text: Группа
        - list:
          - listitem:
            - button "Развернуть Child scope 1792047055991": ›
            - link "Child scope 1792047055991":
              - /url: /projects/00e0e183-600d-48b4-bba7-c3543180f583
            - text: Проект
            - link "Журнал":
              - /url: /projects/00e0e183-600d-48b4-bba7-c3543180f583/journal
      - listitem:
        - button "Развернуть Group scope 1792047048358": ›
        - link "Group scope 1792047048358":
          - /url: /projects/7a9ad165-1b5d-43ae-8cb9-5483d84f30d7
        - text: Группа
    - heading "События журнала" [level=3]
    - group:
      - text: 2031-03-19
      - link "Заметка":
        - /url: /projects/e8fa519a-84fe-496a-8a2d-3824261a05f7/journal/7fc597c2-86f0-44a2-b973-dc2651703d16
- separator "Изменить ширину боковой панели"
- main:
  - article:
    - link "Журнал":
      - /url: /journal
    - text: /
    - link "Заметка":
      - /url: /events/7fc597c2-86f0-44a2-b973-dc2651703d16
    - text: ·
    - link "Страница события":
      - /url: /pages/7fc597c2-86f0-44a2-b973-dc2651703d16
    - text: Заметка Название события
    - textbox "Название события": Заметка
    - text: Дата записи
    - textbox "Дата записи": 2031-03-19
    - text: Время встречи
    - textbox "Время встречи"
    - region "Связанные проекты":
      - heading "Проекты и инициативы" [level=3]
      - link "Child scope 1792047055991":
        - /url: /projects/00e0e183-600d-48b4-bba7-c3543180f583
      - link "Журнал проекта":
        - /url: /projects/00e0e183-600d-48b4-bba7-c3543180f583/journal
      - button "Убрать из проекта Child scope 1792047055991": ×
      - combobox "Добавить проект":
        - option "Связать с проектом…" [selected]
        - option "Child scope 1792047048436"
      - textbox "Название новой темы":
        - /placeholder: Новая тема…
      - combobox "Тип новой темы":
        - option "Инициатива" [selected]
        - option "Проект"
      - button "Создать и связать" [disabled]
    - region "Участники":
      - heading "Участники" [level=3]
      - combobox "Добавить участника":
        - option "Выбрать участника…" [selected]
        - option "Встреча"
        - option "Задача"
        - option "Заметка"
        - option "Заметка (2)"
        - option "Заметка (3)"
        - option "Заметка (4)"
        - option "Заметка (5)"
        - option "Child scope 1792047048436"
        - option "Child scope 1792047055991"
        - option "Group scope 1792047048358"
        - option "Group scope 1792047055894"
        - option "Meeting person 1792047025406"
    - button "Преобразовать во встречу"
    - button "Преобразовать в задачу"
    - button "Свернуть поле Заметки" [expanded]:
      - text: ⌄
      - strong: Заметки
    - button "Свернуть блок" [disabled]
    - button "Выбрать блок": •
    - textbox "Текст блока"
    - button "Развернуть блок на весь экран": ⛶
    - button "+ Добавить блок"
```

# Test source

```ts
  1  | import { test, expect } from '@playwright/test';
  2  | import { ProjectJournalDriver, recoveryReload, id } from '../support/project-journal-ui.js';
  3  | 
  4  | for (const detail of [false, true]) test(`cold missing project ${detail ? 'event' : 'journal'} offers explicit recovery without mutation`, async ({ page }) => {
  5  |   const d = new ProjectJournalDriver(page); const e = await d.capture(); const missing = id(); const before = await d.snapshot();
  6  |   await d.go(`/projects/${missing}/journal${detail ? `/${e.uuid}` : ''}`);
  7  |   await expect(page.locator('main .not-found')).toContainText('Проект');
  8  |   await expect(page.getByRole('link', { name: 'Открыть проекты', exact: true })).toHaveAttribute('href', '/projects');
  9  |   await expect(page.locator('main [data-event], main [data-project-journal]')).toHaveCount(0);
  10 |   await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0);
  11 |   expect(await d.snapshot()).toEqual(before);
  12 | });
  13 | 
  14 | test('same-path project undo replaces the old journal with not-found and no capture controls', async ({ page }) => {
  15 |   const d = new ProjectJournalDriver(page); const p = await d.project(`Removed scope ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  16 |   await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await d.legacy({ kind: 'history.undo' }); const after = await d.snapshot();
  17 |   await expect(page.locator('main .not-found')).toContainText('Проект'); await expect(page.locator('main [data-project-journal]')).toHaveCount(0);
  18 |   await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0); expect(await d.snapshot()).toEqual(after);
  19 | });
  20 | 
  21 | for (const detail of [false, true]) test(`group ${detail ? 'event' : 'journal'} address cannot use descendant preferences as a project owner`, async ({ page }) => {
  22 |   const d = new ProjectJournalDriver(page); const g = await d.project(`Group scope ${Date.now()}`, 'group'); const p = await d.project(`Child scope ${Date.now()}`, 'project', g); const e = await d.capture('note', [p]);
  23 |   const graphId = (await d.identity()).graphId; const before = await d.snapshot();
  24 |   await page.addInitScript(({ graphId, g }) => localStorage.setItem('tessera.project-journal-view.v1', JSON.stringify({ version: 1, graphId, expanded: [g], fields: {}, scopes: {
  25 |     [g]: { kind: 'all', from: '2031-01-01', to: '2031-12-31', selectedDate: '2031-03-19', includeDescendants: true, withoutProject: false },
  26 |   } })), { graphId, g });
> 27 |   await d.go(`/projects/${g}/journal${detail ? `/${e.uuid}` : ''}`); await expect(page.locator('main .not-found')).toContainText('Проект');
     |                                                                                                                    ^ Error: expect(locator).toContainText(expected) failed
  28 |   await expect(d.card(e.uuid)).toHaveCount(0); await expect(page.locator('main [data-project-journal]')).toHaveCount(0);
  29 |   await expect(page.getByRole('button', { name: 'Новая заметка', exact: true })).toHaveCount(0); expect(await d.snapshot()).toEqual(before);
  30 | });
  31 | test('project move drains its pending canonical description before changing the hierarchy',async({page})=>{
  32 |   const d=new ProjectJournalDriver(page);const p=await d.project(`Move draft ${Date.now()}`);const g=await d.project(`Move group ${Date.now()}`,'group');const body=(await d.legacy({kind:'block.insert',parent:p,content:'Описание'})).focus!;await d.go(`/projects/${p}`);
  33 |   await d.edit(body,'Последнее описание');await page.getByRole('combobox',{name:'Родитель проекта',exact:true}).selectOption(g);
  34 |   await expect.poll(async()=>{const frame=await d.query('workspace.projects.tree');return 'nodes'in frame?frame.nodes.find(node=>node.uuid===p)?.parent:undefined;}).toBe(g);
  35 |   expect((await d.snapshot()).blocks.find(block=>block.uuid===body)?.content).toBe('Последнее описание');
  36 | });
  37 | test('a rejected project move can be left for deliberate recovery without blocking navigation',async({page})=>{
  38 |   const d=new ProjectJournalDriver(page);const p=await d.project(`Cycle parent ${Date.now()}`);const q=await d.project(`Cycle child ${Date.now()}`,'project',p);await d.go(`/projects/${p}`);const before=await d.snapshot();
  39 |   await page.getByRole('combobox',{name:'Родитель проекта',exact:true}).selectOption(q);await expect(page.getByRole('alert')).toContainText(/CYCLE/);
  40 |   await page.getByRole('button',{name:'Оставить для восстановления',exact:true}).click();
  41 |   await page.getByRole('navigation',{name:'Разделы'}).getByRole('link',{name:'Журнал',exact:true}).click();await expect(page).toHaveURL(url=>url.pathname==='/journal');
  42 |   await expect(page.getByRole('textbox',{name:'Сохранённое изменение'})).toHaveValue(/project.move/);expect(await d.snapshot()).toEqual(before);
  43 | });
  44 | test('project name input persists before blur and recovers through its semantic operation',async({page})=>{
  45 |   const d=new ProjectJournalDriver(page);const p=await d.project(`Rename draft ${Date.now()}`);await d.go(`/projects/${p}`);
  46 |   await page.getByRole('textbox',{name:'Название проекта',exact:true}).fill('Название проекта до blur');
  47 |   expect(await page.evaluate(()=>localStorage.getItem('tessera.session.v1'))).toContain('Название проекта до blur');
  48 |   await recoveryReload(page);await expect(page.getByRole('textbox',{name:'Название проекта',exact:true})).toHaveValue('Название проекта до blur');
  49 |   expect((await d.snapshot()).pages.find(page=>page.uuid===p)?.content).toBe('Название проекта до blur');
  50 | });
  51 | test('PJ37/38/39 direct project/event routes survive reload and scope mismatch cannot link', async ({ page }) => {
  52 |   const d = new ProjectJournalDriver(page); const p = await d.project(`Routes ${Date.now()}`); const e = await d.capture('note', [p]); const foreign = await d.capture(); const before = await d.snapshot();
  53 |   for (const path of [`/projects/${p}`, `/projects/${p}/journal`, `/projects/${p}/journal/${e.uuid}`, `/events/${e.uuid}`]) {
  54 |     await d.go(path); await page.reload(); await expect(page.locator('main')).not.toContainText('Адрес не найден');
  55 |     await expect(page).toHaveURL(new RegExp(`${path}$`));
  56 |     if (path === `/projects/${p}`) await expect(page.locator(`main [data-project-overview="${p}"]`)).toBeVisible();
  57 |     else if (path === `/projects/${p}/journal`) { await expect(page.locator(`main [data-project-journal="${p}"]`)).toBeVisible(); await expect(d.row(e.uuid)).toBeVisible(); }
  58 |     else { await expect(d.card(e.uuid)).toBeVisible(); await expect(d.body(e.body)).toHaveText('Общие заметки'); }
  59 |   }
  60 |   await d.go(`/projects/${p}/journal/${foreign.uuid}`); await expect(page.locator('.not-found')).toContainText('не связано');
  61 |   await expect(page.getByRole('link', { name: 'Открыть событие', exact: true })).toHaveAttribute('href', `/events/${foreign.uuid}`);
  62 |   expect(await d.snapshot()).toEqual(before);
  63 | });
  64 | test('PJ40 project search and preferences restore without activating editors', async ({ page }) => {
  65 |   const d = new ProjectJournalDriver(page); const p = await d.project(`Preference ${Date.now()}`); await d.go(`/projects/${p}/journal`);
  66 |   await page.getByRole('combobox', { name: 'Виды событий', exact: true }).selectOption('meeting'); await page.getByLabel('С даты', { exact: true }).fill('2031-03-19');
  67 |   await page.getByRole('button', { name: 'Поиск на панели' }).click(); await expect(page.getByRole('textbox', { name: 'Поиск', exact: true })).toBeFocused();
  68 |   await page.reload(); await expect(page.getByRole('combobox', { name: 'Виды событий', exact: true })).toHaveValue('meeting');
  69 |   await expect(page.locator('[contenteditable="true"]')).toHaveCount(0);
  70 | });
  71 | 
```