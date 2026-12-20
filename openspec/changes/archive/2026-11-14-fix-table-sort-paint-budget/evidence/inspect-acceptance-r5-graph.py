import sqlite3,json,hashlib,datetime
from pathlib import Path
root=Path('openspec/changes/fix-table-sort-paint-budget/evidence')
source=Path('.tmp/editor-e2e-1794659306917.sqlite').resolve()
assert source.parent==Path('.tmp').resolve()
for suffix in ['-wal','-journal','.lock']:assert not Path(str(source)+suffix).exists(),suffix
raw=source.read_bytes();digest=hashlib.sha256(raw).hexdigest()
snapshot=root/'acceptance-r5-retained-graph.sqlite'
with snapshot.open('xb') as f:f.write(raw)
db=sqlite3.connect(snapshot.resolve().as_uri()+'?mode=ro&immutable=1',uri=True)
db.row_factory=sqlite3.Row
try:
 rows=[dict(r) for r in db.execute('SELECT id,operation_uuid,revision,source,committed_at FROM graph_transactions_v1 ORDER BY id DESC LIMIT 5')]
 for r in rows:r['committedAtUtc']=datetime.datetime.fromtimestamp(r['committed_at']/1000,datetime.timezone.utc).isoformat()
 result={'status':'READ_ONLY','source':str(source),'snapshot':str(snapshot),'sha256':digest,'bytes':len(raw),'sourceMtimeUtc':datetime.datetime.fromtimestamp(source.stat().st_mtime,datetime.timezone.utc).isoformat(),'rows':rows,'limitation':'committed_at is assigned during transaction construction before SQLite COMMIT; it is not a commit-completion or reply timestamp.'}
finally:db.close()
assert hashlib.sha256(source.read_bytes()).hexdigest()==digest
assert hashlib.sha256(snapshot.read_bytes()).hexdigest()==digest
with (root/'acceptance-r5-retained-graph.json').open('x',encoding='utf8') as f:json.dump(result,f,ensure_ascii=False,indent=2)
print(json.dumps(result,ensure_ascii=False,indent=2))
