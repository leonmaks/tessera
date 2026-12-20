import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
const oldRoot = 'openspec/changes/create-nested-sections-at-caret';
const archived = 'openspec/changes/archive/2026-11-06-create-nested-sections-at-caret';
const archiveMode = process.argv.includes('--archived'), root = archiveMode ? archived : oldRoot, e = root + '/evidence';
const relocate = p => archiveMode && p.startsWith(oldRoot + '/') ? archived + p.slice(oldRoot.length) : p;
const read = p => JSON.parse(readFileSync(p, 'utf8').replace(/^\uFEFF/, ''));
const hash = p => existsSync(p) ? createHash('sha256').update(readFileSync(p)).digest('hex') : null;
const check = (p, h) => { if (hash(p) !== h) throw Error('Fingerprint mismatch: ' + p); };
const inherited = read(e + '/inherited-dirty-baseline.json');
const original = read(e + '/starting-sources.json');
const final = read(e + '/final-source-fingerprints.json');
if (Object.keys(inherited.fingerprints).length !== 1452 || Object.keys(final).length !== 14 ||
    Object.keys(final).some(p => !(p in original))) throw Error('Scope changed');
for (const [p,h] of Object.entries({...inherited.fingerprints,...final})) check(p,h);
const reviews = read(e + '/review-index.json');
let snapshots = 0;
for (const {manifest,report,status} of reviews) {
  const m = e + '/' + manifest, r = e + '/' + report, rec = read(r);
  if (rec.manifestSha256 !== hash(m) || rec.gateStatus !== status) throw Error('Review provenance: ' + report);
  const map = read(m);
  if (JSON.stringify(rec.reviewedArtifacts) !== JSON.stringify(Object.fromEntries(Object.entries(map).map(([p,v])=>[p,v.sha256])))) throw Error('Review scope: ' + report);
  for (const [p,v] of Object.entries(map)) { check(relocate(p), v.sha256); snapshots++; }
}
const git = (args,cwd=process.cwd()) => execFileSync('git',['-c','core.fsmonitor=false','-c','core.longpaths=true',...args],{cwd,encoding:'utf8',maxBuffer:16*1024*1024}).trim();
const head = git(['rev-parse','HEAD']), upstream = git(['rev-parse','HEAD'],'.reference/logseq');
if (head !== inherited.baseCommit || upstream !== read('upstream/baseline.json').commit ||
    git(['diff','--name-only','HEAD','--'],'.reference/logseq')) throw Error('Pinned history or tracked upstream changed');
const allowed = new Set([...Object.keys(inherited.fingerprints), ...Object.keys(final), 'docs/phase-control/CURRENT_PHASE.md', 'openspec/specs/editor-ui/spec.md']);
const changed = new Set([
  ...git(['diff','--name-only','-z',inherited.baseCommit,'--']).split('\0'),
  ...git(['ls-files','--others','--exclude-standard','-z']).split('\0'),
].filter(Boolean));
for (const p of changed) if (!allowed.has(p) && !p.startsWith(root+'/')) throw Error('Outside active scope: ' + p);
const tasks = readFileSync(root+'/tasks.md','utf8');
const completed = [...tasks.matchAll(/^- \[[xX]\]/gm)].length, pending = [...tasks.matchAll(/^- \[ \]/gm)].length;
const preview = read(e+'/sync-preview.json');
check('openspec/specs/editor-ui/spec.md',archiveMode?preview.afterSha256:preview.beforeSha256);
if (preview.modified.length !== 2 || preview.totalRequirements !== 135 || preview.unrelatedRequirementsPreserved !== 133) throw Error('Unexpected main spec changes');
const fields = readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8').split(/\r?\n/);
const contains = s => { if (!fields.includes(s)) throw Error('Control mismatch: '+s); };
contains('NEXT_PHASE_ALLOWED: false'); contains('ARCHIVE_ALLOWED: false');
if (archiveMode) {
  if (existsSync(oldRoot) || completed !== 9 || pending) throw Error('Archive/lifecycle incomplete');
  contains('ACTIVE_CHANGE: archive/2026-11-06-create-nested-sections-at-caret');
  contains('PHASE_STATUS: HANDOFF_REQUIRED');
  contains('PRE_IMPLEMENTATION_GATE: '+e+'/pre-implementation-gate.json');
  contains('POST_IMPLEMENTATION_GATE: '+e+'/post-implementation-gate.json');
  for (const [p,h] of Object.entries(read(e+'/archive-relocation.json').originalReportAndManifestBytes)) check(relocate(p),h);
} else {
  if (existsSync(archived) || completed !== 7 || pending !== 2) throw Error('Invalid scoped Verify checkpoint');
  contains('ACTIVE_CHANGE: create-nested-sections-at-caret');
  contains('PHASE_STATUS: IMPLEMENTATION');
}
const record = {status:'PASS',head,upstream,inheritedPaths:Object.keys(inherited.fingerprints).length,
  sourcePaths:Object.keys(final).length,snapshots,changedPaths:changed.size,completed,pending,archiveMode};
writeFileSync(e+(archiveMode?'/archive-integrity.json':'/integrity-before-post.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(record));
