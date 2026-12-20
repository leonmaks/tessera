import { expect, it } from "vitest";
import { parseRichDocument, documentToPlainText, richDocumentToString } from "@tessera-ts/domain";

const table = (header: boolean) => ({
  type: "doc", schema: 1, content: [{ type: "table", content: [
    { type: header ? "tableHeaderRow" : "tableRow", content: [{ type: "tableCell", attrs: { width: 200 }, content: [{ type: "paragraph", content: [{ type: "text", text: "Cell" }] }] }] },
  ] }],
});

it("accepts tables with header rows and cell widths", () => {
  const d = parseRichDocument(table(true));
  expect(documentToPlainText(d)).toBe("Cell");
  expect(JSON.parse(richDocumentToString(d))).toMatchObject({ content: [{ content: [{ type: "tableHeaderRow", content: [{ attrs: { width: 200 } }] }] }] });
});

it("rejects an empty table row and an empty table", () => {
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "table", content: [ { type: "tableRow", content: [] } ] }] })).toThrow(/Invalid rich block document/);
  expect(() => parseRichDocument({ type: "doc", schema: 1, content: [{ type: "table", content: [] }] })).toThrow(/Invalid rich block document/);
});

it("rejects a cell with a non-positive width", () => {
  expect(() => parseRichDocument((() => {
    const t = table(false);
    (t.content[0] as { content: unknown[] }).content = [{ type: "tableRow", content: [{ type: "tableCell", attrs: { width: -5 }, content: [] }] }];
    return t;
  })())).toThrow(/Invalid rich block document/);
});
import {createRichTable,richTableEditingStatus,hasRichTableContent,assertRichTableProjection} from '@tessera-ts/domain';
it('RBT02 authoring limits reject invalid dimensions without changing an existing table',()=>{
 const table=createRichTable({rows:100,columns:50,headers:'both'}),before=JSON.stringify(table);expect(richTableEditingStatus(table)).toMatchObject({rectangular:true,withinAuthoringLimits:true});
 for(const[rows,columns]of [[0,1],[101,1],[1,51],[1.5,1]])expect(()=>createRichTable({rows:rows!,columns:columns!,headers:'top'})).toThrow();expect(JSON.stringify(table)).toBe(before);
});
it('RBT04 opaque payload table-looking fields do not become structural content',()=>{
 expect(hasRichTableContent({type:'doc',schema:1,content:[{type:'future',content:[createRichTable({rows:1,columns:1,headers:'none'})]}]})).toBe(false);
});
it('RBT03 RBT15 list depth eight is editable, depth nine is preserved with guarded authoring',()=>{
 const make=(depth:number)=>{let node:unknown={type:'paragraph',content:[{type:'text',text:'Deep'}]};for(let i=0;i<depth;i++)node={type:'bulletList',content:[{type:'listItem',content:[node]}]};return parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[node]}]}]}]}).content[0];};
 expect(richTableEditingStatus(make(8)).hasOpaque).toBe(false);expect(richTableEditingStatus(make(9)).hasOpaque).toBe(true);
});
it('RBT15 table projection accepts the existing exact text bound and includes surrounding text',()=>{
 const document=parseRichDocument({type:'doc',schema:1,content:[{type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[{type:'paragraph',content:[{type:'text',text:'x'.repeat(200000)}]}]}]}]}]});
 expect(()=>assertRichTableProjection(document)).not.toThrow();
 expect(()=>assertRichTableProjection({...document,content:[...document.content,{type:'paragraph',content:[{type:'text',text:'more'}]}]})).toThrow(/200000/);
});
