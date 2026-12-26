import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BREAKS } from '../src/core/run/migrations';
import { buildScript, checkBuilds, hider, runHidden, tagOf, targetOf } from '../src/tools/steamUpload';

/** Spec 0165 task 13 (AC-17, AC-18). */
const env = {
  GITHUB_REF: 'refs/heads/main',
  STEAM_BRANCH: 'beta',
  STEAM_BRANCHES: 'beta',
  STEAM_APP_ID: '1234560',
  STEAM_DEPOT_WINDOWS: '1234561',
  STEAM_DEPOT_LINUX: '1234562',
};
const target = targetOf(env, '0.2.0', []);
const workflow = readFileSync('.github/workflows/steam.yml', 'utf8');

describe('what may go to Steam', () => {
  it('is a new version from main, on a branch from the list', () => {
    expect(target).toEqual({
      branch: 'beta',
      version: '0.2.0',
      app: '1234560',
      windows: '1234561',
      linux: '1234562',
    });
    expect(() => targetOf(env, '0.2.0', [tagOf('0.1.0')])).not.toThrow();
  });

  it('is nothing else', () => {
    const refused = (more: object, version = '0.2.0', tags: string[] = []): void =>
      expect(() => targetOf({ ...env, ...more }, version, tags)).toThrow();
    refused({ STEAM_BRANCH: 'old-runs' });
    refused({ STEAM_BRANCH: '' });
    refused({ STEAM_BRANCH: 'default', STEAM_BRANCHES: 'default beta' });
    refused({ GITHUB_REF: 'refs/heads/other' });
    refused({}, '0.2.0', [tagOf('0.2.0')]);
    refused({}, '0.2');
    refused({ STEAM_APP_ID: undefined });
    refused({ STEAM_APP_ID: '480' });
    refused({ STEAM_DEPOT_LINUX: '1234561' });
  });

  it('never replaces a branch kept for old runs', () => {
    const listed = /STEAM_BRANCHES: (.+)/.exec(workflow)![1]!.split(' ');
    expect(/options: \[(.+)\]/.exec(workflow)![1]!.split(', ')).toEqual(listed);
    for (const kept of ['default', 'public', ...Object.values(BREAKS)]) expect(listed).not.toContain(kept);
  });

  it('goes up only after the check and both builds', () => {
    const needs = (job: string): string | undefined =>
      new RegExp(`^  ${job}:\\n(?:    .*\\n)*?    needs: (.+)`, 'm').exec(workflow)?.[1];
    expect([needs('check'), needs('build'), needs('upload')]).toEqual(['ready', '[ready, check]', 'build']);
    expect(workflow).not.toContain('continue-on-error');
  });

  it('is one app with a depot for each system', () => {
    const vdf = buildScript(target, 'abcdef0123', '/builds', '/builds/output');
    expect(vdf).toContain('"AppID" "1234560"');
    expect(vdf).toContain('"Desc" "0.2.0 abcdef0"');
    expect(vdf).toContain('"SetLive" "beta"');
    expect(vdf).toMatch(/"1234561"[^}]*"windows\/\*"/);
    expect(vdf).toMatch(/"1234562"[^}]*"linux\/\*"/);
  });
});

describe('the builds', () => {
  it('are whole, and the Linux game can run', () => {
    const dir = mkdtempSync(join(tmpdir(), 'marchwright-builds-'));
    try {
      const put = (file: string, mode = 0o755): void => {
        mkdirSync(dirname(join(dir, file)), { recursive: true });
        writeFileSync(join(dir, file), '');
        chmodSync(join(dir, file), mode);
      };
      const lib = 'resources/steam/redistributable_bin';
      expect(() => checkBuilds(dir)).toThrow('Windows');
      put('windows/Marchwright.exe');
      for (const f of ['marchwright', 'chrome_crashpad_handler', 'chrome-sandbox']) put(`linux/${f}`);
      expect(() => checkBuilds(dir)).toThrow('steam_api64');
      put(`windows/${lib}/win64/steam_api64.dll`);
      put(`linux/${lib}/linux64/libsteam_api.so`);
      expect(() => checkBuilds(dir)).not.toThrow();
      put('linux/marchwright', 0o644);
      expect(() => checkBuilds(dir)).toThrow('not marked to run');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('the login', () => {
  const token = 'eyAidHlwIjogIkpXVCIsICJhbGciOiAiRWREU0EiIH0.abc-DEF_123';
  const login = `"InstallConfigStore" { "ConnectCache" { "1a2b3c4d1" "${token}" } "SteamID" "76561190000000001" }`;

  it('is in nothing that is printed, even when it comes in pieces', async () => {
    const lines: string[] = [];
    const code = `
      process.stdout.write("Logging in user 'march-builder' [U:1:1] 76561190000000001 ${token.slice(0, 20)}");
      setTimeout(() => { process.stdout.write("${token.slice(20)} ok\\nSuccessfully finished AppID 1\\n"); console.error("bad ${token}"); }, 100)`;
    const { code: ended, said } = await runHidden(
      process.execPath,
      ['-e', code],
      hider('march-builder', login),
      (l) => lines.push(l),
    );
    expect(ended).toBe(0);
    expect(said).toContain('Successfully finished AppID 1');
    for (const text of [said, lines.join('\n')])
      for (const secret of ['march-builder', token, '76561190000000001']) expect(text).not.toContain(secret);
  });

  it('is only in the job that uploads, and never beside npm packages', () => {
    const [before, upload] = workflow.split(/^ {2}upload:$/m) as [string, string];
    expect(before).not.toContain('secrets.');
    expect(upload).toContain('secrets.STEAM_CONFIG_VDF');
    expect(upload).not.toMatch(/npm (ci|install|run)|npx/);
  });
});
