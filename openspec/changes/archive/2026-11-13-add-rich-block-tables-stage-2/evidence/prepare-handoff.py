from pathlib import Path
import hashlib,json,subprocess
root=Path.cwd();base=Path('openspec/changes/add-rich-block-tables-stage-2');out=base/'evidence/handoff';out.mkdir(parents=True,exist_ok=True)
def git(*args):return subprocess.check_output(['git','-c','core.fsmonitor=false','-c','core.longpaths=true',*args],cwd=root)
head=git('rev-parse','HEAD').decode().strip();raw=git('status','--porcelain=v1','-z','--untracked-files=all');parts=raw.split(b'\0');paths=[];i=0
while i<len(parts):
 part=parts[i];i+=1
 if not part:continue
 status=part[:2].decode();path=part[3:].decode('utf-8');paths.append(path)
 if 'R'in status or 'C'in status:
  paths.append(parts[i].decode('utf-8'));i+=1
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
entries=[]
for name in sorted(set(paths)):
 p=Path(name);assert not p.is_absolute() and '..'not in p.parts
 entries.append({'path':name,'exists':p.is_file(),'sha256':sha(p) if p.is_file() else None})
(out/'inherited-dirty-inventory.json').write_text(json.dumps({'baseCommit':head,'entries':entries},indent=2),encoding='utf-8')
implementation=['packages/domain/src/index.ts']
implementation += ['packages/editor-ui/src/'+n for n in ['index.ts','rich-block-editor.tsx','rich-table-extension.ts','rich-table-controls.tsx','rich-table-clipboard.ts','rich-table-selection.ts','rich-table-view-extension.ts']]
implementation += ['apps/web/src/'+n for n in ['main.tsx','rich-readonly-view.tsx','rich-readonly-caret.ts','keyboard-shortcuts.ts','style.css','rich-table-view-preferences.ts','rich-table-view-controls.tsx']]
implementation += ['packages/domain/src/rich-table-view.ts']
implementation += ['tests/unit/'+n for n in ['rich-table-sort.test.ts','rich-table-view.test.ts','rich-table-view-preferences.test.ts']]
implementation += ['tests/'+n for n in ['contracts/rich-block-table-views.test.ts','property/rich-block-table-views.test.ts','e2e/rich-block-table-views.spec.ts','desktop/rich-block-table-views.spec.ts','parity/rich-block-table-views.test.ts','bdd/features/rich-block-tables-stage-2.feature','bdd/steps/rich-block-tables-stage-2.steps.ts','fixtures/editor/rich-table-views/**','fixtures/parity/rich-table-views/**']]
process=[str(base).replace('\\','/')+'/**','docs/phase-control/CURRENT_PHASE.md','docs/source-map.md','docs/ARCHITECTURE.md','openspec/specs/editor-ui/spec.md','openspec/specs/import-export/spec.md']
header=f'''# Phase07 rich block table sorting and personal views — stage 2
ACTIVE_CHANGE: add-rich-block-tables-stage-2
ACTIVE_PHASE: 07
PHASE_STATUS: PLANNING
BASE_COMMIT: {head}
IMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family; exact serving variant unavailable)
TEST_FIX_MODEL: GPT-6 (Codex, frontier model family; exact serving variant unavailable)
REVIEW_MODEL: GPT-6 Astra (selected model gpt-6-astra; hidden serving variant unavailable); fresh read-only reviewer
PRE_IMPLEMENTATION_GATE: {base.as_posix()}/evidence/pre-implementation-gate.json
POST_IMPLEMENTATION_GATE: {base.as_posix()}/evidence/post-implementation-gate.json
NEXT_PHASE_ALLOWED: false
ARCHIVE_ALLOWED: false

IMPLEMENTATION_SCOPE:
'''
header+=''.join('- '+p+'\n' for p in implementation)+'\nPROCESS_CONTROL_SCOPE:\n'+''.join('- '+p+'\n' for p in process)
header+='# Inherited paths for gate accounting only; not edit authorization. SHA-256 inventory is mandatory.\n'+''.join('- '+p+'\n' for p in sorted(set(paths)) if not p.startswith(base.as_posix()+'/') and p not in implementation and p not in process)
(out/'proposed-control.md').write_text(header,encoding='utf-8')
inputs=['AGENTS.md','docs/IMPLEMENTATION-ROADMAP.md','docs/PHASE-QUALITY-GATES.md','docs/workflow-models.md','docs/phase-control/CURRENT_PHASE.md','upstream/baseline.json','openspec/specs/editor-ui/spec.md','openspec/specs/import-export/spec.md','scripts/phase-quality-gate.mjs','package.json']
inputs += [p.as_posix() for p in base.rglob('*') if p.is_file() and '/evidence/'not in p.as_posix()]
inputs += [p for p in implementation if '**'not in p and Path(p).is_file()]
inputs += ['packages/domain/src/rich-document.ts','packages/domain/src/rich-table-content.ts','packages/domain/src/rich-table-interchange.ts','packages/editor-ui/src/rich-document-adapter.ts','packages/editor-ui/src/article-paste.ts','apps/web/src/section-disclosure-preferences.ts','packages/graph-worker/src/portable-editor-runtime.ts','tests/e2e/rich-block-tables.spec.ts','tests/bdd/steps/rich-block-tables-stage-1.steps.ts']
snapshots={}
for name in sorted(set(inputs)):
 p=Path(name);dest=out/'pre-snapshots'/p;dest.parent.mkdir(parents=True,exist_ok=True);dest.write_bytes(p.read_bytes());snapshots[name]={'snapshot':dest.as_posix(),'sha256':sha(dest)}
(out/'snapshots.json').write_text(json.dumps(snapshots,indent=2),encoding='utf-8')
print(json.dumps({'baseCommit':head,'inheritedPaths':len(entries),'snapshots':len(snapshots),'implementationScopeEntries':len(implementation)}))
