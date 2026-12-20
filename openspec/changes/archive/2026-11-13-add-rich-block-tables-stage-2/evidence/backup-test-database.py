from pathlib import Path
import json,re,datetime,gzip,hashlib,sys
base=Path('openspec/changes/add-rich-block-tables-stage-2/evidence');report=base/sys.argv[1];s=report.read_text(encoding='utf-8-sig');m=re.search(r'\{\s*"config"',s);j=json.JSONDecoder().raw_decode(s[m.start():])[0];start=datetime.datetime.fromisoformat(j['stats']['startTime'].replace('Z','+00:00'));entries=[];candidates=[]
for p in Path('.tmp').glob('editor-e2e-*.sqlite'):
 epoch=datetime.datetime.fromtimestamp(int(p.stem.split('-')[-1])/1000,datetime.timezone.utc)
 if not 0<=(epoch-start).total_seconds()<10:continue
 candidates.append(p)
assert len(candidates)==1,candidates
for p in [Path(str(candidates[0])+suffix) for suffix in ['', '-wal', '-shm'] if Path(str(candidates[0])+suffix).is_file()]:
 target=base/'temporary-database-backups'/(p.name+'.gz');target.parent.mkdir(exist_ok=True);assert not target.exists()
 sha=hashlib.sha256();size=0
 with p.open('rb') as source,gzip.open(target,'wb',compresslevel=1) as dest:
  while block:=source.read(1024*1024):sha.update(block);size+=len(block);dest.write(block)
 verify=hashlib.sha256()
 with gzip.open(target,'rb') as source:
  while block:=source.read(1024*1024):verify.update(block)
 assert sha.digest()==verify.digest()
 entries.append({'path':str(p.resolve()),'size':size,'sha256':sha.hexdigest(),'backup':str(target),'report':str(report)})
assert entries
out=base/('database-cleanup-'+report.stem+'.json');assert not out.exists();out.write_text(json.dumps(entries,indent=2),encoding='utf-8');print(out)
