import json, zipfile, hashlib
from pathlib import Path
root=Path('openspec/changes/fix-table-sort-paint-budget/evidence')
trace=root/'acceptance-remaining/original88-artifacts/editor-menu-editor-menu-pr-f19fa-eps-the-editing-pass-intact/trace.zip'
out=root/'menu-create-failure-analysis-v2.json'
result={'trace':str(trace),'sha256':hashlib.sha256(trace.read_bytes()).hexdigest(),'network':[],'actions':[],'errors':[]}
with zipfile.ZipFile(trace) as z:
 def resource(item):
  name=item.get('_file') or item.get('_sha1') or item.get('sha1')
  name=name if name and name.startswith('resources/') else 'resources/'+name if name else None
  if name and name in z.namelist():
   raw=z.read(name).decode('utf8')
   try:return json.loads(raw)
   except ValueError:return raw
  return item.get('text')
 for name in z.namelist():
  if name.endswith('.network'):
   for line in z.read(name).splitlines():
    record=json.loads(line);entry=record.get('snapshot',record)
    request=entry.get('request',{});response=entry.get('response',{})
    if '/local/editor' in request.get('url',''):
     result['network'].append({'source':name,'startedDateTime':entry.get('startedDateTime'),'time':entry.get('time'),'timings':entry.get('timings'),'method':request.get('method'),'url':request.get('url'),'request':resource(request.get('postData',{})),'status':response.get('status'),'response':resource(response.get('content',{}))})
  if name.endswith('.trace'):
   for line in z.read(name).splitlines():
    item=json.loads(line)
    if item.get('type') in ['before','after'] and (item.get('method') in ['goto','click','fill'] or item.get('error')):result['actions'].append({'source':name,**item})
    if item.get('type') in ['console','event'] and ('error' in str(item).lower() or item.get('method')=='pageError'):result['errors'].append({'source':name,**item})
with out.open('x',encoding='utf8') as f:json.dump(result,f,ensure_ascii=False,indent=2)
for n in result['network']:
 r=n['request'];res=n['response'];print(json.dumps({'time':n['time'],'started':n['startedDateTime'],'request':r,'status':n['status'],'responseSummary':res if isinstance(res,dict) and ('error'in res) else list(res.keys()) if isinstance(res,dict) else str(res)[:200]},ensure_ascii=False))
print('Errors',json.dumps(result['errors'],ensure_ascii=False));print('Saved',out)
