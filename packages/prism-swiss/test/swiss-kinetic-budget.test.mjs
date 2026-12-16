// 纯 GPU 非线性彩色线条交互动效引擎与冗余光效关停测试（Task 4 - 方案 A）
// Added 2026-12-14 (minimalist-traditional-agy-suite): 6-part budget, compositor CSS, 0-rAF, yielding, Ch1 glow suppression & teardown verification for swiss-kinetic.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const REPO_ROOT = path.resolve(ROOT, '..', '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const cssPack = require(path.join(ROOT, 'src', 'compiler', 'css-pack.cjs'));
const cssFlatten = require(path.join(ROOT, 'src', 'compiler', 'css-flatten.cjs'));
const swissKinetic = require(path.join(ROOT, 'src', 'runtime', 'swiss-kinetic.js'));

const OFFLINE_CSS_PATH = path.join(REPO_ROOT, 'assets', 'swiss-kinetic-lines.css');
const KINETIC_JS_PATH = path.join(ROOT, 'src', 'runtime', 'swiss-kinetic.js');
const TARGET_LOCALES = ['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr'];

function splitTopLevelCommas(sel) {
  const out = [];
  for (let i = 0, st = 0, d = 0, n = sel.length; i <= n; i++) {
    const c = i < n ? sel[i] : ',';
    if (c === '\\') { i++; continue; }
    if (c === '"' || c === "'") {
      for (i++; i < n && sel[i] !== c; i++) if (sel[i] === '\\') i++;
      continue;
    }
    if (c === '(' || c === '[') d++;
    else if ((c === ')' || c === ']') && d > 0) d--;
    else if (c === ',' && d === 0) {
      const p = sel.slice(st, i).trim();
      if (p) out.push(p);
      st = i + 1;
    }
  }
  return out;
}

