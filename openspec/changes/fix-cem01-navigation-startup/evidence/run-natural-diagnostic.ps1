$ErrorActionPreference = 'Stop'
$cem01Evidence = 'openspec/changes/fix-cem01-navigation-startup/evidence'
$cem01TempRoot = Join-Path (Get-Location).Path '.tmp\cem01-temp'
New-Item -ItemType Directory -Path $cem01TempRoot -Force | Out-Null
$env:TEMP = $cem01TempRoot
$env:TMP = $cem01TempRoot
$env:VITEST_MAX_WORKERS = '1'
$env:DEBUG = $null
pnpm test:bdd --tags @table-view-coordinate-options *> (Join-Path $cem01Evidence 'diagnostic-predecessor.log')
$cem01PredecessorExit = $LASTEXITCODE
Get-Content -LiteralPath (Join-Path $cem01Evidence 'diagnostic-predecessor.log') -Tail 8
if ($cem01PredecessorExit -ne 0) { throw 'Unexpected predecessor failure; stop before target diagnostic.' }
[IO.File]::WriteAllBytes((Join-Path (Get-Location).Path ($cem01Evidence+'/cache-after-predecessor.json')),[IO.File]::ReadAllBytes((Join-Path (Get-Location).Path 'node_modules/.vite/deps/_metadata.json')))
$cem01Preload = Join-Path (Get-Location).Path ($cem01Evidence+'/observe-startup.cjs')
$env:NODE_OPTIONS = '--require="' + $cem01Preload + '"'
$env:DEBUG = 'vite:deps,vite:deps-scan,vite:transform,vite:time'
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path (Get-Location).Path ($cem01Evidence+'/diagnostic-natural.json')
pnpm test:e2e tests/e2e/compact-editor-menu.spec.ts --grep=CEM01.*360px --workers=1 --retries=0 --repeat-each=1 --max-failures=1 --reporter=list,json --output ($cem01Evidence+'/diagnostic-natural-artifacts') *> (Join-Path $cem01Evidence 'diagnostic-natural.log')
$cem01TargetExit = $LASTEXITCODE
Get-Content -LiteralPath (Join-Path $cem01Evidence 'diagnostic-natural.log') -Tail 40
$cem01Receipt = [ordered]@{kind='One declared predecessor-plus-original-target diagnostic';completedAt=[DateTime]::UtcNow.ToString('o');predecessorExit=$cem01PredecessorExit;targetExit=$cem01TargetExit;originalTimeout=30000;waitUntil='load unchanged';sourceChanges=0;extraObservation='HTTP/CDP/CPU preload + Vite debug';acceptance=$false}
[IO.File]::WriteAllText((Join-Path (Get-Location).Path ($cem01Evidence+'/diagnostic-natural-receipt.json')),($cem01Receipt | ConvertTo-Json) + [Environment]::NewLine,[Text.UTF8Encoding]::new($false))
exit $cem01TargetExit
