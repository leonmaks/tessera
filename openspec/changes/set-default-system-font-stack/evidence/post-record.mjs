import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const change = 'openspec/changes/set-default-system-font-stack';
const e = `${change}/evidence`;
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
for (const [source, target] of [['docs/phase-control/CURRENT_PHASE.md','post-reviewed-control.md'],[`${change}/tasks.md`,'post-reviewed-tasks.md'],[`${e}/openspec-verify.md`,'post-reviewed-openspec-verify.md']]) copyFileSync(source, `${e}/${target}`);
const pre = JSON.parse(readFileSync(`${e}/pre-implementation-gate.json`,'utf8'));
const reviewedArtifacts = {...pre.reviewedArtifacts};
const paths = ['apps/web/src/style.css', `${change}/.openspec.yaml`, `${change}/proposal.md`, `${change}/design.md`, `${change}/specs/editor-ui/spec.md`, 'tests/e2e/basic-journal-blocks.spec.ts', 'tests/parity/editor-ui.test.ts', ...['pre-implementation-gate.json','machine-pre.log','post-reviewed-control.md','post-reviewed-tasks.md','post-reviewed-openspec-verify.md','apply-before-post.json','font-after.json','check-preservation.mjs','preservation-result.json','three-basic-cases.png','post-review.md','post-record.mjs','post-audit.mjs','post-integrity.json','post-safe-audit.log','post-strict.log','verify.log','parity.log','browser.log','strict-all.log','build.log'].map(f=>`${e}/${f}`)];
for(const path of paths) reviewedArtifacts[path]=hash(path);
const verification = [
 ['pnpm test:e2e tests/e2e/basic-journal-blocks.spec.ts --retries=0','browser.log','12 tests passed; existing geometry, identity and editing regressions'],
 ['pnpm verify','verify.log','143 files / 626 tests passed, specs, boundaries, typecheck and phase audit'],
 ['pnpm test:parity','parity.log','21 files / 41 tests passed; provenance unchanged'],
 ['pnpm exec openspec validate --all --strict','strict-all.log','34 items passed'],
 ['pnpm build:desktop','build.log','Desktop build completed; existing bundler advisories only'],
 ['pnpm check:phase-gate','post-safe-audit.log','Independent fresh read-only safe audit'],
 ['pnpm exec openspec validate set-default-system-font-stack --strict','post-strict.log','Independent active validation'],
 [`node ${e}/post-audit.mjs`,'post-integrity.json','Independent 8384 preserved paths, 20 PRE hashes, exact source replacement and computed style audit']
 ].map(([command,file,notes])=>({command,status:'PASS',evidence:`${e}/${file}`,notes}));
const report={gateStatus:'PASS', reviewerContext:'fresh-read-only', reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)', implementationModel:pre.implementationModel,testFixModel:pre.testFixModel,changeName:'set-default-system-font-stack',phase:'07',reviewSession:`/root/font_post ${new Date().toISOString()}`,preconditions:[
 'Distinct fresh read-only POST reviewer; only own review/audit evidence writes.',
 'Active VERIFICATION change and fixed baseline; prior actual machine PRE passed.',
 'All 8384 preserved paths and all 20 PRE fingerprints independently verified.',
 'Approved planning unchanged; exact one-declaration production delta.',
 'Required validation logs complete; tasks 1.1/1.2 complete, task 1.3 awaits this review and actual machine POST.'
 ],reviewedArtifacts,verification,openSpecVerify:'PASS',machineGate:'PASS',machineGateMeaning:'Independent safe audit passed. Actual machine POST is run only after this finalized report exists.',parity:'PASS',parityMeaning:'Existing pinned corpus passed with unchanged provenance; user-defined typography and test-double fixtures are not claimed as upstream execution.',findings:[],postconditions:[
 'The exact requested font fallback order is the sole production change; preserved dependencies remain byte-identical.',
 'Browser inheritance and unchanged code monospace verified; existing journal geometry and editing checks pass.',
 'Complete required validation, independent safe audit and strict validation pass.',
 'Frozen administrative snapshots permit only task 1.3 completion after actual machine POST PASS.',
 'No commit, sync, archive or next phase authorized.'
 ],archiveAllowed:true,archiveAuthorization:false,nextPhaseAllowed:false,notes:'archiveAllowed is the schema-required eligibility field; current control and operator scope still forbid archive.'};
writeFileSync(`${e}/post-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
console.log(`Recorded ${Object.keys(reviewedArtifacts).length} fingerprints.`);
