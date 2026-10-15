import { openProjectJournalBdd, closeProjectJournalBdd, holdRequest } from '../../../../tests/support/project-journal-ui.js';
const h=await openProjectJournalBdd();await h.driver.go('/journal');
const gate=await holdRequest(h.page,p=>p.kind==='workspace.command'&&JSON.stringify(p.command).includes('event.create'));
const c=await h.driver.quick('note','Alpha beta');
h.page.on('console',message=>console.log('BROWSER',message.text()));
await h.page.evaluate(()=>{window.addEventListener('keydown',e=>console.log('KEY',e.key,e.defaultPrevented,getSelection()?.anchorOffset));window.addEventListener('keyup',e=>console.log('UP',e.key,e.defaultPrevented,getSelection()?.anchorOffset));});
await h.page.screenshot({path:'openspec/changes/add-project-tree-and-shared-journal/evidence/ui-caret-before.png'});
async function read(label:string){console.log(label,await c.editor.evaluate(node=>({html:node.innerHTML,caret:getSelection()?.anchorOffset,anchor:getSelection()?.anchorNode?.textContent,box:node.getBoundingClientRect().toJSON(),scroll:document.querySelector('main')?.scrollTop,focused:document.activeElement===node})));}
try { await read('filled'); await c.editor.press('Home');await read('Home');await c.editor.press('ArrowRight');await read('Right1');await c.editor.press('ArrowRight');await read('Right2');await c.editor.pressSequentially('!');await read('typed');gate.release();await h.driver.readyEvent(c.body,'Al!pha beta'); }finally{await gate.dispose();await h.close();await closeProjectJournalBdd();}
