import json, hashlib, zipfile
from pathlib import Path

base=Path('openspec/changes/fix-table-sort-paint-budget/evidence')
root=base/'acceptance-r6-remaining'
report=json.loads((root/'original88-report.json').read_text(encoding='utf-8-sig'))
specs=[]
def walk(s):
    specs.extend(s.get('specs',[]))
    for child in s.get('suites',[]): walk(child)
walk(report)
failed=[{'id':s['id'],'title':s['title'],'tests':s['tests']} for s in specs if any(t['status']=='unexpected' for t in s['tests'])]
trace=root/'original88-artifacts/rich-block-table-views-RTS-1d3b1-ons-preserve-a-draft-filter/trace.zip'
events=[]
with zipfile.ZipFile(trace) as z:
    for name in z.namelist():
        if not name.endswith('.trace'): continue
        for line in z.read(name).decode().splitlines():
            row=json.loads(line)
            if row.get('type') in ('before','after','console','event'):
                events.append({'source':name,**row})
sort_path=root/'original88-artifacts/rich-block-table-views-per-7d92f-click-to-local-paint-budget/sort-raw.json'
sort=json.loads(sort_path.read_text())
result={'kind':'read-only analysis of completed acceptance, not a rerun','stats':report['stats'],'errors':report.get('errors',[]),'failed':failed,'trace':str(trace),'traceSha256':hashlib.sha256(trace.read_bytes()).hexdigest(),'traceEvents':events,'sort':sort,'sortSha256':hashlib.sha256(sort_path.read_bytes()).hexdigest(),'caveats':['R3 NOT_REPRODUCED cause unresolved','R5 FAIL cause unknown','CEM01 and CEM10 unresolved history preserved','R6 FAIL, no POST/archive; no further acceptance attempt authorized']}
with (base/'acceptance-r6-analysis.json').open('x',encoding='utf-8') as out: json.dump(result,out,ensure_ascii=False,indent=2)
print(json.dumps({'stats':result['stats'],'errors':result['errors'],'failedTitles':[s['title'] for s in failed],'traceSha256':result['traceSha256'],'sortKeys':list(sort),'sortSampleMaximum':max(sort['allClickToLocalPaintMs'][20:])},ensure_ascii=False))
