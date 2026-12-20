import{csvFields}from'./usn-exact-csv.mjs';
const normalize=x=>x.trim().toLowerCase().replace(/\s+/g,'');
const schema=['Usn','File name','File name length','Reason #','Reason','Time stamp','File attributes #','File attributes','File ID','Parent file ID','Source info #','Source info','Security ID','Major version','Minor version','Record length','Number of extents','Remaining extents','Extent','Offset','Length'];
export function validateHeader(header){if(header.map(normalize).join('|')!==schema.map(normalize).join('|'))throw Error('Unrecognized native CSV schema');}
export function versionedFields(header,line){
 validateHeader(header);const fields=csvFields(line);
 if(fields.length<16||fields.length>21)throw Error('Common USN fields missing/extra');
 if(!['2','3'].includes(fields[13])||fields[14]!=='0')throw Error('Unsupported USN record version');
 if(fields.slice(16).some(value=>value!==''))throw Error('Unexpected extent fields for name-bearing USN version');
 while(fields.length<header.length)fields.push('');return fields;
}
