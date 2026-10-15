/** Serializes leaving a view, not graph operations. The caller owns the semantic save queue. */
export function createWorkspaceNavigation(options: {
  initialPath: string;
  leave: () => Promise<void>;
  publish: (path: string) => void;
}) {
  let current = options.initialPath;
  let destination: string | undefined;
  let leaving: Promise<void> | undefined;
  const run = (): Promise<void> => {
    if (leaving) return leaving;
    const job = Promise.resolve().then(options.leave).then(() => {
      const target = destination;
      destination = undefined;
      if (target !== undefined && target !== current) {
        options.publish(target);
        current = target;
      }
    });
    leaving = job.finally(() => { leaving = undefined; });
    return leaving;
  };
  return {
    currentPath: () => current,
    pendingPath: () => destination,
    request(path: string): Promise<void> {
      if (path === current && !leaving) { destination = undefined; return Promise.resolve(); }
      destination = path;
      return run();
    },
    retry(): Promise<void> { return destination === undefined ? Promise.resolve() : run(); },
  };
}
