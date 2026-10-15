$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$change = 'openspec/changes/add-project-tree-and-shared-journal'
$destination = "$change/evidence/ui-pre-snapshots"
$immutable = Get-Content "$change/evidence/ui-prerequisite-preservation.json" -Raw | ConvertFrom-Json -AsHashtable
$mismatches = @()
foreach ($entry in $immutable.GetEnumerator()) {
  if (-not (Test-Path -LiteralPath $entry.Key) -or (Get-FileHash -LiteralPath $entry.Key -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.Value) { $mismatches += $entry.Key }
}
$paths = @(& rg --files apps packages tests docs scripts openspec/specs)
$paths += @('AGENTS.md','upstream/baseline.json','package.json','pnpm-lock.yaml','tsconfig.json','cucumber.mjs','vite.config.ts','playwright.config.ts')
$paths += @(Get-ChildItem -LiteralPath $change -File | ForEach-Object { [IO.Path]::GetRelativePath($root,$_.FullName) })
$paths += @("$change/bdd/project-journals.feature","$change/specs/project-journals/spec.md")
$paths += @(Get-ChildItem -LiteralPath "$change/evidence" -File | Where-Object { $_.Name -ne 'pre-implementation-gate.json' -and $_.Name -ne 'ui-pre-review.md' -and $_.Name -notlike 'ui-pre-capture*' } | ForEach-Object { [IO.Path]::GetRelativePath($root,$_.FullName) })
$fingerprints = [ordered]@{}
$sources = [ordered]@{}
foreach ($rawPath in ($paths | Sort-Object -Unique)) {
  $path = $rawPath.Replace('\','/')
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { continue }
  $target = "$destination/$path"
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName((Join-Path $root $target))) | Out-Null
  Copy-Item -LiteralPath $path -Destination $target
  $sha = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
  $sources[$path] = @{ snapshot = $target; sha256 = $sha }
  $fingerprints[$target] = $sha
}
foreach ($entry in $immutable.GetEnumerator()) { $fingerprints[$entry.Key] = $entry.Value }
$originals = Get-Content "$change/evidence/ui-original-sources.json" -Raw | ConvertFrom-Json -AsHashtable
$production = @()
foreach ($entry in $originals.GetEnumerator()) {
  if ($entry.Key -like 'apps/*' -or $entry.Key -eq 'packages/domain/src/routes.ts') {
    $production += @{path=$entry.Key;unchanged=((Get-FileHash -LiteralPath $entry.Key).Hash.ToLowerInvariant() -eq $entry.Value)}
  }
}
$feature = ((Get-FileHash -LiteralPath tests/bdd/features/project-journals.feature).Hash.ToLowerInvariant() -eq $originals['tests/bdd/features/project-journals.feature'])
$prefixes = @()
foreach ($path in @('tests/unit/app-routes.test.ts','tests/unit/desktop-policy-close-bounds-zoom.test.ts')) {
  $old = [IO.File]::ReadAllBytes((Join-Path $root "$change/evidence/ui-original-sources/$path"))
  $now = [IO.File]::ReadAllBytes((Join-Path $root $path))
  $same = $now.Length -ge $old.Length
  for ($i=0; $same -and $i -lt $old.Length; $i++) { if ($old[$i] -ne $now[$i]) { $same=$false } }
  $prefixes += @{path=$path;byteExactPrefix=$same}
}
$oldWs = [IO.File]::ReadAllText((Join-Path $root "$change/evidence/ui-original-sources/tests/e2e/workspace-sections.spec.ts"))
$newWs = [IO.File]::ReadAllText((Join-Path $root 'tests/e2e/workspace-sections.spec.ts'))
$reconstructed = $newWs.Replace("import { unavailableProjects } from '../support/project-journal-ui.js';`r`n",'').Replace("  await unavailableProjects(page);`r`n",'')
$integrity = @{prerequisiteCount=$immutable.Count;mismatches=$mismatches;productionOriginals=$production;featureByteExact=$feature;predecessorUnitPrefixes=$prefixes;workspaceOriginalByteExactAfterThreeGivenInsertions=($reconstructed -ceq $oldWs);workspaceGivenInsertions=([regex]::Matches($newWs,'await unavailableProjects\(page\)').Count);snapshotCount=$sources.Count;reviewedFingerprintCount=$fingerprints.Count;sourceSnapshots=$sources}
[IO.File]::WriteAllText((Join-Path $root "$destination/integrity.json"),($integrity | ConvertTo-Json -Depth 8)+"`n",[Text.UTF8Encoding]::new($false))
$fingerprints["$destination/integrity.json"]=(Get-FileHash -LiteralPath "$destination/integrity.json").Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $root "$destination/reviewed-artifacts.json"),($fingerprints | ConvertTo-Json -Depth 4)+"`n",[Text.UTF8Encoding]::new($false))
[pscustomobject]@{snapshots=$sources.Count;fingerprints=$fingerprints.Count;prerequisiteCount=$immutable.Count;mismatches=$mismatches;featureByteExact=$feature;unitPrefixes=$prefixes;workspaceRestoredExact=($reconstructed -ceq $oldWs);production=$production}|ConvertTo-Json -Depth 5
