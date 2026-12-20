import {chromium} from '@playwright/test';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const root='openspec/changes/rich-editor-row-typography/evidence';mkdirSync(root,{recursive:true});
const font=readFileSync('apps/web/src/assets/fonts/InterVariable.woff2').toString('base64');
const browser=await chromium.launch({channel:'msedge'}),page=await browser.newPage({viewport:{width:600,height:220}}),results=[];
try{for(const rule of ['inherit','normal','1','0']){
 await page.setContent(`<style>@font-face{font-family:Inter;src:url(data:font/woff2;base64,${font})}body{margin:20px}.rich-block{font-family:Inter;font-size:14px;line-height:1.75;caret-color:red;outline:none}p{margin:0}.rich-block br{line-height:${rule}}</style><div class="rich-block" contenteditable="true"><p>Alpha Beta Gamma<br><br>Tail</p></div>`);await page.evaluate(()=>document.fonts.ready);
 for(const target of ['text','empty']){
 await page.evaluate(()=>{const editor=document.querySelector('.rich-block'),p=editor.firstChild;editor.focus();getSelection().setBaseAndExtent(p.firstChild,15,p.firstChild,15);});if(target==='empty')await page.keyboard.press('ArrowDown');
 const metrics=await page.evaluate(()=>{const p=document.querySelector('.rich-block').firstChild,selection=getSelection(),range=selection.getRangeAt(0),style=getComputedStyle(p);return{fontFamily:style.fontFamily,fontSize:style.fontSize,lineHeight:style.lineHeight,anchor:selection.anchorNode.nodeName,offset:selection.anchorOffset,rects:[...range.getClientRects()].map(r=>({x:r.x,y:r.y,width:r.width,height:r.height}))};});
 const path=`${root}/caret-probe-${rule}-${target}.png`;await page.screenshot({path,caret:'initial'});results.push({rule,target,path,...metrics});
 }
}}finally{await browser.close();}
writeFileSync(`${root}/caret-probe.json`,JSON.stringify(results,null,2)+'\n');console.log(JSON.stringify(results));
