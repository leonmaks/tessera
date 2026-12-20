$ErrorActionPreference='Stop'
$sort322Workspace=[IO.Path]::GetFullPath('E:\dev\codex\tessera_2')
$sort322Parent=Join-Path $sort322Workspace '.tmp'
$sort322Allowed='C:\Users\NVISEN\.codex\visualizations\2026\11\13\01a1d5e4-15bf-7271-bfb2-81de3a238317'
$sort322Destination=[IO.Path]::GetFullPath((Join-Path $sort322Allowed 'sort322-owned-test-databases'))
if(-not $sort322Destination.StartsWith($sort322Allowed+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Destination outside explicit writable root'}
if(Test-Path -LiteralPath $sort322Destination){throw 'Exclusive destination already exists'}
$sort322Names=@('editor-e2e-1794669471234.sqlite','editor-e2e-1794669814868.sqlite','editor-e2e-1794670618516.sqlite','editor-e2e-1794671182683.sqlite')
$sort322Manifest=[ordered]@{started=[DateTime]::UtcNow.ToString('o');kind='Raw evidence-preserving relocation of four closed task-owned temporary seeded graphs';status='PRECHECK';volumesBefore=@(Get-PSDrive -PSProvider FileSystem|Where-Object Name -in @('C','E')|Select-Object Name,Free);files=@()}
foreach($sort322Name in $sort322Names){
 $sort322Source=[IO.Path]::GetFullPath((Join-Path $sort322Parent $sort322Name))
 if([IO.Path]::GetDirectoryName($sort322Source) -ne $sort322Parent){throw 'Source outside exact intended temporary parent'}
 foreach($sort322Suffix in @('-wal','-shm','-journal')){if(Test-Path -LiteralPath ($sort322Source+$sort322Suffix)){throw 'SQLite sidecar exists; cannot relocate'}}
 $sort322Handle=[IO.File]::Open($sort322Source,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None);try{$sort322Length=$sort322Handle.Length}finally{$sort322Handle.Dispose()}
 $sort322Hash=(Get-FileHash -LiteralPath $sort322Source -Algorithm SHA256).Hash.ToLowerInvariant()
 $sort322Manifest.files+=@{source=$sort322Source;destination=(Join-Path $sort322Destination $sort322Name);bytes=$sort322Length;sha256=$sort322Hash;copied=$false;removed=$false}
}
if(($sort322Manifest.files|Measure-Object bytes -Sum).Sum -gt 4000000000){throw 'Unexpected source total'}
if((Get-PSDrive C).Free -lt 5000000000){throw 'Insufficient destination capacity'}
New-Item -ItemType Directory -Path $sort322Destination|Out-Null
$sort322Receipt=Join-Path $sort322Destination 'relocation.json'
$sort322Manifest|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $sort322Receipt -Encoding utf8
try{
 foreach($sort322File in $sort322Manifest.files){Copy-Item -LiteralPath $sort322File.source -Destination $sort322File.destination;if((Get-FileHash -LiteralPath $sort322File.destination).Hash.ToLowerInvariant() -ne $sort322File.sha256 -or (Get-Item -LiteralPath $sort322File.destination).Length -ne $sort322File.bytes){throw 'Destination bytes differ'};$sort322File.copied=$true}
 foreach($sort322File in $sort322Manifest.files){
  foreach($sort322Suffix in @('-wal','-shm','-journal')){if(Test-Path -LiteralPath ($sort322File.source+$sort322Suffix)){throw 'New SQLite sidecar; stop before source removal'}}
  $sort322Handle=[IO.File]::Open($sort322File.source,[IO.FileMode]::Open,[IO.FileAccess]::Read,[IO.FileShare]::None);$sort322Handle.Dispose()
  if((Get-FileHash -LiteralPath $sort322File.source).Hash.ToLowerInvariant() -ne $sort322File.sha256){throw 'Source changed; no removal'}
  if([IO.Path]::GetDirectoryName([IO.Path]::GetFullPath($sort322File.source)) -ne $sort322Parent){throw 'Source parent changed'}
  Remove-Item -LiteralPath $sort322File.source
  $sort322File.removed=$true
 }
 $sort322Manifest.status='PRESERVED_AND_RELOCATED'
}catch{$sort322Manifest.status='STOPPED';$sort322Manifest.error=$_.Exception.Message;throw}
finally{$sort322Manifest.finished=[DateTime]::UtcNow.ToString('o');$sort322Manifest.volumesAfter=@(Get-PSDrive -PSProvider FileSystem|Where-Object Name -in @('C','E')|Select-Object Name,Free);$sort322Manifest|ConvertTo-Json -Depth 8|Set-Content -LiteralPath $sort322Receipt -Encoding utf8;$sort322Manifest|ConvertTo-Json -Depth 8}
