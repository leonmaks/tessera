import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const base='openspec/changes/grow-journal-blocks-during-input/evidence',e=base+'/commit-packaging';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const report=JSON.parse(readFileSync(e+'/pre-first-attempt.json','utf8'));
for(const kind of ['pre','post']){const p=base+'/'+kind+'-implementation-gate.json';if(p in report.reviewedArtifacts){const expected=report.reviewedArtifacts[p],sealed=e+'/canonical-'+kind+'-before.json';if(hash(sealed)!==expected)throw Error('historical alias mismatch '+p);delete report.reviewedArtifacts[p];report.reviewedArtifacts[sealed]=expected;}}
const note='\n\nReviewer publication correction: first actual PRE failed because the first review map inherited a prior POST reference to the mutable canonical PRE alias. The unchanged historical bytes are now fingerprinted through canonical-pre-before.json (and any prior canonical POST alias through canonical-post-before.json), preserving the exact expected hash while preventing self-reference or later POST alias invalidation. The first report, generation script and actual FAIL log remain immutable. This is a report-artifact routing correction, not a product/scope change or relabeling of the failed command. All other fingerprints are recomputed and verified before renewed PRE.\n';
writeFileSync(e+'/pre-review.md',readFileSync(e+'/pre-review.md','utf8')+note);
report.preconditions.push('First own machine PRE self-reference failure is preserved; prior canonical aliases are fingerprinted through identical sealed copies, and every remaining reviewed artifact is independently rechecked.');
report.reviewSession='/root/block_commit_pre '+new Date().toISOString()+' corrected publication pass';
for(const p of [e+'/pre-review.md',e+'/pre-first-attempt.json',e+'/pre-record-first-attempt.mjs',e+'/machine-pre-self-reference-failure.log',e+'/pre-correct-publication.mjs'])report.reviewedArtifacts[p]=hash(p);
const mismatches=Object.entries(report.reviewedArtifacts).filter(([p,h])=>hash(p)!==h).map(([p])=>p);if(mismatches.length)throw Error(JSON.stringify(mismatches));
const json=JSON.stringify(report,null,2)+'\n';writeFileSync(e+'/pre-implementation-gate.json',json);writeFileSync(base+'/pre-implementation-gate.json',json);console.log({status:'PASS',fingerprints:Object.keys(report.reviewedArtifacts).length,canonicalEqual:hash(e+'/pre-implementation-gate.json')===hash(base+'/pre-implementation-gate.json'),sha256:hash(e+'/pre-implementation-gate.json')});
