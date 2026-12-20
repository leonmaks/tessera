import {readFileSync,writeFileSync} from 'node:fs';
const dir='openspec/changes/upgrade-electron-45-3-2';
const baseline=JSON.parse(readFileSync(dir+'/evidence/inherited.json','utf8'));
const owned=['package.json','pnpm-lock.yaml','scripts/package-desktop.mjs','tests/unit/electron-version.test.ts','tests/bdd/features/electron-upgrade.feature','tests/bdd/steps/electron-upgrade.steps.ts'];
const inherited=Object.keys(baseline.files).filter(p=>!owned.includes(p)&&!p.startsWith('openspec/changes/archive/'));
writeFileSync('docs/phase-control/CURRENT_PHASE.md',`# Operator-requested Electron maintenance handoff, not roadmap progression.
# Inherited scope is accounting only; evidence/integrity.mjs enforces immutable hashes.
# Old Phase07 checkpoint and unresolved CEM01/performance failures are preserved.
ACTIVE_CHANGE: upgrade-electron-45-3-2
ACTIVE_PHASE: 11
PHASE_STATUS: PLANNING
BASE_COMMIT: ${baseline.head}
IMPLEMENTATION_MODEL: GPT-6 (Codex frontier model family; exact serving variant unavailable)
TEST_FIX_MODEL: GPT-6 (Codex frontier model family; exact serving variant unavailable)
REVIEW_MODEL: GPT-6 (Codex frontier model family; fresh read-only context; exact serving variant unavailable)
PRE_IMPLEMENTATION_GATE: ${dir}/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: ${dir}/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
${owned.map(p=>'- '+p).join('\n')}

PROCESS_CONTROL_SCOPE:
- ${dir}/**
- docs/phase-control/CURRENT_PHASE.md
- openspec/changes/archive/**
${inherited.map(p=>'- '+p).join('\n')}
`);
console.log('Prepared separate Phase11 planning handoff');
