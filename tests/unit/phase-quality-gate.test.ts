import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

const script = "scripts/phase-quality-gate.mjs";
const absoluteScript = resolve(process.cwd(), script);
// Fixtures create a real git repo; on Windows hosts with file-indexing/AV the git
// commit can exceed vitest's 5s default. Give fixture-based tests a generous budget.
const FIXTURE_TIMEOUT = 60000;

function hashFile(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function createFixture(status: "HANDOFF_REQUIRED" | "PLANNING" | "VERIFICATION" = "PLANNING"): string {
  const root = mkdtempSync(join(tmpdir(), "tessera-phase-gate-"));
  mkdirSync(join(root, "docs/phase-control"), { recursive: true });
  mkdirSync(join(root, "openspec/changes/fixture/evidence"), { recursive: true });
  writeFileSync(join(root, "openspec/changes/fixture/proposal.md"), "# Proposal\n");
  writeFileSync(join(root, "openspec/changes/fixture/design.md"), "# Design\n");
  writeFileSync(join(root, "openspec/changes/fixture/tasks.md"), "# Tasks\n");
  writeFileSync(
    join(root, "docs/phase-control/CURRENT_PHASE.md"),
    `ACTIVE_CHANGE: fixture\nACTIVE_PHASE: 00\nPHASE_STATUS: ${status}\nBASE_COMMIT: <BASE>\nIMPLEMENTATION_MODEL: Qwen3.8-Flash-Next-262k\nTEST_FIX_MODEL: DeepSeek-V4-Flash-0731-262k\nREVIEW_MODEL: DeepSeek-V4-Flash-0731-262k\nPRE_IMPLEMENTATION_GATE: REQUIRED\nPOST_IMPLEMENTATION_GATE: REQUIRED\nNEXT_PHASE_ALLOWED: false\nARCHIVE_ALLOWED: false\n\nIMPLEMENTATION_SCOPE:\n- src/**\n\nPROCESS_CONTROL_SCOPE:\n- docs/phase-control/CURRENT_PHASE.md\n- openspec/changes/fixture/**\n`,
  );
  initGitRepo(root);
  return root;
}

function initGitRepo(root: string): void {
  // On this host an antivirus/search-indexer pass can delete the just-created .git tree between `git commit`
  // and the read-back: the commit exits 0 while HEAD ends up unborn, so the fixture fails for an
  // environmental reason. Retry the bootstrap instead of weakening any assertion.
  const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
  for (let attempt = 1; ; attempt += 1) {
    execFileSync("git", ["init", "-q", "-b", "main"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["add", "-A"], { cwd: root, stdio: "ignore" });
    execFileSync("git", ["-c", "user.email=test@example.com", "-c", "user.name=test", "commit", "-q", "-m", "fixture baseline"], {
      cwd: root,
      stdio: "ignore",
    });
    try {
      const head = execFileSync("git", ["rev-parse", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
      writeFileSync(control, readFileSync(control, "utf8").replace("<BASE>", head));
      return;
    } catch (error) {
      if (attempt >= 3) throw error;
    }
  }
}

function runGate(root: string, mode: "--pre" | "--post") {
  const result = spawnSync(process.execPath, [absoluteScript, mode], { cwd: root, encoding: "utf8" });
  return { ...result, output: `${result.stdout}\n${result.stderr}` };
}

function removeFixture(root: string): void {
  if (process.platform === "win32") {
    // Node's rmSync cannot traverse the hidden/read-only .git tree that git commits
    // (EPERM with the \\?\ prefix), but attrib + rd /s /q handles it. Non-Windows uses rmSync.
    try {
      execFileSync("attrib", ["-h", "-s", "-r", "-a", "/s", "/d", ".\\*"], { cwd: root, stdio: "ignore" });
      spawnSync("cmd.exe", ["/d", "/s", "/c", "rd", "/s", "/q", root], { stdio: "ignore" });
      return;
    } catch {
      // fall through to rmSync
    }
  }
  rmSync(root, { recursive: true, force: true });
}

function writeReview(root: string, kind: "pre" | "post", overrides: Record<string, unknown> = {}) {
  const controlFile = join(root, "docs/phase-control/CURRENT_PHASE.md");
  const report: Record<string, unknown> = {
    gateStatus: "PASS",
    changeName: "fixture",
    phase: "00",
    reviewerContext: "fresh-read-only",
    reviewSession: `${kind}-fixture-review`,
    reviewerModel: "DeepSeek-V4-Flash-0731-262k",
    implementationModel: "Qwen3.8-Flash-Next-262k",
    reviewedArtifacts: { "docs/phase-control/CURRENT_PHASE.md": hashFile(controlFile) },
    preconditions: ["OpenSpec plan is frozen"],
  };
  if (kind === "post") {
    report.openSpecVerify = "PASS";
    report.machineGate = "PASS";
    report.parity = "PASS";
    report.verification = [{ command: "pnpm verify", status: "PASS" }];
    report.postconditions = ["All exit criteria are evidenced"];
    report.archiveAllowed = true;
  }
  Object.assign(report, overrides);
  writeFileSync(join(root, `openspec/changes/fixture/evidence/${kind}-implementation-gate.json`), JSON.stringify(report));
}

describe("phase quality gate", () => {
  it("passes the locked handoff audit and reports the implementation lock", () => {
    const root = createFixture("HANDOFF_REQUIRED");
    try {
      const result = spawnSync(process.execPath, [absoluteScript, "--audit"], { cwd: root, encoding: "utf8" });
      expect(result.status).toBe(0);
      expect(result.stdout).toContain("IMPLEMENTATION_LOCKED: true");
      expect(result.stdout).toContain("GATE_STATUS: PASS");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects PRE while the repository is awaiting handoff approval", () => {
    const root = createFixture("HANDOFF_REQUIRED");
    try {
      const result = spawnSync(process.execPath, [absoluteScript, "--pre"], { cwd: root, encoding: "utf8" });
      const output = `${result.stdout}\n${result.stderr}`;
      expect(result.status).toBe(1);
      expect(output).toContain("handoff is locked");
      expect(output).toContain("GATE_STATUS: FAIL");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects missing PRE evidence", () => {
    const root = createFixture();
    try {
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("missing pre review report");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects stale fingerprints", () => {
    const root = createFixture();
    try {
      writeReview(root, "pre", { reviewedArtifacts: { "docs/phase-control/CURRENT_PHASE.md": "0".repeat(64) } });
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("stale fingerprint");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects a review with an empty reviewedArtifacts map", () => {
    const root = createFixture();
    try {
      writeReview(root, "pre", { reviewedArtifacts: {} });
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("at least one fingerprinted artifact is required");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("fails closed when scope checking cannot read Git metadata", () => {
    const root = createFixture();
    try {
      const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
      writeFileSync(control, readFileSync(control, "utf8").replace(/BASE_COMMIT: [0-9a-f]+/, "BASE_COMMIT: 0000000000000000000000000000000000000000"));
      writeReview(root, "pre");
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("scope drift could not be checked");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("accepts a same-model review under the single-model policy", () => {
    const root = createFixture();
    try {
      writeReview(root, "pre", {
        implementationModel: "DeepSeek-V4-Flash-0731-262k",
        reviewerModel: "DeepSeek-V4-Flash-0731-262k",
      });
      const result = runGate(root, "--pre");
      expect(result.status).toBe(0);
      expect(result.output).toContain("GATE_STATUS: PASS");
      expect(result.output).not.toContain("reviewer and implementation model must differ");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects review evidence below the required review tier", () => {
    const root = createFixture();
    try {
      writeReview(root, "pre", { reviewerModel: "Qwen3.8-Flash-Next-262k" });
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("reviewer model is below required review level");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("accepts the honestly available tier-2 review class recorded in the control record", () => {
    const root = createFixture();
    try {
      const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
      writeFileSync(control, readFileSync(control, "utf8").replace("REVIEW_MODEL: DeepSeek-V4-Flash-0731-262k", "REVIEW_MODEL: Qwen3.8-Flash-Next-262k"));
      writeReview(root, "pre", { reviewerModel: "Qwen3.8-Flash-Next-262k" });
      const result = runGate(root, "--pre");
      expect(result.output).not.toContain("MODEL_SWITCH_REQUIRED");
      expect(result.status).toBe(0);
      expect(result.output).toContain("GATE_STATUS: PASS");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("still rejects a reviewer below the tier-2 floor", () => {
    const root = createFixture();
    try {
      const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
      writeFileSync(control, readFileSync(control, "utf8").replace("REVIEW_MODEL: DeepSeek-V4-Flash-0731-262k", "REVIEW_MODEL: Qwen3.8-Flash-Next-262k"));
      writeReview(root, "pre", { reviewerModel: "Unknown-Model-1.0" });
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("reviewer model is below required review level");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("accepts a complete independent POST checkpoint", () => {
    const root = createFixture("VERIFICATION");
    try {
      writeReview(root, "pre");
      writeReview(root, "post");
      const result = runGate(root, "--post");
      expect(result.status).toBe(0);
      expect(result.output).toContain("GATE_STATUS: PASS");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects files changed outside the approved scope", () => {
    const root = createFixture();
    try {
      const baseline = execFileSync("git", ["rev-list", "--max-parents=0", "HEAD"], { cwd: root, encoding: "utf8" }).trim();
      writeFileSync(join(root, "out-of-scope.txt"), "leak");
      execFileSync("git", ["add", "-A"], { cwd: root, stdio: "ignore" });
      execFileSync("git", ["-c", "user.email=test@example.com", "-c", "user.name=test", "commit", "-q", "-m", "out of scope"], {
        cwd: root,
        stdio: "ignore",
      });
      const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
      writeFileSync(control, readFileSync(control, "utf8").replace(/BASE_COMMIT: [0-9a-f]+/, `BASE_COMMIT: ${baseline}`));
      writeReview(root, "pre");
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("changed outside approved implementation/process scope");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("reports MODEL_SWITCH_REQUIRED when the recorded model is below the phase tier", () => {
    const root = createFixture();
    try {
      const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
      writeFileSync(control, readFileSync(control, "utf8").replace("IMPLEMENTATION_MODEL: Qwen3.8-Flash-Next-262k", "IMPLEMENTATION_MODEL: Unknown-Model-1.0"));
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("MODEL_SWITCH_REQUIRED");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("rejects a POST report with a failed OpenSpec Verify step", () => {
    const root = createFixture("VERIFICATION");
    try {
      writeReview(root, "pre");
      writeReview(root, "post", { openSpecVerify: "FAIL" });
      const result = runGate(root, "--post");
      expect(result.status).toBe(1);
      expect(result.output).toContain("openSpecVerify must be PASS");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("blocks premature next-phase advancement", () => {
    const root = createFixture();
    try {
      const control = join(root, "docs/phase-control/CURRENT_PHASE.md");
      writeFileSync(control, readFileSync(control, "utf8").replace("NEXT_PHASE_ALLOWED: false", "NEXT_PHASE_ALLOWED: true"));
      const result = runGate(root, "--pre");
      expect(result.status).toBe(1);
      expect(result.output).toContain("NEXT_PHASE_ALLOWED must remain false");
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);

  it("emits exactly one machine-readable gate status", () => {
    const root = createFixture("HANDOFF_REQUIRED");
    try {
      const output = execFileSync(process.execPath, [absoluteScript, "--audit"], { cwd: root, encoding: "utf8" });
      expect(output.match(/^GATE_STATUS: (PASS|FAIL)$/gm)).toEqual(["GATE_STATUS: PASS"]);
    } finally {
      removeFixture(root);
    }
  }, FIXTURE_TIMEOUT);
});
