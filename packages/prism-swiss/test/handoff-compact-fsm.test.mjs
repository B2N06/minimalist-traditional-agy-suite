import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

import {
  HANDOFF_ACTIONS,
  createHandoffFsmRpc,
  handleHandoffRepoAction,
  resolveAllowedWorkspaceRoots,
  scanSecretPatterns,
} from '../src/daemon/handoff-fsm-rpc.mjs';
import { executeRepoAction } from '../src/daemon/repo-update-coordinator.mjs';

const require = createRequire(import.meta.url);
const PKG_ROOT = path.resolve(import.meta.dirname, '..');
const SUITE_ROOT = path.resolve(PKG_ROOT, '..', '..');

const builders = require('../src/channels/builders-ch23-ch24.cjs');
const cgI18n = require('../vendor/context-guard/context-guard-i18n.js');
const cgShield = require('../vendor/context-guard/context-guard-shield.js');
const cgHandoff = require('../vendor/context-guard/context-guard-handoff.js');
const cgClient = require('../vendor/context-guard/context-guard-client.js');

const VALID_HANDOFF_MD = [
  '# Task Handoff',
  '',
  '## Completed',
  '- Implemented Phase 1 Task 6 dual-gate handoff state machine and archive RPC.',
  '',
  '## Key Decisions & Gotchas',
  '- Kept zero new CDP bindings by reusing __agPrismRepoBridge.',
  '',
  '## Next Steps (Start Here)',
  '- Run full gate verification and review diff.',
  '',
  '## Verification',
  '- All unit tests passed with zero regressions.',
].join('\n') + '\n';

function makeTempDir(prefix = 'prism-handoff-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitFor(predicate, timeoutMs = 2000, stepMs = 10) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (predicate()) return true;
    await wait(stepMs);
  }
  return Boolean(predicate());
}