function createKineticSandboxEnv(opts = {}) {
  const htmlAttrs = new Map(Object.entries(opts.htmlAttrs || {}));
  const stylesById = new Map();
  const headChildren = [];
  const docListeners = new Map();
  const winListeners = new Map();
  const moInstances = [];
  const mediaListeners = new Set();
  let reducedMatches = Boolean(opts.reducedMotion);
  let rafCalls = 0;
  let intervalCalls = 0;

  const makeEl = (tag, init = {}) => {
    const attrs = new Map(Object.entries(init.attrs || {}));
    const classes = new Set(String(init.className || '').split(/\s+/).filter(Boolean));
    const styles = new Map();
    const children = [];
    const node = {
      tagName: String(tag).toUpperCase(),
      nodeType: 1,
      id: attrs.get('id') || '',
      hidden: false,
      isConnected: true,
      clientWidth: init.w ?? 960,
      clientHeight: init.h ?? 640,
      textContent: '',
      parentNode: null,
      parentElement: null,
      children,
      childNodes: children,
      dataset: {},
      style: {
        setProperty(k, v) { styles.set(k, String(v)); },
        getPropertyValue(k) { return styles.get(k) || ''; },
        removeProperty(k) { styles.delete(k); },
      },
      get firstChild() { return children[0] || null; },
      get firstElementChild() { return children[0] || null; },
      get lastElementChild() { return children[children.length - 1] || null; },
      get className() { return [...classes].join(' '); },
      set className(v) { classes.clear(); String(v || '').split(/\s+/).filter(Boolean).forEach((c) => classes.add(c)); },
      classList: {
        add: (...cs) => cs.forEach((c) => classes.add(c)),
        remove: (...cs) => cs.forEach((c) => classes.delete(c)),
        contains: (c) => classes.has(c),
        toggle: (c, f) => { const on = f === undefined ? !classes.has(c) : Boolean(f); on ? classes.add(c) : classes.delete(c); return on; },
      },
      setAttribute(k, v) {
        const s = String(v);
        attrs.set(k, s);
        if (k === 'id') this.id = s;
        if (this === docEl) {
          for (const mo of moInstances) mo.notify(this, k);
        }
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) {
        if (!attrs.has(k)) return;
        attrs.delete(k);
        if (this === docEl) {
          for (const mo of moInstances) mo.notify(this, k);
        }
      },
      appendChild(c) {
        if (c.id) stylesById.set(c.id, c);
        const i = children.indexOf(c);
        if (i >= 0) children.splice(i, 1);
        children.push(c);
        c.parentNode = c.parentElement = this;
        c.isConnected = true;
        return c;
      },
      insertBefore(c, ref) {
        if (c.id) stylesById.set(c.id, c);
        const i = children.indexOf(c);
        if (i >= 0) children.splice(i, 1);
        const ri = ref ? children.indexOf(ref) : -1;
        if (ri >= 0) children.splice(ri, 0, c);
        else children.push(c);
        c.parentNode = c.parentElement = this;
        c.isConnected = true;
        return c;
      },
      remove() {
        if (this.id && stylesById.get(this.id) === this) stylesById.delete(this.id);
        if (this.parentNode) {
          const idx = this.parentNode.children.indexOf(this);
          if (idx >= 0) this.parentNode.children.splice(idx, 1);
        }
        this.parentNode = this.parentElement = null;
        this.isConnected = false;
      },
      contains(other) {
        for (let c = other; c; c = c.parentNode) if (c === this) return true;
        return false;
      },
      matches(sel) {
        return String(sel).split(',').some((raw) => {
          const s = raw.trim();
          if (!s) return false;
          if (s.startsWith('#')) return this.id === s.slice(1);
          if (s.startsWith('.')) return classes.has(s.slice(1));
          const am = /^\[([^\]=]+)(?:="([^"]*)")?\]$/.exec(s);
          if (am) return attrs.has(am[1]) && (am[2] === undefined || attrs.get(am[1]) === am[2]);
          return this.tagName === s.toUpperCase();
        });
      },
      closest(sel) {
        for (let c = this; c; c = c.parentElement) if (c.matches(sel)) return c;
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const ch of n.children || []) {
            if (ch.matches(sel)) out.push(ch);
            walk(ch);
          }
        };
        walk(this);
        return out;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; },
      getBoundingClientRect: () => ({ left: 0, top: 0, width: node.clientWidth, height: node.clientHeight, right: node.clientWidth, bottom: node.clientHeight }),
      getContext(kind) {
        if (tag !== 'canvas') return null;
        if (kind === '2d') {
          return {
            clearRect() {}, fillRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, arcTo() {}, closePath() {},
            fill() {}, stroke() {}, save() {}, restore() {}, translate() {}, clip() {},
            createRadialGradient: () => ({ addColorStop() {} }),
            createLinearGradient: () => ({ addColorStop() {} }),
          };
        }
        return null;
      },
      addEventListener() {},
      removeEventListener() {},
    };
    return node;
  };

  const docEl = makeEl('html');
  for (const [k, v] of htmlAttrs.entries()) docEl.setAttribute(k, v);
  const head = makeEl('head');
  const body = makeEl('body');
  docEl.appendChild(head);
  docEl.appendChild(body);
  head.children = headChildren;
  head.childNodes = headChildren;

  class MockCSSStyleSheet {
    constructor() { this.cssText = ''; }
    replaceSync(text) { this.cssText = String(text || ''); }
  }

  class MockMO {
    constructor(cb) { this.cb = cb; this.target = null; this.filter = null; moInstances.push(this); }
    observe(target, optsObj) { this.target = target; this.filter = optsObj?.attributeFilter ? new Set(optsObj.attributeFilter) : null; }
    disconnect() { this.target = null; }
    notify(target, attrName) {
      if (this.target === target && (!this.filter || this.filter.has(attrName))) {
        this.cb([{ type: 'attributes', target, attributeName: attrName }]);
      }
    }
  }

  const doc = {
    documentElement: docEl,
    head,
    body,
    hidden: false,
    readyState: 'complete',
    title: 'Antigravity',
    adoptedStyleSheets: [],
    location: { href: 'vscode-file://vscode-app/index.html', pathname: '/', hash: '' },
    hasFocus: () => true,
    createElement: (t) => makeEl(t),
    createElementNS: (_ns, t) => makeEl(t),
    getElementById: (id) => stylesById.get(id) || docEl.querySelector('#' + id),
    querySelector: (sel) => docEl.querySelector(sel),
    querySelectorAll: (sel) => docEl.querySelectorAll(sel),
    addEventListener(t, fn) { if (!docListeners.has(t)) docListeners.set(t, new Set()); docListeners.get(t).add(fn); },
    removeEventListener(t, fn) { docListeners.get(t)?.delete(fn); },
    dispatch(t, ev = {}) { for (const fn of [...(docListeners.get(t) || [])]) fn(ev); },
  };

  const sb = {
    window: null,
    globalThis: null,
    self: null,
    document: doc,
    location: doc.location,
    CSSStyleSheet: MockCSSStyleSheet,
    navigator: { language: 'en-US' },
    localStorage: { _m: {}, getItem(k) { return this._m[k] ?? null; }, setItem(k, v) { this._m[k] = String(v); }, removeItem(k) { delete this._m[k]; } },
    devicePixelRatio: 1,
    performance: { now: () => 1000 },
    addEventListener(t, fn) { if (!winListeners.has(t)) winListeners.set(t, new Set()); winListeners.get(t).add(fn); },
    removeEventListener(t, fn) { winListeners.get(t)?.delete(fn); },
    dispatchEvent() {},
    matchMedia: (q) => ({
      media: q,
      get matches() { return q.includes('prefers-reduced-motion') ? reducedMatches : false; },
      addEventListener(t, fn) { if (t === 'change') mediaListeners.add(fn); },
      removeEventListener(t, fn) { if (t === 'change') mediaListeners.delete(fn); },
    }),
    getComputedStyle: () => ({ getPropertyValue: () => '' }),
    MutationObserver: MockMO,
    ResizeObserver: class { observe() {} disconnect() {} },
    setTimeout: () => 1,
    clearTimeout() {},
    setInterval: () => ++intervalCalls,
    clearInterval() {},
    requestAnimationFrame: () => ++rafCalls,
    cancelAnimationFrame() {},
    HTMLElement: class {},
    Event: class { constructor(t) { this.type = t; } },
    CustomEvent: class { constructor(t, i) { this.type = t; this.detail = i?.detail; } },
    Map, Set, WeakMap, WeakSet, Array, Object, String, Number, Boolean, Math, Date, JSON, RegExp, Error, Promise, Intl,
    Uint8Array, Uint16Array, Uint32Array, Int32Array, Float32Array, TextEncoder, TextDecoder, URL, atob, btoa,
  };
  sb.window = sb.globalThis = sb.self = sb;
  doc.defaultView = sb;

  return {
    sb,
    doc,
    docEl,
    body,
    makeEl,
    getCounts: () => ({ rafCalls, intervalCalls, mediaListenerCount: mediaListeners.size }),
    setReducedMotion(val) {
      reducedMatches = Boolean(val);
      for (const fn of [...mediaListeners]) fn({ matches: reducedMatches });
    },
  };
}

