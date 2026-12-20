import { expect, type Page } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import type { ProjectJournalDriver } from './project-journal-ui.js';

export const emptyRowCases = ['plain', 'consecutive', 'paragraph', 'nested-title', 'nested-body'] as const;
export type EmptyRowCase = typeof emptyRowCases[number];
const text = (value: string) => ({ type: 'text', text: value });
const br = { type: 'hardBreak' };
const p = (content: unknown[]) => ({ type: 'paragraph', content });
const paragraph = (value: string) => p([text(value)]);
const detail = (title: unknown[], body: unknown[], heading = false) => ({
  type: 'details', attrs: { open: true }, content: [
    { type: 'detailsSummary', ...(heading ? { attrs: { level: 2, style: { fontFamily: 'serif', fontSizeOverride: 20 } } } : {}), content: title },
    { type: 'detailsContent', content: body },
  ],
});

export async function emptyRowFixture(page: Page, driver: ProjectJournalDriver, kind: EmptyRowCase) {
  const enclosing = (title: unknown[], body: unknown[]) => [
    paragraph('Intro'),
    detail([text('Parent')], [paragraph('Parent body'), detail(title, body, true)]),
    paragraph('Tail'),
  ];
  const cases: Record<EmptyRowCase, { inline: unknown[]; document: (row: unknown[]) => unknown[]; selector?: string; marker: number; insertion: number }> = {
    plain: { inline: [text('Start'), br, br, br, text('End')], document: row => [p(row)], marker: 2, insertion: 3 },
    consecutive: { inline: [text('Start'), br, br, br, text('End')], document: row => [
      paragraph('Intro'), { ...p(row), attrs: { align: 'left' } }, paragraph('Tail'),
    ], selector: ':scope > p:nth-child(2)', marker: 2, insertion: 3 },
    paragraph: { inline: [], document: row => [
      { type: 'heading', attrs: { style: { fontSize: 24 } }, content: [text('Intro')] }, p(row), paragraph('Tail'),
    ], selector: ':scope > p:first-of-type', marker: 0, insertion: 0 },
    'nested-title': { inline: [text('Nested heading'), br, br], document: row => enclosing(row, [paragraph('Nested body')]),
      selector: '[data-rich-section-read] [data-rich-section-read] > summary', marker: 2, insertion: 3 },
    'nested-body': { inline: [br, br, text('Nested body')], document: row => enclosing([text('Nested heading')], [p(row)]),
      selector: '[data-rich-section-read] [data-rich-section-read] > div > p', marker: 1, insertion: 1 },
  };
  const { inline, document, selector, marker, insertion } = cases[kind];
  const doc = (row: unknown[]) => ({ type: 'doc', schema: 1, content: document(row) });
  const expected = doc([...inline.slice(0, insertion), text('X'), ...inline.slice(insertion)]);
  const parent = (await driver.legacy({ kind: 'page.create', title: 'Empty row click ' + randomUUID() })).focus!;
  const id = (await driver.legacy({ kind: 'block.insert', parent, content: 'Intro' })).focus!;
  await driver.legacy({ kind: 'block.content.set', uuid: id, document: doc(inline) });
  await driver.go('/pages/' + parent);
  const reading = page.locator(`[data-block="${id}"].rich-readonly`);
  await expect(reading).toBeVisible();
  return { page, driver, id, reading, selector, marker, expected, before: await driver.snapshot() };
}

export type EmptyRowFixture = Awaited<ReturnType<typeof emptyRowFixture>>;

export async function clickEmptyRow(f: EmptyRowFixture) {
  const row = f.selector ? f.reading.locator(f.selector) : f.reading;
  await row.scrollIntoViewIfNeeded();
  if (f.selector) {
    const mark = row.locator('br').nth(f.marker);
    const rectangle = await mark.evaluate(el => {
      el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return el.getBoundingClientRect().toJSON() as DOMRectInit & { x: number; y: number; height: number };
    });
    if (rectangle.height <= 0) throw Error('Missing blank line box');
    await f.page.mouse.click(rectangle.x + 14, rectangle.y + rectangle.height / 2);
  } else {
    const point = await row.evaluate((el, line) => {
      const node = el.firstChild!;
      const range = document.createRange();
      range.setStart(node, 0);
      range.setEnd(node, 1);
      const first = range.getBoundingClientRect();
      return { x: first.x + 14, y: first.y + first.height / 2 + line * Number.parseFloat(getComputedStyle(el).lineHeight) };
    }, f.marker);
    await f.page.mouse.click(point.x, point.y);
  }
  await expect(f.page.locator(`[data-block="${f.id}"][contenteditable=true]`)).toBeFocused();
  expect(await f.driver.snapshot()).toEqual(f.before);
}

export async function typeOnClickedEmptyRow(f: EmptyRowFixture) {
  await f.page.keyboard.insertText('X');
  await f.page.keyboard.press('Control+Enter');
  await expect.poll(async () => (await f.driver.snapshot()).blocks.find(block => block.uuid === f.id)?.document).toEqual(f.expected);
}
