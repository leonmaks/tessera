import {readFileSync,readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import ts from 'typescript';
import {transformSync} from 'esbuild';
const findings=[];let count=0;
for(const name of readdirSync('tests/desktop').filter(n=>n.endsWith('.spec.ts'))){
 const path='tests/desktop/'+name,source=readFileSync(path,'utf8'),ast=ts.createSourceFile(path,source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 const visit=node=>{
  if(ts.isCallExpression(node)&&ts.isPropertyAccessExpression(node.expression)&&['evaluate','evaluateHandle'].includes(node.expression.name.text)){
   const callback=node.arguments[0];
   if(callback&&(ts.isArrowFunction(callback)||ts.isFunctionExpression(callback))){
    count++;
    const code=transformSync('const callback=('+callback.getText(ast)+');callback;',{loader:'ts',keepNames:true,target:'es2023'}).code;
    const fn=runInNewContext(code);
    if(fn.toString().includes('__name'))findings.push({path,line:ast.getLineAndCharacterOfPosition(callback.getStart(ast)).line+1,source:callback.getText(ast)});
   }
  }
  ts.forEachChild(node,visit);
 };
 visit(ast);
}
console.log(JSON.stringify({scannedCallbacks:count,findings},null,2));
