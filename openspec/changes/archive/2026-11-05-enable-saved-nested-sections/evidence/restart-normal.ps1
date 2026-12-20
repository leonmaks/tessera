$ErrorActionPreference='Stop'
$workspacePath=(Resolve-Path -LiteralPath '.').Path
$binary=(Resolve-Path -LiteralPath 'node_modules/electron/dist/electron.exe').Path
$entry=(Resolve-Path -LiteralPath 'dist/desktop/main.mjs').Path
$evidence=Join-Path $workspacePath 'openspec/changes/enable-saved-nested-sections/evidence'
$projectProcesses=@(Get-CimInstance Win32_Process -Filter "Name='electron.exe'" | Where-Object {$_.CommandLine -and $_.CommandLine.IndexOf($entry,[StringComparison]::OrdinalIgnoreCase) -ge 0 -and $_.CommandLine -notmatch '--type='})
$apps=@($projectProcesses | ForEach-Object {Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue} | Where-Object {$_.MainWindowTitle -like '*Tessera'})
if ($apps.Count -gt 1 -and ($apps.Id -contains 44160)) {$apps=@($apps | Where-Object Id -eq 44160)}
if ($apps.Count -gt 1) { throw 'More than one project Tessera window; refuse ambiguous close' }
$closedId=$null
if ($apps.Count -eq 1) {
 $normalApp=$apps[0]
 $closedId=$normalApp.Id
 if (-not $normalApp.CloseMainWindow()) {throw 'Tessera did not accept graceful close'}
 if (-not $normalApp.WaitForExit(20000)) {throw 'Tessera kept its window open; do not force-close or discard drafts'}
}
$started=Start-Process -FilePath $binary -ArgumentList @($entry) -WorkingDirectory $workspacePath -WindowStyle Normal -PassThru
$deadline=(Get-Date).AddSeconds(20)
$windowTitle=''
do {
 Start-Sleep -Milliseconds 200
 $observed=Get-Process -Id $started.Id -ErrorAction SilentlyContinue
 if ($observed) {$windowTitle=$observed.MainWindowTitle}
} while ($windowTitle -notlike '*Tessera' -and (Get-Date) -lt $deadline)
if ($windowTitle -notlike '*Tessera') {throw 'Restarted Tessera window not observed'}
Start-Sleep -Seconds 3
$observed=Get-Process -Id $started.Id -ErrorAction Stop
$windowTitle=$observed.MainWindowTitle
$record=[ordered]@{closedProcessId=$closedId;processId=$started.Id;windowTitle=$windowTitle;entry=$entry;binary=$binary;restartedAtUtc=(Get-Date).ToUniversalTime().ToString('o');gracefulClose=$true;forceKill=$false;isolatedFixturesOnly=$true;webHtmlSha256=(Get-FileHash -LiteralPath 'dist/desktop/web/index.html' -Algorithm SHA256).Hash.ToLowerInvariant();desktopMainSha256=(Get-FileHash -LiteralPath $entry -Algorithm SHA256).Hash.ToLowerInvariant();workerSha256=(Get-FileHash -LiteralPath 'dist/desktop/worker.mjs' -Algorithm SHA256).Hash.ToLowerInvariant()}
$target=Join-Path $evidence 'normal-app-restarted.json'
if (Test-Path -LiteralPath $target) {throw 'Refuse metadata overwrite'}
$record | ConvertTo-Json -Depth 5 | Set-Content -LiteralPath $target -Encoding utf8
$record | ConvertTo-Json -Compress
