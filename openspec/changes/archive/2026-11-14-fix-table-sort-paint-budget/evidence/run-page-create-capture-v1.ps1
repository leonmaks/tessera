$ErrorActionPreference='Stop'
$menuEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$menuRoot=Join-Path $menuEvidence 'page-create-capture-v1'
if(Test-Path -LiteralPath $menuRoot){throw 'Capture already exists; never repeat'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null;New-Item -ItemType Directory -Path (Join-Path $menuRoot 'observers')|Out-Null
$menuNode=(Get-Command node).Source
. (Join-Path $menuEvidence 'page-create-lab-bounded-functions.ps1')
foreach($pcVar in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','DEBUG','PLAYWRIGHT_JSON_OUTPUT_FILE','PLAYWRIGHT_JSON_OUTPUT_NAME','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE','PC_CAPTURE_ROOT')){Remove-Item ('Env:'+$pcVar) -ErrorAction SilentlyContinue}
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
$pcRecord=[ordered]@{kind='one bounded natural semantic capture; no acceptance';started=[DateTime]::UtcNow.ToString('o');status='STARTED'};$pcSampler=$null;$pcDriver=$null
try{
 $pcSampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $menuEvidence 'sample-commit-v1.ps1'),'-OutputRoot',$menuRoot) -WindowStyle Hidden -PassThru
 $pcWatch=[Diagnostics.Stopwatch]::StartNew();while(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt')) -and $pcWatch.Elapsed.TotalSeconds -lt 10 -and -not $pcSampler.HasExited){Start-Sleep -Milliseconds 100}
 if(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt'))){throw 'No leading native sample'}
 $env:PC_CAPTURE_ROOT=$menuRoot;$env:MENU_HOST_OBSERVATION=Join-Path $menuRoot 'observers';$env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'observe-menu-host-v4.cjs').Replace('\','/')+'"'
 $pcDriver=Invoke-MenuBounded 'driver' @('--require','./scripts/windows-user-info-shim.cjs','--import','tsx',(Join-Path $menuEvidence 'page-create-capture-driver.ts')) 180000
 $pcRecord.browserStarted=$pcDriver.started;$pcRecord.browserFinished=$pcDriver.finished
 Start-Sleep -Milliseconds 1000
}catch{$pcRecord.error=$_.Exception.Message}
finally{
 foreach($pcVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PC_CAPTURE_ROOT')){Remove-Item ('Env:'+$pcVar) -ErrorAction SilentlyContinue}
 try{
  'STOP'|Set-Content -LiteralPath (Join-Path $menuRoot 'sampler-stop.txt')
  if($pcSampler){if(-not $pcSampler.WaitForExit(5000)){$pcSampler.Kill();$pcSampler.WaitForExit(5000)|Out-Null;throw 'Native sampler stop deadline'};$pcRecord.samplerExit=$pcSampler.ExitCode}
  $pcRecord|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
  if($pcDriver -and $pcDriver.status -eq 'PASS'){
   $pcAudit=Invoke-MenuBounded 'observation' @((Join-Path $menuEvidence 'check-menu-observation-v2.mjs'),$menuRoot) 15000;$pcRecord.observationStatus=$pcAudit.status
   $pcResult=Get-Content -LiteralPath (Join-Path $menuRoot 'result.json') -Raw|ConvertFrom-Json;$pcRecord.workloadStatus=$pcResult.status;$pcRecord.attempts=$pcResult.attempts.Count
  }
  $pcRecord.status=if($pcRecord.error -or -not $pcDriver -or $pcDriver.status -ne 'PASS'){'STOPPED_INFRASTRUCTURE_ERROR'}elseif($pcRecord.observationStatus -ne 'PASS' -or $pcRecord.samplerExit -ne 0){'STOPPED_INCOMPLETE_OBSERVATION'}elseif($pcRecord.workloadStatus -eq 'NO_REPRO_NO_ACCEPTANCE'){'NO_REPRO_NO_ACCEPTANCE'}else{'STOPPED_'+$pcRecord.workloadStatus}
 }catch{$pcRecord.status='STOPPED_CLEANUP_OR_AUDIT_ERROR';$pcRecord.cleanupError=$_.Exception.Message}
 $pcRecord.finished=[DateTime]::UtcNow.ToString('o');$pcRecord|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8;$pcRecord|ConvertTo-Json -Depth 6
}
if($pcRecord.status -eq 'NO_REPRO_NO_ACCEPTANCE'){exit 0}else{exit 1}
