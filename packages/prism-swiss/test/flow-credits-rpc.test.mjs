// Added 2026-12-14 (minimalist-traditional-agy-suite): Task 5 tests for zero-browser Flow credits RPC, delta push, and Ch1+Ch13 Swiss three-source telemetry bar.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import {
  FLOW_CREDITS_TTL_MS,
  FLOW_CREDITS_ERROR_TTL_MS,
  FLOW_CREDITS_MISSING_TTL_MS,
  FLOW_CREDITS_TIMEOUT_MS,
  createFlowCreditsController,
  mergeHostPlanFlowCredits,
  normalizeFlowCreditsSnapshot,
  resolveFlowPythonEnv,
} from '../src/daemon/flow-credits-rpc.mjs';
import { computeMetricsSnapshotSig, buildMetricsBindingReply } from '../src/daemon/metrics-delta.mjs';
import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';
import { METRICS_BINDING } from '../src/daemon/constants.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const capsuleSkin = require(path.join(ROOT, 'vendor', 'pulse-dashboard', 'capsule-skin.js'));
const inlineFallback = require(path.join(ROOT, 'vendor', 'pulse-dashboard', 'inline-fallback.js'));
const pulseBridge = require(path.join(ROOT, 'pulse-vial-bridge.js'));
const swissTokens = require(path.join(ROOT, 'src', 'runtime', 'swiss-tokens.js'));
const swissKinetic = require(path.join(ROOT, 'src', 'runtime', 'swiss-kinetic.js'));
const uiMainFactory = require(path.join(ROOT, 'ui-runtime.js'));
const i18nCore = require(path.join(ROOT, 'i18n-core.js'));
const i18nLocales = require(path.join(ROOT, 'i18n-locales.js'));

