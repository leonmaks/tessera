"""Read-only correlation of original R8 API trace and all original metric values."""
import json,zipfile,hashlib
from pathlib import Path
e=Path('openspec/changes/fix-table-sort-paint-budget/evidence')
p=e/'acceptance-r8-remaining/original88-artifacts/rich-block-table-views-per-7d92f-click-to-local-paint-budget'
trace=p/'trace.zip';raw=json.loads((p/'sort-raw.json').read_text(encoding='utf-8'))
with zipfile.ZipFile(trace) as archive:rows=[json.loads(line) for line in archive.read('1-trace.trace').splitlines()]
after={row['callId']:row for row in rows if row['type']=='after'}
metrics=[row for row in rows if row['type']=='before' and row.get('method')=='evaluateExpression' and 'm.end - m.start' in row['params'].get('expression','')]
clicks=[row for row in rows if row['type']=='before' and row.get('method')=='click' and 'Сортировать по ' in row['params'].get('selector','')]
assert len(metrics)==len(clicks)==120
items=[]
for i,(metric,click) in enumerate(zip(metrics,clicks)):
    value=after[metric['callId']]['result']['value']['n'];assert value==raw['allClickToLocalPaintMs'][i]
    items.append({'operation':i,'measured':i>=20,'valueMs':value,'clickCallId':click['callId'],'clickApiStartMs':click['startTime'],'clickApiEndMs':after[click['callId']]['endTime'],'metricReadStartMs':metric['startTime'],'metricReadEndMs':after[metric['callId']]['endTime']})
result={'kind':'saved trace analysis; no live rerun','traceSha256':hashlib.sha256(trace.read_bytes()).hexdigest(),'all120ValuesExactlyMatch':True,'warmup':20,'samples':100,'budget':300,'maximum':max(x['valueMs'] for x in items if x['measured']),'overBudget':[x for x in items if x['measured'] and x['valueMs']>300],'operations':items,'limits':['API call intervals are not exact metric start/end timestamps.','No renderer CPU/GC/layout profile is present in this Playwright trace.','No specific host/renderer/worker cause can be inferred solely from the outlier or API duration.','All samples and original assertion remain unchanged; R5 FAIL and CEM01 retained.']}
with(e/'sort322-saved-analysis.json').open('x',encoding='utf-8') as output:json.dump(result,output,ensure_ascii=False,indent=2)
print(json.dumps({'status':'SAVED_VALUES_VERIFIED','operations':120,'overBudget':result['overBudget']}))
