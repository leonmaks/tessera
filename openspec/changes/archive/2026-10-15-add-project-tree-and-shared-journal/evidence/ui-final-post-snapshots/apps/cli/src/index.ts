import type { GraphDaemon } from "@tessera-ts/desktop-cli-runtime";

/** Control-plane surface a CLI client can call against a graph-bound daemon. */
export interface CliClient {
  invoke(command: unknown): Promise<unknown>;
  health(): Promise<boolean>;
  backup(): Promise<string>;
  restore(fromPath: string): Promise<void>;
  shutdown(): Promise<void>;
}

/** Thin client: it can call only daemon-provided semantic and control operations. */
export function createCliClient(daemon: Pick<GraphDaemon, "invoke" | "health" | "backup" | "restore" | "shutdown">): CliClient {
  return Object.freeze({
    invoke: (command: unknown) => daemon.invoke(command),
    health: () => daemon.health(),
    backup: () => daemon.backup(),
    restore: (fromPath: string) => daemon.restore(fromPath),
    shutdown: () => daemon.shutdown()
  });
}