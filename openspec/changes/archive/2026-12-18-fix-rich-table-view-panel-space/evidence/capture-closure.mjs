import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync, readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {dirname, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';

const evidence = dirname(fileURLToPath(import.meta.url));
const change = dirname(evidence);
const original = 'openspec/changes/fix-rich-table-view-panel-space';
const archived = relative(process.cwd(), change).replaceAll('\\', '/');
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const inventory = resolve(evidence, 'archive-byte-inventory.json');
const inventoryFile = 'evidence/archive-byte-inventory.json';

function files(dir) {
 return readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
  const path = resolve(dir, entry.name);
  return entry.isDirectory() ? files(path) : [path];
 });
}
if (process.argv.includes('--capture')) {
 assert.equal(archived, original);
 assert(!existsSync(inventory));
 const entries = Object.fromEntries(files(change).map(path => [relative(change, path).replaceAll('\\', '/'), hash(path)]));
 writeFileSync(inventory, JSON.stringify(entries, null, 2) + '\n');
 console.log(JSON.stringify({captured: Object.keys(entries).length}));
 process.exit(0);
}
assert.match(archived, /^openspec\/changes\/archive\/\d{4}-\d{2}-\d{2}-fix-rich-table-view-panel-space$/);
assert(!existsSync(original));
const entries = JSON.parse(readFileSync(inventory, 'utf8'));
for (const [path, expected] of Object.entries(entries)) assert.equal(hash(resolve(change, path)), expected, path);
assert(files(change).some(path => relative(change, path).replaceAll('\\', '/') === inventoryFile));
const scope = JSON.parse(readFileSync(resolve(evidence, 'scope.json'), 'utf8'));
const previous = JSON.parse(readFileSync(resolve(evidence, 'inherited-inventory.json'), 'utf8'));
const owns = path => path.startsWith(archived + '/') || scope.scope.includes(path) ||
 scope.processScope.some(p => p === path || p.endsWith('/**') && path.startsWith(p.slice(0, -2)));
const git = args => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.longpaths=true', '-c', 'core.safecrlf=false', ...args], {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
assert.equal(git(['rev-parse', 'HEAD']).trim(), previous.head);
let protectedCount = 0;
for (const e of previous.entries) {
 if (owns(e.path)) continue;
 assert.equal(existsSync(e.path), e.exists, e.path);
 if (e.exists) assert.equal(hash(e.path), e.sha256, e.path);
 protectedCount++;
}
assert.equal(protectedCount, scope.unownedCount);
const inherited = new Set(previous.entries.map(e => e.path));
const changes = new Set([
 ['diff', '--name-only', '-z', previous.head, 'HEAD', '--'],
 ['diff', '--cached', '--name-only', '-z', '--'],
 ['diff', '--name-only', '-z', '--'],
 ['ls-files', '--others', '--exclude-standard', '-z'],
].flatMap(args => git(args).split('\0').filter(Boolean)));
for (const path of changes) assert(owns(path) || inherited.has(path), path);
console.log(JSON.stringify({status: 'PASS', head: previous.head, archived, verifiedArchiveFiles: Object.keys(entries).length, inheritedUnchanged: protectedCount}));
