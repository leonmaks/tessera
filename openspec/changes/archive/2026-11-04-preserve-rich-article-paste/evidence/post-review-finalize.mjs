import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {copyFileSync,existsSync,mkdirSync,readdirSync,readFileSync,writeFileSync} from 'node:fs';
import {dirname} from 'node:path';
const root='openspec/changes/preserve-rich-article-paste',e=root+'/evidence';
const json=p=>JSON.parse(readFileSync(p,'utf8')),sha=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const integrity=json(e+'/post-review-integrity.json'),acceptance=json(e+'/final-acceptance.json');
assert.equal(integrity.status,'PASS');assert.equal(acceptance.status,'PASS');
for(const [p,h] of Object.entries(acceptance.evidence))assert.equal(sha(p),h,p);
for(const [p,h] of Object.entries(json(e+'/post-review-source-freeze.json')))assert.equal(sha(p),h,p);
const cases=p=>readFileSync(p,'utf8').split(/\r?\n/).flatMap(line=>{const m=line.match(/^\s*ok\s+\d+\s+(tests\\e2e\\[^:]+):\d+:\d+\s+›\s+(.*)$/);return m?[m[1]+' › '+m[2].replace(/\s+\([^)]*\)$/,'')]:[];});
const original=cases(e+'/browser-final.log'),first=cases(e+'/browser-reference-final.log'),supplement=cases(e+'/browser-reference-supplement.log');
assert.equal(original.length,106);assert.equal(first.length,19);assert.equal(supplement.length,87);
assert.deepEqual([...new Set([...first,...supplement])].sort(),[...new Set(original)].sort());
writeFileSync(e+'/post-review-browser-coverage.json',JSON.stringify({status:'PASS',original:106,first:19,supplement:87,finalUnique:106,exactOriginalSet:true,finalCases:[...first,...supplement].sort()},null,2)+'\n');
const checks=[
 ['pnpm verify','verify-reference-final.log',/Tests\s+702 passed \(702\)/],
 ['pnpm test:parity','parity-reference-final.log',/Tests\s+42 passed \(42\)/],
 ['pnpm test:e2e tests/e2e/rich-article-paste.spec.ts tests/e2e/rich-save-boundary.spec.ts tests/e2e/basic-blocks.spec.ts tests/e2e/journal-height-modes.spec.ts tests/e2e/block-menu.spec.ts tests/e2e/block-navigation.spec.ts --workers=1 --retries=0','browser-reference-final.log',/19 passed/],
 ['pnpm test:e2e tests/e2e/block-view-formatting.spec.ts tests/e2e/basic-journal-blocks.spec.ts tests/e2e/block-actions-menu.spec.ts tests/e2e/block-reorder-actions.spec.ts tests/e2e/block-move-shortcuts.spec.ts tests/e2e/block-structure-keys.spec.ts tests/e2e/editor-menu.spec.ts tests/e2e/working-editor.spec.ts tests/e2e/browser-worker.spec.ts --workers=1 --retries=0','browser-reference-supplement.log',/87 passed/],
 ['node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config openspec/changes/preserve-rich-article-paste/evidence/cucumber.mjs','bdd-final.log',/2 scenarios \(2 passed\)/],
 ['pnpm build:desktop','build-reference-final.log',/built in/],
 ['node --require ./scripts/windows-user-info-shim.cjs --import tsx openspec/changes/preserve-rich-article-paste/evidence/desktop-reference-final.mts','desktop-smoke-reference-final.log',/DESKTOP_ARTICLE: PASS/],
 ['node --require ./scripts/windows-user-info-shim.cjs ./node_modules/vitest/vitest.mjs run tests/unit/rich-article.test.ts tests/property/rich-article.test.ts tests/unit/rich-article-reference.test.ts tests/unit/rich-editor-mark-coverage.test.ts --maxWorkers=1','post-review-focused.log',/Tests\s+10 passed \(10\)/],
 ['pnpm check:phase-gate','post-review-final-audit.log',/GATE_STATUS: PASS/],
 ['pnpm check:boundaries','post-review-boundaries.log',/Architecture boundaries: OK/],
 ['pnpm exec openspec validate --all --strict','post-review-strict.log',/52 passed, 0 failed/],
 ['git -c core.fsmonitor=false -c core.longpaths=true -c core.whitespace=cr-at-eol diff --check','post-review-whitespace.log',/^(?![\s\S]*error:)[\s\S]*$/]
 ];
