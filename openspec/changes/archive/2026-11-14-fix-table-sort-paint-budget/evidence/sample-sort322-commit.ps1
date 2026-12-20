param([string]$OutputRoot, [switch]$Preflight)
$ErrorActionPreference = 'Stop'
Add-Type -Path (Join-Path $PSScriptRoot 'commit-native-v4.cs')
$cemDeadline = [DateTime]::UtcNow.AddSeconds(2400)
$cemClock = [Diagnostics.Stopwatch]::StartNew()
$cemCount = 0
do {
  try {
    $cemInfo = [Cem01PerformanceInfo]::Read()
    $cemPage = $cemInfo.PageSize.ToUInt64()
    $cemTotal = $cemInfo.CommitTotal.ToUInt64() * $cemPage
    $cemLimit = $cemInfo.CommitLimit.ToUInt64() * $cemPage
    if ($cemPage -le 0 -or $cemTotal -le 0 -or $cemLimit -lt $cemTotal) { throw 'Invalid native performance information' }
    $cemRow = [ordered]@{at=[DateTime]::UtcNow.ToString('o');elapsedMs=$cemClock.Elapsed.TotalMilliseconds;api='psapi!GetPerformanceInfo';structureBytes=[Runtime.InteropServices.Marshal]::SizeOf([type][Cem01PerformanceInfo+Information]);commitBytes=$cemTotal;commitLimitBytes=$cemLimit;commitHeadroomBytes=($cemLimit-$cemTotal);commitPeakBytes=($cemInfo.CommitPeak.ToUInt64()*$cemPage);physicalAvailableBytes=($cemInfo.PhysicalAvailable.ToUInt64()*$cemPage);pageSizeBytes=$cemPage;processCount=$cemInfo.ProcessCount}
    if ($cemCount % 4 -eq 0) {
      $cemRow.volumes=@(Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Name -in @('C','E') } | Select-Object Name,Free)
      $cemRow.processes=@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -in @('node','msedge','pwsh') } | Select-Object ProcessName,Id,PrivateMemorySize64,WorkingSet64)
    }
    $cemRow | ConvertTo-Json -Depth 5 -Compress | Add-Content -LiteralPath (Join-Path $OutputRoot 'commit.jsonl') -Encoding utf8
    if ($cemCount -eq 0) { 'NATIVE_COMMIT_READY' | Set-Content -LiteralPath (Join-Path $OutputRoot 'sampler-ready.txt') -Encoding utf8 }
  } catch {
    [ordered]@{at=[DateTime]::UtcNow.ToString('o');observationIncomplete=$true;error=$_.Exception.Message} | ConvertTo-Json -Compress | Add-Content -LiteralPath (Join-Path $OutputRoot 'commit.jsonl') -Encoding utf8
    if ($cemCount -eq 0) { exit 1 }
  }
  $cemCount++
  if ($Preflight) { break }
  Start-Sleep -Milliseconds 500
} while ([DateTime]::UtcNow -lt $cemDeadline -and -not (Test-Path -LiteralPath (Join-Path $OutputRoot 'sampler-stop.txt')))

