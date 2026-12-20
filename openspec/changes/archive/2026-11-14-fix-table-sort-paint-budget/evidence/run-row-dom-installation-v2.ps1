param([Parameter(Mandatory=$true)][ValidateSet('lock','apply')][string]$Stage)
$ErrorActionPreference='Stop'
$rowDomEvidence=Join-Path (Get-Location).Path 'openspec/changes/fix-table-sort-paint-budget/evidence'
$rowDomOwned=Get-Content (Join-Path $rowDomEvidence 'row-dom-unexpected-auto-install-process.json') -Raw|ConvertFrom-Json
if($rowDomOwned.CommandLine -notmatch '^\s*"([^"]+pnpm\.exe)"'){throw 'Cannot identify recorded native pnpm executable'}
$menuNode=$Matches[1];if(-not(Test-Path -LiteralPath $menuNode)){throw 'Recorded native pnpm unavailable'}
$menuRoot=Join-Path $rowDomEvidence ('row-dom-installation-'+$Stage+'-v2');if(Test-Path -LiteralPath $menuRoot){throw 'Exclusive installation stage already exists'}
New-Item -ItemType Directory -Path $menuRoot|Out-Null
. (Join-Path $rowDomEvidence 'page-create-lab-bounded-functions.ps1')
if($Stage -eq 'lock'){
 Require-MenuStep (Invoke-MenuBounded 'lockfile' @('install','--ignore-scripts','--lockfile-only','--no-frozen-lockfile') 300000)
 $rowDomPnpm=$menuNode;try{$menuNode=(Get-Command node -CommandType Application|Select-Object -First 1).Source;Require-MenuStep (Invoke-MenuBounded 'lock-guard' @((Join-Path $rowDomEvidence 'check-row-dom-lock-v2.cjs')) 30000)}finally{$menuNode=$rowDomPnpm}
}else{
 $rowDomPnpm=$menuNode;try{$menuNode=(Get-Command node -CommandType Application|Select-Object -First 1).Source;Require-MenuStep (Invoke-MenuBounded 'lock-guard-before-apply' @((Join-Path $rowDomEvidence 'check-row-dom-lock-v2.cjs')) 30000)}finally{$menuNode=$rowDomPnpm}
 $rowDomLockHash=(Get-FileHash -LiteralPath 'pnpm-lock.yaml' -Algorithm SHA256).Hash
 Require-MenuStep (Invoke-MenuBounded 'frozen-install' @('install','--ignore-scripts','--frozen-lockfile') 600000)
 if((Get-FileHash -LiteralPath 'pnpm-lock.yaml' -Algorithm SHA256).Hash -ne $rowDomLockHash){throw 'Frozen installer changed lockfile'}
}
