$ErrorActionPreference = 'Stop'
$evidenceRoot = 'openspec/changes/compact-block-editor-menu/evidence'
$receiptFile = "$evidenceRoot/repair-command-receipts.json"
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
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/repair-ui-inventory.json"
Invoke-AcceptanceCheck 'repair-ui-collect' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --list --reporter=json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/repair-sort-isolated.json"
Invoke-AcceptanceCheck 'repair-sort-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "performance fixed 100x50" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/repair-sort-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/repair-input-isolated.json"
Invoke-AcceptanceCheck 'repair-input-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts --grep "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/repair-input-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/repair-views-isolated.json"
Invoke-AcceptanceCheck 'repair-views-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "performance fixed 100x20" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/repair-views-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/repair-functional.json"
Invoke-AcceptanceCheck 'repair-functional' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --grep-invert "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/repair-functional-artifacts --reporter=list,json'
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
Invoke-AcceptanceCheck 'repair-verify' 'pnpm verify'
Invoke-AcceptanceCheck 'repair-parity' 'pnpm test:parity'
$bddStarted = [DateTime]::UtcNow
Invoke-AcceptanceCheck 'repair-bdd' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags "@compact-editor-menu or @large-table-performance" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/repair-bdd.json'
Get-ChildItem -LiteralPath '.tmp' -Filter 'compact-bdd-*.json' | Where-Object {$_.LastWriteTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)"}
Get-ChildItem -LiteralPath '.tmp' -Directory -Filter 'large-table-bdd-*' | Where-Object {$_.CreationTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)" -Recurse}
Invoke-AcceptanceCheck 'repair-bdd-compat' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --name "^(RES01-01|RES04-01|RTY07|RVN07)\b" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/repair-bdd-compat.json'
Invoke-AcceptanceCheck 'repair-build-desktop' 'pnpm build:desktop'
Invoke-AcceptanceCheck 'repair-desktop' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test --config playwright.electron.config.ts tests/desktop/rich-block-tables.spec.ts tests/desktop/rich-block-table-views.spec.ts tests/desktop/rich-typography.spec.ts tests/desktop/rich-section-insertion.spec.ts tests/desktop/rich-nested-sections.spec.ts tests/desktop/rich-editor-section.spec.ts tests/desktop/rich-vertical-navigation.spec.ts --retries=0 --output openspec/changes/compact-block-editor-menu/evidence/repair-desktop-artifacts --reporter=list'
Invoke-AcceptanceCheck 'repair-strict' 'pnpm exec openspec validate --all --strict'
Invoke-AcceptanceCheck 'repair-audit' 'pnpm check:phase-gate'
Invoke-AcceptanceCheck 'repair-integrity-check' 'node openspec/changes/compact-block-editor-menu/evidence/check-repair-integrity.mjs'
