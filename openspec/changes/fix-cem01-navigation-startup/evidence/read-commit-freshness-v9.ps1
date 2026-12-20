function Read-CemCommitFreshness {
 param([string]$Line,[DateTimeOffset]$Now=[DateTimeOffset]::UtcNow)
 $cemValue=$Line | ConvertFrom-Json -DateKind String
 if($cemValue.at -isnot [string]){throw 'Native timestamp must remain an ISO string'}
 $cemInstant=[DateTimeOffset]::Parse($cemValue.at,[Globalization.CultureInfo]::InvariantCulture)
 $cemAge=($Now-$cemInstant).TotalSeconds
 if($cemValue.api -ne 'psapi!GetPerformanceInfo' -or $cemValue.commitBytes -le 0 -or $cemValue.commitLimitBytes -lt $cemValue.commitBytes -or $cemAge -lt 0 -or $cemAge -gt 5){throw 'Native commit sample invalid or stale'}
 return [ordered]@{sampleAt=$cemValue.at;ageSeconds=$cemAge;commitBytes=$cemValue.commitBytes;commitLimitBytes=$cemValue.commitLimitBytes}
}
