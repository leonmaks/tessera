import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

const change = 'persist-rich-section-disclosure';
const root = 'openspec/changes/' + change;
const evidence = root + '/evidence';
const archive = 'openspec/changes/archive/2026-11-07-' + change;
const control = 'docs/phase-control/CURRENT_PHASE.md';
const spec = 'openspec/specs/editor-ui/spec.md';
const baselinePath = evidence + '/baseline.json';
const originalPaths = [
  "apps/web/src/main.tsx",
  "apps/web/src/rich-readonly-view.tsx",
  "apps/web/src/style.css",
  "apps/web/src/section-disclosure-preferences.ts",
  "packages/editor-ui/src/rich-block-editor.tsx",
  "packages/editor-ui/src/rich-section-extension.ts",
  "tests/unit/rich-readonly-view.test.tsx",
  "tests/support/rich-section-disclosure-layout.ts",
  "tests/e2e/rich-section-disclosure-layout.spec.ts",
  "tests/e2e/rich-editor-section.spec.ts",
  "tests/bdd/features/rich-section-disclosure-layout.feature",
  "tests/bdd/steps/rich-section-disclosure-layout.steps.ts"
];
const repairPath = 'tests/bdd/steps/rich-editor-section-01.steps.ts';
const stage = process.argv[2];
const repair = ['repair-baseline', 'pre-r2', 'post-r2', 'check'].includes(stage) &&
  (stage === 'repair-baseline' || existsSync(evidence + '/baseline-repair.json'));
