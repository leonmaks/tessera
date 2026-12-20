import glob,hashlib,json,os,zipfile
from pathlib import Path
root=Path('openspec/changes/fix-cem07-coordinate-timeout/evidence')
log=(root/'permanent-red.log').read_text(encoding='utf-8')
assert 'Test timed out in 30000ms' in log
assert 'CEM10 delayed keyboard menu opening cannot race a pointer toggle during CEM07' in log
source=Path('tests/unit/table-view-coordinate-options.test.ts').read_bytes()
proof=json.loads((root/'proposed-repair-proof.json').read_text(encoding='utf-8'))
assert hashlib.sha256(source).hexdigest()==proof['redSHA256']
folder=sorted(path for path in root.glob('diagnostic-*') if path.is_dir())[-1]
state=json.loads((folder/'context-1-schedule.json').read_text(encoding='utf-8'))
assert state['held']==state['executed']==1 and state['cancelled']==0
assert state['releasedBy']=='pointerdown'
assert state['order']==['held','release:pointerdown','executed']
assert state['keyboardEvents']==2 and state['trustedTableClicks']>=1
trace=folder/'context-1.zip'
with zipfile.ZipFile(trace) as archive:
 events=[json.loads(line) for name in archive.namelist() if name.endswith('.trace') for line in archive.read(name).decode().splitlines()]
 before={event['callId']:event for event in events if event.get('type')=='before'}
 after={event['callId']:event for event in events if event.get('type')=='after'}
 pending=[event for call,event in before.items() if call not in after]
 columns=[event for event in pending if event.get('method')=='click' and 'Столбцы' in event.get('params',{}).get('selector','')]
 assert len(columns)==1
 assert any(event.get('type')=='log' and event.get('callId')==columns[0]['callId'] and 'element is not visible' in event.get('message','') for event in events)
 snapshots=[]
 for event in before.values():
  if event.get('method')!='fulfill':continue
  try: payload=json.loads(event.get('params',{}).get('body',''))
  except (ValueError,TypeError):continue
  if isinstance(payload,dict) and isinstance(payload.get('snapshot'),dict): snapshots.append(payload['snapshot'])
 snapshot=max(snapshots,key=lambda value:value['revision'])
 table=next(node for block in snapshot['blocks'] if 'document' in block for node in block['document']['content'] if node['type']=='table')
 assert snapshot['revision']==6 and len(table['content'])==3 and all(len(row['content'])==2 for row in table['content'])
result={'status':'EXPECTED_RED','observedAt':os.path.getmtime(trace),'sourceSHA256':hashlib.sha256(source).hexdigest(),'trace':str(trace),'traceSHA256':hashlib.sha256(trace.read_bytes()).hexdigest(),'timeout':30000,'scheduler':state,'pendingAction':columns[0],'nativeVisibilityFailure':True,'revision':snapshot['revision'],'dimensions':[3,2],'historicalStageMatches':True,'nextAction':'Only the two PRE-reviewed readiness assertions may now be inserted; no other source change.'}
(root/'permanent-red-analysis.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(result,ensure_ascii=True,indent=2))
