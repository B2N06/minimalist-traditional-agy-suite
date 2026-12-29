import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  HANDOFF_MAX_AGE_MS,
  HANDOFF_MIN_BYTES,
  HANDOFF_READ_LIMIT_BYTES,
  detectHandoffFromPayload,
  isCompletedHandoff,
  redactSecrets,
} from '../src/hooks/session-handoff-detect.mjs';

const PKG_ROOT = path.resolve(import.meta.dirname, '..');
const HOOKS_JSON_PATH = path.join(PKG_ROOT, 'hooks.json');
const HOOK_SCRIPT_PATH = path.join(PKG_ROOT, 'src', 'hooks', 'session-handoff-detect.mjs');

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'agy-session-hook-'));
}

const VALID_UNFINISHED_HANDOFF = [
  '# Task Handoff',
  '',
  '- **Updated**: 2026-12-14 18:10',
  '- **Goal**: Finish Phase 1 Task 7 vertical slice',
  '',
  '## Completed',
  '- Task 6 accepted with zero regressions.',
  '',
  '## Next Steps (Start Here)',
  '1. Implement SessionStart hook and 5h quota escape relay.',
  '2. Verify Windows cmd /c execution.',
  '',
].join('\n');

function assertStrictProtojsonHit(obj) {
  assert.equal(typeof obj, 'object');
  assert.notEqual(obj, null);
  assert.deepEqual(Object.keys(obj), ['injectSteps'], 'top-level must contain ONLY camelCase injectSteps');
  assert.equal(Array.isArray(obj.injectSteps), true);
  assert.equal(obj.injectSteps.length, 1);

  const step = obj.injectSteps[0];
  assert.deepEqual(Object.keys(step), ['systemMessage'], 'step must contain ONLY systemMessage');
  const sm = step.systemMessage;
  assert.deepEqual(Object.keys(sm).sort(), ['metadata', 'systemMessage'], 'systemMessage must contain ONLY systemMessage + metadata');
  assert.equal(typeof sm.systemMessage, 'string');
  assert.ok(sm.systemMessage.length > 0);
  assert.deepEqual(Object.keys(sm.metadata), ['user_markdown'], 'metadata must contain ONLY user_markdown');
  assert.equal(typeof sm.metadata.user_markdown, 'string');
  assert.ok(sm.metadata.user_markdown.length > 0);

  for (const forbidden of ['additionalContext', 'ok', 'reason', 'inject_steps', 'system_message']) {
    assert.equal(Object.prototype.hasOwnProperty.call(obj, forbidden), false, `forbidden key ${forbidden} in output`);
  }
}

