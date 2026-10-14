param([string[]]$Checks)
$ErrorActionPreference = 'Stop'
Set-Location 'E:/dev/codex/tessera_2'
$env:PATH = $env:PATH + ';D:/Program Files/Git/usr/bin'
$taskTemp = 'E:/dev/codex/tessera_2/.tmp/folding-transfer'
New-Item -ItemType Directory -Path $taskTemp -Force | Out-Null
$env:TEMP = $taskTemp
$env:TMP = $taskTemp
$env:VITEST_MAX_WORKERS = '2'
$taskEvidence = 'openspec/changes/integrate-individual-block-folding/evidence'
$checkCommands = @{
  focused = @('test','tests/unit/block-content-folding.test.ts','tests/unit/block-content-view.test.tsx','tests/unit/session-codec.test.ts','tests/property/block-content-folding-invariants.test.ts','tests/property/session-zoom-invariants.test.ts')
  host = @('test','tests/unit/desktop-host.test.ts')
  browser = @('test:e2e','tests/e2e/block-content-folding.spec.ts','--retries=0')
  redforeign = @('test:e2e','tests/e2e/block-content-folding.spec.ts','--grep','untouched folded confirmation','--retries=0')
  foreign = @('test:e2e','tests/e2e/block-content-folding.spec.ts','--grep','untouched folded confirmation','--retries=0')
  scroll = @('test:e2e','tests/e2e/session-restore.spec.ts','--grep','long list restores scroll position','--retries=0')
  caret = @('test:e2e','tests/e2e/caret-activation-reset.spec.ts','--retries=0')
  marked = @('test:e2e','tests/e2e/block-content-folding.spec.ts','--grep','supported marked text and hard breaks','--retries=0')
  verify = @('verify')
  parity = @('test:parity')
  bdd = @('test:bdd')
  e2e = @('test:e2e','--retries=0')
  specs = @('exec','openspec','validate','--all','--strict')
  web = @('build:web')
  desktop = @('build:desktop')
  desktopui = @('test:desktop','--retries=0')
  package = @('package:desktop')
  audit = @('check:phase-gate')
}
foreach ($check in $Checks) {
  if (!$checkCommands.ContainsKey($check)) { throw "Unknown check $check" }
  $taskLog = "$taskEvidence/primary-$check.log"
  $started = [DateTime]::UtcNow.ToString('o')
  $checkArguments = $checkCommands[$check]
  & pnpm @checkArguments *> $taskLog
  $checkExit = $LASTEXITCODE
  $result = @{name=$check; command=('pnpm ' + ($checkArguments -join ' ')); environment=@{VITEST_MAX_WORKERS='2';TEMP=$taskTemp;TMP=$taskTemp;gitUsrBin='appended to PATH'}; startedAt=$started; finishedAt=[DateTime]::UtcNow.ToString('o'); exitCode=$checkExit; status=$(if ($checkExit -eq 0) {'PASS'} else {'FAIL'}); log=$taskLog; sha256=(Get-FileHash -LiteralPath $taskLog -Algorithm SHA256).Hash.ToLowerInvariant()}
  $result | ConvertTo-Json | Set-Content -LiteralPath "$taskEvidence/primary-$check-result.json" -Encoding utf8
  Write-Output "$check exit=$checkExit"
  Get-Content -LiteralPath $taskLog -Tail 9
  if ($checkExit -ne 0) { exit $checkExit }
}
