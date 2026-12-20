$ErrorActionPreference='Stop'
$sortEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$sortRoot=Join-Path $sortEvidence 'isolation-v1'
if(Test-Path -LiteralPath $sortRoot){throw 'Diagnostic already exists'}
New-Item -ItemType Directory -Path $sortRoot | Out-Null
foreach($sortDir in @('probe','preflight','observers')){New-Item -ItemType Directory -Path (Join-Path $sortRoot $sortDir)|Out-Null}
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
$sortReceipt=[ordered]@{kind='Counterfactual CSS isolation only; original benchmark assertions; no acceptance';started=[DateTime]::UtcNow.ToString('o');browserExit=$null;observationExit=$null;samplerStopped=$false;status='STARTED'}
$sortSampler=$null
try{
 pnpm exec node (Join-Path $sortEvidence 'probe-isolation-v1.cjs') (Join-Path $sortRoot 'probe') *> (Join-Path $sortRoot 'probe.log')
 if($LASTEXITCODE -ne 0){throw 'Observer contract probe failed'}
 & (Join-Path $sortEvidence 'sample-commit-v1.ps1') -OutputRoot (Join-Path $sortRoot 'preflight') -Preflight
 if(-not(Test-Path (Join-Path $sortRoot 'preflight/sampler-ready.txt'))){throw 'Native sample preflight failed'}
 $env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
 $env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH;$env:DEBUG=$null
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $sortRoot 'browser.json'
 $env:SORT_PROFILE_OUTPUT=Join-Path $sortRoot 'observers'
 $sortPreload=(Join-Path $sortEvidence 'observe-isolation-v1.cjs').Replace('\','/')
 $sortSampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $sortEvidence 'sample-commit-v1.ps1'),'-OutputRoot',$sortRoot) -WindowStyle Hidden -PassThru
 $sortWatch=[Diagnostics.Stopwatch]::StartNew()
 while(-not(Test-Path (Join-Path $sortRoot 'sampler-ready.txt')) -and $sortWatch.Elapsed.TotalSeconds -lt 10 -and -not $sortSampler.HasExited){Start-Sleep -Milliseconds 100}
 if(-not(Test-Path (Join-Path $sortRoot 'sampler-ready.txt'))){throw 'No native sample before browser'}
 $env:NODE_OPTIONS='--require="'+$sortPreload+'"'
 $sortReceipt.browserStarted=[DateTime]::UtcNow.ToString('o')
 pnpm test:e2e tests/e2e/rich-block-table-views.spec.ts '--grep=performance fixed 100x50 stable row sort click to local paint budget$' --workers=1 --retries=0 --max-failures=1 --reporter=list,json --output (Join-Path $sortRoot 'browser-artifacts') *> (Join-Path $sortRoot 'browser.log')
 $sortReceipt.browserExit=$LASTEXITCODE;$sortReceipt.browserFinished=[DateTime]::UtcNow.ToString('o')
}catch{$sortReceipt.status='STOPPED_DIAGNOSTIC_ERROR';$sortReceipt.error=$_.Exception.Message}
finally{
 Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
 try{
  'STOP'|Set-Content -LiteralPath (Join-Path $sortRoot 'sampler-stop.txt')
  if($sortSampler){$sortReceipt.samplerStopped=$sortSampler.WaitForExit(5000);if($sortReceipt.samplerStopped){$sortReceipt.samplerExit=$sortSampler.ExitCode}else{throw 'Sampler did not stop; stream not finalized'}}
  if($null -ne $sortReceipt.browserExit -and $sortReceipt.samplerStopped){
   pnpm exec node (Join-Path $sortEvidence 'check-isolation-v1.cjs') $sortRoot *> (Join-Path $sortRoot 'observation.log')
   $sortReceipt.observationExit=$LASTEXITCODE
   $sortReceipt.status=if($sortReceipt.browserExit -ne 0){'STOPPED_BROWSER_FAILURE'}elseif($sortReceipt.observationExit -ne 0 -or $sortReceipt.samplerExit -ne 0){'STOPPED_INCOMPLETE_OBSERVATION'}else{'DIAGNOSTIC_PASS_NO_ACCEPTANCE'}
  }
 }catch{$sortReceipt.status='STOPPED_CLEANUP_OR_OBSERVATION_ERROR';$sortReceipt.cleanupError=$_.Exception.Message}
 $sortReceipt.finished=[DateTime]::UtcNow.ToString('o')
 $sortReceipt|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $sortRoot 'receipt.json') -Encoding utf8
 $sortReceipt|ConvertTo-Json -Depth 6
}
if($sortReceipt.status -eq 'DIAGNOSTIC_PASS_NO_ACCEPTANCE'){exit 0}else{exit 1}
