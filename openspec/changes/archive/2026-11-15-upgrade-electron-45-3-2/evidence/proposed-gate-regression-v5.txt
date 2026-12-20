import {expect,test} from 'vitest';
import {readFileSync} from 'node:fs';
import {createContext,runInContext} from 'node:vm';
import ts from 'typescript';
import {transformSync} from 'esbuild';

test.each(['view','table'] as const)('desktop %s content gate survives keepNames serialization and holds only the selected semantic request',async(kind)=>{
  const source=readFileSync(kind==='view'?'tests/desktop/rich-block-table-views.spec.ts':'tests/desktop/rich-block-tables.spec.ts','utf8');
  const ast=ts.createSourceFile('desktop.ts',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
  const helper=ast.statements.find(node=>ts.isFunctionDeclaration(node)&&node.name?.text==='holdDesktopContent');
  let inline:ts.ArrowFunction|undefined;
  const visit=(node:ts.Node):void=>{
    if(ts.isCallExpression(node)&&node.expression.getText(ast)==='page.evaluate'){
      const arg=node.arguments[0];
      if(arg&&ts.isArrowFunction(arg)&&arg.getText(ast).includes('rbtGate=state'))inline=arg;
    }
    ts.forEachChild(node,visit);
  };
  visit(ast);
  if(kind==='view'&&!helper||kind==='table'&&!inline)throw new Error('Actual desktop gate source missing');
  const text=kind==='view'?helper!.getText(ast):'async function holdDesktopContent(page,uuid){await page.evaluate('+inline!.getText(ast)+',uuid);return {entered:()=>page.evaluate(()=>window.rbtGate.entered),release:()=>page.evaluate(()=>window.rbtGate.release()),dispose:()=>page.evaluate(()=>{window.rbtGate.release();window.rbtGate.restore();})};}';
  const transformed=transformSync(text,{loader:'ts',keepNames:true,target:'es2023'}).code;
  const calls:string[]=[];
  const browserWindow={fetch:async(input:unknown,_init?:{body?:string})=>{calls.push(String(input));return 'response:'+String(input);}};
  const realm=createContext({window:browserWindow});
  const page={evaluate:async(callback:unknown,argument?:unknown):Promise<unknown>=>{
    if(typeof callback!=='function')throw new Error('Expected callback');
    Reflect.set(realm,'argument',argument);
    return runInContext('('+callback.toString()+')(argument)',realm) as unknown;
  }};
  const createGate:unknown=runInContext(transformed+';holdDesktopContent',createContext({}));
  if(typeof createGate!=='function')throw new Error('Expected compiled helper');
  const gate=await createGate(page,'selected') as {entered():Promise<boolean>;release():void;dispose():Promise<void>};
  const request=(uuid:string)=>({body:JSON.stringify({command:{kind:'block.content.set',uuid}})});
  expect(await browserWindow.fetch('unrelated',request('other'))).toBe('response:unrelated');
  let settled=false;
  const pending=browserWindow.fetch('selected',request('selected')).then(value=>{settled=true;return value;});
  expect(await gate.entered()).toBe(true);
  expect(settled).toBe(false);
  expect(calls).toEqual(['unrelated']);
  gate.release();
  expect(await pending).toBe('response:selected');
  expect(calls).toEqual(['unrelated','selected']);
  await gate.dispose();
  expect(await browserWindow.fetch('restored',request('selected'))).toBe('response:restored');
  expect(calls).toEqual(['unrelated','selected','restored']);
});
