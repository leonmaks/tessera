import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const b='openspec/changes/add-rich-block-tables-stage-2/evidence';
const proposed=new Map([1,2].map(stage=>[resolve(`tests/bdd/steps/rich-block-tables-stage-${stage}.steps.ts`).toLowerCase(),readFileSync(`${b}/proposed-bdd-harness-stage${stage}.steps.ts.txt`,'utf8')]));
const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile);if(config.error)throw Error(ts.flattenDiagnosticMessageText(config.error.messageText,'\n'));
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,process.cwd()),host=ts.createCompilerHost(parsed.options),read=host.readFile.bind(host);host.readFile=path=>proposed.get(resolve(path).toLowerCase())??read(path);
const program=ts.createProgram({rootNames:parsed.fileNames,options:parsed.options,host}),diagnostics=ts.getPreEmitDiagnostics(program);
if(diagnostics.length){console.log(ts.formatDiagnostics(diagnostics,{getCanonicalFileName:path=>path,getCurrentDirectory:()=>process.cwd(),getNewLine:()=> '\n'}));process.exitCode=1;}else console.log('Exact proposed BDD bindings: full semantic TypeScript PASS; no binding or production file written.');
