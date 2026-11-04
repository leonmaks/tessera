import {createServer} from 'vite';import {resolve} from 'node:path';
export default async function(){process.env.TESSERA_GRAPH_PATH=`.tmp/block-focus-${Date.now()}.sqlite`;const server=await createServer({root:resolve('apps/web'),configFile:resolve('vite.config.ts'),server:{host:'127.0.0.1',port:4182,strictPort:true}});await server.listen();return()=>server.close();}
