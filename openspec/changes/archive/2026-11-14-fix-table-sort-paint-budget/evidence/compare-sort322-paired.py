import json,pathlib,statistics,datetime
r=pathlib.Path(__import__('sys').argv[1])
analysis=json.loads((r/'renderer-analysis.json').read_bytes())
events=[]
for f in (r/'observers').glob('*/events.jsonl'):
 events += [json.loads(s) for s in f.read_text(encoding='utf8').splitlines()]
metrics=[e for e in events if e['event']=='sort-measurement']
assert len(metrics)==120
def specs(v):
 return v.get('specs',[])+[x for child in v.get('suites',[]) for x in specs(child)]
report=json.loads((r/'browser.json').read_bytes())
inventory=json.loads((r.parent/'ui-inventory.json').read_bytes())
expected=[s for s in specs(inventory) if s['title']=='performance fixed 100x50 stable row sort click to local paint budget']
actual=specs(report)
assert len(expected)==len(actual)==1 and expected[0]['id']==actual[0]['id']
assert report['config']['workers']==1 and all(p['retries']==0 for p in report['config']['projects'])
assert len(actual[0]['tests'])==1 and len(actual[0]['tests'][0]['results'])==1 and actual[0]['tests'][0]['results'][0]['retry']==0
raw=json.loads((r/'browser-artifacts/rich-block-table-views-per-7d92f-click-to-local-paint-budget/sort-raw.json').read_bytes())
old=json.loads((r.parent/'acceptance-r8-remaining/original88-artifacts/rich-block-table-views-per-7d92f-click-to-local-paint-budget/sort-raw.json').read_bytes())
assert raw['seed']==old['seed'] and raw['fixture']==old['fixture'] and raw['warmup']==20 and raw['samples']==100 and raw['budget']==300
assert raw['allClickToLocalPaintMs']==[m['value'] for m in metrics]
for i,m in enumerate(metrics):
 expected='collapse' if i%4<2 else 'separate'
 assert m['ordinal']==i and m['borders']==[expected] and m['spacing']==['0px'] and m['cells']==5000
 assert m['counterfactual']=='.rich-block table{border-collapse:'+expected+'!important;border-spacing:0!important}'
 assert m['value']==analysis['intervals'][i]['value']
assert analysis['observation']['complete'] is True
def summarize(items):
 def stats(a):
  a=sorted(a);return {'min':min(a),'median':statistics.median(a),'max':max(a),'p95':a[__import__('math').ceil(len(a)*.95)-1]}
 return {'n':len(items),'over300':sum(x['value']>300 for x in items),'metricMs':stats([x['value'] for x in items]),'layoutMs':stats([x['durationsByName'].get('Layout',0) for x in items]),'renderUnionMs':stats([x['renderUnionMs'] for x in items])}
b=[i for i in analysis['intervals'] if i['measured']]
groups={}
for mode in ['collapse','separate']:
 chosen=[x for x in b if metrics[x['ordinal']]['borders']==[mode]]
 assert len(chosen)==50
 groups[mode]={'all':summarize(chosen),'ascending':summarize([x for x in chosen if x['ordinal']%2==0]),'descending':summarize([x for x in chosen if x['ordinal']%2==1])}
out={'kind':'Interleaved AABB CSS counterfactual, not acceptance','realMetadata120Verified':True,'originalIdentityAndFixtureVerified':True,'nativeBenchmarkStatus':actual[0]['tests'][0]['results'][0]['status'],'originalMaxMs':raw['max'],'independentTimelineComplete':True,'groups':groups,'native':analysis['native'],'slow':[{k:i[k] for k in ['ordinal','value','renderUnionMs','durationsByName','topEvents']} for i in b if i['value']>300],'limits':['Fixed AABB is not randomized; direction and first/second-after-switch are correlated.','Different border geometry and instrumentation; cannot prove sole historical R8 cause.','Strict CPU qualification FAIL, if present, remains; no CPU sample weights used here.','Original maximum-over100 test remains authoritative for that diagnostic; subgroups are not acceptance.']}
with (r/'paired-comparison.json').open('x',encoding='utf8') as f:json.dump(out,f,indent=2);f.write('\n')
print(json.dumps(out,indent=2))