test('1. CSS 纯合成层静态审计：离线样式表等效 SWISS_KINETIC_CSS、:not(#_) 特异性防线、0 重排动画与 4 大线条交互完整', () => {
  const buf = fs.readFileSync(OFFLINE_CSS_PATH);
  assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, 'assets/swiss-kinetic-lines.css must have 0 BOM');
  assert.equal(buf.includes(0x0d), false, 'assets/swiss-kinetic-lines.css must use LF only');

  const offlineCss = buf.toString('utf8');
  assert.equal(/[^\x00-\x7F]/.test(offlineCss), false, 'assets/swiss-kinetic-lines.css must be 100% pure ASCII');
  assert.equal(cssPack.minifyCss(offlineCss), swissKinetic.SWISS_KINETIC_CSS, 'Offline CSS minified form must equal SWISS_KINETIC_CSS');

  const css = swissKinetic.SWISS_KINETIC_CSS;
  assert.equal(/[^\x00-\x7F]/.test(css), false, 'SWISS_KINETIC_CSS must be 100% ASCII');
  assert.equal(/:has\(/i.test(css), false, 'SWISS_KINETIC_CSS must contain 0 :has(');
  assert.equal(/\bblur\s*\(/i.test(css), false, 'SWISS_KINETIC_CSS must contain 0 blur(');
  assert.equal(css.includes('[data-ag-cs-theme="light"]'), false, 'SWISS_KINETIC_CSS must contain 0 literal [data-ag-cs-theme="light"]');

  let depth = 0;
  for (const ch of css) {
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    assert.ok(depth >= 0, 'Unbalanced closing brace in SWISS_KINETIC_CSS');
  }
  assert.equal(depth, 0, 'Unbalanced braces in SWISS_KINETIC_CSS');

  const forbiddenAnimPropsRe = /\b(?:width|height|top|left|right|bottom|margin|padding|border-width|background-position|box-shadow|filter)\b/i;
  const checkRule = (rule) => {
    if (rule.startsWith('@keyframes')) {
      const b1 = rule.indexOf('{');
      const b2 = rule.lastIndexOf('}');
      const kfBody = rule.slice(b1 + 1, b2);
      assert.equal(forbiddenAnimPropsRe.test(kfBody), false, `@keyframes must not animate reflow properties: ${kfBody}`);
      assert.ok(/\b(?:transform|opacity|stroke-dashoffset)\b/.test(kfBody), `@keyframes must animate compositor properties: ${kfBody}`);
      return;
    }
    if (rule.startsWith('@media')) {
      const b1 = rule.indexOf('{');
      const b2 = rule.lastIndexOf('}');
      for (const inner of cssPack.splitTopLevelCssRules(rule.slice(b1 + 1, b2))) checkRule(inner);
      return;
    }
    const brace = rule.indexOf('{');
    if (brace < 0) return;
    const sel = rule.slice(0, brace).trim();
    const body = rule.slice(brace + 1, rule.lastIndexOf('}')).trim();
    const cleanedSel = sel.replace(/\[[^\]]*\*[^\]]*\]/g, '');
    assert.equal(cleanedSel.includes('*'), false, `Universal * selector forbidden: ${sel}`);
    assert.ok(sel.includes(':not(#_)'), `Rule missing :not(#_) specificity guard: ${sel}`);
    assert.ok(sel.includes(':not([data-ag-cs-palette="host"])'), `Rule missing host palette guard: ${sel}`);
    for (const branch of splitTopLevelCommas(sel)) {
      const sp = cssFlatten.computeSelectorSpecificity(branch);
      assert.ok(Number.isFinite(sp) && sp >= 1e6, `Specificity must be >= 1e6 (${sp}): ${branch}`);
    }
    for (const trMatch of body.matchAll(/\btransition\s*:\s*([^;!}]+)/gi)) {
      const trVal = trMatch[1].trim();
      assert.equal(/\ball\b/i.test(trVal), false, `transition:all forbidden: ${trVal}`);
      assert.equal(forbiddenAnimPropsRe.test(trVal), false, `transition must not animate reflow property: ${trVal}`);
      assert.ok(/\b(?:transform|opacity|stroke-dashoffset|none)\b/i.test(trVal), `transition must target compositor/SVG stroke properties: ${trVal}`);
    }
  };

  const rules = cssPack.splitTopLevelCssRules(css);
  assert.ok(rules.length >= 14, `Expected >= 14 top-level CSS rules, got ${rules.length}`);
  for (const r of rules) checkRule(r);

  // Verify required Task 3 tokens, 4 interactions & 6 legacy glow suppression classes
  for (const needle of [
    '--s-ease-kinetic',
    '--s-ease-snap',
    '--s-ease-sweep',
    '--c-accent-line',
    '--c-btn-trace-stroke',
    '--s-status-info-line',
    '.swiss-grid-card',
    '.surface-composer-card',
    '[data-testid="step-plan"]',
    '[data-testid="agent-input-box"]',
    '[data-testid="send-button"]',
    '[data-testid="conversation-view"]',
    '[data-ag-cs-stream-active="1"]',
    '.swiss-stamp-pill',
    '.swiss-line-svg :is(path,line,rect)',
    '.ag-cs-ripple-layer',
    '.ag-cs-ripple-host',
    '.ag-cs-conv-aura-host',
    '.ag-cs-conv-glow',
    '.ag-cs-prism-rim-cv',
    '.ag-cs-brand-glow',
  ]) {
    assert.ok(css.includes(needle), `SWISS_KINETIC_CSS missing required selector/token: ${needle}`);
  }
});