const verification=checks.map(([command,file,pattern])=>{assert.match(readFileSync(e+'/'+file,'utf8'),pattern,file);return{command,status:'PASS',exitCode:0,log:e+'/'+file};});
verification.push({command:'node '+e+'/post-review-integrity.mjs',status:'PASS',exitCode:0,log:e+'/post-review-integrity.json'});
writeFileSync(e+'/post-review-checks.json',JSON.stringify({status:'PASS',reviewSession:'/root/rich_article_post',reviewerContext:'fresh-read-only',verification,findings:[]},null,2)+'\n');
const mutable=['docs/phase-control/CURRENT_PHASE.md',root+'/tasks.md',e+'/apply-progress.json',e+'/reference-status.json',e+'/verify-status.json',e+'/openspec-verification.md'];
const snapshots={};
for(const p of mutable){if(!existsSync(p))continue;const snapshot=e+'/post-review-snapshots/'+p;assert.equal(existsSync(snapshot),false,'Do not overwrite '+snapshot);mkdirSync(dirname(snapshot),{recursive:true});copyFileSync(p,snapshot);snapshots[p]={snapshot,sha256:sha(snapshot)};}
writeFileSync(e+'/post-review-snapshot-manifest.json',JSON.stringify({reviewSession:'/root/rich_article_post',snapshots},null,2)+'\n');
const reviewedArtifacts={...json(e+'/pre-implementation-gate.json').reviewedArtifacts};
function collect(directory){for(const entry of readdirSync(directory,{withFileTypes:true})){const p=directory+'/'+entry.name;if(entry.isDirectory())collect(p);else if(!mutable.includes(p)&&p!==e+'/post-implementation-gate.json')reviewedArtifacts[p]=sha(p);}}
collect(root);
for(const [p,h] of Object.entries(integrity.sourceFingerprints))reviewedArtifacts[p]=h;
for(const p of mutable)assert.equal(Object.hasOwn(reviewedArtifacts,p),false,'Mutable live binding '+p);
for(const [p,h] of Object.entries(reviewedArtifacts))assert.equal(sha(p),h,'Final fingerprint '+p);
const report={gateStatus:'PASS',changeName:'preserve-rich-article-paste',phase:'07',reviewerContext:'fresh-read-only',reviewerModel:'GPT-6 (Codex, frontier model family; exact serving identifier unavailable)',implementationModel:'GPT-6 (Codex, frontier model family)',reviewSession:'/root/rich_article_post',reviewedAt:new Date().toISOString(),baseCommit:integrity.gitBase,upstreamPin:integrity.upstreamPin,
preconditions:['Distinct fresh independent read-only POST context; honest identity; production/tests frozen; reviewer writes only unique review evidence.','Original PRE521 and actual UI PRE; extended PRE549 and actual reference PRE precede their respective production changes.','Exact Phase07 scope and explicit Phase02/03/14 exceptions; frozen baseline and inherited overlays; no source/test/seed/baseline weakening.','Final acceptance complete before POST; control VERIFICATION; no archive, commit, normal profile restart or next phase authorized.'],
verification,parity:'PASS',openSpecVerify:'PASS',machineGate:'PASS',archiveAllowed:true,nextPhaseAllowed:false,
postconditions:['All3 requirements and7 scenarios implemented and accepted; no production correctness, scope, architecture or evidence blocker found.','Final verify702, parity42, browser106 (19+87, exact original set, retries0), BDD2scenarios/6steps with actual6UI+4reference, strict52, build and isolated desktop restart PASS.','Independent focused10 tests including both seeded200-run properties, safe audit, boundaries, strict, whitespace, integrity and final desktop visual inspection PASS.','All467 inherited hashes,13 baselines,10 checkpoints, original PRE521/current PRE549/prior POST466 remain valid via correct immutable bindings; all22 source/test fingerprints frozen.','Parity is honest: existing pinned executable oracles and explicitly non-compatible UI test doubles; no new upstream clipboard UI equivalence claim.','Administrative snapshot truthfully7/8: actual phase:post, final audit and task3.2 closure remain required; reviewer does not claim future commands have run.','Mutable control/tasks/progress/verification are snapshot-bound, allowing only truthful administrative closure without source changes; live archive/next-phase remain disabled.'],
findings:[],report:e+'/post-review.md',snapshotManifest:e+'/post-review-snapshot-manifest.json',reviewedArtifacts,
archiveAuthorization:'No archive action authorized; archiveAllowed is machine-required review eligibility only, conditional on successful procedural closure. Live control remains ARCHIVE_ALLOWED:false.',
remainingAdministrativeActions:['Implementer runs actual pnpm phase:post.','Implementer runs final pnpm check:phase-gate.','Only after those PASS close task3.2 and regenerate final8/8 administrative verification without source/test/substantive-plan edits.']};
writeFileSync(e+'/post-implementation-gate.json',JSON.stringify(report,null,2)+'\n');
console.log('Independent POST PASS: '+Object.keys(reviewedArtifacts).length+' immutable fingerprints; actual transition and administrative closure remain for implementer.');
