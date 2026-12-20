function Invoke-MenuBounded([string]$Name,[string[]]$Arguments,[int]$TimeoutMs){
 $menuStep=[ordered]@{name=$Name;command=$menuNode;arguments=$Arguments;deadlineMs=$TimeoutMs;started=[DateTime]::UtcNow.ToString('o');status='STARTED';exitCode=$null}
 $menuChild=$null;$menuOut=$null;$menuErr=$null;$menuOutTask=$null;$menuErrTask=$null
 Write-Host ('START '+$Name)
 try{
  $menuInfo=[Diagnostics.ProcessStartInfo]::new();$menuInfo.FileName=$menuNode;$menuInfo.UseShellExecute=$false;$menuInfo.CreateNoWindow=$true;$menuInfo.RedirectStandardOutput=$true;$menuInfo.RedirectStandardError=$true
  foreach($menuArgument in $Arguments){$menuInfo.ArgumentList.Add([string]$menuArgument)}
  $menuChild=[Diagnostics.Process]::new();$menuChild.StartInfo=$menuInfo
  if(-not $menuChild.Start()){throw 'Owned child did not start'};$menuStep.pid=$menuChild.Id
  $menuOut=[IO.File]::Create((Join-Path $menuRoot ($Name+'.log')));$menuErr=[IO.File]::Create((Join-Path $menuRoot ($Name+'-stderr.log')))
  $menuOutTask=$menuChild.StandardOutput.BaseStream.CopyToAsync($menuOut);$menuErrTask=$menuChild.StandardError.BaseStream.CopyToAsync($menuErr)
  if(-not $menuChild.WaitForExit($TimeoutMs)){$menuStep.outerDeadlineExceeded=$true;$menuChild.Kill($true);if(-not $menuChild.WaitForExit(5000)){throw 'Owned process tree did not stop'}}
  $menuStep.exitCode=$menuChild.ExitCode
 }catch{$menuStep.error=$_.Exception.Message}
 finally{
  try{if($menuChild -and -not $menuChild.HasExited){$menuStep.cleanupKilled=$true;$menuChild.Kill($true);if(-not $menuChild.WaitForExit(5000)){throw 'Owned child cleanup failed'}}}catch{$menuStep.cleanupError=$_.Exception.Message}
  try{foreach($menuTask in @($menuOutTask,$menuErrTask)){if($menuTask -and -not $menuTask.Wait(5000)){throw 'Output stream did not finish'}}}catch{$menuStep.outputError=$_.Exception.Message}
  if($menuOut){$menuOut.Dispose()};if($menuErr){$menuErr.Dispose()}
  $menuStep.status=if($menuStep.exitCode -eq 0 -and -not $menuStep.outerDeadlineExceeded -and -not $menuStep.error -and -not $menuStep.cleanupError -and -not $menuStep.outputError -and -not $menuStep.cleanupKilled){'PASS'}else{'FAIL'}
  $menuStep.finished=[DateTime]::UtcNow.ToString('o');$menuStep|ConvertTo-Json -Depth 8|Set-Content -LiteralPath (Join-Path $menuRoot ($Name+'-run.json')) -Encoding utf8
 }
 Write-Host ('END '+$Name+' '+$menuStep.status)
 return $menuStep
}
function Require-MenuStep($Step){if($Step.status -ne 'PASS'){throw ('Required diagnostic stage failed: '+$Step.name)}}
