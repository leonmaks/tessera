$ErrorActionPreference='Stop'
$cemEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-cem01-navigation-startup/evidence'
$cemRoot=Join-Path $cemEvidence 'original-v9'
if(Test-Path -LiteralPath $cemRoot){throw 'Original-condition attempt already exists'}
New-Item -ItemType Directory -Path $cemRoot | Out-Null
$cemProbe=New-Item -ItemType Directory -Path (Join-Path $cemRoot 'probe')
$cemObservers=New-Item -ItemType Directory -Path (Join-Path $cemRoot 'observers')
$cemPreflight=New-Item -ItemType Directory -Path (Join-Path $cemRoot 'preflight')
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
pnpm exec node (Join-Path $cemEvidence 'probe-formatter-v9.cjs') *> (Join-Path $cemRoot 'formatter-probe.log')
if($LASTEXITCODE -ne 0){throw 'Formatter preflight failed before scenarios'}
pnpm exec node (Join-Path $cemEvidence 'probe-loss-v7.cjs') *> (Join-Path $cemRoot 'loss-probe.log')
if($LASTEXITCODE -ne 0){throw 'Evidence-loss contract probe failed'}
pnpm exec node (Join-Path $cemEvidence 'probe-original-v7.cjs') $cemProbe.FullName *> (Join-Path $cemRoot 'probe.log')
if($LASTEXITCODE -ne 0){throw 'Observer probe failed before original tests'}
& (Join-Path $cemEvidence 'sample-commit-v4.ps1') -OutputRoot $cemPreflight.FullName -Preflight
if(-not(Test-Path -LiteralPath (Join-Path $cemPreflight.FullName 'sampler-ready.txt'))){throw 'Native counter preflight failed'}
. (Join-Path $cemEvidence 'read-commit-freshness-v9.ps1')
& (Join-Path $cemEvidence 'probe-commit-freshness-v9.ps1') -NativeSample (Join-Path $cemPreflight.FullName 'commit.jsonl') *> (Join-Path $cemRoot 'freshness-probe.log')
$env:TEMP=Join-Path (Get-Location).Path '.tmp\cem07-temp'
$env:TMP=$env:TEMP
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
$env:VITEST_MAX_WORKERS='1'
$env:DEBUG=$null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $cemRoot 'browser.json'
$env:CEM01_V4_OUTPUT=$cemObservers.FullName
$cemPreload=(Join-Path $cemEvidence 'observe-original-v7.cjs').Replace('\','/')
$cemBddArgs=@('test:bdd','--tags','@table-view-coordinate-options','--format','summary','--format','json:openspec/changes/fix-cem01-navigation-startup/evidence/original-v9/bdd.json')
$cemBrowserArgs=@('test:e2e','tests/e2e/compact-editor-menu.spec.ts','tests/e2e/editor-menu.spec.ts','tests/e2e/rich-block-table-views.spec.ts','--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $cemRoot 'browser-artifacts'))
$cemReceipt=[ordered]@{kind='One full original-command diagnostic; no repair acceptance';started=[DateTime]::UtcNow.ToString('o');bddExit=$null;browserExit=$null;observationExit=$null;temp=$env:TEMP;debug=$env:DEBUG;pathPrefix='D:\Program Files\Git\usr\bin';bddArguments=$cemBddArgs;browserArguments=$cemBrowserArgs;sourceChanges=0}
$cemBefore=@(Get-ChildItem '.tmp' -Filter 'table-view-coordinate-options-*.json' -File | Select-Object -ExpandProperty Name)
$cemSampler=$null
try{
 $cemSampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $cemEvidence 'sample-commit-v4.ps1'),'-OutputRoot',$cemRoot) -WindowStyle Hidden -PassThru
 $cemWatch=[Diagnostics.Stopwatch]::StartNew()
 while(-not(Test-Path (Join-Path $cemRoot 'sampler-ready.txt')) -and $cemWatch.Elapsed.TotalSeconds -lt 10 -and -not $cemSampler.HasExited){Start-Sleep -Milliseconds 100}
 if(-not(Test-Path (Join-Path $cemRoot 'sampler-ready.txt'))){throw 'No native sample before predecessor'}
 $cemReceipt.bddStarted=[DateTime]::UtcNow.ToString('o')
 & pnpm @cemBddArgs *> (Join-Path $cemRoot 'bdd.log')
 $cemReceipt.bddExit=$LASTEXITCODE
 $cemReceipt.bddFinished=[DateTime]::UtcNow.ToString('o')
 if($cemReceipt.bddExit -ne 0){$cemReceipt.status='STOPPED_PREDECESSOR_FAILURE';return}
 if($cemSampler.HasExited){throw 'Native sampler exited before target'}
 $cemReceipt.sampleBeforeTarget=Read-CemCommitFreshness -Line (Get-Content -LiteralPath (Join-Path $cemRoot 'commit.jsonl') -Tail 1)
 $env:NODE_OPTIONS='--require="'+$cemPreload+'"'
 $cemReceipt.browserStarted=[DateTime]::UtcNow.ToString('o')
 & pnpm @cemBrowserArgs *> (Join-Path $cemRoot 'browser.log')
 $cemReceipt.browserExit=$LASTEXITCODE
 $cemReceipt.browserFinished=[DateTime]::UtcNow.ToString('o')
 Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
 pnpm exec node (Join-Path $cemEvidence 'check-original-v7.cjs') $cemRoot *> (Join-Path $cemRoot 'observation.log')
 $cemReceipt.observationExit=$LASTEXITCODE
 $cemReceipt.status=if($cemReceipt.browserExit -ne 0){'STOPPED_BROWSER_FAILURE'}elseif($cemReceipt.observationExit -ne 0){'STOPPED_OBSERVATION_INCOMPLETE'}else{'DIAGNOSTIC_PASS_NO_REPAIR'}
}catch{$cemReceipt.status='STOPPED_LAUNCH_OR_OBSERVATION_ERROR';$cemReceipt.error=$_.Exception.Message}
finally{
 $cemReceipt.finished=[DateTime]::UtcNow.ToString('o')
 'STOP' | Set-Content -LiteralPath (Join-Path $cemRoot 'sampler-stop.txt')
 if($cemSampler){$cemSampler.WaitForExit(2000)|Out-Null}
 foreach($cemReport in Get-ChildItem '.tmp' -Filter 'table-view-coordinate-options-*.json' -File | Where-Object{$_.Name -notin $cemBefore}){Copy-Item -LiteralPath $cemReport.FullName -Destination (Join-Path $cemRoot $cemReport.Name)}
 $cemReceipt | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $cemRoot 'receipt.json') -Encoding utf8
 $cemReceipt | ConvertTo-Json -Depth 6
}
