$ErrorActionPreference='Stop'
$rowDomEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$rowDomSavedHash=(Get-FileHash -LiteralPath (Join-Path $rowDomEvidence 'row-dom-generated-lock-v2.yaml') -Algorithm SHA256).Hash
if((Get-FileHash -LiteralPath 'pnpm-lock.yaml' -Algorithm SHA256).Hash -ne $rowDomSavedHash){throw 'Generated lock changed; no apply'}
$rowDomOwned=Get-Content (Join-Path $rowDomEvidence 'row-dom-unexpected-auto-install-process.json') -Raw|ConvertFrom-Json
if($rowDomOwned.CommandLine -notmatch '^\s*"([^"]+pnpm\.exe)"'){throw 'Cannot identify recorded native pnpm executable'}
$rowDomPnpm=$Matches[1];if(-not(Test-Path -LiteralPath $rowDomPnpm)){throw 'Recorded pnpm unavailable'}
$menuRoot=Join-Path $rowDomEvidence 'row-dom-installation-apply-v3';if(Test-Path -LiteralPath $menuRoot){throw 'Exclusive apply destination exists'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null
. (Join-Path $rowDomEvidence 'page-create-lab-bounded-functions.ps1')
$menuNode=(Get-Command node -CommandType Application|Select-Object -First 1).Source
Require-MenuStep (Invoke-MenuBounded 'all-document-lock-guard' @((Join-Path $rowDomEvidence 'check-row-dom-lock-v3.cjs')) 30000)
$menuNode=$rowDomPnpm
Require-MenuStep (Invoke-MenuBounded 'frozen-install' @('install','--ignore-scripts','--frozen-lockfile') 600000)
if((Get-FileHash -LiteralPath 'pnpm-lock.yaml' -Algorithm SHA256).Hash -ne $rowDomSavedHash){throw 'Frozen installer changed lockfile'}
