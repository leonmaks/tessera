$ErrorActionPreference = 'Stop'
$evidenceRoot = 'openspec/changes/compact-block-editor-menu/evidence'
$receiptFile = "$evidenceRoot/repair-command-receipts-r10.json"
if (Test-Path -LiteralPath $receiptFile) { throw 'Acceptance receipt is already frozen; use a new run name.' }
$env:PATH = 'D:\Program Files\Git\usr\bin;' + $env:PATH
$env:VITEST_MAX_WORKERS = '1'
$checks = @()
function Invoke-AcceptanceCheck([string]$Name, [string]$Command) {
  $started = [DateTime]::UtcNow
  Write-Output "START $Name"
  & (Join-Path $PSHOME 'pwsh.exe') -NoLogo -NoProfile -Command $Command *> "$evidenceRoot/$Name.log"
  $resultCode = $LASTEXITCODE
  $script:checks += [pscustomobject]@{name=$Name;command=$Command;exitCode=$resultCode;status=$(if($resultCode -eq 0){'PASS'}else{'FAIL'});started=$started.ToString('o');finished=[DateTime]::UtcNow.ToString('o');log="$evidenceRoot/$Name.log"}
  [IO.File]::WriteAllText($receiptFile, (ConvertTo-Json -InputObject @($script:checks) -Depth 5))
  Write-Output "END $Name exit=$resultCode"
  if ($resultCode -ne 0) { throw "Required acceptance check failed: $Name" }
}
Invoke-AcceptanceCheck 'r10-typed-focused' 'pnpm test tests/unit/automatic-save-conflict.test.ts tests/unit/rich-table-draft-performance.test.ts tests/unit/table-view-coordinate-options.test.ts'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10-focused-ui.json"
Invoke-AcceptanceCheck 'r10-focused-ui' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts --grep "RTS208|RBT20 stale|RBT26 RBT30 RBT31 HTML" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10-focused-ui-artifacts --reporter=list,json'
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
Invoke-AcceptanceCheck 'r10-verify' 'pnpm verify'
Invoke-AcceptanceCheck 'r10-parity' 'pnpm test:parity'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10-ui-inventory.json"
Invoke-AcceptanceCheck 'r10-ui-collect' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --list --reporter=json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10-sort-isolated.json"
Invoke-AcceptanceCheck 'r10-sort-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "performance fixed 100x50" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10-sort-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10-input-isolated.json"
Invoke-AcceptanceCheck 'r10-input-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts --grep "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10-input-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10-views-isolated.json"
Invoke-AcceptanceCheck 'r10-views-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "performance fixed 100x20" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10-views-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10-functional.json"
Invoke-AcceptanceCheck 'r10-functional' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --grep-invert "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10-functional-artifacts --reporter=list,json'
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
$bddStarted = [DateTime]::UtcNow
Invoke-AcceptanceCheck 'r10-bdd' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags "@compact-editor-menu or @large-table-performance or @automatic-save-conflict or @table-view-coordinate-options" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r10-bdd.json'
Get-ChildItem -LiteralPath '.tmp' -Filter 'compact-bdd-*.json' | Where-Object {$_.LastWriteTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)"}
Get-ChildItem -LiteralPath '.tmp' -Directory -Filter 'large-table-bdd-*' | Where-Object {$_.CreationTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)" -Recurse}
Invoke-AcceptanceCheck 'r10-bdd-compat' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --name "^(RES01-01|RES04-01|RTY07|RVN07)\b" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r10-bdd-compat.json'
Invoke-AcceptanceCheck 'r10-build-desktop' 'pnpm build:desktop'
Invoke-AcceptanceCheck 'r10-desktop' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test --config playwright.electron.config.ts tests/desktop/rich-block-tables.spec.ts tests/desktop/rich-block-table-views.spec.ts tests/desktop/rich-typography.spec.ts tests/desktop/rich-section-insertion.spec.ts tests/desktop/rich-nested-sections.spec.ts tests/desktop/rich-editor-section.spec.ts tests/desktop/rich-vertical-navigation.spec.ts --retries=0 --output openspec/changes/compact-block-editor-menu/evidence/r10-desktop-artifacts --reporter=list'
Invoke-AcceptanceCheck 'r10-strict' 'pnpm exec openspec validate --all --strict'
Invoke-AcceptanceCheck 'r10-audit' 'pnpm check:phase-gate'
Invoke-AcceptanceCheck 'r10-integrity-check' 'node openspec/changes/compact-block-editor-menu/evidence/check-r10-integrity.mjs'
Invoke-AcceptanceCheck 'r10-identity-union' 'node openspec/changes/compact-block-editor-menu/evidence/check-ui-identity-union-r10.mjs'
