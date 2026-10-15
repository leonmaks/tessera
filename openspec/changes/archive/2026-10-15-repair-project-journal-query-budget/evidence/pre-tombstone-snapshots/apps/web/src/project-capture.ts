import { parseWorkspaceRequest } from '@tessera-ts/domain';
import type { WorkspaceRequest, WorkspaceReply } from '@tessera-ts/domain';

export interface CapturePorts {
  identity(): { graphId: string; revision: number } | undefined;
  execute(request: WorkspaceRequest): Promise<WorkspaceReply>;
  refresh(): Promise<void>;
  persist(): void; changed(): void; error(error: unknown): void; recoverBody(uuid: string): void;
}
export interface ProvisionalCapture {
  readonly uuid: string; readonly body: string; readonly notesRoot: string; readonly minutesRoot?: string; readonly minutesBody?: string;
  readonly eventKind: 'note'|'meeting'|'task'; readonly recordingDate: string; readonly projects: readonly string[];
  touched: boolean; confirmed: boolean;
}
/** Owns UI intentions only; canonical pages/blocks always come from the graph worker. */
export function createProjectCapture(ports: CapturePorts) {
  let current: ProvisionalCapture | undefined;
  const pending = new Map<string, WorkspaceRequest>(); const running = new Map<string, Promise<WorkspaceReply>>();
  const creationBodies = new Map<string, string>();
  function keep(request: WorkspaceRequest) {
    if (pending.size >= 32 && !pending.has(request.operationId)) throw new Error('Слишком много неподтверждённых изменений. Сохраните их перед продолжением.');
    pending.set(request.operationId, request);
    if (request.command.kind === 'event.create') {
      creationBodies.set(request.command.body, request.operationId);
      if (request.command.minutesBody) creationBodies.set(request.command.minutesBody, request.operationId);
    }
    ports.persist(); ports.changed();
  }
  async function send(request: WorkspaceRequest): Promise<WorkspaceReply> {
    const ongoing=running.get(request.operationId); if(ongoing)return ongoing;
    const work=(async()=>{
      let reply:WorkspaceReply;
      try { reply=await ports.execute(request); }
      catch(error) {
        const targeted=request.command.kind==='event.project.add'||request.command.kind==='event.project.remove';
        if(!String(error).includes('STALE')&& !String(error).includes('stale'))throw error;
        if(request.command.kind!=='event.create'&&!targeted)throw new Error(`Изменение конфликтует с текущими данными. Проверьте значения и повторите сохранение. ${String(error)}`);
        await ports.refresh();const identity=ports.identity();if(!identity||identity.graphId!==request.graphId)throw new Error('FOREIGN_GRAPH_RECOVERY');
        request=parseWorkspaceRequest({...request,expectedRevision:identity.revision});keep(request);reply=await ports.execute(request);
      }
      if(reply.outcome==='reversed') {
        if(request.command.kind==='event.create')for(const body of [request.command.body,...(request.command.minutesBody?[request.command.minutesBody]:[])])ports.recoverBody(body);
        pending.delete(request.operationId);ports.persist();throw new Error('Создание отменено. Черновик доступен для восстановления.');
      }
      if(current?.uuid===request.command.uuid&&request.command.kind==='event.create')current.confirmed=true;
      pending.delete(reply.operationId);ports.persist();ports.changed();return reply;
    })();
    running.set(request.operationId,work);
    try{return await work;}finally{running.delete(request.operationId);}
  }
  function envelope(command: Record<string,unknown>): WorkspaceRequest {
    const identity=ports.identity();if(!identity)throw new Error('Возможности графа пока недоступны.');
    return parseWorkspaceRequest({kind:'workspace.command',protocolVersion:1,graphId:identity.graphId,operationId:crypto.randomUUID(),expectedRevision:identity.revision,command});
  }
  function touch() {
    if(!current||current.touched)return;
    const capture=current; const request=envelope({kind:'event.create',uuid:capture.uuid,eventKind:capture.eventKind,recordingDate:capture.recordingDate,
      projects:[...capture.projects],notesRoot:capture.notesRoot,body:capture.body,
      ...(capture.minutesRoot?{minutesRoot:capture.minutesRoot,minutesBody:capture.minutesBody}:{})});
    capture.touched=true;keep(request);void send(request).catch(ports.error);
  }
  return {
    current:()=>current, operations:()=>[...pending.values()],
    reserve(kind:'note'|'meeting'|'task',recordingDate:string,projects:readonly string[]) {
      if(current)throw new Error('Завершите текущую запись перед новой.');
      if(!ports.identity())throw new Error('Возможности графа пока недоступны.');
      current={uuid:crypto.randomUUID(),body:crypto.randomUUID(),notesRoot:crypto.randomUUID(),eventKind:kind,recordingDate,projects:[...projects],touched:false,confirmed:false,
        ...(kind==='meeting'?{minutesRoot:crypto.randomUUID(),minutesBody:crypto.randomUUID()}:{})};ports.changed();return current;
    },
    touchBody(uuid:string) {if(current&&(current.body===uuid||current.minutesBody===uuid))touch();},
    touch,
    async ensureBody(uuid:string) {
      if(current&&(current.body===uuid||current.minutesBody===uuid)&&!current.touched)return false;
      const operationId=creationBodies.get(uuid);const request=operationId?pending.get(operationId):undefined;
      if(request)await send(request);return true;
    },
    async drain() {for(const request of [...pending.values()])await send(request);},
    async submit(command:Record<string,unknown>) {touch();await this.drain();const request=envelope(command);keep(request);return send(request);},
    async restore(raw:readonly unknown[],graphId:string) {
      const outcomes:Record<string,'applied'|'replayed'|'reversed'>={};
      for(const value of raw){let request:WorkspaceRequest;try{request=parseWorkspaceRequest(value);}catch{continue;}
        if(request.graphId!==graphId)continue;keep(request);
        try{const reply=await send(request);outcomes[request.operationId]=reply.outcome;}
        catch(error){if(String(error).includes('Создание отменено'))outcomes[request.operationId]='reversed';else ports.error(error);}
      }return outcomes;
    },
    dismiss() {current=undefined;ports.changed();},
  };
}
