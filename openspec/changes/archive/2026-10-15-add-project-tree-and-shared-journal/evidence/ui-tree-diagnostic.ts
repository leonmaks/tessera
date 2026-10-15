import {openProjectJournalBdd,closeProjectJournalBdd} from '../../../../tests/support/project-journal-ui.js';
const h=await openProjectJournalBdd();const p=await h.driver.project('P');const q=await h.driver.project('Q','initiative',p);
for(let i=0;i<36;i++){await h.driver.project(`Tree ${i}`,'project',p);await h.driver.capture('meeting',[p],`Row ${i}`);}
await h.driver.go(`/projects/${p}/journal`);const expand=h.page.getByRole('button',{name:'Развернуть P',exact:true});console.log('initial expand count',await expand.count());if(await expand.count())await expand.click();
try{await h.page.locator(`.project-tree [data-project="${q}"]`).waitFor({state:'visible',timeout:5000});}catch(error){console.log(String(error));}
console.log(await h.page.evaluate(()=>({tree:document.querySelector('.project-tree')?.outerHTML,prefs:localStorage.getItem('tessera.project-journal-view.v1'),errors:[...document.querySelectorAll('[role=alert]')].map(n=>n.textContent)})));
await h.close();await closeProjectJournalBdd();
