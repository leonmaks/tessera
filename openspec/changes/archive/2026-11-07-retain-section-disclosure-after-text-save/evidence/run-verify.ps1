$ErrorActionPreference='Stop'
$env:PATH='D:\Program Files\Git\usr\bin;'+$env:PATH
$env:GIT_CONFIG_COUNT='2'
$env:GIT_OPTIONAL_LOCKS='0'
$env:GIT_CONFIG_KEY_0='core.fsmonitor'
$env:GIT_CONFIG_VALUE_0='false'
$env:GIT_CONFIG_KEY_1='core.longpaths'
$env:GIT_CONFIG_VALUE_1='true'
if (!(Test-Path -LiteralPath 'D:\Program Files\Git\usr\bin\sh.exe')) {throw 'Known Git sh unavailable'}
$taskProcess=Get-Process -Id $PID
$originalAffinity=$taskProcess.ProcessorAffinity
$verificationExit=1
try {
 $taskProcess.ProcessorAffinity=[IntPtr]3
 pnpm verify *> openspec/changes/retain-section-disclosure-after-text-save/evidence/verify-final.log
 $verificationExit=$LASTEXITCODE
} finally {
 $taskProcess.ProcessorAffinity=$originalAffinity
}
Get-Content openspec/changes/retain-section-disclosure-after-text-save/evidence/verify-final.log -Tail 18
exit $verificationExit
