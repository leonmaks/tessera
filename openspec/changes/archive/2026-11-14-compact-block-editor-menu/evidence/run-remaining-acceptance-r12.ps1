$ErrorActionPreference = 'Stop'
$evidenceRoot = 'openspec/changes/compact-block-editor-menu/evidence'
$receiptFile = "$evidenceRoot/repair-command-receipts-r12.json"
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
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r12-ui-inventory.json"
Invoke-AcceptanceCheck 'r12-ui-collect' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-block-tables.spec.ts tests/e2e/rich-block-table-views.spec.ts tests/e2e/rich-typography.spec.ts tests/e2e/rich-section-insertion.spec.ts tests/e2e/rich-nested-sections.spec.ts tests/e2e/rich-editor-section.spec.ts tests/e2e/compact-editor-menu.spec.ts tests/e2e/editor-menu.spec.ts --list --reporter=json'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r12-functional-rich-section-insertion.json"
Invoke-AcceptanceCheck 'r12-functional-rich-section-insertion' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-section-insertion.spec.ts --grep-invert "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r12-functional-rich-section-insertion-artifacts --reporter=list,json'
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
Invoke-AcceptanceCheck 'r12-verify' 'pnpm verify'
$env:PLAYWRIGHT_JSON_OUTPUT_FILE = "$evidenceRoot/r12-functional-rich-typography.json"
Invoke-AcceptanceCheck 'r12-functional-rich-typography' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test tests/e2e/rich-typography.spec.ts --grep-invert "performance fixed" --retries=0 --max-failures=1 --output openspec/changes/compact-block-editor-menu/evidence/r12-functional-rich-typography-artifacts --reporter=list,json'
Remove-Item Env:PLAYWRIGHT_JSON_OUTPUT_FILE
$bddStarted = [DateTime]::UtcNow
Invoke-AcceptanceCheck 'r12-bdd' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags "@compact-editor-menu or @large-table-performance or @automatic-save-conflict or @table-view-coordinate-options" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r12-bdd.json'
Get-ChildItem -LiteralPath '.tmp' -Filter 'compact-bdd-*.json' | Where-Object {$_.LastWriteTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)"}
Get-ChildItem -LiteralPath '.tmp' -Directory -Filter 'large-table-bdd-*' | Where-Object {$_.CreationTimeUtc -ge $bddStarted} | ForEach-Object {Copy-Item -LiteralPath $_.FullName -Destination "$evidenceRoot/$($_.Name)" -Recurse}
Invoke-AcceptanceCheck 'r12-bdd-compat' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --name "^(RES01-01|RES04-01|RTY07|RVN07)\b" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r12-bdd-compat.json'
Invoke-AcceptanceCheck 'r12-bdd-section-insertion' 'node --require ./scripts/windows-user-info-shim.cjs --import tsx ./node_modules/@cucumber/cucumber/bin/cucumber.js --config cucumber.mjs --tags "@rich-section-insertion" --fail-fast --format summary --format json:openspec/changes/compact-block-editor-menu/evidence/r12-bdd-section-insertion.json'
Invoke-AcceptanceCheck 'r12-build-desktop' 'pnpm build:desktop'
Invoke-AcceptanceCheck 'r12-desktop' 'node --require ./scripts/windows-user-info-shim.cjs ./node_modules/@playwright/test/cli.js test --config playwright.electron.config.ts tests/desktop/rich-block-tables.spec.ts tests/desktop/rich-block-table-views.spec.ts tests/desktop/rich-typography.spec.ts tests/desktop/rich-section-insertion.spec.ts tests/desktop/rich-nested-sections.spec.ts tests/desktop/rich-editor-section.spec.ts tests/desktop/rich-vertical-navigation.spec.ts --retries=0 --output openspec/changes/compact-block-editor-menu/evidence/r12-desktop-artifacts --reporter=list'
Invoke-AcceptanceCheck 'r12-strict' 'pnpm exec openspec validate --all --strict'
Invoke-AcceptanceCheck 'r12-audit' 'pnpm check:phase-gate'
Invoke-AcceptanceCheck 'r12-integrity-check' 'node openspec/changes/compact-block-editor-menu/evidence/check-r12-integrity.mjs'
Invoke-AcceptanceCheck 'r12-identity-union' 'node openspec/changes/compact-block-editor-menu/evidence/check-ui-identity-union-r12.mjs'
Invoke-AcceptanceCheck 'r12-bdd-linked-evidence' 'node openspec/changes/compact-block-editor-menu/evidence/collect-bdd-linked-evidence-r12.mjs'
Invoke-AcceptanceCheck 'r12-handler-comparison' 'node openspec/changes/compact-block-editor-menu/evidence/compare-handlers-r12.mjs'
