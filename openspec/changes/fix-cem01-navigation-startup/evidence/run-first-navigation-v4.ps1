$ErrorActionPreference = 'Stop'
$cemEvidence = Join-Path (Get-Location).Path 'openspec/changes/fix-cem01-navigation-startup/evidence'
$cemRoot = Join-Path $cemEvidence 'first-navigation-v4'
if (Test-Path -LiteralPath $cemRoot) { throw 'V4 campaign already exists; never reuse evidence' }
New-Item -ItemType Directory -Path $cemRoot | Out-Null
$cemPreflight = New-Item -ItemType Directory -Path (Join-Path $cemRoot 'preflight')
$cemProbeRoot = New-Item -ItemType Directory -Path (Join-Path $cemRoot 'probe')
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
pnpm exec node (Join-Path $cemEvidence 'probe-first-navigation-v4.cjs') $cemProbeRoot.FullName *> (Join-Path $cemRoot 'probe.log')
if ($LASTEXITCODE -ne 0) { throw 'No-browser observer contract probe failed; stop before original tests' }
& (Join-Path $cemEvidence 'sample-commit-v4.ps1') -OutputRoot $cemPreflight.FullName -Preflight
if (-not (Test-Path -LiteralPath (Join-Path $cemPreflight.FullName 'sampler-ready.txt'))) { throw 'Native commit preflight failed; stop before tests' }
$env:TEMP = Join-Path (Get-Location).Path '.tmp/cem01-temp'
$env:TMP = $env:TEMP
$env:VITEST_MAX_WORKERS = '1'
$env:DEBUG = 'pw:api,vite:deps'
$cemReceipts = @()
for ($cemAttempt = 1; $cemAttempt -le 3; $cemAttempt++) {
  $cemRun = New-Item -ItemType Directory -Path (Join-Path $cemRoot ('run-' + $cemAttempt))
  $cemObservers = New-Item -ItemType Directory -Path (Join-Path $cemRun.FullName 'observers')
  $cemReceipt = [ordered]@{attempt=$cemAttempt;started=[DateTime]::UtcNow.ToString('o');bddExit=$null;targetExecuted=$false;targetExit=$null;acceptance=$false;sourceChanges=0;timeoutMs=30000;retries=0}
  $cemSampler = $null
  try {
    Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
    $cemSampler = Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $cemEvidence 'sample-commit-v4.ps1'),'-OutputRoot',$cemRun.FullName) -WindowStyle Hidden -PassThru
    $cemReceipt.samplerPid=$cemSampler.Id
    $cemWait = [Diagnostics.Stopwatch]::StartNew()
    while (-not (Test-Path -LiteralPath (Join-Path $cemRun.FullName 'sampler-ready.txt')) -and $cemWait.Elapsed.TotalSeconds -lt 10 -and -not $cemSampler.HasExited) { Start-Sleep -Milliseconds 100 }
    if (-not (Test-Path -LiteralPath (Join-Path $cemRun.FullName 'sampler-ready.txt'))) { throw 'No valid contemporaneous native commit sample; stop before tests' }
    $cemBeforeReports = @(Get-ChildItem -LiteralPath '.tmp' -Filter 'table-view-coordinate-options-*.json' -File | Select-Object -ExpandProperty Name)
    pnpm test:bdd --tags @table-view-coordinate-options *> (Join-Path $cemRun.FullName 'predecessor.log')
    $cemReceipt.bddExit=$LASTEXITCODE
    $cemNewReports=@(Get-ChildItem -LiteralPath '.tmp' -Filter 'table-view-coordinate-options-*.json' -File | Where-Object { $_.Name -notin $cemBeforeReports })
    foreach ($cemReport in $cemNewReports) { Copy-Item -LiteralPath $cemReport.FullName -Destination (Join-Path $cemRun.FullName $cemReport.Name) }
    if ($cemReceipt.bddExit -ne 0) { $cemReceipt.status='STOPPED_PREDECESSOR_FAILURE'; break }
    $env:CEM01_V4_OUTPUT=$cemObservers.FullName
    $cemPreload=(Join-Path $cemEvidence 'observe-first-navigation-v4.cjs').Replace('\','/')
    $env:NODE_OPTIONS='--require="' + $cemPreload + '"'
    $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $cemRun.FullName 'target.json'
    $cemReceipt.targetExecuted=$true
    pnpm test:e2e tests/e2e/compact-editor-menu.spec.ts --grep=CEM01.*360px --workers=1 --retries=0 --repeat-each=1 --max-failures=1 --reporter=list,json --output (Join-Path $cemRun.FullName 'target-artifacts') *> (Join-Path $cemRun.FullName 'target.log')
    $cemReceipt.targetExit=$LASTEXITCODE
    $cemReceipt.status=if ($cemReceipt.targetExit -eq 0) { 'DIAGNOSTIC_PASS_NO_REPAIR' } else { 'STOPPED_TARGET_FAILURE' }
    if ($cemReceipt.targetExit -ne 0) { break }
  } catch { $cemReceipt.status='STOPPED_LAUNCH_OR_OBSERVATION_ERROR'; $cemReceipt.error=$_.Exception.Message; break }
  finally {
    $cemReceipt.finished=[DateTime]::UtcNow.ToString('o')
    'STOP' | Set-Content -LiteralPath (Join-Path $cemRun.FullName 'sampler-stop.txt') -Encoding utf8
    if ($cemSampler) { $cemSampler.WaitForExit(2000) | Out-Null }
    $cemReceipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $cemRun.FullName 'receipt.json') -Encoding utf8
    $cemReceipts += $cemReceipt
    $cemReceipt | ConvertTo-Json -Compress
  }
}
$cemReceipts | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $cemRoot 'campaign-receipts.json') -Encoding utf8
