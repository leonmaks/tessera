import ts from 'typescript';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const base='openspec/changes/add-rich-block-tables-stage-2/evidence';
const pairs={
 'apps/web/src/main.tsx':'proposed-render-repair-main.tsx.txt',
 'packages/editor-ui/src/rich-table-view-extension.ts':'proposed-validation-table-extension.ts.txt',
 'packages/editor-ui/src/rich-section-extension.ts':'proposed-rich-section-extension.ts.txt',
 'packages/editor-ui/src/rich-document-validation.ts':'proposed-rich-document-validation.ts.txt',
 'tests/contracts/rich-block-table-views.test.ts':'proposed-native-validation-contracts.ts.txt',
};
const proposed=new Map(Object.entries(pairs).map(([path,file])=>[resolve(path).toLowerCase(),readFileSync(`${base}/${file}`,'utf8')]));
const config=ts.readConfigFile('tsconfig.json',ts.sys.readFile);if(config.error)throw Error(ts.flattenDiagnosticMessageText(config.error.messageText,'\n'));
const parsed=ts.parseJsonConfigFileContent(config.config,ts.sys,process.cwd()),host=ts.createCompilerHost(parsed.options),read=host.readFile.bind(host),exists=host.fileExists.bind(host);
host.readFile=path=>proposed.get(resolve(path).toLowerCase())??read(path);
host.fileExists=path=>proposed.has(resolve(path).toLowerCase())||exists(path);
const program=ts.createProgram({rootNames:[...parsed.fileNames,resolve('packages/editor-ui/src/rich-document-validation.ts')],options:parsed.options,host}),diagnostics=ts.getPreEmitDiagnostics(program);
if(diagnostics.length){console.log(ts.formatDiagnostics(diagnostics,{getCanonicalFileName:path=>path,getCurrentDirectory:()=>process.cwd(),getNewLine:()=> '\n'}));process.exitCode=1;}else console.log('Exact proposed production and contracts: semantic TypeScript PASS; no production file written.');
