import assert from "node:assert/strict";
import { After, Given, Then, When } from "@cucumber/cucumber";
import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join } from "node:path";

interface PortableW {
  root?: string;
  runtimePresent?: boolean;
  status?: number | null;
  output?: string;
  record: string | undefined;
  allowed?: boolean;
}

const LAUNCHER = "deploy/Tessera.sh";
const WINDOWS_LAUNCHER = "deploy/Tessera.cmd";
const SANDBOX_FLAGS = ["--no-sandbox", "--disable-setuid-sandbox", "--disable-gpu-sandbox", "--seccomp-sandbox-launcher", "--no-zygote"];

function posixShell(): string {
  for (const candidate of ["C:\\Program Files\\Git\\usr\\bin\\sh.exe", "sh"]) {
    try {
      execFileSync(candidate, ["--version"], { windowsHide: true, stdio: "ignore" });
      return candidate;
    } catch {
      // candidate unusable, try the next one
    }
  }
  throw new Error("fail-first: no POSIX shell is resolvable (Git usr/bin/sh.exe or sh on PATH), so deploy/Tessera.sh cannot be exercised");
}

function toPosix(path: string): string {
  return path.replace(/\\/g, "/").replace(/^([A-Za-z]):/, (_all, drive: string) => `/${drive.toLowerCase()}`);
}

// Git-for-Windows hands a script `/c/…` values while this process thinks in `C:\…`.
function samePath(left: string, right: string): boolean {
  const norm = (value: string) => toPosix(value.trim().replace(/^\/cygdrive\/([a-z])/i, (_a, d: string) => `/${d}`)).replace(/\/+$/, "").toLowerCase();
  return norm(left) === norm(right);
}

function launcherScript(): string {
  if (!existsSync(LAUNCHER)) throw new Error(`fail-first: ${LAUNCHER} does not exist yet, so no portable launch contract can be observed`);
  return readFileSync(LAUNCHER, "utf8");
}

Given("a deployment folder holding the Linux runtime with an echo binary", function (this: PortableW) {
  launcherScript();
  this.root = mkdtempSync(join(tmpdir(), "tessera-bdd-portable-"));
  mkdirSync(join(this.root, "Tessera-linux-x64"));
  const binary = join(this.root, "Tessera-linux-x64", "Tessera");
  writeFileSync(
    binary,
    '#!/bin/sh\n{ echo "user=$TESSERA_USER_DATA"; echo "graph=$TESSERA_GRAPH_PATH"; } > record.txt\n',
    "utf8",
  );
  // Same step a real deployment has to take: an archive written on Windows carries no exec bit.
  chmodSync(binary, 0o755);
  copyFileSync(LAUNCHER, join(this.root, "Tessera.sh"));
  this.runtimePresent = true;
});

Given("a deployment folder without a runtime", function (this: PortableW) {
  launcherScript();
  this.root = mkdtempSync(join(tmpdir(), "tessera-bdd-portable-"));
  copyFileSync(LAUNCHER, join(this.root, "Tessera.sh"));
  this.runtimePresent = false;
});

When("the Linux portable launcher starts from that folder", function (this: PortableW) {
  launcherScript();
  const run = spawnSync(posixShell(), [toPosix(join(this.root!, "Tessera.sh"))], { cwd: this.root, encoding: "utf8", timeout: 60_000, windowsHide: true });
  this.status = run.status;
  this.output = `${run.stdout ?? ""}${run.stderr ?? ""}${run.error?.message ?? ""}`;
  const record = join(this.root!, "record.txt");
  this.record = existsSync(record) ? readFileSync(record, "utf8") : undefined;
});

Then("the runtime receives the deployment profile directory as its user data location", function (this: PortableW) {
  assert.ok(this.record, `the runtime binary never recorded its environment (exit ${this.status}): ${this.output}`);
  const line = this.record.split("\n").find((entry) => entry.startsWith("user=")) ?? "";
  assert.ok(samePath(line.slice("user=".length), join(this.root!, "profile")), `TESSERA_USER_DATA=${line} expected ${join(this.root!, "profile")}`);
});

Then("the runtime receives the deployment data directory as its graph path", function (this: PortableW) {
  assert.ok(this.record, `the runtime binary never recorded its environment (exit ${this.status}): ${this.output}`);
  const line = this.record.split("\n").find((entry) => entry.startsWith("graph=")) ?? "";
  assert.ok(samePath(line.slice("graph=".length), join(this.root!, "data", "graph.sqlite")), `TESSERA_GRAPH_PATH=${line} expected ${join(this.root!, "data", "graph.sqlite")}`);
});

Then("the Linux portable launcher script refuses any sandbox-disabling option", function (this: PortableW) {
  const script = launcherScript();
  for (const flag of SANDBOX_FLAGS) assert.ok(!script.includes(flag), `${LAUNCHER} must never pass ${flag}`);
  assert.ok(!/ALLOW(_)?NO(_)?SANDBOX/i.test(script), `${LAUNCHER} must not offer an environment opt-out of process isolation`);
  assert.ok(!script.includes("\r"), `${LAUNCHER} must stay free of CR bytes so it remains runnable on the target`);
});

Then("the Windows portable launcher script refuses any sandbox-disabling option", function () {
  const script = readFileSync(WINDOWS_LAUNCHER, "utf8");
  for (const flag of SANDBOX_FLAGS) assert.ok(!script.includes(flag), `${WINDOWS_LAUNCHER} must never pass ${flag}`);
  assert.ok(!/ALLOW(_)?NO(_)?SANDBOX/i.test(script), `${WINDOWS_LAUNCHER} must not offer an environment opt-out of process isolation`);
});

Then("the launcher fails with a non-zero exit naming the runtime path it expected", function (this: PortableW) {
  assert.equal(this.runtimePresent, false);
  assert.notEqual(this.status, 0, `a deployment folder without a runtime must not look launched (output: ${this.output})`);
  assert.match(this.output ?? "", /Tessera-linux-x64/, `the refusal must name the runtime path it looked for, got: ${this.output}`);
});

When("the packaged desktop scenario {string} runs as the only selected test", { timeout: 300_000 }, function (this: PortableW, scenario: string) {
  const cli = createRequire(import.meta.url).resolve("@playwright/test/cli");
  const run = spawnSync(process.execPath, [cli, "test", "--config", "playwright.electron.config.ts", "--grep", scenario], { windowsHide: true, encoding: "utf8", timeout: 280_000 });
  const out = `${run.stdout}\n${run.stderr}`;
  // A filter that matches nothing prints "No tests found" and can still exit 0, so the selection count is asserted before any status.
  assert.match(out, /Running 1 test/, `expected exactly one selected desktop test, got:\n${out}`);
  assert.equal(run.status, 0, out);
  this.allowed = true;
});

After({ tags: "@portable" }, function (this: PortableW) {
  if (this.root) rmSync(this.root, { recursive: true, force: true, maxRetries: 3 });
});
