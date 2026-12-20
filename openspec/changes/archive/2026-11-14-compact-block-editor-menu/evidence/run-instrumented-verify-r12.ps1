$ErrorActionPreference = 'Stop'
$evidenceRoot = 'openspec/changes/compact-block-editor-menu/evidence'
$receipt = "$evidenceRoot/r12-instrumented-verify-receipt.json"
if (Test-Path -LiteralPath $receipt) { throw 'The single bounded diagnostic invocation already has a receipt.' }
node "$evidenceRoot/check-instrumented-verify-freeze.mjs" before
if ($LASTEXITCODE -ne 0) { throw 'Freeze mismatch before diagnostic verify' }
$env:PATH = 'D:\Program Files\Git\usr\bin;' + $env:PATH
$env:VITEST_MAX_WORKERS = '1'
$env:DEBUG = 'pw:api,pw:browser'
$started = [DateTime]::UtcNow
pnpm verify *> "$evidenceRoot/r12-instrumented-verify.log"
$result = $LASTEXITCODE
$finished = [DateTime]::UtcNow
Remove-Item Env:DEBUG
node "$evidenceRoot/check-instrumented-verify-freeze.mjs" after
$integrity = $LASTEXITCODE
$record = [ordered]@{purpose='single bounded reproduction/current verification; recovery disposition still required';command='pnpm verify';environmentDifference=@{DEBUG='pw:api,pw:browser'};unchangedEnvironment=@{VITEST_MAX_WORKERS='1';gitShPathPrefix='D:\Program Files\Git\usr\bin;'};started=$started.ToString('o');finished=$finished.ToString('o');exitCode=$result;status=$(if($result -eq 0){'PASS'}else{'FAIL'});integrityExitCode=$integrity;log="$evidenceRoot/r12-instrumented-verify.log";automaticRetries=0;remainingAcceptanceAuthorized=$false}
[IO.File]::WriteAllText($receipt, (ConvertTo-Json -InputObject $record -Depth 5))
Write-Output "Instrumented verify exit=$result; freeze exit=$integrity"
if ($result -ne 0) { exit $result }
exit $integrity
