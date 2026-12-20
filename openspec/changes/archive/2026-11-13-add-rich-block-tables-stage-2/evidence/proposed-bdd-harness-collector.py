import json,re,hashlib,shutil,sys,datetime
from pathlib import Path
b=Path('openspec/changes/add-rich-block-tables-stage-2/evidence'); run=sys.argv[1]
def hash(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def load(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def pw(p):
 s=Path(p).read_text(encoding='utf-8-sig'); m=re.search(r'\{\s*"config"',s); assert m,p
 return json.JSONDecoder().raw_decode(s[m.start():])[0]
def results(d):
 for spec in d.get('specs',[]):
  for t in spec['tests']:
   assert t['status']=='expected',(spec['title'],t['status'])
   assert len(t['results'])==1,(spec['title'],'retries')
   for r in t['results']:assert r['retry']==0 and r['status']=='passed',(spec['title'],r)
 for suite in d.get('suites',[]):results(suite)
commands=[json.loads(s) for s in (b/f'{run}-commands.jsonl').read_text(encoding='utf-8-sig').splitlines() if s.strip()]
assert [c['name'] for c in commands]==['verify','sort-budget','view-budget','stage1-budget','build','desktop','bdd2','bdd1','ui-stage2','ui-stage1','retained-ui','parity','openspec','phase-audit']
assert all(c['status']=='PASS' and c['exitCode']==0 for c in commands)
assert all('--fail-fast' in c['command'] for c in commands if c['name'] in ['bdd1','bdd2'])
ledger={'run':run,'result':'PASS','commands':commands,'reports':{},'bddChildren':{},'rawPerformance':[]}
ui_ids=[]
def identities(d):
 found=[]
 for sp in d.get('specs',[]):
  for t in sp['tests']:found.append(sp['id']+'::'+t['projectId'])
 for su in d.get('suites',[]):found.extend(identities(su))
 return found
for name in ['sort-budget','view-budget','stage1-budget','desktop','ui-stage2','ui-stage1','retained-ui']:
 p=b/f'{run}-{name}.txt';d=pw(p);assert d['config']['maxFailures']==1;results(d);s=d['stats'];assert s['expected']>0 and not any(s[k] for k in ['skipped','unexpected','flaky']);ledger['reports'][name]={'path':str(p),'sha256':hash(p),'stats':s}
 if name in ['sort-budget','view-budget','stage1-budget','ui-stage2','ui-stage1']:ui_ids.extend(identities(d))
 if name in ['sort-budget','view-budget','stage1-budget']:
  assert '--trace=off' in d['config']['argv'],(name,'measurement tracing policy')
  def scan(d):
   for sp in d.get('specs',[]):
    for t in sp['tests']:
     for r in t['results']:
      for a in r.get('attachments',[]):
       if a.get('contentType')=='application/json' and 'path' in a and any(k in a['name'] for k in ['performance','view-scroll','sort']):
        src=Path(a['path']); dest=b/f'{run}-raw'/src.name;dest.parent.mkdir(exist_ok=True);shutil.copyfile(src,dest);ledger['rawPerformance'].append({'test':sp['title'],'source':str(src),'path':str(dest),'sha256':hash(dest),'metrics':load(dest)})
   for su in d.get('suites',[]):scan(su)
  scan(d)
assert len(ledger['rawPerformance'])==3
expected=identities(pw(b/'complete-ui-inventory-r11.json'));assert len(ui_ids)==len(set(ui_ids)) and set(ui_ids)==set(expected),(len(ui_ids),len(expected),set(expected)-set(ui_ids));ledger['completeTableInventory']={'result':'PASS','tests':len(ui_ids),'listing':str(b/'complete-ui-inventory-r11.json'),'listingSHA256':hash(b/'complete-ui-inventory-r11.json'),'identities':ui_ids}

def verify_bdd_artifacts(d,original,copied,artifacts):
 assert '--retries=0' in d['config']['argv'],'BDD browser retries not explicitly disabled'
 assert d['config']['maxFailures']==1,'BDD browser hard-stop policy'
 for project in d['config']['projects']:
  assert project['retries']==0,'BDD project retry policy'
  Path(project['outputDir']).resolve().relative_to(original.resolve())
 def scan(value):
  for spec in value.get('specs',[]):
   for test in spec['tests']:
    for result in test['results']:
     for attachment in result.get('attachments',[]):
      if 'path' in attachment:
       source=Path(attachment['path']);relative=source.resolve().relative_to(original.resolve());target=copied/relative
       assert source.is_file() and target.is_file() and hash(source)==hash(target),(source,target)
       artifacts.append({'source':str(source),'copy':str(target),'sha256':hash(target)})
  for suite in value.get('suites',[]):scan(suite)
 scan(d)

for stage,count in [(2,33),(1,43)]:
 p=b/f'{run}-bdd{stage}.json';d=load(p); scenarios=[e for f in d for e in f['elements'] if e.get('type')=='scenario'];assert len(scenarios)==count,(stage,len(scenarios))
 for e in scenarios:
  assert all(s['result']['status']=='passed' for s in e['steps']),(stage,e['name'])
 cmd=next(c for c in commands if c['name']==f'bdd{stage}');start=datetime.datetime.fromisoformat(re.sub(r'(\.\d{6})\d+(?=[+-])',r'\1',cmd['start'])).timestamp();end=datetime.datetime.fromisoformat(re.sub(r'(\.\d{6})\d+(?=[+-])',r'\1',cmd['end'])).timestamp()
 dirs=[p for p in Path('.tmp').glob(f'rich-block-tables-stage-{stage}-bdd-*') if start-2<=p.stat().st_ctime<=end+2 and any(p.glob('*.json'))];assert len(dirs)==1,(stage,dirs)
 dest=b/f'{run}-bdd{stage}-children';assert not dest.exists();shutil.copytree(dirs[0],dest);entries={};artifacts=[]
 for child in dest.glob('*.json'):
  raw=load(child)
  if 'stats' in raw:results(raw);assert raw['stats']['expected']>0 and not any(raw['stats'][k] for k in ['skipped','unexpected','flaky']);verify_bdd_artifacts(raw,dirs[0],dest,artifacts)
  else:assert raw['numPassedTests']>0 and raw['numFailedTests']==0
  entries[str(child)]={'sha256':hash(child),'type':'playwright' if 'stats' in raw else 'vitest-filtered-selection'}
 assert len(entries)==count+(1 if stage==2 else 0),(stage,len(entries));assert stage!=2 or (dest/'RTS207-boundary.json').is_file();ledger['bddChildren'][stage]={'source':str(dirs[0]),'reports':entries,'scenarios':count,'artifacts':artifacts,'result':'PASS'}
ledger['implementation']=load(b/'frozen-implementation.json');ledger['scope']=load(b/f'{run}-scope.txt');assert ledger['scope']['result']=='PASS';assert ledger['scope']['initialUnowned']==11452 and ledger['scope']['inheritedUnchanged']==11450 and ledger['scope']['approvedPromotions']==2 and ledger['scope']['preservedPromotedSnapshots']==2 and ledger['scope']['existingScopeFiles']==31
for p,sha in ledger['implementation']['fingerprints'].items():assert hash(p)==sha,p
out=b/'acceptance.json';assert not out.exists();out.write_text(json.dumps(ledger,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps({'result':'PASS','reports':{k:v['stats']['expected'] for k,v in ledger['reports'].items()},'bddScenarios':76,'rawPerformance':3}))