test('2. 0-rAF / 0-setInterval 空闲休眠与无 innerHTML 挂载守卫', () => {
  const env = createKineticSandboxEnv();
  const kineticSrc = fs.readFileSync(KINETIC_JS_PATH, 'utf8');
  vm.runInNewContext(kineticSrc, env.sb);

  const api = env.sb.__agPrismSwissKinetic;
  assert.ok(api && api.STYLE_ID === 'ag-prism-swiss-kinetic' && api.KINETIC_ATTR === 'data-ag-swiss-kinetic');

  const ctl = api.mountSwissKinetic({ win: env.sb, doc: env.doc });
  assert.equal(ctl.getDebugState().activeRafCount, 0);
  assert.equal(ctl.getDebugState().activeIntervalCount, 0);
  assert.equal(api.getDebugState(env.doc, env.sb).activeRafCount, 0);

  for (const [attr, val] of [
    ['data-ag-cs-stream-active', '1'],
    ['data-ag-cs-win-blur', '1'],
    ['data-ag-cs-win-blur', '0'],
    ['data-ag-cs-doc-hidden', '1'],
    ['data-ag-cs-motion', 'off'],
    ['data-ag-swiss-safe-mode', '1'],
    ['data-ag-cs-palette', 'host'],
    ['data-ag-cs-palette', 'obsidian'],
  ]) {
    env.docEl.setAttribute(attr, val);
    ctl.sync();
  }
  ctl.destroy();

  const counts = env.getCounts();
  assert.equal(counts.rafCalls, 0, 'swiss-kinetic must execute strictly 0 requestAnimationFrame calls');
  assert.equal(counts.intervalCalls, 0, 'swiss-kinetic must execute strictly 0 setInterval calls');
  assert.equal(counts.mediaListenerCount, 0, 'destroy() must detach matchMedia listener');
});

