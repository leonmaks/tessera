$ErrorActionPreference='Stop'
$menuEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$menuRoot=Join-Path $menuEvidence 'menu-host-v4'
if(Test-Path -LiteralPath $menuRoot){throw 'Diagnostic already exists; no repeat'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null
foreach($menuDir in @('probe','observers')){New-Item -ItemType Directory -Path (Join-Path $menuRoot $menuDir)|Out-Null}
$menuPlan=Get-Content -LiteralPath (Join-Path $menuEvidence 'menu-prefix.json') -Raw|ConvertFrom-Json
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH;$env:VITEST_MAX_WORKERS='1'
foreach($menuVar in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','DEBUG','PLAYWRIGHT_JSON_OUTPUT_FILE','PLAYWRIGHT_JSON_OUTPUT_NAME','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE')){Remove-Item ('Env:'+$menuVar) -ErrorAction SilentlyContinue}
$menuPlan.files=@('tests/e2e/compact-editor-menu.spec.ts','tests/e2e/editor-menu.spec.ts','tests/e2e/rich-block-table-views.spec.ts')
$menuNode=(Get-Command node).Source
function Invoke-MenuBounded([string]$Name,[string[]]$Arguments,[int]$TimeoutMs){
 $menuStep=[ordered]@{name=$Name;command=$menuNode;arguments=$Arguments;deadlineMs=$TimeoutMs;started=[DateTime]::UtcNow.ToString('o');status='STARTED';exitCode=$null}
 $menuChild=$null;$menuOut=$null;$menuErr=$null;$menuOutTask=$null;$menuErrTask=$null
 Write-Host ('START '+$Name)
 try{
  $menuInfo=[Diagnostics.ProcessStartInfo]::new();$menuInfo.FileName=$menuNode;$menuInfo.UseShellExecute=$false;$menuInfo.CreateNoWindow=$true;$menuInfo.RedirectStandardOutput=$true;$menuInfo.RedirectStandardError=$true
  foreach($menuArgument in $Arguments){$menuInfo.ArgumentList.Add([string]$menuArgument)}
  $menuChild=[Diagnostics.Process]::new();$menuChild.StartInfo=$menuInfo
  if(-not $menuChild.Start()){throw 'Owned child did not start'};$menuStep.pid=$menuChild.Id
  $menuOut=[IO.File]::Create((Join-Path $menuRoot ($Name+'.log')));$menuErr=[IO.File]::Create((Join-Path $menuRoot ($Name+'-stderr.log')))
  $menuOutTask=$menuChild.StandardOutput.BaseStream.CopyToAsync($menuOut);$menuErrTask=$menuChild.StandardError.BaseStream.CopyToAsync($menuErr)
  if(-not $menuChild.WaitForExit($TimeoutMs)){$menuStep.outerDeadlineExceeded=$true;$menuChild.Kill($true);if(-not $menuChild.WaitForExit(5000)){throw 'Owned process tree did not stop'}}
  $menuStep.exitCode=$menuChild.ExitCode
 }catch{$menuStep.error=$_.Exception.Message}
 finally{
  try{if($menuChild -and -not $menuChild.HasExited){$menuStep.cleanupKilled=$true;$menuChild.Kill($true);if(-not $menuChild.WaitForExit(5000)){throw 'Owned child cleanup failed'}}}catch{$menuStep.cleanupError=$_.Exception.Message}
  try{foreach($menuTask in @($menuOutTask,$menuErrTask)){if($menuTask -and -not $menuTask.Wait(5000)){throw 'Output stream did not finish'}}}catch{$menuStep.outputError=$_.Exception.Message}
  if($menuOut){$menuOut.Dispose()};if($menuErr){$menuErr.Dispose()}
  $menuStep.status=if($menuStep.exitCode -eq 0 -and -not $menuStep.outerDeadlineExceeded -and -not $menuStep.error -and -not $menuStep.cleanupError -and -not $menuStep.outputError -and -not $menuStep.cleanupKilled){'PASS'}else{'FAIL'}
  $menuStep.finished=[DateTime]::UtcNow.ToString('o');$menuStep|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $menuRoot ($Name+'-run.json')) -Encoding utf8
 }
 Write-Host ('END '+$Name+' '+$menuStep.status)
 return $menuStep
}
function Require-MenuStep($Step){if($Step.status -ne 'PASS'){throw ('Required diagnostic stage failed: '+$Step.name)}}
$menuRecord=[ordered]@{kind='one original ordered prefix19 with host observation, no acceptance';started=[DateTime]::UtcNow.ToString('o');status='STARTED';browserExit=$null;observationExit=$null}
$menuSampler=$null;$menuBrowser=$null
try{
 $env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'observe-menu-host-v4.cjs').Replace('\','/')+'"';$env:MENU_HOST_OBSERVATION=Join-Path $menuRoot 'probe'
 $menuProbe=Invoke-MenuBounded 'probe' @((Join-Path $menuEvidence 'probe-menu-host-v1.cjs')) 30000
 Remove-Item Env:NODE_OPTIONS;Remove-Item Env:MENU_HOST_OBSERVATION
 Require-MenuStep $menuProbe
 Require-MenuStep (Invoke-MenuBounded 'probe-check' @((Join-Path $menuEvidence 'check-menu-observation-v2.mjs'),(Join-Path $menuRoot 'probe'),'--probe') 15000)
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'collection.json'
 $menuCollection=@('--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test')+$menuPlan.files+@('--grep',$menuPlan.grep,'--workers=1','--retries=0','--list','--reporter=json')
 Require-MenuStep (Invoke-MenuBounded 'collection' $menuCollection 60000)
 Require-MenuStep (Invoke-MenuBounded 'collection-check' @((Join-Path $menuEvidence 'check-menu-prefix.mjs'),(Join-Path $menuRoot 'collection.json')) 15000)
 Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME
 $menuBdd=@('--require','./scripts/windows-user-info-shim.cjs','--import','tsx','./node_modules/@cucumber/cucumber/bin/cucumber.js','--config','cucumber.mjs','--tags','@table-view-coordinate-options','--format','summary','--format',('json:'+ [IO.Path]::GetRelativePath((Get-Location).Path,(Join-Path $menuRoot 'predecessor.json')).Replace('\','/')))
 Require-MenuStep (Invoke-MenuBounded 'predecessor' $menuBdd 270000)
 Require-MenuStep (Invoke-MenuBounded 'predecessor-check' @((Join-Path $menuEvidence 'check-bdd-report.mjs'),(Join-Path $menuRoot 'predecessor.json'),'bdd-predecessor') 15000)
 $menuSampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $menuEvidence 'sample-commit-v1.ps1'),'-OutputRoot',$menuRoot) -WindowStyle Hidden -PassThru
 $menuWatch=[Diagnostics.Stopwatch]::StartNew()
 while(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt')) -and $menuWatch.Elapsed.TotalSeconds -lt 10 -and -not $menuSampler.HasExited){Start-Sleep -Milliseconds 100}
 if(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt'))){throw 'No native sample before target'}
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'browser.json';$env:MENU_HOST_OBSERVATION=Join-Path $menuRoot 'observers';$env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'observe-menu-host-v4.cjs').Replace('\','/')+'"'
 $menuArguments=@('--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test')+$menuPlan.files+@('--grep',$menuPlan.grep,'--workers=1','--retries=0','--max-failures=1','--global-timeout=620000','--reporter=list,json','--output',(Join-Path $menuRoot 'browser-artifacts'))
 $menuBrowser=Invoke-MenuBounded 'browser' $menuArguments 640000
 $menuRecord.browserStarted=$menuBrowser.started;$menuRecord.browserFinished=$menuBrowser.finished;$menuRecord.browserExit=$menuBrowser.exitCode;$menuRecord.browserStageStatus=$menuBrowser.status
 Start-Sleep -Milliseconds 1000
}catch{$menuRecord.error=$_.Exception.Message}
finally{
 foreach($menuVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PLAYWRIGHT_JSON_OUTPUT_NAME')){Remove-Item ('Env:'+$menuVar) -ErrorAction SilentlyContinue}
 try{
  'STOP'|Set-Content -LiteralPath (Join-Path $menuRoot 'sampler-stop.txt')
  if($menuSampler){$menuRecord.samplerStopped=$menuSampler.WaitForExit(5000);if(-not $menuRecord.samplerStopped){$menuSampler.Kill();if(-not $menuSampler.WaitForExit(5000)){throw 'Sampler cleanup failed'};throw 'Sampler stop deadline failed'};$menuRecord.samplerExit=$menuSampler.ExitCode}
  $menuRecord|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
  if($menuBrowser){
   $menuExecution=Invoke-MenuBounded 'execution-check' @((Join-Path $menuEvidence 'audit-menu-execution-v2.mjs'),(Join-Path $menuRoot 'browser.json'),(Join-Path $menuRoot 'execution-audit.json')) 15000;$menuRecord.executionExit=$menuExecution.exitCode;$menuRecord.executionStatus=$menuExecution.status
   $menuObservation=Invoke-MenuBounded 'observation-check' @((Join-Path $menuEvidence 'check-menu-observation-v2.mjs'),$menuRoot) 15000;$menuRecord.observationExit=$menuObservation.exitCode;$menuRecord.observationStatus=$menuObservation.status
  }
  if($menuRecord.error){$menuRecord.status='STOPPED_DIAGNOSTIC_ERROR'}elseif($menuRecord.browserStageStatus -ne 'PASS'){$menuRecord.status='STOPPED_BROWSER_FAILURE'}elseif($menuRecord.observationStatus -ne 'PASS' -or $menuRecord.executionStatus -ne 'PASS' -or $menuRecord.samplerExit -ne 0){$menuRecord.status='STOPPED_INCOMPLETE_OBSERVATION'}else{$menuRecord.status='DIAGNOSTIC_PASS_NO_ACCEPTANCE'}
 }catch{$menuRecord.status='STOPPED_CLEANUP_OR_OBSERVATION_ERROR';$menuRecord.cleanupError=$_.Exception.Message}
 $menuRecord.finished=[DateTime]::UtcNow.ToString('o');$menuRecord|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
 $menuRecord|ConvertTo-Json -Depth 8
}
if($menuRecord.status -eq 'DIAGNOSTIC_PASS_NO_ACCEPTANCE'){exit 0}else{exit 1}
