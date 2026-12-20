import{chromium,type Page}from'@playwright/test';
import{writeFileSync,appendFileSync,existsSync}from'node:fs';import{join}from'node:path';
const root=process.env.RTS216_CAPTURE_ROOT;if(!root||!existsSync(root))throw Error('Missing exclusive DOM capture root');let ordinal=0,recordCount=0,errorCount=0,errorOverflow=false;
async function capture(page:Page,phase:string){
 if(++recordCount>32)throw Error('DOM capture record bound exceeded');
 const value=await page.evaluate(()=>({url:location.href,main:document.querySelector('main')?.outerHTML,editorCount:document.querySelectorAll('.rich-block[contenteditable=true]').length,readerCount:document.querySelectorAll('.rich-readonly').length,logs:Array.from(document.querySelectorAll('[role=log],[role=alert]'),node=>({role:node.getAttribute('role'),text:node.textContent})),fields:Array.from(document.querySelectorAll('[data-rich-table-view-controls] input,[data-rich-table-view-controls] select'),node=>({name:node.getAttribute('aria-label'),value:(node as HTMLInputElement|HTMLSelectElement).value})),rows:Array.from(document.querySelectorAll('[data-testid=block-row] tr'),node=>({text:node.textContent,visible:node.getClientRects().length>0,surface:node.closest('.rich-readonly')?'reader':node.closest('[contenteditable=true]')?'editor':'other'})),active:document.activeElement?.outerHTML}));
 const text=JSON.stringify({at:new Date().toISOString(),phase,...value});if(text.length>256000)throw Error('DOM snapshot size bound exceeded');writeFileSync(join(root,`${String(recordCount).padStart(2,'0')}-${phase}.json`),text+'\n',{flag:'wx'});
}
const launch=chromium.launch.bind(chromium);
chromium.launch=async options=>{
 const browser=await launch(options),newContext=browser.newContext.bind(browser);
 browser.newContext=async options=>{
  const context=await newContext(options),newPage=context.newPage.bind(context),close=context.close.bind(context),contextId=++ordinal;
  context.newPage=async()=>{
   const page=await newPage(),frame=page.mainFrame(),press=frame.press.bind(frame),click=frame.click.bind(frame);
   page.on('pageerror',error=>{if(++errorCount<=32)appendFileSync(join(root,'browser-errors.jsonl'),JSON.stringify({contextId,error:String(error).slice(0,4096)})+'\n');else if(!errorOverflow){errorOverflow=true;writeFileSync(join(root,'browser-errors-overflow.json'),JSON.stringify({status:'INCOMPLETE',countAtOverflow:errorCount})+'\n',{flag:'wx'});}});
   frame.press=async(selector,key,options)=>{if(key==='Control+Enter')await capture(page,`context${contextId}-before-commit`);try{return await press(selector,key,options);}finally{if(key==='Control+Enter')await capture(page,`context${contextId}-after-commit`);}};
   frame.click=async(selector,options)=>{const target=selector.includes('Очистить фильтры');if(target)await capture(page,`context${contextId}-before-clear`);try{return await click(selector,options);}finally{if(target)await capture(page,`context${contextId}-after-clear`);}};return page;
  };
  context.close=async options=>{try{if(errorOverflow)throw Error("Browser error capture overflow; observation incomplete");for(const page of context.pages())if(!page.isClosed())await capture(page,`context${contextId}-closing`);}finally{await close(options);}};return context;
 };return browser;
};
