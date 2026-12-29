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

test('5. Ch32 Swiss Studio Rail + Ch13 Telemetry integration: 3-source rendering (512K context + 5h/week + Flow), 0 blur & strict channel budgets', async () => {
  const studioBar = require(path.join(ROOT, 'vendor', 'prompt-enhancer', 'swiss-studio-bar.js'));
  assert.equal(/blur\s*\(/i.test(studioBar.STUDIO_CSS), false, 'Swiss Studio Rail CSS must contain 0 blur(');
  assert.ok(studioBar.STUDIO_CSS.includes('backdrop-filter:none!important') && studioBar.STUDIO_CSS.includes('box-shadow:none!important'));

  // Mount Swiss Studio Rail and paint 3-source snapshot: 512K context + 5h/weekly quota + Flow credits
  const env = makeMiniDomEnv({
    htmlAttrs: { 'data-ag-cs-style': '1', 'data-ag-cs-palette': 'obsidian', 'data-ag-cs-theme': 'light', 'data-ag-cs-light-preset': 'crystal', 'data-ag-swiss-kinetic': '1' },
  });
  const box = env.doc.createElement('div');
  box.setAttribute('data-testid', 'agent-input-box');
  env.doc.body.appendChild(box);
  const ctl = studioBar.createStudioBarController({ win: env.win, doc: env.doc, hostEl: box, studioBarMode: 'swiss' });
  assert.equal(ctl.mount(), true);

  const snapOk = {
    connection: 'live',
    groups: [{ id: 'gemini', name: 'Gemini', windows: { '5h': { remaining: 0.72 }, weekly: { remaining: 0.64 } } }],
    speed: { model: 'Gemini 4', tps: 52.3, context: { model: 'Gemini 4', usedTokens: 128000, maxTokens: 512000, usedFraction: 0.25 } },
    flowCredits: { ok: true, status: 'ok', reason: null, profile: 'default', authenticated: true, credits: 1450, sku: 'ai_pro', fetchedAt: Date.now() },
  };
  ctl.paintTelemetry(snapOk);
  const bar = env.doc.getElementById('ag-prism-swiss-studio-bar');
  assert.ok(bar, 'Swiss Studio Rail must mount');
  const readText = (node) => (node.textContent || '') + (node.children || []).map(readText).join(' ');
  const txtOk = readText(bar);
  assert.ok(txtOk.includes('25%'), `Expected 25% in rail: ${txtOk}`);
  assert.ok(txtOk.includes('72%'), `Expected 72% in rail: ${txtOk}`);
  assert.ok(txtOk.includes('64%'), `Expected 64% in rail: ${txtOk}`);
  assert.ok(txtOk.includes('1450 cr'), `Expected 1450 cr in rail: ${txtOk}`);

  // Unauthenticated graceful degradation: static "未登", 0 popup
  ctl.paintTelemetry({ ...snapOk, flowCredits: { ok: false, status: 'unauthenticated', reason: 'no_profile_cookies', profile: 'default', authenticated: false, credits: null, sku: null } });
  assert.ok(readText(bar).includes('未登'));
  ctl.destroy();

  // Strict file size & compiled channel budget assertions (Ch1, Ch13, Ch32)
  const bridgeBytes = fs.statSync(path.join(ROOT, 'pulse-vial-bridge.js')).size;
  const ch13Expr = cdp.findChannel('telemetry').build({ ...cdp.DEFAULT_CONFIG, telemetryModule: 'auto' }, { noDiskCache: true });
  const ch32 = cdp.findChannel('swissSuite');
  const ch32Expr = ch32.build({ ...cdp.DEFAULT_CONFIG, palette: 'obsidian' }, { noDiskCache: true });
  const ch1Expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: 'auto' }, { noDiskCache: true });

  assert.ok(bridgeBytes < 36864, `pulse-vial-bridge.js (${bridgeBytes} B) must be < 36,864 B`);
  assert.ok(Buffer.byteLength(ch13Expr, 'utf8') <= 147456, `Ch13 exceeds 147,456 B (${Buffer.byteLength(ch13Expr, 'utf8')} B)`);
  assert.ok(Buffer.byteLength(ch32Expr, 'utf8') <= ch32.budgetBytes, `Ch32 exceeds budget`);
  assert.ok(Buffer.byteLength(ch1Expr, 'utf8') < 450000, `Ch1 exceeds 450,000 B (${Buffer.byteLength(ch1Expr, 'utf8')} B)`);
});

test('6. Orbit R1 hardening: short negative TTL, reset() epoch guard & disabled telemetry skips flowCredits', async () => {
  assert.equal(FLOW_CREDITS_ERROR_TTL_MS, 30_000);
  assert.equal(FLOW_CREDITS_MISSING_TTL_MS, 60_000);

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

  let releaseStale;
  const staleCtl = createFlowCreditsController({
    runner: () => new Promise((r) => { releaseStale = () => r({ ok: true, status: 'ok', credits: 777, profile: 'default', authenticated: true }); }),
  });
  const pStale = staleCtl.refresh();
  staleCtl.reset();
  releaseStale();
  await pStale;
  assert.equal(staleCtl.getCache(), null, 'reset() must drop stale inflight cache write via epoch guard');

  // Disabled telemetry skips attaching fake warming flowCredits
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

  // Whitespace string in host planStatus must not coerce to 0 valid credits
  const baseFail = { ok: false, status: 'unavailable', credits: null };
  assert.equal(mergeHostPlanFlowCredits(baseFail, { planStatus: { availableFlowCredits: '   ' } }), baseFail);
});
