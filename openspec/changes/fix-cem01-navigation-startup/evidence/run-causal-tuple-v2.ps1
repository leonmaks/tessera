$ErrorActionPreference = 'Stop'
$cemEvidence = Join-Path (Get-Location).Path 'openspec/changes/fix-cem01-navigation-startup/evidence'
foreach ($cemName in @('causal-tuple-v2-bdd.log','causal-tuple-v2-target.log','causal-tuple-v2-target.json','causal-tuple-v2-resources.jsonl','causal-tuple-v2-stop.json','causal-tuple-v2-receipt.json')) {
  if (Test-Path -LiteralPath (Join-Path $cemEvidence $cemName)) { throw "Evidence already exists: $cemName" }
}
$env:TEMP = Join-Path (Get-Location).Path '.tmp/cem01-temp'
$env:TMP = $env:TEMP
$env:VITEST_MAX_WORKERS = '1'
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
$env:DEBUG = 'pw:api,vite:deps'
$cemSampler = Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $cemEvidence 'sample-host-resources.ps1'),'-EvidenceRoot',$cemEvidence) -WindowStyle Hidden -PassThru
$cemReceipt = [ordered]@{kind='One specifically reviewed causal diagnostic tuple; not acceptance';started=[DateTime]::UtcNow.ToString('o');samplerPid=$cemSampler.Id;bddExit=$null;targetExecuted=$false;targetExit=$null;originalTimeout=30000;retries=0;sourceChanges=0;acceptance=$false}
try {
  pnpm test:bdd --tags @table-view-coordinate-options *> (Join-Path $cemEvidence 'causal-tuple-v2-bdd.log')
  $cemReceipt.bddExit = $LASTEXITCODE
  if ($LASTEXITCODE -ne 0) { $cemReceipt.status='STOPPED_AT_PREDECESSOR'; return }
  $cemPreload = (Join-Path $cemEvidence 'observe-startup-v2.cjs').Replace('\','/')
  $env:NODE_OPTIONS = '--require="' + $cemPreload + '"'
  $env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path $cemEvidence 'causal-tuple-v2-target.json'
  $cemReceipt.targetExecuted=$true
  pnpm test:e2e tests/e2e/compact-editor-menu.spec.ts --grep=CEM01.*360px --workers=1 --retries=0 --repeat-each=1 --max-failures=1 --reporter=list,json --output (Join-Path $cemEvidence 'causal-tuple-v2-target-artifacts') *> (Join-Path $cemEvidence 'causal-tuple-v2-target.log')
  $cemReceipt.targetExit=$LASTEXITCODE
  $cemReceipt.status='STOPPED_AFTER_ONE_TARGET'
} finally {
  $cemReceipt.finished=[DateTime]::UtcNow.ToString('o')
  $cemReceipt | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $cemEvidence 'causal-tuple-v2-receipt.json') -Encoding utf8
  [ordered]@{stopAt=$cemReceipt.finished} | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $cemEvidence 'causal-tuple-v2-stop.json') -Encoding utf8
  $cemSampler.WaitForExit(4000) | Out-Null
  $cemReceipt | ConvertTo-Json
}

