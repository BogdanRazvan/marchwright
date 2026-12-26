/**
 * The GitHub action's upload to Steam (spec 0165, `.github/workflows/steam.yml`). Node runs this file as it is, with nothing
 * installed, so no package ever runs beside the Steam login: import only from Node itself.
 *
 *   node src/tools/steamUpload.ts check    refuses a wrong branch, version or setting, before anything is built
 *   node src/tools/steamUpload.ts upload   sends the folders `windows` and `linux` in `BUILDS` with Valve's steamcmd
 */
import { execFileSync, spawn } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export type Env = Readonly<Record<string, string | undefined>>;

export interface Target {
  /** The Steam branch that plays this build once it is up. */
  readonly branch: string;
  readonly version: string;
  readonly app: string;
  readonly windows: string;
  readonly linux: string;
}

/** Steam's own names for what the public plays. */
const PUBLIC = ['default', 'public'];
const UPLOAD_LIMIT_MS = 45 * 60_000;

/** The git tag that says a version is on Steam. The daily tables are kept by version, so none goes up twice. */
export const tagOf = (version: string): string => `steam-v${version}`;

/** What this run may upload, or an error that says why not. `tags` are the repo's. */
export function targetOf(env: Env, version: string, tags: readonly string[]): Target {
  if (env['GITHUB_REF'] !== 'refs/heads/main') throw new Error('only main is built for Steam');
  const branch = env['STEAM_BRANCH'] ?? '';
  const allowed = (env['STEAM_BRANCHES'] ?? '').split(/\s+/).filter((b) => b !== '');
  if (PUBLIC.includes(branch) || !allowed.includes(branch))
    throw new Error(`"${branch}" is not a branch this action may change`);
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`"${version}" is not a version like 1.2.3`);
  if (tags.includes(tagOf(version)))
    throw new Error(`version ${version} is already on Steam: raise it in package.json first`);
  const number = (name: string): string => {
    const value = env[name] ?? '';
    if (!/^[1-9]\d*$/.test(value)) throw new Error(`${name} is not set to a number`);
    return value;
  };
  const app = number('STEAM_APP_ID');
  if (app === '480') throw new Error("STEAM_APP_ID is Valve's test app");
  const [windows, linux] = [number('STEAM_DEPOT_WINDOWS'), number('STEAM_DEPOT_LINUX')];
  if (windows === linux) throw new Error('both systems have the same depot');
  return { branch, version, app, windows, linux };
}

/** The build steamcmd is asked for: one app, a depot for each system, live on the branch at once. */
export function buildScript(t: Target, commit: string, builds: string, output: string): string {
  const depot = (id: string, folder: string): string => `    "${id}"
    {
      "FileMapping"
      {
        "LocalPath" "${folder}/*"
        "DepotPath" "."
        "Recursive" "1"
      }
    }`;
  return `"AppBuild"
{
  "AppID" "${t.app}"
  "Desc" "${t.version} ${commit.slice(0, 7)}"
  "ContentRoot" "${builds}"
  "BuildOutput" "${output}"
  "SetLive" "${t.branch}"
  "Depots"
  {
${depot(t.windows, 'windows')}
${depot(t.linux, 'linux')}
  }
}
`;
}

/** Takes the login out of what steamcmd prints: the account, and every long value in its saved login. */
export function hider(user: string, login: string): (text: string) => string {
  const values = [...login.matchAll(/"([^"]*)"/g)]
    .map((m) => m[1]!)
    .filter((v) => /^[\w+/=.-]{16,}$/.test(v));
  const secrets = [...new Set([user, ...values])].filter((s) => s !== '').sort((a, b) => b.length - a.length);
  return (text) =>
    secrets.reduce((out, s) => out.replaceAll(s, '***'), text).replace(/\b7656119\d{10}\b/g, '***');
}

/** Files that must be able to run on Linux. GitHub's own transfer would drop that mark. */
const RUN = ['marchwright', 'chrome_crashpad_handler', 'chrome-sandbox'];

