import {readFileSync,writeFileSync} from 'node:fs';
const files=['rich-typography','rich-section-insertion','rich-nested-sections','rich-editor-section','rich-block-tables','rich-block-table-views'];
const marker='// Group navigation is UI-only;';
let original=readFileSync('tests/e2e/rich-typography.spec.ts','utf8'),helper=original.slice(original.indexOf(marker));
helper=helper.replace('function groupedControl','export function groupedControl');
helper=`import type {Locator as MenuLocator,Page as MenuPage} from '@playwright/test';\n`+helper+`\nexport async function revealEditorMenuGroup(source:MenuLocator|MenuPage,label:string):Promise<void>{const trigger=source.locator('[data-editor-menu-group="'+label+'"] > button');if(await trigger.getAttribute('aria-expanded')!=='true')await trigger.click();}\n`;
writeFileSync('tests/support/editor-menu.ts',helper);
for(const file of files){const path='tests/e2e/'+file+'.spec.ts';let source=readFileSync(path,'utf8');source=source.slice(0,source.indexOf(marker)).replace("import type {Locator as MenuLocator,Page as MenuPage} from '@playwright/test';", "import {groupedControl} from '../support/editor-menu.js';");writeFileSync(path,source);}
const extra=['tests/support/rich-section-insertion.ts','tests/support/rich-nested-sections.ts','tests/e2e/rich-vertical-navigation.spec.ts','tests/desktop/rich-editor-section.spec.ts','tests/desktop/rich-typography.spec.ts','tests/desktop/rich-vertical-navigation.spec.ts'];
for(const path of extra){let source=readFileSync(path,'utf8');source=source.replace(/((?:f\.)?host|page)\.getByRole\(/g,'groupedControl($1,');const imported=path.startsWith('tests/support/')?'./editor-menu.js':'../support/editor-menu.js';source=`import {groupedControl${path.endsWith('support/rich-section-insertion.ts')?',revealEditorMenuGroup':''}} from '${imported}';\n`+source;
if(path.endsWith('support/rich-section-insertion.ts'))source=source.replace('chooseNestedCreation(f:CreationFixture,keyboard=false){','chooseNestedCreation(f:CreationFixture,keyboard=false){await revealEditorMenuGroup(f.host,\'Вставка\');');
writeFileSync(path,source);}
