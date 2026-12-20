const fs = require('node:fs'), path = require('node:path');
function lines(file) {
  const errors = [], rows = [];
  if (!fs.existsSync(file)) return { rows, errors: ['missing ' + file] };
  for (const line of fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/).filter(Boolean)) {
    try { rows.push(JSON.parse(line)); } catch { errors.push('incomplete JSON line in ' + file); }
  }
  return { rows, errors };
}
function samplerStatus(rows, now = Date.now()) {
  const last = rows.at(-1);
  return !!last && last.api === 'psapi!GetPerformanceInfo' && last.commitBytes > 0 && last.commitLimitBytes >= last.commitBytes && now - Date.parse(last.at) >= 0 && now - Date.parse(last.at) <= 5000;
}
function assessNavigation(events, profile, traceExists) {
  const ready = events.findIndex(e => e.event === 'first-navigation-observer-ready');
  const first = events.findIndex(e => e.event === 'goto-start' && e.ordinal === 1);
  const saved = events.findIndex(e => e.event === 'first-profile-saved');
  const returned = events.findIndex(e => e.event === 'goto-observer-return' && e.ordinal === 1);
  const second = events.findIndex(e => e.event === 'goto-start' && e.ordinal === 2);
  const capture = events.find(e => e.event === 'first-profile-capture-end');
  const errors = events.filter(e => ['observer-setup-incomplete','observation-error','capture-incomplete'].includes(e.event));
  return ready >= 0 && first > ready && saved > first && returned > saved && (second < 0 || saved < second) &&
    !!profile?.nodes?.length && !!profile.samples?.length && profile.endTime > profile.startTime && traceExists &&
    events.some(e => e.event === 'browser-tracing-complete') && !!capture && capture.traceDropped === 0 &&
    capture.outcomes.length === 2 && capture.outcomes.every(o => o.status === 'fulfilled') && errors.length === 0;
}
module.exports = { samplerStatus, assessNavigation };
if (require.main === module) {
  const [run, mode] = process.argv.slice(2);
  const samples = lines(path.join(run, 'commit.jsonl'));
  const currentSamplerValid = samplerStatus(samples.rows);
  const result = { mode, at: new Date().toISOString(), samplerValid: currentSamplerValid, sampleParseErrors: samples.errors, complete: currentSamplerValid };
  if (mode === 'after-target') {
    result.pages = [];
    for (const dir of fs.readdirSync(path.join(run, 'observers'))) {
      const base = path.join(run, 'observers', dir), read = lines(path.join(base, 'events.jsonl'));
      if (!read.rows.some(e => e.event === 'goto-start')) continue;
      let profile;
      try { profile = JSON.parse(fs.readFileSync(path.join(base, 'first-navigation-cpu.json'), 'utf8')).profile; } catch {}
      const trace = path.join(base, 'first-navigation-browser-trace.jsonl');
      result.pages.push({ directory: dir, complete: !read.errors.length && assessNavigation(read.rows, profile, fs.existsSync(trace) && fs.statSync(trace).size > 0), events: read.rows.length, parseErrors: read.errors });
    }
    result.complete = result.complete && !samples.errors.length && result.pages.length === 1 && result.pages[0].complete;
  }
  fs.writeFileSync(path.join(run, 'observation-' + mode + '.json'), JSON.stringify(result, null, 2) + '\n', { flag: 'wx' });
  process.stdout.write(JSON.stringify(result) + '\n');
  process.exitCode = result.complete ? 0 : 1;
}
