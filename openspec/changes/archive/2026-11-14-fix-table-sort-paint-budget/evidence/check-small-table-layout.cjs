const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{chromium}=require('@playwright/test');
const output=process.argv[2];assert(output&&!fs.existsSync(output));
const css=fs.readFileSync('apps/web/src/style.css','utf8');
const safety=setTimeout(()=>{console.error('Small layout check deadline');process.exit(1);},60000);safety.unref();
(async()=>{
 let browser;const receipt={kind:'Synthetic DOM rendering-boundary microexperiment, not acceptance',limits:['No graph/editor/PM update/worker/native memory attribution; different history from original app benchmark.','Fixed ABBA and style transitions limit inference; no historical sole-cause claim.','Original performance test, assertions, sample counts,300ms and deadlines remain unchanged.']};
 try{
  browser=await chromium.launch({channel:'msedge',headless:true});const page=await browser.newPage({viewport:{width:1280,height:720}});
  const html=Array.from({length:100},(_,r)=>'<tr>'+Array.from({length:50},(_,c)=>{const tag=r===0||c===0?'th':'td',text=String(100-r).padStart(3,'0')+' b c d e f g h i j';return'<'+tag+'>'+((r*50+c)%10===0?'<ul><li><p>'+text+'</p></li></ul>':'<p>'+text+'</p>')+'</'+tag+'>';}).join('')+'</tr>').join('');
  await page.setContent('<style>'+css+'</style><style id="variant"></style><div class="rich-block"><div class="tableWrapper" data-rich-table-view="true" style="--rich-table-visible-width:5500px"><table><colgroup>'+('<col style="width:110px">'.repeat(50))+'</colgroup><tbody>'+html+'</tbody></table></div></div>');
  await page.evaluate(()=>document.fonts.ready);const metrics=[];
  for(let ordinal=0;ordinal<32;ordinal++){
   const candidate=ordinal%4===1||ordinal%4===2;
   await page.evaluate(async candidate=>{document.querySelector('#variant').textContent=candidate?'.rich-block table{border-collapse:separate!important;border-spacing:0!important;border:solid #ccd5c6!important;border-width:1px 0 0 1px!important}.rich-block th,.rich-block td{border-width:0 1px 1px 0!important}':'';await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));},candidate);
   const m=await page.evaluate(async({ordinal,candidate})=>{
    const table=document.querySelector('table'),rows=table.rows,cells=table.querySelectorAll('td,th'),border=getComputedStyle(table).borderCollapse;
    const a=getComputedStyle(rows[1].cells[1]),b=getComputedStyle(rows[1].cells[2]),right=parseFloat(a.borderRightWidth),left=parseFloat(b.borderLeftWidth),separator=border==='collapse'?Math.max(right,left):right+left;
    const start=performance.now();for(let r=1;r<100;r++)for(let c=0;c<50;c++){const key=(ordinal%2?100-r:r),text=String(key).padStart(3,'0')+' b c d e f g h i j';rows[r].cells[c].querySelector('p').firstChild.nodeValue=text;}
    await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));return{ordinal,candidate,ms:performance.now()-start,cells:cells.length,rows:rows.length,border,spacing:getComputedStyle(table).borderSpacing,separator};
   },{ordinal,candidate});
   assert.equal(m.cells,5000);assert.equal(m.rows,100);assert.equal(m.border,candidate?'separate':'collapse');assert.equal(m.separator,1);assert(Number.isFinite(m.ms)&&m.ms>=0);metrics.push(m);fs.appendFileSync(output+'.progress.jsonl',JSON.stringify(m)+'\n');
  }
  receipt.status='COMPONENT_CHECK_COMPLETE_NOT_ACCEPTANCE';receipt.warmup=8;receipt.measured=24;receipt.metrics=metrics;
 }catch(error){receipt.status='FAIL';receipt.error=String(error);throw error;}
 finally{if(browser){let timer;try{await Promise.race([browser.close(),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Browser close deadline')),10000);})]);}catch(error){receipt.status='FAIL';receipt.closeError=String(error);process.exitCode=1;}finally{clearTimeout(timer);}}clearTimeout(safety);const data=JSON.stringify(receipt,null,2)+'\n';assert(Buffer.byteLength(data)<=1024*1024);fs.writeFileSync(output,data,{flag:'wx'});console.log(JSON.stringify({status:receipt.status,file:output}));}
})().catch(error=>{console.error(error);process.exitCode=1;});
