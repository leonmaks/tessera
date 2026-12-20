import ts from 'typescript';
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const dir='openspec/changes/compact-block-editor-menu/evidence';
function handlers(path){const source=ts.createSourceFile(path,readFileSync(path,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TSX),found=new Map();
 function walk(node){if(ts.isJsxOpeningElement(node)||ts.isJsxSelfClosingElement(node)){const attrs=node.attributes.properties,label=attrs.find(a=>ts.isJsxAttribute(a)&&a.name.getText(source)==='aria-label');if(label){const key=label.initializer?.getText(source),events=Object.fromEntries(attrs.filter(a=>ts.isJsxAttribute(a)&&/^on[A-Z]/.test(a.name.getText(source))).map(a=>[a.name.getText(source),a.initializer?.getText(source).replace(/\s+/g,' ')]));if(Object.keys(events).length)found.set(key,events);}}ts.forEachChild(node,walk);}walk(source);return found;}
const result={};
for(const path of ['apps/web/src/main.tsx','packages/editor-ui/src/rich-table-controls.tsx']){const before=handlers(dir+'/baseline/'+path),after=handlers(path),changed=[...before].filter(([label,events])=>JSON.stringify(after.get(label))!==JSON.stringify(events)).map(([label])=>label);result[path]={originalLabelledHandlers:before.size,changed,sourceSHA256:createHash('sha256').update(readFileSync(path)).digest('hex')};}
writeFileSync(dir+'/handler-comparison-r11.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));if(Object.values(result).some(r=>r.changed.length))process.exitCode=1;
