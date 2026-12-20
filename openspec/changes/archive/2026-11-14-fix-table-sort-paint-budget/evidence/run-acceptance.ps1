param([Parameter(Mandatory=$true)][ValidateSet('sort','remaining')][string]$Stage)
$ErrorActionPreference='Stop'
$sortEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$sortPlan=Get-Content -LiteralPath (Join-Path $sortEvidence 'acceptance.json') -Raw|ConvertFrom-Json
$sortOutput=Join-Path $sortEvidence ('acceptance-'+$Stage)
if(Test-Path -LiteralPath $sortOutput){throw 'Acceptance stage already exists; never silently repeat it'}
New-Item -ItemType Directory -Path $sortOutput|Out-Null
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
Remove-Item Env:SORT_PROFILE_OUTPUT -ErrorAction SilentlyContinue
Remove-Item Env:DEBUG -ErrorAction SilentlyContinue
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
$env:VITEST_MAX_WORKERS='1'
function Invoke-SortAcceptance([string]$Name,[string[]]$Arguments){
 $sortLog=Join-Path $sortOutput ($Name+'.log');$sortReceipt=Join-Path $sortOutput ($Name+'.json')
 $sortRecord=[ordered]@{name=$Name;command='pnpm';arguments=$Arguments;started=[DateTime]::UtcNow.ToString('o');status='STARTED'}
 Write-Output ('START '+$Name)
 try{& pnpm @Arguments *> $sortLog;$sortRecord.exitCode=$LASTEXITCODE;$sortRecord.status=if($LASTEXITCODE -eq 0){'PASS'}else{'FAIL'}}catch{$sortRecord.status='FAIL';$sortRecord.error=$_.Exception.Message}
 finally{$sortRecord.finished=[DateTime]::UtcNow.ToString('o');$sortRecord|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $sortReceipt -Encoding utf8}
 Write-Output ('END '+$Name+' '+$sortRecord.status)
 if($sortRecord.status -ne 'PASS'){throw ('Required acceptance failed: '+$Name)}
}
function Invoke-SortBrowser([string]$Name,[string]$File,[string[]]$Filter){
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $sortOutput ($Name+'-report.json')
 try{Invoke-SortAcceptance $Name (@('test:e2e',$File)+$Filter+@('--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $sortOutput ($Name+'-artifacts'))))}
 finally{Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue}
}
if($Stage -eq 'sort'){
 Invoke-SortBrowser 'sort' 'tests/e2e/rich-block-table-views.spec.ts' @('--grep=performance fixed 100x50 stable row sort click to local paint budget$')
}else{
 Invoke-SortBrowser 'input' 'tests/e2e/rich-block-tables.spec.ts' @('--grep=performance fixed')
 Invoke-SortBrowser 'views' 'tests/e2e/rich-block-table-views.spec.ts' @('--grep=performance fixed 100x20')
 foreach($sortFile in $sortPlan.browserFiles){Invoke-SortBrowser ('functional-'+[IO.Path]::GetFileNameWithoutExtension($sortFile)) $sortFile @('--grep-invert=performance fixed')}
 Invoke-SortAcceptance 'bdd' @('test:bdd','--tags',$sortPlan.bddTags,'--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortOutput 'bdd-report.json')))
 Invoke-SortAcceptance 'bdd-compat' @('test:bdd','--name','^(RES01-01|RES04-01|RTY07|RVN07)\b','--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortOutput 'bdd-compat-report.json')))
 Invoke-SortAcceptance 'parity' @('test:parity')
 Invoke-SortAcceptance 'verify' @('verify')
 Invoke-SortAcceptance 'desktop-build' @('build:desktop')
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $sortOutput 'desktop-report.json'
 try{Invoke-SortAcceptance 'desktop' (@('test:desktop')+$sortPlan.desktopFiles+@('--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $sortOutput 'desktop-artifacts')))}finally{Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue}
 Invoke-SortAcceptance 'strict' @('exec','openspec','validate','--all','--strict')
 Invoke-SortAcceptance 'gate-audit' @('check:phase-gate')
}
