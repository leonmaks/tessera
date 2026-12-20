import {readFileSync,writeFileSync} from 'node:fs';
const path='tests/e2e/rich-block-tables.spec.ts';let source=readFileSync(path,'utf8');
const rows="groupedControl(host,'spinbutton',{name:'Строк в новой таблице',exact:true})";
source=source.replace(`await page.keyboard.press('Alt+F10');await expect(${rows}).toBeFocused();for`, `await insertionByKeyboard(page,host);await expect(${rows}).toBeFocused();await cellsByKeyboard(page,host);for`);
source=source.replace("await page.keyboard.press('Alt+F10');const first=", "await insertionByKeyboard(page,host);const first=");
source=source.replace("await expect(first).toBeFocused();for", "await expect(first).toBeFocused();await cellsByKeyboard(page,host);for");
source+=`
// Keep the original keyboard-only focus/revision assertions through the grouped layout.
async function insertionByKeyboard(page:Page,host:ReturnType<Page['locator']>){
 await page.keyboard.press('Alt+F10');await expect(host.getByRole('button',{name:'Таблица',exact:true})).toBeFocused();
 await page.keyboard.press('Escape');await page.keyboard.press('Shift+Tab');await expect(host.getByRole('button',{name:'Вставка',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');await page.keyboard.press('Tab');
}
async function cellsByKeyboard(page:Page,host:ReturnType<Page['locator']>){
 await page.keyboard.press('Escape');await page.keyboard.press('Tab');await expect(host.getByRole('button',{name:'Таблица',exact:true})).toBeFocused();
 await page.keyboard.press('Enter');for(let i=0;i<3;i++)await page.keyboard.press('Tab');await expect(host.getByRole('button',{name:'Ячейки',exact:true})).toBeFocused();await page.keyboard.press('Enter');
}
`;
writeFileSync(path,source);
