export type TimePart='hour'|'minute';
/** A literal clock part, never a date or a timezone conversion. */
export function timePart(value:string,part:TimePart):number|null {
 const parts=value.split(':');if(parts.length!==2)return null;
 const text=parts[part==='hour'?0:1];if(!text||!/^\d{2}$/.test(text))return null;
 const number=Number(text);return number<(part==='hour'?24:60)?number:null;
}
export function chooseTimePart(value:string,part:TimePart,choice:number):string {
 if(!Number.isInteger(choice)||choice<0||choice>=(part==='hour'?24:60))throw new RangeError('Invalid clock option');
 const hour=part==='hour'?choice:timePart(value,'hour')??9,minute=part==='minute'?choice:timePart(value,'minute')??0;
 return `${String(hour).padStart(2,'0')}:${String(minute).padStart(2,'0')}`;
}
