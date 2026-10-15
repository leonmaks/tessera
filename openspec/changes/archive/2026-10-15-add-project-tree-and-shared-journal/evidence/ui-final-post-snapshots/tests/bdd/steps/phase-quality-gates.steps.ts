import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Then, When, Before, After } from "@cucumber/cucumber";
import { expect } from "vitest";

/**
 * The gate scenarios assert the gate tool's handoff behavior. They run against a
 * disposable fixture repo that is placed in HANDOFF_REQUIRED, instead of the live
 * (possibly activated) repository, so the assertions stay deterministic and do not
 * depend on the current phase-control state.
 */
interface PhaseGateWorld {
  output?: string;
  status?: number | null;
  fixture?: string;
}

const GATE_SCRIPT = "scripts/phase-quality-gate.mjs";

function makeHandoffFixture(): string {
  const root = mkdtempSync(join(tmpdir(), "tessera-bdd-gate-"));
  mkdirSync(join(root, "docs/phase-control"), { recursive: true });
  mkdirSync(join(root, "openspec/changes/fixture"), { recursive: true });
  writeFileSync(join(root, "openspec/changes/fixture/proposal.md"), "# Proposal\n");
  writeFileSync(join(root, "openspec/changes/fixture/design.md"), "# Design\n");
  writeFileSync(join(root, "openspec/changes/fixture/tasks.md"), "# Tasks\n");
  writeFileSync(
    join(root, "docs/phase-control/CURRENT_PHASE.md"),
    "ACTIVE_CHANGE: fixture\nACTIVE_PHASE: 00\nPHASE_STATUS: HANDOFF_REQUIRED\nBASE_COMMIT: NOT_SET\nIMPLEMENTATION_MODEL: Qwen3.8-Flash-Next-262k\nTEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k\nREVIEW_MODEL: DeepSeek-V4-Flash-0731-262k\nPRE_IMPLEMENTATION_GATE: REQUIRED\nPOST_IMPLEMENTATION_GATE: REQUIRED\nNEXT_PHASE_ALLOWED: false\nARCHIVE_ALLOWED: false\n",
  );
  return root;
}

function removeFixture(root: string | undefined): void {
  if (!root) return;
  try {
    if (process.platform === "win32") {
      execFileSync("attrib", ["-h", "-s", "-r", "-a", "/s", "/d", root], { stdio: "ignore" });
      spawnSync("cmd.exe", ["/d", "/s", "/c", "rd", "/s", "/q", root], { stdio: "ignore" });
      return;
    }
  } catch {
    // fall through
  }
  rmSync(root, { recursive: true, force: true });
}

Before("@phase-quality-gates", function (this: PhaseGateWorld) {
  this.fixture = makeHandoffFixture();
});

After("@phase-quality-gates", function (this: PhaseGateWorld) {
  removeFixture(this.fixture);
});

When(/^the phase (audit|PRE) gate runs$/, function (this: PhaseGateWorld, mode: string) {
  if (!this.fixture) throw new Error("phase gate fixture not initialized");
  const argument = mode === "PRE" ? "--pre" : "--audit";
  const result = spawnSync(process.execPath, [join(process.cwd(), GATE_SCRIPT), argument], { cwd: this.fixture, encoding: "utf8" });
  this.status = result.status;
  this.output = `${result.stdout}\n${result.stderr}`;
});

Then("the phase gate passes", function (this: PhaseGateWorld) {
  expect(this.status).toBe(0);
  expect(this.output).toContain("GATE_STATUS: PASS");
});

Then("the phase gate fails", function (this: PhaseGateWorld) {
  expect(this.status).toBe(1);
  expect(this.output).toContain("GATE_STATUS: FAIL");
});

Then("implementation is reported as locked", function (this: PhaseGateWorld) {
  expect(this.output).toContain("IMPLEMENTATION_LOCKED: true");
});

Then("the phase gate explains that handoff approval is required", function (this: PhaseGateWorld) {
  expect(this.output).toContain("handoff is locked");
});

When("the phase audit gate runs against a control record whose REVIEW_MODEL is {string}", function (this: PhaseGateWorld, model: string) {
  if (!this.fixture) throw new Error("phase gate fixture not initialized");
  const control = join(this.fixture, "docs/phase-control/CURRENT_PHASE.md");
  writeFileSync(control, readFileSync(control, "utf8").replace(/REVIEW_MODEL: .+/, `REVIEW_MODEL: ${model}`));
  const result = spawnSync(process.execPath, [join(process.cwd(), GATE_SCRIPT), "--audit"], { cwd: this.fixture, encoding: "utf8" });
  this.status = result.status;
  this.output = `${result.stdout}\n${result.stderr}`;
});

Then("the phase gate recommends {string} for review", function (this: PhaseGateWorld, model: string) {
  expect(this.output).toContain(`review=${model}`);
});