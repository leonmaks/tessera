param([Parameter(Mandatory=$true)][string]$OutputRoot)
$ErrorActionPreference='Stop';$diskStart=[DateTime]::UtcNow;$diskDeadline=$diskStart.AddSeconds(230);$diskCount=0;$diskStatus='STARTED'
try{
 while([DateTime]::UtcNow -lt $diskDeadline){
  $diskSample=Get-Counter -Counter '\LogicalDisk(E:)\Avg. Disk sec/Write','\LogicalDisk(E:)\Current Disk Queue Length' -SampleInterval 1 -MaxSamples 1 -ErrorAction Stop
  $diskValues=@($diskSample.CounterSamples|ForEach-Object {if($_.Status -ne 0 -or -not [double]::IsFinite($_.CookedValue)){throw 'Invalid disk counter sample'};[ordered]@{path=$_.Path;value=$_.CookedValue;status=$_.Status}})
  [ordered]@{at=$diskSample.Timestamp.ToUniversalTime().ToString('o');values=$diskValues}|ConvertTo-Json -Depth 5 -Compress|Add-Content -LiteralPath (Join-Path $OutputRoot 'disk.jsonl') -Encoding utf8
  if($diskCount++ -eq 0){'READY'|Set-Content -LiteralPath (Join-Path $OutputRoot 'disk-ready.txt')}
  if(Test-Path -LiteralPath (Join-Path $OutputRoot 'disk-stop.txt')){$diskStatus='STOPPED';break;}
 }
 if($diskStatus -ne 'STOPPED'){throw 'Disk sampler lifetime reached without requested stop'}
}catch{$diskStatus='INCOMPLETE';$diskError=$_.Exception.Message}
finally{[ordered]@{status=$diskStatus;count=$diskCount;started=$diskStart.ToString('o');finished=[DateTime]::UtcNow.ToString('o');error=$diskError}|ConvertTo-Json|Set-Content -LiteralPath (Join-Path $OutputRoot 'disk-receipt.json') -Encoding utf8}
if($diskStatus -ne 'STOPPED'){exit 1}
