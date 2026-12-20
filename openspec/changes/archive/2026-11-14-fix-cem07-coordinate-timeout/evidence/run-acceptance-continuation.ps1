$ErrorActionPreference = 'Stop'
$cem07Evidence = 'openspec/changes/fix-cem07-coordinate-timeout/evidence'
$env:TEMP = Join-Path (Get-Location).Path '.tmp\cem07-temp'
$env:TMP = $env:TEMP
$env:PATH = 'D:\Program Files\Git\usr\bin;' + $env:PATH
$env:VITEST_MAX_WORKERS = '1'
$env:DEBUG = $null
$env:PLAYWRIGHT_JSON_OUTPUT_NAME = Join-Path (Get-Location).Path ($cem07Evidence + '/browser-current.json')
$cem07Receipts = [Collections.Generic.List[object]]::new()
function Invoke-Cem07Check {
  param([string]$CheckName,[string[]]$InvocationArguments)
  $cem07Log = Join-Path $cem07Evidence ($CheckName + '.log')
  $cem07Started = [DateTime]::UtcNow.ToString('o')
  & pnpm @InvocationArguments *> $cem07Log
  $cem07Exit = $LASTEXITCODE
  $cem07Receipts.Add([ordered]@{name=$CheckName;executable='pnpm';arguments=$InvocationArguments;started=$cem07Started;finished=[DateTime]::UtcNow.ToString('o');exitCode=$cem07Exit;status=$(if($cem07Exit -eq 0){'PASS'}else{'FAIL'});log=$cem07Log;debug=$false;temp=$env:TEMP})
  [IO.File]::WriteAllText((Join-Path (Get-Location).Path ($cem07Evidence + '/acceptance-current-command-receipts.json')),($cem07Receipts | ConvertTo-Json -Depth 8) + [Environment]::NewLine,[Text.UTF8Encoding]::new($false))
  Write-Output ($CheckName + ': exit ' + $cem07Exit)
  Get-Content -LiteralPath $cem07Log -Tail 7
  if ($cem07Exit -ne 0) { throw ('Required failure: ' + $CheckName + '; stop before another run or edit.') }
}
& node ($cem07Evidence+'/assert-frozen.mjs')
if ($LASTEXITCODE -ne 0) { throw 'Frozen sources changed; stop before acceptance.' }
Invoke-Cem07Check 'browser-current' @('test:e2e','tests/e2e/compact-editor-menu.spec.ts','tests/e2e/editor-menu.spec.ts','tests/e2e/rich-block-table-views.spec.ts','--workers=1','--retries=0','--max-failures=1','--reporter=list,json','--output',($cem07Evidence+'/browser-current-artifacts'))
Invoke-Cem07Check 'parity-current' @('test:parity')
Invoke-Cem07Check 'verify-current' @('verify')
Invoke-Cem07Check 'strict-current' @('exec','openspec','validate','--all','--strict')
Invoke-Cem07Check 'audit-current' @('check:phase-gate')
& node ($cem07Evidence+'/check-integrity.mjs') --post *> ($cem07Evidence+'/integrity-after-current.log')
$cem07IntegrityExit = $LASTEXITCODE
Get-Content -LiteralPath ($cem07Evidence+'/integrity-after-current.log') -Tail 6
if ($cem07IntegrityExit -ne 0) { throw 'Required integrity failure; stop.' }
