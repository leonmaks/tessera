const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const crypto = require('node:crypto');
let folder, rootPath, dropped = 0;
const httpUntil = performance.now() + 60000;
function fallback(error) { try { process.stderr.write('[CEM01 V4 incomplete] ' + String(error) + '\n'); } catch {} }
try {
  const root = path.resolve(process.env.CEM01_V4_OUTPUT || 'openspec/changes/fix-cem01-navigation-startup/evidence/v4-unconfigured');
  // The launcher exclusively allocates the run root; every Node realm also gets exclusive storage.
  rootPath = root;
  folder = fs.mkdtempSync(path.join(root, process.pid + '-'));
} catch (error) { fallback(error); }
function write(name, bytes, append = false) {
  try { if (!folder) { dropped++; return false; } fs[append ? 'appendFileSync' : 'writeFileSync'](path.join(folder, name), bytes); return true; }
  catch (error) { dropped++; fallback(error); return false; }
}
function log(event, details = {}) { write('events.jsonl', JSON.stringify({ at: new Date().toISOString(), ms: performance.now(), event, ...details }) + '\n', true); }
function safe(callback) { return (...args) => { try { const p = callback(...args); if (p?.catch) void p.catch(error => log('observation-error', { error: String(error) })); } catch (error) { log('observation-error', { error: String(error) }); } }; }
function bounded(promise, label, milliseconds = 1000) {
  let timer;
  return Promise.race([promise, new Promise((_, reject) => { timer = setTimeout(() => reject(Error(label + ' observation deadline')), milliseconds); timer.unref(); })]).finally(() => clearTimeout(timer));
}
log('observer-loaded', { argv: process.argv, directory: folder });
const originalEmit = http.Server.prototype.emit;
http.Server.prototype.emit = function(event, ...args) {
  try {
    if (event === 'request' && performance.now() < httpUntil) {
      const [request, response] = args, id = crypto.randomUUID();
      log('http-start', { id, url: request.url });
      response.once('finish', safe(() => log('http-finish', { id, url: request.url, status: response.statusCode })));
      response.once('close', safe(() => log('http-close', { id, finished: response.writableFinished })));
    }
  } catch (error) { fallback(error); }
  return Reflect.apply(originalEmit, this, [event, ...args]);
};