function createFakeDom({ swiss = true, palette = 'xuan-paper', cascadeId = 'cid-ho-1' } = {}) {
  function makeEl(tag = 'div') {
    const attrs = new Map();
    const handlers = new Map();
    const children = [];
    const styleProps = new Map();
    let _text = '';
    const el = {
      tagName: tag.toUpperCase(),
      nodeType: 1,
      id: '',
      className: '',
      type: '',
      checked: false,
      disabled: false,
      hidden: false,
      isConnected: true,
      offsetParent: true,
      value: '',
      children,
      childNodes: children,
      parentNode: null,
      focus() {},
      blur() {},
      getBoundingClientRect: () => ({ width: 300, height: 40, top: 100, left: 100, right: 400, bottom: 140 }),
      style: {
        setProperty(k, v) { styleProps.set(String(k), String(v)); },
        getPropertyValue(k) { return styleProps.get(String(k)) || ''; },
      },
      get textContent() { return _text || children.map((c) => c.textContent).join(''); },
      set textContent(v) { _text = String(v ?? ''); },
      setAttribute(k, v) {
        attrs.set(String(k), String(v));
        if (k === 'id') el.id = String(v);
      },
      getAttribute(k) { return attrs.has(String(k)) ? attrs.get(String(k)) : null; },
      hasAttribute(k) { return attrs.has(String(k)); },
      removeAttribute(k) { attrs.delete(String(k)); },
      appendChild(c) {
        c.parentNode = el;
        c.isConnected = el.isConnected;
        children.push(c);
        return c;
      },
      remove() {
        if (el.parentNode) {
          const i = el.parentNode.children.indexOf(el);
          if (i >= 0) el.parentNode.children.splice(i, 1);
          el.parentNode = null;
        }
        el.isConnected = false;
      },
      contains(node) { return node === el || children.some((c) => c === node || c.contains?.(node)); },
      closest(sel) {
        let cur = el;
        while (cur) {
          if (cur.matches?.(sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      matches(sel) {
        return String(sel).split(',').map((s) => s.trim()).filter(Boolean).some((p) => {
          if (p.startsWith('#')) return el.id === p.slice(1);
          if (p.startsWith('.')) return el.className.split(/\s+/).includes(p.slice(1));
          const m = /^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(p);
          if (m) return m[2] !== undefined ? el.getAttribute(m[1]) === m[2] : el.hasAttribute(m[1]);
          return el.tagName.toLowerCase() === p.toLowerCase();
        });
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children || []) {
            if (c.matches?.(sel)) out.push(c);
            walk(c);
          }
        };
        walk(el);
        return out;
      },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      addEventListener(ev, fn) {
        if (!handlers.has(ev)) handlers.set(ev, []);
        handlers.get(ev).push(fn);
      },
      removeEventListener(ev, fn) {
        const arr = handlers.get(ev);
        if (!arr) return;
        const i = arr.indexOf(fn);
        if (i >= 0) arr.splice(i, 1);
      },
      dispatchEvent(ev) {
        const evt = typeof ev === 'object' ? ev : { type: String(ev) };
        evt.preventDefault = evt.preventDefault || (() => {});
        evt.stopPropagation = evt.stopPropagation || (() => {});
        for (const fn of [...(handlers.get(evt.type) || [])]) fn(evt);
        return true;
      },
      click() { el.dispatchEvent({ type: 'click' }); },
    };
    return el;
  }

  const root = makeEl('html');
  if (swiss) root.setAttribute('data-ag-swiss-kinetic', '1');
  if (palette) root.setAttribute('data-ag-cs-palette', palette);
  root.setAttribute('data-ag-cs-lang', 'zh-CN');
  const head = makeEl('head');
  const body = makeEl('body');
  const portal = makeEl('div');
  portal.setAttribute('id', 'ag-prism-overlay-portal');
  const convView = makeEl('div');
  convView.setAttribute('data-testid', 'conversation-view');
  convView.setAttribute('data-cascade-id', cascadeId);
  const inputBox = makeEl('div');
  inputBox.setAttribute('data-testid', 'agent-input-box');
  const editor = makeEl('textarea');
  editor.setAttribute('data-lexical-editor', 'true');
  inputBox.appendChild(editor);
  convView.appendChild(inputBox);
  body.appendChild(portal);
  body.appendChild(convView);
  root.appendChild(head);
  root.appendChild(body);

  const doc = {
    title: 'Antigravity',
    documentElement: root,
    head,
    body,
    visibilityState: 'visible',
    createElement: (tag) => makeEl(tag),
    getElementById: (id) => root.querySelector(`#${id}`),
    querySelector: (sel) => root.querySelector(sel),
    querySelectorAll: (sel) => root.querySelectorAll(sel),
    addEventListener() {},
    removeEventListener() {},
  };

  const win = {
    document: doc,
    navigator: { language: 'zh-CN' },
    location: { protocol: 'vscode-file:', href: `vscode-file://vscode-app/?id=${cascadeId}` },
    __agPrismContextGuardI18n: cgI18n,
    __agPrismContextGuardShield: cgShield,
    __agPrismContextGuardHandoff: cgHandoff,
    addEventListener() {},
    removeEventListener() {},
  };
  win.window = win;
  win.top = win;
  win.self = win;
  return { doc, win, root, body, portal, convView, editor };
}

test('P0 daemon security: path traversal, out-of-allowlist, UNC, and symlink rejection', () => {
  const base = makeTempDir();
  const allowedWs = path.join(base, 'allowed-ws');
  const siblingWs = path.join(base, 'sibling-ws');
  const targetDir = path.join(base, 'outside-target');
  fs.mkdirSync(allowedWs, { recursive: true });
  fs.mkdirSync(siblingWs, { recursive: true });
  fs.mkdirSync(targetDir, { recursive: true });

  const rpc = createHandoffFsmRpc({ allowedRoots: [allowedWs] });
  try {
    // 1. Relative, traversal, out-of-allowlist, UNC
    assert.equal(rpc.prepareArchive(null, { runId: 't1', workspaceRoot: '../sibling-ws' }).reason, 'path_traversal');
    assert.equal(rpc.prepareArchive(null, { runId: 't2', workspaceRoot: path.join(allowedWs, '..', 'sibling-ws') }).reason, 'workspace_not_allowed');
    assert.equal(rpc.prepareArchive(null, { runId: 't2b', workspaceRoot: `${allowedWs}${path.sep}..${path.sep}sibling-ws` }).reason, 'path_traversal');
    assert.equal(rpc.prepareArchive(null, { runId: 't3', workspaceRoot: siblingWs }).reason, 'workspace_not_allowed');
    assert.equal(rpc.prepareArchive(null, { runId: 't4', workspaceRoot: '\\\\evil-host\\share\\ws' }).reason, 'invalid_workspace_path');

    // 2. Empty allowlist rejects everything
    const emptyRpc = createHandoffFsmRpc({ allowedRoots: [] });
    assert.equal(emptyRpc.prepareArchive(null, { runId: 't5', workspaceRoot: allowedWs }).reason, 'no_allowed_roots');

    // 3. Symlinked workspaceRoot (Windows junction)
    const linkWs = path.join(base, 'link-ws');
    fs.symlinkSync(targetDir, linkWs, 'junction');
    const linkRpc = createHandoffFsmRpc({ allowedRoots: [linkWs, base] });
    assert.equal(linkRpc.prepareArchive(null, { runId: 't6', workspaceRoot: linkWs }).reason, 'symlink_rejected');

    // 4. Symlinked .agents directory inside allowed workspace (real junction)
    const agentsLink = path.join(allowedWs, '.agents');
    fs.symlinkSync(targetDir, agentsLink, 'junction');
    fs.writeFileSync(path.join(allowedWs, 'HANDOFF.md'), VALID_HANDOFF_MD, 'utf8');
    assert.equal(rpc.prepareArchive(null, { runId: 't7', workspaceRoot: allowedWs }).reason, 'symlink_rejected');
    fs.rmSync(agentsLink, { recursive: true, force: true });

    // 5. Symlinked .agents/handoffs directory inside allowed workspace (real junction)
    fs.mkdirSync(path.join(allowedWs, '.agents'), { recursive: true });
    const handoffsLink = path.join(allowedWs, '.agents', 'handoffs');
    fs.symlinkSync(targetDir, handoffsLink, 'junction');
    assert.equal(rpc.prepareArchive(null, { runId: 't8', workspaceRoot: allowedWs }).reason, 'symlink_rejected');
    fs.rmSync(handoffsLink, { recursive: true, force: true });

    // 6. Symlinked HANDOFF.md via opts.fs lstatSync mock (no admin symlink privilege needed on Windows)
    const handoffPath = path.join(allowedWs, 'HANDOFF.md');
    const fakeFs = {
      ...fs,
      lstatSync(p) {
        if (path.resolve(p) === path.resolve(handoffPath)) {
          return { isSymbolicLink: () => true, isDirectory: () => false, isFile: () => false, mtimeMs: 1, size: 10 };
        }
        return fs.lstatSync(p);
      },
    };
    const mockFileLinkRpc = createHandoffFsmRpc({ allowedRoots: [allowedWs], fs: fakeFs });
    assert.equal(mockFileLinkRpc.prepareArchive(null, { runId: 't9', workspaceRoot: allowedWs }).reason, 'symlink_rejected');
    assert.equal(mockFileLinkRpc.pollStatus(null, { runId: 't9', workspaceRoot: allowedWs }).reason, 'symlink_rejected');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('P0 daemon archive: collision-safe flag:wx suffixing (-01, -02) without overwriting prior archives', () => {
  const ws = makeTempDir();
  const fixedNow = new Date(2026, 11, 14, 15, 30, 45).getTime();
  const rpc = createHandoffFsmRpc({ allowedRoots: [ws], now: () => fixedNow });

  try {
    // No HANDOFF.md yet
    const r0 = rpc.prepareArchive(null, { runId: 'run-0', workspaceRoot: ws });
    assert.equal(r0.ok, true);
    assert.equal(r0.archivePath, null);
    assert.equal(r0.baseline.existed, false);
    assert.equal(r0.baseline.mtimeMs, 0);
    assert.equal(r0.baseline.sha256, '');
    assert.equal(r0.baseline.size, 0);

    // First archive
    fs.writeFileSync(path.join(ws, 'HANDOFF.md'), '# First\ncontent-1\n', 'utf8');
    const r1 = rpc.prepareArchive(null, { runId: 'run-1', workspaceRoot: ws });
    assert.equal(r1.ok, true);
    assert.match(path.basename(r1.archivePath), /^HANDOFF-20261214-153045\.md$/);
    assert.equal(r1.baseline.existed, true);
    assert.equal(fs.readFileSync(r1.archivePath, 'utf8'), '# First\ncontent-1\n');

    // Second archive in exact same second -> -01.md
    fs.writeFileSync(path.join(ws, 'HANDOFF.md'), '# Second\ncontent-2\n', 'utf8');
    const r2 = rpc.prepareArchive(null, { runId: 'run-2', workspaceRoot: ws });
    assert.equal(r2.ok, true);
    assert.match(path.basename(r2.archivePath), /^HANDOFF-20261214-153045-01\.md$/);

    // Third archive in exact same second -> -02.md
    fs.writeFileSync(path.join(ws, 'HANDOFF.md'), '# Third\ncontent-3\n', 'utf8');
    const r3 = rpc.prepareArchive(null, { runId: 'run-3', workspaceRoot: ws });
    assert.equal(r3.ok, true);
    assert.match(path.basename(r3.archivePath), /^HANDOFF-20261214-153045-02\.md$/);

    // None of the prior archives were overwritten
    assert.equal(fs.readFileSync(r1.archivePath, 'utf8'), '# First\ncontent-1\n');
    assert.equal(fs.readFileSync(r2.archivePath, 'utf8'), '# Second\ncontent-2\n');
    assert.equal(fs.readFileSync(r3.archivePath, 'utf8'), '# Third\ncontent-3\n');
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('P0 daemon pollStatus: 4-gate freshness, structure, quiet-window stability & lessons.md detection', () => {
  const ws = makeTempDir();
  let clock = 10000;
  const rpc = createHandoffFsmRpc({ allowedRoots: [ws], now: () => clock, quietMs: 500 });

  try {
    const handoffFile = path.join(ws, 'HANDOFF.md');
    fs.writeFileSync(handoffFile, '# Old Handoff\n## Old\nprevious content padding to exceed minimal length easily 1234567890 1234567890 1234567890\n', 'utf8');
    const prep = rpc.prepareArchive(null, { runId: 'run-poll', workspaceRoot: ws });
    assert.equal(prep.ok, true);

    // Gate 1: unchanged mtime rejected
    const pUnchanged = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline });
    assert.equal(pUnchanged.ok, true);
    assert.equal(pUnchanged.ready, false);
    assert.equal(pUnchanged.reason, 'unchanged_mtime');

    // Gate 2: bumped mtime but identical sha256 rejected
    const futureSec = (prep.baseline.mtimeMs + 2000) / 1000;
    fs.utimesSync(handoffFile, futureSec, futureSec);
    const pSameHash = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline });
    assert.equal(pSameHash.ready, false);
    assert.equal(pSameHash.reason, 'unchanged_hash');

    // Gate 3a: too small (< 120 bytes)
    fs.writeFileSync(handoffFile, '# Short\n## Only\ntiny\n', 'utf8');
    fs.utimesSync(handoffFile, futureSec + 1, futureSec + 1);
    const pSmall = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline });
    assert.equal(pSmall.ready, false);
    assert.equal(pSmall.reason, 'too_small');

    // Gate 3b: missing ## section heading
    fs.writeFileSync(handoffFile, '# Title Only\n' + 'x'.repeat(160) + '\n', 'utf8');
    fs.utimesSync(handoffFile, futureSec + 2, futureSec + 2);
    const pNoSec = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline });
    assert.equal(pNoSec.ready, false);
    assert.equal(pNoSec.reason, 'invalid_structure');

    // Gate 4: valid content requires >= 500ms quiet window with identical size & sha256
    fs.writeFileSync(handoffFile, VALID_HANDOFF_MD, 'utf8');
    fs.utimesSync(handoffFile, futureSec + 3, futureSec + 3);
    clock = 20000;
    const p1 = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline });
    assert.equal(p1.ready, false);
    assert.equal(p1.stable, false);
    assert.equal(p1.reason, 'settling');
    assert.equal(p1.observation.at, 20000);

    // 300ms later (< 500ms): still waiting, keeps original observation.at
    clock = 20300;
    const p2 = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline, prevObservation: p1.observation });
    assert.equal(p2.ready, false);
    assert.equal(p2.stable, false);
    assert.equal(p2.observation.at, 20000);

    // Content mutates mid-window: resets observation timestamp
    fs.writeFileSync(handoffFile, VALID_HANDOFF_MD + '- Extra final line.\n', 'utf8');
    fs.utimesSync(handoffFile, futureSec + 4, futureSec + 4);
    clock = 20400;
    const p3 = rpc.pollStatus(null, { runId: 'run-poll', workspaceRoot: ws, baseline: prep.baseline, prevObservation: p2.observation });
    assert.equal(p3.ready, false);
    assert.equal(p3.stable, false);
    assert.equal(p3.observation.at, 20400);

    // Also update .agents/rules/lessons.md and advance >= 500ms
    const lessonsFile = path.join(ws, '.agents', 'rules', 'lessons.md');
    fs.mkdirSync(path.dirname(lessonsFile), { recursive: true });
    fs.writeFileSync(lessonsFile, '# Lessons\n- Always validate realpath containment.\n', 'utf8');
    fs.utimesSync(lessonsFile, futureSec + 5, futureSec + 5);

    clock = 20950;
    const p4 = rpc.pollStatus(null, {
      runId: 'run-poll',
      workspaceRoot: ws,
      baseline: prep.baseline,
      expectLessons: true,
      prevObservation: p3.observation,
    });
    assert.equal(p4.ok, true);
    assert.equal(p4.ready, true);
    assert.equal(p4.stable, true);
    assert.equal(p4.secretWarning, false);
    assert.equal(p4.lessonsUpdated, true);
    assert.equal(p4.reason, 'ready');
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('P1 daemon secret scanner blocks /compact on every secret pattern (HANDOFF.md & lessons.md) without false positives', () => {
  const samples = [
    ['private_key_pem', '-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAK'],
    ['bearer_token', 'Authorization: Bearer AbCdEf1234567890'],
    ['jwt_token', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc123def456'],
    ['openai_sk', 'sk-proj-1234567890abcdefghijklmnop'],
    ['github_pat', 'ghp_1234567890abcdef1234567890abcdef1234'],
    ['google_api_key', 'AIzaSyD1234567890abcdefghijkLMNOPQRSTU'],
    ['aws_akia', 'AKIAIOSFODNN7EXAMPLE'],
    ['api_key_assign', 'api_key=supersecretvalue123'],
    ['gemini_snlm0e', 'SNlM0e":"token_abc123456789"'],
    ['cookie_sid', 'Cookie: SID=g.a000abcdefgh1234567890'],
  ];

  for (const [label, snippet] of samples) {
    const res = scanSecretPatterns(`${VALID_HANDOFF_MD}\n${snippet}\n`);
    assert.equal(res.detected, true, `expected secret detection for ${label}`);
  }
  assert.equal(scanSecretPatterns(`${VALID_HANDOFF_MD}\nAPI key redacted as [REDACTED].\n`).detected, false);

  // End-to-end pollStatus blocks secret in HANDOFF.md AND in lessons.md
  const ws = makeTempDir();
  let clock = 50000;
  const rpc = createHandoffFsmRpc({ allowedRoots: [ws], now: () => clock, quietMs: 500 });
  try {
    const prep = rpc.prepareArchive(null, { runId: 'sec-1', workspaceRoot: ws });
    const handoffFile = path.join(ws, 'HANDOFF.md');
    fs.writeFileSync(handoffFile, `${VALID_HANDOFF_MD}\nLeaky key: sk-1234567890abcdefghijkl\n`, 'utf8');
    const p1 = rpc.pollStatus(null, { runId: 'sec-1', workspaceRoot: ws, baseline: prep.baseline });
    clock += 600;
    const p2 = rpc.pollStatus(null, { runId: 'sec-1', workspaceRoot: ws, baseline: prep.baseline, prevObservation: p1.observation });
    assert.equal(p2.secretWarning, true);
    assert.equal(p2.ready, false);
    assert.equal(p2.reason, 'secret_detected');

    // Clean HANDOFF.md, but secret in lessons.md
    fs.writeFileSync(handoffFile, VALID_HANDOFF_MD, 'utf8');
    const lessonsFile = path.join(ws, '.agents', 'rules', 'lessons.md');
    fs.mkdirSync(path.dirname(lessonsFile), { recursive: true });
    fs.writeFileSync(lessonsFile, '# Lessons\nDo not leak ghp_1234567890abcdef1234567890abcdef1234\n', 'utf8');
    const p3 = rpc.pollStatus(null, { runId: 'sec-1', workspaceRoot: ws, baseline: prep.baseline, expectLessons: true });
    clock += 600;
    const p4 = rpc.pollStatus(null, { runId: 'sec-1', workspaceRoot: ws, baseline: prep.baseline, expectLessons: true, prevObservation: p3.observation });
    assert.equal(p4.secretWarning, true);
    assert.equal(p4.ready, false);
    assert.equal(p4.reason, 'secret_detected');
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('repo-update-coordinator#executeRepoAction routes handoff.* without adding any CDP binding', async () => {
  const ws = makeTempDir();
  try {
    fs.writeFileSync(path.join(ws, 'HANDOFF.md'), VALID_HANDOFF_MD, 'utf8');
    const fakeUpd = { rootDir: ws };
    const prep = await executeRepoAction(fakeUpd, { action: HANDOFF_ACTIONS.PREPARE_ARCHIVE, runId: 'coord-1', workspaceRoot: ws });
    assert.equal(prep.ok, true);
    assert.ok(prep.archivePath && fs.existsSync(prep.archivePath));

    const denied = await executeRepoAction(fakeUpd, { action: HANDOFF_ACTIONS.POLL_STATUS, runId: 'coord-1', workspaceRoot: os.tmpdir() });
    assert.equal(denied.ok, false);
    assert.equal(denied.reason, 'workspace_not_allowed');

    const unknown = handleHandoffRepoAction(fakeUpd, { action: 'check' });
    assert.equal(unknown.ok, false);
    assert.equal(unknown.reason, 'unknown_handoff_action');
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('Swiss 2px burgundy alert bar: zero auto-send on threshold, CSS hygiene, dismiss snoozes, non-Swiss untouched', async () => {
  // Static CSS hygiene checks
  const css = cgHandoff.HANDOFF_CSS;
  assert.match(css, /backdrop-filter:none!important/);
  assert.match(css, /box-shadow:none!important/);
  assert.match(css, /height:2px/);
  assert.match(css, /--c-alert-bar/);
  assert.match(css, /--c-handoff-alert-line/);
  assert.match(css, /#7A2432/);
  assert.match(css, /#B24C5D/);
  assert.match(css, /scaleX/);
  assert.match(css, /prefers-reduced-motion/);
  assert.equal(/:has\(|blur\(|innerHTML/.test(css), false);

  // Swiss mode: threshold reached shows 2px burgundy bar and NEVER auto-sends /compact
  const swissCid = '11111111-1111-4111-8111-111111111111';
  const env = createFakeDom({ swiss: true, palette: 'xuan-paper', cascadeId: swissCid });
  let compactCalls = 0;
  let injectedPrompts = 0;
  const ctrl = cgClient.createContextGuardController({
    doc: env.doc,
    win: env.win,
    enabled: true,
    compactThreshold: '80',
    lang: 'zh-CN',
    autoPoll: false,
    countdownMs: 20,
    scrollSettleMs: 0,
    getContextSnapshot: async () => ({ cascadeId: swissCid, usedFraction: 0.86, verifiedCid: true }),
    onSubmitCompact: () => { compactCalls += 1; },
    onInjectHandoff: () => { injectedPrompts += 1; return { ok: true }; },
  });

  try {
    await ctrl.evaluateNow();
    await wait(80); // Well past countdownMs=20
    assert.equal(compactCalls, 0, 'Swiss mode must NEVER auto-compact');
    assert.equal(injectedPrompts, 0, 'Swiss mode must NEVER auto-inject prompt');
    assert.equal(ctrl.getDebugState().handoffState, 'ALERT_SHOWN');
    const bar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
    assert.ok(bar, '2px burgundy alert bar must be mounted');
    assert.equal(bar.getAttribute('data-ho-state'), 'ALERT_SHOWN');
    assert.equal(env.doc.querySelector('[data-testid="ag-prism-context-guard-banner"]'), null, 'legacy countdown banner must not mount');

    // Click "稍后" (dismiss)
    const dismissBtn = bar.querySelector('[data-ag-ho-act="dismiss"]');
    assert.ok(dismissBtn);
    dismissBtn.click();
    assert.equal(ctrl.getDebugState().handoffState, 'IDLE');
    assert.equal(env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]'), null);
  } finally {
    ctrl.destroy();
  }

  // Non-Swiss mode (palette=host): legacy auto-countdown triggers /compact normally
  const hostCid = '22222222-2222-4222-8222-222222222222';
  const hostEnv = createFakeDom({ swiss: true, palette: 'host', cascadeId: hostCid });
  let hostCompactCalls = 0;
  const hostCtrl = cgClient.createContextGuardController({
    doc: hostEnv.doc,
    win: hostEnv.win,
    enabled: true,
    compactThreshold: '80',
    lang: 'en',
    autoPoll: false,
    countdownMs: 0,
    scrollSettleMs: 0,
    getContextSnapshot: async () => ({ cascadeId: hostCid, usedFraction: 0.85, verifiedCid: true }),
    sendSilentCompactRpc: async () => { hostCompactCalls += 1; return { ok: true, method: 'rpc' }; },
  });
  try {
    await hostCtrl.evaluateNow();
    await waitFor(() => hostCompactCalls === 1, 500);
    assert.equal(hostCompactCalls, 1, 'non-Swiss host palette must preserve legacy silent RPC behavior');
    assert.equal(hostEnv.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]'), null);
  } finally {
    hostCtrl.destroy();
  }
});

test('Sequential dual-gate FSM: pre-start idle gap immunity, streaming flicker reset, handoff_only & handoff_compact + lessons.md', async () => {
  const ws = makeTempDir();
  const handoffFile = path.join(ws, 'HANDOFF.md');
  const lessonsFile = path.join(ws, '.agents', 'rules', 'lessons.md');
  fs.writeFileSync(handoffFile, '# Previous Handoff\n## Old\nold content before archive\n', 'utf8');

  let clock = 100000;
  const rpc = createHandoffFsmRpc({ allowedRoots: [ws], now: () => clock, quietMs: 50 });

  try {
    // Part A: handoff_compact + saveLessons + pre-start idle gap + streaming flicker reset
    const env = createFakeDom({ swiss: true, cascadeId: 'cid-loop-1' });
    let streaming = false; // Pre-start idle gap: NOT streaming right after injection!
    let compactArgs = null;
    let capturedPrompt = '';
    const visitedStates = [];

    const ho = cgHandoff.createHandoffController({
      doc: env.doc,
      win: env.win,
      cfg: { lang: 'zh-CN', threshold: 80 },
      nowFn: () => clock,
      readDraft: () => env.editor.value.trim(),
      isStreaming: () => streaming,
      findConvView: () => env.convView,
      detectCascadeId: () => 'cid-loop-1',
      getNavEpoch: () => 1,
      triggerSilentCompact: (cid, opts) => {
        compactArgs = { cid, opts };
        return { ok: true };
      },
      options: {
        workspaceRoot: ws,
        handoffPollIntervalMs: 15,
        handoffIdlePollMs: 15,
        handoffIdleSettleMs: 90,
        handoffWriteTimeoutMs: 5000,
        handoffIdleTimeoutMs: 5000,
        repoBridge: async (payload) => {
          visitedStates.push(ho.getState());
          return payload.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE
            ? rpc.prepareArchive(null, payload)
            : rpc.pollStatus(null, payload);
        },
        onInjectHandoff: async ({ prompt }) => {
          capturedPrompt = prompt;
          visitedStates.push(ho.getState());
          return { ok: true };
        },
      },
    });

    ho.onThresholdReached({ usedPct: 88, cascadeId: 'cid-loop-1', convView: env.convView });
    assert.equal(ho.getState(), 'ALERT_SHOWN');

    // Toggle lessons.md checkbox & click primary button ("交接并压缩")
    const bar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
    const chk = bar.querySelector('[data-ag-ho-act="toggle-lessons"]');
    chk.checked = true;
    chk.dispatchEvent({ type: 'change' });
    const startBtn = bar.querySelector('[data-ag-ho-act="handoff-compact"]');
    startBtn.click();

    // Wait until WAITING_HANDOFF_WRITE
    assert.equal(await waitFor(() => ho.getState() === 'WAITING_HANDOFF_WRITE'), true);
    assert.match(capturedPrompt, /saveLessons=true/);
    assert.match(capturedPrompt, /HANDOFF\.md/);

    // Pre-start idle gap immunity: even though streaming===false and time advances,
    // FSM must remain in WAITING_HANDOFF_WRITE until HANDOFF.md is written and quiet-stable!
    clock += 500;
    await wait(60);
    assert.equal(ho.getState(), 'WAITING_HANDOFF_WRITE');
    assert.equal(compactArgs, null);

    // Model starts streaming and writes HANDOFF.md + lessons.md
    streaming = true;
    fs.writeFileSync(handoffFile, VALID_HANDOFF_MD, 'utf8');
    const bumpSec = (Date.now() + 5000) / 1000;
    fs.utimesSync(handoffFile, bumpSec, bumpSec);
    fs.mkdirSync(path.dirname(lessonsFile), { recursive: true });
    fs.writeFileSync(lessonsFile, '# Lessons\n- Verified quiet window.\n', 'utf8');
    fs.utimesSync(lessonsFile, bumpSec, bumpSec);

    // Let poll 1 capture observation, then advance virtual clock across quietMs (50ms)
    await wait(30);
    clock += 80;
    assert.equal(await waitFor(() => ho.getState() === 'WAITING_IDLE_SETTLE'), true);
    assert.equal(compactArgs, null, 'must not compact while streaming is active');

    // Streaming flicker: false for 40ms (< 90ms settle), then true again -> must reset settle timer!
    streaming = false;
    await wait(25);
    clock += 40;
    await wait(25);
    assert.equal(ho.getState(), 'WAITING_IDLE_SETTLE');
    assert.equal(compactArgs, null);
    streaming = true; // flicker back on
    await wait(25);
    clock += 200; // Even though 200ms passed, streaming was true so timer reset
    await wait(25);
    assert.equal(ho.getState(), 'WAITING_IDLE_SETTLE');
    assert.equal(compactArgs, null);

    // Now streaming stops continuously for >= 90ms -> dispatches /compact -> DONE
    streaming = false;
    await wait(25);
    clock += 120;
    assert.equal(await waitFor(() => ho.getState() === 'DONE'), true);
    assert.deepEqual(compactArgs, { cid: 'cid-loop-1', opts: { expectedEpoch: 1, expectedCv: env.convView } });
    assert.equal(ho.getDebugState().activeTimers, 0);
    assert.ok(visitedStates.includes('ARCHIVING_OLD'));
    assert.ok(visitedStates.includes('INJECTING_HANDOFF'));
    assert.ok(visitedStates.includes('WAITING_HANDOFF_WRITE'));

    // Part B: handoff_only completes to DONE with ZERO /compact calls
    let onlyCompacts = 0;
    const hoOnly = cgHandoff.createHandoffController({
      doc: env.doc,
      win: env.win,
      cfg: { lang: 'en', threshold: 80 },
      nowFn: () => clock,
      readDraft: () => '',
      isStreaming: () => false,
      findConvView: () => env.convView,
      detectCascadeId: () => 'cid-loop-1',
      getNavEpoch: () => 2,
      triggerSilentCompact: () => { onlyCompacts += 1; return { ok: true }; },
      options: {
        workspaceRoot: ws,
        handoffPollIntervalMs: 15,
        handoffIdlePollMs: 15,
        handoffIdleSettleMs: 30,
        repoBridge: async (payload) =>
          payload.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE ? rpc.prepareArchive(null, payload) : rpc.pollStatus(null, payload),
        onInjectHandoff: async () => {
          fs.writeFileSync(handoffFile, VALID_HANDOFF_MD + '- handoff_only pass\n', 'utf8');
          const t2 = (Date.now() + 9000) / 1000;
          fs.utimesSync(handoffFile, t2, t2);
          return { ok: true };
        },
      },
    });
    hoOnly.onThresholdReached({ usedPct: 90, cascadeId: 'cid-loop-1', convView: env.convView });
    const startRes = await hoOnly.start('handoff_only', { saveLessons: false });
    assert.equal(startRes.ok, true);
    await wait(30);
    clock += 80;
    assert.equal(await waitFor(() => hoOnly.getState() === 'WAITING_IDLE_SETTLE'), true);
    await wait(30);
    clock += 60;
    assert.equal(await waitFor(() => hoOnly.getState() === 'DONE'), true);
    assert.equal(onlyCompacts, 0, 'handoff_only must NEVER dispatch /compact');
    assert.equal(hoOnly.getDebugState().activeTimers, 0);

    ho.destroy();
    hoOnly.destroy();
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});

test('Abort & timeout guards: draft_not_empty, secret_detected, session_changed, user_cancelled, write/idle timeouts (0 leaked timers)', async () => {
  const env = createFakeDom({ swiss: true, cascadeId: 'cid-abort' });
  let draft = 'unsent user text';
  let navEpoch = 1;
  let compactCalls = 0;

  // 1. Draft present before start -> ABORTED (draft_not_empty)
  const hoDraft = cgHandoff.createHandoffController({
    doc: env.doc,
    win: env.win,
    cfg: { lang: 'en' },
    readDraft: () => draft,
    isStreaming: () => false,
    findConvView: () => env.convView,
    detectCascadeId: () => 'cid-abort',
    getNavEpoch: () => navEpoch,
    triggerSilentCompact: () => { compactCalls += 1; return { ok: true }; },
    options: { repoBridge: async () => ({ ok: true, runId: 'r1', workspaceRoot: 'x', baseline: {} }) },
  });
  hoDraft.onThresholdReached({ usedPct: 85, cascadeId: 'cid-abort', convView: env.convView });
  const rDraft = await hoDraft.start('handoff_compact');
  assert.equal(rDraft.ok, false);
  assert.equal(rDraft.state, 'ABORTED');
  assert.equal(rDraft.reason, 'draft_not_empty');
  assert.equal(hoDraft.getDebugState().activeTimers, 0);
  hoDraft.destroy();

  // 2. Secret detected during WAITING_HANDOFF_WRITE -> ABORTED (secret_detected)
  draft = '';
  const hoSec = cgHandoff.createHandoffController({
    doc: env.doc,
    win: env.win,
    cfg: { lang: 'en' },
    readDraft: () => '',
    isStreaming: () => false,
    findConvView: () => env.convView,
    detectCascadeId: () => 'cid-abort',
    getNavEpoch: () => 1,
    triggerSilentCompact: () => { compactCalls += 1; return { ok: true }; },
    options: {
      handoffPollIntervalMs: 15,
      repoBridge: async (p) =>
        p.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE
          ? { ok: true, runId: 'r-sec', workspaceRoot: 'x', baseline: {} }
          : { ok: true, ready: false, stable: true, secretWarning: true, reason: 'secret_detected' },
      onInjectHandoff: async () => ({ ok: true }),
    },
  });
  hoSec.onThresholdReached({ usedPct: 85, cascadeId: 'cid-abort', convView: env.convView });
  await hoSec.start('handoff_compact');
  assert.equal(await waitFor(() => hoSec.getState() === 'ABORTED'), true);
  assert.equal(hoSec.getDebugState().reason, 'secret_detected');
  assert.equal(hoSec.getDebugState().activeTimers, 0);
  hoSec.destroy();

  // 3. Session / navEpoch change mid-flight -> ABORTED (session_changed)
  navEpoch = 1;
  const hoNav = cgHandoff.createHandoffController({
    doc: env.doc,
    win: env.win,
    cfg: { lang: 'en' },
    readDraft: () => '',
    isStreaming: () => false,
    findConvView: () => env.convView,
    detectCascadeId: () => 'cid-abort',
    getNavEpoch: () => navEpoch,
    triggerSilentCompact: () => { compactCalls += 1; return { ok: true }; },
    options: {
      handoffPollIntervalMs: 15,
      repoBridge: async (p) =>
        p.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE
          ? { ok: true, runId: 'r-nav', workspaceRoot: 'x', baseline: {} }
          : { ok: true, ready: false, stable: false },
      onInjectHandoff: async () => ({ ok: true }),
    },
  });
  hoNav.onThresholdReached({ usedPct: 85, cascadeId: 'cid-abort', convView: env.convView });
  await hoNav.start('handoff_compact');
  assert.equal(hoNav.getState(), 'WAITING_HANDOFF_WRITE');
  navEpoch = 2;
  assert.equal(await waitFor(() => hoNav.getState() === 'ABORTED'), true);
  assert.equal(hoNav.getDebugState().reason, 'session_changed');
  assert.equal(hoNav.getDebugState().activeTimers, 0);
  hoNav.destroy();

  // 4. User cancel mid-flight -> ABORTED (user_cancelled)
  const hoCancel = cgHandoff.createHandoffController({
    doc: env.doc,
    win: env.win,
    cfg: { lang: 'en' },
    readDraft: () => '',
    isStreaming: () => false,
    findConvView: () => env.convView,
    detectCascadeId: () => 'cid-abort',
    getNavEpoch: () => 1,
    options: {
      handoffPollIntervalMs: 30,
      repoBridge: async (p) =>
        p.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE
          ? { ok: true, runId: 'r-c', workspaceRoot: 'x', baseline: {} }
          : { ok: true, ready: false, stable: false },
      onInjectHandoff: async () => ({ ok: true }),
    },
  });
  hoCancel.onThresholdReached({ usedPct: 85, cascadeId: 'cid-abort', convView: env.convView });
  await hoCancel.start('handoff_compact');
  const bar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
  bar.querySelector('[data-ag-ho-act="cancel"]').click();
  assert.equal(hoCancel.getState(), 'ABORTED');
  assert.equal(hoCancel.getDebugState().reason, 'user_cancelled');
  assert.equal(hoCancel.getDebugState().activeTimers, 0);
  hoCancel.destroy();

  // 5. Write timeout -> ABORTED (handoff_write_timeout)
  const hoWto = cgHandoff.createHandoffController({
    doc: env.doc,
    win: env.win,
    cfg: { lang: 'en' },
    readDraft: () => '',
    isStreaming: () => false,
    findConvView: () => env.convView,
    detectCascadeId: () => 'cid-abort',
    getNavEpoch: () => 1,
    options: {
      handoffPollIntervalMs: 25,
      handoffWriteTimeoutMs: 60,
      repoBridge: async (p) =>
        p.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE
          ? { ok: true, runId: 'r-wto', workspaceRoot: 'x', baseline: {} }
          : { ok: true, ready: false, stable: false },
      onInjectHandoff: async () => ({ ok: true }),
    },
  });
  hoWto.onThresholdReached({ usedPct: 85, cascadeId: 'cid-abort', convView: env.convView });
  await hoWto.start('handoff_compact');
  assert.equal(await waitFor(() => hoWto.getState() === 'ABORTED', 1000), true);
  assert.equal(hoWto.getDebugState().reason, 'handoff_write_timeout');
  assert.equal(hoWto.getDebugState().activeTimers, 0);
  hoWto.destroy();

  // 6. Idle settle timeout -> ABORTED (idle_settle_timeout)
  let stuckStreaming = false;
  const hoIto = cgHandoff.createHandoffController({
    doc: env.doc,
    win: env.win,
    cfg: { lang: 'en' },
    readDraft: () => '',
    isStreaming: () => stuckStreaming,
    findConvView: () => env.convView,
    detectCascadeId: () => 'cid-abort',
    getNavEpoch: () => 1,
    options: {
      handoffPollIntervalMs: 10,
      handoffIdlePollMs: 15,
      handoffIdleTimeoutMs: 65,
      repoBridge: async (p) =>
        p.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE
          ? { ok: true, runId: 'r-ito', workspaceRoot: 'x', baseline: {} }
          : { ok: true, ready: true, stable: true, secretWarning: false },
      onInjectHandoff: async () => {
        stuckStreaming = true;
        return { ok: true };
      },
    },
  });
  hoIto.onThresholdReached({ usedPct: 85, cascadeId: 'cid-abort', convView: env.convView });
  await hoIto.start('handoff_compact');
  assert.equal(await waitFor(() => hoIto.getState() === 'ABORTED', 1000), true);
  assert.equal(hoIto.getDebugState().reason, 'idle_settle_timeout');
  assert.equal(hoIto.getDebugState().activeTimers, 0);
  hoIto.destroy();

  assert.equal(compactCalls, 0, 'none of the aborted/timed-out flows may dispatch /compact');
});

test('Budgets, Ch24 teardown, 9-locale i18n zero-CJK gate, and auto-handoff SKILL.md contract', () => {
  // 1. File size, line count, UTF-8 no BOM & LF checks
  const daemonPath = path.join(PKG_ROOT, 'src', 'daemon', 'handoff-fsm-rpc.mjs');
  const handoffJsPath = path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-handoff.js');
  const clientJsPath = path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-client.js');
  const skillPath = path.join(SUITE_ROOT, 'packages', 'personal-studio', 'skills', 'auto-handoff', 'SKILL.md');

  for (const fp of [daemonPath, handoffJsPath, clientJsPath, skillPath]) {
    assert.equal(fs.existsSync(fp), true, `missing required file: ${fp}`);
    const raw = fs.readFileSync(fp);
    assert.equal(raw[0] === 0xef && raw[1] === 0xbb && raw[2] === 0xbf, false, `BOM forbidden in ${fp}`);
    assert.equal(raw.includes(0x0d), false, `CRLF forbidden in ${fp}`);
  }

  const daemonSrc = fs.readFileSync(daemonPath, 'utf8');
  assert.ok(Buffer.byteLength(daemonSrc, 'utf8') <= 24576, 'handoff-fsm-rpc.mjs must be <= 24 KB');
  assert.ok(daemonSrc.split('\n').length <= 500, 'handoff-fsm-rpc.mjs must be <= 500 lines');
  assert.equal(/from\s+['"](?!node:|\.)/.test(daemonSrc), false, 'handoff-fsm-rpc.mjs must have 0 third-party imports');

  const handoffSrc = fs.readFileSync(handoffJsPath, 'utf8');
  assert.ok(Buffer.byteLength(handoffSrc, 'utf8') <= 20480, 'context-guard-handoff.js must be <= 20 KB');
  assert.equal(/innerHTML|:has\(|blur\(/.test(handoffSrc), false, 'context-guard-handoff.js must have 0 innerHTML / :has( / blur(');

  const clientSrc = fs.readFileSync(clientJsPath, 'utf8');
  assert.ok(Buffer.byteLength(clientSrc, 'utf8') <= 40960, 'context-guard-client.js must be <= 40 KB');
  assert.ok(clientSrc.split('\n').length <= 800, 'context-guard-client.js must be <= 800 lines');

  // 2. Ch24 + Ch32 compiled budgets across all 11 locales & teardown leaves 0 residue
  const swissBuilders = require('../src/channels/builders-swiss-suite.cjs');
  for (const lang of ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr', 'vi', 'pt-BR']) {
    const code = builders.buildContextGuardChannel({ contextGuard: 'on', compactThreshold: '80', language: lang }, { noCache: true });
    assert.ok(Buffer.byteLength(code, 'utf8') <= 65536, `Ch24 (${lang}) exceeded 65,536 B`);
  }

  const env = createFakeDom({ swiss: true });
  const ch32Code = swissBuilders.buildSwissSuiteChannel({ palette: 'obsidian', contextGuard: 'on', compactThreshold: '80', language: 'en' }, { noCache: true });
  const ch24Code = builders.buildContextGuardChannel({ contextGuard: 'on', compactThreshold: '80', language: 'en' }, { noCache: true });
  const ctx = vm.createContext({
    document: env.doc,
    navigator: env.win.navigator,
    location: env.win.location,
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval,
    console,
  });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  ctx.top = ctx;
  ctx.self = ctx;
  ctx.__agPrism = { getState: () => ({ cfg: { palette: 'obsidian', contextGuard: 'on', compactThreshold: '80', language: 'en' } }) };
  assert.equal(vm.runInContext(ch32Code, ctx).ok, true);
  assert.equal(vm.runInContext(ch24Code, ctx).ok, true);
  assert.ok(ctx.__agPrismContextGuardHandoff, 'Ch32 swissSuite must register __agPrismContextGuardHandoff');
  assert.equal(vm.runInContext(builders.CONTEXT_GUARD_REMOVE_EXPRESSION, ctx).ok, true);
  assert.equal(vm.runInContext(swissBuilders.SWISS_SUITE_REMOVE_EXPRESSION, ctx).ok, true);
  assert.equal(ctx.__agPrismContextGuardHandoff, undefined, 'teardown must delete __agPrismContextGuardHandoff');
  assert.equal(env.doc.getElementById('ag-prism-context-guard-handoff-css'), null);
  assert.equal(env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]'), null);

  // 3. 11 locales complete & 0 Han chars in non-CJK locales (en=2, ko=4, es=5, fr=6, de=7, tr=8, vi=9, pt-BR=10)
  const hoKeys = ['hoCompactBtn', 'hoOnlyBtn', 'hoLessons', 'hoDismissBtn', 'hoWorking', 'hoWaitWrite', 'hoWaitIdle', 'hoDone', 'hoAborted', 'hoSecretWarn', 'hoDraftWarn', 'hoError'];
  for (const k of hoKeys) {
    const row = cgI18n.COPY[k];
    assert.ok(Array.isArray(row) && row.length === 11, `i18n key ${k} must have 11 locales`);
    for (const idx of [2, 4, 5, 6, 7, 8, 9, 10]) {
      assert.ok(row[idx] && row[idx].trim().length > 0, `${k}[${idx}] must be non-empty`);
      assert.equal(/[\u4E00-\u9FFF]/.test(row[idx]), false, `${k}[${idx}] must not contain CJK Han chars`);
    }
  }

  // 4. auto-handoff/SKILL.md required sections & zero-secret checklist
  const skillMd = fs.readFileSync(skillPath, 'utf8');
  for (const marker of [
    '# Task Handoff',
    '## Completed',
    '## Key Decisions & Gotchas',
    '## Next Steps (Start Here)',
    '## Verification',
    '80',
    'saveLessons',
    '.agents/rules/lessons.md',
    'API keys',
    'JWT',
  ]) {
    assert.ok(skillMd.includes(marker), `auto-handoff/SKILL.md missing required content: ${marker}`);
  }
});

test('10. Orbit R3 hardening: unchanged secret non-abort, prose SNlM0e non-match, SPA/drop alert cleanup, dark selector & same-tick write', async () => {
  const ws = makeTempDir();
  const handoffFile = path.join(ws, 'HANDOFF.md');
  const rulesDir = path.join(ws, '.agents', 'rules');
  fs.mkdirSync(rulesDir, { recursive: true });
  const lessonsFile = path.join(rulesDir, 'lessons.md');
  try {
    // P1-1a: Prose mention of SNlM0e does NOT trigger false-positive secret warning
    assert.equal(scanSecretPatterns('Task 5 strips SNlM0e tokens safely.').detected, false);
    assert.equal(scanSecretPatterns('"SNlM0e":"token_abc123456789"').detected, true);

    // P1-1b: Pre-existing unchanged HANDOFF.md & lessons.md containing a secret must NOT abort before agent overwrites
    fs.writeFileSync(handoffFile, VALID_HANDOFF_MD + '\n- old key sk-oldsecret1234567890\n', 'utf8');
    fs.writeFileSync(lessonsFile, '# Lessons\n- old sk-oldlessonssecret123456\n', 'utf8');
    const fixedSec = Math.floor(Date.now() / 1000);
    fs.utimesSync(handoffFile, fixedSec, fixedSec);
    fs.utimesSync(lessonsFile, fixedSec, fixedSec);
    let nowMs = 5_000_000;
    const rpc = createHandoffFsmRpc({ allowedRoots: [ws], now: () => nowMs, quietMs: 500 });
    const prep = rpc.prepareArchive({}, { workspaceRoot: ws });
    assert.equal(prep.ok, true);

    const pUnchanged = rpc.pollStatus({}, {
      runId: prep.runId,
      workspaceRoot: ws,
      baseline: prep.baseline,
      expectLessons: true,
    });
    assert.equal(pUnchanged.ok, true);
    assert.equal(pUnchanged.secretWarning, false, 'Unchanged pre-existing files must not trigger premature secretWarning');
    assert.equal(pUnchanged.reason, 'unchanged_mtime');

    // P2-1: Same-tick mtimeMs with changed sha256 passes mtimeOk & lessonsUpdated & settles cleanly
    const cleanNew = VALID_HANDOFF_MD + '\n- Clean same-tick update verified\n';
    fs.writeFileSync(handoffFile, cleanNew, 'utf8');
    fs.utimesSync(handoffFile, fixedSec, fixedSec);
    fs.writeFileSync(lessonsFile, '# Lessons\n- Clean same-tick lessons update verified\n', 'utf8');
    fs.utimesSync(lessonsFile, fixedSec, fixedSec);
    const pSame1 = rpc.pollStatus({}, { runId: prep.runId, workspaceRoot: ws, baseline: prep.baseline, expectLessons: true });
    assert.equal(pSame1.secretWarning, false);
    assert.equal(pSame1.lessonsUpdated, true, 'Same-tick lessons.md write with changed sha256 must set lessonsUpdated=true');
    assert.equal(pSame1.reason, 'settling');
    nowMs += 600;
    const pSame2 = rpc.pollStatus({}, {
      runId: prep.runId,
      workspaceRoot: ws,
      baseline: prep.baseline,
      expectLessons: true,
      prevObservation: pSame1.observation,
    });
    assert.equal(pSame2.ready, true, 'Same-tick write with changed sha256 must pass once quiet window elapses');

    // P1-3: HANDOFF_CSS uses [data-ag-cs-theme="dark"] instead of dead [data-ag-cs-mode=dark]
    assert.equal(cgHandoff.HANDOFF_CSS.includes('[data-ag-cs-theme="dark"]'), true);
    assert.equal(cgHandoff.HANDOFF_CSS.includes('data-ag-cs-mode'), false);

    // P1-2: SPA conversation switch without URL change & threshold drop clear ALERT_SHOWN
    const cidA = '22222222-2222-4222-8222-222222222222';
    const cidB = '33333333-3333-4333-8333-333333333333';
    const env = createFakeDom({ cascadeId: cidA, swiss: true });
    let curCid = cidA;
    let curFrac = 0.86;
    const cg = cgClient.createContextGuardController({
      win: env.win,
      doc: env.doc,
      enabled: true,
      lang: 'zh-CN',
      autoPoll: false,
      autoObserve: false,
      compactThreshold: '80',
      getContextSnapshot: async () => ({ cascadeId: curCid, verifiedCid: true, usedFraction: curFrac, streaming: false, draft: '' }),
    });
    await cg.evaluateNow();
    assert.equal(cg.getDebugState().handoffState, 'ALERT_SHOWN');

    // Drop below threshold (e.g. manual compact) -> clears ALERT_SHOWN to IDLE
    curFrac = 0.25;
    await cg.evaluateNow();
    assert.equal(cg.getDebugState().handoffState, 'IDLE', 'Dropping below threshold must clear ALERT_SHOWN');

    // Re-trigger ALERT_SHOWN, then switch CID without changing URL
    curFrac = 0.88;
    await cg.evaluateNow();
    assert.equal(cg.getDebugState().handoffState, 'ALERT_SHOWN');
    curCid = cidB;
    env.convView.setAttribute('data-cascade-id', cidB);
    curFrac = 0.12;
    await cg.evaluateNow();
    assert.equal(cg.getDebugState().handoffState, 'IDLE', 'SPA conversation switch without URL change must clear ALERT_SHOWN');

    // Re-trigger ALERT_SHOWN, then set threshold='off' -> clears ALERT_SHOWN
    curFrac = 0.90;
    await cg.evaluateNow();
    assert.equal(cg.getDebugState().handoffState, 'ALERT_SHOWN');
    cg.sync({ compactThreshold: 'off' });
    await cg.evaluateNow();
    assert.equal(cg.getDebugState().handoffState, 'IDLE', 'Disabling threshold must clear ALERT_SHOWN');
    // Round 1 & 2 regressions: .ag-ho mounts directly on body with pointer-events:auto!important,
    // and resolveAllowedWorkspaceRoots decodes Windows file:///d%3A/... URIs from live Map<bucket,{pack,at}> telemetry caches.
    assert.match(cgHandoff.HANDOFF_CSS, /pointer-events:auto!important/);
    assert.match(cgHandoff.HANDOFF_CSS, /z-index:2147482500/);
    curFrac = 0.89;
    cg.sync({ compactThreshold: '80' });
    await cg.evaluateNow();
    const hoBar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
    assert.ok(hoBar && hoBar.parentNode === env.doc.body, '.ag-ho must mount on doc.body (escaping #ag-prism-overlay-portal)');
    cg.destroy();

    const encodedUri = 'file:///' + ws.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, d) => `${d}%3A`);
    const liveMap = new Map([
      ['bucket-1', { at: 1000, pack: { byId: new Map([[cidA, { id: cidA, workspaces: [{ workspaceFolderAbsoluteUri: encodedUri }] }]]), list: [] } }],
    ]);
    const roots = resolveAllowedWorkspaceRoots({ telemetry: { _backendSummariesCache: liveMap }, rootDir: os.tmpdir() }, {}, { cascadeId: cidA });
    assert.ok(roots.length >= 1 && roots[0].real.toLowerCase() === fs.realpathSync(ws).toLowerCase(), 'must resolve percent-encoded Windows workspace URI from live telemetry Map cache');
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
  }
});
