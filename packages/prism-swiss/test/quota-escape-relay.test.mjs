import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

import {
  HANDOFF_ACTIONS,
  HANDOFF_FRESH_MS,
  createHandoffFsmRpc,
  redactSecretText,
} from '../src/daemon/handoff-fsm-rpc.mjs';
import { executeRepoAction } from '../src/daemon/repo-update-coordinator.mjs';

const require = createRequire(import.meta.url);
const PKG_ROOT = path.resolve(import.meta.dirname, '..');
const cgI18n = require(path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-i18n.js'));
const cgShield = require(path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-shield.js'));
const cgHandoff = require(path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-handoff.js'));
const cgClient = require(path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-client.js'));
const builders = require(path.join(PKG_ROOT, 'src', 'channels', 'builders-ch23-ch24.cjs'));

function makeTempDir() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'prism-escape-'));
}

async function waitFor(pred, timeoutMs = 1500, stepMs = 10) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (pred()) return true;
    await new Promise((r) => setTimeout(r, stepMs));
  }
  return Boolean(pred());
}

class FakeEl {
  constructor(tag, doc) {
    this.tagName = String(tag || 'div').toUpperCase();
    this.ownerDocument = doc;
    this.attrs = new Map();
    this.children = [];
    this.parentNode = null;
    this.textContent = '';
    this.value = '';
    this.checked = false;
    this.disabled = false;
    this.hidden = false;
    this.type = '';
    this.className = '';
    this.listeners = new Map();
    this.style = {
      _map: new Map(),
      cssText: '',
      setProperty(k, v) {
        this._map.set(k, String(v));
      },
      getPropertyValue(k) {
        return this._map.get(k) || '';
      },
    };
  }
  get id() {
    return this.attrs.get('id') || '';
  }
  set id(v) {
    this.attrs.set('id', String(v || ''));
  }
  get isConnected() {
    let cur = this;
    while (cur) {
      if (cur === this.ownerDocument.documentElement) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  setAttribute(k, v) {
    const key = String(k);
    const val = String(v);
    this.attrs.set(key, val);
    if (key === 'class') this.className = val;
  }
  getAttribute(k) {
    return this.attrs.has(String(k)) ? this.attrs.get(String(k)) : null;
  }
  hasAttribute(k) {
    return this.attrs.has(String(k));
  }
  removeAttribute(k) {
    this.attrs.delete(String(k));
  }
  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) child.remove();
    child.parentNode = this;
    this.children.push(child);
    return child;
  }
  remove() {
    if (!this.parentNode) return;
    const i = this.parentNode.children.indexOf(this);
    if (i >= 0) this.parentNode.children.splice(i, 1);
    this.parentNode = null;
  }
  contains(node) {
    let cur = node;
    while (cur) {
      if (cur === this) return true;
      cur = cur.parentNode;
    }
    return false;
  }
  addEventListener(ev, fn) {
    if (!this.listeners.has(ev)) this.listeners.set(ev, new Set());
    this.listeners.get(ev).add(fn);
  }
  removeEventListener(ev, fn) {
    this.listeners.get(ev)?.delete(fn);
  }
  dispatchEvent(ev) {
    for (const fn of this.listeners.get(ev.type) || []) fn(ev);
    return true;
  }
  click() {
    this.dispatchEvent({ type: 'click', target: this, preventDefault() {}, stopPropagation() {} });
  }
  focus() {}
  select() {}
  matches(sel) {
    return String(sel)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .some((part) => {
        const tagM = part.match(/^([a-zA-Z0-9_-]+)/);
        if (tagM && this.tagName.toLowerCase() !== tagM[1].toLowerCase()) return false;
        const idM = part.match(/#([a-zA-Z0-9_-]+)/);
        if (idM && this.id !== idM[1]) return false;
        const attrRe = /\[([a-zA-Z0-9_-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\]]*)))?\]/g;
        let m;
        while ((m = attrRe.exec(part))) {
          const k = m[1];
          const expected = m[2] ?? m[3] ?? m[4];
          if (!this.hasAttribute(k)) return false;
          if (expected !== undefined && this.getAttribute(k) !== expected) return false;
        }
        return true;
      });
  }
  querySelectorAll(sel) {
    const out = [];
    const walk = (n) => {
      for (const ch of n.children) {
        if (ch.matches(sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel) {
    return this.querySelectorAll(sel)[0] || null;
  }
}

function createFakeDom({ swiss = true, cascadeId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', clipboard = null, execCommand = null } = {}) {
  const doc = {
    hidden: false,
    documentElement: null,
    head: null,
    body: null,
    execCommand: execCommand || undefined,
    createElement(tag) {
      return new FakeEl(tag, doc);
    },
    getElementById(id) {
      return doc.documentElement.querySelector(`#${id}`);
    },
    querySelector(sel) {
      return doc.documentElement.querySelector(sel);
    },
    querySelectorAll(sel) {
      return doc.documentElement.querySelectorAll(sel);
    },
    addEventListener() {},
    removeEventListener() {},
  };
  doc.documentElement = new FakeEl('html', doc);
  doc.head = new FakeEl('head', doc);
  doc.body = new FakeEl('body', doc);
  doc.documentElement.appendChild(doc.head);
  doc.documentElement.appendChild(doc.body);
  if (swiss) {
    doc.documentElement.setAttribute('data-ag-swiss-kinetic', '1');
    doc.documentElement.setAttribute('data-ag-cs-palette', 'xuan-paper');
  }
  const convView = doc.createElement('div');
  convView.setAttribute('data-testid', 'conversation-view');
  convView.setAttribute('data-active', 'true');
  convView.setAttribute('data-cascade-id', cascadeId);
  const editor = doc.createElement('textarea');
  editor.setAttribute('data-testid', 'agent-input-box');
  convView.appendChild(editor);
  doc.body.appendChild(convView);

  const win = {
    document: doc,
    navigator: { language: 'zh-CN', ...(clipboard ? { clipboard } : {}) },
    location: { pathname: `/c/${cascadeId}`, search: '', hash: '' },
    addEventListener() {},
    removeEventListener() {},
    __agPrismContextGuardI18n: cgI18n,
    __agPrismContextGuardShield: cgShield,
    __agPrismContextGuardHandoff: cgHandoff,
  };
  return { doc, win, convView, editor };
}

test('1. 5h quota extraction & anti-noise forecaster: warmup, reset jump, near-reset suppression, linear ETA, emergency <=5% & snooze', () => {
  const t0 = 1_700_000_000_000;
  const farReset = t0 + 3 * 3600_000;

  // Extraction from groups[*].windows['5h'], model matching, disabled/expired handling
  const extracted = cgHandoff.extractFiveHourQuota(
    {
      speed: { model: 'gemini-3-pro' },
      groups: [
        { id: 'claude-group', windows: { '5h': { remaining: 0.85, resetAt: farReset } } },
        { id: 'gemini-group', windows: { '5h': { remaining: 0.14, resetAt: farReset } } },
      ],
    },
    t0
  );
  assert.equal(extracted.remaining, 0.14);
  assert.equal(extracted.resetAt, farReset);
  assert.equal(extracted.groupId, 'gemini-group');
  assert.equal(cgHandoff.extractFiveHourQuota({ quota5h: { available: false, remaining: 0.02 } }, t0), null);

  const qf = cgHandoff.createQuotaForecaster();

  // Warmup: < 3 samples & < 3 min span must NOT trigger even on steep drop (anti-spike)
  assert.equal(qf.push({ remaining: 0.40, resetAt: farReset }, t0).triggered, false);
  const r2 = qf.push({ remaining: 0.20, resetAt: farReset }, t0 + 60_000);
  assert.equal(r2.triggered, false);
  assert.equal(r2.reason, 'warmup_samples');

  const r3Fast = qf.push({ remaining: 0.15, resetAt: farReset }, t0 + 120_000);
  assert.equal(r3Fast.triggered, false);
  assert.equal(r3Fast.reason, 'warmup_span');

  // Drop < 3% over >= 3 min must NOT trigger
  qf.reset();
  qf.push({ remaining: 0.20, resetAt: farReset }, t0);
  qf.push({ remaining: 0.19, resetAt: farReset }, t0 + 120_000);
  const rSmallDrop = qf.push({ remaining: 0.18, resetAt: farReset }, t0 + 240_000);
  assert.equal(rSmallDrop.triggered, false);
  assert.equal(rSmallDrop.reason, 'drop_below_min');

  // Reset jump (> prev + 0.02) clears buffer immediately
  const rJump = qf.push({ remaining: 0.95, resetAt: farReset }, t0 + 300_000);
  assert.equal(rJump.triggered, false);
  assert.equal(qf.getState().count, 1);

  // resetAt change clears buffer immediately
  qf.push({ remaining: 0.90, resetAt: farReset }, t0 + 360_000);
  assert.equal(qf.getState().count, 2);
  qf.push({ remaining: 0.88, resetAt: farReset + 3600_000 }, t0 + 420_000);
  assert.equal(qf.getState().count, 1);

  // Near-reset suppression: resetAt - now <= 15m suppresses EVEN when remaining <= 5%
  qf.reset();
  const nearReset = t0 + 10 * 60_000;
  const rNear = qf.push({ remaining: 0.03, resetAt: nearReset }, t0);
  assert.equal(rNear.triggered, false);
  assert.equal(rNear.suppressed, true);
  assert.equal(rNear.reason, 'near_reset');

  // Linear burn-rate trigger: >= 3 samples, >= 3m span, >= 3% drop, etaMin < 15m
  qf.reset();
  qf.push({ remaining: 0.20, resetAt: farReset }, t0);
  qf.push({ remaining: 0.16, resetAt: farReset }, t0 + 120_000);
  const rLin = qf.push({ remaining: 0.11, resetAt: farReset }, t0 + 240_000); // drop=0.09 over 4m => 0.0225/m => eta=4.89m
  assert.equal(rLin.triggered, true);
  assert.equal(rLin.reason, 'linear_eta');
  assert.ok(rLin.etaMin < 15 && rLin.etaMin > 4);

  // Snooze: 15 min silence OR another >= 5% drop wakes up early
  qf.snooze(t0 + 240_000, 0.11);
  const rSn1 = qf.push({ remaining: 0.08, resetAt: farReset }, t0 + 360_000); // only 3% drop, within 15m
  assert.equal(rSn1.triggered, false);
  assert.equal(rSn1.snoozed, true);

  const rSnDrop = qf.push({ remaining: 0.06, resetAt: farReset }, t0 + 420_000); // 0.11 - 0.06 = 0.05 => wakes up!
  assert.equal(rSnDrop.triggered, true);

  // Snooze expiration after 15 min
  qf.snooze(t0 + 420_000, 0.06);
  const rSnExp = qf.push({ remaining: 0.05, resetAt: farReset }, t0 + 420_000 + 16 * 60_000);
  assert.equal(rSnExp.triggered, true);

  // Emergency immediate trigger: <= 5% with > 15m before reset triggers on sample #1
  qf.reset();
  const rEmerg = qf.push({ remaining: 0.04, resetAt: farReset }, t0);
  assert.equal(rEmerg.triggered, true);
  assert.equal(rEmerg.emergency, true);
  assert.equal(rEmerg.reason, 'emergency_low');

  // Audit hardening: IEEE-754 boundary drops (0.20->0.17 = 0.029999999999999998; 0.15->0.10 = 0.04999999999999999)
  qf.reset();
  qf.push({ remaining: 0.20, resetAt: farReset, groupId: 'g1' }, t0);
  qf.push({ remaining: 0.185, resetAt: farReset, groupId: 'g1' }, t0 + 90_000);
  const rFp3 = qf.push({ remaining: 0.17, resetAt: farReset, groupId: 'g1' }, t0 + 180_000); // exact 3% in 3m => 0.01/m => eta=17m (>15)
  assert.equal(rFp3.reason, 'eta_safe');
  qf.snooze(t0 + 180_000, 0.15);
  const rFp5 = qf.push({ remaining: 0.10, resetAt: farReset, groupId: 'g1' }, t0 + 210_000); // exact 5% drop wakes up snooze
  assert.equal(rFp5.snoozed, undefined);

  // Audit hardening: cross-group groupId switch resets buffer so high->low group switch never fakes steep burn
  qf.reset();
  qf.push({ remaining: 0.80, resetAt: farReset, groupId: 'claude-group' }, t0);
  qf.push({ remaining: 0.78, resetAt: farReset, groupId: 'claude-group' }, t0 + 120_000);
  const rCross = qf.push({ remaining: 0.12, resetAt: farReset, groupId: 'gemini-group' }, t0 + 240_000);
  assert.equal(rCross.triggered, false);
  assert.equal(qf.getState().count, 1);
});

test('2. Daemon handoff.launchGeminiEscape: strict whitelist, symlink rejection, DI detached spawn, redaction, dryCheck & fallback brief', async () => {
  const ws = makeTempDir();
  const fakeBinDir = makeTempDir();
  try {
    const fakeGemini = path.join(fakeBinDir, 'Gemini.exe');
    const fakeOther = path.join(fakeBinDir, 'evil.exe');
    fs.writeFileSync(fakeGemini, 'MZ', 'utf8');
    fs.writeFileSync(fakeOther, 'MZ', 'utf8');

    const nowMs = 1_700_000_000_000;
    const spawned = [];
    let unrefCalled = false;
    const mockSpawn = (cmd, args, opts) => {
      spawned.push({ cmd, args, opts });
      return {
        on() {},
        unref() {
          unrefCalled = true;
        },
      };
    };

    // 1. Missing HANDOFF.md -> minimal metadata fallback brief + dryCheck (0 spawn)
    const rpc = createHandoffFsmRpc({
      allowedRoots: [ws],
      now: () => nowMs,
      geminiExePath: fakeGemini,
      spawn: mockSpawn,
    });
    const dryMissing = rpc.handleAction({}, { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: ws, dryCheck: true, quota5hPct: 4 });
    assert.equal(dryMissing.ok, true);
    assert.equal(dryMissing.launched, false);
    assert.equal(dryMissing.geminiInstalled, true);
    assert.equal(dryMissing.handoffFresh, false);
    assert.ok(dryMissing.brief.includes(path.basename(ws)));
    assert.ok(dryMissing.brief.includes('4%'));
    assert.equal(spawned.length, 0);

    // 2. Fresh HANDOFF.md with secrets -> handoffFresh=true, secrets redacted, rawInput exePath/args IGNORED, detached spawn
    const hp = path.join(ws, 'HANDOFF.md');
    fs.writeFileSync(hp, '# Task Handoff\n- Key: sk-liveSecret9876543210\n- Wire: "SNlM0e":"tok_secret_123456"\n', 'utf8');
    const freshSec = Math.floor((nowMs - 5 * 60_000) / 1000);
    fs.utimesSync(hp, freshSec, freshSec);

    const launchRes = rpc.handleAction(
      {},
      {
        action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE,
        workspaceRoot: ws,
        quota5hPct: 7,
        // Injection attempts from renderer must be completely ignored!
        geminiExePath: fakeOther,
        exePath: 'C:\\Windows\\System32\\cmd.exe',
        args: ['/c', 'calc.exe'],
      }
    );
    assert.equal(launchRes.ok, true);
    assert.equal(launchRes.launched, true);
    assert.equal(launchRes.geminiInstalled, true);
    assert.equal(launchRes.handoffFresh, true);
    assert.ok(launchRes.brief.includes('[REDACTED]'));
    assert.equal(launchRes.brief.includes('sk-liveSecret9876543210'), false);
    assert.equal(launchRes.brief.includes('tok_secret_123456'), false);
    assert.equal(spawned.length, 1);
    assert.equal(path.basename(spawned[0].cmd).toLowerCase(), 'gemini.exe');
    assert.deepEqual(spawned[0].args, []);
    assert.equal(spawned[0].opts.detached, true);
    assert.equal(spawned[0].opts.stdio, 'ignore');
    assert.equal(spawned[0].opts.windowsHide, false);
    assert.equal(spawned[0].opts.shell, undefined);
    assert.equal(unrefCalled, true);

    // 3. Stale HANDOFF.md (> 15 min) -> handoffFresh=false
    const staleSec = Math.floor((nowMs - HANDOFF_FRESH_MS - 60_000) / 1000);
    fs.utimesSync(hp, staleSec, staleSec);
    const dryStale = rpc.handleAction({}, { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: ws, dryCheck: true });
    assert.equal(dryStale.handoffFresh, false);

    // 4. Reject non-Gemini.exe DI path
    const rpcBadName = createHandoffFsmRpc({ allowedRoots: [ws], geminiExePath: fakeOther, spawn: mockSpawn });
    const badNameRes = rpcBadName.handleAction({}, { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: ws });
    assert.equal(badNameRes.ok, false);
    assert.equal(badNameRes.launched, false);
    assert.equal(badNameRes.geminiInstalled, false);
    assert.equal(badNameRes.reason, 'invalid_gemini_exe');
    assert.ok(badNameRes.brief.length > 0, 'redacted brief must still be returned for manual copy');

    // 5. Reject symlinked Gemini.exe via lstatSync
    const rpcSymExe = createHandoffFsmRpc({
      allowedRoots: [ws],
      geminiExePath: fakeGemini,
      spawn: mockSpawn,
      fs: {
        ...fs,
        lstatSync(p) {
          if (path.resolve(p).toLowerCase() === path.resolve(fakeGemini).toLowerCase()) {
            return { isSymbolicLink: () => true, isFile: () => false, isDirectory: () => false };
          }
          return fs.lstatSync(p);
        },
      },
    });
    const symRes = rpcSymExe.handleAction({}, { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: ws });
    assert.equal(symRes.ok, false);
    assert.equal(symRes.launched, false);
    assert.equal(symRes.reason, 'gemini_symlink_rejected');

    // 6. Reject workspace traversal & outside dir + route check via repo-update-coordinator.mjs#executeRepoAction
    const travRes = await executeRepoAction(
      { rootDir: ws },
      { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: `${ws}${path.sep}..${path.sep}outside`, dryCheck: true }
    );
    assert.equal(travRes.ok, false);
    assert.equal(travRes.reason, 'path_traversal');

    const outsideRes = await executeRepoAction(
      { rootDir: ws },
      { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: os.tmpdir(), dryCheck: true }
    );
    assert.equal(outsideRes.ok, false);
    assert.equal(outsideRes.reason, 'workspace_not_allowed');

    const routedDry = await executeRepoAction(
      { rootDir: ws },
      { action: HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE, workspaceRoot: ws, dryCheck: true }
    );
    assert.equal(routedDry.ok, true);
    assert.equal(routedDry.action, HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE);
    assert.equal(routedDry.launched, false);
    assert.equal(redactSecretText('clean text'), 'clean text');
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    fs.rmSync(fakeBinDir, { recursive: true, force: true });
  }
});

test('3. ContextGuard client micro-hook runs 5h escape even when compactThreshold="off" & renders ochre/burgundy dual-tone bar', async () => {
  const cid = '44444444-4444-4444-8444-444444444444';
  const env = createFakeDom({ swiss: true, cascadeId: cid });
  let nowMs = 1_700_000_000_000;
  const farReset = nowMs + 3 * 3600_000;

  // CSS dual-tone ochre -> burgundy check
  const css = cgHandoff.HANDOFF_CSS;
  assert.ok(css.includes('[data-ho-kind="quota"]'));
  assert.ok(css.includes('#9A5B25'));
  assert.ok(css.includes('#D69358'));
  assert.ok(css.includes('#7A2432'));
  assert.ok(css.includes('#B24C5D'));
  assert.equal(/innerHTML|:has\(|blur\(/.test(css), false);

  const cg = cgClient.createContextGuardController({
    win: env.win,
    doc: env.doc,
    enabled: true,
    compactThreshold: 'off', // Must STILL trigger 5h escape warning!
    lang: 'zh-CN',
    autoPoll: false,
    autoObserve: false,
    now: () => nowMs,
    getContextSnapshot: async () => ({
      cascadeId: cid,
      verifiedCid: true,
      usedFraction: 0.15,
      streaming: false,
      draft: '',
      groups: [{ id: 'gemini', windows: { '5h': { remaining: 0.04, resetAt: farReset } } }],
    }),
  });

  try {
    await cg.evaluateNow();
    const bar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
    assert.ok(bar, 'quota escape bar must mount even when compactThreshold="off"');
    assert.equal(bar.getAttribute('data-ho-kind'), 'quota');
    assert.equal(bar.querySelector('[data-ag-ho-act="quota-escape"]').hidden, false);
    assert.equal(bar.querySelector('[data-ag-ho-act="quota-direct"]').hidden, false);
    assert.equal(bar.querySelector('[data-ag-ho-act="handoff-compact"]').hidden, true);
  } finally {
    cg.destroy();
  }
});

test('4. Escape UX: fresh/zero-quota direct bypass, stale handoff_only->DONE auto-launch, secondary direct button & 3-tier clipboard fallback', async () => {
  const cid = '55555555-5555-4555-8555-555555555555';
  const farReset = Date.now() + 4 * 3600_000;

  // 4A. Fresh HANDOFF.md -> direct copy (Tier 1 navigator.clipboard) + launch with 0 handoff_only
  {
    const copied = [];
    const calls = [];
    const env = createFakeDom({
      swiss: true,
      cascadeId: cid,
      clipboard: {
        async writeText(text) {
          copied.push(text);
        },
      },
    });
    const ho = cgHandoff.createHandoffController({
      win: env.win,
      doc: env.doc,
      cfg: { lang: 'en' },
      readDraft: () => '',
      isStreaming: () => false,
      findConvView: () => env.convView,
      detectCascadeId: () => cid,
      getNavEpoch: () => 1,
      options: {
        repoBridge: async (p) => {
          calls.push(p);
          return { ok: true, launched: !p.dryCheck, geminiInstalled: true, handoffFresh: true, brief: 'FRESH_BRIEF' };
        },
      },
    });
    ho.onQuotaSample({ cascadeId: cid, convView: env.convView, quota5h: { remaining: 0.04, resetAt: farReset } });
    const res = await ho.escapeToGemini();
    assert.equal(res.launched, true);
    assert.equal(res.copied, true);
    assert.equal(res.copyMethod, 'clipboard');
    assert.deepEqual(copied, ['FRESH_BRIEF']);
    assert.equal(calls.filter((c) => c.action === 'handoff.prepareArchive').length, 0);
    ho.destroy();
  }

  // 4B. Zero/<=2% quota deadlock prevention -> bypasses handoff_only even if HANDOFF.md is stale!
  {
    const calls = [];
    let execCopied = false;
    const env = createFakeDom({
      swiss: true,
      cascadeId: cid,
      clipboard: {
        async writeText() {
          throw new Error('clipboard denied');
        },
      },
      execCommand(cmd) {
        if (cmd === 'copy') {
          execCopied = true;
          return true;
        }
        return false;
      },
    });
    const ho = cgHandoff.createHandoffController({
      win: env.win,
      doc: env.doc,
      cfg: { lang: 'en' },
      readDraft: () => '',
      isStreaming: () => false,
      findConvView: () => env.convView,
      detectCascadeId: () => cid,
      getNavEpoch: () => 1,
      options: {
        repoBridge: async (p) => {
          calls.push(p);
          return { ok: true, launched: !p.dryCheck, geminiInstalled: true, handoffFresh: false, brief: 'LOW_QUOTA_BRIEF' };
        },
      },
    });
    ho.onQuotaSample({ cascadeId: cid, convView: env.convView, quota5h: { remaining: 0.01, resetAt: farReset } });
    const res = await ho.escapeToGemini();
    assert.equal(res.launched, true);
    assert.equal(res.copied, true);
    assert.equal(res.copyMethod, 'execCommand');
    assert.equal(execCopied, true);
    assert.equal(calls.filter((c) => c.action === 'handoff.prepareArchive').length, 0);
    ho.destroy();
  }

  // 4C. Stale HANDOFF.md with remaining > 2% -> runs handoff_only, then auto-launches Gemini.exe upon DONE
  {
    const calls = [];
    const copied = [];
    const env = createFakeDom({
      swiss: true,
      cascadeId: cid,
      clipboard: {
        async writeText(text) {
          copied.push(text);
        },
      },
    });
    let injected = 0;
    const ho = cgHandoff.createHandoffController({
      win: env.win,
      doc: env.doc,
      cfg: { lang: 'en' },
      readDraft: () => '',
      isStreaming: () => false,
      findConvView: () => env.convView,
      detectCascadeId: () => cid,
      getNavEpoch: () => 1,
      options: {
        handoffPollIntervalMs: 10,
        handoffIdlePollMs: 10,
        handoffIdleSettleMs: 25,
        onInjectHandoff: async () => {
          injected += 1;
          return { ok: true };
        },
        repoBridge: async (p) => {
          calls.push(p);
          if (p.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE) {
            return { ok: true, runId: 'r-esc', workspaceRoot: 'ws', baseline: {} };
          }
          if (p.action === HANDOFF_ACTIONS.POLL_STATUS) {
            return { ok: true, ready: true, stable: true, secretWarning: false };
          }
          return { ok: true, launched: !p.dryCheck, geminiInstalled: true, handoffFresh: false, brief: 'NEW_HANDOFF_BRIEF' };
        },
      },
    });
    ho.onQuotaSample({ cascadeId: cid, convView: env.convView, quota5h: { remaining: 0.04, resetAt: farReset } });
    const st = await ho.escapeToGemini();
    assert.equal(st.ok, true);
    assert.equal(st.pendingHandoff, true);
    assert.equal(injected, 1);

    assert.equal(await waitFor(() => calls.some((c) => c.action === HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE && !c.dryCheck)), true);
    assert.equal(await waitFor(() => copied.includes('NEW_HANDOFF_BRIEF')), true);
    ho.destroy();
  }

  // 4D. Tier-3 clipboard failure -> persistent "Copy brief" fallback button stays visible & succeeds on retry
  {
    let allowClip = false;
    const copied = [];
    const env = createFakeDom({
      swiss: true,
      cascadeId: cid,
      clipboard: {
        async writeText(text) {
          if (!allowClip) throw new Error('blocked');
          copied.push(text);
        },
      },
      execCommand: () => false,
    });
    const ho = cgHandoff.createHandoffController({
      win: env.win,
      doc: env.doc,
      cfg: { lang: 'zh-CN' },
      readDraft: () => '',
      isStreaming: () => false,
      findConvView: () => env.convView,
      detectCascadeId: () => cid,
      getNavEpoch: () => 1,
      options: {
        repoBridge: async (p) => ({ ok: true, launched: !p.dryCheck, geminiInstalled: true, handoffFresh: true, brief: 'MANUAL_COPY_BRIEF' }),
      },
    });
    ho.onQuotaSample({ cascadeId: cid, convView: env.convView, quota5h: { remaining: 0.04, resetAt: farReset } });
    const bar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
    // Click secondary direct button
    bar.querySelector('[data-ag-ho-act="quota-direct"]').click();
    assert.equal(await waitFor(() => ho.getDebugState().copyFallbackVisible === true), true);
    const copyBtn = bar.querySelector('[data-ag-ho-act="copy-brief"]');
    assert.equal(copyBtn.hidden, false, 'persistent copy-brief fallback button must be visible');

    allowClip = true;
    copyBtn.click();
    assert.equal(await waitFor(() => copied.includes('MANUAL_COPY_BRIEF')), true);
    assert.equal(await waitFor(() => ho.getDebugState().copyFallbackVisible === false), true);
    ho.destroy();
  }
});

test('5. Budgets, Ch24 <= 65,536 B across all locales, 9-locale quota i18n zero-CJK gate & zero-residue teardown', () => {
  const clientPath = path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-client.js');
  const handoffPath = path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-handoff.js');
  const i18nPath = path.join(PKG_ROOT, 'vendor', 'context-guard', 'context-guard-i18n.js');
  const daemonPath = path.join(PKG_ROOT, 'src', 'daemon', 'handoff-fsm-rpc.mjs');

  assert.ok(fs.statSync(clientPath).size <= 40960, 'context-guard-client.js must remain <= 40,960 B');
  assert.ok(fs.statSync(handoffPath).size <= 20480, 'context-guard-handoff.js must remain <= 20 KB');
  assert.ok(fs.statSync(daemonPath).size <= 24576, 'handoff-fsm-rpc.mjs must remain <= 24 KB');
  assert.ok(fs.readFileSync(daemonPath, 'utf8').split('\n').length <= 500, 'handoff-fsm-rpc.mjs must remain <= 500 lines');
  assert.ok(fs.existsSync(i18nPath));

  for (const k of ['hoQuotaTitle', 'hoQuotaBtn', 'hoQuotaDirectBtn', 'hoQuotaCopied', 'hoGeminiMissing', 'hoCopyBriefBtn']) {
    const row = cgI18n.COPY[k];
    assert.ok(Array.isArray(row) && row.length === 11, `${k} must have 11 locales`);
    for (const idx of [2, 4, 5, 6, 7, 8, 9, 10]) {
      assert.ok(row[idx] && row[idx].trim().length > 0, `${k}[${idx}] must be non-empty`);
      assert.equal(/[\u4E00-\u9FFF]/.test(row[idx]), false, `${k}[${idx}] must have 0 Han chars`);
    }
  }

  for (const lang of ['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr', 'vi', 'pt-BR']) {
    const code = builders.buildContextGuardChannel({ contextGuard: 'on', compactThreshold: '80', language: lang }, { noCache: true });
    assert.ok(Buffer.byteLength(code, 'utf8') <= 65536, `Ch24 (${lang}) exceeded 65,536 B`);
  }

  // Mount Ch32 + Ch24 in VM, verify quota exports, then teardown cleanly with 0 residue
  const swissBuilders = require('../src/channels/builders-swiss-suite.cjs');
  const env = createFakeDom({ swiss: true });
  const ch32Code = swissBuilders.buildSwissSuiteChannel({ palette: 'obsidian', contextGuard: 'on', compactThreshold: 'off', language: 'en' }, { noCache: true });
  const ch24Code = builders.buildContextGuardChannel({ contextGuard: 'on', compactThreshold: 'off', language: 'en' }, { noCache: true });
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
  ctx.__agPrism = { getState: () => ({ cfg: { palette: 'obsidian', contextGuard: 'on', compactThreshold: 'off', language: 'en' } }) };
  assert.equal(vm.runInContext(ch32Code, ctx).ok, true);
  assert.equal(vm.runInContext(ch24Code, ctx).ok, true);
  assert.equal(typeof ctx.__agPrismContextGuardHandoff.extractFiveHourQuota, 'function');
  assert.equal(typeof ctx.__agPrismContextGuardHandoff.createQuotaForecaster, 'function');

  assert.equal(vm.runInContext(builders.CONTEXT_GUARD_REMOVE_EXPRESSION, ctx).ok, true);
  assert.equal(vm.runInContext(swissBuilders.SWISS_SUITE_REMOVE_EXPRESSION, ctx).ok, true);
  assert.equal(ctx.__agPrismContextGuardHandoff, undefined);
  assert.equal(env.doc.getElementById('ag-prism-context-guard-handoff-css'), null);
  assert.equal(env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]'), null);
});

test('6. Audit hardening: ancestor symlink reject, JSON api_key/SAPISID/PEM redaction, null pct, lessons-only secret scan, quota abort UI & dismiss race', async () => {
  const ws = makeTempDir();
  const baseBin = makeTempDir();
  try {
    const ancestorDir = path.join(baseBin, 'Google');
    const nestedDir = path.join(ancestorDir, 'Gemini');
    fs.mkdirSync(nestedDir, { recursive: true });
    const fakeGemini = path.join(nestedDir, 'Gemini.exe');
    fs.writeFileSync(fakeGemini, 'MZ', 'utf8');

    // 1. Ancestor symlink/junction in path to Gemini.exe must be rejected
    const mockFsAncSym = {
      ...fs,
      lstatSync(p) {
        if (path.resolve(p).toLowerCase() === path.resolve(ancestorDir).toLowerCase()) {
          return { isSymbolicLink: () => true, isDirectory: () => false, isFile: () => false };
        }
        return fs.lstatSync(p);
      },
    };
    const rpcAnc = createHandoffFsmRpc({ allowedRoots: [ws], geminiExePath: fakeGemini, fs: mockFsAncSym, spawn: () => { throw new Error('must not spawn'); } });
    const resAnc = rpcAnc.launchGeminiEscape({}, { workspaceRoot: ws });
    assert.equal(resAnc.ok, false);
    assert.equal(resAnc.reason, 'gemini_symlink_rejected');

    // 2. Mixed-slash UNC rejected; JSON api_key:, SAPISID=, truncated PEM redacted; quota5hPct: null -> unknown
    const rpc = createHandoffFsmRpc({ allowedRoots: [ws], geminiExePath: fakeGemini, spawn: () => ({ on() {}, unref() {} }) });
    assert.equal(rpc.launchGeminiEscape({}, { workspaceRoot: '\\/evil/share/ws' }).reason, 'invalid_workspace_path');
    const nullPctRes = rpc.launchGeminiEscape({}, { workspaceRoot: ws, dryCheck: true, quota5hPct: null });
    assert.equal(nullPctRes.brief.includes('unknown'), true);
    assert.equal(nullPctRes.brief.includes('0%'), false);

    const red = redactSecretText('{"api_key": "superSecret99", "cookie": "SAPISID=cookieVal88"}\n-----BEGIN PRIVATE KEY-----\nMIIErawTruncatedKey');
    assert.equal(red.includes('superSecret99'), false);
    assert.equal(red.includes('cookieVal88'), false);
    assert.equal(red.includes('MIIErawTruncatedKey'), false);

    // 3. Early !hSnap.exists still detects secret in updated lessons.md
    fs.mkdirSync(path.join(ws, '.agents', 'rules'), { recursive: true });
    fs.writeFileSync(path.join(ws, '.agents', 'rules', 'lessons.md'), '# Lessons\n- SAPISID=leakedCookie12345\n', 'utf8');
    const pLessonsSec = rpc.pollStatus({}, { runId: 'r-ls', workspaceRoot: ws, baseline: { existed: false, lessonsExisted: false } });
    assert.equal(pLessonsSec.secretWarning, true);
    assert.equal(pLessonsSec.reason, 'secret_detected');

    // 4. UI: abort on draft during Quota Handoff keeps data-ho-kind="quota"; failed escape does NOT reuse stale brief; dismiss during dryCheck aborts launch
    const env = createFakeDom({ swiss: true, clipboard: { writeText: async () => {} } });
    let launchCount = 0;
    let resolveDry = null;
    let modeFail = false;
    const ho = cgHandoff.create({
      win: env.win,
      doc: env.doc,
      cfg: { lang: 'en' },
      options: {
        handoffMode: 'manual-swiss',
        workspaceRoot: ws,
        repoBridge: async (req) => {
          if (req.action === 'handoff.launchGeminiEscape' && req.dryCheck) {
            if (resolveDry) {
              const p = new Promise((r) => { resolveDry = r; });
              return await p;
            }
            return { ok: true, handoffFresh: false, geminiInstalled: true, brief: '' };
          }
          if (req.action === 'handoff.launchGeminiEscape') {
            if (modeFail) return { ok: false, geminiInstalled: true, reason: 'workspace_not_allowed', brief: '' };
            launchCount += 1;
            return { ok: true, launched: true, geminiInstalled: true, brief: 'FRESH_BRIEF_OK' };
          }
          return { ok: true };
        },
      },
      readDraft: () => env.editor.value,
      isStreaming: () => false,
      findConvView: () => env.convView,
      detectCascadeId: () => 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    });

    const farReset = Date.now() + 3 * 3600_000;
    ho.onQuotaSample({ remaining: 0.04, resetAt: farReset, groupId: 'g1' });
    // Draft present -> start(MO) aborts, but bar MUST remain data-ho-kind="quota" with Open Gemini visible
    env.editor.value = 'unsent user text';
    await ho.escapeToGemini();
    const bar = env.doc.querySelector('[data-testid="ag-prism-context-guard-handoff"]');
    assert.equal(bar.getAttribute('data-ho-kind'), 'quota');
    assert.equal(bar.querySelector('[data-ag-ho-act="quota-direct"]').hidden, false);

    // Direct escape succeeds and populates lastBrief; subsequent failed escape MUST clear stale brief
    await ho.escapeToGemini({ direct: true });
    assert.equal(ho.getDebugState().lastBrief, 'FRESH_BRIEF_OK');
    modeFail = true;
    await ho.escapeToGemini({ direct: true });
    assert.equal(ho.getDebugState().lastBrief, '');
    assert.equal(launchCount, 1);

    // Dismissing quota alert while dryCheck is in-flight prevents subsequent Gemini launch
    modeFail = false;
    resolveDry = () => {};
    env.editor.value = '';
    const inflight = ho.escapeToGemini();
    ho.dismissQuota();
    resolveDry({ ok: true, handoffFresh: true, geminiInstalled: true, brief: 'SHOULD_NOT_LAUNCH' });
    const raceRes = await inflight;
    assert.equal(raceRes.ok, false);
    assert.equal(raceRes.reason, 'dismissed');
    assert.equal(launchCount, 1);
    ho.destroy();
  } finally {
    fs.rmSync(ws, { recursive: true, force: true });
    fs.rmSync(baseBin, { recursive: true, force: true });
  }
});
