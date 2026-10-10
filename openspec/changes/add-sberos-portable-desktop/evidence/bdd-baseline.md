# BDD measurement baseline — captured before any carrier edit (task 2.1)

Command (exit `0`, whole suite, nothing selected by tag):

```
pnpm test:bdd --format summary
```

Output tail, copied literally:

```
145 scenarios (145 passed)
619 steps (619 passed)
```

Baseline: **145 scenarios, 619 steps, zero failures.** `docs/VERIFICATION-LEDGER.md` holds two different historical
totals (`142 scenarios / 613 steps` and `145 scenarios / 619 steps`), which is why this file exists: every scenario and
step count reported by this carrier is measured against the numbers above and against nothing else.

The log for this run was written to `dist/bdd-baseline.log` (`dist/` is ignored), so the numbers can be re-read for the
implementation report without re-running the suite.

## Expected tagged selection

`pnpm test:bdd --tags @portable --format summary` selects **0 scenarios** before task 2.1's scenarios are added, and a
Cucumber filter that matches nothing exits `0`. Every tagged gate in this carrier therefore asserts the selected count
first (exactly four after 2.1) and only then reads pass/fail status — an empty selection must never be readable as a
green result.
