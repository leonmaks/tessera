param([string]$Run = 'final-1', [string]$From = 'verify')
$ErrorActionPreference = 'Stop'
$env:VITEST_MAX_WORKERS = '1'
$env:PATH = 'D:\Program Files\Git\usr\bin;' + $env:PATH
$env:GIT_CONFIG_COUNT = '2'
$env:GIT_CONFIG_KEY_0 = 'core.longpaths'
$env:GIT_CONFIG_VALUE_0 = 'true'
$env:GIT_CONFIG_KEY_1 = 'core.fsmonitor'
$env:GIT_CONFIG_VALUE_1 = 'false'
$base = 'openspec/changes/add-rich-block-tables-stage-2/evidence'
$freeze = Get-Content "$base/frozen-implementation.json" -Raw | ConvertFrom-Json
function Assert-Frozen {
 foreach ($item in $freeze.fingerprints.PSObject.Properties) {
  if ((Get-FileHash -LiteralPath $item.Name -Algorithm SHA256).Hash.ToLowerInvariant() -ne $item.Value) { throw "Implementation drift: $($item.Name)" }
 }
}
$commands = @(
 @{name='verify'; args=@('verify')},
 @{name='sort-budget'; args=@('test:e2e','tests/e2e/rich-block-table-views.spec.ts','--grep','performance.fixed.100x50','--workers=1','--max-failures=1','--retries=0','--trace=off','--reporter=json',"--output=$base/$Run-sort-budget-artifacts")},
 @{name='view-budget'; args=@('test:e2e','tests/e2e/rich-block-table-views.spec.ts','--grep','performance.fixed.100x20','--workers=1','--max-failures=1','--retries=0','--trace=off','--reporter=json',"--output=$base/$Run-view-budget-artifacts")},
 @{name='stage1-budget'; args=@('test:e2e','tests/e2e/rich-block-tables.spec.ts','--grep','performance','--workers=1','--max-failures=1','--retries=0','--trace=off','--reporter=json',"--output=$base/$Run-stage1-budget-artifacts")},
 @{name='build'; args=@('build:desktop')},
 @{name='desktop'; args=@('test:desktop','tests/desktop/rich-block-table-views.spec.ts','tests/desktop/rich-block-tables.spec.ts','--max-failures=1','--retries=0','--reporter=json',"--output=$base/$Run-desktop-artifacts")},
 @{name='bdd2'; args=@('test:bdd','--fail-fast','--tags','@rich-tables-stage-2','--format',"json:$base/$Run-bdd2.json")},
 @{name='bdd1'; args=@('test:bdd','--fail-fast','--tags','@rich-tables-stage-1','--format',"json:$base/$Run-bdd1.json")},
 @{name='ui-stage2'; args=@('test:e2e','tests/e2e/rich-block-table-views.spec.ts','--grep-invert','performance','--workers=1','--max-failures=1','--retries=0','--reporter=json',"--output=$base/$Run-ui-stage2-artifacts")},
 @{name='ui-stage1'; args=@('test:e2e','tests/e2e/rich-block-tables.spec.ts','--grep-invert','performance','--workers=1','--max-failures=1','--retries=0','--reporter=json',"--output=$base/$Run-ui-stage1-artifacts")},
 @{name='retained-ui'; args=@('test:e2e','tests/e2e/editor-menu.spec.ts','tests/e2e/rich-typography.spec.ts','tests/e2e/rich-editor-section.spec.ts','tests/e2e/block-structure-keys.spec.ts','--max-failures=1','--retries=0','--reporter=json',"--output=$base/$Run-retained-ui-artifacts")},
 @{name='parity'; args=@('test:parity')},
 @{name='openspec'; args=@('exec','openspec','validate','--all','--strict')},
 @{name='phase-audit'; args=@('check:phase-gate')}
)
if (-not ($commands.name -contains $From)) { throw "Unknown command $From" }
$started = $false
foreach ($entry in $commands) {
 if ($entry.name -eq $From) { $started = $true }
 if (-not $started) { continue }
 Assert-Frozen
 $output = "$base/$Run-$($entry.name).txt"
 if (Test-Path -LiteralPath $output) { throw "Evidence already exists: $output" }
 $begin = [DateTimeOffset]::UtcNow.ToString('o')
 Write-Output "START $($entry.name) $begin"
 $arguments = $entry.args
 & pnpm @arguments *> $output
 $code = $LASTEXITCODE
 $record = @{name=$entry.name;command=('pnpm '+($arguments -join ' '));start=$begin;end=[DateTimeOffset]::UtcNow.ToString('o');exitCode=$code;status=$(if($code -eq 0){'PASS'}else{'FAIL'});output=$output}
 $record | ConvertTo-Json -Compress | Add-Content -LiteralPath "$base/$Run-commands.jsonl" -Encoding utf8
 Assert-Frozen
 Write-Output "END $($entry.name) exit=$code"
 if ($code -ne 0) { exit $code }
 if ($entry.name -in @('sort-budget','view-budget','stage1-budget','ui-stage2','ui-stage1')) {
  # The completed isolated UI database can exceed1GB. Preserve and verify it
  # before removing only that owned temporary database, after all sampling.
  & python "$base/backup-test-database.py" "$Run-$($entry.name).txt" *> "$base/$Run-$($entry.name)-database-backup.txt"
  if ($LASTEXITCODE -ne 0) { throw 'Temporary database backup failed' }
  $items = Get-Content "$base/database-cleanup-$Run-$($entry.name).json" -Raw | ConvertFrom-Json
  $temporaryRoot = (Resolve-Path -LiteralPath '.tmp').Path
  foreach ($item in $items) {
   $resolved = (Resolve-Path -LiteralPath $item.path).Path
   if (-not $resolved.StartsWith($temporaryRoot + [IO.Path]::DirectorySeparatorChar)) { throw 'Temporary database escaped workspace' }
   Remove-Item -LiteralPath $resolved
  }
 }
}
& node "$base/audit-scope.mjs" --check *> "$base/$Run-scope.txt"
exit $LASTEXITCODE
