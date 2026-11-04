import hashlib, json, pathlib, shutil, subprocess, sys
ROOT = pathlib.Path('E:/dev/codex/tessera_2')
SOURCE = pathlib.Path('C:/Users/NVISEN/.codex/worktrees/block-content-folding/tessera_2')
STAGE = pathlib.Path('C:/Users/NVISEN/.codex/visualizations/2026/10/12/01a13047-5c57-7ef1-badd-070c9f8d0af0/folding-transfer')
CODE = ['apps/web/src/'+p for p in ['main.tsx','style.css','session.ts','block-content-folding.ts','block-content-view.tsx']]+['tests/'+p for p in ['unit/block-content-folding.test.ts','unit/block-content-view.test.tsx','unit/session-codec.test.ts','property/block-content-folding-invariants.test.ts','property/session-zoom-invariants.test.ts','bdd/features/block-content-folding.feature','bdd/steps/block-content-folding.steps.ts','e2e/block-content-folding.spec.ts']]
DOCS=['docs/source-map.md','docs/VERIFICATION-LEDGER.md']
REPAIRS=['apps/web/src/main.tsx','tests/e2e/block-content-folding.spec.ts','tests/bdd/features/block-content-folding.feature','tests/bdd/steps/block-content-folding.steps.ts']
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def git(*args): return subprocess.check_output(['git','-c','core.fsmonitor=false',*args],cwd=ROOT)
if sys.argv[1]=='capture':
    STAGE.mkdir(parents=True,exist_ok=True)
    base=git('rev-parse','HEAD').decode().strip()
    changed=set(git('diff','--name-only','HEAD','-z').decode().split('\0')+git('ls-files','--others','--exclude-standard','-z').decode().split('\0'))-{'','.folding-transfer.py'}
    preserved={}
    for rel in sorted(changed):
        p=ROOT/rel
        if p.is_file():
            preserved[rel]=sha(p)
            dst=STAGE/'primary-before'/rel; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(p,dst)
    source={}
    before={}
    for rel in CODE+DOCS:
        p=SOURCE/rel; source[rel]=sha(p)
        dst=STAGE/'source'/rel; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(p,dst)
        target=ROOT/rel; before[rel]=sha(target) if target.exists() else None
        try: baseline=git('show',base+':'+rel)
        except subprocess.CalledProcessError: baseline=None
        current=target.read_bytes() if target.exists() else None
        assert ((current.replace(b'\r\n',b'\n') if current is not None else None)==(baseline.replace(b'\r\n',b'\n') if baseline is not None else None)), 'Concurrent edit conflicts: '+rel
    for p in (SOURCE/'openspec/changes/add-individual-block-folding').rglob('*'):
        if p.is_file():
            rel=p.relative_to(SOURCE).as_posix(); source[rel]=sha(p)
            dst=STAGE/'source'/rel; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(p,dst)
    manifest={'baseCommit':base,'sourceRoot':str(SOURCE),'targetRoot':str(ROOT),'preservedArtifacts':preserved,'sourceArtifacts':source,'targetBefore':before,'implementationFiles':CODE,'documentationFiles':DOCS}
    (STAGE/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'preservedFiles':len(preserved),'sourceFiles':len(source),'conflicts':0,'baseCommit':base}))
