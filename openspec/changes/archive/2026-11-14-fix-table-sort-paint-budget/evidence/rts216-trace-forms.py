"""Read recorded DOM deltas only; does not execute browser or application code."""
import json, zipfile, hashlib
from pathlib import Path
root=Path('openspec/changes/fix-table-sort-paint-budget/evidence')
trace=root/'acceptance-r6-remaining/original88-artifacts/rich-block-table-views-RTS-1d3b1-ons-preserve-a-draft-filter/trace.zip'
target='a558db12-76e5-4be8-bbcc-ff2d2840ca80'
with zipfile.ZipFile(trace) as archive:
    frames=[json.loads(line)['snapshot'] for line in archive.read('1-trace.trace').decode().splitlines() if json.loads(line).get('type')=='frame-snapshot']
tables=[]
for frame in frames:
    nodes=[]
    def collect(node):
        if isinstance(node,str): nodes.append(node)
        elif isinstance(node,list) and isinstance(node[0],str):
            for child in node[2:]: collect(child)
            nodes.append(node)
    collect(frame['html']);tables.append(nodes)
def expand(node,index):
    if isinstance(node,str):return node
    if isinstance(node[0],list):
        delta,address=node[0];assert 0<=index-delta<=index
        return expand(tables[index-delta][address],index-delta)
    return node[:2]+[expand(child,index) for child in node[2:]]
def descendants(node):
    if isinstance(node,list) and len(node)>=2:
        yield node
        for child in node[2:]:yield from descendants(child)
def text(node):
    return node if isinstance(node,str) else ''.join(text(child) for child in node[2:])
out=[]
for index,frame in enumerate(frames):
    html=expand(frame['html'],index)
    hosts=[node for node in descendants(html) if node[1].get('data-uuid')==target]
    if not hosts:continue
    host=hosts[0];nodes=list(descendants(host))
    controls=[node for node in nodes if node[0] in ['SELECT','INPUT'] and 'aria-label' in node[1]]
    messages=[{'role':node[1].get('role'),'text':text(node)} for node in nodes if node[1].get('role') in ['log','alert','status']]
    out.append({'index':index,'phase':frame.get('phase'),'callId':frame.get('callId'),'timestamp':frame.get('timestamp'),'controls':controls,'messages':messages,'rows':[text(node) for node in nodes if node[0]=='TR']})
result={'kind':'saved DOM snapshot analysis, not reproduction','traceSha256':hashlib.sha256(trace.read_bytes()).hexdigest(),'frames':out}
with (root/'rts216-trace-forms.json').open('x',encoding='utf-8') as stream:json.dump(result,stream,ensure_ascii=False,indent=2)
print(json.dumps({'frames':len(out),'last':out[-1]},ensure_ascii=True))
