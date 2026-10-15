import { hrefFor, parseRoute, type AppRoute } from '@tessera-ts/domain';
import { createWorkspaceNavigation } from './workspace-navigation.js';
const listeners = new Set<() => void>();
const indexKey = 'tesseraHistoryIndex';
const initialEntry = window.location.pathname;
let path = initialEntry;
let generation = 0;
let index = readIndex() ?? 0;
let compensating = false;
let compensation = Promise.resolve();
let compensated: (() => void) | undefined;
let intent: { replace: boolean; pop: boolean; index?: number } = { replace: false, pop: false };
let failedIntent: typeof intent | undefined;
let hooks = { leave: async () => {}, commit: (_path: string) => {}, error: (_error: unknown) => {} };
function readIndex(): number | undefined {
  const value: unknown = window.history.state?.[indexKey];
  return Number.isSafeInteger(value) ? value as number : undefined;
}
function historyState(next: number) {
  const previous: unknown = window.history.state;
  return { ...(typeof previous === 'object' && previous !== null ? previous : {}), [indexKey]: next };
}
window.history.replaceState(historyState(index), '', window.location.href);
function emit() { for (const listener of [...listeners]) listener(); }
function publish(target: string) {
  if (intent.pop) { index = intent.index ?? index; }
  else if (intent.replace) window.history.replaceState(historyState(index), '', target);
  else { index = (readIndex() ?? index) + 1; window.history.pushState(historyState(index), '', target); }
  path = target; generation++; hooks.commit(target); emit();
}
const leave = async () => { await compensation; await hooks.leave(); };
let navigation = createWorkspaceNavigation({ initialPath: path, leave, publish });
let running: Promise<void> | undefined;
function reconcileAddress() {
  if (!compensating && window.location.pathname !== path) {
    const at = readIndex();
    if (at !== undefined && at !== index) {
      compensating = true;
      compensation = new Promise<void>(resolve => { compensated = resolve; });
      window.history.go(index - at);
    }
    else window.history.replaceState(historyState(index), '', path);
  }
}
function fail(error: unknown) {
  failedIntent = intent;
  reconcileAddress();
  hooks.error(error);
}
function observe(job: Promise<void>) {
  if (running === job) return;
  running = job;
  void job.then(reconcileAddress).catch(fail).finally(() => { if (running === job) running = undefined; });
}
window.addEventListener('popstate', () => {
  if (compensating) { compensating = false; compensated?.(); compensated = undefined; return; }
  const at = readIndex();
  intent = { replace: false, pop: true, ...(at === undefined ? {} : { index: at }) };
  observe(navigation.request(window.location.pathname));
});
export function configureNavigation(value: typeof hooks): () => void {
  hooks = value;
  return () => { hooks = { leave: async () => {}, commit: () => {}, error: () => {} }; };
}
export const currentPath = (): string => path;
export const routeGeneration = (): number => generation;
export const isDefaultEntry = (): boolean => initialEntry === '/' || initialEntry === '/index.html';
export const currentRoute = (): AppRoute | undefined => parseRoute(path);
export function subscribeRoutes(listener: () => void): () => void { listeners.add(listener); return () => { listeners.delete(listener); }; }
export function goTo(route: AppRoute): void {
  failedIntent = undefined;
  intent = { replace: false, pop: false };
  observe(navigation.request(hrefFor(route)));
}
export async function retryNavigation(): Promise<void> {
  await compensation;
  if (failedIntent?.pop && failedIntent.index !== undefined && failedIntent.index !== index) {
    window.history.go(failedIntent.index - index); return;
  }
  if (failedIntent?.pop) intent = { replace: true, pop: false };
  observe(navigation.retry());
}
export const hasPendingNavigation = (): boolean => navigation.pendingPath() !== undefined;
/** Bootstrap correction only. User gestures use goTo and the acknowledged leave queue. */
export function replaceRoute(route: AppRoute): void {
  intent = { replace: true, pop: false }; publish(hrefFor(route));
  navigation = createWorkspaceNavigation({ initialPath: path, leave, publish });
}
export function firstPartyLink(event: MouseEvent): AppRoute | undefined {
  if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return undefined;
  const anchor = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[href]') : null;
  const href = anchor?.getAttribute('href');
  return href?.startsWith('/') ? parseRoute(href) : undefined;
}
export function routedLinkClick(event: MouseEvent): boolean {
  const route = firstPartyLink(event);
  if (!route) return false;
  event.preventDefault(); goTo(route); return true;
}
