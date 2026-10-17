import { readFileSync, writeFileSync, copyFileSync, mkdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';

const change = 'grow-journal-blocks-during-input';
const root = `openspec/changes/${change}/`;
const evidence = `${root}evidence/`;
const hash = file => createHash('sha256').update(readFileSync(file)).digest('hex');
const preserved = JSON.parse(readFileSync(`${evidence}preserved.json`, 'utf8')).files;
const drift = Object.entries(preserved).filter(([file, expected]) => !existsSync(file) || hash(file) !== expected).map(([file]) => file);
const sourceFiles = ['apps/web/src/main.tsx', 'apps/web/src/basic-block-view.tsx', 'apps/web/src/basic-block-presentation.ts', 'tests/unit/basic-block-presentation.test.ts', 'tests/e2e/basic-journal-blocks.spec.ts'];
const baseline = sourceFiles.map(file => ({ file, matches: hash(file) === hash(`${evidence}baseline/${file}`) }));
const audit = { status: drift.length === 0 && baseline.every(item => item.matches) ? 'PASS' : 'FAIL', preservedCount: Object.keys(preserved).length, drift, baseline, newBddAbsent: ['tests/bdd/features/journal-input-growth.feature', 'tests/bdd/steps/journal-input-growth.steps.ts'].every(file => !existsSync(file)) };
writeFileSync(`${evidence}pre-preservation-audit.json`, JSON.stringify(audit, null, 2) + '\n');
if (audit.status !== 'PASS' || !audit.newBddAbsent) throw new Error('PRE baseline drift');

const plans = ['docs/phase-control/CURRENT_PHASE.md', ...['.openspec.yaml', 'proposal.md', 'design.md', 'tasks.md', 'specs/editor-ui/spec.md'].map(file => root + file)];
const snapshots = plans.map(file => {
  const destination = `${evidence}pre-snapshots/${file}`;
  if (existsSync(destination)) throw new Error(`Immutable snapshot exists: ${destination}`);
  mkdirSync(dirname(destination), { recursive: true }); copyFileSync(file, destination); return destination;
});
const reportText = `# PRE review: PASS\n\nFresh review context /root/input_growth_pre; GPT-6 (Codex, frontier model family; exact serving model ID unavailable). Only this review's evidence and snapshots were written.\n\nThe operator's input-growth requirement is explicit product behavior. The active Phase07 continuation authorizes exactly three renderer sources, existing focused unit/browser tests and new BDD. All 8505 preserved paths match; five source/test files match entry copies and new BDD is absent. Baseline HEAD remains d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51. Prior changes, stylesheet, editor package, graph/domain code and archived artifacts remain frozen.\n\nThe local onDraft callback covers TipTap document updates, including paste, hard breaks, wrapping and rich/composition changes. Immutable editor.state.doc identity across mutation boundaries is a valid real-edit discriminator. The lifetime mutationIntent flag is not sufficient by itself: unchanged Ctrl+Enter also calls onDraft. Implementation must preserve pre-mutation identity until the matching update and must not let later input capture overwrite it; update callbacks consume identity changes only. Initialization, focus, controls, selection, duplicates and snapshot echoes cannot increment the growth revision.\n\nBasicBlockView consumes growth only during an already-active editing pass. Its observer callbacks remain disclosure-only. A pending growth measurement must be consumed/cancelled when a later manual control wins, so animation-frame timing cannot fight collapse/resize. Use live scrollHeight/clientHeight in logical CSS pixels, grow from the current visible line/preview, never shrink, clear inner scroll after growth, keep stable editor identity, and retain the bounded height when switching to existing natural full mode above6000px. These requirements fit the approved design without any editor-package change.\n\nRequired RED evidence precedes code: pure transition/property tests plus real empty-block Enter/wrap browser regression. Browser coverage must prove Shift+Enter, paste, rich/document composition updates, initial activation and unchanged commit isolation, manual control precedence, persistence, stable DOM/caret, ordinary/event isolation, saved UUID/content and no extra graph mutations. The old post-typing clipping assertion is explicitly superseded; static font/width clipping and all other old assertions stay protected.\n\nActive and all strict OpenSpec validations PASS (37 items); safe phase audit PASS. Required full basic browser BDD, focused tests, ordinary/browser-worker/day-page regressions, verify, real pinned semantic parity, desktop build, screenshot inspection, preservation, OpenSpec Verify and fresh POST remain exit conditions. No archive, sync, commit or next-phase authorization is granted.\n`;
writeFileSync(`${evidence}pre-review.md`, reportText);
const artifacts = ['AGENTS.md', 'docs/IMPLEMENTATION-ROADMAP.md', 'docs/PHASE-QUALITY-GATES.md', 'docs/workflow-models.md', 'openspec/specs/editor-ui/spec.md', 'openspec/specs/phase-quality-gates/spec.md', 'upstream/baseline.json', 'packages/editor-ui/src/rich-block-editor.tsx', ...snapshots, `${evidence}preserved.json`, `${evidence}pre-preservation-audit.json`, `${evidence}pre-review.md`, `${evidence}pre-record.mjs`, ...sourceFiles.map(file => `${evidence}baseline/${file}`)];
const report = {
  gateStatus: 'PASS', reviewerContext: 'fresh-read-only', reviewerModel: 'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)', implementationModel: 'GPT-6 (Codex, frontier model family)', testFixModel: 'GPT-6 (Codex, frontier model family)', changeName: change, phase: '07', reviewSession: `/root/input_growth_pre ${new Date().toISOString()}`,
  preconditions: [
    'Fresh distinct read-only reviewer context; honest family identity; only own PRE evidence/snapshots written.',
    'Explicit operator requirement: empty one-line basic journal blocks grow after local edits so entered text fits; existing controls retain precedence.',
    'Frozen HEAD/BASE_COMMIT d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51; all 8505 preserved hashes and five entry source/test baselines match; no implementation yet.',
    'Exactly three renderer production paths plus scoped unit/browser/BDD tests; CSS/editor package/domain/graph and prior changes remain frozen.',
    'BDD and genuine RED unit/property/browser checks precede production edits; immutable document identity distinguishes actual edits from initialization/control/duplicate commit.',
    'Growth is presentation-only, no shrink, current-visible-height based, bounded persistence or existing natural full mode; later manual gestures cancel pending growth.',
    'Active/all strict OpenSpec and safe gate PASS; actual phase:pre required before implementation; full exit verification and fresh POST remain mandatory.',
    'No commit/archive/sync/next phase; NEXT_PHASE_ALLOWED and ARCHIVE_ALLOWED remain false.'
  ], reviewedArtifacts: Object.fromEntries(artifacts.map(file => [file, hash(file)]))
};
writeFileSync(`${evidence}pre-implementation-gate.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ status: 'PASS', preservedCount: audit.preservedCount, reviewedArtifacts: artifacts.length }));
