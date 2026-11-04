import {blockActionState} from '../../../../apps/web/src/block-actions.js';
const blocks=Array.from({length:800},(_,i)=>({uuid:String(i),parent:'page'+i%20,page:'page'+i%20,order:String(i).padStart(8,'0')}));
const start=performance.now();for(const block of blocks)blockActionState(blocks,block.uuid,block.parent);console.log(JSON.stringify({blocks:blocks.length,views:20,milliseconds:Math.round(performance.now()-start)}));
