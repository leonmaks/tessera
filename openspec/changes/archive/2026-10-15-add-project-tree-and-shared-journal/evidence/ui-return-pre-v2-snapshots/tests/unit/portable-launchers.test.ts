import { expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// add-sberos-portable-desktop (tasks 3.1, 3.2): the portable launchers are shipped assets, so their
// contract is pinned by executing them against a stub runtime binary rather than by reading them.

const SANDBOX_FLAGS = ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu-sandbox', '--seccomp-sandbox-launcher', '--no-zygote'];

function posixShell(): string {
  for (const candidate of ['C:\\Program Files\\Git\\usr\\bin\\sh.exe', 'sh']) {
    try {
      execFileSync(candidate, ['--version'], { windowsHide: true, stdio: 'ignore' });
      return candidate;
    } catch {
      // candidate unusable, try the next one
    }
  }
  throw new Error('no POSIX shell is resolvable (Git usr/bin/sh.exe or sh on PATH): deploy/Tessera.sh cannot be verified on this host');
}

function toPosix(path: string): string {
  return path.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_all, drive: string) => `/${drive.toLowerCase()}`);
}

function samePath(left: string, right: string): boolean {
  const norm = (value: string) => toPosix(value.trim()).replace(/\/+$/, '').toLowerCase();
  return norm(left) === norm(right);
}

/** A deployment folder whose runtime directory holds a recorder instead of Electron. */
function deployment(runtime: boolean): string {
  const root = mkdtempSync(join(tmpdir(), 'tessera-launcher-'));
  if (runtime) {
    mkdirSync(join(root, 'Tessera-linux-x64'));
    const binary = join(root, 'Tessera-linux-x64', 'Tessera');
    writeFileSync(binary, '#!/bin/sh\n{ echo "user=$TESSERA_USER_DATA"; echo "graph=$TESSERA_GRAPH_PATH"; } > record.txt\n', 'utf8');
    // The real deployment has to do the same thing: an archive written on Windows carries no exec bit.
    chmodSync(binary, 0o755);
  }
  // The launcher lives next to the runtime it starts, so the copy under test sits inside the folder.
  copyFileSync('deploy/Tessera.sh', join(root, 'Tessera.sh'));
  return root;
}

function launchSh(root: string, extraEnv: NodeJS.ProcessEnv = {}): { status: number | null; output: string; record: string | undefined } {
  const run = spawnSync(posixShell(), [toPosix(join(root, 'Tessera.sh'))], { cwd: root, encoding: 'utf8', timeout: 60_000, windowsHide: true, env: { ...process.env, ...extraEnv } });
  const recordPath = join(root, 'record.txt');
  return {
    status: run.status,
    output: `${run.stdout ?? ''}${run.stderr ?? ''}${run.error?.message ?? ''}`,
    record: existsSync(recordPath) ? readFileSync(recordPath, 'utf8') : undefined,
  };
}

function variable(record: string | undefined, name: string): string {
  return (record ?? '').split('\n').find((line) => line.startsWith(`${name}=`))?.slice(name.length + 1) ?? '';
}

/**
 * The Windows case starts a real native binary copied out of this very process, and Windows keeps the
 * image mapped briefly after it exits, so an immediate delete races the loader rather than the product.
 */
function removeDeployment(root: string): void {
  for (let attempt = 0; attempt < 60; attempt++) {
    try {
      rmSync(root, { recursive: true, force: true, maxRetries: 3 });
      return;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== 'EBUSY' && code !== 'EPERM' && code !== 'ENOTEMPTY') throw error;
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    }
  }
  rmSync(root, { recursive: true, force: true, maxRetries: 5 });
}

it('the Linux launcher points the runtime at the profile and graph inside the deployment folder', () => {
  expect(existsSync('deploy/Tessera.sh'), 'fail-first: deploy/Tessera.sh does not exist yet').toBe(true);
  const root = deployment(true);
  try {
    const result = launchSh(root);
    expect(result.record, `the recorder never ran (exit ${result.status}): ${result.output}`).toBeTruthy();
    expect(samePath(variable(result.record, 'user'), join(root, 'profile')), `TESSERA_USER_DATA wrong (exit ${result.status}, output ${result.output})`).toBe(true);
    expect(samePath(variable(result.record, 'graph'), join(root, 'data', 'graph.sqlite')), `TESSERA_GRAPH_PATH wrong (exit ${result.status}, output ${result.output})`).toBe(true);
  } finally {
    removeDeployment(root);
  }
});