test('3. 状态切换、流式激活门控、motion/reduced-motion/safe-mode 自动礼让与 palette="host" 退让恢复', () => {
  const env = createKineticSandboxEnv({ htmlAttrs: { 'data-ag-cs-palette': 'obsidian' } });
  let suppressCount = 0;
  const ctl = swissKinetic.mountSwissKinetic({
    win: env.sb,
    doc: env.doc,
    onSuppress: () => { suppressCount += 1; },
  });

  // 3a) Non-host default -> data-ag-swiss-kinetic="1", suppressing=true, style mounted
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');
  assert.equal(ctl.isSuppressingLegacyGlow(), true);
  assert.equal(suppressCount, 1);
  assert.ok(env.doc.getElementById('ag-prism-swiss-kinetic'));

  // 3b) Streaming two-tone sweep gate (only active when stream=1 & focused & visible & kinetic=1)
  env.docEl.setAttribute('data-ag-cs-stream-active', '1');
  assert.equal(ctl.getDebugState().streamSweepActive, true);
  env.docEl.setAttribute('data-ag-cs-win-blur', '1');
  assert.equal(ctl.getDebugState().streamSweepActive, false);
  env.docEl.removeAttribute('data-ag-cs-win-blur');
  env.doc.hidden = true;
  assert.equal(ctl.getDebugState().streamSweepActive, false);
  env.doc.hidden = false;
  env.docEl.removeAttribute('data-ag-cs-stream-active');
  assert.equal(ctl.getDebugState().streamSweepActive, false);

  // 3c) motion="off" / prefers-reduced-motion / safe-mode="1" -> "reduced" (keeps glow suppressed)
  env.docEl.setAttribute('data-ag-cs-motion', 'off');
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), 'reduced');
  assert.equal(ctl.isSuppressingLegacyGlow(), true);
  env.docEl.setAttribute('data-ag-cs-motion', 'ultra');
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');

  env.setReducedMotion(true);
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), 'reduced');
  env.docEl.setAttribute('data-ag-cs-ignore-rm', '1');
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');
  env.docEl.removeAttribute('data-ag-cs-ignore-rm');
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), 'reduced');
  env.setReducedMotion(false);
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');

  env.docEl.setAttribute('data-ag-swiss-safe-mode', '1');
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), 'reduced');
  env.docEl.removeAttribute('data-ag-swiss-safe-mode');
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');

  // 3d) palette="host" -> yields and strips style & attr; switching back restores & triggers onSuppress
  env.docEl.setAttribute('data-ag-cs-palette', 'host');
  assert.equal(ctl.isSuppressingLegacyGlow(), false);
  assert.equal(env.docEl.hasAttribute('data-ag-swiss-kinetic'), false);
  assert.equal(env.doc.getElementById('ag-prism-swiss-kinetic'), null);

  env.docEl.setAttribute('data-ag-cs-palette', 'warm');
  assert.equal(ctl.isSuppressingLegacyGlow(), true);
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');
  assert.ok(env.doc.getElementById('ag-prism-swiss-kinetic'));
  assert.equal(suppressCount, 2);

  ctl.destroy();
});

