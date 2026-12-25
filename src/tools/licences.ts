/**
 * The licence texts a desktop build ships (spec 0165), gathered into `dist-electron/licences/`: the art
 * credits, the models' own files, and one file for every package the game is built from.
 */
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const OUT = 'dist-electron/licences';
const LICENCE = /^(licen[cs]e|copying|notice)/i;

interface Lock {
  readonly packages: Readonly<Record<string, { version?: string; dev?: boolean; optional?: boolean }>>;
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
cpSync('electron/credits.txt', join(OUT, 'credits.txt'));

for (const entry of readdirSync('public/models', { recursive: true, withFileTypes: true }))
  if (entry.isFile() && LICENCE.test(entry.name))
    cpSync(
      join(entry.parentPath, entry.name),
      join(OUT, `models-${basename(entry.parentPath)}-${entry.name}`),
    );

const lock = JSON.parse(readFileSync('package-lock.json', 'utf8')) as Lock;
const texts: string[] = [];
for (const [path, info] of Object.entries(lock.packages)) {
  // The lock marks what only development needs; the rest is in the game. Of the optional ones only koffi's own
  // native part is, under koffi's licence.
  if (path === '' || info.dev === true || info.optional === true) continue;
  const name = path.slice(path.lastIndexOf('node_modules/') + 'node_modules/'.length);
  const file = readdirSync(path).find((f) => LICENCE.test(f));
  if (file === undefined) throw new Error(`${name} has no licence file: add its licence by hand`);
  texts.push(`${name} ${info.version ?? ''}\n\n${readFileSync(join(path, file), 'utf8').trim()}\n`);
}
writeFileSync(join(OUT, 'packages.txt'), texts.join(`\n${'='.repeat(80)}\n\n`));
console.log(
  `${texts.length} package licences and ${readdirSync(OUT).length - 2} model licences in ${dirname(OUT)}`,
);
