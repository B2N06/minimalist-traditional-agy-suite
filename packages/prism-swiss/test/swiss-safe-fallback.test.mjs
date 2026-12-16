// 宿主升级选择器失配安全降级运行时测试（Task 2b）：单源契约一致性、Home 页防误触、日/夜传统色降级、180ms 水合防抖与 REMOVE_EXPRESSION 零残留
// Added 2026-12-13 (minimalist-traditional-agy-suite): test suite for src/runtime/swiss-safe-fallback.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const hostSelectors = require(path.join(ROOT, 'src', 'compat', 'host-selectors.cjs'));
const swissSafeFallback = require(path.join(ROOT, 'src', 'runtime', 'swiss-safe-fallback.js'));

function createMockClock() {
  let now = 0;
  let seq = 1;
  const timers = new Map();
  return {
    get now() { return now; },
    activeCount: () => timers.size,
    setTimeout(fn, ms = 0) {
      const id = seq++;
      timers.set(id, { fn, due: now + Math.max(0, Number(ms) || 0) });
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    advance(deltaMs) {
      const end = now + deltaMs;
      while (true) {
        let nextId = 0;
        let nextTimer = null;
        for (const [id, t] of timers.entries()) {
          if (t.due <= end && (!nextTimer || t.due < nextTimer.due)) {
            nextId = id;
            nextTimer = t;
          }
        }
        if (!nextTimer) break;
        now = nextTimer.due;
        timers.delete(nextId);
        nextTimer.fn();
      }
      now = end;
    },
  };
}

function createFakeEnv(opts = {}) {
  const presentSelectors = new Set(opts.present || []);
  const htmlAttrs = new Map(Object.entries(opts.htmlAttrs || {}));
  const createdStyles = new Map();

  const makeStyleNode = (tag) => {
    const attrs = new Map();
    const node = {
      tagName: String(tag).toUpperCase(),
      nodeType: 1,
      id: '',
      textContent: '',
      parentNode: null,
      setAttribute(k, v) {
        attrs.set(k, String(v));
        if (k === 'id') this.id = String(v);
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      remove() {
        if (this.id && createdStyles.get(this.id) === this) createdStyles.delete(this.id);
        this.parentNode = null;
      },
    };
    return node;
  };

  const docEl = {
    tagName: 'HTML',
    nodeType: 1,
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    setAttribute(k, v) { htmlAttrs.set(k, String(v)); },
    getAttribute(k) { return htmlAttrs.has(k) ? htmlAttrs.get(k) : null; },
    hasAttribute(k) { return htmlAttrs.has(k); },
    removeAttribute(k) { htmlAttrs.delete(k); },
  };
  const body = {
    tagName: 'BODY',
    nodeType: 1,
    dataset: {},
    style: { setProperty() {}, removeProperty() {} },
    setAttribute() {},
    getAttribute: () => null,
    hasAttribute: () => false,
    removeAttribute() {},
  };
  const head = {
    tagName: 'HEAD',
    appendChild(node) {
      if (node && node.id) createdStyles.set(node.id, node);
      node.parentNode = this;
      return node;
    },
  };

  const matchSel = (sel) => {
    if (presentSelectors.has(sel)) return true;
    const parts = String(sel || '').split(',').map((s) => s.trim()).filter(Boolean);
    for (const p of parts) {
      if (presentSelectors.has(p)) return true;
    }
    return false;
  };

  const loc = {
    href: opts.href || 'vscode-file://vscode-app/index.html',
    pathname: opts.pathname || '/',
    hash: opts.hash || '',
  };

  const doc = {
    documentElement: docEl,
    head,
    body,
    hidden: false,
    location: loc,
    createElement: (tag) => makeStyleNode(tag),
    getElementById: (id) => createdStyles.get(id) || null,
    querySelector(sel) {
      if (sel && sel.startsWith('#')) return createdStyles.get(sel.slice(1)) || null;
      return matchSel(sel) ? { selector: sel } : null;
    },
    querySelectorAll(sel) {
      if (sel && sel.startsWith('#')) {
        const hit = createdStyles.get(sel.slice(1));
        return hit ? [hit] : [];
      }
      return matchSel(sel) ? [{ selector: sel }] : [];
    },
    addEventListener() {},
    removeEventListener() {},
  };

  const win = {
    document: doc,
    location: loc,
    addEventListener() {},
    removeEventListener() {},
    ...(opts.winGlobals || {}),
  };
  doc.defaultView = win;

  return {
    win,
    doc,
    docEl,
    htmlAttrs,
    createdStyles,
    presentSelectors,
    loc,
  };
}

const SHELL_PRIMARY = [
  '[data-testid="sidebar-split"]',
  '.agy-shell, [data-testid="chat-backdrop-root"]',
  '[data-testid="main-content-body"], [data-testid="pane-titlebar-toolbar"]',
];

const CONV_PRIMARY = [
  '[data-testid="model-selector-trigger"]',
  '[data-testid="agent-input-box"], [data-testid="composer-editor"]',
  '[data-testid="conversation-view"], [data-cascade-id]',
];

test('1. 单源契约一致性: swiss-safe-fallback 6 条关键选择器与 host-selectors.cjs 100% 一致', () => {
  const upstreamCritical = hostSelectors.HOST_SELECTOR_CONTRACTS.filter((c) => c.tier === 'critical');
  assert.equal(upstreamCritical.length, 6, 'host-selectors.cjs must define exactly 6 critical contracts');

  const expectedShell = upstreamCritical.filter((c) => c.scope === 'shell');
  const expectedConv = upstreamCritical.filter((c) => c.scope === 'conversation');
  assert.equal(expectedShell.length, 3);
  assert.equal(expectedConv.length, 3);

  const normalize = (c, isRuntime) => ({
    id: c.id,
    tier: c.tier,
    scope: c.scope,
    primary: isRuntime ? c.primary : c.primary.selector,
    fallback: isRuntime ? c.fallback : c.fallback.selector,
    structural: isRuntime ? c.structural : c.structural.selector,
  });

  assert.deepEqual(
    swissSafeFallback.SHELL_CRITICAL_CONTRACTS.map((c) => normalize(c, true)),
    expectedShell.map((c) => normalize(c, false)),
    'SHELL_CRITICAL_CONTRACTS must stay 100% synced with host-selectors.cjs'
  );
  assert.deepEqual(
    swissSafeFallback.CONV_CRITICAL_CONTRACTS.map((c) => normalize(c, true)),
    expectedConv.map((c) => normalize(c, false)),
    'CONV_CRITICAL_CONTRACTS must stay 100% synced with host-selectors.cjs'
  );
  assert.equal(swissSafeFallback.CRITICAL_CONTRACTS.length, 6);
});

test('2. Home 欢迎页与非会话路由仅核验 shell 契约，绝不因缺少 conversation 锚点误降级', () => {
  for (const scenario of [
    { name: 'Home (.agy-home) on /', pathname: '/', extra: ['.agy-home'] },
    { name: 'Home ([data-testid="home-greeting"]) even with stale /c/ route', pathname: '/c/abc-123', extra: ['[data-testid="home-greeting"]'] },
    { name: 'Settings / non-conversation route /settings', pathname: '/settings', extra: [] },
  ]) {
    let degradeCalls = 0;
    const env = createFakeEnv({
      pathname: scenario.pathname,
      present: [...SHELL_PRIMARY, ...scenario.extra],
    });
    const ctl = swissSafeFallback.mountSwissSafeFallback({
      win: env.win,
      doc: env.doc,
      onDegrade: () => { degradeCalls += 1; },
    });
    const st = ctl.getState();
    assert.equal(st.degraded, false, `${scenario.name}: must NOT degrade`);
    assert.equal(st.convView, false, `${scenario.name}: convView must be false`);
    assert.equal(st.pendingHydrate, false, `${scenario.name}: must not schedule conversation hydrate`);
    assert.equal(env.docEl.hasAttribute(swissSafeFallback.SAFE_MODE_ATTR), false);
    assert.equal(env.doc.getElementById(swissSafeFallback.SAFE_STYLE_ID), null);
    assert.equal(degradeCalls, 0);
    ctl.destroy();
  }
});

test('3. shell 关键锚点全层失配触发日/夜传统色 CSS 降级、浮层异常安全停机，且恢复后自动解除', () => {
  const sleepCalls = [];
  const winGlobals = {
    __agPrismHomeRippleHost: { park() { sleepCalls.push('homeRipple:park'); throw new Error('boom-ripple'); } },
    __agPrismConvAura: { unmount() { sleepCalls.push('convAura:unmount'); } },
    __agDualMascotRig: { dispose() { sleepCalls.push('mascot:dispose'); } },
    __agPrismRimCanvas: { teardown() { sleepCalls.push('rim:teardown'); } },
    __agPrismHostEnhancer: { pause() { sleepCalls.push('enhancer:pause'); } },
  };
  // 缺失 sidebarSplit（第一条 shell 契约），其余 2 条 shell 锚点存在
  const env = createFakeEnv({
    pathname: '/',
    present: [SHELL_PRIMARY[1], SHELL_PRIMARY[2], '.agy-home'],
    winGlobals,
  });

  let degradeCount = 0;
  let recoverCount = 0;
  const ctl = swissSafeFallback.mountSwissSafeFallback({
    win: env.win,
    doc: env.doc,
    onDegrade: () => { degradeCount += 1; },
    onRecover: () => { recoverCount += 1; },
  });

  const st = ctl.getState();
  assert.equal(st.degraded, true);
  assert.equal(st.reason, 'sidebarSplit');
  assert.equal(degradeCount, 1);
  assert.equal(env.docEl.getAttribute(swissSafeFallback.SAFE_MODE_ATTR), '1');
  assert.equal(env.docEl.getAttribute(swissSafeFallback.SAFE_REASON_ATTR), 'sidebarSplit');

  const styleNode = env.doc.getElementById(swissSafeFallback.SAFE_STYLE_ID);
  assert.ok(styleNode, 'Must inject #ag-prism-swiss-safe-css');
  for (const hex of ['#F7F4ED', '#1E1D1B', '#7A2432', '#141312', '#E8E3D9', '#B24C5D', 'backdrop-filter:none!important']) {
    assert.ok(styleNode.textContent.includes(hex), `Safe CSS must include ${hex}`);
  }
  // 即使某个浮层抛错，其余 4 个易碎浮层也必须安全停机，且零未捕获异常
  assert.deepEqual(sleepCalls, [
    'homeRipple:park',
    'convAura:unmount',
    'mascot:dispose',
    'rim:teardown',
    'enhancer:pause',
  ]);

  // 夜间属性切换校验（夜间规则可命中同一安全样式表）
  env.docEl.setAttribute('data-theme', 'dark');
  assert.ok(styleNode.textContent.includes('html[data-ag-swiss-safe-mode="1"][data-theme="dark"]'));

  // 恢复 sidebarSplit 语义兜底锚点 -> 自动解除降级
  env.presentSelectors.add('[data-testid="conversation-list-sidebar"], .agy-shell [data-testid="sidebar-sash"]');
  const recovered = ctl.checkNow();
  assert.equal(recovered.degraded, false);
  assert.equal(recovered.reason, '');
  assert.equal(recoverCount, 1);
  assert.equal(env.docEl.hasAttribute(swissSafeFallback.SAFE_MODE_ATTR), false);
  assert.equal(env.docEl.hasAttribute(swissSafeFallback.SAFE_REASON_ATTR), false);
  assert.equal(env.doc.getElementById(swissSafeFallback.SAFE_STYLE_ID), null);
  ctl.destroy();
});

test('4. 会话路由 180ms 水合防抖（首屏瞬时缺失不误触发、持续失配确认降级、恢复自动退回正常态）', () => {
  // 4a) /c/<uuid> 首屏尚未水合完 composerEditor，但在 150ms 时完成水合 -> 全程零降级
  {
    const clock = createMockClock();
    const env = createFakeEnv({
      pathname: '/c/550e8400-e29b-41d4-a716-446655440000',
      present: [...SHELL_PRIMARY, CONV_PRIMARY[0], CONV_PRIMARY[2]],
    });
    const ctl = swissSafeFallback.mountSwissSafeFallback({
      win: env.win,
      doc: env.doc,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
    });

    assert.equal(ctl.getState().degraded, false);
    assert.equal(ctl.getState().pendingHydrate, true);
    clock.advance(100);
    assert.equal(ctl.getState().degraded, false, 'Must wait full 180ms before degrading conversation contract');

    // 在 150ms 水合完成
    env.presentSelectors.add(CONV_PRIMARY[1]);
    clock.advance(100);
    assert.equal(ctl.getState().degraded, false);
    assert.equal(ctl.getState().pendingHydrate, false);
    assert.equal(env.doc.getElementById(swissSafeFallback.SAFE_STYLE_ID), null);
    ctl.destroy();
  }

  // 4b) [data-cascade-id] 会话态下 modelSelectorTrigger 持续缺失超过 180ms -> 确认降级；恢复后自动退回正常态
  {
    const clock = createMockClock();
    const env = createFakeEnv({
      pathname: '/',
      present: [...SHELL_PRIMARY, CONV_PRIMARY[1], '[data-cascade-id]', CONV_PRIMARY[2]],
    });
    let degradedEvents = 0;
    let recoveredEvents = 0;
    const ctl = swissSafeFallback.mountSwissSafeFallback({
      win: env.win,
      doc: env.doc,
      setTimeout: clock.setTimeout,
      clearTimeout: clock.clearTimeout,
      onDegrade: () => { degradedEvents += 1; },
      onRecover: () => { recoveredEvents += 1; },
    });

    assert.equal(ctl.getState().degraded, false);
    assert.equal(ctl.getState().convView, true);
    assert.equal(ctl.getState().pendingHydrate, true);

    clock.advance(179);
    assert.equal(ctl.getState().degraded, false, 'Must not degrade at 179ms');

    clock.advance(1);
    const st180 = ctl.getState();
    assert.equal(st180.degraded, true, 'Must degrade after 180ms sustained critical conversation miss');
    assert.equal(st180.reason, 'modelSelectorTrigger');
    assert.equal(degradedEvents, 1);
    assert.equal(env.docEl.getAttribute(swissSafeFallback.SAFE_MODE_ATTR), '1');
    assert.ok(env.doc.getElementById(swissSafeFallback.SAFE_STYLE_ID));

    // 会话界面恢复 modelSelectorTrigger 后经复核自动解除降级
    env.presentSelectors.add(CONV_PRIMARY[0]);
    const stRec = ctl.checkNow();
    assert.equal(stRec.degraded, false);
    assert.equal(recoveredEvents, 1);
    assert.equal(env.docEl.hasAttribute(swissSafeFallback.SAFE_MODE_ATTR), false);
    assert.equal(env.doc.getElementById(swissSafeFallback.SAFE_STYLE_ID), null);
    ctl.destroy();
  }
});

test('5. Ch1 全链路接线、REMOVE_EXPRESSION 卸载零残留、打包覆盖与卫生合规自检', async () => {
  // 5a) RUNTIME_PARTS 注册顺序：必须在 ui-runtime.js 之前
  const idxFallback = cdp.RUNTIME_PARTS.indexOf('src/runtime/swiss-safe-fallback.js');
  const idxUiRuntime = cdp.RUNTIME_PARTS.indexOf('ui-runtime.js');
  assert.ok(idxFallback >= 0, 'RUNTIME_PARTS must register src/runtime/swiss-safe-fallback.js');
  assert.ok(idxFallback < idxUiRuntime, 'swiss-safe-fallback.js must precede ui-runtime.js in RUNTIME_PARTS');

  // 5b) Ch1 编译体积 < 450,000 B 且在 vm 沙盒挂载 + 降级 + REMOVE_EXPRESSION 卸载零残留
  const ch1Expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: 'en' }, { noDiskCache: true });
  const ch1Bytes = Buffer.byteLength(ch1Expr, 'utf8');
  assert.ok(ch1Bytes < 450000, `Ch1 compiled bytes ${ch1Bytes} must stay < 450000`);

  const env = createFakeEnv({ pathname: '/', present: [] }); // 空 DOM，模拟 shell 失配触发降级
  const sb = {
    window: null,
    globalThis: null,
    self: null,
    document: env.doc,
    location: env.loc,
    navigator: { language: 'en-US' },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    devicePixelRatio: 1,
    performance: { now: () => 1000 },
    addEventListener() {},
    removeEventListener() {},
    dispatchEvent() {},
    matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    MutationObserver: class { observe() {} disconnect() {} },
    ResizeObserver: class { observe() {} disconnect() {} },
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: () => 1,
    clearInterval() {},
    requestAnimationFrame: () => 1,
    cancelAnimationFrame() {},
    HTMLElement: class {},
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, i) { this.type = t; this.detail = i?.detail; } },
    Map, Set, WeakMap, WeakSet, Array, Object, String, Number, Boolean, Math, Date, JSON, RegExp, Error, Promise, Intl,
    Uint8Array, Uint16Array, Uint32Array, Int32Array, Float32Array, TextEncoder, TextDecoder, URL, atob, btoa,
  };
  sb.window = sb.globalThis = sb.self = sb;
  env.doc.defaultView = sb;
  env.doc.createElementNS = (_ns, tag) => env.doc.createElement(tag);

  const injRes = vm.runInNewContext(ch1Expr, sb);
  assert.equal(injRes.status, 'ok');
  assert.ok(sb.__agPrismSwissSafeFallback, 'Ch1 must expose __agPrismSwissSafeFallback');

  const ctl = sb.__agPrismSwissSafeFallback.mountSwissSafeFallback({ win: sb, doc: env.doc });
  assert.equal(ctl.getState().degraded, true);
  assert.equal(env.docEl.getAttribute('data-ag-swiss-safe-mode'), '1');
  assert.ok(env.doc.getElementById('ag-prism-swiss-safe-css'));

  let disposeCalled = false;
  const origDispose = sb.__agPrismSwissSafeFallback.dispose;
  sb.__agPrismSwissSafeFallback.dispose = (d, w) => {
    disposeCalled = true;
    return origDispose(d, w);
  };

  vm.runInNewContext(cdp.REMOVE_EXPRESSION, sb);
  assert.equal(disposeCalled, true, 'REMOVE_EXPRESSION must call __agPrismSwissSafeFallback.dispose');
  assert.equal(sb.__agPrismSwissSafeFallback, undefined, 'REMOVE_EXPRESSION must delete __agPrismSwissSafeFallback');
  assert.equal(env.docEl.hasAttribute('data-ag-swiss-safe-mode'), false);
  assert.equal(env.docEl.hasAttribute('data-ag-swiss-safe-reason'), false);
  assert.equal(env.doc.getElementById('ag-prism-swiss-safe-css'), null);

  // 5c) 打包与同步清单覆盖
  const { collectNativePluginEntries } = await import('../scripts/build-common.mjs');
  const pkgEntries = new Set(collectNativePluginEntries(path.join(ROOT, 'config.example.json')).map((e) => e.name));
  assert.ok(pkgEntries.has('native-plugin/src/runtime/swiss-safe-fallback.js'));

  // 5d) 体积、编码与 NOTICE §1(c) 合规自检
  const runtimePath = path.join(ROOT, 'src', 'runtime', 'swiss-safe-fallback.js');
  const runtimeBuf = fs.readFileSync(runtimePath);
  const runtimeSrc = runtimeBuf.toString('utf8');
  const runtimeLines = runtimeSrc.split('\n').length;
  assert.ok(runtimeLines <= 240, `swiss-safe-fallback.js lines=${runtimeLines} must stay <= 240`);
  assert.ok(runtimeBuf.length < 10240, `swiss-safe-fallback.js bytes=${runtimeBuf.length} must stay < 10240`);
  assert.equal(/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(runtimeSrc), false, 'Must use 0 innerHTML');

  for (const rel of [
    'src/runtime/swiss-safe-fallback.js',
    'src/compiler/part-preprocess.cjs',
    'ui-runtime.js',
    'src/channels/teardown.cjs',
  ]) {
    const abs = path.join(ROOT, ...rel.split('/'));
    const buf = fs.readFileSync(abs);
    assert.equal(buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${rel}: 0 BOM`);
    const txt = buf.toString('utf8');
    assert.equal(txt.includes('\r\n'), false, `${rel}: 0 CRLF`);
    const headLines = txt.split('\n').slice(0, 5).join('\n');
    assert.ok(/(?:Added|Modified)\s+2026-12-13/.test(headLines), `${rel}: must carry NOTICE §1(c) date notice`);
  }
});
