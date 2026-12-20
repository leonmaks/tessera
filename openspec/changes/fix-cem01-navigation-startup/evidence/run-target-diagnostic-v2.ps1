$ErrorActionPreference = 'Stop'
$cem01Evidence = 'openspec/changes/fix-cem01-navigation-startup/evidence'
$cem01TempRoot = Join-Path (Get-Location).Path '.tmp\cem01-temp'
$env:TEMP = $cem01TempRoot
$env:TMP = $cem01TempRoot
$env:VITEST_MAX_WORKERS = '1'
$cem01Preload = (Join-Path (Get-Location).Path ($cem01Evidence+'/observe-startup-v2.cjs')).Replace('\','/')
$env:NODE_OPTIONS = '--require="' + $cem01Preload + '"'
pnpm exec node ($cem01Evidence+'/verify-observer-bootstrap.cjs') *> (Join-Path $cem01Evidence 'observer-bootstrap-preflight.log')
if ($LASTEXITCODE -ne 0) { throw 'Observer preload bootstrap failed; stop before target.' }
$env:DEBUG = 'vite:deps,vite:deps-scan,vite:transform,vite:time'
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path (Get-Location).Path ($cem01Evidence+'/diagnostic-target-v2.json')
pnpm test:e2e tests/e2e/compact-editor-menu.spec.ts --grep=CEM01.*360px --workers=1 --retries=0 --repeat-each=1 --max-failures=1 --reporter=list,json --output ($cem01Evidence+'/diagnostic-target-v2-artifacts') *> (Join-Path $cem01Evidence 'diagnostic-target-v2.log')
$cem01TargetExit = $LASTEXITCODE
Get-Content -LiteralPath (Join-Path $cem01Evidence 'diagnostic-target-v2.log') -Tail 40
$cem01Receipt = [ordered]@{kind='One target-only diagnostic after failed predecessor and fresh specific review';completedAt=[DateTime]::UtcNow.ToString('o');predecessorReexecuted=$false;targetExit=$cem01TargetExit;originalTimeout=30000;waitUntil='load unchanged';sourceChanges=0;extraObservation='Corrected fail-safe bounded HTTP/CDP/CPU preload + Vite debug';acceptance=$false;predecessorFailureRepaired=$false}
[IO.File]::WriteAllText((Join-Path (Get-Location).Path ($cem01Evidence+'/diagnostic-target-v2-receipt.json')),($cem01Receipt | ConvertTo-Json) + [Environment]::NewLine,[Text.UTF8Encoding]::new($false))
exit $cem01TargetExit