const CANONICAL_9_LOCALES = ['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];
const NON_CJK_LOCALES = ['en', 'ko', 'es', 'fr', 'de', 'tr'];
const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;

function makeMiniDomEnv({ htmlAttrs = {}, cascadeId = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee' } = {}) {
  const storage = new Map();
  const docListeners = new Map();
  const winListeners = new Map();
  const rafs = new Map();
  let rafSeq = 1;
  let rafCalls = 0;

  const makeStyle = (owner) => {
    const m = new Map();
    return new Proxy(
      {
        setProperty(k, v) { m.set(k, String(v)); },
        getPropertyValue(k) { return m.get(k) || ''; },
        removeProperty(k) { m.delete(k); },
      },
      {
        get(t, p) { return p in t ? t[p] : (typeof p === 'string' ? (m.get(p) || '') : undefined); },
        set(t, p, v) { if (typeof p === 'string') { v === '' || v == null ? m.delete(p) : m.set(p, String(v)); } return true; },
      }
    );
  };

  const matchOne = (el, tok) => {
    if (!tok || !el._attrs) return false;
    let r = tok.trim();
    if (!r || r.includes(' ') || r.includes('>')) return false;
    const tm = r.match(/^[a-zA-Z0-9-]+/);
    if (tm) {
      if (el.tagName !== tm[0].toUpperCase()) return false;
      r = r.slice(tm[0].length);
    }
    for (const m of r.matchAll(/#([a-zA-Z0-9_-]+)/g)) if (el.getAttribute('id') !== m[1]) return false;
    const cls = (el.getAttribute('class') || '').split(/\s+/).filter(Boolean);
    for (const m of r.matchAll(/\.([a-zA-Z0-9_-]+)/g)) if (!cls.includes(m[1])) return false;
    for (const m of r.matchAll(/\[([a-zA-Z0-9_-]+)(?:=["']?([^"'\]\s]+)["']?)?\]/g)) {
      if (!el.hasAttribute(m[1])) return false;
      if (m[2] !== undefined && el.getAttribute(m[1]) !== m[2]) return false;
    }
    return true;
  };

  const matchesSel = (el, sel) => String(sel).split(',').some((part) => {
    const p = part.trim();
    if (p.includes('>')) {
      const segs = p.split(/\s*>\s*/);
      let cur = el;
      for (let i = segs.length - 1; i >= 0; i--) {
        if (!cur || !matchOne(cur, segs[i])) return false;
        cur = cur.parentNode;
      }
      return true;
    }
    return matchOne(el, p);
  });

  const walk = (root, fn) => {
    for (const c of root.children || []) {
      fn(c);
      walk(c, fn);
    }
  };

  const mkNode = (tag, initAttrs = {}) => {
    const _attrs = new Map();
    const listeners = new Map();
    const el = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      _attrs,
      children: [],
      parentNode: null,
      parentElement: null,
      shadowRoot: null,
      isConnected: true,
      hidden: false,
      textContent: '',
      clientWidth: 960,
      clientHeight: 600,
      get id() { return _attrs.get('id') || ''; },
      set id(v) { _attrs.set('id', String(v)); },
      get className() { return _attrs.get('class') || ''; },
      set className(v) { _attrs.set('class', String(v)); },
      get firstChild() { return el.children[0] || null; },
      get firstElementChild() { return el.children[0] || null; },
      get nextSibling() {
        if (!el.parentNode) return null;
        const i = el.parentNode.children.indexOf(el);
        return i >= 0 && i + 1 < el.parentNode.children.length ? el.parentNode.children[i + 1] : null;
      },
      classList: {
        contains: (c) => (el.getAttribute('class') || '').split(/\s+/).includes(c),
        add: (...cs) => { const s = new Set((el.getAttribute('class') || '').split(/\s+/).filter(Boolean)); cs.forEach((c) => s.add(c)); el.className = [...s].join(' '); },
        remove: (...cs) => { const s = new Set((el.getAttribute('class') || '').split(/\s+/).filter(Boolean)); cs.forEach((c) => s.delete(c)); el.className = [...s].join(' '); },
      },
      setAttribute(k, v) { if (k === 'hidden') el.hidden = true; _attrs.set(k, String(v)); },
      getAttribute(k) { return _attrs.has(k) ? _attrs.get(k) : null; },
      hasAttribute(k) { return _attrs.has(k); },
      removeAttribute(k) { if (k === 'hidden') el.hidden = false; _attrs.delete(k); },
      appendChild(c) {
        if (c.parentNode) c.remove();
        c.parentNode = el;
        c.parentElement = el.tagName === '#SHADOW-ROOT' ? null : el;
        c.isConnected = el.isConnected;
        el.children.push(c);
        return c;
      },
      insertBefore(c, ref) {
        if (!ref) return el.appendChild(c);
        const i = el.children.indexOf(ref);
        if (i < 0) return el.appendChild(c);
        if (c.parentNode) c.remove();
        c.parentNode = el;
        c.parentElement = el.tagName === '#SHADOW-ROOT' ? null : el;
        c.isConnected = el.isConnected;
        el.children.splice(i, 0, c);
        return c;
      },
      removeChild(c) {
        const i = el.children.indexOf(c);
        if (i >= 0) { el.children.splice(i, 1); c.parentNode = c.parentElement = null; c.isConnected = false; }
        return c;
      },
      remove() { if (el.parentNode) el.parentNode.removeChild(el); },
      attachShadow({ mode }) {
        const sr = mkNode('#shadow-root');
        sr.mode = mode;
        sr.host = el;
        sr.isConnected = el.isConnected;
        el.shadowRoot = sr;
        return sr;
      },
      getElementById(id) { let hit = null; walk(el, (n) => { if (!hit && n.getAttribute('id') === id) hit = n; }); return hit; },
      querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
      querySelectorAll(sel) { const out = []; walk(el, (n) => { if (matchesSel(n, sel)) out.push(n); }); return out; },
      matches(sel) { return matchesSel(el, sel); },
      closest(sel) { let c = el; while (c) { if (c.matches?.(sel)) return c; c = c.parentElement; } return null; },
      contains(other) { let c = other; while (c) { if (c === el) return true; c = c.parentNode; } return false; },
      addEventListener(t, fn) { if (!listeners.has(t)) listeners.set(t, new Set()); listeners.get(t).add(fn); },
      removeEventListener(t, fn) { listeners.get(t)?.delete(fn); },
      dispatchEvent(ev = {}) {
        const event = { type: ev.type || '', target: el, preventDefault() {}, stopPropagation() {}, ...ev };
        for (const fn of [...(listeners.get(event.type) || [])]) fn(event);
        return true;
      },
      getBoundingClientRect: () => ({ left: 40, top: 400, right: 860, bottom: 432, width: 820, height: 32 }),
    };
    el.style = makeStyle(el);
    for (const [k, v] of Object.entries(initAttrs)) el.setAttribute(k, v);
    return el;
  };

  const docEl = mkNode('html', htmlAttrs);
  const head = mkNode('head');
  const body = mkNode('body');
  docEl.appendChild(head);
  docEl.appendChild(body);

  const convView = mkNode('div', { 'data-testid': 'conversation-view', 'data-cascade-id': cascadeId });
  const inputBox = mkNode('div', { 'data-testid': 'agent-input-box' });
  const footer = mkNode('div', { class: 'agy-composer-footer' });
  const sendBtn = mkNode('button', { 'data-testid': 'send-button' });
  footer.appendChild(mkNode('div'));
  footer.appendChild(sendBtn);
  inputBox.appendChild(footer);
  convView.appendChild(inputBox);
  body.appendChild(convView);

  const doc = {
    hidden: false,
    readyState: 'complete',
    title: 'Antigravity',
    documentElement: docEl,
    head,
    body,
    activeElement: null,
    hasFocus: () => true,
    createElement: (t) => mkNode(t),
    createElementNS: (_ns, t) => mkNode(t),
    getElementById: (id) => docEl.getElementById(id),
    querySelector: (s) => docEl.querySelector(s),
    querySelectorAll: (s) => docEl.querySelectorAll(s),
    addEventListener(t, fn) { if (!docListeners.has(t)) docListeners.set(t, new Set()); docListeners.get(t).add(fn); },
    removeEventListener(t, fn) { docListeners.get(t)?.delete(fn); },
  };

  const win = {
    document: doc,
    innerWidth: 1280,
    innerHeight: 800,
    devicePixelRatio: 1,
    location: { href: `vscode-file://vscode-app/c/${cascadeId}`, pathname: `/c/${cascadeId}`, hash: '', search: '' },
    navigator: { language: 'zh-CN', languages: ['zh-CN'] },
    performance: { now: () => Date.now() },
    localStorage: {
      getItem: (k) => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class { observe() {} disconnect() {} },
    requestAnimationFrame(fn) { rafCalls += 1; const id = rafSeq++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    setTimeout,
    clearTimeout,
    setInterval: () => 1,
    clearInterval() {},
    addEventListener(t, fn) { if (!winListeners.has(t)) winListeners.set(t, new Set()); winListeners.get(t).add(fn); },
    removeEventListener(t, fn) { winListeners.get(t)?.delete(fn); },
    __agPrismCapsuleSkin: capsuleSkin,
    __agPrismI18nCore: i18nCore,
    __agPrismI18nLocales: i18nLocales,
    __agPrismSwissTokens: swissTokens,
    __agPrismSwissKinetic: swissKinetic,
    __agCsPulseVialBridge: pulseBridge,
    Map, Set, WeakMap, WeakSet, Array, Object, Math, Number, String, Boolean, Date, Promise, RegExp, JSON, Proxy, Error, Symbol,
  };
  win.window = win;
  win.globalThis = win;
  doc.defaultView = win;

  return { doc, win, docEl, footer, convView, storage, getRafCalls: () => rafCalls, rafs };
}

test('1. Flow credits RPC: JSON parse, 5-minute TTL cache, single-flight dedup & zero sensitive field leakage', async () => {
  assert.equal(FLOW_CREDITS_TTL_MS, 300_000);
  assert.equal(FLOW_CREDITS_TIMEOUT_MS, 5_000);

  let fakeNow = 1_000_000;
  let calls = 0;
  const ctl = createFlowCreditsController({
    now: () => fakeNow,
    runner: async () => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 25));
      return {
        ok: true,
        status: 'ok',
        profile: 'default',
        authenticated: true,
        credits: 1280,
        sku: 'google_one_ai_pro',
        // Simulated sensitive fields that must be stripped by sanitizer
        email: 'leak@example.com',
        cookie: 'SID=super-secret-cookie',
        at: 'SNlM0e-secret-at-token',
        url: 'https://flow.google.com/?at=secret',
      };
    },
  });

  // Single-flight deduplication across 3 concurrent callers
  const [r1, r2, r3] = await Promise.all([ctl.refresh(), ctl.refresh(), ctl.refresh()]);
  assert.equal(calls, 1, 'Concurrent refresh() calls must share a single inflight probe');
  assert.deepEqual(r1, r2);
  assert.deepEqual(r2, r3);
  assert.equal(r1.ok, true);
  assert.equal(r1.status, 'ok');
  assert.equal(r1.credits, 1280);
  assert.equal(r1.sku, 'google_one_ai_pro');
  assert.equal(r1.profile, 'default');
  assert.equal(r1.authenticated, true);
  assert.equal(r1.fetchedAt, fakeNow);

  // Zero sensitive fields or tokens in serialized payload
  const dumped = JSON.stringify(r1);
  for (const needle of ['leak@example.com', 'super-secret-cookie', 'SNlM0e', 'https://', 'email', 'cookie']) {
    assert.equal(dumped.includes(needle), false, `Sanitized snapshot must not leak "${needle}"`);
  }

  // Within 5-minute TTL (299s) -> cache hit
  fakeNow += 299_000;
  const cachedHit = await ctl.refresh();
  assert.equal(calls, 1, 'refresh() within 300,000 ms TTL must return cached snapshot');
  assert.equal(cachedHit.credits, 1280);

  // Past 5-minute TTL (301s) -> refreshes again
  fakeNow += 2_000;
  await ctl.refresh();
  assert.equal(calls, 2, 'refresh() past 300,000 ms TTL must re-fetch');

  // force: true bypasses fresh cache
  await ctl.refresh({ force: true });
  assert.equal(calls, 3, 'refresh({ force: true }) must bypass TTL cache');

  // Direct sanitizer redaction edge cases (email-like profile/sku/reason rejected)
  const scrubbed = normalizeFlowCreditsSnapshot({
    ok: true,
    status: 'ok',
    credits: 42,
    profile: 'user@gmail.com',
    sku: 'SID=abc; token=xyz',
    reason: 'https://flow.google.com',
  }, 123);
  assert.equal(scrubbed.profile, null);
  assert.equal(scrubbed.sku, null);
  assert.equal(scrubbed.credits, 42);
});

test('2. Zero-popup graceful degradation: unauthenticated, no_profile_cookies, proxy_configured, missing python & static zero-browser audit', async () => {
  // Missing python -> 0 spawns + cached missing status
  const resolved = resolveFlowPythonEnv({
    pythonPath: 'Z:\\definitely-missing\\python.exe',
    gflowSrcDir: 'Z:\\definitely-missing\\src',
    searchSystemPath: false,
  });
  assert.equal(resolved.pythonPath, null);

  const missingCtl = createFlowCreditsController({
    pythonPath: 'Z:\\definitely-missing\\python.exe',
    gflowSrcDir: 'Z:\\definitely-missing\\src',
    searchSystemPath: false,
  });
  const m1 = await missingCtl.refresh();
  assert.equal(m1.ok, false);
  assert.equal(m1.status, 'missing');
  assert.equal(m1.reason, 'gflow_not_found');
  assert.equal(m1.profile, null);
  assert.equal(m1.authenticated, false);
  assert.equal(m1.credits, null);
  assert.equal(m1.sku, null);

  // unauthenticated / no_profile_cookies
  const unauthCtl = createFlowCreditsController({
    runner: async () => ({
      ok: false,
      status: 'unauthenticated',
      reason: 'no_profile_cookies',
      profile: 'default',
      authenticated: false,
      credits: null,
      sku: null,
    }),
  });
  const u1 = await unauthCtl.refresh();
  assert.equal(u1.ok, false);
  assert.equal(u1.status, 'unauthenticated');
  assert.equal(u1.reason, 'no_profile_cookies');
  assert.equal(u1.credits, null);

  // proxy_configured unavailable fallback
  const proxyCtl = createFlowCreditsController({
    runner: async () => ({
      ok: false,
      status: 'unavailable',
      reason: 'proxy_configured',
      profile: 'default',
      authenticated: false,
      credits: null,
      sku: null,
    }),
  });
  const p1 = await proxyCtl.refresh();
  assert.equal(p1.ok, false);
  assert.equal(p1.status, 'unavailable');
  assert.equal(p1.reason, 'proxy_configured');
  assert.equal(p1.credits, null);

  // Static zero-browser & Law 7c AV compliance audit on flow-credits-rpc.mjs
  const src = fs.readFileSync(path.join(ROOT, 'src', 'daemon', 'flow-credits-rpc.mjs'), 'utf8');
  assert.equal(/FlowApiClient|playwright|gflow\s+credits/i.test(src), false, 'Must NEVER reference FlowApiClient, playwright, or gflow credits CLI');
  assert.equal(/['"](?:-e|--eval)['"]/.test(src), false, 'Must NEVER pass -e or --eval to spawn (Law 7c)');
  assert.ok(src.includes("spawn(pythonPath, ['-']") && src.includes('windowsHide: true'), 'Must spawn python with stdin "-" and windowsHide: true');
});

test('3. Hard timeout kills hung child process and caches timeout error cleanly', async () => {
  let fakeNow = 50_000;
  const ctl = createFlowCreditsController({
    pythonPath: process.execPath,
    gflowSrcDir: '',
    timeoutMs: 180,
    ttlMs: 300_000,
    now: () => fakeNow,
    // Hung script read via stdin ('-') using process.execPath so real spawn + child.kill() is exercised
    probeScript: 'setTimeout(() => {}, 60000);',
  });

  const t0 = Date.now();
  const res = await ctl.refresh();
  const elapsed = Date.now() - t0;
  assert.equal(res.ok, false);
  assert.equal(res.status, 'unavailable');
  assert.equal(res.reason, 'timeout');
  assert.equal(res.credits, null);
  assert.ok(elapsed < 2500, `Hung child must be killed promptly after timeoutMs (took ${elapsed}ms)`);

  // Second call within TTL hits cached error without re-spawning a hung child
  const t1 = Date.now();
  const res2 = await ctl.refresh();
  assert.equal(res2.reason, 'timeout');
  assert.ok(Date.now() - t1 < 50, 'Timeout error must be cached within TTL');
});

test('4. Non-blocking 0ms getSnapshot() background refresh + metrics-delta signature breaks { unchanged: true } + RpcDispatcher wiring', async () => {
  let resolveProbe;
  let calls = 0;
  const ctl = createFlowCreditsController({
    runner: () => {
      calls += 1;
      return new Promise((r) => { resolveProbe = r; });
    },
  });

  // Cold getSnapshot returns warming synchronously in ~0ms and triggers 1 background refresh
  const t0 = Date.now();
  const warm = ctl.getSnapshot({ allowBackgroundRefresh: true });
  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 25, `getSnapshot() must be 0ms non-blocking (took ${elapsed}ms)`);
  assert.equal(warm.ok, false);
  assert.equal(warm.status, 'warming');
  assert.equal(warm.reason, 'warming');
  assert.equal(warm.credits, null);
  assert.equal(calls, 1);

  // Repeated getSnapshot while inflight does not duplicate probe
  assert.equal(ctl.getSnapshot().status, 'warming');
  assert.equal(calls, 1);

  // Verify computeMetricsSnapshotSig & buildMetricsBindingReply break { unchanged: true } when warming -> ok
  const baseSnap = { connection: 'live', quotaContext: 'acct-1', groups: [], speed: { model: 'Gemini', tps: 40 } };
  const snapWarm = { ...baseSnap, flowCredits: warm };
  const firstReply = buildMetricsBindingReply(snapWarm, { lastSig: '', quotaContext: 'acct-1' });
  assert.ok(firstReply.sig && !firstReply.unchanged);

  const unchangedReply = buildMetricsBindingReply(
    { ...baseSnap, serverTime: 9999, flowCredits: { ...warm, fetchedAt: 123 } },
    { lastSig: firstReply.sig, quotaContext: 'acct-1' }
  );
  assert.equal(unchangedReply.unchanged, true, 'Identical flowCredits state must keep { unchanged: true }');

  // Background probe resolves -> status transitions warming -> ok
  resolveProbe({ ok: true, status: 'ok', credits: 750, sku: 'pro', profile: 'default', authenticated: true });
  await new Promise((r) => setTimeout(r, 20));
  const ready = ctl.getSnapshot();
  assert.equal(ready.ok, true);
  assert.equal(ready.credits, 750);

  const sigWarm = computeMetricsSnapshotSig(snapWarm);
  const sigReady = computeMetricsSnapshotSig({ ...baseSnap, flowCredits: ready });
  assert.notEqual(sigWarm, sigReady, 'flowCredits transition must change computeMetricsSnapshotSig');

  const pushedReply = buildMetricsBindingReply(
    { ...baseSnap, flowCredits: ready },
    { lastSig: firstReply.sig, quotaContext: 'acct-1' }
  );
  assert.equal(pushedReply.unchanged, undefined, 'flowCredits transition must break { unchanged: true }');
  assert.equal(pushedReply.flowCredits.credits, 750);

  // flowRefresh: true also bypasses { unchanged: true }
  const forceFlowReply = buildMetricsBindingReply(
    { ...baseSnap, flowCredits: ready },
    { lastSig: pushedReply.sig, quotaContext: 'acct-1', flowRefresh: true }
  );
  assert.equal(forceFlowReply.unchanged, undefined);

  // RpcDispatcher handleMetricsBinding attaches flowCredits (0ms snapshot vs flowRefresh: true)
  const sentExprs = [];
  let forceCalls = 0;
  const mockFlowCtl = {
    getSnapshot: () => ({ ok: false, status: 'warming', reason: 'warming', profile: null, authenticated: false, credits: null, sku: null, fetchedAt: null }),
    refresh: async ({ force } = {}) => {
      if (force) forceCalls += 1;
      return { ok: true, status: 'ok', reason: null, profile: 'default', authenticated: true, credits: 910, sku: 'ultra', fetchedAt: 2000 };
    },
  };
  const dispatcher = new RpcDispatcher({
    telemetrySubsystem: {
      _customMetricsProvider: true,
      isDisabled: () => false,
      beginActivity() {},
      endActivity() {},
      ensureMetricsCollector: async () => async () => ({ connection: 'live', quotaContext: 'acct-1', groups: [], speed: { tps: 30 } }),
    },
    flowCreditsController: mockFlowCtl,
  });
  const fakeEntry = {
    sidebarDocument: 1,
    mainFrameId: 'f1',
    contextFrames: new Map([[1, { frameId: 'f1', isDefault: true }]]),
    session: { closed: false, send: async (_m, params) => { sentExprs.push(params.expression); } },
  };
  await dispatcher.handleBindingCall(fakeEntry, {
    name: METRICS_BINDING,
    payload: JSON.stringify({ id: 1, input: {} }),
    executionContextId: 1,
  });
  assert.equal(forceCalls, 0);
  assert.ok(sentExprs[0].includes('"status":"warming"'));

  await dispatcher.handleBindingCall(fakeEntry, {
    name: METRICS_BINDING,
    payload: JSON.stringify({ id: 2, input: { flowRefresh: true } }),
    executionContextId: 1,
  });
  assert.equal(forceCalls, 1);
  assert.ok(sentExprs[1].includes('"credits":910') && sentExprs[1].includes('"sku":"ultra"'));

  // mergeHostPlanFlowCredits rejects booleans and sanitizes unsafe SKU strings
  const baseUnauth = { ok: false, status: 'unauthenticated', credits: null, sku: null };
  assert.deepEqual(mergeHostPlanFlowCredits(baseUnauth, { planStatus: { availableFlowCredits: true } }), baseUnauth);
  const merged = mergeHostPlanFlowCredits(baseUnauth, { planStatus: { availableFlowCredits: 640, tier: 'SID=secret@leak.com' } });
  assert.equal(merged.ok, true);
  assert.equal(merged.credits, 640);
  assert.equal(merged.sku, 'google-one-ai');
});

test('5. Ch1 + Ch13 Swiss theme integration: bar default (0 vial/rAF), 0 backdrop-filter, 3-source rendering, 9-locale i18n & budgets', async () => {
  // 5a) 9-locale FB_ROWS / FB_I18N completeness with 0 CJK in non-CJK locales
  for (const loc of CANONICAL_9_LOCALES) {
    const d = capsuleSkin.FB_I18N[loc];
    assert.ok(d, `Missing FB_I18N locale ${loc}`);
    for (const k of ['flowShort', 'flowCredits', 'flowSignedOut']) {
      assert.ok(typeof d[k] === 'string' && d[k].length > 0, `FB_I18N[${loc}].${k} must be non-empty`);
      if (NON_CJK_LOCALES.includes(loc)) {
        assert.equal(CJK_RE.test(d[k]), false, `FB_I18N[${loc}].${k} leaked CJK: ${d[k]}`);
      }
    }
  }

  // 5b) Swiss CSS tokens, matte surfaces (Xuanmo/Xuanzhi/Songci), 0 blur(, 3-source tick variables
  assert.ok(capsuleSkin.SHADOW_CSS.includes(':host([data-pv-swiss="1"])'));
  assert.ok(capsuleSkin.SHADOW_CSS.includes('backdrop-filter:none!important') && capsuleSkin.SHADOW_CSS.includes('box-shadow:none!important'));
  for (const hex of ['#FAF8F3', '#D5CEC0', '#1E1D1B', '#F6F9F8', '#C5D0CE', '#1A2024', '#1C1A18', '#2C2926', '#E8E3D9']) {
    assert.ok(capsuleSkin.SHADOW_CSS.includes(hex), `capsule-skin SWISS_CSS missing traditional color ${hex}`);
  }
  for (const tickVar of ['--c-telemetry-tick-ctx', '--c-telemetry-tick-quota', '--c-telemetry-tick-flow']) {
    assert.ok(capsuleSkin.SHADOW_CSS.includes(tickVar), `capsule-skin SWISS_CSS missing ${tickVar}`);
  }
  const swissSlice = capsuleSkin.SHADOW_CSS.slice(capsuleSkin.SHADOW_CSS.indexOf(':host([data-pv-swiss="1"])'));
  assert.equal(/blur\s*\(/i.test(swissSlice), false, 'Swiss Shadow CSS must contain 0 blur(');

  // 5c) Mount Ch1 (ui-runtime + swiss-tokens + swiss-kinetic) + Ch13 (inline-fallback + pulse-vial-bridge)
  const env = makeMiniDomEnv({
    htmlAttrs: { 'data-ag-cs-style': '1', 'data-ag-cs-palette': 'obsidian', 'data-ag-cs-theme': 'light', 'data-ag-cs-light-preset': 'crystal' },
  });
  // Mount inline-fallback first into footer
  const tel = inlineFallback.createTelemetryController({ window: env.win, document: env.doc });
  env.win.__agPrismTelemetry = tel;
  tel.sync({ telemetryModule: 'on', language: 'zh-CN' });
  const barHost = tel.getPrimaryBar();
  assert.ok(barHost && barHost.shadowRoot, 'Fallback bar host must mount inside composer footer');
  assert.equal(barHost.getAttribute('data-pv-swiss'), '1', 'syncHostSkin must set data-pv-swiss="1" under Swiss theme');

  // Verify host palette removes data-pv-swiss
  env.docEl.setAttribute('data-ag-cs-palette', 'host');
  capsuleSkin.syncHostSkin(barHost, env.doc, env.win);
  assert.equal(barHost.getAttribute('data-pv-swiss'), null, 'host palette must remove data-pv-swiss');
  env.docEl.setAttribute('data-ag-cs-palette', 'obsidian');
  capsuleSkin.syncHostSkin(barHost, env.doc, env.win);
  assert.equal(barHost.getAttribute('data-pv-swiss'), '1');

  // Paint 3-source snapshot: 512K context + 5h/weekly quota + Flow credits
  const parts = {
    host: barHost,
    sr: barHost.shadowRoot,
    fC: barHost.shadowRoot.querySelector('[data-card="five"]'),
    wC: barHost.shadowRoot.querySelector('[data-card="week"]'),
    flC: barHost.shadowRoot.querySelector('[data-card="flow"]'),
    cC: barHost.shadowRoot.querySelector('[data-card="cache"]'),
  };
  const snapOk = {
    connection: 'live',
    groups: [{ id: 'gemini', name: 'Gemini', windows: { '5h': { remaining: 0.72 }, weekly: { remaining: 0.64 } } }],
    speed: { model: 'Gemini 4', tps: 52.3, context: { model: 'Gemini 4', usedTokens: 128000, maxTokens: 512000, usedFraction: 0.25 } },
    flowCredits: { ok: true, status: 'ok', reason: null, profile: 'default', authenticated: true, credits: 1450, sku: 'ai_pro', fetchedAt: Date.now() },
  };
  capsuleSkin.paintFallbackDom(parts, snapOk, 0, { win: env.win, str: capsuleSkin.FB_I18N['zh-CN'], mSet: null, qm: 'both', isLe: false, cardOpen: false });
  assert.equal(parts.flC.hidden, false);
  assert.equal(barHost.shadowRoot.getElementById('context-percent').textContent, '25%');
  assert.equal(barHost.shadowRoot.getElementById('context-ring').style.getPropertyValue('--ctx-fill'), '25%');
  assert.equal(barHost.shadowRoot.getElementById('five-balance').textContent, '72%');
  assert.equal(barHost.shadowRoot.getElementById('week-balance').textContent, '64%');
  assert.equal(barHost.shadowRoot.getElementById('flow-credits').textContent, '1450');
  assert.equal(barHost.shadowRoot.getElementById('context-flow-credits').textContent, '1450 · ai_pro');

  // Unauthenticated graceful degradation: static "—" + localized signed-out detail, 0 popup
  capsuleSkin.paintFallbackDom(
    parts,
    { ...snapOk, flowCredits: { ok: false, status: 'unauthenticated', reason: 'no_profile_cookies', profile: 'default', authenticated: false, credits: null, sku: null } },
    0,
    { win: env.win, str: capsuleSkin.FB_I18N['zh-CN'], mSet: null, qm: 'both', isLe: false, cardOpen: false }
  );
  assert.equal(barHost.shadowRoot.getElementById('flow-credits').textContent, '—');
  assert.equal(barHost.shadowRoot.getElementById('context-flow-credits').textContent, '未登录');
  assert.equal(parts.flC.getAttribute('data-flow-state'), 'dim');

  // Non-Swiss mode without flowCredits keeps flC.hidden === true (100% upstream compat)
  barHost.removeAttribute('data-pv-swiss');
  capsuleSkin.paintFallbackDom(
    parts,
    { connection: 'live', groups: snapOk.groups, speed: snapOk.speed },
    0,
    { win: env.win, str: capsuleSkin.FB_I18N.en, mSet: null, qm: 'both', isLe: false, cardOpen: false }
  );
  assert.equal(parts.flC.hidden, true, 'Non-Swiss mode with undefined flowCredits must keep flC hidden');
  barHost.setAttribute('data-pv-swiss', '1');

  // Run ui-runtime (Ch1) -> mounts swiss-kinetic + ensures pulse-vial-bridge with defaultMode: 'bar'
  vm.runInNewContext(
    `(${uiMainFactory.toString()})(${JSON.stringify({ ...cdp.DEFAULT_CONFIG, palette: 'obsidian', telemetryModule: 'on', mascot: 'off', smoothCaret: false })}, { version: '1.0.9-beta.10', codeHash: 'swiss-ch13-test' });`,
    env.win
  );
  const bridgeInst = env.win.__agCsPulseBridgeInst;
  assert.ok(bridgeInst, 'Ch1 ui-runtime must mount pulse-vial-bridge');
  const dbg = bridgeInst.getDebugState();
  assert.equal(dbg.mode, 'bar', 'Swiss theme Ch1+Ch13 must default to bar mode');
  assert.equal(dbg.vialMounted, false, 'Swiss theme must mount 0 water vial Canvas');
  assert.equal(dbg.rafActive, false, 'Swiss theme bar mode must keep 0 active rAF loops');
  assert.equal(barHost.shadowRoot.querySelector('canvas[data-vial-canvas="true"]'), null);

  // Verify pulse-vial-bridge injected matte Swiss CSS with 0 blur under [data-pv-swiss="1"]
  const pvStyle = barHost.shadowRoot.querySelector('style[data-ag-cs-pulse-style="1"]');
  assert.ok(pvStyle && pvStyle.textContent.includes(':host([data-pv-swiss="1"])'));
  const pvSwissPart = pvStyle.textContent.slice(pvStyle.textContent.indexOf(':host([data-pv-swiss="1"])'));
  assert.ok(pvSwissPart.includes('backdrop-filter:none!important') && pvSwissPart.includes('box-shadow:none!important'));
  assert.equal(/blur\s*\(/i.test(pvSwissPart), false, 'pulse-vial-bridge Swiss overlay CSS must contain 0 blur(');

  env.win.__agPrism.destroy();
  tel.destroy();

  // 5d) Strict file size & compiled channel budget assertions
  const bridgeBytes = fs.statSync(path.join(ROOT, 'pulse-vial-bridge.js')).size;
  const skinBuf = fs.readFileSync(path.join(ROOT, 'vendor', 'pulse-dashboard', 'capsule-skin.js'));
  const fbBuf = fs.readFileSync(path.join(ROOT, 'vendor', 'pulse-dashboard', 'inline-fallback.js'));
  const ch13Expr = cdp.findChannel('telemetry').build({ ...cdp.DEFAULT_CONFIG, telemetryModule: 'auto' }, { noDiskCache: true });
  const ch1Expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: 'auto' }, { noDiskCache: true });

  assert.ok(bridgeBytes < 36864, `pulse-vial-bridge.js (${bridgeBytes} B) must be < 36,864 B`);
  assert.ok(skinBuf.length <= 40960 && skinBuf.toString('utf8').split('\n').length <= 800, `capsule-skin.js exceeds cap (${skinBuf.length} B)`);
  assert.ok(fbBuf.length <= 59912 && fbBuf.toString('utf8').split('\n').length <= 1317, `inline-fallback.js exceeds cap (${fbBuf.length} B)`);
  assert.ok(Buffer.byteLength(ch13Expr, 'utf8') <= 147456, `Ch13 exceeds 147,456 B (${Buffer.byteLength(ch13Expr, 'utf8')} B)`);
  assert.ok(Buffer.byteLength(ch1Expr, 'utf8') < 450000, `Ch1 exceeds 450,000 B (${Buffer.byteLength(ch1Expr, 'utf8')} B)`);
});

test('6. Orbit R1 hardening: flow metric filter, short negative TTL, reset() epoch guard, host preset cleanup & disabled skip', async () => {
  assert.equal(FLOW_CREDITS_ERROR_TTL_MS, 30_000);
  assert.equal(FLOW_CREDITS_MISSING_TTL_MS, 60_000);

  // P1-2a: Short negative-cache TTL (30s) avoids 5-minute poisoning on transient timeout/unavailable
  let fakeNow = 2_000_000;
  let calls = 0;
  const ctl = createFlowCreditsController({
    now: () => fakeNow,
    runner: async () => {
      calls += 1;
      if (calls === 1) return { ok: false, status: 'unavailable', reason: 'timeout' };
      return { ok: true, status: 'ok', credits: 900, sku: 'ai_pro', profile: 'default', authenticated: true };
    },
  });
  const rErr = await ctl.refresh();
  assert.equal(rErr.status, 'unavailable');
  fakeNow += 29_000;
  assert.equal((await ctl.refresh()).status, 'unavailable');
  assert.equal(calls, 1, 'Negative error cache should hold inside 30s errorTtlMs');
  fakeNow += 2_000;
  const rOk = await ctl.refresh();
  assert.equal(rOk.ok, true);
  assert.equal(rOk.credits, 900);
  assert.equal(calls, 2, 'Error entry must expire after 30s instead of poisoning for 5 minutes');

  // P1-2b: reset() during inflight prevents stale resolution from repopulating cache
  let releaseStale;
  const staleCtl = createFlowCreditsController({
    runner: () => new Promise((r) => { releaseStale = () => r({ ok: true, status: 'ok', credits: 777, profile: 'default', authenticated: true }); }),
  });
  const pStale = staleCtl.refresh();
  staleCtl.reset();
  releaseStale();
  await pStale;
  assert.equal(staleCtl.getCache(), null, 'reset() must drop stale inflight cache write via epoch guard');

  // P1-1: telemetryMetrics="flow,context" shows flow chip; "five,context" hides it
  const speedCard = require(path.join(ROOT, 'vendor', 'pulse-dashboard', 'telemetry-speed-card.js'));
  assert.equal(speedCard.METRIC_KEYS.includes('flow'), true);
  const env = makeMiniDomEnv({
    htmlAttrs: {
      'data-ag-cs-style': '1',
      'data-ag-cs-palette': 'obsidian',
      'data-ag-cs-theme': 'light',
      'data-ag-cs-light-preset': 'alabaster',
      'data-ag-cs-telemetry-metrics': 'flow,context',
    },
  });
  env.win.__agCsTelemetrySpeedCard = speedCard;
  const tel = inlineFallback.createTelemetryController({ window: env.win, document: env.doc });
  tel.sync({ telemetryModule: 'on', telemetryMetrics: 'flow,context', language: 'zh-CN' });
  const barHost = tel.getPrimaryBar();
  assert.ok(barHost);
  assert.equal(barHost.shadowRoot.querySelector('[data-card="flow"]').hidden, false, 'telemetryMetrics="flow,context" must keep flow chip visible');

  tel.sync({ telemetryModule: 'on', telemetryMetrics: 'five,context', language: 'zh-CN' });
  assert.equal(barHost.shadowRoot.querySelector('[data-card="flow"]').hidden, true, 'telemetryMetrics="five,context" must hide flow chip');

  // P2-1: Switching palette to "host" clears both data-pv-swiss and stale data-pv-preset
  assert.equal(barHost.getAttribute('data-pv-preset'), 'alabaster');
  env.docEl.setAttribute('data-ag-cs-palette', 'host');
  capsuleSkin.syncHostSkin(barHost, env.doc, env.win);
  assert.equal(barHost.hasAttribute('data-pv-swiss'), false);
  assert.equal(barHost.hasAttribute('data-pv-preset'), false, 'Leaving Swiss mode must also clear stale data-pv-preset');
  tel.destroy();

  // P2-2: Disabled telemetry skips attaching fake warming flowCredits
  let evalExpr = '';
  const disabledRpc = new RpcDispatcher({
    telemetrySubsystem: {
      _customMetricsProvider: null,
      isDisabled: () => true,
      releaseIdle() {},
    },
    flowCreditsController: createFlowCreditsController({ runner: async () => { throw new Error('must not run'); } }),
  });
  const entry = {
    sidebarDocument: 1,
    mainFrameId: 'f1',
    contextFrames: new Map([[1, { frameId: 'f1', isDefault: true }]]),
    session: { closed: false, send: async (_m, p) => { evalExpr = p?.expression || ''; } },
  };
  await disabledRpc.handleBindingCall(entry, {
    name: METRICS_BINDING,
    payload: JSON.stringify({ id: 9, input: {} }),
    executionContextId: 1,
  });
  assert.equal(evalExpr.includes('"flowCredits"'), false, 'Disabled telemetry must not attach fake warming flowCredits');
});
