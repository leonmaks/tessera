# R9 focused stop: validator format defect, native BDD PASS

R9focused preserved FAIL at bdd-row-dom, native exit0/validationExit1. Prior focused units/originalRTS216/exactID/adjacent7session/originalRTS216BDD allPASS. New Cucumber run completed2scenarios,8reportedsteps,8hooks, allpassed. No remaining R9 stage ran.

ValidatorV1 expected3 entries in scenario.steps and a nonempty scenario.before array. Pinned Cucumber13.3 JSON actually has3 Given/When/Then behavior entries plus1 hidden Before hook in steps; scenario.before is absent. This explains the false rejection. Original feature has3 behaviors per scenario; no behavior or hook should be dropped, no test/fixture altered.

V2 requires exact2scenario names/feature URI, exact3behavior names and keywords in order, exactly1hiddenBefore/scenario, all4entries passed plus any before/after arrays passed. It additionally validates native log totals8hooks/2scenarios/8reportedsteps allpassed. Real saved report/log form the positive fixture; six negative cases reject failedhook,skippedbehavior,missingstep,duplicatescenario,changedbehavior and failedhooksummary. No prior validator/report/receipt is overwritten. New read-only validation may qualify the unchanged native PASS, not change the original focused FAIL to PASS.

Require a fresh independent continuation review before unrun R9remaining. Only this evidence-validator repair is new; ten native source/regression files remain frozen, no new production scope/algorithm/dependency changes or acceptance retry. Original zero retries/fixtures/budgets and all full309/88/benchmark/BDD/parity/verify/desktop7/strict/integrity/POST obligations remain. Preserve R5FAILunknown/CEM01/all priorFAILs; large captures stay paused.
