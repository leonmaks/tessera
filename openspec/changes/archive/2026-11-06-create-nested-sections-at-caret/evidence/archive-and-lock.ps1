$ErrorActionPreference='Stop'
$cwd=(Resolve-Path -LiteralPath '.').Path
$root=Join-Path $cwd 'openspec/changes'
$from=(Resolve-Path -LiteralPath (Join-Path $root 'create-nested-sections-at-caret')).Path
$parent=(Resolve-Path -LiteralPath (Join-Path $root 'archive')).Path
$target=[IO.Path]::GetFullPath((Join-Path $parent '2026-11-06-create-nested-sections-at-caret'))
$expectedFrom=[IO.Path]::GetFullPath((Join-Path $cwd 'openspec/changes/create-nested-sections-at-caret'))
$expectedParent=[IO.Path]::GetFullPath((Join-Path $cwd 'openspec/changes/archive'))
if($from -ne $expectedFrom -or $parent -ne $expectedParent -or (Split-Path -Parent $target) -ne $parent -or
   [IO.Path]::GetPathRoot($from) -ne [IO.Path]::GetPathRoot($target) -or (Test-Path -LiteralPath $target)){
 throw 'Archive paths do not match the reviewed non-overwrite move'
}
foreach($path in @($from,$parent,$root,(Join-Path $cwd 'openspec'))){
 if((Get-Item -LiteralPath $path).Attributes -band [IO.FileAttributes]::ReparsePoint){throw "Refusing reparse point: $path"}
}
$control=Join-Path $cwd 'docs/phase-control/CURRENT_PHASE.md'
$state=[IO.File]::ReadAllText($control)
foreach($line in @('ACTIVE_CHANGE: create-nested-sections-at-caret','PHASE_STATUS: VERIFICATION','ARCHIVE_ALLOWED: true','NEXT_PHASE_ALLOWED: false')){
 if(($state -split '\r?\n') -notcontains $line){throw "Unexpected gate state: $line"}
}
$e=Join-Path $from 'evidence'
foreach($name in @('phase-post.log.txt','phase-post-after-sync.log.txt')){
 if([IO.File]::ReadAllText((Join-Path $e $name)) -notmatch 'GATE_STATUS: PASS'){throw "Missing actual gate: $name"}
}
if([IO.File]::ReadAllText((Join-Path $e 'strict-after-sync.log.txt')) -notmatch '0 failed'){throw 'Post-sync strict validation missing'}
$index=Get-Content -Raw -LiteralPath (Join-Path $e 'review-index.json') | ConvertFrom-Json
$map=[ordered]@{}
foreach($item in $index){
 foreach($file in @($item.manifest,$item.report)){
  $map["openspec/changes/create-nested-sections-at-caret/evidence/$file"]=(Get-FileHash -LiteralPath (Join-Path $e $file) -Algorithm SHA256).Hash.ToLowerInvariant()
 }
}
$relocation=Join-Path $e 'archive-relocation.json'
if(Test-Path -LiteralPath $relocation){throw 'Relocation evidence already exists'}
$record=[ordered]@{from=$from;to=$target;nonOverwrite=$true;originalReportAndManifestBytes=$map}
[IO.File]::WriteAllText($relocation,($record | ConvertTo-Json -Depth 6)+"`n")
Move-Item -LiteralPath $from -Destination $target
if((Test-Path -LiteralPath $from) -or !(Test-Path -LiteralPath $target -PathType Container)){throw 'Archive move did not complete'}
$tasks=Join-Path $target 'tasks.md'
$contents=[IO.File]::ReadAllText($tasks)
if(!$contents.Contains('- [ ] 4.2 ')){throw 'Unexpected tasks checkpoint'}
[IO.File]::WriteAllText($tasks,$contents.Replace('- [ ] 4.2 ','- [x] 4.2 '))
$state=$state.Replace('ACTIVE_CHANGE: create-nested-sections-at-caret','ACTIVE_CHANGE: archive/2026-11-06-create-nested-sections-at-caret')
$state=$state.Replace('PHASE_STATUS: VERIFICATION','PHASE_STATUS: HANDOFF_REQUIRED').Replace('ARCHIVE_ALLOWED: true','ARCHIVE_ALLOWED: false')
$state=$state.Replace('openspec/changes/create-nested-sections-at-caret/evidence/','openspec/changes/archive/2026-11-06-create-nested-sections-at-caret/evidence/')
[IO.File]::WriteAllText($control,$state)
$record | ConvertTo-Json -Depth 6 -Compress
