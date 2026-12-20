param([Parameter(Mandatory=$true)][ValidateSet('focused','remaining')][string]$Stage)
$ErrorActionPreference='Stop'
$sortEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$sortPlan=Get-Content -LiteralPath (Join-Path $sortEvidence 'acceptance-r2.json') -Raw|ConvertFrom-Json
$sortRelative='openspec/changes/fix-table-sort-paint-budget/evidence/acceptance-r9-'+$Stage
$sortOutput=Join-Path (Get-Location).Path $sortRelative
if(Test-Path -LiteralPath $sortOutput){throw 'Acceptance stage already exists; never silently repeat it'}
New-Item -ItemType Directory -Path $sortOutput|Out-Null
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
Remove-Item Env:SORT_PROFILE_OUTPUT -ErrorAction SilentlyContinue
Remove-Item Env:DEBUG -ErrorAction SilentlyContinue
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue
foreach($pcVar in @('MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE','PC_CAPTURE_ROOT','INPUT_CPU_ROOT')){Remove-Item ('Env:'+$pcVar) -ErrorAction SilentlyContinue}
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
$env:VITEST_MAX_WORKERS='1'
function Invoke-SortAcceptance([string]$Name,[string[]]$Arguments){
 $sortLog=Join-Path $sortOutput ($Name+'.log');$sortReceipt=Join-Path $sortOutput ($Name+'.json')
 $sortRecord=[ordered]@{name=$Name;command='pnpm';arguments=$Arguments;started=[DateTime]::UtcNow.ToString('o');status='STARTED'}
 Write-Output ('START '+$Name)
 try{
  & pnpm @Arguments *> $sortLog;$sortRecord.exitCode=$LASTEXITCODE;$sortRecord.status=if($LASTEXITCODE -eq 0){'PASS'}else{'FAIL'}
  if($sortRecord.status -eq 'PASS' -and $Name.StartsWith('bdd')){
   & node (Join-Path $sortEvidence $(if($Name -eq 'bdd-rts216'){'check-rts216-bdd.mjs'}elseif($Name -eq 'bdd-row-dom'){'check-row-dom-bdd.mjs'}else{'check-bdd-report.mjs'})) (Join-Path $sortOutput ($Name+'-report.json')) $Name *> (Join-Path $sortOutput ($Name+'-validation.log'))
   $sortRecord.validationExit=$LASTEXITCODE;if($LASTEXITCODE -ne 0){$sortRecord.status='FAIL'}
  }
 }catch{$sortRecord.status='FAIL';$sortRecord.error=$_.Exception.Message}
 finally{$sortRecord.finished=[DateTime]::UtcNow.ToString('o');$sortRecord|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $sortReceipt -Encoding utf8}
 Write-Output ('END '+$Name+' '+$sortRecord.status)
 if($sortRecord.status -ne 'PASS'){throw ('Required acceptance failed: '+$Name)}
}
function Invoke-SortBrowser([string]$Name,[string[]]$Files,[string[]]$Filter){
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $sortOutput ($Name+'-report.json')
 try{Invoke-SortAcceptance $Name (@('test:e2e')+$Files+$Filter+@('--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $sortOutput ($Name+'-artifacts'))))}
 finally{Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue}
 if($Name -eq 'rts216-original'){Invoke-SortAcceptance 'rts216-identity-check' @('exec','node',(Join-Path $sortEvidence 'check-rts216-original-result.mjs'),(Join-Path $sortOutput 'rts216-original-report.json'))}
}
if($Stage -eq 'focused'){
 Invoke-SortAcceptance 'focused-units' (@('test')+@($sortPlan.focusedUnits)+@('tests/unit/rts216-identity-restoration.test.ts','tests/unit/rich-table-keyboard.test.ts','tests/unit/rich-table-clipboard.test.ts','tests/unit/rich-tables.test.ts','--maxWorkers=1','--reporter=json',('--outputFile='+ (Join-Path $sortOutput 'focused-units-report.json'))))
 Invoke-SortBrowser 'rts216-original' 'tests/e2e/rich-block-table-views.spec.ts' @('--grep=RTS216 restored applied predicates are inspectable and unrelated view actions preserve a draft filter$')
 Invoke-SortBrowser 'adjacent-session' @('tests/e2e/session-restore.spec.ts','tests/e2e/stale-session.spec.ts','tests/e2e/workspace-section-restore.spec.ts') @()
 Invoke-SortAcceptance 'bdd-rts216' @('test:bdd','--tags','@rts216-identity-restoration','--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortRelative 'bdd-rts216-report.json')))
 Invoke-SortAcceptance 'bdd-row-dom' @('test:bdd','--tags','@table-row-dom-permutation','--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortRelative 'bdd-row-dom-report.json')))
}else{
 Invoke-SortBrowser 'input' 'tests/e2e/rich-block-tables.spec.ts' @('--grep=performance fixed')
 Invoke-SortAcceptance 'bdd-predecessor' @('test:bdd','--tags','@table-view-coordinate-options','--format','summary','--format',('json:'+ (Join-Path $sortRelative 'bdd-predecessor-report.json')))
 Invoke-SortBrowser 'original88' $sortPlan.historicalBrowserFiles @()
 foreach($sortFile in @($sortPlan.browserFiles | Where-Object {$_ -notin $sortPlan.historicalBrowserFiles})){Invoke-SortBrowser ('functional-'+[IO.Path]::GetFileNameWithoutExtension($sortFile)) $sortFile @('--grep-invert=performance fixed')}
 Invoke-SortAcceptance 'ui-union' @('exec','node',(Join-Path $sortEvidence 'check-ui-union-r9.mjs'))
 Invoke-SortAcceptance 'bdd' @('test:bdd','--tags',$sortPlan.bddTags,'--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortRelative 'bdd-report.json')))
 Invoke-SortAcceptance 'bdd-compat' @('test:bdd','--name','^(RES01-01|RES04-01|RTY07|RVN07)\b','--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortRelative 'bdd-compat-report.json')))
 Invoke-SortAcceptance 'parity' @('test:parity')
 Invoke-SortAcceptance 'verify' @('verify')
 Invoke-SortAcceptance 'desktop-build' @('build:desktop')
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $sortOutput 'desktop-report.json'
 try{Invoke-SortAcceptance 'desktop' (@('test:desktop')+$sortPlan.desktopFiles+@('--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $sortOutput 'desktop-artifacts')))}finally{Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue}
 Invoke-SortAcceptance 'strict' @('exec','openspec','validate','--all','--strict')
 Invoke-SortAcceptance 'gate-audit' @('check:phase-gate')
}
