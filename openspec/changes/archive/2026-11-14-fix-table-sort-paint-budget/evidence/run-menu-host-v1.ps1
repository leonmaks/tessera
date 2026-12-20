$ErrorActionPreference='Stop'
$menuEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$menuRoot=Join-Path $menuEvidence 'menu-host-v1'
if(Test-Path -LiteralPath $menuRoot){throw 'Diagnostic already exists; no repeat'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null
foreach($menuDir in @('probe','observers')){New-Item -ItemType Directory -Path (Join-Path $menuRoot $menuDir)|Out-Null}
$menuPlan=Get-Content -LiteralPath (Join-Path $menuEvidence 'menu-prefix.json') -Raw|ConvertFrom-Json
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
foreach($menuVar in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','DEBUG','PLAYWRIGHT_JSON_OUTPUT_FILE','PLAYWRIGHT_JSON_OUTPUT_NAME','MENU_HOST_OBSERVATION')){Remove-Item ('Env:'+$menuVar) -ErrorAction SilentlyContinue}
$menuRecord=[ordered]@{kind='one original ordered prefix19 with host observation, no acceptance';started=[DateTime]::UtcNow.ToString('o');status='STARTED';browserExit=$null;observationExit=$null}
$menuSampler=$null;$menuProcess=$null;$menuOut=$null;$menuErr=$null
try{
 $env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'observe-menu-host-v1.cjs').Replace('\','/')+'"'
 $env:MENU_HOST_OBSERVATION=Join-Path $menuRoot 'probe'
 node (Join-Path $menuEvidence 'probe-menu-host-v1.cjs') *> (Join-Path $menuRoot 'probe.log');if($LASTEXITCODE -ne 0){throw 'Observer contract probe failed'}
 Remove-Item Env:NODE_OPTIONS;Remove-Item Env:MENU_HOST_OBSERVATION
 node (Join-Path $menuEvidence 'check-menu-observation.mjs') (Join-Path $menuRoot 'probe') --probe *> (Join-Path $menuRoot 'probe-check.log');if($LASTEXITCODE -ne 0){throw 'Observer probe completeness failed'}
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'collection.json'
 pnpm test:e2e @($menuPlan.files) '--grep' $menuPlan.grep --workers=1 --retries=0 --list --reporter=json *> (Join-Path $menuRoot 'collection.log');if($LASTEXITCODE -ne 0){throw 'Prefix collection failed'}
 node (Join-Path $menuEvidence 'check-menu-prefix.mjs') (Join-Path $menuRoot 'collection.json') *> (Join-Path $menuRoot 'collection-check.log');if($LASTEXITCODE -ne 0){throw 'Wrong diagnostic prefix'}
 Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME
 pnpm test:bdd --tags '@table-view-coordinate-options' --format summary --format 'json:openspec/changes/fix-table-sort-paint-budget/evidence/menu-host-v1/predecessor.json' *> (Join-Path $menuRoot 'predecessor.log');$menuRecord.predecessorExit=$LASTEXITCODE;if($LASTEXITCODE -ne 0){throw 'Predecessor failed'}
 node (Join-Path $menuEvidence 'check-bdd-report.mjs') (Join-Path $menuRoot 'predecessor.json') bdd-predecessor *> (Join-Path $menuRoot 'predecessor-check.log');if($LASTEXITCODE -ne 0){throw 'Predecessor report failed'}
 $menuSampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $menuEvidence 'sample-commit-v1.ps1'),'-OutputRoot',$menuRoot) -WindowStyle Hidden -PassThru
 $menuWatch=[Diagnostics.Stopwatch]::StartNew()
 while(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt')) -and $menuWatch.Elapsed.TotalSeconds -lt 10 -and -not $menuSampler.HasExited){Start-Sleep -Milliseconds 100}
 if(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt'))){throw 'No native sample before target'}
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'browser.json'
 $env:MENU_HOST_OBSERVATION=Join-Path $menuRoot 'observers'
 $env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'observe-menu-host-v1.cjs').Replace('\','/')+'"'
 $menuArguments=@('--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test')+$menuPlan.files+@('--grep',$menuPlan.grep,'--workers=1','--retries=0','--max-failures=1','--global-timeout=620000','--reporter=list,json','--output',(Join-Path $menuRoot 'browser-artifacts'))
 $menuRecord.command=(Get-Command node).Source;$menuRecord.arguments=$menuArguments
 $menuInfo=[Diagnostics.ProcessStartInfo]::new();$menuInfo.FileName=$menuRecord.command;$menuInfo.UseShellExecute=$false;$menuInfo.CreateNoWindow=$true;$menuInfo.RedirectStandardOutput=$true;$menuInfo.RedirectStandardError=$true
 foreach($menuArgument in $menuArguments){$menuInfo.ArgumentList.Add([string]$menuArgument)}
 $menuProcess=[Diagnostics.Process]::new();$menuProcess.StartInfo=$menuInfo
 $menuRecord.browserStarted=[DateTime]::UtcNow.ToString('o');if(-not $menuProcess.Start()){throw 'Target did not start'};$menuRecord.pid=$menuProcess.Id
 $menuOut=[IO.File]::Create((Join-Path $menuRoot 'browser.log'));$menuErr=[IO.File]::Create((Join-Path $menuRoot 'browser-stderr.log'))
 $menuOutTask=$menuProcess.StandardOutput.BaseStream.CopyToAsync($menuOut);$menuErrTask=$menuProcess.StandardError.BaseStream.CopyToAsync($menuErr)
 if(-not $menuProcess.WaitForExit(640000)){$menuRecord.outerDeadlineExceeded=$true;$menuProcess.Kill($true);if(-not $menuProcess.WaitForExit(5000)){throw 'Owned target tree did not stop'}}
 $menuOutTask.GetAwaiter().GetResult();$menuErrTask.GetAwaiter().GetResult();$menuRecord.browserExit=$menuProcess.ExitCode;$menuRecord.browserFinished=[DateTime]::UtcNow.ToString('o')
 Start-Sleep -Milliseconds 1000
}catch{$menuRecord.error=$_.Exception.Message;$menuRecord.status='STOPPED_DIAGNOSTIC_ERROR'}
finally{
 foreach($menuVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PLAYWRIGHT_JSON_OUTPUT_NAME')){Remove-Item ('Env:'+$menuVar) -ErrorAction SilentlyContinue}
 if($menuOut){$menuOut.Dispose()};if($menuErr){$menuErr.Dispose()}
 try{
  if($menuProcess -and -not $menuProcess.HasExited){$menuRecord.cleanupKilledTarget=$true;$menuProcess.Kill($true);if(-not $menuProcess.WaitForExit(5000)){throw 'Owned target cleanup failed'}}
  'STOP'|Set-Content -LiteralPath (Join-Path $menuRoot 'sampler-stop.txt')
  if($menuSampler){$menuRecord.samplerStopped=$menuSampler.WaitForExit(5000);if(-not $menuRecord.samplerStopped){$menuSampler.Kill();throw 'Sampler stop deadline failed'};$menuRecord.samplerExit=$menuSampler.ExitCode}
  $menuRecord|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
  if($null -ne $menuRecord.browserExit){
   node (Join-Path $menuEvidence 'check-menu-prefix.mjs') (Join-Path $menuRoot 'browser.json') *> (Join-Path $menuRoot 'browser-collection-check.log');$menuRecord.collectionExit=$LASTEXITCODE
   node (Join-Path $menuEvidence 'check-menu-observation.mjs') $menuRoot *> (Join-Path $menuRoot 'observation.log');$menuRecord.observationExit=$LASTEXITCODE
  }
  if($menuRecord.error -or $menuRecord.outerDeadlineExceeded -or $menuRecord.cleanupKilledTarget){$menuRecord.status='STOPPED_DIAGNOSTIC_ERROR'}elseif($menuRecord.browserExit -ne 0){$menuRecord.status='STOPPED_BROWSER_FAILURE'}elseif($menuRecord.observationExit -ne 0 -or $menuRecord.collectionExit -ne 0 -or $menuRecord.samplerExit -ne 0){$menuRecord.status='STOPPED_INCOMPLETE_OBSERVATION'}else{$menuRecord.status='DIAGNOSTIC_PASS_NO_ACCEPTANCE'}
 }catch{$menuRecord.status='STOPPED_CLEANUP_OR_OBSERVATION_ERROR';$menuRecord.cleanupError=$_.Exception.Message}
 $menuRecord.finished=[DateTime]::UtcNow.ToString('o');$menuRecord|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
 $menuRecord|ConvertTo-Json -Depth 8
}
if($menuRecord.status -eq 'DIAGNOSTIC_PASS_NO_ACCEPTANCE'){exit 0}else{exit 1}
