import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

const change = 'grow-journal-blocks-during-input';
const root = `openspec/changes/${change}/`;
const evidence = `${root}evidence/modes-v2/`;
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const preserved = JSON.parse(readFileSync(`${evidence}preserved.json`, 'utf8')).files;
const drift = Object.entries(preserved).filter(([file, expected]) => !existsSync(file) || hash(file) !== expected).map(([file]) => file);
const walk = directory => readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(`${directory}/${entry.name}`) : [`${directory}/${entry.name}`]);
const baselines = walk(`${evidence}baseline`);
const baseline = baselines.map(copy => ({ file: copy.slice(`${evidence}baseline/`.length), matches: hash(copy) === hash(copy.slice(`${evidence}baseline/`.length)) }));
const head = execFileSync('git', ['-c', 'core.fsmonitor=false', 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
const newTestsAbsent = ['tests/e2e/journal-height-modes.spec.ts', 'tests/bdd/features/journal-height-modes.feature', 'tests/bdd/steps/journal-height-modes.steps.ts'].every(file => !existsSync(file));
const audit = { status: drift.length === 0 && baseline.length === 8 && baseline.every(item => item.matches) && newTestsAbsent && head === 'd5fa807e6acd4f8f804c4cee58ecfe2897fe7f51' ? 'PASS' : 'FAIL', preservedCount: Object.keys(preserved).length, drift, baseline, newTestsAbsent, head };
writeFileSync(`${evidence}pre-preservation-audit.json`, JSON.stringify(audit, null, 2) + '\n');
if (audit.status !== 'PASS') throw Error('PRE baseline drift');
const plans = ['docs/phase-control/CURRENT_PHASE.md', ...['.openspec.yaml', 'proposal.md', 'design.md', 'tasks.md', 'specs/editor-ui/spec.md'].map(file => root + file)];
const snapshots = plans.map(file => {
  const destination = `${evidence}pre-snapshots/${file}`;
  if (existsSync(destination)) throw Error(`Immutable snapshot exists: ${destination}`);
  mkdirSync(dirname(destination), { recursive: true }); copyFileSync(file, destination); return destination;
});
const text = `# Revised PRE review: PASS

Fresh distinct read-only reviewer /root/height_modes_pre, GPT-6 (Codex, frontier model family; exact serving model ID unavailable). Only own evidence under modes-v2 was written. This approves the revised automatic/fixed concept, not the superseded input-growth-only PRE.

Initial review found that frozen legacy BDD directly constructs line-mode BasicBlockState and cycles three times. That cannot compile against the new auto/fixed union. Before signing, implementation stopped and planning/control explicitly added both legacy BDD files; their frozen copies preserve the old assertions. Revised plan replaces the obsolete three-state cycle with two toggles retaining the same height invariant. No production or tests were changed during planning. This finding is resolved by scoped planning repair, not a weakened test or concealed baseline drift.

All 8502 preserved hashes and eight source/test/BDD entry baselines match. HEAD/BASE_COMMIT remains d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51. New tests are absent. Only presentation/view/stylesheet and named tests are authorized. Main, editor package, geometry, graph/domain/worker, prior evidence and archived changes remain frozen.

Two durable modes plus a transient reveal fit the frozen main interface. Auto reading derives line; auto editing derives natural full height, including content deletion, wrapping, composition, Enter and paste without a mutation detector or editor remount. Fixed derives chosen height in either pass. The unchanged effective data-basic-mode line/preview/full continues to drive existing geometry and CSS. Prefer a single derived presentation helper. Invalid projections retain full recovery display. Full reveal clears on the true editing-to-reading transition, not merely whenever editing is false, so reading disclosure stays usable and carries into editing. Mode/resize gestures clear reveal and operate on preferred mode. Natural auto editing should not present a meaningless restore triangle. Every geometry change must preserve the current editor DOM and caret.

The 24px by 3px neutral central stroke is decorative on the existing edge; it reflects preferred fixed mode even during temporary reveal, follows delayed hover/immediate focus feedback, and adds no focus stop. Accessible text names the sizing mode. Fixed height is bounded1..6000 CSS pixels; automatic natural full height is not capped. Existing minimum line geometry, midpoint clipping, guide/underline colors, brush and hover timing remain protected.

Validated v2 preferences use graph keys and exact modes; only missing v2 falls back to validated v1. Present-invalid v2 fails safely instead of resurrecting v1. v1 line maps auto; preview/full map fixed retaining height. Writes retain v1 for rollback. Presentation focus, reveal and natural auto height are never persisted. This is local presentation preference adaptation, not an authoritative graph migration or public protocol change.

Required RED unit/property/component and real-browser checks precede source edits. Browser cases must cover empty-line growth, read/edit transitions, rich paste/composition, shrinking, fixed-input clipping, drag from reading/editing, double-click/keyboard toggles, exact retained height, stroke/hover, transient reveal, reload/navigation, stable DOM/caret, main-pane scrolling beyond6000px, semantic graph invariance and untouched ordinary/event behavior. Legacy browser suite remains15, including static font/zoom/midpoint assertions with explicit fixed heights. The changed old expectations are explicitly authorized product deltas, preserved in baseline copies.

Renewed active strict OpenSpec PASS; all37 strict items PASS; safe gate PASS. Fresh actual phase:pre still must pass before any production edits. Focused/BDD, verify, real pinned semantic parity, ordinary/browser-worker/day-page regressions, desktop build, screenshots, preservation, OpenSpec Verify, fresh POST and actual phase:post remain required exits. No commit/archive/sync/next phase is authorized.
`;
writeFileSync(`${evidence}pre-review.md`, text);
const artifacts = ['AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'openspec/specs/editor-ui/spec.md', 'openspec/specs/phase-quality-gates/spec.md', 'upstream/baseline.json', 'apps/web/src/main.tsx', 'packages/editor-ui/src/rich-block-editor.tsx', 'tests/bdd/steps/journal-line-clipping.steps.ts', ...snapshots, ...baselines, `${evidence}preserved.json`, `${evidence}decision.md`, `${evidence}pre-scope-repair.md`, `${evidence}pre-preservation-audit.json`, `${evidence}pre-review.md`, `${evidence}pre-record.mjs`];
const report = {
  gateStatus: 'PASS', reviewerContext: 'fresh-read-only', reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)', implementationModel: 'GPT-6 (Codex, frontier model family)', testFixModel: 'GPT-6 (Codex, frontier model family)', changeName: change, phase: '07', reviewSession: `/root/height_modes_pre ${new Date().toISOString()}`,
  preconditions: [
    'Fresh independent read-only context with honest model family; reviewer writes only own modes-v2 evidence.',
    'Explicit operator decision authorizes auto read one line/edit full, drag fixed, retained-height mode toggle and central stroke.',
    'Legacy BDD scope blocker repaired in plan/control before review signing; eight original baselines and all8502 preserved hashes match, no implementation yet.',
    'Frozen HEAD and BASE_COMMIT d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51; three scoped renderer files plus named tests; main/editor/graph remain frozen.',
    'Two durable modes, transient reveal and derived effective view preserve graph authority, editor identity and rich content; local v2 preference fallback is non-destructive.',
    'Observable BDD, genuine failing unit/property/component/browser regressions must precede production code; preserved15-case browser suite remains intact except explicit product deltas.',
    'Renewed active/all strict validation37items and safe phase audit PASS; actual phase:pre and full implementation exit checks remain mandatory.',
    'No commit/archive/sync/next phase; NEXT_PHASE_ALLOWED and ARCHIVE_ALLOWED remain false.'
  ], reviewedArtifacts: Object.fromEntries(artifacts.map(file => [file, hash(file)]))
};
writeFileSync(`${evidence}pre-implementation-gate.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: audit.status, preservedCount: audit.preservedCount, baselineCount: baseline.length, reviewedArtifacts: artifacts.length }));
