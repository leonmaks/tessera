import {readFileSync,writeFileSync} from 'node:fs';import {createHash} from 'node:crypto';
const e='openspec/changes/set-default-system-font-stack/evidence';const frozen=JSON.parse(readFileSync(e+'/preserved.json','utf8')).files;const mismatches=[];
for(const [path,sha]of Object.entries(frozen)){let actual;try{actual=createHash('sha256').update(readFileSync(path)).digest('hex');}catch{actual='MISSING';}if(actual!==sha)mismatches.push(path);}
const before=readFileSync(e+'/baseline/apps/web/src/style.css','utf8'),after=readFileSync('apps/web/src/style.css','utf8');
const old='font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif';
const stack='-apple-system-body, ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"';
const onlyDeclaration=before.replace(old,'font-family:'+stack)===after;
const fonts=JSON.parse(readFileSync(e+'/font-after.json','utf8'));const inherited=Object.entries(fonts).every(([tag,value])=>value===(tag==='code'?'monospace':stack));
const result={status:mismatches.length||!onlyDeclaration||!inherited?'FAIL':'PASS',checked:Object.keys(frozen).length,mismatches,onlyDeclaration,inherited};
writeFileSync(e+'/preservation-result.json',JSON.stringify(result,null,2));console.log(result);if(result.status!=='PASS')process.exitCode=1;
