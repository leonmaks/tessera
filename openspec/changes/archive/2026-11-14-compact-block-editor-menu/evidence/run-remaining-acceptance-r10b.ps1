$ErrorActionPreference = 'Stop'
$evidenceRoot = 'openspec/changes/compact-block-editor-menu/evidence'
$receiptFile = "$evidenceRoot/repair-command-receipts-r10b.json"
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
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10b-startup.json"
Invoke-AcceptanceCheck 'r10b-startup' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "RTS208" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10b-startup-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10b-ui-inventory.json"
Invoke-AcceptanceCheck 'r10b-ui-collect' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --list --reporter=json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10b-sort-isolated.json"
Invoke-AcceptanceCheck 'r10b-sort-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "performance fixed 100x50" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10b-sort-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10b-input-isolated.json"
Invoke-AcceptanceCheck 'r10b-input-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts --grep "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10b-input-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10b-views-isolated.json"
Invoke-AcceptanceCheck 'r10b-views-isolated' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-table-views.spec.ts --grep "performance fixed 100x20" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10b-views-isolated-artifacts --reporter=list,json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r10b-functional.json"
Invoke-AcceptanceCheck 'r10b-functional' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --grep-invert "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r10b-functional-artifacts --reporter=list,json'
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
$bddStarted = [DateTime]::UtcNow
Invoke-AcceptanceCheck 'r10b-bdd' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags "@compact-editor-menu or @large-table-performance or @automatic-save-conflict or @table-view-coordinate-options" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r10b-bdd.json'
Get-ChildItem -LiteralPath '.tmp' -Filter 'compact-bdd-*.json' | Where-Object {$_.LastWriteTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)"}
Get-ChildItem -LiteralPath '.tmp' -Directory -Filter 'large-table-bdd-*' | Where-Object {$_.CreationTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)" -Recurse}
Invoke-AcceptanceCheck 'r10b-bdd-compat' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --name "^(RES01-01|RES04-01|RTY07|RVN07)\b" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r10b-bdd-compat.json'
Invoke-AcceptanceCheck 'r10b-build-desktop' 'pnpm build:desktop'
Invoke-AcceptanceCheck 'r10b-desktop' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test --config playwright.electron.config.ts tests/desktop/rich-block-tables.spec.ts tests/desktop/rich-block-table-views.spec.ts tests/desktop/rich-typography.spec.ts tests/desktop/rich-section-insertion.spec.ts tests/desktop/rich-nested-sections.spec.ts tests/desktop/rich-editor-section.spec.ts tests/desktop/rich-vertical-navigation.spec.ts --retries=0 --output openspec/changes/compact-block-editor-menu/evidence/r10b-desktop-artifacts --reporter=list'
Invoke-AcceptanceCheck 'r10b-strict' 'pnpm exec openspec validate --all --strict'
Invoke-AcceptanceCheck 'r10b-audit' 'pnpm check:phase-gate'
Invoke-AcceptanceCheck 'r10b-integrity-check' 'node openspec/changes/compact-block-editor-menu/evidence/check-r10-integrity.mjs'
Invoke-AcceptanceCheck 'r10b-identity-union' 'node openspec/changes/compact-block-editor-menu/evidence/check-ui-identity-union-r10b.mjs'
