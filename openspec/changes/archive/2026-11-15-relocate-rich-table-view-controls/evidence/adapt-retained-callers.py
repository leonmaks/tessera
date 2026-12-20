# coding: cp1251
from pathlib import Path
base='page.locator(`[data-table-owner-block="${id}"]`)'
for f in ['automatic-save-conflict','rts216-identity-restoration','table-view-coordinate-options']:
 p=Path('tests/unit/'+f+'.test.ts');s=p.read_text(encoding='utf-8')
 s=s.replace("host.getByRole('group',{name:'Личный вид таблицы 1',exact:true})",base)
 s=s.replace("await panel.locator('summary').click();", "await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');")
 if f=='rts216-identity-restoration':
  s=s.replace("await panel.getByLabel('Столбец фильтра 1'", "await panel.getByRole('button',{name:'Фильтры',exact:true}).click();await panel.getByLabel('Столбец фильтра 1'",1)
  s=s.replace("await panel.getByRole('button',{name:'Очистить фильтры',exact:true}).click();", "await panel.locator('[data-table-view-trigger]').press('Enter');await panel.getByRole('button',{name:'Очистить фильтры',exact:true}).click();")
  s=s.replace("await restored.locator('summary').click();", "await restored.locator('[data-table-view-trigger]').press('Enter');await restored.getByRole('button',{name:'Фильтры',exact:true}).click();")
 if f=='table-view-coordinate-options':
  s=s.replace("const choices=(name:string)=>panel.getByLabel(name,{exact:true}).locator('option').evaluateAll(options=>options.map(option=>option.getAttribute('value')));", "const choices=async(name:string)=>{if(!await panel.getByRole('dialog').count()){await editor.locator('td p').first().hover();await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');}await panel.getByRole('button',{name:name==='Столбец сортировки'?'Сортировка':name==='Столбец фильтра 1'?'Фильтры':'Видимость',exact:true}).click();return panel.getByLabel(name,{exact:true}).locator('option').evaluateAll(options=>options.map(option=>option.getAttribute('value')));};")
  s=s.replace("await panel.getByRole('button',{name:'Сортировать по возрастанию'", "await panel.getByRole('button',{name:'Сортировка',exact:true}).click();await panel.getByRole('button',{name:'Сортировать по возрастанию'")
 p.write_text(s,encoding='utf-8')
p=Path('tests/desktop/rich-block-table-views.spec.ts');s=p.read_text(encoding='utf-8')
s=s.replace("page.getByRole('group',{name:'Личный вид таблицы 1',exact:true})",base)
s=s.replace("await panel.locator('summary').click();", "await panel.locator('[data-table-view-trigger]').focus();await panel.locator('[data-table-view-trigger]').press('Enter');")
s=s.replace("const before=await d.snapshot();await panel.getByLabel('Скрыть столбец'", "const before=await d.snapshot();await panel.getByRole('button',{name:'Видимость',exact:true}).click();await panel.getByLabel('Скрыть столбец'")
s=s.replace("await panel.getByRole('button',{name:'Закрепить шапку сверху'", "await panel.getByRole('button',{name:'Закрепление',exact:true}).click();await panel.getByRole('button',{name:'Закрепить шапку сверху'")
s=s.replace("await panel.getByLabel('Столбец сортировки'", "await panel.getByRole('button',{name:'Сортировка',exact:true}).click();await panel.getByLabel('Столбец сортировки'")
p.write_text(s,encoding='utf-8')