test('4. Ch1 集成与冗余光效关停 (hasRipple=false, hasConvAura=false)、host 恢复与全 10 语种 < 450,000 B 预算', () => {
  const idxFallback = cdp.RUNTIME_PARTS.indexOf('src/runtime/swiss-safe-fallback.js');
  const idxKinetic = cdp.RUNTIME_PARTS.indexOf('src/runtime/swiss-kinetic.js');
  const idxUi = cdp.RUNTIME_PARTS.indexOf('ui-runtime.js');
  assert.ok(idxFallback >= 0 && idxKinetic > idxFallback && idxKinetic < idxUi, 'RUNTIME_PARTS must order swiss-safe-fallback -> swiss-kinetic -> ui-runtime');

  const darkExpr = cdp.buildInjectExpression(
    { ...cdp.DEFAULT_CONFIG, themeOverride: 'dark', palette: 'obsidian' },
    { noDiskCache: true }
  );
  assert.equal(darkExpr.includes('[data-ag-cs-theme="light"]'), false, 'Dark obsidian Ch1 payload must contain 0 [data-ag-cs-theme="light"]');

  for (const locale of TARGET_LOCALES) {
    const expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: locale }, { noDiskCache: true });
    const bytes = Buffer.byteLength(expr, 'utf8');
    assert.ok(bytes < 450000, `Ch1 [${locale}] payload ${bytes} B must remain < 450,000 B`);
  }

  // Mount Ch1 with homeLayout="studio" & convRipple="medium" & ambientIntensity="100" on obsidian
  const env = createKineticSandboxEnv();
  const shell = env.makeEl('div', { className: 'agy-shell' });
  const convWrap = env.makeEl('div', { attrs: { 'data-main-content-body': '1' } });
  const convView = env.makeEl('div', { attrs: { 'data-testid': 'conversation-view', 'data-cascade-id': 'c-1' } });
  const inputBox = env.makeEl('div', { attrs: { 'data-testid': 'agent-input-box' } });
  const composerCard = env.makeEl('div', { className: 'surface-composer-card' });
  inputBox.appendChild(composerCard);
  convView.appendChild(inputBox);
  convWrap.appendChild(convView);
  shell.appendChild(convWrap);
  env.body.appendChild(shell);

  const ch1Expr = cdp.buildInjectExpression(
    { ...cdp.DEFAULT_CONFIG, palette: 'obsidian', homeLayout: 'studio', convRipple: 'medium', ambientIntensity: '100', motionLevel: 'ultra', language: 'en' },
    { noDiskCache: true }
  );
  const res = vm.runInNewContext(ch1Expr, env.sb);
  assert.equal(res.status, 'ok');
  assert.ok(env.sb.__agPrismSwissKinetic, 'Ch1 must expose __agPrismSwissKinetic');
  assert.equal(env.sb.__agPrismSwissKinetic.isSuppressingLegacyGlow?.() ?? env.sb.__agPrismSwissKinetic.getDebugState(env.doc, env.sb).suppressingLegacyGlow, true);
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');
  assert.ok(env.doc.getElementById('ag-prism-swiss-kinetic'));

  const stObs = env.sb.__agPrism.getState();
  assert.equal(stObs.hasRipple, false, 'Non-host Ch1 must shut down rippleCtl (hasRipple === false)');
  assert.equal(stObs.hasConvAura, false, 'Non-host Ch1 must shut down convAuraCtl (hasConvAura === false)');
  assert.equal(env.doc.querySelector('.ag-cs-ripple-host'), null);
  assert.equal(env.doc.querySelector('.ag-cs-conv-aura-host'), null);
  assert.equal(env.doc.querySelector('.ag-cs-prism-rim-cv'), null);

  // Switch to palette="host" -> swiss-kinetic yields & legacy convAura/ripple resume
  env.sb.__agPrism.refreshConfig({ palette: 'host', convRipple: 'medium', ambientIntensity: '100', motionLevel: 'ultra' });
  assert.equal(env.docEl.hasAttribute('data-ag-swiss-kinetic'), false);
  assert.equal(env.doc.getElementById('ag-prism-swiss-kinetic'), null);
  assert.equal(env.sb.__agPrismSwissKinetic.getDebugState(env.doc, env.sb).suppressingLegacyGlow, false);
  const stHost = env.sb.__agPrism.getState();
  assert.equal(stHost.hasConvAura, true, 'Switching to palette="host" must immediately restore convAuraCtl');
  assert.equal(stHost.hasRipple, true, 'Switching to palette="host" must immediately restore rippleCtl');

  // Switch back to obsidian -> legacy glow immediately unmounted and suppressed again
  env.sb.__agPrism.refreshConfig({ palette: 'obsidian', convRipple: 'medium', ambientIntensity: '100', motionLevel: 'ultra' });
  const stBack = env.sb.__agPrism.getState();
  assert.equal(stBack.hasConvAura, false);
  assert.equal(stBack.hasRipple, false);
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');
  assert.ok(env.doc.getElementById('ag-prism-swiss-kinetic'));
});

