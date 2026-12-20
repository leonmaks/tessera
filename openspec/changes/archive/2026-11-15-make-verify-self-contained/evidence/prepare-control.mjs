import {readFileSync,writeFileSync,copyFileSync} from 'node:fs';
const d='openspec/changes/make-verify-self-contained';const b=JSON.parse(readFileSync(d+'/evidence/inherited.json'));
const paths=['package.json','scripts/verify.mjs','tests/unit/verify-runner.test.ts','tests/bdd/features/verify-runner.feature','tests/bdd/steps/verify-runner.steps.ts'];
writeFileSync('docs/phase-control/CURRENT_PHASE.md',`# Explicit operator-requested verification tooling handoff. Inherited paths are accounting only.
ACTIVE_CHANGE: make-verify-self-contained
ACTIVE_PHASE: 00
PHASE_STATUS: PLANNING
BASE_COMMIT: ${b.head}
IMPLEMENTATION_MODEL: GPT-6 (Codex frontier family; exact serving variant unavailable)
TEST_FIX_MODEL: GPT-6 (Codex frontier family; exact serving variant unavailable)
REVIEW_MODEL: GPT-6 (Codex frontier family; fresh read-only context; exact serving variant unavailable)
PRE_IMPLEMENTATION_GATE: ${d}/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: ${d}/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false
IMPLEMENTATION_SCOPE:
${paths.map(p=>'- '+p).join('\n')}
PROCESS_CONTROL_SCOPE:
- ${d}/**
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/archive/**
${Object.keys(b.files).filter(p=>!paths.includes(p)&&p!=='docs/phase-control/CURRENT_PHASE.md'&&!p.startsWith('openspec/changes/archive/')).map(p=>'- '+p).join('\n')}
`);
copyFileSync(d+'/tasks.md',d+'/evidence/planning-tasks.md');
