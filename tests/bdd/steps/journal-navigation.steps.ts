import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { After, Given, Then, When } from '@cucumber/cucumber';

// Red baseline for add-journal-and-pages-navigation (tasks 1.3): apps/web/src/journal-views.ts does
// not exist yet, so every scenario here MUST fail because the journal feed, the derived block tree
// and the ordinary-page namespace cannot be resolved — never because an assertion was softened. The
// module is loaded lazily so that the rest of the BDD suite still runs while this one is red. No
// existing step is redefined here; the graph fixture step comes from journal.steps.ts.
type JournalViews = typeof import('../../../apps/web/src/journal-views.js');
let views: JournalViews | undefined;
async function useViews(): Promise<JournalViews> {
  views ??= await import('../../../apps/web/src/journal-views.js');
  return views;
}

interface NavFeedEntry { uuid: string; date: string; blocks: number }

interface JournalNavWorld {
  runtime?: {
    execute(raw: unknown): Promise<{ focus?: string; snapshot: { revision: number; pages: NavPage[]; blocks: NavBlock[] } }>;
    read(): Promise<{ revision: number; pages: NavPage[]; blocks: NavBlock[] }>;
    close(): Promise<void>;
  };
  revision: number;
  days?: Map<string, string>;
  ordinary?: Map<string, string>;
  uuids?: Map<string, string>;
  feed?: NavFeedEntry[];
  collapsed?: Set<string>;
  revisionBefore?: number;
  navigatorCount?: number;
  createdFocus?: string | undefined;
  renameError?: string;
  revisionBeforeRename?: number;
}
interface NavPage { uuid: string; content: string; journalDate?: string | undefined }
interface NavBlock { uuid: string; content: string; parent: string; page: string; order: string }

function maps(world: JournalNavWorld) {
  if (!world.days) Object.defineProperty(world, 'days', { value: new Map<string, string>(), configurable: true });
  if (!world.ordinary) Object.defineProperty(world, 'ordinary', { value: new Map<string, string>(), configurable: true });
  if (!world.uuids) Object.defineProperty(world, 'uuids', { value: new Map<string, string>(), configurable: true });
  return { days: world.days!, ordinary: world.ordinary!, uuids: world.uuids! };
}
async function command(world: JournalNavWorld, commandBody: unknown): Promise<{ focus?: string }> {
  const reply = await world.runtime!.execute({ operationId: randomUUID(), revision: world.revision, command: commandBody });
  world.revision = reply.snapshot.revision;
  return reply;
}
async function state(world: JournalNavWorld) { return world.runtime!.read(); }
const csv = (value: string) => value.split(',').map(entry => entry.trim()).filter(entry => entry.length > 0);
async function dayUuid(world: JournalNavWorld, date: string): Promise<string> {
  const known = maps(world).days.get(date);
  if (known) return known;
  const reply = await command(world, { kind: 'journal.open', date });
  assert.ok(reply.focus);
  maps(world).days.set(date, reply.focus);
  return reply.focus;
}
async function insertBlock(world: JournalNavWorld, parent: string, content: string): Promise<string> {
  const reply = await command(world, { kind: 'block.insert', parent, content });
  assert.ok(reply.focus);
  maps(world).uuids.set(content, reply.focus);
  return reply.focus;
}
async function blockUuid(world: JournalNavWorld, content: string): Promise<string> {
  const known = maps(world).uuids.get(content);
  if (!known) throw new Error(`Неизвестный блок «${content}»`);
  return known;
}
async function readFeed(world: JournalNavWorld): Promise<NavFeedEntry[]> {
  const current = await state(world);
  return (await useViews()).journalFeed(current.pages, current.blocks);
}
async function listedPages(world: JournalNavWorld): Promise<NavPage[]> {
  return (await useViews()).ordinaryPages((await state(world)).pages);
}
async function nodes(world: JournalNavWorld, root: string) {
  return (await useViews()).treeUnder(root, (await state(world)).blocks, world.collapsed);
}