export function checkBuilds(builds: string): void {
  if (!existsSync(join(builds, 'windows', 'Marchwright.exe')))
    throw new Error('the Windows build is missing');
  for (const file of RUN) {
    const found = statSync(join(builds, 'linux', file), { throwIfNoEntry: false });
    if (!found) throw new Error(`the Linux build has no ${file}`);
    if ((found.mode & 0o111) !== 0o111) throw new Error(`${file} in the Linux build is not marked to run`);
  }
  for (const [system, library] of [
    ['windows', 'win64/steam_api64.dll'],
    ['linux', 'linux64/libsteam_api.so'],
  ] as const)
    if (!existsSync(join(builds, system, 'resources/steam/redistributable_bin', library)))
      throw new Error(`the ${system} build has no ${library}`);
}

/** Runs steamcmd and prints what it says, a whole line at a time, so a secret cut in two is still found. */
export async function runHidden(
  command: string,
  args: readonly string[],
  hide: (text: string) => string,
  print: (line: string) => void,
): Promise<{ code: number | null; said: string }> {
  // No input: a login that has run out must fail, not wait for a password.
  const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], timeout: UPLOAD_LIMIT_MS });
  let said = '';
  const listen = (stream: NodeJS.ReadableStream): void => {
    let rest = '';
    const say = (line: string): void => {
      const safe = hide(line);
      said += `${safe}\n`;
      print(safe);
    };
    stream.setEncoding('utf8');
    stream.on('data', (chunk: string) => {
      const lines = (rest + chunk).split(/\r?\n/);
      rest = lines.pop() ?? '';
      lines.forEach(say);
    });
    stream.on('end', () => {
      if (rest !== '') say(rest);
    });
  };
  listen(child.stdout);
  listen(child.stderr);
  const code = await new Promise<number | null>((done, fail) => {
    child.on('error', fail);
    child.on('close', done);
  });
  return { code, said };
}

async function upload(target: Target, env: Env): Promise<void> {
  const need = (name: string): string => {
    const value = env[name];
    if (value === undefined || value === '') throw new Error(`${name} is not set`);
    return value;
  };
  const builds = resolve(need('BUILDS'));
  checkBuilds(builds);
  const user = need('STEAM_BUILD_USER');
  // Kept as base64, so it is one line that GitHub hides whole.
  const login = Buffer.from(need('STEAM_CONFIG_VDF'), 'base64').toString('utf8');
  if (!login.includes('"InstallConfigStore"'))
    throw new Error('STEAM_CONFIG_VDF is not a config.vdf in base64');

  const output = join(builds, 'output');
  mkdirSync(output, { recursive: true });
  const script = join(builds, 'app_build.vdf');
  writeFileSync(script, buildScript(target, env['GITHUB_SHA'] ?? '', builds, output));

  const folder = join(homedir(), 'Steam', 'config');
  const config = join(folder, 'config.vdf');
  mkdirSync(folder, { recursive: true });
  try {
    writeFileSync(config, login, { mode: 0o600 });
    // An older one keeps its own mode.
    chmodSync(config, 0o600);
    const { code, said } = await runHidden(
      need('STEAMCMD'),
      [
        '+@ShutdownOnFailedCommand',
        '1',
        '+@NoPromptForPassword',
        '1',
        '+login',
        user,
        '+run_app_build',
        script,
        '+quit',
      ],
      hider(user, login),
      console.log,
    );
    // steamcmd doesn't always end with an error when the build failed.
    if (code !== 0 || !/Successfully finished AppID/i.test(said))
      throw new Error(`steamcmd did not finish the upload (${code ?? 'stopped'})`);
  } finally {
    rmSync(config, { force: true });
  }
}

async function main(): Promise<void> {
  const { version } = JSON.parse(readFileSync('package.json', 'utf8')) as { version: string };
  const tags = execFileSync('git', ['ls-remote', '--tags', 'origin'], { encoding: 'utf8' })
    .split('\n')
    .map((line) => line.replace(/^.*refs\/tags\//, ''));
  const target = targetOf(process.env, version, tags);
  if (process.argv[2] === 'upload') await upload(target, process.env);
  else if (process.argv[2] !== 'check') throw new Error('say check or upload');
  console.log(`${process.argv[2]}: version ${version} on the Steam branch ${target.branch}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href)
  main().catch((e: unknown) => {
    console.error(`::error::${e instanceof Error ? e.message : String(e)}`);
    process.exitCode = 1;
  });
