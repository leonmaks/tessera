# Runner diagnosis and genuine RED

The initial `pnpm test -- files` forwarded a literal separator to Vitest under pnpm12, unintentionally selecting the full suite in the restricted default environment. The run was interrupted; its failures are retained in unit-property-red.log, not used as behavioral evidence. The initial pnpm e2e grep alternation was interpreted by the Windows script shell as a pipe; browser-red.log is retained as an invocation error.

Correct focused invocation omits the extra separator, uses one worker, and uses the existing E: temporary directory/environment outside the restricted browser sandbox. focused-red.log records the absent new planner/keymap modules and the actual existing BasicBlockView failure to render the supplied action footer. browser-behavior-red.log records the actual absent menu trigger before production. These are the genuine new-feature RED fixtures. No assertions, limits or parity baselines were changed to make the runner green.

The first TypeScript check found that the physical-key input interface omitted its intentionally ignored optional key property used by layout property tests. The interface now accepts that input while code-only recognition remains unchanged; the first failure is retained.
