# Stage1 observable behavior traceability

All31 RBT identifiers map to independently asserted actual tests. The BDD bridge selects these tests and requires at least one executed pass with no failures. Twelve retained settlement/Escape declarations map by exact scenario name to browser regressions in the same e2e file. Validator/runtime regressions remain covered additionally by editor-runtime, rich-editor-section and journal-block-metadata suites.

| Scenario | Test evidence |
|---|---|
| RBT01 | `tests/unit/rich-table-commands.test.ts:72`<br>`tests/unit/rich-table-commands.test.ts:80`<br>`tests/unit/rich-table-commands.test.ts:139`<br>`tests/e2e/rich-block-tables.spec.ts:60` |
| RBT02 | `tests/unit/rich-tables.test.ts:29`<br>`tests/e2e/rich-block-tables.spec.ts:135` |
| RBT03 | `tests/unit/rich-tables.test.ts:36`<br>`tests/unit/rich-table-commands.test.ts:53`<br>`tests/unit/rich-table-commands.test.ts:132`<br>`tests/unit/rich-table-commands.test.ts:164`<br>`tests/property/rich-block-tables.test.ts:11`<br>`tests/property/rich-block-tables.test.ts:36`<br>`tests/e2e/rich-block-tables.spec.ts:140`<br>`tests/e2e/rich-block-tables.spec.ts:293` |
| RBT04 | `tests/unit/rich-tables.test.ts:33`<br>`tests/unit/rich-table-commands.test.ts:53`<br>`tests/unit/rich-table-commands.test.ts:118`<br>`tests/unit/rich-table-commands.test.ts:126`<br>`tests/unit/rich-table-commands.test.ts:132`<br>`tests/unit/rich-table-commands.test.ts:164`<br>`tests/unit/rich-table-commands.test.ts:182`<br>`tests/unit/rich-table-commands.test.ts:189`<br>`tests/unit/rich-table-commands.test.ts:193`<br>`tests/property/rich-block-tables.test.ts:22`<br>`tests/e2e/rich-block-tables.spec.ts:147`<br>`tests/e2e/rich-block-tables.spec.ts:353`<br>`tests/e2e/rich-block-tables.spec.ts:359` |
| RBT05 | `tests/unit/rich-table-commands.test.ts:65`<br>`tests/unit/rich-table-commands.test.ts:112`<br>`tests/unit/rich-table-commands.test.ts:139`<br>`tests/property/rich-block-tables.test.ts:11`<br>`tests/e2e/rich-block-tables.spec.ts:14`<br>`tests/e2e/rich-block-tables.spec.ts:155` |
| RBT06 | `tests/unit/rich-table-commands.test.ts:91`<br>`tests/unit/rich-table-commands.test.ts:103`<br>`tests/property/rich-block-tables.test.ts:46`<br>`tests/e2e/rich-block-tables.spec.ts:162` |
| RBT07 | `tests/property/rich-block-tables.test.ts:46`<br>`tests/e2e/rich-block-tables.spec.ts:167` |
| RBT08 | `tests/unit/rich-table-commands.test.ts:53`<br>`tests/unit/rich-table-commands.test.ts:59`<br>`tests/unit/rich-table-commands.test.ts:164`<br>`tests/e2e/rich-block-tables.spec.ts:171`<br>`tests/e2e/rich-block-tables.spec.ts:353` |
| RBT09 | `tests/unit/rich-table-keyboard.test.ts:5`<br>`tests/e2e/rich-block-tables.spec.ts:71` |
| RBT10 | `tests/unit/rich-table-keyboard.test.ts:10`<br>`tests/e2e/rich-block-tables.spec.ts:176`<br>`tests/e2e/rich-block-tables.spec.ts:300` |
| RBT11 | `tests/unit/rich-table-commands.test.ts:29`<br>`tests/unit/rich-table-commands.test.ts:39`<br>`tests/unit/rich-table-commands.test.ts:44`<br>`tests/unit/rich-table-keyboard.test.ts:15`<br>`tests/e2e/rich-block-tables.spec.ts:11`<br>`tests/e2e/rich-block-tables.spec.ts:181`<br>`tests/e2e/rich-block-tables.spec.ts:339`<br>`tests/e2e/rich-block-tables.spec.ts:345` |
| RBT12 | `tests/unit/rich-table-keyboard.test.ts:5`<br>`tests/e2e/rich-block-tables.spec.ts:186`<br>`tests/e2e/rich-block-tables.spec.ts:268`<br>`tests/e2e/rich-block-tables.spec.ts:281`<br>`tests/e2e/rich-block-tables.spec.ts:311` |
| RBT13 | `tests/unit/rich-table-commands.test.ts:65`<br>`tests/unit/rich-table-clipboard.test.ts:6`<br>`tests/unit/rich-table-clipboard.test.ts:10`<br>`tests/unit/rich-table-clipboard.test.ts:14`<br>`tests/property/rich-block-tables.test.ts:29`<br>`tests/e2e/rich-block-tables.spec.ts:88`<br>`tests/e2e/rich-block-tables.spec.ts:264`<br>`tests/e2e/rich-block-tables.spec.ts:306` |
| RBT14 | `tests/e2e/rich-block-tables.spec.ts:191`<br>`tests/e2e/rich-block-tables.spec.ts:264` |
| RBT15 | `tests/unit/rich-tables.test.ts:36`<br>`tests/unit/rich-tables.test.ts:40`<br>`tests/unit/rich-table-commands.test.ts:151`<br>`tests/unit/rich-table-clipboard.test.ts:18`<br>`tests/unit/rich-table-clipboard.test.ts:27`<br>`tests/contracts/rich-block-tables.test.ts:41`<br>`tests/e2e/rich-block-tables.spec.ts:98`<br>`tests/e2e/rich-block-tables.spec.ts:259`<br>`tests/e2e/rich-block-tables.spec.ts:264`<br>`tests/e2e/rich-block-tables.spec.ts:306`<br>`tests/e2e/rich-block-tables.spec.ts:342` |
| RBT16 | `tests/unit/rich-table-selection.test.ts:26`<br>`tests/e2e/rich-block-tables.spec.ts:106`<br>`tests/e2e/rich-block-tables.spec.ts:303` |
| RBT17 | `tests/unit/rich-table-commands.test.ts:103`<br>`tests/property/rich-block-tables.test.ts:46`<br>`tests/e2e/rich-block-tables.spec.ts:35`<br>`tests/e2e/rich-block-tables.spec.ts:275`<br>`tests/e2e/rich-block-tables.spec.ts:287`<br>`tests/e2e/rich-block-tables.spec.ts:290` |
| RBT18 | `tests/unit/rich-table-selection.test.ts:15`<br>`tests/unit/rich-table-selection.test.ts:21`<br>`tests/e2e/rich-block-tables.spec.ts:123`<br>`tests/e2e/rich-block-tables.spec.ts:253`<br>`tests/e2e/rich-block-tables.spec.ts:275`<br>`tests/e2e/rich-block-tables.spec.ts:278`<br>`tests/e2e/rich-block-tables.spec.ts:314`<br>`tests/desktop/rich-block-tables.spec.ts:9` |
| RBT19 | `tests/unit/rich-table-keyboard.test.ts:15`<br>`tests/contracts/rich-block-tables.test.ts:18`<br>`tests/parity/rich-block-tables.test.ts:16`<br>`tests/e2e/rich-block-tables.spec.ts:195`<br>`tests/e2e/rich-block-tables.spec.ts:296`<br>`tests/e2e/rich-block-tables.spec.ts:314`<br>`tests/e2e/rich-block-tables.spec.ts:345`<br>`tests/desktop/rich-block-tables.spec.ts:9` |
| RBT20 | `tests/contracts/rich-block-tables.test.ts:31`<br>`tests/e2e/rich-block-tables.spec.ts:211`<br>`tests/desktop/rich-block-tables.spec.ts:9` |
| RBT21 | `tests/unit/rich-table-keyboard.test.ts:20`<br>`tests/e2e/rich-block-tables.spec.ts:199`<br>`tests/e2e/rich-block-tables.spec.ts:216`<br>`tests/e2e/rich-block-tables.spec.ts:272`<br>`tests/e2e/rich-block-tables.spec.ts:284`<br>`tests/e2e/rich-block-tables.spec.ts:296`<br>`tests/e2e/rich-block-tables.spec.ts:319`<br>`tests/e2e/rich-block-tables.spec.ts:339`<br>`tests/e2e/rich-block-tables.spec.ts:342`<br>`tests/e2e/rich-block-tables.spec.ts:345` |
| RBT22 | `tests/contracts/rich-block-tables.test.ts:46`<br>`tests/parity/rich-block-tables.test.ts:16` |
| RBT23 | `tests/unit/rich-table-commands.test.ts:157`<br>`tests/unit/rich-table-settlement.test.ts:11`<br>`tests/property/rich-block-tables.test.ts:11`<br>`tests/contracts/rich-block-tables.test.ts:18`<br>`tests/e2e/rich-block-tables.spec.ts:80`<br>`tests/desktop/rich-block-tables.spec.ts:9` |
| RBT24 | `tests/unit/rich-table-settlement.test.ts:31`<br>`tests/e2e/rich-block-tables.spec.ts:204` |
| RBT25 | `tests/unit/rich-table-interchange.test.ts:7`<br>`tests/unit/rich-table-interchange.test.ts:37`<br>`tests/unit/rich-table-interchange.test.ts:40`<br>`tests/unit/rich-table-interchange.test.ts:43`<br>`tests/property/rich-block-tables.test.ts:70`<br>`tests/property/rich-block-tables.test.ts:91`<br>`tests/e2e/rich-block-tables.spec.ts:45` |
| RBT26 | `tests/unit/rich-table-commands.test.ts:189`<br>`tests/unit/rich-table-interchange.test.ts:14`<br>`tests/property/rich-block-tables.test.ts:70`<br>`tests/e2e/rich-block-tables.spec.ts:49`<br>`tests/e2e/rich-block-tables.spec.ts:359` |
| RBT27 | `tests/unit/rich-table-interchange.test.ts:21`<br>`tests/unit/rich-table-interchange.test.ts:33`<br>`tests/unit/rich-table-interchange.test.ts:46`<br>`tests/e2e/rich-block-tables.spec.ts:56` |
| RBT28 | `tests/unit/rich-table-clipboard.test.ts:23`<br>`tests/e2e/rich-block-tables.spec.ts:207` |
| RBT29 | `tests/unit/rich-table-clipboard.test.ts:23`<br>`tests/e2e/rich-block-tables.spec.ts:116` |
| RBT30 | `tests/unit/rich-table-interchange.test.ts:14`<br>`tests/unit/rich-table-interchange.test.ts:26`<br>`tests/unit/rich-table-interchange.test.ts:30`<br>`tests/property/rich-block-tables.test.ts:70`<br>`tests/e2e/rich-block-tables.spec.ts:49` |
| RBT31 | `tests/unit/rich-table-interchange.test.ts:14`<br>`tests/property/rich-block-tables.test.ts:70`<br>`tests/e2e/rich-block-tables.spec.ts:49` |