test('1. hooks.json strictly matches Antigravity SessionStart contract & uses %APPDATA% agy-node.cmd relative command', () => {
  assert.equal(fs.existsSync(HOOKS_JSON_PATH), true, 'hooks.json must exist');
  assert.equal(fs.existsSync(HOOK_SCRIPT_PATH), true, 'session-handoff-detect.mjs must exist');

  for (const fp of [HOOKS_JSON_PATH, HOOK_SCRIPT_PATH]) {
    const raw = fs.readFileSync(fp);
    assert.equal(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, false, `BOM forbidden in ${fp}`);
    assert.equal(raw.includes(0x0d), false, `CRLF forbidden in ${fp}`);
  }

  const hooksCfg = JSON.parse(fs.readFileSync(HOOKS_JSON_PATH, 'utf8'));
  const entries = Object.values(hooksCfg);
  assert.ok(entries.length >= 1, 'hooks.json must declare at least one hook');
  const sessionStart = entries[0].SessionStart;
  assert.ok(Array.isArray(sessionStart) && sessionStart.length === 1, 'SessionStart must be a flat list of handler objects');
  const handler = sessionStart[0];
  assert.equal(handler.type, 'command');
  assert.equal(
    handler.command,
    '"%APPDATA%\\Antigravity\\bin\\agy-node.cmd" src/hooks/session-handoff-detect.mjs',
    'command must expand %APPDATA%\\Antigravity\\bin\\agy-node.cmd with relative script path'
  );
  assert.equal(/\bnode\s+src\//.test(handler.command), false, 'bare node invocation forbidden');

  const scriptSrc = fs.readFileSync(HOOK_SCRIPT_PATH, 'utf8');
  assert.equal(/from\s+['"](?!node:|\.)/.test(scriptSrc), false, 'zero third-party imports allowed');
});

test('2. Detection gates: <=72h hit, >72h miss, <60B miss, completed header exclusion, and <80ms core latency', () => {
  const ws = makeTempDir();
  try {
    const hp = path.join(ws, 'HANDOFF.md');
    const nowMs = 1_700_000_000_000;

    // Missing HANDOFF.md -> {}
    assert.deepEqual(detectHandoffFromPayload({ workspacePaths: [ws] }, { now: () => nowMs }), {});

    // Valid unfinished <= 72h & >= 60 B -> strict protojson hit in < 80 ms
    fs.writeFileSync(hp, VALID_UNFINISHED_HANDOFF, 'utf8');
    const freshSec = Math.floor((nowMs - 2 * 3600 * 1000) / 1000);
    fs.utimesSync(hp, freshSec, freshSec);

    const t0 = performance.now();
    const hit = detectHandoffFromPayload({ workspacePaths: [ws] }, { now: () => nowMs });
    const elapsedMs = performance.now() - t0;
    assertStrictProtojsonHit(hit);
    assert.ok(hit.injectSteps[0].systemMessage.systemMessage.includes('Implement SessionStart hook'));
    assert.ok(hit.injectSteps[0].systemMessage.metadata.user_markdown.includes('HANDOFF.md'));
    assert.ok(elapsedMs < 80, `core detection took ${elapsedMs.toFixed(2)} ms (>= 80 ms)`);

    // Stale > 72h -> {}
    const staleSec = Math.floor((nowMs - HANDOFF_MAX_AGE_MS - 120_000) / 1000);
    fs.utimesSync(hp, staleSec, staleSec);
    assert.deepEqual(detectHandoffFromPayload({ workspacePaths: [ws] }, { now: () => nowMs }), {});

    // Too small < 60 B -> {}
    fs.writeFileSync(hp, '# Small\nshort', 'utf8');
    fs.utimesSync(hp, freshSec, freshSec);
    assert.ok(fs.statSync(hp).size < HANDOFF_MIN_BYTES);
    assert.deepEqual(detectHandoffFromPayload({ workspacePaths: [ws] }, { now: () => nowMs }), {});

    // Completed markers in header -> {}
    for (const marker of ['# Task Handoff [DONE]', '# Task Handoff [COMPLETED]', '# Task Handoff\n- Status: Completed']) {
      const doneDoc = `${marker}\n\n${VALID_UNFINISHED_HANDOFF}`;
      assert.equal(isCompletedHandoff(doneDoc), true);
      fs.writeFileSync(hp, doneDoc, 'utf8');
      fs.utimesSync(hp, freshSec, freshSec);
      assert.deepEqual(detectHandoffFromPayload({ workspacePaths: [ws] }, { now: () => nowMs }), {});
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('3. Security: symlink rejection via lstatSync, 16KB bounded read & full credential redaction', () => {
  const ws = makeTempDir();
  try {
    const hp = path.join(ws, 'HANDOFF.md');
    const secretPayload = [
      '# Task Handoff',
      '- **Goal**: Verify secret redaction before SessionStart output',
      '## Next Steps (Start Here)',
      '- OpenAI: sk-liveSecretToken1234567890',
      '- Google: AIzaSyDummyKeyForTest123456789012345',
      '- GitHub: ghp_1234567890abcdef1234567890',
      '- AWS: AKIA1234567890ABCDEF',
      '- Bearer: Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.sig123456789',
      '- Cookie: SID=secretCookieVal999; api_key=mySecretApiKey42',
      '- Wire: "SNlM0e":"token_secret_1234567890"',
      '-----BEGIN PRIVATE KEY-----',
      'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSj',
      '-----END PRIVATE KEY-----',
      '',
    ].join('\n');
    fs.writeFileSync(hp, secretPayload, 'utf8');

    const hit = detectHandoffFromPayload({ workspacePaths: [ws] });
    assertStrictProtojsonHit(hit);
    const combined = `${hit.injectSteps[0].systemMessage.systemMessage}\n${hit.injectSteps[0].systemMessage.metadata.user_markdown}`;
    assert.ok(combined.includes('[REDACTED]'));
    for (const leaked of [
      'sk-liveSecretToken1234567890',
      'AIzaSyDummyKeyForTest123456789012345',
      'ghp_1234567890abcdef1234567890',
      'AKIA1234567890ABCDEF',
      'eyJhbGciOiJIUzI1NiJ9',
      'secretCookieVal999',
      'mySecretApiKey42',
      'token_secret_1234567890',
      'MIIEvQIBADANBgkqhkiG9w0BAQEFAASCBKcwggSj',
    ]) {
      assert.equal(combined.includes(leaked), false, `secret leaked in SessionStart output: ${leaked}`);
    }
    assert.equal(redactSecrets('clean text SNlM0e mentioned').includes('[REDACTED]'), false);

    // Symlink rejection via injected lstatSync mock (no elevated Windows symlink privilege needed)
    const mockFsFileSym = {
      ...fs,
      lstatSync(p) {
        if (path.resolve(p).toLowerCase() === path.resolve(hp).toLowerCase()) {
          return { isSymbolicLink: () => true, isFile: () => false, isDirectory: () => false, size: 500, mtimeMs: Date.now() };
        }
        return fs.lstatSync(p);
      },
    };
    assert.deepEqual(detectHandoffFromPayload({ workspacePaths: [ws] }, { fs: mockFsFileSym }), {});

    const mockFsDirSym = {
      ...fs,
      lstatSync(p) {
        if (path.resolve(p).toLowerCase() === path.resolve(ws).toLowerCase()) {
          return { isSymbolicLink: () => true, isFile: () => false, isDirectory: () => false, size: 0, mtimeMs: Date.now() };
        }
        return fs.lstatSync(p);
      },
    };
    assert.deepEqual(detectHandoffFromPayload({ workspacePaths: [ws] }, { fs: mockFsDirSym }), {});

    // Bounded 16 KB read verification (64 KB file still reads max 16 KB & succeeds)
    const bigContent = VALID_UNFINISHED_HANDOFF + '\n' + 'x'.repeat(64 * 1024);
    fs.writeFileSync(hp, bigContent, 'utf8');
    let maxReadLen = 0;
    const spyFs = {
      ...fs,
      readSync(fd, buf, off, len, pos) {
        maxReadLen = Math.max(maxReadLen, len);
        return fs.readSync(fd, buf, off, len, pos);
      },
    };
    const bigHit = detectHandoffFromPayload({ workspacePaths: [ws] }, { fs: spyFs });
    assertStrictProtojsonHit(bigHit);
    assert.equal(maxReadLen, HANDOFF_READ_LIMIT_BYTES);
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('4. Real Windows cmd /c smoke test: %APPDATA% expansion, relative script execution & malformed stdin fail-open {}', () => {
  const hooksCfg = JSON.parse(fs.readFileSync(HOOKS_JSON_PATH, 'utf8'));
  const cmdStr = Object.values(hooksCfg)[0].SessionStart[0].command;
  const ws = makeTempDir();
  let fakeAppData = null;
  try {
    fs.writeFileSync(path.join(ws, 'HANDOFF.md'), VALID_UNFINISHED_HANDOFF, 'utf8');
    let spawnEnv = process.env;
    if (process.platform === 'win32') {
      const realBin = path.join(process.env.APPDATA || '', 'Antigravity', 'bin', 'agy-node.cmd');
      if (!fs.existsSync(realBin)) {
        fakeAppData = makeTempDir('ps-appdata-');
        const shimDir = path.join(fakeAppData, 'Antigravity', 'bin');
        fs.mkdirSync(shimDir, { recursive: true });
        fs.writeFileSync(path.join(shimDir, 'agy-node.cmd'), `@echo off\r\n"${process.execPath}" %*\r\n`, 'utf8');
        spawnEnv = { ...process.env, APPDATA: fakeAppData };
      }
    }

    const runViaShell = (stdinText) =>
      process.platform === 'win32'
        ? spawnSync('cmd.exe', ['/d', '/c', cmdStr], {
            cwd: PKG_ROOT,
            env: spawnEnv,
            input: stdinText,
            encoding: 'utf8',
            windowsHide: true,
            windowsVerbatimArguments: true,
            timeout: 10000,
          })
        : spawnSync(process.execPath, ['src/hooks/session-handoff-detect.mjs'], {
            cwd: PKG_ROOT,
            env: spawnEnv,
            input: stdinText,
            encoding: 'utf8',
            timeout: 10000,
          });

    // 1. Valid payload via real cmd /c -> strict protojson hit & exit 0
    const resHit = runViaShell(JSON.stringify({ conversationId: 'conv-1', workspacePaths: [ws], cwd: ws, hookEventName: 'SessionStart' }));
    assert.equal(resHit.status, 0, `expected exit 0, got ${resHit.status}; stderr=${resHit.stderr}`);
    const parsedHit = JSON.parse(resHit.stdout.trim());
    assertStrictProtojsonHit(parsedHit);

    // 2. Malformed JSON stdin -> fail-open {} & exit 0
    const resBad = runViaShell('{not-valid-json');
    assert.equal(resBad.status, 0);
    assert.deepEqual(JSON.parse(resBad.stdout.trim()), {});

    // 3. Empty stdin -> fail-open {} & exit 0
    const resEmpty = runViaShell('');
    assert.equal(resEmpty.status, 0);
    assert.deepEqual(JSON.parse(resEmpty.stdout.trim()), {});

    // 4. Workspace without HANDOFF.md -> {} & exit 0
    const emptyWs = makeTempDir();
    try {
      const resMiss = runViaShell(JSON.stringify({ workspacePaths: [emptyWs], cwd: emptyWs }));
      assert.equal(resMiss.status, 0);
      assert.deepEqual(JSON.parse(resMiss.stdout.trim()), {});
    } finally {
      fs.rmSync(emptyWs, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    if (fakeAppData) fs.rmSync(fakeAppData, { recursive: true, force: true });
  }
});

test('5. Audit hardening: mixed-slash UNC & relative path rejection, truncated PEM redaction & Chinese summary extraction', () => {
  const ws = makeTempDir();
  try {
    // Mixed-slash UNC & relative paths rejected without probing
    assert.deepEqual(detectHandoffFromPayload({ workspacePaths: ['\\/evil-host/share/ws', '/\\evil-host\\share', './relative/ws'] }), {});

    // Truncated/unclosed PEM private key redacts all trailing base64 material
    const unclosed = '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEAsecretMaterialTruncatedAt16KB';
    const red = redactSecrets(unclosed);
    assert.equal(red.includes('MIIEowIBAAKCAQEAsecretMaterialTruncatedAt16KB'), false);
    assert.ok(red.includes('[REDACTED]'));

    // Chinese HANDOFF.md retains goal & next steps (never collapses to title-only)
    const zhDoc = [
      '# 交接文档',
      '- **目标**：完成第一期最终收口并验收',
      '## 下一步',
      '1. 运行全量门禁与热同步干跑',
      '2. 向用户展示 Checkpoint 3 验收清单',
    ].join('\n');
    fs.writeFileSync(path.join(ws, 'HANDOFF.md'), zhDoc, 'utf8');
    const hit = detectHandoffFromPayload({ workspacePaths: [ws] });
    assertStrictProtojsonHit(hit);
    assert.ok(hit.injectSteps[0].systemMessage.systemMessage.includes('运行全量门禁与热同步干跑'));
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