const paths = repair ? [...originalPaths, repairPath] : originalPaths;
const policy = ['AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'upstream/baseline.json'];
const artifacts = ['.openspec.yaml', 'proposal.md', 'design.md', 'tasks.md', 'specs/editor-ui/spec.md'];
const hash = path => existsSync(path) ? createHash('sha256').update(readFileSync(path)).digest('hex') : null;
const git = args => execFileSync('git', ['-c', 'core.fsmonitor=false', '-c', 'core.longpaths=true', ...args], { encoding: 'utf8', maxBuffer: 8_000_000 });
const head = git(['rev-parse', 'HEAD']).trim();
const touched = [...new Set([
  ...git(['diff', '--name-only', '-z', 'HEAD', '--']).split('\0'),
  ...git(['ls-files', '--others', '--exclude-standard', '-z']).split('\0'),
])].filter(Boolean).sort();
const owned = p => paths.includes(p) || p === control || p === spec || p.startsWith(root + '/') || p.startsWith(archive + '/');
const actualInherited = Object.fromEntries(touched.filter(p => !owned(p)).map(p => [p, hash(p)]));
const implementation = 'GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)';
const reviewer = 'GPT-6 (Codex, fresh read-only inherited frontier model family; exact serving variant unavailable)';

if (stage === 'repair-baseline') {
  const old = JSON.parse(readFileSync(baselinePath, 'utf8'));
  if (old.head !== head || old.mainSha256 !== hash(spec) || !old.inherited[repairPath] || old.inherited[repairPath] !== hash(repairPath)) throw Error('Unexpected repair preimage');
  const inherited = { ...old.inherited };
  delete inherited[repairPath];
  if (JSON.stringify(inherited) !== JSON.stringify(actualInherited)) throw Error('Inherited paths or hashes changed before repair');
  const post = JSON.parse(readFileSync(evidence + '/post-manifest.json', 'utf8'));
  const owned = Object.fromEntries(Object.values(post).filter(item => originalPaths.includes(item.source)).map(item => [item.source, item.sha256]));
  for (const p of originalPaths.filter(p => !p.startsWith('tests/'))) if (owned[p] !== hash(p)) throw Error('Initial POST production source changed: ' + p);
  owned[repairPath] = hash(repairPath);
  writeFileSync(evidence + '/baseline-repair.json', JSON.stringify({ ...old, inherited, owned }, null, 2) + '\n', { flag: 'wx' });
  const record = readFileSync(control, 'utf8');
  if (!record.includes('PHASE_STATUS: IMPLEMENTATION') || record.split('- ' + repairPath + '\n').length !== 2) throw Error('Unexpected repair control record');
  writeFileSync(control, record.replace('PHASE_STATUS: IMPLEMENTATION', 'PHASE_STATUS: PLANNING')
    .replace('- ' + repairPath + '\n', '').replace('IMPLEMENTATION_SCOPE:\n', 'IMPLEMENTATION_SCOPE:\n- ' + repairPath + '\n'));
} else if (stage === 'baseline') {
  if (!readFileSync(control, 'utf8').includes('PHASE_STATUS: HANDOFF_REQUIRED')) throw Error('Unexpected previous phase state');
  if (head !== '14bb4077f89d4c43be28e6ad2ed57914a8799fed') throw Error('Unexpected baseline commit');
  copyFileSync(control, evidence + '/previous-control.md');
  const baseline = { head, inherited: actualInherited, mainSha256: hash(spec), owned: Object.fromEntries(paths.map(p => [p, hash(p)])) };
  writeFileSync(baselinePath, JSON.stringify(baseline, null, 2) + '\n', { flag: 'wx' });
  const record = [
    '# Phase07 rich section persistent section disclosure', 'ACTIVE_CHANGE: ' + change, 'ACTIVE_PHASE: 07',
    'PHASE_STATUS: PLANNING', 'BASE_COMMIT: ' + head, 'IMPLEMENTATION_MODEL: ' + implementation, 'TEST_FIX_MODEL: ' + implementation,
    'REVIEW_MODEL: ' + reviewer, 'PRE_IMPLEMENTATION_GATE: ' + evidence + '/pre-implementation-gate.json',
    'POST_IMPLEMENTATION_GATE: ' + evidence + '/post-implementation-gate.json', 'NEXT_PHASE_ALLOWED: false', 'ARCHIVE_ALLOWED: false',
    '', 'IMPLEMENTATION_SCOPE:', ...paths.map(p => '- ' + p), '', 'PROCESS_CONTROL_SCOPE:',
    ...[root + '/**', archive + '/**', control, spec].map(p => '- ' + p),
    '# Inherited exact paths for accounting only.', ...Object.keys(actualInherited).map(p => '- ' + p),
  ];
  writeFileSync(control, record.join('\n') + '\n');
} else if (stage === 'pre' || stage === 'pre-r2' || stage === 'post' || stage === 'post-r2' || stage === 'check') {
  const base = JSON.parse(readFileSync(repair ? evidence + '/baseline-repair.json' : baselinePath, 'utf8'));
  if (head !== base.head || JSON.stringify(actualInherited) !== JSON.stringify(base.inherited)) throw Error('Inherited paths or hashes changed');
  if (stage !== 'check' && hash(spec) !== base.mainSha256) throw Error('Main spec changed before synchronization');
  if (stage.startsWith('pre')) {
    for (const p of paths.filter(p => !p.startsWith('tests/'))) if (hash(p) !== base.owned[p]) throw Error('Production changed before PRE: ' + p);
  }
  if (stage !== 'check') {
    const evidenceFiles = readdirSync(evidence, { withFileTypes: true })
      .filter(file => file.isFile() && file.name !== 'previous-control.md' && file.name !== 'baseline.json')
      .map(file => evidence + '/' + file.name);
    const sources = [...paths.filter(existsSync), ...policy, control, spec, ...artifacts.map(p => root + '/' + p), ...evidenceFiles];
    const fingerprints = Object.fromEntries(sources.map(source => {
      const target = evidence + '/' + stage + '-snapshots/' + (source.startsWith(root + '/') ? 'change/' + source.slice(root.length + 1) : source) + (source.endsWith('.log') ? '.txt' : '');
      mkdirSync(dirname(target), { recursive: true });
      if (existsSync(target)) throw Error('Snapshot already exists: ' + target);
      copyFileSync(source, target);
      return [target, { source, sha256: hash(target) }];
    }));
    const manifest = evidence + '/' + stage + '-manifest.json';
    writeFileSync(manifest, JSON.stringify(fingerprints, null, 2) + '\n', { flag: 'wx' });
    console.log(JSON.stringify({ stage, manifest, sha256: hash(manifest), snapshots: sources.length, inherited: Object.keys(base.inherited).length }));
  } else console.log(JSON.stringify({ head, inherited: Object.keys(base.inherited).length, mainSha256: hash(spec) }));
} else throw Error('Use baseline, pre, post or check');
