import fs from 'node:fs';
const root='openspec/changes/fix-table-sort-paint-budget',e=root+'/evidence',scope=JSON.parse(fs.readFileSync(e+'/scope.json','utf8'));
const before=fs.readFileSync(e+'/control-before.md','utf8'),current=fs.readFileSync('docs/phase-control/CURRENT_PHASE.md','utf8');if(current!==before)throw Error('Control changed since baseline');
const implementation=[...scope.production,...scope.documentation,...scope.tests];
const accounting=[...new Set([...before.split(/\r?\n/).filter(line=>line.startsWith('- ')).map(line=>line.slice(2)),root+'/**','openspec/changes/fix-cem01-navigation-startup/**','docs/phase-control/CURRENT_PHASE.md'])].filter(file=>!implementation.includes(file));
const control=`# Table sort paint-budget repair — Phase07 planning
ACTIVE_CHANGE: fix-table-sort-paint-budget
ACTIVE_PHASE: 07
PHASE_STATUS: PLANNING
BASE_COMMIT: 14bb4077f89d4c43be28e6ad2ed57914a8799fed
IMPLEMENTATION_MODEL: GPT-6 (Codex; frontier model family, exact serving variant unavailable)
TEST_FIX_MODEL: GPT-6 (Codex; frontier model family, exact serving variant unavailable)
REVIEW_MODEL: gpt-6-astra (frontier selected interface model; exact serving build unavailable); fresh read-only reviewer
PRE_IMPLEMENTATION_GATE: ${e}/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: ${e}/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
${implementation.map(file=>'- '+file).join('\n')}

PROCESS_CONTROL_SCOPE:
# Inherited accounting only, never edit authorization. Baseline hashes enforced separately.
${accounting.map(file=>'- '+file).join('\n')}
`;
fs.writeFileSync('docs/phase-control/CURRENT_PHASE.md',control);
console.log('Activated PLANNING only; source edits remain gated by independent PRE and phase:pre.');
