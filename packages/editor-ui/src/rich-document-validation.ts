import type {Node as PMNode} from '@tiptap/pm/model';

// Derived proof only. Weak bases cannot retain a chain of historical documents.
const permutations=new WeakMap<PMNode,WeakRef<PMNode>>();
export function registerTableRowPermutation(before:PMNode,after:PMNode,index:number):boolean{
 if(!Number.isSafeInteger(index)||index<0||index>=before.childCount||before.type.name!=='doc'||after.type.name!=='doc'||!before.sameMarkup(after)||before.childCount!==after.childCount)return false;
 const source=before.child(index),target=after.child(index);
 if(source.type.name!=='table'||target.type!==source.type||!source.sameMarkup(target)||source.childCount!==target.childCount||source.firstChild!==target.firstChild)return false;
 for(let i=0;i<before.childCount;i++)if(i!==index&&before.child(i)!==after.child(i))return false;
 const counts=new Map<PMNode,number>();source.forEach(row=>counts.set(row,(counts.get(row)??0)+1));let valid=true;
 target.forEach(row=>{const remaining=counts.get(row)??0;if(!remaining)valid=false;else counts.set(row,remaining-1);});
 if(!valid)return false;permutations.set(after,new WeakRef(before));return true;
}
export function consumeTableRowPermutation(document:PMNode):PMNode|undefined{
 const proof=permutations.get(document);permutations.delete(document);return proof?.deref();
}
