import {readFileSync,writeFileSync} from 'node:fs';
const base='openspec/changes/rich-editor-section-01';
const manifest=JSON.parse(readFileSync(`${base}/evidence/pre-r2-manifest.json`,'utf8'));
// Transcription of /root/pre_review_r2's actual fresh read-only PASS, not implementer approval.
const report={gateStatus:'PASS',changeName:'rich-editor-section-01',phase:'07',reviewerContext:'fresh-read-only',reviewSession:'/root/pre_review_r2',reviewerModel:'GPT-6 (Codex, fresh read-only inherited frontier model family; exact serving variant unavailable)',implementationModel:'GPT-6 (Codex, inherited frontier model family; exact serving variant unavailable)',preconditions:[
'Reviewer read AGENTS, quality gates, model policy, phases07/14, relevant contracts and all planning/BDD/TDD artifacts in a distinct fresh read-only context.',
'PLANNING active control and HEAD/frozen baseline 7f9417daae5af705e33eb17386fe169251679c41 verified; production remains gated on machine PRE.',
'All25 snapshot hashes and live-source equality verified twice. All5157 inherited fingerprints and7 long-path supplementary fingerprints match. All5217 changed paths are covered by exact declared scope.',
'R1 focus conflict repaired by complete MODIFIED menu requirement retaining geometry, background focus and Escape while allowing labelled controls to focus with mapped selection.',
'D7 only optional per-summary heading level, validation/lossless legacy preservation and rollback are authorized; other graph/parser/RPC/codec contracts read-only.',
'D6 independently authored native fixture adapter authorized; pinned sources, existing runner/protocol/oracles remain read-only. Normalize sibling order and independently preserve opaque tokens.',
'Reviewer independently ran pinned native worker undo tests:29 tests,167 assertions,0 failures/errors,exit0; upstream pinned revision verified and sources unchanged.',
'Exact Details3.31.4 and matching core/pm/text-style peers verified; exact text-style dependency authorized without new formatting commands.',
'All31 BDD IDs, semantic first REDs, bounded properties, real browser/desktop, save failures/caret regression and honest native differential plan reviewed as executable; no implementation completion claimed.',
'Strict OpenSpec validation and safe phase-gate audit PASS. Focused tests, full verify/parity, OpenSpec Verify and fresh POST remain mandatory; next phase/archive disabled.'
],reviewedArtifacts:Object.fromEntries(Object.entries(manifest.snapshots).map(([path,value])=>[path,value.sha256])),findings:[]};
writeFileSync(`${base}/evidence/pre-implementation-gate.json`,JSON.stringify(report,null,2)+'\n');
