$ErrorActionPreference='Stop'
$env:VITEST_MAX_WORKERS='1'
$base='openspec/changes/add-rich-block-tables-stage-2/evidence'
function Invoke-HarnessProbe([int]$Stage,[string]$Name,[string]$Pattern) {
 $prefix="rich-block-tables-stage-$Stage-bdd-*"
 $before=@(Get-ChildItem -LiteralPath '.tmp' -Directory -Filter $prefix | ForEach-Object {$_.FullName})
 $arguments=@('test:bdd','--fail-fast','--name',$Pattern,'--format',"json:$base/bdd-harness-$Name.json")
 [Console]::WriteLine("START harness $Name")
 & pnpm @arguments *> "$base/bdd-harness-$Name.txt"
 $code=$LASTEXITCODE
 if($code -ne 0){throw "Focused $Name failed exit=$code"}
 $created=@(Get-ChildItem -LiteralPath '.tmp' -Directory -Filter $prefix | Where-Object {$before -notcontains $_.FullName -and @(Get-ChildItem -LiteralPath $_.FullName -File -Filter '*.json').Count -gt 0})
 if($created.Count -ne 1){throw "Ambiguous fresh BDD parent for $Name"}
 [Console]::WriteLine("END harness $Name PASS")
 return $created[0].FullName
}
$historical=@{}
foreach($directory in @("$base/final-9-failed-bdd1-children","$base/RBT02-cold-start-diagnostic-artifacts")) {
 Get-ChildItem -LiteralPath $directory -Recurse -File | ForEach-Object {$historical[$_.FullName]=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}
}
$historical | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath "$base/bdd-harness-historical-before.json" -Encoding utf8
$first=Invoke-HarnessProbe 1 'stage1-A' 'RBT0[12]'
$firstHashes=@{}
Get-ChildItem -LiteralPath $first -Recurse -File | ForEach-Object {$firstHashes[$_.FullName]=(Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLowerInvariant()}
$firstHashes | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath "$base/bdd-harness-first-before.json" -Encoding utf8
$second=Invoke-HarnessProbe 1 'stage1-B' 'RBT0[12]'
$third=Invoke-HarnessProbe 2 'stage2-C' 'RTS207'
foreach($fingerprints in @($historical,$firstHashes)) {
 foreach($entry in $fingerprints.GetEnumerator()) {
  if((Get-FileHash -LiteralPath $entry.Key -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.Value){throw "Earlier evidence drift: $($entry.Key)"}
 }
}
& python "$base/check-bdd-harness-contract.py" $first $second $third "$base/RBT02-cold-start-diagnostic-artifacts" *> "$base/bdd-harness-contract-green.txt"
if($LASTEXITCODE -ne 0){throw 'BDD harness evidence contract failed'}
@{result='PASS';parents=@($first,$second,$third);historicalFilesVerified=$historical.Count;firstInvocationFilesVerified=$firstHashes.Count} | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath "$base/bdd-harness-focused-receipt.json" -Encoding utf8
Get-Content -LiteralPath "$base/bdd-harness-contract-green.txt"
