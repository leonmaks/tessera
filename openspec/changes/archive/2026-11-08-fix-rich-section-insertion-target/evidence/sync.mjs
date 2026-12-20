import{readFileSync,writeFileSync}from'node:fs';
import{createHash}from'node:crypto';
const e='openspec/changes/fix-rich-section-insertion-target/evidence/',spec='openspec/specs/editor-ui/spec.md',name='Rich section creation stays inside one graph block';
const read=p=>readFileSync(p,'utf8'),hash=x=>createHash('sha256').update(x).digest('hex');
const main=read(spec),delta=read('openspec/changes/fix-rich-section-insertion-target/specs/editor-ui/spec.md'),baseline=JSON.parse(read(e+'baseline.json'));
const header='## MODIFIED Requirements\n\n';
const heading='### Requirement: '+name;
const start=main.indexOf(heading+'\n'),end=main.indexOf('\n### Requirement:',start+1);
if(hash(main)!==baseline.mainSha256||start<0||end<0||main.indexOf(heading,start+1)>=0||!delta.startsWith(header+heading+'\n')||[...delta.matchAll(/^### Requirement: /gm)].length!==1)throw Error('Unexpected synchronization input');
const unchangedPrefix=main.slice(0,start),unchangedSuffix=main.slice(end);
const out=unchangedPrefix+delta.slice(header.length).trimEnd()+'\n'+unchangedSuffix;
const result={name,beforeSha256:hash(main),afterSha256:hash(out),unchangedPrefixBytes:Buffer.byteLength(unchangedPrefix),unchangedSuffixBytes:Buffer.byteLength(unchangedSuffix)};
if(process.argv.includes('--apply')){
 if(JSON.stringify(JSON.parse(read(e+'sync-preview.json')))!==JSON.stringify(result))throw Error('Reviewed preview changed');
 writeFileSync(spec,out);
 writeFileSync(e+'sync-result.json',JSON.stringify({...result,main:spec,status:'SYNCED'},null,2)+'\n',{flag:'wx'});
}else writeFileSync(e+'sync-preview.json',JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(result));
