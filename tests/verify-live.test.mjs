import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildLiveProbeExpression,
  computeConfigSha256,
  evaluateLiveReport,
  extractLatestActivePort,
  inspectDaemonLogHealth,
  isLoopbackWsUrl,
  parseCliArgs,
  readDaemonLogTail,
} from '../scripts/verify-live.mjs';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('1. parseCliArgs validates flags and rejects out-of-range ports/timeouts/unknown options', () => {
  assert.deepEqual(parseCliArgs(['--json', '--port', '64105', '--timeout', '5000']), {
    json: true,
    port: 64105,
    timeoutMs: 5000,
    logPath: '',
    configPath: '',
  });
  assert.throws(() => parseCliArgs(['--port', '80']), /Invalid --port/);
  assert.throws(() => parseCliArgs(['--timeout', '100']), /Invalid --timeout/);
  assert.throws(() => parseCliArgs(['--unknown']), /Unknown option/);
});

test('2. extractLatestActivePort & inspectDaemonLogHealth ignore stale pre-attach timeouts and flag post-attach errors', () => {
  const cleanLog = [
    '[2026-12-28T16:11:08Z] [boot] PrismDaemon started (pid=1, activePort=57733)',
    '[2026-12-28T16:11:15Z] [!] Channel "swissSuite" failed [apply] (fails=1): CDP Runtime.evaluate timeout',
    '[2026-12-28T16:11:20Z] [boot] PrismDaemon started (pid=2, activePort=64105)',
    '[2026-12-28T16:11:23Z] [✓] Attached & injected Obsidian Prism v1.1.3: Antigravity (ok)',
    '[2026-12-28T16:11:25Z] [🧹] Pruned compile-cache: removed 8 files',
  ].join('\n');
  assert.equal(extractLatestActivePort(cleanLog), 64105);
  const h1 = inspectDaemonLogHealth(cleanLog);
  assert.equal(h1.hasAttachSuccess, true);
  assert.equal(h1.postAttachErrorCount, 0);

  const dirtyLog = cleanLog + '\n[2026-12-28T16:12:00Z] [!] Unhandled TypeError: foo is not a function';
  const h2 = inspectDaemonLogHealth(dirtyLog);
  assert.equal(h2.postAttachErrorCount, 1);
});

test('3. computeConfigSha256 & evaluateLiveReport accurately detect healthy vs degraded live state', () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-verify-live-'));
  try {
    const cfg = path.join(tmp, 'config.json');
    fs.writeFileSync(cfg, '{"ok":true}\n', 'utf8');
    const c = computeConfigSha256(cfg);
    assert.equal(c.exists, true);
    assert.match(c.sha256, /^[0-9a-f]{64}$/);

    const goodProbe = {
      title: 'Antigravity',
      prismVersion: '1.1.3',
      palette: 'obsidian',
      theme: 'dark',
      springFeel: 'snappy',
      folderMotion: 'on',
      isSwiss: true,
      suiteStatus: { status: 'active', palette: 'obsidian' },
      modules: {
        tokens: true, kinetic: true, chatBg: true, folderMotion: true, appleMotion: true,
        v243Compat: true, settingsData: true, settingsSuite: true, dockOverrides: true, brandRuntime: true, studioBar: true,
      },
      styles: { tokensCss: true, v243Css: true, appleHostCss: true, appleDockCss: true, folderCss: true, springVarSnappy: 'linear(0,1)' },
      dock: { present: true, titleZh: '极简传统色控制栏', titleEn: 'Swiss Traditional Dock', specimenWrapped: true },
    };
    const passRes = evaluateLiveReport({
      configCheck: c,
      logHealth: { activePort: 64105, hasAttachSuccess: true, postAttachErrorCount: 0 },
      probe: goodProbe,
    });
    assert.equal(passRes.ok, true);

    const failRes = evaluateLiveReport({
      configCheck: c,
      logHealth: { activePort: 64105, hasAttachSuccess: true, postAttachErrorCount: 0 },
      probe: { ...goodProbe, modules: { ...goodProbe.modules, dockOverrides: false } },
    });
    assert.equal(failRes.ok, false);

    // Non-zh-CN locale (en-only Dock pack) must pass without falsely requiring packs['zh-CN']
    const enOnlyRes = evaluateLiveReport({
      configCheck: c,
      logHealth: { activePort: 64105, hasAttachSuccess: true, postAttachErrorCount: 0 },
      probe: { ...goodProbe, dock: { present: true, hasZhPack: false, titleZh: null, titleEn: 'Swiss Traditional Dock', specimenWrapped: true } },
    });
    assert.equal(enOnlyRes.ok, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});

test('4. verify-live.mjs enforces strict read-only contract, symlink/loopback guards, host-native mode & log redaction', () => {
  const src = fs.readFileSync(path.join(REPO_ROOT, 'scripts', 'verify-live.mjs'), 'utf8');
  assert.equal(/writeFileSync|appendFileSync|unlinkSync|rmSync|renameSync|copyFileSync|mkdirSync|createWriteStream|fs\.promises|spawn|execFile|innerHTML/.test(src), false, 'verify-live.mjs must be strictly read-only');
  const expr = buildLiveProbeExpression();
  assert.doesNotThrow(() => new Function(`return (${expr})`));
  assert.equal(isLoopbackWsUrl('ws://127.0.0.1:64105/devtools/page/1'), true);
  assert.equal(isLoopbackWsUrl('ws://evil.example.com:64105/devtools/page/1'), false);

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-vl-sec-'));
  try {
    const dirCfg = path.join(tmp, 'dir-as-cfg');
    fs.mkdirSync(dirCfg);
    assert.equal(computeConfigSha256(dirCfg).exists, false);
    assert.equal(readDaemonLogTail(dirCfg), '');

    const dirty = '[✓] Attached & injected Obsidian Prism v1.1.3\n[!] Error Bearer sk-secret1234567890abcdef';
    const h = inspectDaemonLogHealth(dirty);
    assert.equal(h.postAttachErrorCount, 1);
    assert.equal(h.postAttachErrors[0].includes('sk-secret1234567890abcdef'), false);

    const hostRes = evaluateLiveReport({
      configCheck: { exists: true, size: 10, sha256: 'a'.repeat(64) },
      logHealth: { activePort: 64105, hasAttachSuccess: true, postAttachErrorCount: 0 },
      probe: { title: 'Antigravity', prismVersion: '1.1.3', palette: 'host', isSwiss: false, suiteStatus: null },
    });
    assert.equal(hostRes.ok, true);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
