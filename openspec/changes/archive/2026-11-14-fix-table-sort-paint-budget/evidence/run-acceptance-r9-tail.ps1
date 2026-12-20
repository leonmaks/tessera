$ErrorActionPreference='Stop'
$sortEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$sortNativeIdentity=Get-Content -LiteralPath (Join-Path $sortEvidence 'row-dom-pnpm-native-identity.json') -Raw|ConvertFrom-Json
$sortPnpm=$sortNativeIdentity.path
if((Get-FileHash -LiteralPath $sortPnpm -Algorithm SHA256).Hash.ToLowerInvariant() -ne $sortNativeIdentity.sha256){throw 'Native pnpm identity drift'}
$sortPlan=Get-Content -LiteralPath (Join-Path $sortEvidence 'acceptance-r2.json') -Raw|ConvertFrom-Json
$sortRelative='openspec/changes/fix-table-sort-paint-budget/evidence/acceptance-r9-tail'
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
 $sortRecord=[ordered]@{name=$Name;command=$sortPnpm;arguments=$Arguments;started=[DateTime]::UtcNow.ToString('o');status='STARTED'}
 Write-Output ('START '+$Name)
 try{
  & $sortPnpm @Arguments *> $sortLog;$sortRecord.exitCode=$LASTEXITCODE;$sortRecord.status=if($LASTEXITCODE -eq 0){'PASS'}else{'FAIL'}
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
$sortCompatRegex='^(RES01-01|RES04-01|RTY07|RVN07)\b'
Invoke-SortAcceptance 'argv-qualification' @('exec','node',(Join-Path $sortEvidence 'check-bdd-compat-launch.mjs'),'argv',$sortCompatRegex)
Invoke-SortAcceptance 'filter-qualification' @('test:bdd','--dry-run','--name',$sortCompatRegex,'--format','summary','--format',('json:'+ (Join-Path $sortRelative 'filter-qualification-report.json')))
Invoke-SortAcceptance 'filter-identity-qualification' @('exec','node',(Join-Path $sortEvidence 'check-bdd-compat-launch.mjs'),'dry-run',(Join-Path $sortOutput 'filter-qualification-report.json')))
 Invoke-SortAcceptance 'bdd-compat' @('test:bdd','--name','^(RES01-01|RES04-01|RTY07|RVN07)\b','--fail-fast','--format','summary','--format',('json:'+ (Join-Path $sortRelative 'bdd-compat-report.json')))
 Invoke-SortAcceptance 'parity' @('test:parity')
 Invoke-SortAcceptance 'verify' @('verify')
 Invoke-SortAcceptance 'desktop-build' @('build:desktop')
 $env:PLAYWRIGHT_JSON_OUTPUT_NAME=Join-Path $sortOutput 'desktop-report.json'
 try{Invoke-SortAcceptance 'desktop' (@('test:desktop')+$sortPlan.desktopFiles+@('--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',(Join-Path $sortOutput 'desktop-artifacts')))}finally{Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue}
 Invoke-SortAcceptance 'strict' @('exec','openspec','validate','--all','--strict')
 Invoke-SortAcceptance 'gate-audit' @('check:phase-gate')

