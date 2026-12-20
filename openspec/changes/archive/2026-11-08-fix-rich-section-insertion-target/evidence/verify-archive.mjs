import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';

const active = 'openspec/changes/fix-rich-section-insertion-target';
const archive = 'openspec/changes/archive/2026-11-08-fix-rich-section-insertion-target';
const evidence = archive + '/evidence';
const read = path => readFileSync(path, 'utf8');
const json = path => JSON.parse(read(path));
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const relocated = path => path.replace(active + '/', archive + '/');
const control = read('docs/phase-control/CURRENT_PHASE.md');
if (existsSync(active) || !control.includes('ACTIVE_CHANGE: archive/2026-11-08-fix-rich-section-insertion-target') ||
    !control.includes('PHASE_STATUS: HANDOFF_REQUIRED') ||
    !control.includes('NEXT_PHASE_ALLOWED: false') || !control.includes('ARCHIVE_ALLOWED: false') ||
    /\n- \[ \]/.test(read(archive + '/tasks.md'))) throw Error('Archive or handoff state is incomplete');
const move = json(evidence + '/archive-relocation.json');
for (const [path, expected] of Object.entries(move.originalReportAndManifestBytes)) {
  if (hash(relocated(path)) !== expected) throw Error('Moved report changed: ' + path);
}
let snapshots = 0;
for (const name of ['pre', 'pre-r2', 'pre-r3', 'pre-r4', 'post']) {
  for (const [path, { sha256 }] of Object.entries(json(evidence + '/' + name + '-manifest.json'))) {
    if (hash(relocated(path)) !== sha256) throw Error('Moved snapshot changed: ' + path);
    snapshots++;
  }
}
const sync = json(evidence + '/sync-result.json');
if (sync.status !== 'SYNCED' || hash(sync.main) !== sync.afterSha256) throw Error('Synced spec differs from review');
console.log(JSON.stringify({ status: 'PASS', archive, snapshots, mainSha256: sync.afterSha256, handoff: 'LOCKED' }));