async function attach(browser, context, page) {
  let renderer, browserSession, cancelled = false, started = false, traceStarted = false;
  let capturePromise, traceTimer, processPoll, tracingDone, traceBytes = 0, traceDropped = 0;
  const traceComplete = new Promise(resolve => { tracingDone = resolve; });
  const capture = reason => {
    if (capturePromise) return capturePromise;
    capturePromise = (async () => {
      clearTimeout(traceTimer); clearInterval(processPoll);
      log('first-profile-capture-start', { reason, started, traceStarted });
      const tasks = [];
      if (started) tasks.push((async () => {
        const result = await bounded(renderer.send('Profiler.stop'), 'first renderer CPU stop');
        if (write('first-navigation-cpu.json', JSON.stringify(result))) log('first-profile-saved', { startTime: result.profile.startTime, endTime: result.profile.endTime });
      })());
      if (traceStarted) tasks.push((async () => {
        await bounded(browserSession.send('Tracing.end'), 'browser tracing end');
        await bounded(traceComplete, 'browser tracing completion');
      })());
      const outcomes = await Promise.allSettled(tasks);
      log('first-profile-capture-end', { reason, outcomes: outcomes.map(o => ({ status: o.status, error: o.status === 'rejected' ? String(o.reason) : undefined })), traceBytes, traceDropped });
    })().catch(error => log('observation-error', { error: String(error) }));
    return capturePromise;
  };
  const setup = (async () => {
    renderer = await context.newCDPSession(page);
    if (cancelled) { void renderer.detach().catch(fallback); return; }
    browserSession = await browser.newBrowserCDPSession();
    if (cancelled) { void browserSession.detach().catch(fallback); return; }
    for (const name of ['Page.lifecycleEvent','Page.frameNavigated','Page.frameStartedLoading','Page.frameStoppedLoading','Runtime.exceptionThrown','Inspector.targetCrashed','Network.loadingFailed']) renderer.on(name, safe(data => log(name, data)));
    renderer.on('Network.requestWillBeSent', safe(data => log('request', { id: data.requestId, url: data.request.url, type: data.type })));
    renderer.on('Network.responseReceived', safe(data => log('response', { id: data.requestId, url: data.response.url, status: data.response.status })));
    renderer.on('Network.loadingFinished', safe(data => log('transfer-finished', data)));
    browserSession.on('Tracing.dataCollected', safe(({ value }) => {
      const bytes = value.map(event => JSON.stringify(event)).join('\n') + '\n';
      if (traceBytes + Buffer.byteLength(bytes) > 128 * 1024 * 1024) { traceDropped += value.length; return; }
      if (write('first-navigation-browser-trace.jsonl', bytes, true)) traceBytes += Buffer.byteLength(bytes);
      else traceDropped += value.length;
    }));
    browserSession.on('Tracing.tracingComplete', safe(data => { log('browser-tracing-complete', data); tracingDone(); }));
    for (const command of ['Network.enable','Runtime.enable','Page.enable']) { if (cancelled) return; await renderer.send(command); }
    await renderer.send('Page.setLifecycleEventsEnabled', { enabled: true });
    if (cancelled) return;
    await renderer.send('Profiler.enable');
    await renderer.send('Profiler.start'); started = true;
    if (cancelled) return;
    await browserSession.send('Tracing.start', { categories: 'v8,devtools.timeline,blink.user_timing,disabled-by-default-v8.cpu_profiler', transferMode: 'ReportEvents' }); traceStarted = true;
    if (cancelled) return;
    const originalGoto = page.goto.bind(page); let navigation = 0;
    page.goto = async function(...args) {
      const ordinal = ++navigation;
      log('goto-start', { ordinal, url: args[0], options: args[1] });
      if (ordinal === 1) {
        traceTimer = setTimeout(safe(() => capture('first-navigation-25000ms-safety-capture')), 25000); traceTimer.unref();
        processPoll = setInterval(safe(async () => {
          const result = await bounded(browserSession.send('SystemInfo.getProcessInfo'), 'browser process info');
          log('browser-processes', result);
        }), 2000); processPoll.unref();
      }
      try { const result = await originalGoto(...args); log('goto-resolved', { ordinal }); return result; }
      catch (error) { log('goto-rejected', { ordinal, error: String(error) }); throw error; }
      finally {
        if (ordinal === 1) { try { await bounded(capture('first-goto-settled-before-next-navigation'), 'aggregate capture', 1200); } catch (error) { log('capture-incomplete', { error: String(error) }); } }
        log('goto-observer-return', { ordinal });
      }
    };
    log('first-navigation-observer-ready');
  })();
  try { await bounded(setup, 'complete first navigation setup'); }
  catch (error) {
    cancelled = true; log('observer-setup-incomplete', { error: String(error) });
    clearTimeout(traceTimer); clearInterval(processPoll);
    if (traceStarted && browserSession) void browserSession.send('Tracing.end').catch(fallback);
    if (renderer) void renderer.detach().catch(fallback);
    if (browserSession) void browserSession.detach().catch(fallback);
  }
  return { capture, cleanup() { clearTimeout(traceTimer); clearInterval(processPoll); } };
}

try {
  const { createRequire } = require('node:module');
  const fromTest = createRequire(require.resolve('@playwright/test'));
  const fromPlaywright = createRequire(fromTest.resolve('playwright'));
  const { chromium } = fromPlaywright('playwright-core');
  const prototype = Object.getPrototypeOf(chromium), originalLaunch = prototype.launch;
  prototype.launch = async function(...args) {
    log('browser-launch-start'); const browser = await Reflect.apply(originalLaunch, this, args);
    log('browser-launch-complete'); browser.on('disconnected', safe(() => log('browser-disconnected')));
    try {
      const newContext = browser.newContext.bind(browser);
      browser.newContext = async function(...args) {
        const context = await newContext(...args), observers = [], newPage = context.newPage.bind(context), close = context.close.bind(context);
        context.newPage = async function(...args) {
          const page = await newPage(...args);
          let selected = false;
          try { fs.writeFileSync(path.join(rootPath, 'first-page.claim'), JSON.stringify({ pid: process.pid, at: new Date().toISOString() }), { flag: 'wx' }); selected = true; }
          catch (error) { if (error.code !== 'EEXIST') log('observation-error', { error: String(error) }); }
          if (selected) { try { observers.push(await attach(browser, context, page)); } catch (error) { log('observation-error', { error: String(error) }); } }
          return page;
        };
        context.close = async function(...args) {
          try { for (const observer of observers) { observer.cleanup(); await bounded(observer.capture('context-close'), 'context close capture', 1200); } }
          catch (error) { log('observation-error', { error: String(error) }); }
          finally { return await close(...args); }
        };
        return context;
      };
    } catch (error) { log('observation-error', { error: String(error) }); }
    return browser;
  };
} catch (error) { log('observation-error', { error: String(error) }); }
process.once('exit', () => log('observer-exit', { dropped }));
