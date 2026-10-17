import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
const e='openspec/changes/apply-upper-brush-block-hover/evidence/';
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
const preserved=JSON.parse(readFileSync(e+'preserved.json','utf8')).files;
const drift=Object.entries(preserved).filter(([p,h])=>!existsSync(p)||hash(p)!==h).map(([p])=>p);
const pre=JSON.parse(readFileSync(e+'pre-implementation-gate.json','utf8'));
const preDrift=Object.entries(pre.reviewedArtifacts).filter(([p,h])=>!existsSync(p)||hash(p)!==h).map(([p])=>p);
const replacements=[
 ['border-bottom:1px solid transparent;border-radius:5px;background:transparent;min-width:0','border-bottom:1px solid transparent;border-radius:0;background:transparent;min-width:0'],
 ['.basic-block-row:hover>.rich-block-wrap{background:#eef3fa}','.basic-block-row:hover>.rich-block-wrap{background:radial-gradient(ellipse 110% 210px at 100% 0%,rgb(113 157 204 / 10%) 0%,rgb(113 157 204 / 4.8%) 42%,transparent 90%)}'],
 ['overflow:hidden;max-width:100%;border-radius:5px;padding-right:18px','overflow:hidden;max-width:100%;border-radius:0;padding-right:18px'],
 [".basic-resize-edge::after{content:'';position:absolute;left:5px;right:5px;bottom:3px;height:1px;border-radius:2px", ".basic-resize-edge::after{content:'';position:absolute;left:0;right:0;bottom:3px;height:1px;border-radius:0"]
];
let expected=readFileSync(e+'baseline/apps/web/src/style.css','utf8');
for(const [oldText,newText] of replacements){if(expected.split(oldText).length!==2)throw new Error('Expected unique frozen CSS target');expected=expected.replace(oldText,newText);}
const exactFourCssReplacements=expected===readFileSync('apps/web/src/style.css','utf8');
const before=JSON.parse(readFileSync(e+'brush-before.json','utf8'));
const after=JSON.parse(readFileSync(e+'brush-after.json','utf8'));
const visual=after.map((a,i)=>({lines:a.lines,geometryStable:a.idle.width===a.hover.width&&a.idle.height===a.hover.height&&a.idle.width===before[i].idle.width&&a.idle.height===before[i].idle.height,idleClear:a.idle.background==='none',hoverUpperBrush:a.hover.background.startsWith('radial-gradient(110% 210px at 100% 0%, rgba(113, 157, 204, 0.1)'),square:a.hover.corners.every(c=>c==='0px'),fullWidthRule:a.hover.edge.left==='0px'&&a.hover.edge.right==='0px'&&a.hover.edge.radius==='0px'}));
const result={reviewSession:'/root/brush_post',reviewerModel:'GPT-6 (Codex, fresh read-only frontier model family; exact serving model ID unavailable)',date:new Date().toISOString(),preservedCount:Object.keys(preserved).length,drift,preDrift,exactFourCssReplacements,visual,status:!drift.length&&!preDrift.length&&exactFourCssReplacements&&visual.every(v=>v.geometryStable&&v.idleClear&&v.hoverUpperBrush&&v.square&&v.fullWidthRule)?'PASS':'FAIL'};
writeFileSync(e+'post-review-integrity.json',JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(result,null,2));
if(result.status!=='PASS')process.exitCode=1;
