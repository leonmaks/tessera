const assert=require('node:assert/strict'),{assessNavigation}=require('./assess-original-v7.cjs');
const profile={nodes:[{}],samples:[1],startTime:1,endTime:2};
const events=[{event:'first-navigation-observer-ready'},{event:'goto-start',ordinal:1},{event:'first-profile-saved'},{event:'browser-tracing-complete'},{event:'first-profile-capture-end',traceDropped:0,outcomes:[{status:'fulfilled'},{status:'fulfilled'}]},{event:'goto-observer-return',ordinal:1},{event:'observer-exit',dropped:0}];
assert(assessNavigation(events,profile,true));
assert(!assessNavigation(events.filter(e=>e.event!=='observer-exit'),profile,true));
assert(!assessNavigation(events.map(e=>e.event==='observer-exit'?{...e,dropped:1}:e),profile,true));
assert(!assessNavigation(events.map(e=>e.event==='first-profile-capture-end'?{...e,traceDropped:1}:e),profile,true));
console.log(JSON.stringify({status:'PASS',cases:4,browserExecuted:false}));
