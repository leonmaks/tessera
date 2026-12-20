$ErrorActionPreference='Stop'
$rtsEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence';$rtsRoot=Join-Path $rtsEvidence 'rts216-dom-capture-v2'
if(Test-Path -LiteralPath $rtsRoot){throw 'Capture destination exists; no repeat'}
New-Item -ItemType Directory -Path $rtsRoot|Out-Null
foreach($rtsVar in @('NODE_OPTIONS','MENU_HOST_OBSERVATION','PC_LAB_ROOT','PC_LAB_MODE','PC_CAPTURE_ROOT','INPUT_CPU_ROOT')){Remove-Item ('Env:'+$rtsVar) -ErrorAction SilentlyContinue}
$env:TEMP=Join-Path (Get-Location).Path '.tmp/cem07-temp';$env:TMP=$env:TEMP;$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH;$env:VITEST_MAX_WORKERS='1';$env:RTS216_CAPTURE_ROOT=$rtsRoot
$menuRoot=$rtsRoot;$menuNode=(Get-Command node -CommandType Application|Select-Object -First 1).Source
. (Join-Path $rtsEvidence 'page-create-lab-bounded-functions.ps1')
$rtsStep=Invoke-MenuBounded 'unchanged-v3' @('--require','./scripts/windows-user-info-shim.cjs','./node_modules/vitest/vitest.mjs','run','tests/unit/rts216-identity-restoration.test.ts','--maxWorkers=1','--config',(Join-Path $rtsEvidence 'rts216-dom-capture.vitest.config.ts'),'--reporter=json',('--outputFile='+ (Join-Path $rtsRoot 'report.json'))) 180000
Remove-Item Env:RTS216_CAPTURE_ROOT -ErrorAction SilentlyContinue
$rtsStep|ConvertTo-Json -Depth 7
if($rtsStep.status -eq 'PASS'){exit 0}else{exit 1}
