$ErrorActionPreference='Stop'
$menuEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$menuRoot=Join-Path $menuEvidence 'page-create-lab-v1'
if(Test-Path -LiteralPath $menuRoot){throw 'Laboratory already exists; no repeats'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null
$menuNode=(Get-Command node).Source
. (Join-Path $menuEvidence 'page-create-lab-bounded-functions.ps1')
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
foreach($pcVar in @('NODE_OPTIONS','SORT_PROFILE_OUTPUT','DEBUG','PLAYWRIGHT_JSON_OUTPUT_FILE','PLAYWRIGHT_JSON_OUTPUT_NAME','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE')){Remove-Item ('Env:'+$pcVar) -ErrorAction SilentlyContinue}
$pcReceipt=[ordered]@{started=[DateTime]::UtcNow.ToString('o');kind='three predetermined synthetic classifier cases; no historical cause/acceptance';status='STARTED';qualified=@()}
try{
 foreach($pcMode in @('transport','postcommit','commit')){
  $pcCase=Join-Path $menuRoot $pcMode;New-Item -ItemType Directory -Path $pcCase|Out-Null;New-Item -ItemType Directory -Path (Join-Path $pcCase 'observers')|Out-Null
  $env:PC_LAB_ROOT=$pcCase;$env:PC_LAB_MODE=$pcMode;$env:MENU_HOST_OBSERVATION=Join-Path $pcCase 'observers'
  $env:NODE_OPTIONS='--require="'+(Join-Path $menuEvidence 'page-create-lab-fault.cjs').Replace('\','/')+'" --require="'+(Join-Path $menuEvidence 'observe-menu-host-v3.cjs').Replace('\','/')+'"'
  $pcRun=Invoke-MenuBounded ($pcMode+'-driver') @('--require','./scripts/windows-user-info-shim.cjs','--import','tsx',(Join-Path $menuEvidence 'page-create-lab-driver.ts')) 65000
  foreach($pcVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE')){Remove-Item ('Env:'+$pcVar) -ErrorAction SilentlyContinue}
  Require-MenuStep $pcRun
  Require-MenuStep (Invoke-MenuBounded ($pcMode+'-observation') @((Join-Path $menuEvidence 'check-menu-observation-v2.mjs'),(Join-Path $pcCase 'observers'),'--probe') 15000)
  Require-MenuStep (Invoke-MenuBounded ($pcMode+'-classification') @((Join-Path $menuEvidence 'classify-page-create-lab.mjs'),$pcCase,$pcMode) 15000)
  $pcReceipt.qualified+= $pcMode
 }
 $pcReceipt.status='QUALIFICATION_PASS_NO_ACCEPTANCE'
}catch{$pcReceipt.status='STOPPED_QUALIFICATION_FAILURE';$pcReceipt.error=$_.Exception.Message}
finally{
 foreach($pcVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE')){Remove-Item ('Env:'+$pcVar) -ErrorAction SilentlyContinue}
 $pcReceipt.finished=[DateTime]::UtcNow.ToString('o');$pcReceipt|ConvertTo-Json -Depth 6|Set-Content -LiteralPath (Join-Path $menuRoot 'receipt.json') -Encoding utf8
 $pcReceipt|ConvertTo-Json -Depth 6
}
if($pcReceipt.status -eq 'QUALIFICATION_PASS_NO_ACCEPTANCE'){exit 0}else{exit 1}
