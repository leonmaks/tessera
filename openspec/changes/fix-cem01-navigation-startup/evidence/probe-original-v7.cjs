// Instrumentation contract probe using fake browser objects; never launches a browser.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { EventEmitter } = require('node:events');
const output = process.argv[2]; assert(output);
async function probe(mode) {
  const modeOutput = path.join(output, mode); fs.mkdirSync(modeOutput);
  let ordinal = 0;
  const sentinel = Error('original navigation failure');
  const renderer = new EventEmitter(), browserSession = new EventEmitter();
  renderer.detach = browserSession.detach = async () => {};
  renderer.send = async command => {
    if (mode === 'setup-failure') throw Error('diagnostic setup failure');
    if (command === 'Profiler.stop') return { profile: { startTime: 1, endTime: 2, nodes: [{ callFrame: { functionName: 'document-' + ordinal } }] } };
    return {};
  };
  browserSession.send = async command => { if (command === 'Tracing.end') browserSession.emit('Tracing.tracingComplete', {}); return {}; };
  const page = { async goto() { ordinal++; if (mode === 'original-failure') throw sentinel; return ordinal; } };
  const context = { async newPage() { return page; }, async newCDPSession() { return renderer; }, async close() {} };
  const nativeGoto=page.goto.bind(page);
  class FakeBrowser extends EventEmitter { async newContext() { const freshPage={goto:nativeGoto}; return {...context, async newPage(){ return freshPage; }}; } async newBrowserCDPSession() { return browserSession; } }
  class FakeType { async launch() { return new FakeBrowser(); } }
  const chromium = new FakeType();
  function fakeRequire(name) {
    if (name === 'node:module') return { createRequire() { const lookup = () => ({ chromium }); lookup.resolve = name => name; return lookup; } };
    if (name === 'node:http') return { Server: class { emit() {} } };
    return require(name);
  }
  fakeRequire.resolve = name => name;
  const fakeProcess = { pid: process.pid, argv: ['instrumentation-contract-probe', mode], env: { CEM01_V4_OUTPUT: modeOutput }, stderr: process.stderr, once() {} };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, 'observe-original-v7.cjs'), 'utf8'), { require: fakeRequire, process: fakeProcess, performance, setTimeout, clearTimeout, setInterval, clearInterval, Buffer });
  const browser = await chromium.launch(), observedContext = await browser.newContext(), observedPage = await observedContext.newPage();
  if (mode === 'original-failure') await assert.rejects(observedPage.goto('/first'), error => error === sentinel);
  else { assert.equal(await observedPage.goto('/first'), 1); assert.equal(await observedPage.goto('/second'), 2); }
  await observedContext.close();
  const nextContext = await browser.newContext(), nextPage = await nextContext.newPage();
  if (mode !== 'original-failure') await nextPage.goto('/another-test-page');
  await nextContext.close();
  return mode;
}
(async () => {
  const modes = [];
  for (const mode of ['first-profile-preserved','original-failure','setup-failure']) modes.push(await probe(mode));
  const profiles = fs.readdirSync(output).flatMap(mode => fs.readdirSync(path.join(output, mode), { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(output, mode, d.name, 'first-navigation-cpu.json'))).filter(file => fs.existsSync(file));
  assert.equal(profiles.length, 2);
  for (const file of profiles) assert.equal(JSON.parse(fs.readFileSync(file)).profile.nodes[0].callFrame.functionName, 'document-1');
  process.stdout.write(JSON.stringify({ status: 'PROBE_PASS', modes, profiles: profiles.length, browserExecuted: false }) + '\n');
})().catch(error => { process.stderr.write(String(error.stack) + '\n'); process.exitCode = 1; });