test('5. REMOVE_EXPRESSION 与 ui-runtime.destroy() 卸载零残留', () => {
  const env = createKineticSandboxEnv();
  const ch1Expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, palette: 'obsidian', language: 'en' }, { noDiskCache: true });
  vm.runInNewContext(ch1Expr, env.sb);
  assert.ok(env.doc.getElementById('ag-prism-swiss-kinetic'));
  assert.equal(env.docEl.getAttribute('data-ag-swiss-kinetic'), '1');

  let disposeCalled = false;
  const origDispose = env.sb.__agPrismSwissKinetic.dispose;
  env.sb.__agPrismSwissKinetic.dispose = (d, w) => {
    disposeCalled = true;
    return origDispose(d, w);
  };

  vm.runInNewContext(cdp.REMOVE_EXPRESSION, env.sb);
  assert.equal(disposeCalled, true, 'REMOVE_EXPRESSION must invoke __agPrismSwissKinetic.dispose');
  assert.equal(env.sb.__agPrismSwissKinetic, undefined, 'REMOVE_EXPRESSION must delete __agPrismSwissKinetic');
  assert.equal(env.doc.getElementById('ag-prism-swiss-kinetic'), null, 'REMOVE_EXPRESSION must remove #ag-prism-swiss-kinetic');
  assert.equal(env.docEl.hasAttribute('data-ag-swiss-kinetic'), false, 'REMOVE_EXPRESSION must remove data-ag-swiss-kinetic');

  // Also verify ui-runtime destroy() standalone clean teardown
  const env2 = createKineticSandboxEnv();
  vm.runInNewContext(ch1Expr, env2.sb);
  assert.ok(env2.doc.getElementById('ag-prism-swiss-kinetic'));
  env2.sb.__agPrism.destroy();
  assert.equal(env2.doc.getElementById('ag-prism-swiss-kinetic'), null, 'ui-runtime destroy() must remove #ag-prism-swiss-kinetic');
  assert.equal(env2.docEl.hasAttribute('data-ag-swiss-kinetic'), false, 'ui-runtime destroy() must remove data-ag-swiss-kinetic');
});

