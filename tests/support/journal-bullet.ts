import {expect,type Locator} from '@playwright/test';

export async function openJournalMenu(row:Locator) {
  const menu=row.getByRole('menu',{name:'Действия блока',exact:true});
  if(!await menu.isVisible())await row.locator('.journal-bullet').click({button:'right'});
  await expect(menu).toBeVisible();
}
