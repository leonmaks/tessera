import { expect, it } from 'vitest';
import { parseRoute, hrefFor, isFirstPartyPath } from '../../packages/domain/src/routes.js';
import * as domain from '../../packages/domain/src/index.js';

// Red baseline for add-journal-and-pages-navigation (tasks 1.1): packages/domain/src/routes.ts does
// not exist yet, so this file MUST fail because the routing module cannot be resolved — never
// because an assertion was softened.
// Pinned contract choices (design D1/D2): the route table is closed and matched literally, so
// `hrefFor` is the only serializer and always emits the canonical lowercase form without a query or
// a fragment; a single trailing slash is normalized instead of inventing a second route; a date is
// canonical ISO *and* a real calendar day, which is strictly narrower than the protocol shape and
// is what makes /journal/2026-13-45 refuse; identifiers are validated exactly as editor-protocol.ts
// validates them, without case folding.

const uuid = '018f3c2e-7b9a-7a51-9c6f-4f7bd2f3c1aa';

it('WS18 admits only the two literal workspace roots', () => {
  expect(parseRoute('/projects')).toEqual({ kind: 'projects-index' });
  expect(parseRoute('/knowledge')).toEqual({ kind: 'knowledge-index' });
  expect(parseRoute('/projects/')).toEqual({ kind: 'projects-index' });
  for (const path of ['/Projects', '/projects/extra', '/projects%2f', '/knowledge?x=1', '//knowledge']) {
    expect(parseRoute(path)).toBeUndefined(); expect(isFirstPartyPath(path)).toBe(false);
  }
});

it('parses the canonical journal day address and serializes exactly the same path', () => {
  expect(parseRoute('/journal/2026-10-26')).toEqual({ kind: 'journal-day', date: '2026-10-26' });
  expect(hrefFor({ kind: 'journal-day', date: '2026-10-26' })).toBe('/journal/2026-10-26');
});

it('maps the feed address and both legacy entry points onto the journal feed', () => {
  expect(parseRoute('/journal')).toEqual({ kind: 'journal-feed' });
  expect(parseRoute('/')).toEqual({ kind: 'journal-feed' });
  expect(parseRoute('/index.html')).toEqual({ kind: 'journal-feed' });
  expect(hrefFor({ kind: 'journal-feed' })).toBe('/journal');
});

it('maps the ordinary page navigator and the ordinary page address', () => {
  expect(parseRoute('/pages')).toEqual({ kind: 'pages-index' });
  expect(hrefFor({ kind: 'pages-index' })).toBe('/pages');
  expect(parseRoute(`/pages/${uuid}`)).toEqual({ kind: 'page', uuid });
  expect(hrefFor({ kind: 'page', uuid })).toBe(`/pages/${uuid}`);
});

// add-sidebar-resize S14: the settings screen is a first-party address like the others — closed
// literal table entry, same trust predicate, no query or fragment tolerance.
it('maps the settings screen onto /settings both ways', () => {
  expect(parseRoute('/settings')).toEqual({ kind: 'settings' });
  expect(parseRoute('/settings/')).toEqual({ kind: 'settings' });
  expect(hrefFor({ kind: 'settings' })).toBe('/settings');
  expect(isFirstPartyPath('/settings')).toBe(true);
  expect(parseRoute('/Settings')).toBeUndefined();
  expect(parseRoute('/settings/extra')).toBeUndefined();
  expect(parseRoute('/settings?x=1')).toBeUndefined();
});

it('refuses a date that is not a canonical calendar day', () => {
  for (const path of ['/journal/2026-1-5', '/journal/2026-13-45', '/journal/2026-02-30', '/journal/2026-00-10', '/journal/%32026-10-26', '/journal/2026-10-26T00']) {
    expect(parseRoute(path)).toBeUndefined();
  }
});

it('refuses malformed identifiers, extra segments and foreign paths', () => {
  for (const path of ['/pages/not-a-uuid', '/pages/x', `/pages/${uuid}/extra`, '/journal/2026-10-26/extra', '/journal/2026-10-26/edit', '/foreign', '/foreign.html', '/journal/../etc', '/journal-old', '', 'journal']) {
    expect(parseRoute(path)).toBeUndefined();
  }
});

it('refuses any address carrying a query or a fragment', () => {
  for (const path of ['/journal?x=1', '/journal/2026-10-26?x=1', '/pages?next=//evil', `/pages/${uuid}#draft`, '/index.html?next=//evil']) {
    expect(parseRoute(path)).toBeUndefined();
  }
});

it('normalizes a single trailing slash and matches the table case-sensitively', () => {
  expect(parseRoute('/journal/')).toEqual({ kind: 'journal-feed' });
  expect(parseRoute('/pages/')).toEqual({ kind: 'pages-index' });
  expect(parseRoute('/journal/2026-10-26/')).toEqual({ kind: 'journal-day', date: '2026-10-26' });
  expect(parseRoute('//journal')).toBeUndefined();
  expect(parseRoute('/Journal')).toBeUndefined();
  expect(parseRoute('/PAGES')).toBeUndefined();
});

it('keeps the first-party predicate in step with the parser over the closed table', () => {
  const accepted = ['/', '/index.html', '/journal', '/journal/2026-10-26', '/pages', `/pages/${uuid}`, '/settings'];
  const refused = ['/journal/2026-1-5', '/journal/2026-13-45', '/journal/%32026-10-26', '/pages/not-a-uuid', '/journal/2026-10-26/extra', '/foreign', '/journal?x=1', '/Journal', '/journal/../etc'];
  for (const path of accepted) {
    expect(isFirstPartyPath(path)).toBe(true);
    const route = parseRoute(path);
    expect(route).toBeDefined();
    expect(isFirstPartyPath(hrefFor(route!))).toBe(true);
  }
  for (const path of refused) expect(isFirstPartyPath(path)).toBe(false);
});

it('re-exports the routing surface from the package entry', () => {
  expect(typeof domain.parseRoute).toBe('function');
  expect(typeof domain.hrefFor).toBe('function');
  expect(typeof domain.isFirstPartyPath).toBe('function');
});

// PJ37: additive literal routes; every predecessor assertion below remains intact.
it.each([
  [`/projects/${uuid}`, { kind: 'project', uuid }],
  [`/projects/${uuid}/journal`, { kind: 'project-journal', uuid }],
  [`/projects/${uuid}/journal/${uuid}`, { kind: 'project-event', projectUuid: uuid, uuid }],
  [`/events/${uuid}`, { kind: 'event', uuid }],
])('PJ37 admits and round trips %s', (path, expected) => {
  const route = parseRoute(String(path));
  expect(route).toEqual(expected);
  expect(hrefFor(route!)).toBe(path);
  expect(parseRoute(`${path}/`)).toEqual(expected);
});

it('PJ37 refuses malformed spellings beside new shapes', () => {
  for (const path of ['/projects/P', '/events/E', `/Projects/${uuid}`, `/projects/${uuid}/Journal`,
    `/projects/${uuid}/journal/x`, `/projects/${uuid}/journal/${uuid}/extra`, `/events/${uuid}?x=1`,
    `/events/${uuid}#x`, `/events/%30${uuid}`, `/events/${uuid}//`]) {
    expect(parseRoute(path)).toBeUndefined(); expect(isFirstPartyPath(path)).toBe(false);
  }
});