Given('a journal day {string} with no blocks', async function (this: JournalNavWorld, date: string) { await dayUuid(this, date); });
Given('journal days with a block exist for {string}', async function (this: JournalNavWorld, first: string) {
  await insertBlock(this, await dayUuid(this, first), `Запись ${first}`);
});
Given('journal days with a block exist for {string}, {string} and {string}', async function (this: JournalNavWorld, first: string, second: string, third: string) {
  for (const date of [first, second, third]) await insertBlock(this, await dayUuid(this, date), `Запись ${date}`);
});
Given('a journal day {string} with the root blocks {string}', async function (this: JournalNavWorld, date: string, first: string) {
  await insertBlock(this, await dayUuid(this, date), first);
});
Given('a journal day {string} with the root blocks {string} and {string}', async function (this: JournalNavWorld, date: string, first: string, second: string) {
  const day = await dayUuid(this, date);
  await insertBlock(this, day, first);
  await insertBlock(this, day, second);
});
Given('a journal day {string} where the block {string} holds the child blocks {string} and {string}', async function (this: JournalNavWorld, date: string, parent: string, first: string, second: string) {
  const root = await insertBlock(this, await dayUuid(this, date), parent);
  await insertBlock(this, root, first);
  await insertBlock(this, root, second);
});
Given('an ordinary page titled {string} holding a block {string}', async function (this: JournalNavWorld, title: string, content: string) {
  const reply = await command(this, { kind: 'page.create', title });
  assert.ok(reply.focus);
  maps(this).ordinary.set(title, reply.focus);
  await insertBlock(this, reply.focus, content);
});
Given('an ordinary page titled {string} where the block {string} holds the child block {string}', async function (this: JournalNavWorld, title: string, parent: string, child: string) {
  const reply = await command(this, { kind: 'page.create', title });
  assert.ok(reply.focus);
  maps(this).ordinary.set(title, reply.focus);
  await insertBlock(this, await insertBlock(this, reply.focus, parent), child);
});
Given('the graph revision is remembered', async function (this: JournalNavWorld) { this.revisionBefore = (await state(this)).revision; });
Given('the ordinary-page navigator is counted', async function (this: JournalNavWorld) { this.navigatorCount = (await listedPages(this)).length; });

When('the journal feed is read', async function (this: JournalNavWorld) {
  this.revisionBefore = (await state(this)).revision;
  this.feed = await readFeed(this);
});
When('the journal feed is read again', async function (this: JournalNavWorld) { this.feed = await readFeed(this); });
When('I save a block on journal day {string}', async function (this: JournalNavWorld, date: string) {
  await insertBlock(this, await dayUuid(this, date), `Запись ${date}`);
  this.feed = await readFeed(this);
});
When('the nested group of the block {string} is collapsed for this renderer', async function (this: JournalNavWorld, content: string) {
  // The collapse set is renderer state (TESSERA-LOCAL-COLLAPSE), never graph data: it is an input to
  // the derived view, so applying it must not produce a graph transaction.
  if (!this.collapsed) Object.defineProperty(this, 'collapsed', { value: new Set<string>(), configurable: true });
  this.collapsed!.add(await blockUuid(this, content));
});
When('I move the block {string} to the journal day {string}', async function (this: JournalNavWorld, content: string, date: string) {
  await command(this, { kind: 'block.move', uuids: [await blockUuid(this, content)], target: await dayUuid(this, date), placement: 'inside' });
});
When('I create an ordinary page titled {string}', async function (this: JournalNavWorld, title: string) {
  this.revisionBefore = (await state(this)).revision;
  const reply = await command(this, { kind: 'page.create', title });
  this.createdFocus = reply.focus;
});
When('I try to rename that ordinary page to {string}', async function (this: JournalNavWorld, title: string) {
  const uuid = [...maps(this).ordinary.values()].at(-1);
  assert.ok(uuid);
  this.revisionBeforeRename = this.revision;
  try {
    await command(this, { kind: 'page.rename', uuid, title });
    this.renameError = '';
  } catch (error) {
    this.renameError = error instanceof Error ? error.message : String(error);
  }
});

