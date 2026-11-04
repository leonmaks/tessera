import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const change='retain-journal-block-height-and-inline-disclosure', root=`openspec/changes/${change}`, e=`${root}/evidence`;
writeFileSync(`${e}/post-reviewed-control.md`,readFileSync('docs/phase-control/CURRENT_PHASE.md'));
const pre=JSON.parse(readFileSync(`${e}/pre-implementation-gate.json`,'utf8'));
const paths=[...Object.keys(pre.reviewedArtifacts),
  ...['.openspec.yaml','proposal.md','design.md','tasks.md','specs/editor-ui/spec.md'].map(p=>`${root}/${p}`),
  ...['main.tsx','style.css','basic-block-view.tsx','basic-block-presentation.ts','basic-block-geometry.ts'].map(p=>`apps/web/src/${p}`),
  'tests/unit/basic-block-view.test.tsx','tests/unit/basic-block-presentation.test.ts','tests/e2e/basic-journal-blocks.spec.ts','tests/bdd/features/journal-block-height.feature','tests/bdd/steps/journal-block-height.steps.ts','tests/parity/editor-ui.test.ts','tests/parity/harness.test.ts',
  ...['pre-implementation-gate.json','post-review.md','post-reviewed-control.md','post-audit.mjs','post-record.mjs','post-integrity.json','post-safe-audit.log','post-strict.log','openspec-verify.md','tdd.md','apply-final.json','status-final.json','preservation-result.json','unit-red.log','unit-final.log','browser-red.log','browser-all-first.log','storage-shape-red.log','keyboard-red.log','keyboard-alignment-red.log','keyboard-green.log','font-red.log','font-green.log','bdd-final.log','regressions.log','verify.log','parity.log','strict-all.log','build.log','check-live.mjs','live-result.json','live.log','live-journal-blocks.png'].map(p=>`${e}/${p}`)];
const reviewedArtifacts=Object.fromEntries([...new Set(paths)].map(p=>{const bytes=readFileSync(p);if(!bytes.length)throw Error(`Empty evidence ${p}`);return [p,createHash('sha256').update(bytes).digest('hex')];}));
const verification=[
  ['pnpm test -- tests/unit/basic-block-presentation.test.ts tests/unit/basic-block-view.test.tsx','unit-final.log','reviewed execution evidence: 11 tests'],
  ['pnpm test:bdd --tags @journal-block-height','bdd-final.log','reviewed execution evidence: 1 scenario invokes complete 12-case Playwright file, retries 0'],
  ['pnpm test:e2e tests/e2e/block-content-folding.spec.ts tests/e2e/day-page-layout.spec.ts tests/e2e/directional-arrow-icons.spec.ts tests/e2e/browser-worker.spec.ts --retries=0','regressions.log','reviewed execution evidence: 33 tests'],
  ['pnpm verify','verify.log','reviewed execution evidence: 143 files / 626 tests, boundaries, specs, gate, typecheck'],
  ['pnpm test:parity','parity.log','reviewed execution evidence: 21 files / 41 tests; explicit provenance preserved'],
  ['pnpm exec openspec validate --all --strict','strict-all.log','reviewed execution evidence: 33 items'],
  ['pnpm build:desktop','build.log','reviewed execution evidence; current outputs match live hashes'],
  [`node ${e}/check-live.mjs`,'live-result.json','reviewed execution evidence: exact snapshot unchanged, revision 107'],
  ['pnpm check:phase-gate','post-safe-audit.log','independently executed in fresh POST context'],
  [`pnpm exec openspec validate ${change} --strict`,'post-strict.log','independently executed in fresh POST context'],
  [`node ${e}/post-audit.mjs`,'post-integrity.json','independently executed: 8334 preservation hashes, 24 PRE hashes, plan/base/upstream/build integrity'],
].map(([command,evidence,notes])=>({command,status:'PASS',evidence:`${e}/${evidence}`,notes}));
const report={gateStatus:'PASS',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',testFixModel:'GPT-6 (Codex, frontier model family)',changeName:change,phase:'07',reviewSession:`/root/journal_height_post ${new Date().toISOString()}`,
preconditions:['Distinct fresh read-only POST role; no production, test, planning, control or prior evidence edits.','Active change is in VERIFICATION with 3/3 tasks complete and operator-defined bounded journal presentation scope.','All 24 frozen PRE fingerprints and 8334 preserved paths independently verified.','Fixed base commit and upstream pin unchanged; approved planning unchanged except task completion.','Required full verification, browser, parity, build and live evidence available and reviewed.'],
reviewedArtifacts,verification,openSpecVerify:'PASS',machineGate:'PASS',machineGateMeaning:'Independent pnpm check:phase-gate safe audit passed; actual pnpm phase:post remains for implementer after finalized report.',parity:'PASS',parityMeaning:'Existing pinned corpus and provenance checks passed; no claim of upstream execution for test-double fixtures or operator-defined visual behavior.',findings:[],postconditions:['Implementation and tests stay in approved scope; prior dependencies remain byte-identical.','Shared read/edit height, persistence, edge geometry and inline disclosure satisfy scoped scenarios with graph and editor identity invariants.','Required checks pass; red/green regression chronology retained without weakening assertions.','Independent safe audit and strict active validation pass; reviewer output fingerprints are nonempty.','Run actual machine POST before any lifecycle progression; no commit, sync, archive or next phase authorized.'],archiveAllowed:true,archiveAuthorization:false,nextPhaseAllowed:false,archiveEligibilityNote:'Technical POST gate eligibility only. Operator forbids archive; control remains ARCHIVE_ALLOWED:false.'};
writeFileSync(`${e}/post-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({gateStatus:report.gateStatus,fingerprintCount:Object.keys(reviewedArtifacts).length}));
