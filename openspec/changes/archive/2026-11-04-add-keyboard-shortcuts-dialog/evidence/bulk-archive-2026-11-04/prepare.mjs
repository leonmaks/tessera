import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
const home = 'openspec/changes/add-keyboard-shortcuts-dialog/evidence/bulk-archive-2026-11-04';
const hash = p => createHash('sha256').update(fs.readFileSync(p)).digest('hex');
async function cli(args) {
  return await new Promise((resolve, reject) => {
    const p = spawn(process.execPath, ['node_modules/@fission-ai/openspec/bin/openspec.js', ...args]);
    let out = '', err = '';
    p.stdout.on('data', b => out += b); p.stderr.on('data', b => err += b);
    p.on('close', code => { try { if (code) throw Error(err + out); resolve(JSON.parse(out)); } catch(e) { reject(e); } });
  });
}
const list = await cli(['list', '--json']);
if (!list.root) throw Error('Missing project root');
const selected = list.changes.filter(c => c.totalTasks > 0 && c.totalTasks === c.completedTasks).sort((a,b) => a.lastModified.localeCompare(b.lastModified));
const inputs = [];
for (let i=0; i<selected.length; i+=4) {
  inputs.push(...await Promise.all(selected.slice(i,i+4).map(async c => {
    const status = await cli(['status','--change',c.name,'--json']);
    if (status.artifacts.some(a => !['done','skipped'].includes(a.status))) throw Error('Incomplete artifact '+c.name);
    const target = `openspec/changes/archive/2026-11-04-${c.name}`;
    if (fs.existsSync(target)) throw Error('Target exists '+target);
    const instructions = status.artifactPaths.specs?.existingOutputPaths?.length ? await cli(['instructions','specs','--change',c.name,'--json']) : null;
    return {c,status,instructions,target};
  })));
}
fs.writeFileSync(home+'/inputs.json', JSON.stringify(inputs,null,2)+'\n');
const moved = {}, preserved = {};
for (const {status,target} of inputs) {
  for (const f of fs.readdirSync(status.changeRoot,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())) {
    const p = path.join(f.parentPath,f.name); const rel = path.relative(status.changeRoot,p).replaceAll('\\','/');
    moved[path.relative('.',p).replaceAll('\\','/')] = {destination:target+'/'+rel,sha256:hash(p)};
  }
}
for (const dir of ['apps','packages','tests','scripts']) for (const f of fs.readdirSync(dir,{recursive:true,withFileTypes:true}).filter(f=>f.isFile())) {
  const p=path.join(f.parentPath,f.name); if (!p.includes('node_modules')) preserved[p.replaceAll('\\','/')]=hash(p);
}
for(const p of ['package.json','pnpm-lock.yaml','upstream/baseline.json','openspec/changes/add-keyboard-shortcuts-dialog/tasks.md']) preserved[p]=hash(p);
fs.writeFileSync(home+'/relocation-manifest.json',JSON.stringify({moved,preserved},null,2)+'\n');
fs.copyFileSync('docs/phase-control/CURRENT_PHASE.md',home+'/control-before.md');
fs.copyFileSync('openspec/changes/add-keyboard-shortcuts-dialog/evidence/pre-implementation-gate.json',home+'/historical-active-pre.json');
const excluded = {
 'add-lazy-antd-meeting-time-picker':'Ant-specific implementation replaced by replace-antd-meeting-time-picker; surviving capture contracts specified by first-party requirements.',
 'set-default-system-font-stack':'Replaced by refine-journal-appearance-and-sidebar-toggle: bundled Inter only.'
};
const drafts = new Map(), resolutions=[];
function parse(text) {
 const rx=/^### Requirement: (.+)$/gm; const matches=[...text.matchAll(rx)];
 return matches.map((m,i)=>({name:m[1].trim(),block:text.slice(m.index,matches[i+1]?.index??text.length).replace(/^## (?:ADDED|MODIFIED|REMOVED|RENAMED) Requirements\s*$/gm,'').trim(),index:m.index}));
}
for (const {c,status} of inputs) for (const delta of status.artifactPaths.specs?.existingOutputPaths??[]) {
 const cap=path.relative(path.join(status.changeRoot,'specs'),delta).replaceAll('\\','/'); const main='openspec/specs/'+cap;
 if (excluded[c.name]) {resolutions.push({change:c.name,delta,action:'excluded',reason:excluded[c.name]});continue;}
 if (!drafts.has(main)) {
  const original=fs.existsSync(main)?fs.readFileSync(main,'utf8').replaceAll('\r\n','\n'):null;
  drafts.set(main,{original,preamble:original?original.slice(0,original.indexOf('### Requirement:')).trimEnd():`# ${cap.slice(0,-8).replace(/\/$/,'')} Specification\n\n## Purpose\n\nDefine semantic journal block classification, typed metadata and atomic lifecycle behavior through validated worker commands.\n\n## Requirements`,requirements:original?parse(original):[]});
 }
 const d=drafts.get(main), text=fs.readFileSync(delta,'utf8').replaceAll('\r\n','\n');
 for(const req of parse(text)) {
  const op=[...text.slice(0,req.index).matchAll(/^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements/gm)].at(-1)?.[1];
  const idx=d.requirements.findIndex(r=>r.name===req.name);
  if(op==='REMOVED'){if(idx>=0)d.requirements.splice(idx,1);resolutions.push({change:c.name,main,requirement:req.name,action:'removed'});continue;}
  if(op==='RENAMED')throw Error('Manual rename required');
  if(c.name==='retain-journal-block-height-and-inline-disclosure'&&req.name==='Journal bottom edge remains rounded and operable'){resolutions.push({change:c.name,main,requirement:req.name,action:'excluded',reason:'Square upper brush and sage edge supersede rounded blue visual; surviving interactions in later sizing requirements.'});continue;}
  if(op==='MODIFIED'&&idx<0)throw Error('Missing modified requirement '+req.name);
  if(idx<0)d.requirements.push(req);else{
   const old=d.requirements[idx]; const names=new Set([...req.block.matchAll(/^#### Scenario: (.+)$/gm)].map(m=>m[1].trim()));
   const oldScenarios=[...old.block.matchAll(/^#### Scenario: (.+)$/gm)];
   for(let i=0;i<oldScenarios.length;i++)if(!names.has(oldScenarios[i][1].trim()))req.block+='\n\n'+old.block.slice(oldScenarios[i].index,oldScenarios[i+1]?.index??old.block.length).trim();
   d.requirements[idx]=req;
  }
  resolutions.push({change:c.name,main,requirement:req.name,action:op.toLowerCase()});
 }
}
const precedence=`\n\nThe completed operator decisions below apply cumulatively. For canonical journal-day basic blocks, later decisions supersede only the earlier presentation details named here; ordinary pages and event fields retain their explicitly scoped contracts. Historical scenarios for superseded presentations are interpreted within this scope, not as additional simultaneous UI modes.\n\n| Earlier detail | Implemented replacement |\n|---|---|\n| Default full-view individual folding, three-state line/preview/full journal cycling | Journal automatic/fixed sizing modes, with temporary full disclosure |\n| Journal selection/gutter/drag affordances | Unit Card interaction surface without journal selection or drag |\n| Rounded corners, blue edge and fixed-height editing defaults | Square upper brush, sage interaction accent and automatic/fixed height contracts |\n| Descendant triangle in the content row or preceding gutter | Footer left-side triangle, aligned to its guide centerline |\n| System font fallback list | Locally bundled Inter only |\n| Ant-specific time components and dependencies | Lazy first-party React/native controls without Ant/rc-picker/Day.js |\n| Rejection of an end time before a start time | Typed overnight meeting range semantics |\n| Empty-hour/minute initialization | Visible-list initialization and minute-first default-hour rules |\n| Implicit creation/nesting keyboard aliases | Explicit block actions and exact physical Alt-arrow movement |\n`;
for (const [main,d] of drafts) {
 const body=d.preamble+(main.endsWith('/editor-ui/spec.md')?precedence:'')+'\n\n'+d.requirements.map(r=>r.block).join('\n\n')+'\n';
 const output=home+'/drafts/'+main;fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,body);
}
fs.writeFileSync(home+'/sync-resolution.json',JSON.stringify(resolutions,null,2)+'\n');
let control=fs.readFileSync(home+'/control-before.md','utf8');
control+='\n# Operator-authorized administrative archive, reviewed separately; production scope unchanged.\n';
for(const {c,target} of inputs) control+=`- openspec/changes/${c.name}/**\n- ${target}/**\n`;
for(const main of drafts.keys())control+='- '+main+'\n';
fs.writeFileSync(home+'/control-proposed.md',control);
console.log(JSON.stringify({changes:inputs.length,movedFiles:Object.keys(moved).length,preservedFiles:Object.keys(preserved).length,drafts:[...drafts.keys()],exclusions:resolutions.filter(r=>r.action==='excluded')},null,2));
