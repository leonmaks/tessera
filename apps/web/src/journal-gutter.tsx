import {useLayoutEffect,useRef} from 'react';
import {connector} from './journal-outline.js';

// Use the measured first line, including an optional formatting toolbar. All
// coordinates belong to the list, so scrolling never invalidates the path.
export function JournalPath({ids}:{ids:readonly string[]}) {
  const ref=useRef<SVGSVGElement>(null);
  const key=ids.join('/');
  useLayoutEffect(()=>{
    const svg=ref.current, list=svg?.parentElement;
    if(!list||!svg)return;
    let tick=0;
    const measure=()=>{
      const bounds=list.getBoundingClientRect();
      const zoom=Number.parseFloat(getComputedStyle(document.documentElement).zoom)||1;
      const rows=list.querySelectorAll<HTMLElement>(':scope > .basic-block-row');
      const points=new Map<string,{x:number;y:number}>();
      const offsets:Array<[HTMLElement,number]>=[];
      for(const row of rows){
        const gutter=row.querySelector<HTMLElement>('.journal-gutter');
        const body=row.querySelector<HTMLElement>('.basic-content-slot .rich-block');
        if(!gutter||!body||!row.dataset.uuid)continue;
        const first=body.firstElementChild??body;
        const line=parseFloat(getComputedStyle(first).lineHeight)||24;
        const rect=body.getBoundingClientRect();
        const y=Math.max(rect.top+parseFloat(getComputedStyle(body).paddingTop)*zoom,
          first.getBoundingClientRect().top)+(line/2)*zoom;
        const offset=(y-(gutter.offsetParent??row).getBoundingClientRect().top)/zoom-12;
        offsets.push([gutter,offset]);
        points.set(row.dataset.uuid,{x:(gutter.getBoundingClientRect().left-bounds.left)/zoom+30,y:(y-bounds.top)/zoom});
      }
      for(const [gutter,offset] of offsets)gutter.style.top=offset+'px';
      const visible=key.split('/').flatMap(id=>points.get(id)??[]);
      const segments=visible.slice(1).map((child,i)=>{
        const parent=visible[i]!;
        return connector(parent.x,parent.y,child.x,child.y);
      });
      while(svg.childElementCount>segments.length)svg.lastElementChild?.remove();
      segments.forEach((value,i)=>{
        const path=svg.children[i]??svg.appendChild(document.createElementNS('http://www.w3.org/2000/svg','path'));
        if(path.getAttribute('d')!==value)path.setAttribute('d',value);
      });
    };
    const schedule=()=>{cancelAnimationFrame(tick);tick=requestAnimationFrame(measure);};
    const resize=new ResizeObserver(schedule);
    const watch=()=>{
      resize.disconnect();
      resize.observe(list);
      list.querySelectorAll('.basic-block-row,.basic-content-slot,.basic-content-slot .rich-block > :first-child').forEach(el=>resize.observe(el));
      schedule();
    };
    const changes=new MutationObserver(records=>{
      if(records.some(r=>!svg.contains(r.target)))watch();
    });
    changes.observe(list,{childList:true,subtree:true});
    const zoomWatcher=new MutationObserver(schedule);
    zoomWatcher.observe(document.documentElement,{attributes:true,attributeFilter:['style','class']});
    watch();measure();
    return ()=>{changes.disconnect();zoomWatcher.disconnect();resize.disconnect();cancelAnimationFrame(tick);};
  },[key]);
  return <svg ref={ref} className="journal-path" aria-hidden="true"/>;
}
