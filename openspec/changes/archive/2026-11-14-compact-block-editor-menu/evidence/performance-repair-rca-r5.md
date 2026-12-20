# R5 comparison after first scoped repair

The first uninstrumented candidate run failed (mount1985ms, p95105ms, paste539.9ms). It is retained under perf-repair-green despite the initially intended filename; the filename is not a verdict. No thresholds changed. A host snapshot recorded an unrelated node process consuming1.95CPU seconds over2seconds; no process was stopped.

Follow-up profiles show the intended publication work reduced from586ms to21ms inclusive over30 inputs. Complete transaction validation remains present (540ms). The remaining derived hot spot is TableViewPanel validation (466ms); mount still constructs table cell React elements repeatedly (412ms table rendering). These absolute CPU samples are diagnostic, not comparable host-independent acceptance figures.

The initial read-only memo alone is insufficient: the table render callback recreates the entire cell tree when parent/context inputs change. Second scoped memo repair extracts the cell rows into an explicit memo component keyed by the immutable table, stable address and actual visible coordinate/pinning values. Real content, filtering, hiding and pinning must still invalidate it. No semantics or validation change. After this second attempt, if required performance still fails, stop production patching and perform another root-cause review before any further edit.
