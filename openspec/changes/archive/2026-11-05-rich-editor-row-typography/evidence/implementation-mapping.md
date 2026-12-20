# Implementation mapping (not a review verdict)

Feature rich-editor-section-16, active change rich-editor-row-typography, phase07. Production/test sources exactly22 in starting-sources.json. No SQL/worker/protocol/dependency changes.

| Delta requirement | Observable scenarios | Implementation | Executable evidence |
|---|---|---|---|
| Block menu exposes effective row typography | RTY01/02 | main.tsx menu/context, rich-typography.ts effective insertion/mixed marks | actual fields/movement/no-save and mixed browser+BDD; PM tests |
| Typography actions affect one logical row | RTY03/04/05 | setRowTypography, setRowStyle, summary attrs/unwrap, narrow additive domain override | four native row targets, continued typing/reload, native H2 reset, empty title; codec and200 command cases |
| Typography controls preserve safe editing continuity | RTY06/07 | mapped intent, ended/readonly/foreign/deletion guards, Enter/Escape/blur numeric draft | invalid input/multirow/reversed selection/Tab/no-op/ACK tests; detached RED/GREEN |
| Empty hard-break caret matches effective typography | RTY08 | bounded adjacent-BR separator CSS | same native pixel algorithm at14px and20px/zoom1.25 in paragraph/section; exact pointer/Arrow XY-between-breaks document and no-save checks |
| Typography persists through existing semantic commands | RTY09/10 | existing semantic queue and sole worker authority | actual SQLite revision/operation/publication/no-op/undo; rejected/stale complete draft Retry; isolated Electron restart |
| Typography codec additions preserve existing contracts | RTY11/12 | domain D3 only, read/edit projection and labelled one-line scrollable toolbar | strict bounds/legacy roundtrip/SSR exact prior headings; all-six-heading CSS read/edit/menu; narrow actual controls/no vertical clipping; native update/undo invariant parity |

Native parity reuses immutable section oracle/fixture at upstream be800f171172c259d4dd942346e4d247a0783738. It checks semantic update/undo identity/tree/page/order/one-commit invariants, not native font UI. New font UX is a candidate extension, not a claim of upstream typography equivalence.

D4 implementation clarification is recorded in design and notes: equivalent local safe read projection avoids adding editor-package dependency/aliases to root SSR; known color mark retention preserves canonical payloads. Standard semantic heading sizes use CSS so prior exact heading HTML assertions remain unchanged. Existing heading size-to-level interpretation is never rewritten.

Acceptance run composition is explicit: original72 menu/section/article cases passed before bounded heading-projection repair. Post-repair68 case command repeats every typography/section/article case including new all-six-Hn coverage. Existing menu source/tests are unchanged; repair changes only heading projection/heading CSS, not menu geometry. Full final verify includes every unit/property/contract/parity case. Overlapping suite counts are not summed as distinct coverage.

Measurement RCA and all failed runs remain: original semantic/native REDs; wrong React hook ordering repaired; viewport-clipped zoom measurement; actual narrow flex-wrap clipping; legacy bare heading markup regression. Pixel tolerance1devicepx, property seed20261105/200runs and existing test deadlines were not changed. Final Arrow test adds strict actual-state checks at X1/Left0/Right1 before the next physical action and retains final exact document assertion; independent reviewer must assess this synchronization qualification.
