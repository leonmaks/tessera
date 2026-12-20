$ErrorActionPreference='Stop'
$sort322Evidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence';$sort322Relative='openspec/changes/fix-table-sort-paint-budget/evidence/sort322-profile-v2';$menuRoot=Join-Path (Get-Location).Path $sort322Relative
if(Test-Path -LiteralPath $menuRoot){throw 'Diagnostic destination exists; no repeat'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null;foreach($sort322Dir in @('probe','preflight','observers')){New-Item -ItemType Directory -Path (Join-Path $menuRoot $sort322Dir)|Out-Null}
$menuNode=(Get-Command node -CommandType Application|Select-Object -First 1).Source
. (Join-Path $sort322Evidence 'page-create-lab-bounded-functions.ps1')
foreach($sort322Var in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','DEBUG','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE','PC_CAPTURE_ROOT','INPUT_CPU_ROOT','RTS216_CAPTURE_ROOT','PLAYWRIGHT_JSON_OUTPUT_FILE','PLAYWRIGHT_JSON_OUTPUT_NAME')){Remove-Item ('Env:'+$sort322Var) -ErrorAction SilentlyContinue}
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP;$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH;$env:VITEST_MAX_WORKERS='1'
$sort322Record=[ordered]@{kind='one instrumented original prefix/full88, not acceptance';started=[DateTime]::UtcNow.ToString('o');status='STARTED'};$sort322Sampler=$null;$sort322Browser=$null
try{
 foreach($sort322FreezeName in @('repair-freeze.json','rts216-repair-freeze.json')){$sort322Freeze=Get-Content (Join-Path $sort322Evidence $sort322FreezeName) -Raw|ConvertFrom-Json -AsHashtable;foreach($sort322File in $sort322Freeze.files.Keys){if((Get-FileHash -LiteralPath $sort322File).Hash.ToLowerInvariant() -ne $sort322Freeze.files[$sort322File].sha256 -or (Get-FileHash -LiteralPath $sort322Freeze.files[$sort322File].snapshot).Hash.ToLowerInvariant() -ne $sort322Freeze.files[$sort322File].sha256){throw 'Source/snapshot freeze drift'}}}
 $sort322Base=Get-Content (Join-Path $sort322Evidence 'sort322-original-tests-freeze.json') -Raw|ConvertFrom-Json -AsHashtable;foreach($sort322File in $sort322Base.files.Keys){if((Get-FileHash -LiteralPath $sort322File).Hash.ToLowerInvariant() -ne $sort322Base.files[$sort322File].sha256 -or (Get-FileHash -LiteralPath $sort322Base.files[$sort322File].snapshot).Hash.ToLowerInvariant() -ne $sort322Base.files[$sort322File].sha256){throw 'Original test/snapshot changed'}}
 Require-MenuStep (Invoke-MenuBounded 'probe' @((Join-Path $sort322Evidence 'probe-sort322-v1.cjs'),(Join-Path $menuRoot 'probe')) 30000)
 $sort322NodeBeforePreflight=$menuNode;try{$menuNode=(Get-Process -Id $PID).Path;Require-MenuStep (Invoke-MenuBounded 'native-preflight' @('-NoProfile','-File',(Join-Path $sort322Evidence 'sample-sort322-commit.ps1'),'-OutputRoot',(Join-Path $menuRoot 'preflight'),'-Preflight') 30000)}finally{$menuNode=$sort322NodeBeforePreflight}
 if(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'preflight/sampler-ready.txt'))){throw 'Native preflight failed'}
 $sort322Sampler=Start-Process -FilePath (Get-Process -Id $PID).Path -ArgumentList @('-NoProfile','-File',(Join-Path $sort322Evidence 'sample-sort322-commit.ps1'),'-OutputRoot',$menuRoot) -WindowStyle Hidden -PassThru
 $sort322Watch=[Diagnostics.Stopwatch]::StartNew();while(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt')) -and $sort322Watch.Elapsed.TotalSeconds -lt 10 -and -not $sort322Sampler.HasExited){Start-Sleep -Milliseconds 100};if(-not(Test-Path -LiteralPath (Join-Path $menuRoot 'sampler-ready.txt'))){throw 'No leading native sample'}
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'input-report.json';Require-MenuStep (Invoke-MenuBounded 'input' @('--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/rich-block-tables.spec.ts','--grep=performance fixed','--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $menuRoot 'input-artifacts')) 150000);Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME
 Require-MenuStep (Invoke-MenuBounded 'bdd-predecessor' @('--require','./scripts/windows-user-info-shim.cjs','--import','tsx','./node_modules/@cucumber/cucumber/bin/cucumber.js','--config','cucumber.mjs','--tags','@table-view-coordinate-options','--format','summary','--format',('json:'+ (Join-Path $sort322Relative 'bdd-predecessor-report.json'))) 180000)
 Require-MenuStep (Invoke-MenuBounded 'bdd-validation' @((Join-Path $sort322Evidence 'check-bdd-report.mjs'),(Join-Path $menuRoot 'bdd-predecessor-report.json'),'bdd-predecessor') 15000)
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $menuRoot 'browser.json';$env:SORT_PROFILE_OUTPUT=Join-Path $menuRoot 'observers';$env:NODE_OPTIONS='--require="'+(Join-Path $sort322Evidence 'observe-sort322-v1.cjs').Replace('\','/')+'"'
 $sort322Browser=Invoke-MenuBounded 'original88' @('--require','./scripts/windows-user-info-shim.cjs','./node_modules/@playwright/test/cli.js','test','tests/e2e/compact-editor-menu.spec.ts','tests/e2e/editor-menu.spec.ts','tests/e2e/rich-block-table-views.spec.ts','--workers=1','--retries=0','--max-failures=1','--global-timeout=1800000','--reporter=list,json','--output',(Join-Path $menuRoot 'browser-artifacts')) 1900000
 $sort322Record.browserStarted=$sort322Browser.started;$sort322Record.browserFinished=$sort322Browser.finished;$sort322Record.browserExit=$sort322Browser.exitCode
 Start-Sleep -Milliseconds 1000
}catch{$sort322Record.error=$_.Exception.Message}
finally{
 foreach($sort322Var in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','PLAYWRIGHT_JSON_OUTPUT_NAME')){Remove-Item ('Env:'+$sort322Var) -ErrorAction SilentlyContinue}
 try{
  'STOP'|Set-Content -LiteralPath (Join-Path $menuRoot 'sampler-stop.txt');if($sort322Sampler){if(-not $sort322Sampler.WaitForExit(5000)){$sort322Sampler.Kill();$sort322Sampler.WaitForExit(5000)|Out-Null;throw 'Sampler stop deadline'};$sort322Record.samplerExit=$sort322Sampler.ExitCode}
  if($sort322Browser){$sort322Audit=Invoke-MenuBounded 'observation-check' @((Join-Path $sort322Evidence 'check-sort322-profile.cjs'),$menuRoot) 90000;$sort322Record.observationStatus=$sort322Audit.status}
  $sort322Record.status=if($sort322Record.error -or -not $sort322Browser){'STOPPED_PREFIX_OR_INFRASTRUCTURE_ERROR'}elseif($sort322Browser.status -ne 'PASS'){'STOPPED_BROWSER_FAILURE'}elseif($sort322Record.observationStatus -ne 'PASS' -or $sort322Record.samplerExit -ne 0){'STOPPED_INCOMPLETE_OBSERVATION'}else{'DIAGNOSTIC_PASS_NOT_ACCEPTANCE'}
 }catch{$sort322Record.status='STOPPED_CLEANUP_OR_AUDIT_ERROR';$sort322Record.cleanupError=$_.Exception.Message}
 $sort322Record.finished=[DateTime]::UtcNow.ToString('o');$sort322Record|ConvertTo-Json -Depth 7|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8;$sort322Record|ConvertTo-Json -Depth 7
}
if($sort322Record.status -eq 'DIAGNOSTIC_PASS_NOT_ACCEPTANCE'){exit 0}else{exit 1}
