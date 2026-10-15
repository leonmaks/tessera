import { openProjectJournalBdd, closeProjectJournalBdd, holdRequest } from '../../../../tests/support/project-journal-ui.js';
const h=await openProjectJournalBdd();await h.driver.go('/journal');
const gate=await holdRequest(h.page,p=>p.kind==='workspace.command'&&JSON.stringify(p.command).includes('event.create'));
h.page.on('console',message=>console.log('EARLY',message.text()));
const c=await h.driver.quick('note');
await h.page.evaluate('window.__name = (f) => f');
await c.editor.evaluate(node=>{const view=(node as unknown as {pmViewDesc:{view:{state:{selection:{anchor:number;head:number}},dispatch:Function,updateState:Function}}}).pmViewDesc.view;const state=()=>({dom:getSelection()?.anchorOffset,pm:view.state.selection.anchor});for(const event of ['keydown','keyup','selectionchange'])document.addEventListener(event,e=>console.log('TRACE',event,(e as KeyboardEvent).key,JSON.stringify(state())),true);const dispatch=view.dispatch.bind(view);view.dispatch=(tr:unknown)=>{console.log('DISPATCH',JSON.stringify(state()),new Error().stack);dispatch(tr);console.log('AFTER',JSON.stringify(state()));};});
await c.editor.fill('Alpha beta');
h.page.on('console',message=>console.log('BROWSER',message.text()));
await h.page.evaluate(()=>{window.addEventListener('keydown',e=>console.log('KEY',e.key,e.defaultPrevented,getSelection()?.anchorOffset));window.addEventListener('keyup',e=>console.log('UP',e.key,e.defaultPrevented,getSelection()?.anchorOffset));});

async function read(label:string){console.log(label,await c.editor.evaluate(node=>({html:node.innerHTML,caret:getSelection()?.anchorOffset,pm:(node as unknown as {pmViewDesc:{view:{state:{selection:{anchor:number;head:number}}}}}).pmViewDesc.view.state.selection.anchor,anchor:getSelection()?.anchorNode?.textContent,box:node.getBoundingClientRect().toJSON(),scroll:document.querySelector('main')?.scrollTop,focused:document.activeElement===node})));}
try { await read('filled'); await c.editor.press('Home');await read('Home');await c.editor.press('ArrowRight');await read('Right1');await c.editor.press('ArrowRight');await read('Right2');await c.editor.pressSequentially('!');await read('typed');gate.release();await h.driver.readyEvent(c.body,'Al!pha beta'); }finally{await gate.dispose();await h.close();await closeProjectJournalBdd();}
