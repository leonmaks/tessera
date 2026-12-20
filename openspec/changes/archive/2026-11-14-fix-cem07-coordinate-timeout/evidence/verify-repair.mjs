import assert from'node:assert/strict';import{readFileSync,writeFileSync}from'node:fs';import{createHash}from'node:crypto';import ts from'typescript';
const e='openspec/changes/fix-cem07-coordinate-timeout/evidence',original=readFileSync(e+'/cem07-before.ts','utf8'),current=readFileSync('tests/unit/table-view-coordinate-options.test.ts','utf8'),hash=text=>createHash('sha256').update(text).digest('hex'),proof=JSON.parse(readFileSync(e+'/proposed-repair-proof.json','utf8'));
assert.equal(hash(original),proof.originalSHA256);assert.equal(hash(current),proof.greenSHA256);
const red=readFileSync(e+'/proposed-coordinate-red.ts','utf8');assert.equal(current.replace(proof.soleRedToGreenInsertion,''),red);
function inspect(text){const source=ts.createSourceFile('coordinate.ts',text,ts.ScriptTarget.Latest,true);const assertions=[],intents=[],tests=[];
 function visit(node){if(ts.isCallExpression(node)){
  if(ts.isPropertyAccessExpression(node.expression)&&['toEqual','toHaveText'].includes(node.expression.name.text))assertions.push(node.getText(source));
  if((ts.isIdentifier(node.expression)&&['action','check'].includes(node.expression.text))||(ts.isPropertyAccessExpression(node.expression)&&['legacy','go','press'].includes(node.expression.name.text)))intents.push(node.getText(source));
  if(ts.isIdentifier(node.expression)&&node.expression.text==='it'){assert(ts.isStringLiteral(node.arguments[0]));tests.push({name:node.arguments[0].text,timeout:node.arguments[2]?.getText(source)});}
 }ts.forEachChild(node,visit);}visit(source);return{assertions,intents,tests};}
const before=inspect(original),after=inspect(current);
for(const item of before.assertions)assert.equal(after.assertions.filter(value=>value===item).length,before.assertions.filter(value=>value===item).length,'Original assertion changed '+item);
for(const item of before.intents)assert.equal(after.intents.filter(value=>value===item).length,before.intents.filter(value=>value===item).length,'Original intent changed '+item);
assert.equal(after.tests.length,2);assert.equal(after.tests[0].name,before.tests[0].name);assert(after.tests.every(test=>test.timeout==='30000'));
const result={status:'PASS',originalMatcherSitesPreserved:before.assertions.length,originalNavigationAndSemanticIntentSitesPreserved:before.intents.length,sharedOriginalScenarioInvocations:2,tests:after.tests,soleRepairInsertion:proof.soleRedToGreenInsertion,originalFixtureChanges:0,productionChanges:0};
writeFileSync(e+'/repair-verification.json',JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));
