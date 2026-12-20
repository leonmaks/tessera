$ErrorActionPreference='Stop'
$sortEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$sortReceiptPath=Join-Path $sortEvidence 'focused-r2.json'
$sortLog=Join-Path $sortEvidence 'focused-r2.log'
if((Test-Path -LiteralPath $sortReceiptPath) -or (Test-Path -LiteralPath $sortLog)){throw 'Focused R2 already exists'}
$sortPlan=Get-Content -LiteralPath (Join-Path $sortEvidence 'acceptance-r2.json') -Raw|ConvertFrom-Json
Remove-Item Env:NODE_OPTIONS -ErrorAction SilentlyContinue
Remove-Item Env:SORT_PROFILE_OUTPUT -ErrorAction SilentlyContinue
Remove-Item Env:DEBUG -ErrorAction SilentlyContinue
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE -ErrorAction SilentlyContinue
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_NAME -ErrorAction SilentlyContinue
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
$env:VITEST_MAX_WORKERS='1'
$sortArguments=@('test')+$sortPlan.focusedUnits+@('--maxWorkers=1')
$sortReceipt=[ordered]@{started=[DateTime]::UtcNow.ToString('o');command='pnpm';arguments=$sortArguments;status='STARTED'}
try{& pnpm @sortArguments *> $sortLog;$sortExit=$LASTEXITCODE;$sortReceipt.exitCode=$sortExit;$sortReceipt.status=if($sortExit -eq 0){'PASS'}else{'FAIL'}}
catch{$sortExit=1;$sortReceipt.status='FAIL';$sortReceipt.error=$_.Exception.Message}
finally{$sortReceipt.finished=[DateTime]::UtcNow.ToString('o');$sortReceipt|ConvertTo-Json -Depth 6|Set-Content -LiteralPath $sortReceiptPath -Encoding utf8}
exit $sortExit
