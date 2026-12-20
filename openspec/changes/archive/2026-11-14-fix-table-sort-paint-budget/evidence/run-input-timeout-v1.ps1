$ErrorActionPreference='Stop'
$menuEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$menuRoot=Join-Path $menuEvidence 'input-timeout-v1'
if(Test-Path -LiteralPath $menuRoot){throw 'Diagnostic exists; no repeat'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null;New-Item -ItemType Directory -Path (Join-Path $menuRoot 'observers')|Out-Null
$menuNode=(Get-Command node -CommandType Application|Select-Object -First 1).Source
. (Join-Path $menuEvidence 'page-create-lab-bounded-functions.ps1')
foreach($itVar in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','DEBUG','PLAYWRIGHT_JSON_OUTPUT_FILE','PLAYWRIGHT_JSON_OUTPUT_NAME','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE','PC_CAPTURE_ROOT')){Remove-Item ('Env:'+$itVar) -ErrorAction SilentlyContinue}
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP;$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH;$env:VITEST_MAX_WORKERS='1'
$itRecord=[ordered]@{kind='one original input test, instrumented diagnostic not acceptance';started=[DateTime]::UtcNow.ToString('o');status='STARTED'};$itSampler=$null;$itBrowser=$null
try{
 $itSampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $menuEvidence 'sample-commit-v1.ps1'),'-OutputRoot',$menuRoot) -WindowStyle Hidden -PassThru
 $itWatch=[Diagnostics.Stopwatch]::StartNew();while(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt')) -and $itWatch.Elapsed.TotalSeconds -lt 10 -and -not $itSampler.HasExited){Start-Sleep -Milliseconds 100}
 if(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt'))){throw 'No leading native sample'}
 $env:MENU_HOST_OBSERVATION=Join-Path $menuRoot 'observers';$env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'observe-menu-host-v4.cjs').Replace('\','/')+'"';$env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'browser.json'
 $itArgs=@('--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/rich-block-tables.spec.ts','--grep=performance fixed','--workers=1','--retries=0','--max-failures=1','--global-timeout=180000','--reporter=list,json','--output',(Join-Path $menuRoot 'browser-artifacts'))
 $itBrowser=Invoke-MenuBounded 'browser' $itArgs 200000;$itRecord.browserStarted=$itBrowser.started;$itRecord.browserFinished=$itBrowser.finished;$itRecord.browserExit=$itBrowser.exitCode
 Start-Sleep -Milliseconds 1000
}catch{$itRecord.error=$_.Exception.Message}
finally{
 foreach($itVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PLAYWRIGHT_JSON_OUTPUT_NAME')){Remove-Item ('Env:'+$itVar) -ErrorAction SilentlyContinue}
 try{
  'STOP'|Set-Content -LiteralPath (Join-Path $menuRoot 'sampler-stop.txt')
  if($itSampler){if(-not $itSampler.WaitForExit(5000)){$itSampler.Kill();$itSampler.WaitForExit(5000)|Out-Null;throw 'Native stop deadline'};$itRecord.samplerExit=$itSampler.ExitCode}
  $itRecord|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
  if($itBrowser){$itAudit=Invoke-MenuBounded 'execution-check' @((Join-Path $menuEvidence 'check-input-diagnostic.mjs'),(Join-Path $menuRoot 'browser.json')) 15000;$itRecord.executionStatus=$itAudit.status;$itObservation=Invoke-MenuBounded 'observation-check' @((Join-Path $menuEvidence 'check-menu-observation-v2.mjs'),$menuRoot) 15000;$itRecord.observationStatus=$itObservation.status}
  $itRecord.status=if($itRecord.error -or -not $itBrowser){'STOPPED_INFRASTRUCTURE_ERROR'}elseif($itBrowser.status -ne 'PASS'){'STOPPED_BROWSER_FAILURE'}elseif($itRecord.executionStatus -ne 'PASS' -or $itRecord.observationStatus -ne 'PASS' -or $itRecord.samplerExit -ne 0){'STOPPED_INCOMPLETE_OBSERVATION'}else{'DIAGNOSTIC_PASS_NO_ACCEPTANCE'}
 }catch{$itRecord.status='STOPPED_CLEANUP_OR_AUDIT_ERROR';$itRecord.cleanupError=$_.Exception.Message}
 $itRecord.finished=[DateTime]::UtcNow.ToString('o');$itRecord|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8;$itRecord|ConvertTo-Json -Depth 6
}
if($itRecord.status -eq 'DIAGNOSTIC_PASS_NO_ACCEPTANCE'){exit 0}else{exit 1}