## Fixtures and evidence kinds

- Canonical native-codec corpus: empty-1x1, 3x3, matrix, lists-headings, valid-spans, opaque-cell, legacy-attrs (tests/fixtures/editor/rich-tables/corpus.json).
- Permanent regressions: left-header-single-column.json; trailing-empty-one-column.tsv. Generated seeds20261112â€“20261118 remain fixed. Legacy geometry fixtures cover ragged rows, overlong/colliding spans, width conflicts and a safe merged control.
- Native graph fixture: tests/fixtures/parity/rich-tables/graph.json; pinned Shadow native worker provenance and actual Undo. No native rich-table UI equivalence is claimed.
- Browser clipboard cases execute the real article/table handlers using synthetic clipboard payloads, without changing the OS clipboard. HTML includes profile-rich matrices and ordinary spreadsheet markup; TSV includes quotes, multiline text and trailing empties.
- Electron tests use independent temporary user profiles and real owner restarts on page, journal and event surfaces; custom-scheme fetch response gating is a qualified test adapter.
- Performance raw samples: performance-raw.json, native keydown120inputs with20warmup, unchanged100/1500/1000ms budgets. Failed raw samples/profiles/RCA remain retained.

## Final command records

- final-browser-v12.json: {"startTime":"2026-11-13T00:30:30.660Z","duration":327988.99,"expected":89,"skipped":0,"unexpected":0,"flaky":0}
- final-bdd-v11.txt: inspect the retained command log; completion is not inferred from file existence
- final-desktop-v10.txt: inspect the retained command log; completion is not inferred from file existence
- final-parity-v8.txt: inspect the retained command log; completion is not inferred from file existence
- final-verify-v12.txt: inspect the retained command log; completion is not inferred from file existence

Final lifecycle completion requires the actual exit codes recorded in the verification ledger and fresh POST evidence; this generated mapping does not approve implementation.
