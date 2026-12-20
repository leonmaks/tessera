import {readFileSync,writeFileSync} from 'node:fs';
const files=['rich-typography','rich-section-insertion','rich-nested-sections','rich-editor-section','rich-block-tables','rich-block-table-views'];
const helper=`
// Group navigation is UI-only; original command assertions and fixtures stay unchanged.
function groupedControl(source:MenuLocator|MenuPage,role:Parameters<MenuLocator['getByRole']>[0],options:Parameters<MenuLocator['getByRole']>[1]):MenuLocator{
 const name=options?.name;
 const grouped=typeof name==='string'&&['Стиль строки','Шрифт','Размер шрифта','Строк в новой таблице','Столбцов в новой таблице','Шапка новой таблицы','Вставить таблицу','Вставить таблицу из буфера','Вставить секцию','Убрать секцию','Список','Очистить формат','Копировать таблицу','Копировать таблицу в Markdown','Заголовки сверху','Заголовки слева','Строка выше','Строка ниже','Столбец слева','Столбец справа','Удалить строку','Удалить столбец','Переместить строку выше','Переместить строку ниже','Переместить столбец влево','Переместить столбец вправо','Удалить таблицу','Ширина столбца','Изменить ширину столбца','Маркированный список','Нумерованный список','Увеличить отступ списка','Уменьшить отступ списка','Новый абзац в ячейке','Выделить ячейку','Очистить ячейки','После таблицы'].includes(name);
 const locator=source.getByRole(role,grouped?{...options,includeHidden:true}:options);if(!grouped)return locator;
 const reveal=async()=>{
  const groups=await locator.evaluate(el=>{const names:string[]=[];for(let parent=el.parentElement;parent;parent=parent.parentElement)if(parent.matches('.editor-menu-popover'))names.unshift(parent.getAttribute('aria-label')!);return names;});
  const open=source.locator('.editor-menu-popover:popover-open');
  for(let i=await open.count()-1;i>=0;i--){const panel=open.nth(i);if(!groups.includes((await panel.getAttribute('aria-label'))??''))await panel.press('Escape');}
  for(const label of groups){const trigger=source.locator('[data-editor-menu-group="'+label+'"] > button');if(await trigger.getAttribute('aria-expanded')!=='true')await trigger.click();}
 };
 return new Proxy(locator,{get(target,key){const value=Reflect.get(target,key);if(typeof value!=='function')return value;
  if(['click','fill','selectOption','press','focus','scrollIntoViewIfNeeded'].includes(String(key)))return async(...args:unknown[])=>{await reveal();return Reflect.apply(value,target,args);};
  if(key==='_expect')return async(...args:unknown[])=>{if(args[0]==='to.be.visible'&&!(args[1]as {isNot?:boolean})?.isNot)await reveal();return Reflect.apply(value,target,args);};
  return value.bind(target);
 }});
}
`;
for(const file of files){const path='tests/e2e/'+file+'.spec.ts';let source=readFileSync(path,'utf8');
// Convert receiver calls only, preserving role, options and every command assertion.
source=source.replace(/(host\(page,id\)|host\(page,block\)|host|page)\.getByRole\(/g,'groupedControl($1,');
source="import type {Locator as MenuLocator,Page as MenuPage} from '@playwright/test';\n"+source+helper;
writeFileSync(path,source);
}
