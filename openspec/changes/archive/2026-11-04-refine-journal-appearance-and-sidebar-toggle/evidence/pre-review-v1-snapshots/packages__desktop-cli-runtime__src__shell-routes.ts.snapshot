import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseRoute } from '@tessera-ts/domain';
import { assetPath } from './editor-host.js';

// D4 (add-journal-and-pages-navigation): one resolver decides whether a requested path is a packaged
// asset or a first-party route, so the shell never grows a catch-all document fallback. Asset rules
// are unchanged — assetPath still owns traversal and symlink containment — and a route is accepted
// only through the closed grammar of packages/domain/src/routes.ts, never by a prefix match. A path
// that is neither stays an error: answering it with index.html would make /foreign.html first-party.
export type ShellRequest = { kind: 'asset'; path: string } | { kind: 'route' };

export function resolveShellRequest(webRoot: string, pathname: string): ShellRequest | undefined {
  try {
    const candidate = assetPath(join(webRoot), pathname);
    if (existsSync(candidate) && statSync(candidate).isFile()) return { kind: 'asset', path: candidate };
  } catch {
    // An invalid asset path is simply not an asset; it can still be refused below unless the route
    // grammar recognises it, which is exactly how a first-party deep link reaches the editor.
  }
  return parseRoute(pathname) === undefined ? undefined : { kind: 'route' };
}
