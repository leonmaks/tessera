import { z } from 'zod';

// D1 (add-journal-and-pages-navigation): one owner for the shape of a first-party address. The web
// shell, the `tessera:` request handler and trustedRenderer() all read this table, so a second copy
// of the grammar would be a diverging contract in which the shell calls an address first-party while
// the router does not. The table is closed and matched literally: `hrefFor` is the only serializer,
// which is what keeps an upper-case spelling or a percent-encoded segment out of the trust set that
// guards the close handshake, the navigation guard and Markdown export.
export type AppRoute =
  | { kind: 'journal-feed' }
  | { kind: 'journal-day'; date: string }
  | { kind: 'pages-index' }
  | { kind: 'projects-index' }
  | { kind: 'project'; uuid: string }
  | { kind: 'project-journal'; uuid: string }
  | { kind: 'project-event'; projectUuid: string; uuid: string }
  | { kind: 'event'; uuid: string }
  | { kind: 'knowledge-index' }
  | { kind: 'page'; uuid: string }
  | { kind: 'settings' };

// Identical to the identifier rule of editor-protocol.ts:3, so an address can never carry an
// identifier the command surface would refuse.
const uuid = z.uuid();
// Same canonical shape as journalDate in editor-protocol.ts:26 and :32, narrowed by calendar
// validity: the protocol shape also admits 2026-13-45, and an address like that must not become a
// route at all (delta «Invalid date address resolves to no day»). A narrowing of the route table
// cannot widen any public contract.
const canonicalDate = /^\d{4}-\d{2}-\d{2}$/;

const isLeap = (year: number): boolean => (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
const lastDayOfMonth = (month: number, year: number): number =>
  month === 2 ? (isLeap(year) ? 29 : 28) : month === 4 || month === 6 || month === 9 || month === 11 ? 30 : 31;

function isCanonicalDate(value: string): boolean {
  if (!canonicalDate.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  return month >= 1 && month <= 12 && day >= 1 && day <= lastDayOfMonth(month, year);
}

export function parseRoute(pathname: string): AppRoute | undefined {
  // Query and fragment are not part of a route, and neither is any percent-encoded spelling: a
  // route is never serialized with them, so admitting them here would make the shell serve the
  // addresses the router cannot resolve (and vice versa).
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return undefined;
  if (pathname.includes('?') || pathname.includes('#') || pathname.includes('%')) return undefined;
  // Exactly one trailing slash is a spelling of the same address, never a new route; a doubled
  // slash stays an unknown path because it names an empty segment.
  const path = pathname.length > 1 && pathname.endsWith('/') && !pathname.endsWith('//') ? pathname.slice(0, -1) : pathname;
  if (path === '/' || path === '/index.html' || path === '/journal') return { kind: 'journal-feed' };
  if (path === '/pages') return { kind: 'pages-index' };
  if (path === '/projects') return { kind: 'projects-index' };
  if (path === '/knowledge') return { kind: 'knowledge-index' };
  // add-sidebar-resize S14: the settings screen is a first-party address like the rest of the table.
  if (path === '/settings') return { kind: 'settings' };
  const segments = path.split('/');
  if (segments[1] === 'projects' && uuid.safeParse(segments[2]).success) {
    const identifier = segments[2]!;
    if (segments.length === 3) return { kind: 'project', uuid: identifier };
    if (segments[3] === 'journal') {
      if (segments.length === 4) return { kind: 'project-journal', uuid: identifier };
      if (segments.length === 5 && uuid.safeParse(segments[4]).success) return { kind: 'project-event', projectUuid: identifier, uuid: segments[4]! };
    }
  }
  if (segments[1] === 'events' && segments.length === 3 && uuid.safeParse(segments[2]).success) return { kind: 'event', uuid: segments[2]! };
  if (path.startsWith('/journal/')) {
    const date = path.slice('/journal/'.length);
    return isCanonicalDate(date) ? { kind: 'journal-day', date } : undefined;
  }
  if (path.startsWith('/pages/')) {
    const identifier = path.slice('/pages/'.length);
    return uuid.safeParse(identifier).success ? { kind: 'page', uuid: identifier } : undefined;
  }
  return undefined;
}

export function hrefFor(route: AppRoute): string {
  switch (route.kind) {
    case 'journal-feed': return '/journal';
    case 'journal-day': return `/journal/${route.date}`;
    case 'pages-index': return '/pages';
    case 'projects-index': return '/projects';
    case 'project': return `/projects/${route.uuid}`;
    case 'project-journal': return `/projects/${route.uuid}/journal`;
    case 'project-event': return `/projects/${route.projectUuid}/journal/${route.uuid}`;
    case 'event': return `/events/${route.uuid}`;
    case 'knowledge-index': return '/knowledge';
    case 'page': return `/pages/${route.uuid}`;
    case 'settings': return '/settings';
  }
}

export function isFirstPartyPath(pathname: string): boolean {
  return parseRoute(pathname) !== undefined;
}
