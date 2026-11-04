import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const evidence = 'openspec/changes/set-default-system-font-stack/evidence';
const hash = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const pre = JSON.parse(readFileSync(`${evidence}/pre-implementation-gate.json`, 'utf8'));
const preserved = JSON.parse(readFileSync(`${evidence}/preserved.json`, 'utf8')).files;
const mismatches = [];
for (const [path, expected] of Object.entries({...pre.reviewedArtifacts, ...preserved})) {
  try { if (hash(path) !== expected) mismatches.push(path); } catch { mismatches.push(path); }
}
const original = readFileSync(`${evidence}/baseline/apps/web/src/style.css`, 'utf8');
const actual = readFileSync('apps/web/src/style.css', 'utf8');
const old = 'font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif';
const stack = '-apple-system-body, ui-sans-serif, -apple-system, system-ui, "Segoe UI", Helvetica, "Apple Color Emoji", Arial, sans-serif, "Segoe UI Emoji", "Segoe UI Symbol"';
const exactlyOneReplacement = original.split(old).length === 2 && original.replace(old, `font-family:${stack}`) === actual;
const before = JSON.parse(readFileSync(`${evidence}/font-before.json`, 'utf8'));
const after = JSON.parse(readFileSync(`${evidence}/font-after.json`, 'utf8'));
const computedStyles = Object.keys(before).length === 9 && Object.keys(after).length === 9 && Object.entries(after).every(([selector, value]) => selector === 'code' ? value === 'monospace' && before[selector] === value : value === stack && before[selector] !== value);
const unchangedPlanning = ['.openspec.yaml', 'proposal.md', 'design.md', 'specs/editor-ui/spec.md'].every(file => hash(`openspec/changes/set-default-system-font-stack/${file}`) === hash(`${evidence}/pre-snapshots/openspec/changes/set-default-system-font-stack/${file}`));
const result = {status: !mismatches.length && exactlyOneReplacement && computedStyles && unchangedPlanning ? 'PASS' : 'FAIL', preservedCount: Object.keys(preserved).length, preFingerprints: Object.keys(pre.reviewedArtifacts).length, mismatches, exactlyOneReplacement, computedStyles, unchangedPlanning};
writeFileSync(`${evidence}/post-integrity.json`, JSON.stringify(result, null, 2) + '\n');
console.log(result);
if (result.status !== 'PASS') process.exitCode = 1;
