import {headingFontSizes} from '@tessera-ts/domain';

export const fontFamilies=['Inter','serif','monospace'] as const;
export const safeFontFamily=(value:unknown):string|undefined=>typeof value==='string'&&/^[A-Za-zА-Яа-яЁё0-9 _\-,'"“”«»()]{1,128}$/.test(value)?value:undefined;
export const validFontSize=(value:unknown):value is number=>typeof value==='number'&&Number.isInteger(value)&&value>=1&&value<=512;
export const fontStyleRecord=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
export function rowFontPresentation(attrs:Record<string,unknown>){
 const style=fontStyleRecord(attrs.style),family=safeFontFamily(style.fontFamily),level=typeof attrs.level==='number'?attrs.level:0;
 const defaultSize=validFontSize(style.fontSize)?style.fontSize:level>=1&&level<=6?headingFontSizes[level-1]:undefined;
 const override=validFontSize(style.fontSizeOverride)?style.fontSizeOverride:undefined;
 return{family,size:override??defaultSize,override:override!==undefined};
}
export function typographyHTMLAttributes(attrs:Record<string,unknown>):Record<string,string>{
 const font=rowFontPresentation(attrs),styles:string[]=[],html:Record<string,string>={};
 if(font.family){styles.push(`font-family:${font.family}`);html['data-rich-font-family']='';}
 if(font.size!==undefined)styles.push(`font-size:${font.size}px`);
 if(font.override)html['data-rich-font-size']='';
 if(styles.length)html.style=styles.join(';');return html;
}
