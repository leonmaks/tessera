$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path
$change = 'openspec/changes/add-project-tree-and-shared-journal'
$evidence = "$change/evidence"
$destination = "$evidence/ui-pre-repair-snapshots"
$initial = Get-Content "$evidence/ui-pre-initial-fail.json" -Raw | ConvertFrom-Json -AsHashtable
$immutable = Get-Content "$evidence/ui-prerequisite-preservation.json" -Raw | ConvertFrom-Json -AsHashtable
$mismatches = @()
foreach ($bundle in @($initial.reviewedArtifacts, $immutable)) {
  foreach ($entry in $bundle.GetEnumerator()) {
    if (-not (Test-Path -LiteralPath $entry.Key -PathType Leaf) -or (Get-FileHash -LiteralPath $entry.Key -Algorithm SHA256).Hash.ToLowerInvariant() -ne $entry.Value) { $mismatches += $entry.Key }
  }
}
if ($mismatches.Count) { throw "Immutable evidence mismatch: $($mismatches -join ', ')" }
$paths = @(& rg --files apps packages tests docs scripts openspec/specs)
$paths += @('AGENTS.md','upstream/baseline.json','package.json','pnpm-lock.yaml','tsconfig.json','cucumber.mjs','vite.config.ts','playwright.config.ts')
$paths += @(& rg --files $change | Where-Object {
  $_ -notmatch '[/\\](?:ui-pre-snapshots|ui-pre-repair-snapshots|ui-handoff-review-snapshots|ui-handoff-repair-review-snapshots)[/\\]' -and
  $_ -notmatch '[/\\](?:pre-implementation-gate\.json|ui-pre-repair-review\.md|ui-pre-repair-capture\.ps1)$'
})
$fingerprints = [ordered]@{}
$sources = [ordered]@{}
foreach ($raw in ($paths | Sort-Object -Unique)) {
  $path = $raw.Replace('\','/')
  if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { continue }
  $target = "$destination/$path"
  [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName((Join-Path $root $target))) | Out-Null
  Copy-Item -LiteralPath $path -Destination $target
  $sha = (Get-FileHash -LiteralPath $target -Algorithm SHA256).Hash.ToLowerInvariant()
  $sources[$path] = @{snapshot=$target;sha256=$sha}
  $fingerprints[$target] = $sha
}
foreach ($entry in $initial.reviewedArtifacts.GetEnumerator()) { $fingerprints[$entry.Key] = $entry.Value }
$fingerprints["$evidence/ui-pre-initial-fail.json"] = (Get-FileHash -LiteralPath "$evidence/ui-pre-initial-fail.json").Hash.ToLowerInvariant()
$originals = Get-Content "$evidence/ui-original-sources.json" -Raw | ConvertFrom-Json -AsHashtable
$production = @()
foreach ($entry in $originals.GetEnumerator()) {
  if ($entry.Key -like 'apps/*' -or $entry.Key -eq 'packages/domain/src/routes.ts') {
    $production += @{path=$entry.Key;sha256=(Get-FileHash -LiteralPath $entry.Key).Hash.ToLowerInvariant();unchanged=((Get-FileHash -LiteralPath $entry.Key).Hash.ToLowerInvariant() -eq $entry.Value)}
  }
}
$newProduction = @('project-provider.ts','project-tree.tsx','project-journal.tsx','event-card.tsx','universal-field.tsx','project-capture.ts','project-journal-view-state.ts') | ForEach-Object { @{path="apps/web/src/$_";exists=(Test-Path -LiteralPath "apps/web/src/$_")} }
$feature = ((Get-FileHash -LiteralPath tests/bdd/features/project-journals.feature).Hash.ToLowerInvariant() -eq $originals['tests/bdd/features/project-journals.feature'])
$prefixes = @()
foreach ($path in @('tests/unit/app-routes.test.ts','tests/unit/desktop-policy-close-bounds-zoom.test.ts')) {
  $old = [IO.File]::ReadAllBytes((Join-Path $root "$evidence/ui-original-sources/$path"))
  $now = [IO.File]::ReadAllBytes((Join-Path $root $path))
  $same = $now.Length -ge $old.Length
  for ($i=0; $same -and $i -lt $old.Length; $i++) { if ($old[$i] -ne $now[$i]) { $same=$false } }
  $prefixes += @{path=$path;byteExactPrefix=$same}
}
$oldWs = [IO.File]::ReadAllText((Join-Path $root "$evidence/ui-original-sources/tests/e2e/workspace-sections.spec.ts"))
$newWs = [IO.File]::ReadAllText((Join-Path $root 'tests/e2e/workspace-sections.spec.ts'))
$reconstructed = $newWs.Replace("import { unavailableProjects } from '../support/project-journal-ui.js';`r`n",'').Replace("  await unavailableProjects(page);`r`n",'')
$integrity = @{initialFailSHA=(Get-FileHash -LiteralPath "$evidence/ui-pre-initial-fail.json").Hash.ToLowerInvariant();initialFingerprints=$initial.reviewedArtifacts.Count;prerequisiteCount=$immutable.Count;mismatches=$mismatches;productionOriginals=$production;newProduction=$newProduction;featureByteExact=$feature;predecessorUnitPrefixes=$prefixes;workspaceOriginalByteExactAfterThreeGivenInsertions=($reconstructed -ceq $oldWs);workspaceGivenInsertions=([regex]::Matches($newWs,'await unavailableProjects\(page\)').Count);snapshotCount=$sources.Count;sourceSnapshots=$sources}
[IO.File]::WriteAllText((Join-Path $root "$destination/integrity.json"),($integrity | ConvertTo-Json -Depth 8)+"`n",[Text.UTF8Encoding]::new($false))
$fingerprints["$destination/integrity.json"]=(Get-FileHash -LiteralPath "$destination/integrity.json").Hash.ToLowerInvariant()
[IO.File]::WriteAllText((Join-Path $root "$destination/reviewed-artifacts.json"),($fingerprints | ConvertTo-Json -Depth 4)+"`n",[Text.UTF8Encoding]::new($false))
[pscustomobject]@{snapshots=$sources.Count;fingerprints=$fingerprints.Count;initialFingerprints=$initial.reviewedArtifacts.Count;prerequisites=$immutable.Count;mismatches=$mismatches;featureExact=$feature;unitPrefixes=$prefixes;workspaceExact=($reconstructed -ceq $oldWs);production=$production;newProduction=$newProduction}|ConvertTo-Json -Depth 5