elif sys.argv[1]=='plan':
    manifest=json.loads((STAGE/'manifest.json').read_text())
    change=ROOT/'openspec/changes/integrate-individual-block-folding'
    evidence=change/'evidence'; evidence.mkdir(exist_ok=True)
    shutil.copy2(STAGE/'manifest.json',evidence/'transfer-manifest.json')
    shutil.copy2(STAGE/'primary-before/docs/phase-control/CURRENT_PHASE.md',evidence/'primary-control-before.md')
    shutil.copytree(STAGE/'source/openspec/changes/add-individual-block-folding',evidence/'source-change',dirs_exist_ok=True)
    spec=change/'specs/editor-ui/spec.md'; spec.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(evidence/'source-change/specs/editor-ui/spec.md',spec)
    (change/'proposal.md').write_text('''## Why

The operator requests transferring the reviewed individual-content folding implementation into the primary checkout after compatible dependency maintenance completed. Both checkouts share frozen base 21392bc4afdf76e237a80559f5a8f0eca04334ec. Dependency maintenance is idle and its 8/8 tasks, independent POST and actual machine POST passed. Existing dependency, compiler, packaging, skills and concurrent original planning bytes must survive the transfer.

## What Changes

- Transfer the final independently reviewed own-content folding UI/session helpers and permanent tests, retaining all 11 requirements and 41 normative scenarios in the copied editor-ui delta.
- Preserve the original primary add-individual-block-folding planning files and update-compatible-dependencies evidence exactly; retain the completed worktree change as historical source provenance under evidence/source-change.
- Append source-map and verification-ledger entries; hand off only the phase control record. Revalidate against installed updated dependencies and rebuild web/desktop/portable artifacts.
- Tree folding, graph/domain/worker authority, editor-core, schema, dependency manifests and lockfile remain frozen. No feature extension, archive, sync, commit or automatic next phase is included.

## Capabilities

### New Capabilities
None.

### Modified Capabilities
- editor-ui: import the approved individual content folding product extension unchanged.

## Impact

Exact target and source fingerprints, the frozen baseline and 67 pre-existing dirty files are recorded in evidence/transfer-manifest.json. The scope is the 13 UI/helper/session/test files in implementationFiles, two appended documentation files, the new integration carrier and explicit control handoff. Existing dependency/planning/skill files are admitted only for read-only preservation. No overlap was found after normalizing Git CRLF checkout endings.
''',encoding='utf-8')
    (change/'design.md').write_text('''## Context

This is a transfer of completed reviewed implementation, not new product development. The upstream pin remains be800f171172c259d4dd942346e4d247a0783738. evidence/source-change contains the original final design, scenario map, 19/19 tasks, historical RED/failure/repair records, original fresh PRE/POST and final source verification logs. Those reports qualify their original worktree only, not the updated primary checkout.

## Decisions

The copied 11-requirement, 41-scenario delta is authoritative for this integration. Fold only own text; children and left tree controls stay visible/independent. Short fitting parents gain no right button merely because they have children. Editing and fullscreen temporarily reveal full content and restore preference after exit. Ctrl+Shift+P preserves the existing editor menu/caret; its editing pass has no folding control. The view shortcut remains Ctrl+Shift+Space. Exact safe projection, whitespace/inline first-row handling, opaque canonical preservation and empty Ctrl+Enter settlement are imported with their permanent regressions.

No dependency versions/configuration/skills or original planning artifacts may be overwritten. Hash every preserved file before and after transfer; the only exception is CURRENT_PHASE.md, whose full original bytes are retained in primary-control-before.md before explicit handoff. No stashing, reset, Git checkout replacement, source node_modules copy or wholesale worktree/control copy.

PRE reviews the captured source hashes, original gate provenance, prior TDD/BDD regressions and explicit preservation boundaries before target production files are touched. At apply time assert all primary target hashes still match targetBefore and all frozen artifacts still match. Copy the 13 implementation/test files exactly. Append only the documentation additions by comparing the normalized frozen Git base prefix. Original primary planning remains read-only; browser screenshots may create only its two previously absent implemented-*.png evidence files.

Existing BDD and regression tests preceded original production code; no behavior is changed during transfer. A compatibility regression requires a retained failing test and scope-approved repair/fresh PRE, never dependency rollback or expectation weakening.

## Validation and exit criteria

Focused unit/property checks, own folding Playwright, pnpm verify, all parity, full BDD, full browser suite, strict OpenSpec validation, web/desktop builds and portable packaging must pass on the current primary dependencies. Preserve the one previously existing unrelated backlink fixme; no new skips are allowed. Candidate-only product extension is not upstream L5/browser equivalence; existing test-double provenance is unchanged. Recompute all preservation and transferred-file hashes, then fresh read-only POST and actual phase:post. Next phase/archive execution remain disabled.
''',encoding='utf-8')
    (change/'tasks.md').write_text('''## Transfer and qualification

- [ ] 1.1 Capture source/frozen-primary manifests, preserve completed source evidence, and obtain fresh independent PRE plus actual machine phase:pre before target production writes.
- [ ] 1.2 Transfer the 13 implementation/test files exactly, append documentation without replacing its existing history, and prove all preserved dependency/skill/planning files unchanged.
- [ ] 1.3 Run focused unit/property and own folding browser regression checks against the updated installed dependencies.
- [ ] 1.4 Run pnpm verify, parity, full BDD, full browser regression, strict OpenSpec validation, web/desktop builds and portable packaging; record exact outcomes and unchanged existing skip.
- [ ] 1.5 Perform implementation-to-spec verification and preservation audit, obtain fresh independent POST, pass actual phase:post, and retain both unarchived completed carriers without opening another phase.
''',encoding='utf-8')
    prior=(ROOT/'docs/phase-control/CURRENT_PHASE.md').read_text(encoding='utf-8')
    historical='\n'.join('# Historical control: '+line if (line and not line.startswith('#') and (line.startswith('- ') or (':' in line and line.split(':')[0].replace('_','').isupper()))) else line for line in prior.splitlines())
    active='\n\n# Operator-directed transfer after completed dependency maintenance, 2026-10-13.\nACTIVE_CHANGE: integrate-individual-block-folding\nACTIVE_PHASE: 07\nPHASE_STATUS: PLANNING\nBASE_COMMIT: '+manifest['baseCommit']+'\nIMPLEMENTATION_MODEL: GPT-6 (Codex, frontier model family)\nTEST_FIX_MODEL: GPT-6 (Codex, frontier model family)\nREVIEW_MODEL: GPT-6 (Codex, fresh read-only frontier model family)\nPRE_IMPLEMENTATION_GATE: REQUIRED\nPOST_IMPLEMENTATION_GATE: REQUIRED\nNEXT_PHASE_ALLOWED: false\nARCHIVE_ALLOWED: false\nIMPLEMENTATION_SCOPE:\n'+'\n'.join('- '+p for p in CODE)+'\nPROCESS_CONTROL_SCOPE:\n- docs/phase-control/CURRENT_PHASE.md\n'+ '\n'.join('- '+p for p in DOCS)+'\n- openspec/changes/integrate-individual-block-folding/**\n- openspec/changes/add-individual-block-folding/evidence/implemented-three-cases.png\n- openspec/changes/add-individual-block-folding/evidence/implemented-editor-menu.png\n# Frozen pre-existing changes, read-only admission with exact hash preservation:\n'+'\n'.join('- '+p for p in manifest['preservedArtifacts'] if p!='docs/phase-control/CURRENT_PHASE.md')+'\n'
    (ROOT/'docs/phase-control/CURRENT_PHASE.md').write_text(historical+active,encoding='utf-8')
    print('Integration planning and frozen source provenance prepared; no production targets changed.')
