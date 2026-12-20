$ErrorActionPreference='Stop'
$pcWorkspace='E:\dev\codex\tessera_2'
if(-not [string]::Equals((Get-Location).Path,$pcWorkspace,[StringComparison]::OrdinalIgnoreCase)){throw 'Wrong workspace'}
$pcEvidence=Join-Path $pcWorkspace 'openspec/changes/fix-table-sort-paint-budget/evidence'
$pcReceipt=Join-Path $pcEvidence 'page-create-usn-admin-v4-consent.json'
if((Test-Path -LiteralPath $pcReceipt) -or (Test-Path -LiteralPath (Join-Path $pcEvidence 'page-create-usn-admin-v4.json'))){throw 'Administrative read already requested'}
$pcExpected=@{'read-retained-usn-admin-v4.mjs'='640BA040FE350766963D3C8FE8B6D92F89AA3D4BC6C543CF0C1A0AC291D5AE6A';'usn-versioned-csv.mjs'='D6CF9ECC240D25BFB0B4405EB848EEED122E4045AFC9AC677342322722BFF5A3';'usn-exact-csv.mjs'='0AE88079EEFD17E29F02435B663D874C7F14A95DA45F9DD494ACED2F9A9C6AC2'}
foreach($pcFile in $pcExpected.Keys){if((Get-FileHash -Algorithm SHA256 -LiteralPath (Join-Path $pcEvidence $pcFile)).Hash -ne $pcExpected[$pcFile]){throw 'Reviewed helper drift'}}
$pcNode='E:\Program Files\nodejs\node.exe';$pcSignature=Get-AuthenticodeSignature -LiteralPath $pcNode
if($pcSignature.Status -ne 'Valid' -or $pcSignature.SignerCertificate.Subject -notmatch 'CN=OpenJS Foundation'){throw 'Expected signed installed Node unavailable'}
foreach($pcVariable in @('NODE_OPTIONS','NODE_COMPILE_CACHE','NODE_V8_COVERAGE','NODE_REDIRECT_WARNINGS')){Remove-Item ('Env:'+$pcVariable) -ErrorAction SilentlyContinue}
$pcRecord=[ordered]@{at=[DateTime]::UtcNow.ToString('o');action='Present normal Windows UAC request for bounded read-only existing E: journal';node=$pcNode;cwd=$pcWorkspace;helpers=$pcExpected;status='REQUESTING_WINDOWS_CONSENT'}
try{
 $pcProcess=Start-Process -FilePath $pcNode -ArgumentList @('"'+(Join-Path $pcEvidence 'read-retained-usn-admin-v4.mjs')+'"') -WorkingDirectory $pcWorkspace -Verb RunAs -WindowStyle Hidden -PassThru
 $pcRecord.status='WINDOWS_CONSENT_GRANTED_PROCESS_STARTED';$pcRecord.pid=$pcProcess.Id
}catch{$pcRecord.status='WINDOWS_CONSENT_NOT_GRANTED_OR_LAUNCH_FAILED';$pcRecord.error=$_.Exception.Message}
$pcRecord|ConvertTo-Json -Depth 6|Set-Content -LiteralPath $pcReceipt -Encoding utf8
$pcRecord|ConvertTo-Json -Depth 6
if($pcRecord.status -ne 'WINDOWS_CONSENT_GRANTED_PROCESS_STARTED'){exit 1}
