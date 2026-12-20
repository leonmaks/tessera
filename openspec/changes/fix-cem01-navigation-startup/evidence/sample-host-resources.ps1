param([string]$EvidenceRoot)
$ErrorActionPreference = 'Stop'
$cemOutput = Join-Path $EvidenceRoot 'causal-tuple-v2-resources.jsonl'
$cemStop = Join-Path $EvidenceRoot 'causal-tuple-v2-stop.json'
$cemEnd = [DateTime]::UtcNow.AddSeconds(300)
while ([DateTime]::UtcNow -lt $cemEnd -and -not (Test-Path -LiteralPath $cemStop)) {
  try {
    $cemOs = Get-CimInstance Win32_OperatingSystem -OperationTimeoutSec 1
    $cemSample = [ordered]@{
      at=[DateTime]::UtcNow.ToString('o')
      physicalKiB=$cemOs.TotalVisibleMemorySize
      freePhysicalKiB=$cemOs.FreePhysicalMemory
      virtualKiB=$cemOs.TotalVirtualMemorySize
      freeVirtualKiB=$cemOs.FreeVirtualMemory
      volumes=@(Get-PSDrive -PSProvider FileSystem | Where-Object { $_.Name -in @('C','E') } | Select-Object Name,Free)
      processes=@(Get-Process -ErrorAction SilentlyContinue | Where-Object { $_.ProcessName -in @('node','msedge','pwsh') } | Select-Object ProcessName,Id,PrivateMemorySize64,WorkingSet64)
    }
    $cemSample | ConvertTo-Json -Depth 5 -Compress | Add-Content -LiteralPath $cemOutput -Encoding utf8
  } catch {
    [ordered]@{at=[DateTime]::UtcNow.ToString('o');observationIncomplete=$true;error=$_.Exception.Message} | ConvertTo-Json -Compress | Add-Content -LiteralPath $cemOutput -Encoding utf8
  }
  Start-Sleep -Milliseconds 2000
}

