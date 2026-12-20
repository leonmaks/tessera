$ErrorActionPreference='Stop'
$workspace=(Resolve-Path -LiteralPath '.').Path
$changes=Join-Path $workspace 'openspec/changes'
$active=Join-Path $changes 'fix-rich-section-insertion-target'
$from=(Resolve-Path -LiteralPath $active).Path
$expectedParent=Join-Path $changes 'archive'
$parent=(Resolve-Path -LiteralPath $expectedParent).Path
$archiveName='2026-11-08-fix-rich-section-insertion-target'
$target=[IO.Path]::GetFullPath((Join-Path $parent $archiveName))
if($from -ne [IO.Path]::GetFullPath($active) -or $parent -ne [IO.Path]::GetFullPath($expectedParent) -or
   (Split-Path -Parent $target) -ne $parent -or [IO.Path]::GetPathRoot($from) -ne [IO.Path]::GetPathRoot($target) -or
   (Test-Path -LiteralPath $target)){throw 'Invalid or existing archive destination'}
foreach($p in @($workspace,(Join-Path $workspace 'openspec'),$changes,$from,$parent)){
 if((Get-Item -LiteralPath $p).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Refuse reparse point: $p"}
}
$control=Join-Path $workspace 'docs/phase-control/CURRENT_PHASE.md'
$state=[IO.File]::ReadAllText($control)
foreach($line in @('ACTIVE_CHANGE: fix-rich-section-insertion-target','PHASE_STATUS: VERIFICATION','NEXT_PHASE_ALLOWED: false','ARCHIVE_ALLOWED: true')){
 if(($state -split '\r?\n') -notcontains $line){throw "Unexpected control: $line"}
}
$e=Join-Path $from 'evidence'
foreach($file in @('phase-post.txt','phase-post-after-sync.txt')){
 if([IO.File]::ReadAllText((Join-Path $e $file)) -notmatch 'GATE_STATUS: PASS'){throw "Missing gate: $file"}
}
if([IO.File]::ReadAllText((Join-Path $e 'strict-after-sync.txt')) -notmatch '0 failed'){throw 'Strict validation after sync missing'}
$taskPath=Join-Path $from 'tasks.md'
$tasks=[IO.File]::ReadAllText($taskPath)
if(([regex]::Matches($tasks,'(?m)^- \[x\]')).Count -ne 3 -or !$tasks.Contains('- [ ] 2.2 ')){throw 'Unexpected tasks'}
$records=[ordered]@{}
foreach($file in @('pre-manifest.json','pre-r2-manifest.json','pre-r3-manifest.json','pre-r4-manifest.json','pre-implementation-gate-initial.json','pre-implementation-gate-r2.json','pre-implementation-gate-r3.json','pre-implementation-gate.json','post-manifest.json','post-implementation-gate.json')){
 $records["openspec/changes/fix-rich-section-insertion-target/evidence/$file"]=(Get-FileHash -LiteralPath (Join-Path $e $file) -Algorithm SHA256).Hash.ToLowerInvariant()
}
$record=[ordered]@{source=$from;destination=$target;originalReportAndManifestBytes=$records}
$relocation=Join-Path $e 'archive-relocation.json'
if(Test-Path -LiteralPath $relocation){throw 'Relocation evidence already exists'}
[IO.File]::WriteAllText($relocation,($record | ConvertTo-Json -Depth 4)+"`n")
Move-Item -LiteralPath $from -Destination $target
if((Test-Path -LiteralPath $from) -or !(Test-Path -LiteralPath $target -PathType Container)){throw 'Archive move incomplete'}
[IO.File]::WriteAllText((Join-Path $target 'tasks.md'),$tasks.Replace('- [ ] 2.2 ','- [x] 2.2 '))
$state=$state.Replace('ACTIVE_CHANGE: fix-rich-section-insertion-target',"ACTIVE_CHANGE: archive/$archiveName")
$state=$state.Replace('PHASE_STATUS: VERIFICATION','PHASE_STATUS: HANDOFF_REQUIRED').Replace('ARCHIVE_ALLOWED: true','ARCHIVE_ALLOWED: false')
$state=$state.Replace('openspec/changes/fix-rich-section-insertion-target/evidence/',"openspec/changes/archive/$archiveName/evidence/")
[IO.File]::WriteAllText($control,$state)
Write-Output "Archived $archiveName"
