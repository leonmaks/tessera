$ErrorActionPreference='Stop'
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
$env:VITEST_MAX_WORKERS='1'
$env:GIT_CONFIG_COUNT='2'
$env:GIT_CONFIG_KEY_0='core.longpaths'
$env:GIT_CONFIG_VALUE_0='true'
$env:GIT_CONFIG_KEY_1='core.fsmonitor'
$env:GIT_CONFIG_VALUE_1='false'
$rbtEvidence='openspec/changes/add-rich-block-tables-stage-1/evidence'
function Invoke-RbtCheck([string]$rbtLog,[scriptblock]$rbtAction){
 Write-Output "Running $rbtLog"
 & $rbtAction *> (Join-Path $rbtEvidence $rbtLog)
 if($LASTEXITCODE -ne 0){Get-Content (Join-Path $rbtEvidence $rbtLog) -Tail 20;throw "Required check failed: $rbtLog ($LASTEXITCODE)"}
 Write-Output "PASS $rbtLog"
}
Invoke-RbtCheck 'final-verify-v12.txt' {pnpm verify}
Invoke-RbtCheck 'final-parity-v8.txt' {pnpm test:parity}
Invoke-RbtCheck 'final-desktop-build-v10.txt' {pnpm build:desktop}
Invoke-RbtCheck 'final-desktop-v10.txt' {pnpm test:desktop tests/desktop/rich-block-tables.spec.ts --output=openspec/changes/add-rich-block-tables-stage-1/evidence/final-desktop-v10-traces}
Copy-Item -LiteralPath (Join-Path $rbtEvidence 'performance-raw.json') -Destination (Join-Path $rbtEvidence 'performance-before-rbt04-repair.json')
Invoke-RbtCheck 'final-browser-v12.json' {pnpm test:e2e tests/e2e/rich-block-tables.spec.ts --retries=0 --reporter=json --output=openspec/changes/add-rich-block-tables-stage-1/evidence/final-browser-v12-traces}
$rbtRaw=@(Get-ChildItem -LiteralPath (Join-Path $rbtEvidence 'final-browser-v12-traces') -Recurse -Filter performance-raw.json -File)
if($rbtRaw.Count -ne 1){throw 'Expected one performance raw attachment'}
Copy-Item -LiteralPath $rbtRaw[0].FullName -Destination (Join-Path $rbtEvidence 'performance-raw.json')
$rbtBefore=@(Get-ChildItem -LiteralPath .tmp -Directory -Filter 'rich-block-tables-stage-1-bdd-*' | ForEach-Object FullName)
Invoke-RbtCheck 'final-bdd-v11.txt' {pnpm test:bdd --tags @rich-tables-stage-1}
$rbtReports=@(Get-ChildItem -LiteralPath .tmp -Directory -Filter 'rich-block-tables-stage-1-bdd-*' | Where-Object {$_.FullName -notin $rbtBefore})
if($rbtReports.Count -ne 1){throw 'Expected one new BDD child report directory'}
Copy-Item -LiteralPath $rbtReports[0].FullName -Destination (Join-Path $rbtEvidence 'final-bdd-v11-child-reports') -Recurse
Invoke-RbtCheck 'retained-editor-regressions-v8.json' {pnpm test:e2e tests/e2e/editor-menu.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/block-structure-keys.spec.ts --retries=0 --reporter=json --output=openspec/changes/add-rich-block-tables-stage-1/evidence/retained-editor-regressions-v8-traces}
Invoke-RbtCheck 'final-integrity.txt' {node openspec/changes/add-rich-block-tables-stage-1/evidence/audit-implementation.mjs --check}
node openspec/changes/add-rich-block-tables-stage-1/evidence/collect-acceptance.mjs
if($LASTEXITCODE -ne 0){throw 'Acceptance aggregation failed'}
