export interface DaemonEvent {
  readonly kind: "render-delta";
  readonly revision: number;
  readonly operationId: string;
}

export interface RuntimePorts {
  acquire(graph: string, owner: string): Promise<boolean>;
  release(graph: string, owner: string): Promise<void>;
  healthy(owner: string): Promise<boolean>;
  invoke?(command: unknown): Promise<unknown>;
  backup?(): Promise<string>;
  restore?(fromPath: string): Promise<void>;
}

export interface GraphDaemon {
  readonly owner: string;
  readonly reused: boolean;
  invoke(command: unknown): Promise<unknown>;
  health(): Promise<boolean>;
  backup(): Promise<string>;
  restore(fromPath: string): Promise<void>;
  subscribe(listener: (event: DaemonEvent) => void): () => void;
  shutdown(): Promise<void>;
}

export interface ServerInfo {
  readonly graph: string;
  readonly owner: string;
}

function asRevision(outcome: unknown): number {
  if (outcome && typeof outcome === "object") {
    const value = outcome as { revision?: unknown; snapshot?: { revision?: unknown } };
    const candidate = value?.snapshot?.revision ?? value?.revision;
    return typeof candidate === "number" ? candidate : 0;
  }
  return 0;
}

function asOperationId(command: unknown, outcome: unknown): string {
  const fromCommand = command && typeof command === "object" && "operationId" in (command as { operationId?: unknown }) ? String((command as { operationId?: unknown }).operationId) : undefined;
  if (fromCommand) return fromCommand;
  const fromOutcome = outcome && typeof outcome === "object" && "operationId" in (outcome as { operationId?: unknown }) ? String((outcome as { operationId?: unknown }).operationId) : undefined;
  return fromOutcome ?? "unknown";
}

export function createRuntimeRegistry(ports: RuntimePorts) {
  const owners = new Map<string, string>();
  return {
    async start(graph: string, owner: string): Promise<GraphDaemon> {
      const current = owners.get(graph);
      if (current && await ports.healthy(current)) return daemon(current, true);
      if (current) await ports.release(graph, current);
      if (!await ports.acquire(graph, owner)) {
        const existing = owners.get(graph);
        if (existing && await ports.healthy(existing)) return daemon(existing, true);
        throw new Error("Graph writer is locked");
      }
      owners.set(graph, owner);
      return daemon(owner, false);

      function daemon(id: string, reused: boolean): GraphDaemon {
        const listeners = new Set<(event: DaemonEvent) => void>();
        const emit = (outcome: unknown, command: unknown) => {
          const event: DaemonEvent = { kind: "render-delta", revision: asRevision(outcome), operationId: asOperationId(command, outcome) };
          for (const listener of listeners) listener(event);
        };
        return {
          owner: id,
          reused,
          async invoke(command) {
            if (!command || typeof command !== "object" || ("kind" in command && (command as { kind?: unknown }).kind === "raw.datom")) throw new Error("Raw graph mutations are forbidden");
            if (!ports.invoke) throw new Error("Invoke unavailable");
            const outcome = await ports.invoke(command);
            emit(outcome, command);
            return outcome;
          },
          async health() { return ports.healthy(id); },
          async backup() { if (!ports.backup) throw new Error("Backup unavailable"); return ports.backup(); },
          async restore(fromPath) { if (!ports.restore) throw new Error("Restore unavailable"); await ports.restore(fromPath); },
          subscribe(listener) { listeners.add(listener); return () => { listeners.delete(listener); }; },
          async shutdown() { if (!reused && owners.get(graph) === id) { owners.delete(graph); await ports.release(graph, id); } }
        };
      }
    },
    async listServers(): Promise<readonly ServerInfo[]> {
      return [...owners.entries()].map(([graph, owner]) => ({ graph, owner }));
    }
  };
}