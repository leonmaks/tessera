export function csvFields(line){
 const fields=[];let value='',quoted=false,closed=false;
 for(let i=0;i<line.length;i++){const c=line[i];if(quoted){if(c==='"'){if(line[i+1]==='"'){value+='"';i++;}else{quoted=false;closed=true;}}else value+=c;}
 else if(c===','){fields.push(value);value='';closed=false;}else if(c==='"'&&!value&&!closed)quoted=true;else{if(closed)throw Error('Invalid CSV after quote');value+=c;}}
 if(quoted)throw Error('Unclosed CSV quote');fields.push(value);return fields;
}
export function exactUsnRecords(text){
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(x=>x.trim()),normalize=x=>x.trim().toLowerCase().replace(/\s+/g,'');
 let header,index,first=-1;
 for(let i=0;i<Math.min(20,lines.length);i++){const fields=csvFields(lines[i]),names=fields.map(normalize),indices=names.map((x,j)=>x==='filename'?j:-1).filter(x=>x>=0);if(indices.length===1&&names.includes('usn')&&new Set(names).size===names.length){header=fields;index=indices[0];first=i;break;}}
 if(!header)throw Error('Unknown USN CSV filename column');
 const allowed=new Set(['editor-e2e-1794649002640.sqlite','editor-e2e-1794649002640.sqlite-journal']),records=[];
 for(const line of lines.slice(first+1)){const fields=csvFields(line);if(fields.length!==header.length)throw Error('USN CSV column mismatch');if(allowed.has(fields[index]))records.push(Object.fromEntries(header.map((key,i)=>[key,fields[i]])));}
 return{header,records};
}
