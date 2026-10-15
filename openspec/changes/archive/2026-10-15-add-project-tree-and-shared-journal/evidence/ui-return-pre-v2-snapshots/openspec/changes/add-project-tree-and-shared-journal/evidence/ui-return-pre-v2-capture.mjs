import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const change = 'openspec/changes/add-project-tree-and-shared-journal';
const evidence = `${change}/evidence`;
const destination = `${evidence}/ui-return-pre-v2-snapshots`;
const repair = 'openspec/changes/archive/2026-10-15-repair-project-journal-query-budget';
const oldPrefix = 'openspec/changes/repair-project-journal-query-budget/';
const worker = 'packages/graph-worker/src/workspace-queries.ts';
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
const write = (p, value) => fs.writeFileSync(p, `${JSON.stringify(value, null, 2)}\n`);
if (fs.existsSync(destination)) throw new Error('Distinct immutable snapshot directory already exists');
const chain = read(`${evidence}/ui-query-repair-chain.json`);
const reviewedArtifacts = {};
const checks = {};
function verify(name, entries, resolve = p => p, historicalWorker = false) {
  const mismatches = [];
  let resolved = 0;
  for (const [p, expected] of Object.entries(entries)) {
    const q = resolve(p);
    if (q !== p) resolved++;
    if (!fs.existsSync(q) || hash(q) !== expected) {
      if (historicalWorker && p === worker && expected === chain.onlyAdmittedSourceOverride.before && hash(q) === chain.onlyAdmittedSourceOverride.after) {
        const original = chain.onlyAdmittedSourceOverride.originalSource;
        if (hash(original) !== expected) throw new Error('Original worker source changed');
        reviewedArtifacts[original] = expected;
        continue;
      }
      mismatches.push(p);
    } else reviewedArtifacts[q] = expected;
  }
  checks[name] = { count: Object.keys(entries).length, archivalPrefixResolutions: resolved, mismatches, historicalWorkerDelta: historicalWorker ? chain.onlyAdmittedSourceOverride : undefined };
  if (mismatches.length) throw new Error(`${name}: ${mismatches.join(', ')}`);
}
if (hash(`${evidence}/ui-prerequisite-preservation.json`) !== chain.originalManifestUneditedSha256) throw new Error('Original manifest edited');
if (hash(chain.originalUiPreBackup) !== chain.originalUiPreSha256) throw new Error('Historical UI PRE edited');
if (hash(`${repair}/evidence/pre-implementation-gate.json`) !== chain.preSha256 || hash(`${repair}/evidence/post-implementation-gate.json`) !== chain.postSha256) throw new Error('Closed repair reports edited');
verify('originalPrerequisites', read(`${evidence}/ui-prerequisite-preservation.json`), undefined, true);
verify('effectivePrerequisites', read(`${evidence}/ui-effective-prerequisite-preservation.json`));
verify('historicalUiPre', read(chain.originalUiPreBackup).reviewedArtifacts, undefined, true);
for (const kind of ['pre', 'post']) {
  const report = `${repair}/evidence/${kind}-implementation-gate.json`;
  verify(`closedRepair${kind}`, read(report).reviewedArtifacts, p => fs.existsSync(p) ? p : p.startsWith(oldPrefix) ? `${repair}/${p.slice(oldPrefix.length)}` : p);
  reviewedArtifacts[report] = hash(report);
}
const originals = read(`${evidence}/ui-original-sources.json`);
if (hash('tests/bdd/features/project-journals.feature') !== originals['tests/bdd/features/project-journals.feature']) throw new Error('Original PJ feature changed');
checks.featureByteExact = true;
checks.predecessorUnitPrefixes = {};
for (const p of ['tests/unit/app-routes.test.ts', 'tests/unit/desktop-policy-close-bounds-zoom.test.ts']) {
  const before = fs.readFileSync(`${evidence}/ui-original-sources/${p}`), now = fs.readFileSync(p);
  const exact = now.subarray(0, before.length).equals(before);
  checks.predecessorUnitPrefixes[p] = exact;
  if (!exact) throw new Error('Predecessor unit source changed');
}
const beforeWs = fs.readFileSync(`${evidence}/ui-original-sources/tests/e2e/workspace-sections.spec.ts`, 'utf8');
const nowWs = fs.readFileSync('tests/e2e/workspace-sections.spec.ts', 'utf8');
const restoredWs = nowWs.replace(/import \{ unavailableProjects \} from '\.\.\/support\/project-journal-ui\.js';\r?\n/, '').replace(/  await unavailableProjects\(page\);\r?\n/g, '');
checks.workspaceGivenInsertions = [...nowWs.matchAll(/await unavailableProjects\(page\)/g)].length;
checks.workspaceOriginalAfterThreeGivenInsertions = restoredWs === beforeWs;
if (checks.workspaceGivenInsertions !== 3 || !checks.workspaceOriginalAfterThreeGivenInsertions) throw new Error('Workspace retained source changed');
const inventory = execFileSync('rg', ['--files', 'apps', 'packages', 'tests', 'docs', 'scripts', 'openspec/specs', change], { encoding: 'utf8' }).split(/\r?\n/).filter(Boolean).map(p => p.replaceAll('\\', '/'));
inventory.push('AGENTS.md', 'upstream/baseline.json', 'package.json', 'pnpm-lock.yaml', 'tsconfig.json', 'cucumber.mjs', 'vite.config.ts', 'playwright.config.ts', 'playwright.electron.config.ts');
const sources = {};
for (const p of [...new Set(inventory)].sort()) {
  if (p.split('/').some(segment => /snapshots$/.test(segment))) continue;
  if (p === `${evidence}/pre-implementation-gate.json` || p === `${evidence}/ui-return-pre-review.md` || p === `${evidence}/ui-return-pre-v2-final-integrity.json`) continue;
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) continue;
  const target = `${destination}/${p}`;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(p, target, fs.constants.COPYFILE_EXCL);
  const sha256 = hash(target);
  sources[p] = { snapshot: target, sha256 };
  reviewedArtifacts[target] = sha256;
}
for (const p of [`${evidence}/ui-prerequisite-preservation.json`, `${evidence}/ui-effective-prerequisite-preservation.json`, chain.originalUiPreBackup, `${evidence}/ui-query-repair-chain.json`]) reviewedArtifacts[p] = hash(p);
const scope = fs.readFileSync('docs/phase-control/CURRENT_PHASE.md', 'utf8').split('IMPLEMENTATION_SCOPE:')[1].split('PROCESS_CONTROL_SCOPE:')[0].split(/\r?\n/).filter(x => x.startsWith('- ')).map(x => x.slice(2));
checks.implementationInventory = scope;
checks.missingScopeSources = scope.filter(p => !fs.existsSync(p));
if (checks.missingScopeSources.length) throw new Error('Missing scope sources');
checks.snapshotCount = Object.keys(sources).length;
checks.upstreamCommit = read('upstream/baseline.json').commit;
checks.head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
write(`${destination}/source-snapshots.json`, sources);
reviewedArtifacts[`${destination}/source-snapshots.json`] = hash(`${destination}/source-snapshots.json`);
write(`${destination}/integrity.json`, checks);
reviewedArtifacts[`${destination}/integrity.json`] = hash(`${destination}/integrity.json`);
write(`${destination}/reviewed-artifacts.json`, reviewedArtifacts);
console.log(JSON.stringify({ snapshots: checks.snapshotCount, fingerprints: Object.keys(reviewedArtifacts).length, scope: scope.length, checks: Object.fromEntries(Object.entries(checks).filter(([key]) => key !== 'implementationInventory')) }, null, 2));