test('6. 卫生、体积预算、style.css / schema.cjs 0-DIFF 与打包同步覆盖守门', async () => {
  const kineticBuf = fs.readFileSync(KINETIC_JS_PATH);
  const kineticSrc = kineticBuf.toString('utf8');
  const kineticLines = kineticSrc.split('\n').length;
  assert.ok(kineticLines <= 220, `swiss-kinetic.js lines=${kineticLines} must stay <= 220`);
  assert.ok(kineticBuf.length <= 9216, `swiss-kinetic.js bytes=${kineticBuf.length} must stay <= 9216`);
  assert.equal(/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(kineticSrc), false, 'swiss-kinetic.js must use 0 innerHTML');
  assert.equal(/\b(?:requestAnimationFrame|setInterval)\b/.test(kineticSrc), false, 'swiss-kinetic.js must contain 0 rAF / setInterval');

  const uiSrc = fs.readFileSync(path.join(ROOT, 'ui-runtime.js'), 'utf8');
  const uiLines = uiSrc.split('\n').length;
  assert.ok(uiLines <= 3125, `ui-runtime.js lines=${uiLines} must stay <= 3125`);
  assert.ok(uiLines <= 2549, `ui-runtime.js Task 4 increment exceeded +8 lines (got ${uiLines} lines vs 2541 baseline)`);

  // File hygiene & NOTICE §1(c) date notices
  const noticeFiles = [
    'src/runtime/swiss-kinetic.js',
    'src/compiler/part-preprocess.cjs',
    'ui-runtime.js',
    'src/channels/teardown.cjs',
  ];
  for (const rel of noticeFiles) {
    const abs = path.join(ROOT, ...rel.split('/'));
    const buf = fs.readFileSync(abs);
    assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${rel}: 0 BOM`);
    const txt = buf.toString('utf8');
    assert.equal(txt.includes('\r\n'), false, `${rel}: 0 CRLF`);
    const top = txt.split('\n').slice(0, 5).join('\n');
    assert.ok(/(?:Added|Modified)\s+2026-12-14/.test(top), `${rel}: must carry NOTICE §1(c) 2026-12-14 notice`);
  }

  for (const abs of [OFFLINE_CSS_PATH, path.join(REPO_ROOT, 'scripts', 'task.mjs'), path.join(ROOT, 'test', 'swiss-kinetic-budget.test.mjs')]) {
    const buf = fs.readFileSync(abs);
    assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, `${abs}: 0 BOM`);
    assert.equal(buf.includes(0x0d), false, `${abs}: 0 CRLF`);
  }

  // style.css, schema.cjs, conv-aura.js, home-ripple-host.js, prism-rim-canvas.js 0-DIFF untouched
  const styleText = fs.readFileSync(path.join(ROOT, 'style.css'), 'utf8');
  assert.ok(styleText.split('\n').length <= 800, 'style.css must stay <= 800 lines');
  assert.equal(Object.keys(cdp.CONFIG_SCHEMA).length, 83, 'schema.cjs must stay 83 keys');
  const diffOut = execFileSync(
    'git',
    [
      'diff', '--',
      'packages/prism-swiss/style.css',
      'packages/prism-swiss/src/config/schema.cjs',
      'packages/prism-swiss/conv-aura.js',
      'packages/prism-swiss/home-ripple-host.js',
      'packages/prism-swiss/prism-rim-canvas.js',
    ],
    { cwd: REPO_ROOT, encoding: 'utf8', windowsHide: true }
  );
  assert.equal(diffOut.trim(), '', `Untouched baseline files must have 0-DIFF:\n${diffOut}`);

  // Packaging coverage
  const { collectNativePluginEntries } = await import('../scripts/build-common.mjs');
  const pkgEntries = new Set(collectNativePluginEntries(path.join(ROOT, 'config.example.json')).map((e) => e.name));
  assert.ok(pkgEntries.has('native-plugin/src/runtime/swiss-kinetic.js'), 'Package entries must include native-plugin/src/runtime/swiss-kinetic.js');
});
