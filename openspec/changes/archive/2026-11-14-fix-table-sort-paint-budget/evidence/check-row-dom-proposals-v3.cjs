const fs=require('node:fs'),path=require('node:path'),ts=require('typescript'),{buildSync}=require('esbuild');
const root='openspec/changes/fix-table-sort-paint-budget/evidence/',files=new Map([
 ['packages/editor-ui/src/rich-table-extension.ts','row-dom-proposed-rich-table-extension.ts'],
 ['packages/editor-ui/test/table-row-dom-permutation-browser.ts','row-dom-proposed-browser.ts'],
 ['tests/unit/table-row-dom-permutation.test.ts','row-dom-proposed-unit.test.ts'],
 ['tests/bdd/steps/table-row-dom-permutation.steps.ts','row-dom-proposed.steps.ts'],
].map(([file,proposal])=>[path.resolve(file).toLowerCase(),fs.readFileSync(root+proposal,'utf8')]));
const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile);if(config.error)throw Error(ts.flattenDiagnosticMessageText(config.error.messageText,'\n'));
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,process.cwd()),host=ts.createCompilerHost(parsed.options),getSource=host.getSourceFile.bind(host),read=host.readFile.bind(host),exists=host.fileExists.bind(host);
host.readFile=file=>files.get(path.resolve(file).toLowerCase())??read(file);
host.fileExists=file=>files.has(path.resolve(file).toLowerCase())||exists(file);
host.getSourceFile=(file,language,onError,newFile)=>{const text=files.get(path.resolve(file).toLowerCase());return text===undefined?getSource(file,language,onError,newFile):ts.createSourceFile(file,text,language,true,ts.ScriptKind.TS);};
const program=ts.createProgram([...new Set([...parsed.fileNames,...files.keys()])],parsed.options,host),diagnostics=ts.getPreEmitDiagnostics(program);
if(diagnostics.length){console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics,{getCanonicalFileName:f=>f,getCurrentDirectory:()=>process.cwd(),getNewLine:()=> '\n'}));process.exitCode=1;}else{
 console.log(JSON.stringify({stage:'virtual-typecheck',status:'PASS',files:files.size}));
 const built=buildSync({stdin:{contents:fs.readFileSync(root+'row-dom-proposed-browser.ts','utf8').replaceAll("'../src/","'./src/"),resolveDir:path.resolve('packages/editor-ui'),sourcefile:'row-dom-proposal.ts',loader:'ts'},bundle:true,write:false,format:'iife',globalName:'tableRowDOMProbe',platform:'browser',target:'chrome120',logLevel:'silent'});
 console.log(JSON.stringify({status:'PASS',kind:'Read-only virtual proposal typecheck and in-memory bundle; no production install or browser',virtualFiles:files.size,bundleBytes:built.outputFiles[0].contents.length}));
}
