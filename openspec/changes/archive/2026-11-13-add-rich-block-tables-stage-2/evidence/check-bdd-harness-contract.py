import json,sys,hashlib
from pathlib import Path
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def inspect(root):
 reports=sorted(path for path in root.glob('*.json') if path.name!='.last-run.json');assert reports,'No runtime child reports'
 outputs=set();artifacts=0;browser=0;native=0
 def result_tree(value):
  nonlocal artifacts
  for spec in value.get('specs',[]):
   for test in spec['tests']:
    assert test['status']=='expected',spec['title'];assert len(test['results'])==1,'A browser test retried'
    for result in test['results']:
     assert result['status']=='passed' and result['retry']==0,'A browser result is not a first-attempt pass'
     for attachment in result.get('attachments',[]):
      if 'path' in attachment:
       path=Path(attachment['path']);path.resolve().relative_to(root.resolve());assert path.is_file(),'Missing retained artifact';sha(path);artifacts+=1
  for suite in value.get('suites',[]):result_tree(suite)
 for report in reports:
  data=json.loads(report.read_bytes())
  if 'stats' in data:
   browser+=1
   for project in data['config']['projects']:
    assert project['retries']==0,f"Actual browser retry configuration is {project['retries']}, expected0"
    output=Path(project['outputDir']).resolve();output.relative_to(root.resolve());assert output not in outputs,'Two scenarios share an artifact directory';outputs.add(output)
   assert '--retries=0' in data['config']['argv'],'Missing explicit runtime retry policy'
   assert data['stats']['expected']>0 and not any(data['stats'][key] for key in ['unexpected','flaky','skipped'])
   result_tree(data)
  else:
   native+=1;assert data['numPassedTests']>0 and data['numFailedTests']==0
 assert browser,'No actual browser child executed'
 return {'directory':str(root),'browserReports':browser,'nativeReports':native,'retainedArtifacts':artifacts,'reportSHA256':{str(path):sha(path) for path in reports}}
try:
 roots=[Path(value) for value in sys.argv[1:]];assert roots
 assert len({root.resolve() for root in roots})==len(roots),'BDD invocations reused a parent'
 print(json.dumps({'result':'PASS','runs':[inspect(root) for root in roots]}))
except (AssertionError,ValueError,KeyError) as error:
 print(json.dumps({'result':'FAIL','reason':str(error)}));sys.exit(1)
