import { packager } from '@electron/packager';
import { execFileSync } from 'node:child_process';
import { resolve, join, dirname } from 'node:path';
import { readdir, readFile } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const version = '44.4.0';
const args = process.argv.slice(2);
const flag = (name, fallback) => {
  const index = args.indexOf(`--${name}`);
  if (index >= 0 && args[index + 1]) return args[index + 1];
  const inline = args.find((arg) => arg.startsWith(`--${name}=`));
  return inline ? inline.slice(name.length + 3) : fallback;
};
// A bare `linux-x64` argument is accepted as the same target for convenience; no argument at all keeps
// the historical Windows behavior.
const shorthand = args.find((arg) => !arg.startsWith('-')) ?? 'win32-x64';
const [shorthandPlatform, shorthandArch] = shorthand.split('-');
const platform = flag('platform', shorthandPlatform);
const arch = flag('arch', shorthandArch);
if (!['win32', 'linux'].includes(platform) || arch !== 'x64') throw new Error(`unsupported target "${platform}-${arch}": expected win32-x64 or linux-x64`);
const bundle = `Tessera-${platform}-${arch}`;
// A Windows host cannot give a Linux binary its executable bit, so the Linux route ships a
// tar.gz and the deployment document carries the chmod sequence (docs/DEPLOY-SBEROS.md).
const archive = `${bundle}.${platform === 'win32' ? 'zip' : 'tar.gz'}`;
const zipName = `electron-v${version}-${platform}-${arch}.zip`;
const checksums = JSON.parse(await readFile(join(dirname(createRequire(import.meta.url).resolve('electron/package.json')), 'checksums.json'), 'utf8'));
let electronZipDir;
const cache = join(process.env.LOCALAPPDATA || '', 'electron/Cache');
for (const entry of await readdir(cache, { withFileTypes: true }).catch(() => [])) {
  if (!entry.isDirectory()) continue;
  const dir = join(cache, entry.name);
  try {
    const hash = createHash('sha256');
    for await (const chunk of createReadStream(join(dir, zipName))) hash.update(chunk);
    if (hash.digest('hex') === checksums[zipName]) { electronZipDir = dir; break; }
  } catch { /* use normal verified download when cache is absent */ }
}
// Only disposable output under this project's dist directory is replaced.
const paths = await packager({ dir: 'dist/desktop', out: 'dist/releases', name: 'Tessera', platform, arch, electronVersion: version, ...(electronZipDir ? { electronZipDir } : {}), asar: false, overwrite: true, prune: false });
execFileSync('tar.exe', ['-a', '-c', '-f', resolve('dist/releases', archive), '-C', resolve('dist/releases'), bundle], { windowsHide: true });
console.log(paths.join('\n'));
