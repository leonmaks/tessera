import json,zipfile
from pathlib import Path
root=Path('openspec/changes/fix-table-sort-paint-budget/evidence')
trace=root/'acceptance-r6-remaining/original88-artifacts/rich-block-table-views-RTS-1d3b1-ons-preserve-a-draft-filter/trace.zip'
result=[]
with zipfile.ZipFile(trace) as archive:
    def body(item):
        name=item.get('_file') or item.get('_sha1') or item.get('sha1')
        if name and not name.startswith('resources/'):name='resources/'+name
        raw=archive.read(name).decode() if name else item.get('text','null')
        try:return json.loads(raw)
        except ValueError:return raw
    for file in archive.namelist():
        if not file.endswith('.network'):continue
        for line in archive.read(file).splitlines():
            entry=json.loads(line).get('snapshot',{})
            request=entry.get('request',{});response=entry.get('response',{})
            if '/local/editor' not in request.get('url',''):continue
            payload=body(request.get('postData',{}));reply=body(response.get('content',{}))
            result.append({'source':file,'start':entry.get('startedDateTime'),'monotonic':entry.get('_monotonicTime'),'durationMs':entry.get('time'),'status':response.get('status'),'kind':payload.get('name') or payload.get('command',{}).get('kind') if isinstance(payload,dict) else 'snapshot','graphId':reply.get('graphId') if isinstance(reply,dict) else None,'error':reply.get('error') if isinstance(reply,dict) else None})
with (root/'rts216-trace-network.json').open('x',encoding='utf-8') as output:json.dump(result,output,indent=2)
print(json.dumps(result))
