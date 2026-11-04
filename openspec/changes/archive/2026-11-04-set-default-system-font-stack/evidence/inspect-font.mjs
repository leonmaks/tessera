import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
const e='openspec/changes/set-default-system-font-stack/evidence';
const label=process.argv[2];
if(!['before','after'].includes(label))throw new Error('Specify before or after');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage();
 await page.setContent('<main><h1>Tessera</h1><button>Журнал</button><input value="Поиск"><select><option>Проект</option></select><textarea>Заметка</textarea><div class="basic-block-preview">Одна строка</div><div contenteditable="true"><p>Многострочный текст</p><p>Вторая строка</p></div><code>const code = true;</code></main>');
 await page.addStyleTag({content:readFileSync('apps/web/src/style.css','utf8')});
 const result=await page.evaluate(()=>Object.fromEntries(['html','h1','button','input','select','textarea','.basic-block-preview','[contenteditable]','code'].map(selector=>[selector,getComputedStyle(document.querySelector(selector)).fontFamily])));
 writeFileSync(`${e}/font-${label}.json`,JSON.stringify(result,null,2));console.log(result);
}finally{await browser.close();}
