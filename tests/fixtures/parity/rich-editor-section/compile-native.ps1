$ErrorActionPreference='Stop'
$taskRoot=(Resolve-Path "$PSScriptRoot/../../../..").Path
$referenceRoot=Join-Path $taskRoot '.reference/logseq'
$javaRuntime=Get-ChildItem (Join-Path $taskRoot '.reference/tools/java21') -Directory | Select-Object -First 1
if($javaRuntime){$env:JAVA_HOME=$javaRuntime.FullName;$env:PATH="$env:JAVA_HOME/bin;$env:PATH"}
Import-Module (Join-Path $taskRoot '.reference/tools/clojure/ClojureTools/ClojureTools.psm1')
$fixturePath=$PSScriptRoot.Replace('\','/')
$deps='{:aliases {:section-oracle {:extra-paths ["'+$fixturePath+'"]}}}'
Push-Location $referenceRoot
try{Invoke-Clojure '-J-Djavax.net.ssl.trustStoreType=Windows-ROOT' '-Sdeps' $deps '-M:' 'test:section-oracle' '--config-merge' "$fixturePath/shadow-merge.edn" 'compile' 'db-worker-node';exit $LASTEXITCODE}finally{Pop-Location}
