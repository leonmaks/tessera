import {chromium} from '@playwright/test';import {readFileSync,writeFileSync} from 'node:fs';
const e='openspec/changes/apply-upper-brush-block-hover/evidence',label=process.argv[2];if(!['before','after'].includes(label))throw new Error('before/after required');
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
 const page=await browser.newPage({viewport:{width:780,height:1500}});
 const blocks=[1,5,30].map((count,i)=>`<section><p class="label">${count} строк</p><div class="block-row basic-block-row"><div class="rich-block-wrap basic-block-view" data-basic-mode="full"><div class="basic-content-slot"><div class="rich-block rich-readonly" id="surface-${i}">${Array.from({length:count},(_,line)=>`<p>${line===0?'Заметки по проекту Tessera':`Строка ${line+1}: материалы и решения встречи.`}</p>`).join('')}</div></div><button type="button" class="basic-resize-edge" aria-label="Изменить высоту блока"></button></div></div></section>`).join('');
 await page.setContent(`<div style="background:#fafbf8;padding:24px;width:100%">${blocks}</div>`);await page.addStyleTag({content:readFileSync('apps/web/src/style.css','utf8')});
 const result=[];
 for(let index=0;index<3;index++){
  const surface=page.locator('#surface-'+index),frame=surface.locator('xpath=../..');
  await page.mouse.move(1,1);const idle=await frame.evaluate(el=>({width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,background:getComputedStyle(el).backgroundImage}));
  await surface.hover({position:{x:40,y:14}});const hover=await frame.evaluate(el=>{const c=getComputedStyle(el),edge=el.querySelector('.basic-resize-edge');return {width:el.getBoundingClientRect().width,height:el.getBoundingClientRect().height,background:c.backgroundImage,corners:[c.borderTopLeftRadius,c.borderTopRightRadius,c.borderBottomLeftRadius,c.borderBottomRightRadius],edge:{left:getComputedStyle(edge,'::after').left,right:getComputedStyle(edge,'::after').right,radius:getComputedStyle(edge,'::after').borderRadius}};});
  await frame.screenshot({path:`${e}/brush-${label}-${index}.png`});
  result.push({lines:[1,5,30][index],idle,hover});
 }
 writeFileSync(`${e}/brush-${label}.json`,JSON.stringify(result,null,2));console.log(result);
 if(label==='after'&&result.some(r=>r.idle.width!==r.hover.width||r.idle.height!==r.hover.height||r.idle.background!=='none'||!r.hover.background.startsWith('radial-gradient')||r.hover.corners.some(c=>c!=='0px')||r.hover.edge.left!=='0px'||r.hover.edge.right!=='0px'||r.hover.edge.radius!=='0px'))throw new Error('Visual inspection failed');
}finally{await browser.close();}
