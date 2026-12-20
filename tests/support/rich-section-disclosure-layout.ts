import { expect, type Locator, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import type { ProjectJournalDriver } from './project-journal-ui.js';

const text = (value: string) => ({ type: 'text', text: value });
const p = (value: string) => ({ type: 'paragraph', content: [text(value)] });
const withTrailingBreaks = (value: string) => ({ type: 'paragraph', content: [text(value), { type: 'hardBreak' }, { type: 'hardBreak' }] });
const section = (title: string, body: unknown[], heading = false, open = true, link?: string) => ({
  type: 'details', attrs: { open }, content: [
    { type: 'detailsSummary', ...(heading ? { attrs: { level: 2, style: { fontFamily: 'serif', fontSizeOverride: 20 } } } : {}), content: [link
      ? { ...text(title), marks: [{ type: 'link', attrs: { href: link } }] }
      : text(title)] },
    { type: 'detailsContent', content: body },
  ],
});
export type DisclosureMode = 'reading' | 'editing';
const nestedSaveContent = (bodyText: string) => [p('Intro'), section('Parent', [
  p('Parent body'),
  section('Child heading', [p(bodyText), { type: 'paragraph', content: [] }], true, false),
  section('Closed sibling', [p('Sibling body')], true),
], false, false)];

export async function disclosureFixture(page: Page, driver: ProjectJournalDriver, scenario: 'standard' | 'local-state' | 'blank-lines' | 'linked-title' | 'nested-save' = 'standard') {
  const parent = (await driver.legacy({ kind: 'page.create', title: 'Section gutter ' + randomUUID() })).focus!;
  const id = (await driver.legacy({ kind: 'block.insert', parent, content: 'Intro' })).focus!;
  const link = scenario === 'linked-title' ? new URL('/__tessera_section_link__.txt', page.url()).href : undefined;
  const child = section('Child heading', scenario === 'blank-lines' ? [withTrailingBreaks('Child body')] : [p('Child body')], true, true, link);
  const body = scenario === 'blank-lines'
    ? [withTrailingBreaks('Parent body'), { type: 'paragraph', content: [] }, child]
    : [p('Parent body'), child];
  await driver.legacy({ kind: 'block.content.set', uuid: id, document: {
    type: 'doc', schema: 1,
    content: scenario === 'nested-save' ? nestedSaveContent('Child body') : [
      scenario === 'blank-lines' ? withTrailingBreaks('Intro') : p('Intro'),
      section('Parent', body, false, scenario !== 'local-state'), p('Tail'),
    ],
  } });
  const other = scenario === 'local-state'
    ? (await driver.legacy({ kind: 'block.insert', parent, content: 'Other block' })).focus
    : undefined;
  await driver.go('/pages/' + parent);
  const block = page.locator(`[data-block="${id}"]`);
  await expect(block.locator('p').first()).toHaveText('Intro');
  return { page, driver, block, other, before: await driver.snapshot() };
}
export type DisclosureFixture = Awaited<ReturnType<typeof disclosureFixture>>;

export async function enterDisclosureEditor(f: DisclosureFixture) {
  await f.block.locator('p').first().click();
  await expect(f.block).toHaveAttribute('contenteditable', 'true');
}
export function disclosureParts(f: DisclosureFixture, mode: DisclosureMode, depth: number) {
  const editing = mode === 'editing';
  const section = f.block.locator(editing ? '[data-rich-section]' : '[data-rich-section-read]').nth(depth);
  const toggle = section.locator(editing ? ':scope > button' : ':scope > summary');
  const title = editing ? section.locator(':scope > div > [data-type=detailsSummary]') : toggle;
  const body = section.locator(editing ? ':scope > div > [data-type=detailsContent] > p' : ':scope > div > p').first();
  return { section, toggle, title, body };
}
export async function geometry({ section, toggle, title, body }: ReturnType<typeof disclosureParts>) {
  const textBox = (el: Locator) => el.evaluate(root => {
    const node = document.createTreeWalker(root, NodeFilter.SHOW_TEXT).nextNode();
    if (!node?.parentElement) throw Error('Missing rendered section text');
    const range = document.createRange();
    range.selectNodeContents(node);
    const box = range.getBoundingClientRect();
    const css = getComputedStyle(node.parentElement);
    const section = root.closest('[data-rich-section], [data-rich-section-read]')!.getBoundingClientRect();
    return { x: box.x-section.x, y: box.y-section.y, width: box.width, height: box.height,
      font: css.fontFamily, size: css.fontSize, weight: css.fontWeight, lineHeight: css.lineHeight, color:css.color };
  });
  const glyph = await toggle.evaluate(el => {
    const css = getComputedStyle(el,'::before');
    return { mask: decodeURIComponent(css.maskImage), x: parseFloat(css.left), y: parseFloat(css.top), width: parseFloat(css.width), height: parseFloat(css.height) };
  });
  const guide = await section.evaluate(el => {
    const css = getComputedStyle(el,'::after');
    return css.content === 'none' ? null : { x: parseFloat(css.left), y: parseFloat(css.top), width: parseFloat(css.width), height: parseFloat(css.height) };
  });
  const placement = await section.evaluate(el=>{
    const box=el.getBoundingClientRect(),root=el.closest('.rich-block')!.getBoundingClientRect();
    return {x:box.x-root.x,y:box.y-root.y,width:box.width,height:box.height};
  });
  return { glyph, guide, placement, title: await textBox(title), body: await textBox(body) };
}
function checkCompactGlyph(glyph: { mask: string; width: number; height: number }) {
  expect([glyph.width, glyph.height]).toEqual([12, 12]);
  const units = Number(glyph.mask.match(/viewBox=['"]0 0 (\d+) \d+['"]/)?.[1]);
  const stroke = Number(glyph.mask.match(/stroke-width=['"]([\d.]+)['"]/)?.[1]);
  expect(stroke * glyph.width / units).toBe(1);
}
async function paintedIcon(page: Page, section: Locator, open: boolean) {
  const box = await section.boundingBox();
  if (!box) throw Error('Missing section');
  const height=open?32:24;
  const png = await page.screenshot({ clip: { x: box.x, y: box.y, width: 24, height } });
  const pixels = await page.evaluate(async ({data,height}) => {
    const image = new Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const positions=[[12,7],[12,12],[12,10],...(height>24?[[8,28],[16,28],[11,28],[12,28]]:[])];
    const samples=positions.map(([x,y])=>Array.from(ctx.getImageData(Math.floor(x!*image.width/24),Math.floor(y!*image.height/height),1,1).data).slice(0,3));
    const [left,right,centerLeft,centerRight]=samples.slice(3).map(rgb=>rgb.reduce((a,b)=>a+b,0)/3);
    return {icon:samples.slice(0,3).map(rgb=>Math.max(...rgb)<205),
      rail:height>24?Math.min(left!,right!)-Math.min(centerLeft!,centerRight!):null};
  }, {data:png.toString('base64'),height});
  expect(pixels.icon).toEqual([true,true,!open]);
  if(open)expect(pixels.rail).toBeGreaterThan(5);
}
export async function checkExpandedGutters(f: DisclosureFixture, mode: DisclosureMode) {
  const results = [];
  for (const depth of [0,1]) {
    const parts = disclosureParts(f,mode,depth);
    await expect(parts.body).toBeVisible();
    const measured = await geometry(parts);
    checkCompactGlyph(measured.glyph);
    expect(measured.glyph.mask).toContain('M8 12h8');
    expect(measured.glyph.mask).not.toContain('M12 8v8');
    expect(measured.guide).not.toBeNull();
    expect(measured.guide!.width).toBe(1);
    expect(measured.guide!.x + measured.guide!.width/2).toBe(measured.glyph.x + measured.glyph.width/2);
    expect(measured.guide!.y).toBeGreaterThanOrEqual(measured.glyph.y + measured.glyph.height);
    expect(measured.guide!.height).toBeGreaterThan(0);
    expect(measured.title.x).toBeCloseTo(measured.body.x, 1);
    await paintedIcon(f.page,parts.section,true);
    results.push(measured);
  }
  return results;
}
export async function cycleChildGutter(f: DisclosureFixture, mode: DisclosureMode) {
  const parent = disclosureParts(f,mode,0), child = disclosureParts(f,mode,1);
  const before = await geometry(parent);
  await child.toggle.scrollIntoViewIfNeeded();
  const box=await child.section.boundingBox();
  if(!box)throw Error('Missing child icon location');
  if (mode === 'editing') {
    const target = await child.toggle.boundingBox();
    expect(target && [target.width, target.height]).toEqual([24, 24]);
  }
  // The editor keeps its larger target. Reading delegates pointer input only over the glyph.
  const offset = mode === 'editing' ? 21 : 12;
  await f.page.mouse.click(box.x+offset,box.y+offset);
  await expect(child.section,'Clicking the icon keeps the current reading or editing surface').toBeVisible();
  await expect(child.body).toBeHidden();
  await child.toggle.press('Enter');
  await expect(child.body).toBeVisible();
  await child.toggle.press('Space');
  await expect(child.body).toBeHidden();
  expect(await child.section.evaluate(el=>getComputedStyle(el,'::after').content)).toBe('none');
  const glyph = await child.toggle.evaluate(el => {
    const css = getComputedStyle(el,'::before');
    return { mask: decodeURIComponent(css.maskImage), width: parseFloat(css.width), height: parseFloat(css.height) };
  });
  expect(glyph.mask).toContain('M12 8v8');
  checkCompactGlyph(glyph);
  await paintedIcon(f.page,child.section,false);
  const after = await geometry(parent);
  expect(after.glyph).toEqual(before.glyph);
  expect(after.guide?.x).toBe(before.guide?.x);
  await child.toggle.press('Enter');
  await expect(child.body).toBeVisible();
  expect(await geometry(parent)).toEqual(before);
  expect(await f.driver.snapshot()).toEqual(f.before);
}

export async function toggleOppositeSavedDisclosure(f: DisclosureFixture) {
  const parent = disclosureParts(f, 'reading', 0);
  const child = disclosureParts(f, 'reading', 1);
  await expect(parent.body).toBeHidden();
  await parent.toggle.press('Enter');
  await expect(parent.body).toBeVisible();
  await expect(child.body).toBeVisible();
  await child.toggle.press('Space');
  await expect(child.body).toBeHidden();
}

export async function checkCarriedDisclosure(f: DisclosureFixture) {
  const parent = disclosureParts(f, 'editing', 0);
  const child = disclosureParts(f, 'editing', 1);
  await expect(parent.toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(parent.body).toBeVisible();
  await expect(child.toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(child.body).toBeHidden();
  expect(await f.driver.snapshot()).toEqual(f.before);
}

export async function toggleDisclosureInEditor(f: DisclosureFixture) {
  const parent = disclosureParts(f, 'editing', 0);
  const child = disclosureParts(f, 'editing', 1);
  await expect(parent.body).toBeHidden();
  await parent.toggle.click();
  await expect(child.body).toBeVisible();
  await child.toggle.press('Space');
  await expect(child.body).toBeHidden();
}

export async function leaveDisclosureEditor(f: DisclosureFixture, method: 'confirm' | 'other-block') {
  if (method === 'confirm') await f.block.press('Control+Enter');
  else {
    if (!f.other) throw Error('Missing neighboring block');
    await f.page.locator(`[data-block="${f.other}"]`).click();
  }
  await expect(f.block).toHaveClass(/rich-readonly/);
}

export async function checkReadingDisclosure(f: DisclosureFixture) {
  const parent = disclosureParts(f, 'reading', 0);
  const child = disclosureParts(f, 'reading', 1);
  await expect(parent.section).toHaveAttribute('open', '');
  await expect(parent.body).toBeVisible();
  await expect(child.section).not.toHaveAttribute('open');
  await expect(child.body).toBeHidden();
}

export async function editDisclosureFixtureText(f: DisclosureFixture) {
  await f.block.locator('p').first().click();
  await f.block.press('End');
  await f.page.keyboard.insertText(' updated');
}

export async function checkDisclosureTextSave(f: DisclosureFixture) {
  await expect(f.block.locator('p').first()).toHaveText('Intro updated');
  await checkReadingDisclosure(f);
  const id = await f.block.getAttribute('data-block');
  const previous = f.before.blocks.find(block => block.uuid === id)!;
  const saved = (await f.driver.snapshot()).blocks.find(block => block.uuid === id)!;
  const document = previous.document as { content: unknown[] };
  expect(saved.document).toEqual({ ...document, content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Intro updated' }] }, ...document.content.slice(1)] });
}

export async function reloadDisclosure(f: DisclosureFixture, mode: DisclosureMode) {
  if (mode === 'reading') await toggleOppositeSavedDisclosure(f);
  else {
    await enterDisclosureEditor(f);
    await toggleDisclosureInEditor(f);
  }
  await f.page.reload();
  await expect(f.block).toHaveClass(/rich-readonly/);
  await checkReadingDisclosure(f);
  expect(await f.driver.snapshot()).toEqual(f.before);
}

export async function replaceDisclosureDocument(f: DisclosureFixture) {
  const id = (await f.block.getAttribute('data-block'))!;
  const previous = f.before.blocks.find(block => block.uuid === id)!.document as { content: unknown[] };
  await f.driver.legacy({ kind: 'block.content.set', uuid: id, document: {
    ...previous, content: [p('Replacement'), ...previous.content.slice(1)],
  } });
  const check = async () => {
    await expect(f.block.locator('p').first()).toHaveText('Replacement');
    const parent = disclosureParts(f, 'reading', 0);
    const child = disclosureParts(f, 'reading', 1);
    await expect(parent.section).not.toHaveAttribute('open');
    await expect(child.section).toHaveAttribute('open', '');
  };
  await check();
  await f.page.reload();
  await check();
}

export async function checkReadingHitTargets(f: DisclosureFixture, depth: number) {
  const read = disclosureParts(f, 'reading', depth);
  await expect(read.body).toBeVisible();
  await read.title.scrollIntoViewIfNeeded();
  const box = (await read.section.boundingBox())!;
  const points = await read.title.evaluate((el, { x, y }) => {
    const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode()!;
    const range = document.createRange();
    range.setStart(node, 2);
    range.setEnd(node, 3);
    const bounds = range.getBoundingClientRect();
    const title = { x: bounds.x + bounds.width / 4, y: bounds.y + bounds.height / 2 };
    return {
      title,
      cursors: [
        document.elementFromPoint(x+12,y+12),
        document.elementFromPoint(x+22,y+12),
        document.elementFromPoint(title.x,title.y),
      ].map(hit => hit && getComputedStyle(hit).cursor),
    };
  }, box);
  expect(points.cursors).toEqual(['pointer', 'text', 'text']);
  await f.page.mouse.click(box.x+12,box.y+12);
  await expect(f.block).toHaveClass(/rich-readonly/);
  await expect(read.body).toBeHidden();
  await read.toggle.press('Enter');
  await expect(read.body).toBeVisible();
  await read.toggle.press('Space');
  await expect(read.body).toBeHidden();
  await f.page.mouse.click(points.title.x,points.title.y);
  await expect(f.block).toHaveAttribute('contenteditable', 'true');
  const edit = disclosureParts(f, 'editing', depth);
  await expect(edit.toggle).toHaveAttribute('aria-expanded', 'false');
  await expect.poll(() => edit.title.evaluate(el => {
    const selection = document.getSelection();
    return selection?.anchorNode && el.contains(selection.anchorNode) ? selection.anchorOffset : null;
  })).toBe(2);
  expect(await f.driver.snapshot()).toEqual(f.before);
}

export async function checkLinkedTitle(f: DisclosureFixture) {
  const link = disclosureParts(f, 'reading', 1).title.locator('a[href]');
  const href = (await link.getAttribute('href'))!;
  const context = f.page.context();
  for (const activate of [() => link.press('Enter'), () => link.click({ modifiers: ['Control'] })]) {
    const [destination] = await Promise.all([context.waitForEvent('page'), activate()]);
    await expect(destination).toHaveURL(href);
    await destination.close();
    await expect(f.block).toHaveClass(/rich-readonly/);
  }
  await checkReadingHitTargets(f, 1);
}

export async function saveNestedTextAndReload(f: DisclosureFixture, method: 'confirm' | 'autosave') {
  for (const index of [0, 1, 2]) await disclosureParts(f, 'reading', index).toggle.press('Enter');
  const child = disclosureParts(f, 'reading', 1);
  await expect(child.body).toBeVisible();
  await expect(disclosureParts(f, 'reading', 2).body).toBeHidden();
  expect(await f.driver.snapshot()).toEqual(f.before);
  await enterDisclosureEditor(f);
  const editorBody = disclosureParts(f, 'editing', 1).body;
  await editorBody.click();
  await f.page.keyboard.press('End');
  await f.page.keyboard.insertText(' updated');
  await expect(editorBody).toHaveText('Child body updated');
  if (method === 'confirm') await leaveDisclosureEditor(f, 'confirm');
  const id = await f.block.getAttribute('data-block');
  const saved = async () => (await f.driver.snapshot()).blocks.find(block => block.uuid === id)?.document;
  await expect.poll(saved).toEqual({
    type: 'doc', schema: 1, content: [...nestedSaveContent('Child body updated'), { type: 'paragraph', content: [] }],
  });
  const committed = await f.driver.snapshot();
  expect(committed.revision).toBe(f.before.revision + 1);
  expect(committed.blocks.filter(block => block.uuid !== id)).toEqual(f.before.blocks.filter(block => block.uuid !== id));
  await f.page.reload();
  expect(await f.driver.snapshot()).toEqual(committed);
}

export async function checkReloadedNestedText(f: DisclosureFixture) {
  await expect(disclosureParts(f, 'reading', 0).section).toHaveAttribute('open', '');
  const child = disclosureParts(f, 'reading', 1);
  await expect(child.section).toHaveAttribute('open', '');
  await expect(child.body).toHaveText('Child body updated');
  await expect(child.body).toBeVisible();
  const sibling = disclosureParts(f, 'reading', 2);
  await expect(sibling.section).not.toHaveAttribute('open');
  await expect(sibling.body).toBeHidden();
}

export function measureSectionRows(f: DisclosureFixture, mode: DisclosureMode) {
  return Promise.all([0, 1].map(depth => geometry(disclosureParts(f, mode, depth))));
}

export async function enterThroughTextAfterBlankRows(f: DisclosureFixture) {
  const body = disclosureParts(f, 'reading', 0).body;
  await body.scrollIntoViewIfNeeded();
  const point = await body.evaluate(el => {
    const node = el.firstChild!;
    const range = document.createRange();
    range.setStart(node, 3);
    range.setEnd(node, 4);
    const box = range.getBoundingClientRect();
    return { x: box.left + box.width / 4, y: box.top + box.height / 2 };
  });
  await f.page.mouse.click(point.x, point.y);
  await expect(f.block).toHaveAttribute('contenteditable', 'true');
  await expect.poll(() => f.block.evaluate(el => {
    const selection = document.getSelection();
    return selection?.anchorNode && el.contains(selection.anchorNode)
      ? { text: selection.anchorNode.textContent, offset: selection.anchorOffset }
      : null;
  })).toEqual({ text: 'Parent body', offset: 3 });
}
