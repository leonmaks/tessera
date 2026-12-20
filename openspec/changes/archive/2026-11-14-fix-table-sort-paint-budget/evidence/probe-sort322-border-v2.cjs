const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const root=process.argv[2];assert(root);
async function run(mode){
 const browserDocument={style:null,addEventListener(name,fn){assert.equal(name,'DOMContentLoaded');fn();},createElement(name){assert.equal(name,'style');return{};},head:{append(style){browserDocument.style=style;}},getElementById(id){return browserDocument.style?.id===id?browserDocument.style:null;},querySelectorAll(selector){if(selector==='.rich-block td,.rich-block th')return Array(5000).fill({});if(selector==='.rich-block table')return[{}];throw Error('Unexpected selector '+selector);}};
 const browserGlobals={document:browserDocument,window:{tableStage2Metric:{start:100,end:280,done:true}},performance:{timeOrigin:1,measure(){}},getComputedStyle(){const rule=browserDocument.style?.textContent??'';return{borderCollapse:rule.includes('border-collapse:separate!important')?'separate':'collapse',borderSpacing:rule.includes('border-spacing:0!important')?'0px':'2px'};}};
 const output=path.join(root,mode);fs.mkdirSync(output);let measure=0,profiles=0,injections=0,exited;
 const sentinel=Error('native failure'),renderer=new EventEmitter(),session=new EventEmitter();
 renderer.detach=session.detach=async()=>{};
 renderer.send=async command=>{if(mode==='setup-failure')throw Error('setup rejected');if(command==='Profiler.stop'){profiles++;if(mode==='capture-failure')throw Error('capture rejected');return{profile:{startTime:1,endTime:1000,nodes:[{id:1}],samples:[1]}};}return{};};
 session.send=async command=>{if(command==='Tracing.end'){session.emit('Tracing.dataCollected',{value:[{name:'test-trace'}]});session.emit('Tracing.tracingComplete',{dataLossOccurred:false});}return{};};
 class FakeType{async launch(){return{async newBrowserCDPSession(){return session;},async newContext(){return{async newCDPSession(){return renderer;},async newPage(){return{async addInitScript(fn){injections++;assert(fn.toString().includes('border-collapse:separate!important;border-spacing:0!important'));vm.runInNewContext('('+fn.toString()+')()',browserGlobals);},async evaluate(fn,...args){if(fn.toString().includes('performance.measure'))return vm.runInNewContext('('+fn.toString()+')(...args)',{...browserGlobals,args});if(mode==='native-failure')throw sentinel;measure++;return 180;}};},async close(){if(mode==='close-failure')throw sentinel;}};}};}}
 const chromium=new FakeType();function fakeRequire(name){if(name==='node:module')return{createRequire(){const lookup=()=>({chromium,test:{info:()=>({title:mode==='not-target'?'Other test':'performance fixed 100x50 stable row sort click to local paint budget'})}});lookup.resolve=n=>n;return lookup;}};if(name==='node:fs'&&mode==='trace-loss')return{...fs,appendFileSync(file,...args){if(file.endsWith('sort-timeline.jsonl'))throw Error('trace disk failure');return fs.appendFileSync(file,...args);}};return require(name);}fakeRequire.resolve=n=>n;
 const processStub={pid:process.pid,argv:['probe',mode],env:{SORT_PROFILE_OUTPUT:output},stderr:process.stderr,once(event,fn){if(event==='exit')exited=fn;}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'observe-sort322-border-v2.cjs'),'utf8'),{require:fakeRequire,process:processStub,performance,setTimeout,clearTimeout,Buffer});
 const browser=await chromium.launch(),context=await browser.newContext(),page=await context.newPage();
 const originalMetric=()=>{const m=window.tableStage2Metric;return m.end-m.start;};
 if(mode==='native-failure')await assert.rejects(page.evaluate(originalMetric),e=>e===sentinel);
 else for(let i=0;i<120;i++)assert.equal(await page.evaluate(originalMetric),180);
 if(mode==='close-failure')await assert.rejects(context.close(),e=>e===sentinel);else await context.close();
 const next=await browser.newContext();await next.newPage();if(mode==='close-failure')await assert.rejects(next.close(),e=>e===sentinel);else await next.close();
 exited();const dir=fs.readdirSync(output,{withFileTypes:true}).find(d=>d.isDirectory()).name,events=fs.readFileSync(path.join(output,dir,'events.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse),end=events.find(e=>e.event==='capture-end');
 assert.equal(injections,mode==='not-target'?0:1);if(mode==='not-target'){assert.equal(profiles,0);assert(!events.some(e=>e.event==='ready'));}else if(mode==='setup-failure'){assert(events.some(e=>e.event==='setup-incomplete'));assert.equal(profiles,0);}else assert.equal(profiles,1);
 if(mode==='capture-failure')assert(end.outcomes.some(o=>o.status==='rejected'));
 if(mode==='trace-loss'){assert.equal(end.traceDropped,1);assert(events.at(-1).dropped>0);}
 if(mode==='complete'){assert.equal(end.measurements,120);for(const m of events.filter(e=>e.event==='sort-measurement')){assert.equal(m.counterfactual,'.rich-block table{border-collapse:separate!important;border-spacing:0!important}');assert.equal(m.cells,5000);assert.deepEqual(m.borders,['separate']);assert.deepEqual(m.spacing,['0px']);}assert.equal(events.filter(e=>e.event==='sort-measurement').length,120);assert.equal(end.traceDropped,0);assert.equal(events.at(-1).dropped,0);}
 return mode;
}
(async()=>{const modes=[];for(const mode of ['complete','native-failure','close-failure','setup-failure','capture-failure','trace-loss','not-target'])modes.push(await run(mode));console.log(JSON.stringify({status:'PASS',browserExecuted:false,modes}));})().catch(error=>{console.error(error);process.exitCode=1;});
