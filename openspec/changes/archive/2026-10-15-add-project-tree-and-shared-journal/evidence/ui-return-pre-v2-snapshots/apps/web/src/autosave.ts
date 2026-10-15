// D1 (add-autosave-session-restore-zoom): a coalesced trailing scheduler for the idle commit of
// pending drafts. Pure control logic — timers are injectable so the "one flush per quiet typing
// period" contract is pinned by tests/bdd/steps/desktop-cli-runtime.steps.ts and main.tsx owns
// what a flush actually does (the serialized semantic-command queue, nothing else).

export interface AutosaveScheduler {
  kick(): void;
  cancel(): void;
}

export function createAutosaveScheduler(options: {
  delayMs: number;
  run: () => Promise<unknown>;
  setTimer?: (callback: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}): AutosaveScheduler {
  const { delayMs, run } = options;
  const set = options.setTimer ?? ((callback: () => void, ms: number) => setTimeout(callback, ms));
  const clear = options.clearTimer ?? (handle => clearTimeout(handle as ReturnType<typeof setTimeout>));
  let timer: unknown;
  let running = false;
  let again = false;
  const settle = async (): Promise<void> => {
    running = true;
    try {
      await run();
    } catch {
      // A failed flush already surfaces through the renderer's save report; the scheduler must
      // never become an unhandled rejection and must never swallow the graph's own error state.
    }
    running = false;
    if (again) {
      again = false;
      arm();
    }
  };
  const arm = (): void => {
    timer = set(() => {
      timer = undefined;
      void settle();
    }, delayMs);
  };
  return {
    kick(): void {
      if (running) {
        // A kick landing mid-flush schedules exactly one follow-up pass after it settles.
        again = true;
        return;
      }
      if (timer !== undefined) clear(timer);
      arm();
    },
    cancel(): void {
      again = false;
      if (timer !== undefined) {
        clear(timer);
        timer = undefined;
      }
    }
  };
}
