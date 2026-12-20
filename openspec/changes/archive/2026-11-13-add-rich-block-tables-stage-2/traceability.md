# Executable BDD traceability

RTS201–233 bind to independently asserted tests through the active feature/steps. Each execution requires nonzero selected passing tests and zero failures. RTS207 additionally executes native contracts proving full-validation equivalence; its BDD result includes a separate child report. Source locations below are current; final command evidence is recorded separately in acceptance.json. Existing stage1 assertions and RBT09–12 remain retained.

| Scenario | Independent assertion sources |
|---|---|
| RTS201 | `tests/unit/rich-table-sort.test.ts:8`; `tests/property/rich-block-table-views.test.ts:5`; `tests/e2e/rich-block-table-views.spec.ts:30`; `tests/parity/rich-block-table-views.test.ts:16` |
| RTS202 | `tests/unit/rich-table-sort.test.ts:8`; `tests/contracts/rich-block-table-views.test.ts:38`; `tests/e2e/rich-block-table-views.spec.ts:31` |
| RTS203 | `tests/unit/rich-table-sort.test.ts:11`; `tests/contracts/rich-block-table-views.test.ts:42`; `tests/e2e/rich-block-table-views.spec.ts:32` |
| RTS204 | `tests/unit/rich-table-sort.test.ts:12`; `tests/property/rich-block-table-views.test.ts:11`; `tests/e2e/rich-block-table-views.spec.ts:33` |
| RTS205 | `tests/unit/rich-table-sort.test.ts:7`; `tests/unit/rich-table-sort.test.ts:16`; `tests/property/rich-block-table-views.test.ts:11`; `tests/e2e/rich-block-table-views.spec.ts:34` |
| RTS206 | `tests/unit/rich-table-view.test.ts:5`; `tests/e2e/rich-block-table-views.spec.ts:35` |
| RTS207 | `tests/contracts/rich-block-table-views.test.ts:38`; `tests/contracts/rich-block-table-views.test.ts:45`; `tests/contracts/rich-block-table-views.test.ts:65`; `tests/contracts/rich-block-table-views.test.ts:75`; `tests/contracts/rich-block-table-views.test.ts:83`; `tests/contracts/rich-block-table-views.test.ts:136`; `tests/contracts/rich-block-table-views.test.ts:141`; `tests/contracts/rich-block-table-views.test.ts:145`; `tests/contracts/rich-block-table-views.test.ts:154`; `tests/contracts/rich-block-table-views.test.ts:158`; `tests/contracts/rich-block-table-views.test.ts:163`; `tests/contracts/rich-block-table-views.test.ts:166`; `tests/contracts/rich-block-table-views.test.ts:169`; `tests/e2e/rich-block-table-views.spec.ts:36`; `tests/desktop/rich-block-table-views.spec.ts:14` |
| RTS208 | `tests/e2e/rich-block-table-views.spec.ts:39`; `tests/desktop/rich-block-table-views.spec.ts:14` |
| RTS209 | `tests/contracts/rich-block-table-views.test.ts:10`; `tests/property/rich-block-table-views.test.ts:5`; `tests/e2e/rich-block-table-views.spec.ts:42`; `tests/parity/rich-block-table-views.test.ts:16` |
| RTS210 | `tests/unit/rich-table-view.test.ts:5`; `tests/unit/rich-table-view.test.ts:18`; `tests/property/rich-block-table-views.test.ts:17`; `tests/e2e/rich-block-table-views.spec.ts:43`; `tests/e2e/rich-block-table-views.spec.ts:134` |
| RTS211 | `tests/contracts/rich-block-table-views.test.ts:54`; `tests/e2e/rich-block-table-views.spec.ts:44` |
| RTS212 | `tests/unit/rich-table-view.test.ts:6`; `tests/e2e/rich-block-table-views.spec.ts:45` |
| RTS213 | `tests/unit/rich-table-view.test.ts:7`; `tests/property/rich-block-table-views.test.ts:14`; `tests/e2e/rich-block-table-views.spec.ts:46` |
| RTS214 | `tests/unit/rich-table-view.test.ts:7`; `tests/e2e/rich-block-table-views.spec.ts:47` |
| RTS215 | `tests/unit/rich-table-view.test.ts:7`; `tests/property/rich-block-table-views.test.ts:17`; `tests/e2e/rich-block-table-views.spec.ts:48` |
| RTS216 | `tests/unit/rich-table-view-preferences.test.ts:29`; `tests/e2e/rich-block-table-views.spec.ts:49`; `tests/e2e/rich-block-table-views.spec.ts:120`; `tests/desktop/rich-block-table-views.spec.ts:14` |
| RTS217 | `tests/unit/rich-table-view.test.ts:8`; `tests/unit/rich-table-view-preferences.test.ts:7`; `tests/unit/rich-table-view-preferences.test.ts:10`; `tests/unit/rich-table-view-preferences.test.ts:14`; `tests/unit/rich-table-view-preferences.test.ts:20`; `tests/unit/rich-table-view-preferences.test.ts:26`; `tests/unit/rich-table-view-preferences.test.ts:32`; `tests/unit/rich-table-view-preferences.test.ts:60`; `tests/unit/rich-table-view-preferences.test.ts:71`; `tests/unit/rich-table-view-preferences.test.ts:76`; `tests/unit/rich-table-view-preferences.test.ts:80`; `tests/unit/rich-table-view-preferences.test.ts:86`; `tests/unit/rich-table-view-preferences.test.ts:89`; `tests/contracts/rich-block-table-views.test.ts:35`; `tests/contracts/rich-block-table-views.test.ts:48`; `tests/contracts/rich-block-table-views.test.ts:51`; `tests/contracts/rich-block-table-views.test.ts:87`; `tests/contracts/rich-block-table-views.test.ts:95`; `tests/contracts/rich-block-table-views.test.ts:103`; `tests/contracts/rich-block-table-views.test.ts:112`; `tests/contracts/rich-block-table-views.test.ts:118`; `tests/property/rich-block-table-views.test.ts:14`; `tests/e2e/rich-block-table-views.spec.ts:50`; `tests/e2e/rich-block-table-views.spec.ts:126`; `tests/e2e/rich-block-table-views.spec.ts:139`; `tests/e2e/rich-block-table-views.spec.ts:148`; `tests/e2e/rich-block-table-views.spec.ts:153` |
| RTS218 | `tests/unit/rich-table-view-preferences.test.ts:17`; `tests/unit/rich-table-view-preferences.test.ts:35`; `tests/unit/rich-table-view-preferences.test.ts:38`; `tests/unit/rich-table-view-preferences.test.ts:41`; `tests/unit/rich-table-view-preferences.test.ts:50`; `tests/e2e/rich-block-table-views.spec.ts:51` |
| RTS219 | `tests/unit/rich-table-view-preferences.test.ts:44`; `tests/e2e/rich-block-table-views.spec.ts:52` |
| RTS220 | `tests/unit/rich-table-view.test.ts:9`; `tests/e2e/rich-block-table-views.spec.ts:53` |
| RTS221 | `tests/unit/rich-table-view.test.ts:10`; `tests/contracts/rich-block-table-views.test.ts:57`; `tests/contracts/rich-block-table-views.test.ts:61`; `tests/e2e/rich-block-table-views.spec.ts:54` |
| RTS222 | `tests/e2e/rich-block-table-views.spec.ts:55`; `tests/e2e/rich-block-table-views.spec.ts:57` |
| RTS223 | `tests/e2e/rich-block-table-views.spec.ts:56` |
| RTS224 | `tests/e2e/rich-block-table-views.spec.ts:58`; `tests/e2e/rich-block-table-views.spec.ts:60` |
| RTS225 | `tests/e2e/rich-block-table-views.spec.ts:59` |
| RTS226 | `tests/unit/rich-table-view-preferences.test.ts:67`; `tests/e2e/rich-block-table-views.spec.ts:61`; `tests/e2e/rich-block-table-views.spec.ts:62` |
| RTS227 | `tests/unit/rich-table-sort.test.ts:21`; `tests/unit/rich-table-sort.test.ts:24`; `tests/unit/rich-table-sort.test.ts:27`; `tests/e2e/rich-block-table-views.spec.ts:71` |
| RTS228 | `tests/contracts/rich-block-table-views.test.ts:54`; `tests/e2e/rich-block-table-views.spec.ts:72` |
| RTS229 | `tests/unit/rich-table-view.test.ts:13`; `tests/e2e/rich-block-table-views.spec.ts:20`; `tests/e2e/rich-block-table-views.spec.ts:73`; `tests/e2e/rich-block-table-views.spec.ts:79`; `tests/e2e/rich-block-table-views.spec.ts:157` |
| RTS230 | `tests/e2e/rich-block-table-views.spec.ts:74` |
| RTS231 | `tests/unit/rich-table-view.test.ts:10`; `tests/e2e/rich-block-table-views.spec.ts:75` |
| RTS232 | `tests/e2e/rich-block-table-views.spec.ts:76` |
| RTS233 | `tests/contracts/rich-block-table-views.test.ts:122`; `tests/contracts/rich-block-table-views.test.ts:123`; `tests/e2e/rich-block-table-views.spec.ts:24`; `tests/e2e/rich-block-table-views.spec.ts:77` |

Properties use unchanged seeds20261120–20261123 and additive native-validation seed20261124. Native graph differential tests exercise the pinned executable oracle; the table/view UI remains an explicitly qualified candidate feature. CX scores are forecasts, without claimed participant measurements.

RTS233 also asserts the actual contextual Shift+Tab help dialog, first-cell/visible-cell/preceding-paragraph wording, Escape/focus and unchanged graph. The unchanged retained unit at tests/unit/rich-table-keyboard.test.ts:5 remains an independent compatibility regression.
