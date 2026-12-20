import fs from 'node:fs';
const base='openspec/changes/fix-table-sort-paint-budget/evidence/';
const read=name=>fs.readFileSync(base+name,'utf8');
const save=(name,text)=>fs.writeFileSync(base+name,text,{flag:'wx'});
const replace=(text,before,after)=>{if(!text.includes(before))throw Error('Missing source anchor: '+before);return text.replace(before,after);};
let observer=read('observe-sort-v1.cjs');
observer=replace(observer,"log('tracing-complete',data)","log('tracing-complete',{...data,traceBytes,traceDropped})");
observer=replace(observer,'renderer=await context.newCDPSession(page);',`await page.addInitScript(()=>{
   document.addEventListener('DOMContentLoaded',()=>{
    const style=document.createElement('style');style.id='sort-isolation-counterfactual';
    style.textContent='.rich-block tr{isolation:auto!important}';document.head.append(style);
   },{once:true});
  });
  renderer=await context.newCDPSession(page);`);
observer=replace(observer,'timeOrigin:performance.timeOrigin,done:m.done};','timeOrigin:performance.timeOrigin,done:m.done,counterfactual:document.getElementById(\'sort-isolation-counterfactual\')?.textContent,cells:document.querySelectorAll(\'.rich-block td,.rich-block th\').length,rowIsolation:[...new Set(Array.from(document.querySelectorAll(\'.rich-block tr\'),row=>getComputedStyle(row).isolation))]};');
save('observe-isolation-v1.cjs',observer);
let probe=read('probe-sort-v1.cjs');
probe=replace(probe,"'observe-sort-v1.cjs'","'observe-isolation-v1.cjs'");
probe=replace(probe,'async evaluate(fn,...args)',`async addInitScript(fn){
 const styles=[];fn=vm.runInNewContext('('+fn.toString()+')',{document:{addEventListener(_event,callback){callback();},createElement(){return{};},head:{append(style){styles.push(style);}}}});fn();
 assert.equal(styles.length,1);assert.equal(styles[0].textContent,'.rich-block tr{isolation:auto!important}');
 },async evaluate(fn,...args)`);
save('probe-isolation-v1.cjs',probe);
let check=read('check-profile-v1.cjs');
check=replace(check,"measurements.every(m=>m.done&&", "measurements.every(m=>m.counterfactual==='.rich-block tr{isolation:auto!important}'&&m.cells===5000&&JSON.stringify(m.rowIsolation)==='[\"auto\"]'&&m.done&&");
check=replace(check,'traceComplete?.dataLossOccurred===false','traceComplete?.dataLossOccurred===false&&traceComplete?.traceDropped===0&&traceComplete?.traceBytes===fs.statSync(base+\'/sort-timeline.jsonl\').size');
save('check-isolation-v1.cjs',check);
let launcher=read('run-profile-v2.ps1');
launcher=replace(launcher,"'profile-v2'","'isolation-v1'");
launcher=replace(launcher,"'One instrumented original benchmark; no acceptance'","'Counterfactual CSS isolation only; original benchmark assertions; no acceptance'");
launcher=replace(launcher,"'probe-sort-v1.cjs'","'probe-isolation-v1.cjs'");
launcher=replace(launcher,"'observe-sort-v1.cjs'","'observe-isolation-v1.cjs'");
launcher=replace(launcher,"'check-profile-v1.cjs'","'check-isolation-v1.cjs'");
save('run-isolation-v1.ps1',launcher);
console.log('Created four counterfactual-only diagnostic files; no browser execution.');
