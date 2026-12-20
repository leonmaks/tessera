param([string]$NativeSample)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'read-commit-freshness-v9.ps1')
$cemSaved=[Globalization.CultureInfo]::CurrentCulture
$cemCases=0
try{
 foreach($cemCulture in @('ru-RU','en-US')){
  [Globalization.CultureInfo]::CurrentCulture=[Globalization.CultureInfo]::GetCultureInfo($cemCulture)
  $cemNow=[DateTimeOffset]::UtcNow
  $cemFresh=[ordered]@{at=$cemNow.ToString('o');api='psapi!GetPerformanceInfo';commitBytes=100;commitLimitBytes=200}|ConvertTo-Json -Compress
  $cemResult=Read-CemCommitFreshness -Line $cemFresh -Now $cemNow
  if($cemResult.ageSeconds -ne 0){throw 'Fresh sample age mismatch'}
  $cemCases++
  $cemRejected=$false
  try{Read-CemCommitFreshness -Line $cemFresh -Now $cemNow.AddSeconds(6)|Out-Null}catch{$cemRejected=$true}
  if(-not $cemRejected){throw 'Stale sample was accepted'}
  $cemCases++
 }
 Read-CemCommitFreshness -Line (Get-Content -LiteralPath $NativeSample -Tail 1)|Out-Null
 $cemCases++
 [ordered]@{status='FRESHNESS_PROBE_PASS';cases=$cemCases;browserExecuted=$false}|ConvertTo-Json
}finally{[Globalization.CultureInfo]::CurrentCulture=$cemSaved}