elif sys.argv[1] in ['apply','audit']:
    manifest=json.loads((STAGE/'manifest.json').read_text())
    for rel,expected in manifest['preservedArtifacts'].items():
        if rel!='docs/phase-control/CURRENT_PHASE.md': assert sha(ROOT/rel)==expected,'Preservation failed: '+rel
    assert sha(ROOT/'openspec/changes/integrate-individual-block-folding/evidence/primary-control-before.md')==manifest['preservedArtifacts']['docs/phase-control/CURRENT_PHASE.md']
    if sys.argv[1]=='apply':
        for rel in CODE+DOCS:
            p=ROOT/rel
            assert (sha(p) if p.exists() else None)==manifest['targetBefore'][rel], 'Changed target since capture: '+rel
            assert sha(STAGE/'source'/rel)==manifest['sourceArtifacts'][rel], 'Changed staged source: '+rel
        for rel in CODE:
            dst=ROOT/rel; dst.parent.mkdir(parents=True,exist_ok=True); shutil.copy2(STAGE/'source'/rel,dst)
        for rel in DOCS:
            baseline=git('show',manifest['baseCommit']+':'+rel).replace(b'\r\n',b'\n')
            source=(STAGE/'source'/rel).read_bytes().replace(b'\r\n',b'\n')
            assert source.startswith(baseline), 'Non-append documentation conflict: '+rel
            with (ROOT/rel).open('ab') as out: out.write(source[len(baseline):])
    for rel in CODE:
        if sys.argv[1]=='apply' or rel not in REPAIRS: assert sha(ROOT/rel)==manifest['sourceArtifacts'][rel],'Transfer mismatch: '+rel
    for rel in DOCS:
        assert (ROOT/rel).read_bytes().replace(b'\r\n',b'\n').startswith((STAGE/'source'/rel).read_bytes().replace(b'\r\n',b'\n')), 'Imported documentation history changed: '+rel
    report={'status':'PASS','preservedArtifacts':{p:sha(ROOT/p) for p in manifest['preservedArtifacts'] if p!='docs/phase-control/CURRENT_PHASE.md'},'originalControlPreserved':True,'transferredArtifacts':{p:sha(ROOT/p) for p in CODE},'unmodifiedImportedArtifacts':{p:sha(ROOT/p) for p in CODE if p not in REPAIRS},'reviewedRepairExceptions':{p:{'source':manifest['sourceArtifacts'][p],'current':sha(ROOT/p)} for p in REPAIRS},'documentationAppendOnly':True,'sourceImplementationByteExact':all(sha(ROOT/p)==manifest['sourceArtifacts'][p] for p in CODE),'repairScopeDecision':'design.md Bounded integration repair — foreign confirmation'}
    (ROOT/'openspec/changes/integrate-individual-block-folding/evidence/preservation-audit.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':'PASS','preservedFiles':len(report['preservedArtifacts']),'byteExactTransferredFiles':sum(sha(ROOT/p)==manifest['sourceArtifacts'][p] for p in CODE),'reviewedRepairExceptions':len(REPAIRS),'appendedDocuments':len(DOCS)}))