Then('the journal feed lists the days {string}', function (this: JournalNavWorld, expected: string) {
  assert.deepEqual((this.feed ?? []).map(day => day.date), csv(expected));
});
Then('the journal feed does not list the day {string}', function (this: JournalNavWorld, date: string) {
  assert.equal((this.feed ?? []).some(day => day.date === date), false, `день ${date} не должен попадать в ленту`);
});
Then('the journal feed lists only journal days', async function (this: JournalNavWorld) {
  const current = await state(this);
  const days = new Set(current.pages.filter(page => page.journalDate !== undefined).map(page => page.uuid));
  assert.ok((this.feed ?? []).length > 0, 'лента должна что-то показать');
  for (const entry of this.feed ?? []) assert.ok(days.has(entry.uuid), `лента показала не-журнальную страницу ${entry.date}`);
});
Then('the journal feed does not list the ordinary page {string}', async function (this: JournalNavWorld, title: string) {
  const current = await state(this);
  const uuid = current.pages.find(page => page.content === title)?.uuid;
  assert.ok(uuid, `страница «${title}» должна существовать`);
  assert.equal((this.feed ?? []).some(entry => entry.uuid === uuid), false, 'обычная страница не входит в журнал-ленту');
});
Then('reading the journal feed did not advance the graph revision', async function (this: JournalNavWorld) {
  assert.equal((await state(this)).revision, this.revisionBefore, 'чтение ленты не производит транзакций');
});
Then('the journal day {string} shows its root blocks {string}', async function (this: JournalNavWorld, date: string, expected: string) {
  const roots = (await nodes(this, await dayUuid(this, date))).filter(node => node.depth === 0).map(node => node.content);
  assert.deepEqual(roots, csv(expected));
});
Then('the journal day {string} shows the block {string}', async function (this: JournalNavWorld, date: string, content: string) {
  const tree = await nodes(this, await dayUuid(this, date));
  assert.ok(tree.some(node => node.content === content), `блок «${content}» должен быть виден в дереве дня ${date}`);
});
Then('the journal day {string} no longer shows the block {string}', async function (this: JournalNavWorld, date: string, content: string) {
  const tree = await nodes(this, await dayUuid(this, date));
  assert.equal(tree.some(node => node.content === content), false, `перемещённый блок «${content}» не должен остаться в дне ${date}`);
});
Then('on the journal day {string} the child blocks {string} stay grouped under the block {string}', async function (this: JournalNavWorld, date: string, children: string, parent: string) {
  const tree = await nodes(this, await dayUuid(this, date));
  const root = tree.find(node => node.content === parent);
  assert.ok(root, `родительский блок «${parent}» должен быть виден`);
  const group = tree.slice(tree.indexOf(root) + 1).filter(node => node.depth > root.depth);
  assert.deepEqual(group.map(node => node.content), csv(children), 'дочерние блоки идут группой под родителем, а не на уровне дня');
  assert.equal(tree.filter(node => node.depth === root.depth).length, 1, 'вложенные блоки не поднимаются на уровень дня');
});
Then('on the journal day {string} the descendants of the block {string} stay hidden', async function (this: JournalNavWorld, date: string, parent: string) {
  const shown = (await nodes(this, await dayUuid(this, date))).map(node => node.content);
  assert.ok(shown.includes(parent), `свёрнутый блок «${parent}» остаётся видимым`);
  assert.equal(shown.some(content => content === 'Первый' || content === 'Второй'), false, 'потомки свёрнутой группы скрыты');
});
Then('the remembered graph revision did not change', async function (this: JournalNavWorld) {
  assert.equal((await state(this)).revision, this.revisionBefore, 'сворачивание — состояние рендерера, а не транзакция графа');
});
Then('the block {string} keeps its UUID', async function (this: JournalNavWorld, content: string) {
  const current = await state(this);
  const moved = current.blocks.find(block => block.content === content);
  assert.ok(moved, `блок «${content}» остаётся живым`);
  assert.equal(moved.uuid, await blockUuid(this, content), 'перемещение сохраняет UUID');
});
Then('the ordinary page {string} and the journal day {string} are distinct live pages', async function (this: JournalNavWorld, title: string, date: string) {
  const current = await state(this);
  const ordinary = maps(this).ordinary.get(title);
  const day = maps(this).days.get(date);
  assert.ok(ordinary && day, 'обе страницы должны быть живыми');
  assert.notEqual(ordinary, day, 'одно имя не делает две сущности одной страницей');
  assert.equal(current.pages.find(page => page.uuid === ordinary)?.journalDate, undefined, 'обычная страница не получает сорт дня журнала');
  assert.equal(current.pages.find(page => page.uuid === day)?.journalDate, date, 'день журнала остаётся днём журнала');
});
Then('the ordinary-page navigator omits every journal day', async function (this: JournalNavWorld) {
  const listed = await listedPages(this);
  for (const page of listed) assert.equal(page.journalDate, undefined, `день журнала ${page.journalDate} не должен попадать в навигатор страниц`);
  for (const uuid of [...maps(this).days!.values()]) assert.equal(listed.some(page => page.uuid === uuid), false, 'день журнала перечислен среди реальных страниц');
});
Then('the ordinary-page navigator counts {int} pages', async function (this: JournalNavWorld, count: number) {
  assert.equal((await listedPages(this)).length, count);
});
Then('the ordinary-page navigator lists the title {string}', async function (this: JournalNavWorld, title: string) {
  const listed = (await listedPages(this)).map(page => page.content);
  assert.ok(listed.includes(title), `навигатор страниц должен перечислить «${title}»: ${listed.join(' | ')}`);
});
Then('the ordinary-page navigator count is unchanged', async function (this: JournalNavWorld) {
  assert.equal((await listedPages(this)).length, this.navigatorCount, 'коллизия имени не меняет множество реальных страниц');
});
Then('on the ordinary page {string} the block {string} is presented under the block {string}', async function (this: JournalNavWorld, title: string, child: string, parent: string) {
  const tree = await nodes(this, maps(this).ordinary.get(title)!);
  const root = tree.find(node => node.content === parent);
  const leaf = tree.find(node => node.content === child);
  assert.ok(root && leaf, 'оба блока должны быть представлены');
  assert.equal(leaf.depth, root.depth + 1, 'вложенный блок показывается на уровень глубже родителя');
});
Then('the created page is an ordinary page', async function (this: JournalNavWorld) {
  const current = await state(this);
  const created = current.pages.find(page => page.uuid === this.createdFocus);
  assert.ok(created, 'созданная страница разрешается в снапшоте');
  assert.equal(created.journalDate, undefined, 'созданная страница — реальная страница, а не день журнала');
});
Then('the creation advanced the graph revision by exactly one', async function (this: JournalNavWorld) {
  assert.equal((await state(this)).revision, this.revisionBefore! + 1, 'создание страницы — одна операция графа');
});
Then('the creation did not advance the graph revision', async function (this: JournalNavWorld) {
  assert.equal((await state(this)).revision, this.revisionBefore, 'переиспользование занятого имени не производит транзакции');
});
Then('the creation resolves to the journal day {string}', async function (this: JournalNavWorld, date: string) {
  const current = await state(this);
  const day = maps(this).days.get(date);
  assert.ok(day, 'день журнала должен существовать');
  assert.equal(this.createdFocus, day, 'команда создания вернула фокус дня журнала — маршрут обязан выводиться из сорта страницы');
  assert.equal(current.pages.find(page => page.uuid === this.createdFocus)?.journalDate, date);
});
Then('no ordinary page titled {string} exists', async function (this: JournalNavWorld, title: string) {
  assert.deepEqual((await listedPages(this)).filter(page => page.content === title), [], `под адресом реальной страницы не должна появиться страница «${title}»`);
});
Then('the rename is refused and the ordinary page keeps the title {string}', async function (this: JournalNavWorld, title: string) {
  assert.ok(this.renameError && this.renameError.trim().length > 0, 'переименование в занятое имя должно быть отвергнуто с объяснением');
  const current = await state(this);
  const uuid = [...maps(this).ordinary.values()].at(-1);
  assert.equal(current.pages.find(page => page.uuid === uuid)?.content, title, 'отвергнутое переименование не меняет подлинный заголовок');
  assert.equal(current.revision, this.revisionBeforeRename, 'отвергнутое переименование не двигает ревизию');
});
Then('the journal day {string} still resolves to its own page', async function (this: JournalNavWorld, date: string) {
  const reply = await command(this, { kind: 'journal.open', date });
  assert.equal(reply.focus, maps(this).days.get(date), 'запрос дня обязан резолвиться в ту же страницу журнала');
});

After({ tags: '@journal-navigation' }, async function (this: JournalNavWorld) { await this.runtime?.close(); });
