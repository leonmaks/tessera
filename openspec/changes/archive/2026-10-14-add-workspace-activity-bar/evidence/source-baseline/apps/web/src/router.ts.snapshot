import { hrefFor, parseRoute } from '@tessera-ts/domain';
import type { AppRoute } from '@tessera-ts/domain';

// D4 (add-journal-and-pages-navigation): addresses are real paths written with pushState. A
// pushState never touches the network and never fires the shell's will-navigate guard, so what keeps
// this renderer first-party is not the navigation mechanism but the closed grammar in
// packages/domain/src/routes.ts — the exact table the desktop request handler serves and trustedRenderer
// trusts. This module is the only place that reads or writes the address, so no screen can invent an
// href shape: consumers hand a route value to goTo and get hrefFor's serialization.
type Listener = () => void;
const listeners = new Set<Listener>();
let subscribed = 0;

function emit(): void {
  for (const listener of [...listeners]) listener();
}

/** A primitive string snapshot, so useSyncExternalStore can compare it without caching objects. */
export function currentPath(): string {
  return window.location.pathname;
}

export function currentRoute(): AppRoute | undefined {
  return parseRoute(currentPath());
}

export function subscribeRoutes(listener: Listener): () => void {
  listeners.add(listener);
  // The history listener exists only while somebody renders an address-dependent screen.
  if (subscribed++ === 0) window.addEventListener('popstate', emit);
  return () => {
    listeners.delete(listener);
    if (--subscribed === 0) window.removeEventListener('popstate', emit);
  };
}

function write(href: string, replace: boolean): void {
  if (window.location.pathname !== href) {
    if (replace) window.history.replaceState(null, '', href);
    else window.history.pushState(null, '', href);
  }
  // Re-emitting for the same path is how "stay here and re-resolve" stays expressible; consumers only
  // read, so a repeated notification cannot produce a graph transaction.
  emit();
}

export function goTo(route: AppRoute): void {
  write(hrefFor(route), false);
}

/** Address correction without history pollution (session restore onto a stored page). */
export function replaceRoute(route: AppRoute): void {
  write(hrefFor(route), true);
}

/**
 * The only click this app routes itself: an unmodified left click on a first-party href. Everything
 * else — Ctrl/Middle click, a foreign or malformed href — is left to the browser, which is what keeps
 * «open in new tab» working on a journal link while the shell's window guard denies the popup.
 */
export function routedLinkClick(event: MouseEvent): boolean {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
  const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  const href = anchor?.getAttribute('href');
  if (!href || !href.startsWith('/')) return false;
  const route = parseRoute(new URL(href, window.location.origin).pathname);
  if (route === undefined) return false;
  event.preventDefault();
  goTo(route);
  return true;
}
