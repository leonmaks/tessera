import {describe, expect, it} from 'vitest';
import fc from 'fast-check';
import {createGraphDatabase} from '../../packages/graph-db/src/index.js';
import {createOutliner, documentAttribute, semanticReferencesAttribute} from '../../packages/outliner/src/index.js';
import {documentToPlainText, parseRichDocument, parseTransactionInput} from '@tessera-ts/domain';
import {createParser} from '../../packages/parser/src/index.js';
import {extractReferences} from '../../packages/references/src/index.js';
import type {RichMark, UUID} from '@tessera-ts/domain';

const text = (value: string, marks?: readonly RichMark[]) => ({type:'text', text:value, ...(marks ? {marks} : {})});
const paragraph = (...content: unknown[]) => ({type:'paragraph',content});
const doc = (...content: unknown[]) => parseRichDocument({type:'doc',schema:1,content});
const empty = {pages:[],tags:[],blocks:[],links:[],embeds:[]};
function open() {
  let counter=0;
  const uuid={next:()=>`00000000-0000-4000-8000-${(++counter).toString().padStart(12,'0')}`};
  const graph=createGraphDatabase({path:':memory:',clock:{now:()=>1},uuid});
  const outliner=createOutliner({graph,uuid});
  const refs=async (id:UUID):Promise<unknown>=>{
    const entity=(await graph.scan([semanticReferencesAttribute])).find(value=>value.uuid===id);
    const value=entity?.attributes[semanticReferencesAttribute]?.[0];
    if(typeof value!=='string') throw new Error('Missing committed reference projection');
    return JSON.parse(value) as unknown;
  };
  return {graph,outliner,refs};
}
describe('RP07 rich article authoritative references',()=>{
  it('excludes inline/code-block references, keeps genuine runs and literal link labels, and preserves one operation and undo',async()=>{
    const {graph,outliner,refs}=open();
    try {
      const page=await outliner.createPage('P');
      const block=await outliner.insertBlock({content:'before [[Old]]',position:{kind:'last-child',parent:page.uuid}});
      const child=await outliner.insertBlock({content:'child',position:{kind:'last-child',parent:block.uuid}});
      const document=doc(paragraph(text('[[Real'),text(' page]] #real ',[{type:'bold'}]),
        text('[[Never]] #never ((00000000-0000-4000-8000-000000000099))',[{type:'code'}]),
        text('[[Label]]',[{type:'link',attrs:{href:'https://example.com/article'}}]),
        text('[[CodeWins]]',[{type:'link',attrs:{href:'https://example.com/hidden'}},{type:'code'}]),text(' [[Real page]]')),
        {type:'codeBlock',content:[text('[[NeverBlock]] #hidden')]});
      const revision=graph.revision;
      const reports:unknown[]=[];
      const stop=graph.subscribePostCommit(report=>{reports.push(report);});
      await outliner.updateBlockDocument(block.uuid,document);
      stop();
      expect(await refs(block.uuid)).toEqual({...empty,pages:['Real page'],tags:['real'],links:['https://example.com/article']});
      expect(graph.revision).toBe(revision+1);
      expect(reports).toHaveLength(1);
      const snapshot=await outliner.snapshot();
      expect(snapshot.block(block.uuid)).toMatchObject({uuid:block.uuid,document,content:documentToPlainText(document)});
      expect(snapshot.children(block.uuid).map(value=>value.uuid)).toEqual([child.uuid]);
      await outliner.undo();
      expect((await outliner.snapshot()).block(block.uuid).content).toBe('before [[Old]]');
      expect(await refs(block.uuid)).toEqual({...empty,pages:['Old']});
      expect((await outliner.snapshot()).children(block.uuid).map(value=>value.uuid)).toEqual([child.uuid]);
    } finally {await graph.close();}
  });
  it('visits all ordinary list/table runs and never joins fragments across protected or structural boundaries',async()=>{
    const {graph,outliner,refs}=open();
    try {
      const page=await outliner.createPage('P');
      const document=doc(paragraph(text('[['),text('blocked',[{type:'code'}]),text(']]')),
        paragraph(text('[[Split')),paragraph(text('Page]]')),
        {type:'bulletList',content:[{type:'listItem',content:[paragraph(text('[[List]]'))]}]},
        {type:'table',content:[{type:'tableRow',content:[{type:'tableCell',content:[paragraph(text('[[Table]]'))]},{type:'tableCell',content:[paragraph(text('[[Table]] #tag'))]}]}]},
        paragraph(text('[[First]]'),{type:'hardBreak'},text('- [[Nested]]'),{type:'hardBreak'},text('  - [[Child]]')));
      const block=await outliner.insertBlock({content:'ignored projection',document,position:{kind:'last-child',parent:page.uuid}});
      expect(await refs(block.uuid)).toEqual({...empty,pages:['Child','First','List','Nested','Table'],tags:['tag']});
    } finally {await graph.close();}
  });
  it('retains semantic fence handling in rich hard-break runs and exact legacy parser behavior',async()=>{
    const {graph,outliner,refs}=open();
    try {
      const page=await outliner.createPage('P');
      const source='[[Before]]\n```\n[[NeverFence]] #hidden\n```\n[[After]]';
      const content=source.split('\n').flatMap((line,index)=>index?[{type:'hardBreak'},text(line)]:[text(line)]);
      const block=await outliner.insertBlock({content:'',document:doc(paragraph(...content)),position:{kind:'last-child',parent:page.uuid}});
      expect(await refs(block.uuid)).toEqual({...empty,pages:['After','Before']});
      const legacy=await outliner.insertBlock({content:source,position:{kind:'last-child',parent:page.uuid}});
      // New inserts already receive documents. Supply a read-only legacy
      // projection and capture the semantic operation, without raw DB writes.
      const expected=extractReferences(createParser().parseMarkdown(`- ${source}`).blocks[0]?.inline??[]);
      const captured:ReturnType<typeof parseTransactionInput>[]=[];
      const legacyOutliner=createOutliner({uuid:{next:()=> '90000000-0000-4000-8000-000000000001'},graph:{
        scan:async pattern=>(await graph.scan(pattern)).map(entity=>entity.uuid!==legacy.uuid?entity:{...entity,attributes:{
          ...Object.fromEntries(Object.entries(entity.attributes).filter(([key])=>key!==documentAttribute)),
          [semanticReferencesAttribute]:[JSON.stringify(expected)]
        }}),
        transact:async input=>{captured.push(parseTransactionInput(input));}
      }});
      expect((await legacyOutliner.snapshot()).block(legacy.uuid).document).toBeUndefined();
      await legacyOutliner.updateBlockDocument(legacy.uuid,doc(paragraph(text('[[Before]]'))));
      expect(captured).toHaveLength(1);
      expect(captured[0]!.assertions.some(assertion=>'attribute' in assertion&&assertion.attribute===semanticReferencesAttribute)).toBe(false);
    } finally {await graph.close();}
  });
  it('never materializes arbitrary code payload references (seed 20261019, 200 runs)',async()=>{
    const {graph,outliner,refs}=open();
    try {
      const page=await outliner.createPage('P');
      const block=await outliner.insertBlock({content:'',position:{kind:'last-child',parent:page.uuid}});
      await fc.assert(fc.asyncProperty(fc.string({maxLength:120}),async value=>{
        await outliner.updateBlockDocument(block.uuid,doc(paragraph(text(`[[Never]] #hidden ${value}`,[{type:'code'}]))));
        expect(await refs(block.uuid)).toEqual(empty);
      }),{seed:20261019,numRuns:200});
    } finally {await graph.close();}
  });
});