it('the Linux launcher leaves an explicitly chosen data location alone', () => {
  expect(existsSync('deploy/Tessera.sh'), 'fail-first: deploy/Tessera.sh does not exist yet').toBe(true);
  const root = deployment(true);
  try {
    const result = launchSh(root, { TESSERA_USER_DATA: 'P:/elsewhere/profile', TESSERA_GRAPH_PATH: 'P:/elsewhere/graph.sqlite' });
    expect(variable(result.record, 'user')).toBe('P:/elsewhere/profile');
    expect(variable(result.record, 'graph')).toBe('P:/elsewhere/graph.sqlite');
  } finally {
    removeDeployment(root);
  }
});

it('the Linux launcher refuses a deployment folder with no runtime, naming the path', () => {
  expect(existsSync('deploy/Tessera.sh'), 'fail-first: deploy/Tessera.sh does not exist yet').toBe(true);
  const root = deployment(false);
  try {
    const result = launchSh(root);
    expect(result.status, `output: ${result.output}`).not.toBe(0);
    expect(result.record).toBeUndefined();
    expect(result.output).toMatch(/Tessera-linux-x64/);
  } finally {
    removeDeployment(root);
  }
});

it('neither portable launcher turns off renderer process isolation', () => {
  expect(existsSync('deploy/Tessera.sh'), 'fail-first: deploy/Tessera.sh does not exist yet').toBe(true);
  for (const file of ['deploy/Tessera.sh', 'deploy/Tessera.cmd']) {
    const script = readFileSync(file, 'utf8');
    for (const flag of SANDBOX_FLAGS) expect(script, `${file} must never pass ${flag}`).not.toContain(flag);
    expect(script, `${file} must not offer an opt-out of process isolation`).not.toMatch(/ALLOW(_)?NO(_)?SANDBOX/i);
  }
  // .gitattributes keeps *.sh at LF, but a CR byte would still make the script unrunnable on the target.
  expect(readFileSync('deploy/Tessera.sh', 'utf8')).not.toContain('\r');
});

it('the Windows launcher points the runtime at the profile and graph inside the deployment folder', { timeout: 120_000 }, () => {
  // The shipped script only execs Tessera-win32-x64\Tessera.exe, so the recorder has to be a real
  // native binary: a copy of this very node executable, told by NODE_OPTIONS to write what it saw.
  const root = mkdtempSync(join(tmpdir(), 'tessera-launcher-win-'));
  try {
    mkdirSync(join(root, 'Tessera-win32-x64'));
    copyFileSync(process.execPath, join(root, 'Tessera-win32-x64', 'Tessera.exe'));
    copyFileSync('deploy/Tessera.cmd', join(root, 'Tessera.cmd'));
    const recordPath = join(root, 'record.txt');
    writeFileSync(join(root, 'recorder.cjs'), `require('node:fs').writeFileSync(${JSON.stringify(recordPath)}, 'user=' + process.env.TESSERA_USER_DATA + '\\ngraph=' + process.env.TESSERA_GRAPH_PATH + '\\n');process.exit(0);\n`, 'utf8');
    const run = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', 'Tessera.cmd'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 60_000,
      windowsHide: true,
      shell: true,
      env: { ...process.env, NODE_OPTIONS: `--require ${join(root, 'recorder.cjs')}` },
    });
    for (let wait = 0; wait < 120 && !existsSync(recordPath); wait++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
    const record = existsSync(recordPath) ? readFileSync(recordPath, 'utf8') : '';
    const context = `exit=${run.status} cwd=${process.cwd()} root=${root} stdout=${JSON.stringify(run.stdout)} stderr=${JSON.stringify(run.stderr)} error=${run.error?.message ?? 'none'} listing=${JSON.stringify(readdirSync(root))}`;
    expect(samePath(variable(record, 'user'), join(root, 'profile')), `record=${JSON.stringify(record)} ${context}`).toBe(true);
    expect(samePath(variable(record, 'graph'), join(root, 'data', 'graph.sqlite')), `record=${JSON.stringify(record)} ${context}`).toBe(true);
  } finally {
    removeDeployment(root);
  }
});

it('the Windows launcher refuses a deployment folder with no runtime, naming the path', () => {
  const root = mkdtempSync(join(tmpdir(), 'tessera-launcher-win-'));
  try {
    copyFileSync('deploy/Tessera.cmd', join(root, 'Tessera.cmd'));
    const run = spawnSync(process.env.ComSpec ?? 'cmd.exe', ['/d', '/s', '/c', 'Tessera.cmd'], { cwd: root, encoding: 'utf8', timeout: 60_000, windowsHide: true, shell: true });
    expect(run.status).not.toBe(0);
    expect(`${run.stdout}${run.stderr}`).toMatch(/Tessera-win32-x64/);
  } finally {
    removeDeployment(root);
  }
});
