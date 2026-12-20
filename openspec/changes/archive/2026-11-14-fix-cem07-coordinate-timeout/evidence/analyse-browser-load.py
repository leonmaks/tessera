import json,re,zipfile
from pathlib import Path
from urllib.parse import urljoin,urlsplit
root=Path('openspec/changes/fix-cem07-coordinate-timeout/evidence')
trace=root/'browser-artifacts/compact-editor-menu-CEM01-complete-compact-groups-at-360px/trace.zip'
with zipfile.ZipFile(trace) as archive:
 snapshots=[json.loads(line)['snapshot'] for name in archive.namelist() if name.endswith('.network') for line in archive.read(name).decode().splitlines()]
 urls={snapshot['request']['url'] for snapshot in snapshots}
 missing=[]
 for snapshot in snapshots:
  content=snapshot.get('response',{}).get('content',{})
  resource=content.get('_file') or ('resources/'+content['_sha1'] if content.get('_sha1') else None)
  if not resource or not any(value in content.get('mimeType','') for value in ['javascript','typescript']):continue
  source=archive.read(resource).decode(errors='replace')
  for specifier in re.findall(r'(?:\bimport\s*[^;]*?\bfrom\s*|\bexport\s*[^;]*?\bfrom\s*|^import\s*)["\']([^"\']+)["\']',source,re.M):
   if not specifier.startswith(('/','.')):continue
   target=urljoin(snapshot['request']['url'],specifier)
   if target not in urls:missing.append({'importer':snapshot['request']['url'],'missingStaticImport':target})
 events=[json.loads(line) for name in archive.namelist() if name.endswith('.trace') for line in archive.read(name).decode().splitlines()]
 result={'trace':str(trace),'networkResources':len(snapshots),'completedStatuses':sorted(set(item.get('response',{}).get('status') for item in snapshots)),'unfinishedBodies':[{'url':item['request']['url'],'content':item.get('response',{}).get('content'),'timings':item.get('timings')} for item in snapshots if item.get('response',{}).get('content',{}).get('size')==-1],'unrecordedStaticImports':missing,'consoleErrors':[event for event in events if event.get('type')=='console' and event.get('messageType')=='error'],'failure':'page.goto did not reach load before30000ms; menu interactions never started','cause':'not yet established; missing completed network entries are clues, not proof of request reason'}
(root/'browser-load-analysis.json').write_text(json.dumps(result,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,indent=2))
