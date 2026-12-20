const previous=require('./check-observation-v5.cjs');
module.exports.assessNavigation=(events,profile,traceExists)=>previous.assessNavigation(events,profile,traceExists)&&events.some(e=>e.event==='observer-exit'&&e.dropped===0)&&!events.some(e=>e.event==='observer-exit'&&e.dropped!==0);
