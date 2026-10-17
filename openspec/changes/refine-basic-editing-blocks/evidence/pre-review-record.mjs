import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
const change = 'openspec/changes/refine-basic-editing-blocks';
const evidence = `${change}/evidence`;
const frozen = [
  'docs/phase-control/CURRENT_PHASE.md', `${change}/proposal.md`, `${change}/design.md`, `${change}/tasks.md`, `${change}/specs/editor-ui/spec.md`,
  `${evidence}/handoff.md`, `${evidence}/reference.json`,
  'apps/web/src/main.tsx','apps/web/src/style.css','apps/web/src/block-content-view.tsx','apps/web/src/block-content-folding.ts','apps/web/src/icons.tsx',
  'openspec/specs/editor-ui/spec.md',
];
const reviewedArtifacts = {};
const digest = path => createHash('sha256').update(readFileSync(path)).digest('hex');
for (const path of frozen) {
  const target = `${evidence}/pre-review-snapshots/${path}`;
  mkdirSync(dirname(target),{recursive:true}); copyFileSync(path,target); reviewedArtifacts[target] = digest(target);
}
for (const path of [
  'AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','upstream/baseline.json','scripts/phase-quality-gate.mjs',
  'openspec/specs/render-subscriptions/spec.md','openspec/specs/tasks-journals/spec.md','openspec/specs/phase-quality-gates/spec.md','openspec/specs/compatibility-oracle/spec.md','openspec/specs/outliner/spec.md','openspec/specs/project-journals/spec.md','openspec/specs/project-journal-runtime/spec.md',
  'tests/unit/block-content-folding.test.ts','tests/unit/block-content-view.test.tsx','tests/property/block-content-folding-invariants.test.ts','tests/e2e/block-content-folding.spec.ts','tests/e2e/directional-arrow-icons.spec.ts','tests/bdd/features/block-content-folding.feature','tests/bdd/steps/block-content-folding.steps.ts','tests/desktop/project-journals.spec.ts',
  `${evidence}/preserved-dependencies.json`,`${evidence}/unit-card.html`,`${evidence}/pre-review.md`,`${evidence}/pre-review-audit.mjs`,`${evidence}/pre-review-record.mjs`,`${evidence}/pre-review-validation.log`,`${evidence}/pre-review-phase-audit.log`,`${evidence}/pre-review-preservation.json`,
]) reviewedArtifacts[path] = digest(path);
const report = {
  gateStatus:'PASS', reviewerContext:'fresh-read-only',
  reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving identifier unavailable)',
  implementationModel:'GPT-6 (Codex, frontier model family)', testFixModel:'GPT-6 (Codex, frontier model family)',
  changeName:'refine-basic-editing-blocks', phase:'07', reviewSession:'basic-blocks-pre-fresh-read-only-2026-10-17-root-basic_blocks_pre', reviewedAt:new Date().toISOString(),
  baseCommit:'d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51', handoff:'PASS',
  preconditions:[
    'Distinct fresh read-only review context with honest frontier-family identity; no implementer self-approval or Qwen impersonation.',
    'Active refine-basic-editing-blocks Phase07 PLANNING; separately reviewed handoff PASS; next phase/archive remain false.',
    'Base d5fa807e6acd4f8f804c4cee58ecfe2897fe7f51 resolves exactly; upstream be800f171172c259d4dd942346e4d247a0783738 and Unit Card digest frozen.',
    'Exact four renderer production paths, five new test/BDD paths; carried arrow work read-only; no worker/domain/protocol/storage changes.',
    'All 8168 preservation hashes match; no inventory coverage omissions; six current source/spec baseline copies exact.',
    'Observable scenarios and unit/property/SSR/browser genuine RED precede related production; approved tests include resize avoiding unrelated draft settlement.',
    'Strict active OpenSpec validation and safe phase audit independently PASS; implementer must run transition pnpm phase:pre after this report.',
    'Frozen reviewer snapshots bind reviewed plans/control/source; substantive plan/scope changes require fresh PRE despite snapshot stability.',
    'Focused/BDD/regression/parity/verify/current desktop/actual day evidence, OpenSpec Verify and independent POST still required before archive.',
  ],
  reviewedArtifacts,
  verification:[{command:'pnpm exec openspec validate refine-basic-editing-blocks --strict',status:'PASS'}, {command:'pnpm check:phase-gate',status:'PASS'}, {command:`node ${evidence}/pre-review-audit.mjs`,status:'PASS',files:8168}],
  limitations:['PRE validates planning only; implementation and genuine RED are pending.','No live-day write, desktop interaction or parity execution is claimed by this PRE.','Exact serving model identifier is unavailable; frontier-family identity is reported honestly.'],
};
writeFileSync(`${evidence}/pre-implementation-gate.json`,`${JSON.stringify(report,null,2)}\n`);
console.log(JSON.stringify({gateStatus:report.gateStatus,handoff:report.handoff,artifacts:Object.keys(reviewedArtifacts).length,report:`${evidence}/pre-implementation-gate.json`}));
