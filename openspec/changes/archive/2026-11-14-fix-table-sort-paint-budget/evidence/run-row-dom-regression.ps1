param([Parameter(Mandatory=$true)][string]$Report)
$ErrorActionPreference='Stop'
& pnpm test tests/unit/table-row-dom-permutation.test.ts --maxWorkers=1 --reporter=json ('--outputFile='+$Report)
exit $LASTEXITCODE
