// 三层传统色瑞士网格 Design Tokens 契约与运行时注入测试（Task 3 - 方案 A）
// Added 2026-12-13 (minimalist-traditional-agy-suite): test suite for design-tokens.json, build-tokens.mjs and src/runtime/swiss-tokens.js.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import {
  PATHS,
  auditContrast,
  buildTokenIndex,
  compileRuntimeJs,
  compileTokensCss,
  loadTokensJson,
} from '../../../scripts/build-tokens.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const REPO_ROOT = path.resolve(ROOT, '..', '..');
const cdp = require(path.join(ROOT, 'cdp.js'));
const cssPack = require(path.join(ROOT, 'src', 'compiler', 'css-pack.cjs'));
const cssFlatten = require(path.join(ROOT, 'src', 'compiler', 'css-flatten.cjs'));
const swissTokens = require(path.join(ROOT, 'src', 'runtime', 'swiss-tokens.js'));
const swissSafeFallback = require(path.join(ROOT, 'src', 'runtime', 'swiss-safe-fallback.js'));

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

function parseTopLevelRules(cssText) {
  return cssPack
    .splitTopLevelCssRules(cssText)
    .map((raw) => {
      const brace = raw.indexOf('{');
      if (brace < 0) return null;
      return {
        selector: raw.slice(0, brace).trim(),
        body: raw.slice(brace + 1, raw.lastIndexOf('}')).trim(),
        raw,
      };
    })
    .filter(Boolean);
}

function createMockSandboxEnv() {
  const htmlAttrs = new Map();
  const stylesById = new Map();
  const headChildren = [];

  const makeNode = (tag) => {
    const attrs = new Map();
    const node = {
      tagName: String(tag).toUpperCase(),
      nodeType: 1,
      id: '',
      textContent: '',
      parentNode: null,
      parentElement: null,
      children: [],
      childNodes: [],
      style: { setProperty() {}, removeProperty() {} },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        if (k === 'id') this.id = String(v);
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      remove() {
        if (this.id && stylesById.get(this.id) === this) stylesById.delete(this.id);
        const idx = headChildren.indexOf(this);
        if (idx >= 0) headChildren.splice(idx, 1);
        this.parentNode = null;
        this.parentElement = null;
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
  const body = makeNode('body');
  const head = {
    tagName: 'HEAD',
    children: headChildren,
    childNodes: headChildren,
    get lastElementChild() { return headChildren[headChildren.length - 1] || null; },
    appendChild(node) {
      if (node.id) stylesById.set(node.id, node);
      const oldIdx = headChildren.indexOf(node);
      if (oldIdx >= 0) headChildren.splice(oldIdx, 1);
      headChildren.push(node);
      node.parentNode = this;
      node.parentElement = this;
      return node;
    },
    insertBefore(node, ref) {
      if (node.id) stylesById.set(node.id, node);
      const oldIdx = headChildren.indexOf(node);
      if (oldIdx >= 0) headChildren.splice(oldIdx, 1);
      const refIdx = ref ? headChildren.indexOf(ref) : -1;
      if (refIdx >= 0) headChildren.splice(refIdx, 0, node);
      else headChildren.push(node);
      node.parentNode = this;
      node.parentElement = this;
      return node;
    },
  };

  class MockCSSStyleSheet {
    constructor() { this.cssText = ''; }
    replaceSync(text) { this.cssText = String(text || ''); }
  }

  const doc = {
    documentElement: docEl,
    head,
    body,
    hidden: false,
    adoptedStyleSheets: [],
    location: { href: 'vscode-file://vscode-app/index.html', pathname: '/', hash: '' },
    createElement: (tag) => makeNode(tag),
    createElementNS: (_ns, tag) => makeNode(tag),
    getElementById: (id) => stylesById.get(id) || null,
    querySelector(sel) {
      if (sel && sel.startsWith('#')) return stylesById.get(sel.slice(1)) || null;
      return null;
    },
    querySelectorAll(sel) {
      const out = [];
      for (const part of String(sel || '').split(',')) {
        const s = part.trim();
        if (s.startsWith('#')) {
          const hit = stylesById.get(s.slice(1));
          if (hit) out.push(hit);
        }
      }
      return out;
    },
    addEventListener() {},
    removeEventListener() {},
  };

  return { doc, docEl, head, stylesById, MockCSSStyleSheet };
}

test('1. 三层 Token 单一真相源闭环、命名合规及 SPEC-v1.md §2.2 色阶与动效完整收录', () => {
  const jsonBuf = fs.readFileSync(PATHS.tokensJson);
  assert.equal(jsonBuf[0] === 0xef && jsonBuf[1] === 0xbb && jsonBuf[2] === 0xbf, false, 'design-tokens.json must have 0 BOM');
  assert.equal(jsonBuf.includes(0x0d), false, 'design-tokens.json must use LF only');

  const tokens = loadTokensJson();
  const index = buildTokenIndex(tokens);
  assert.ok(index.size >= 70, `Expected >= 70 indexed tokens across 3 layers, got ${index.size}`);

  // All 3 semantic presets exist
  assert.deepEqual(Object.keys(tokens.semantic.presets).sort(), ['songciLight', 'xuanmoDark', 'xuanzhiLight']);

  // All required SPEC-v1.md §2.2 hexes, geometry, typography and easing curves exist
  const primitiveValues = new Set();
  for (const grp of Object.values(tokens.primitive)) {
    for (const ent of Object.values(grp)) {
      assert.ok(ent.cssVar.length - 2 >= 5 && !ent.cssVar.startsWith('--_'), `Bad primitive cssVar: ${ent.cssVar}`);
      primitiveValues.add(ent.value);
    }
  }
  for (const requiredHex of [
    '#F7F4ED', '#EFEAE0', '#FAF8F3', '#D5CEC0', '#1E1D1B', '#5E584F',
    '#141312', '#161412', '#1C1A18', '#2C2926', '#E8E3D9', '#A39C90',
    '#EEF2F1', '#E3E9E7', '#F6F9F8', '#C5D0CE', '#1A2024', '#4D595E',
    '#7A2432', '#B24C5D', '#CE6A7B',
    '#3B5E4B', '#4E725E', '#78A68C',
    '#87562B', '#A86F3E', '#D49B6A',
    '#35566B', '#6B9AB8',
    '#9E2A2B', '#DC6868',
    '2px', '4px', '1px',
    'cubic-bezier(0.22, 1, 0.36, 1)',
    'cubic-bezier(0.34, 1.28, 0.64, 1)',
    'cubic-bezier(0.65, 0, 0.35, 1)',
  ]) {
    assert.ok(primitiveValues.has(requiredHex), `Missing required primitive value from SPEC §2.2: ${requiredHex}`);
  }

  // All 9 required component tokens exist and point to semantic layer
  const componentVars = new Set(Object.values(tokens.component).map((e) => e.cssVar));
  for (const reqComp of [
    '--c-accent-line',
    '--c-telemetry-bar-track',
    '--c-telemetry-tick-ctx',
    '--c-telemetry-tick-quota',
    '--c-telemetry-tick-flow',
    '--c-handoff-alert-line',
    '--c-btn-trace-stroke',
    '--c-stamp-pill-border',
    '--c-stamp-pill-active-line',
  ]) {
    assert.ok(componentVars.has(reqComp), `Missing required component token: ${reqComp}`);
  }
});

test('2. 全套三预设双底色 WCAG 2.1 对比度硬门禁（主正文 >= 10:1、文字 >= 4.5:1、线条 >= 3.0:1）', () => {
  const tokens = loadTokensJson();
  const index = buildTokenIndex(tokens);
  const audit = auditContrast(tokens, index);
  assert.equal(audit.ok, true, `WCAG contrast failures:\n${audit.failures.join('\n')}`);
  assert.ok(audit.results.length >= 120, `Expected >= 120 contrast pair checks, got ${audit.results.length}`);

  const findPair = (preset, token, surface) =>
    audit.results.find((r) => r.preset === preset && r.token === token && r.surface === surface);

  // Spot-check calibrated key pairs across all 3 presets
  assert.ok(findPair('xuanmoDark', '--s-text-primary', 'canvas').ratio >= 14.5);
  assert.ok(findPair('xuanmoDark', '--s-text-primary', 'sidebar').ratio >= 13.5);
  assert.ok(findPair('xuanmoDark', '--s-accent-text', 'sidebar').ratio >= 4.5);
  assert.ok(findPair('xuanmoDark', '--s-accent-line', 'canvas').ratio >= 3.5);
  assert.ok(findPair('xuanmoDark', '--s-accent-line', 'sidebar').ratio >= 3.0);

  assert.ok(findPair('xuanzhiLight', '--s-text-primary', 'canvas').ratio >= 15.0);
  assert.ok(findPair('xuanzhiLight', '--s-text-primary', 'sidebar').ratio >= 14.0);
  assert.ok(findPair('xuanzhiLight', '--s-accent-text', 'canvas').ratio >= 8.9);
  assert.ok(findPair('xuanzhiLight', '--s-status-ok-text', 'sidebar').ratio >= 6.0);
  assert.ok(findPair('xuanzhiLight', '--s-status-warn-text', 'sidebar').ratio >= 5.0);
  assert.ok(findPair('xuanzhiLight', '--s-status-warn-line', 'sidebar').ratio >= 3.0);

  assert.ok(findPair('songciLight', '--s-text-primary', 'canvas').ratio >= 14.5);
  assert.ok(findPair('songciLight', '--s-text-primary', 'sidebar').ratio >= 13.3);
  assert.ok(findPair('songciLight', '--s-text-secondary', 'sidebar').ratio >= 5.8);
  assert.ok(findPair('songciLight', '--s-accent-text', 'canvas').ratio >= 8.7);
});

test('3. :not(#_) 特异性防线压过 adoptedStyleSheets、三套预设映射、palette="host" 隔离与显式强调色兼容', () => {
  const rules = parseTopLevelRules(swissTokens.SWISS_TOKENS_CSS);
  assert.ok(rules.length >= 12, `Expected >= 12 compiled top-level CSS rules, got ${rules.length}`);

  // Compare specificity against upstream style.css highest theme rule ([0, 4, 1] = 4001)
  const upstreamLightSpec = cssFlatten.computeSelectorSpecificity(
    'html[data-ag-cs-style]:is([data-ag-cs-palette="obsidian"],[data-ag-cs-palette="warm"]):not([data-ag-cs-light-preset="alabaster"])[data-ag-cs-theme="light"]'
  );
  assert.ok(upstreamLightSpec < 1e6, `Expected upstream theme specificity < 1e6, got ${upstreamLightSpec}`);

  for (const r of rules) {
    assert.ok(r.selector.includes(':not(#_)'), `Rule missing :not(#_) specificity shield: ${r.selector}`);
    // Host palette isolation: every rule must either negate host or target warm explicitly
    assert.ok(
      r.selector.includes(':not([data-ag-cs-palette="host"])') || r.selector.includes('[data-ag-cs-palette="warm"]'),
      `Rule must never pollute palette="host": ${r.selector}`
    );
    for (const branch of splitTopLevelCommas(r.selector)) {
      const sp = cssFlatten.computeSelectorSpecificity(branch);
      assert.ok(
        Number.isFinite(sp) && sp >= 1e6 && sp > upstreamLightSpec,
        `Swiss rule specificity (${sp}) must strictly exceed upstream adoptedStyleSheets theme rule (${upstreamLightSpec}): ${branch}`
      );
    }
  }

  // Verify the 3 presets + warm dark tweak
  const darkRule = rules.find(
    (r) => r.selector === 'html[data-ag-cs-style]:not(#_):not([data-ag-cs-palette="host"]):not([data-ag-cs-theme="light"])'
  );
  assert.ok(darkRule, 'Must emit default dark xuanmoDark rule');
  assert.ok(darkRule.body.includes('--s-surface-canvas:var(--p-color-xuanmo-950)'));
  assert.ok(darkRule.body.includes('--s-surface-sidebar:var(--p-color-wujin-900)'));
  assert.ok(darkRule.body.includes('--s-text-primary:var(--p-color-yuebai-100)'));
  assert.ok(darkRule.body.includes('--s-accent-text:var(--p-color-burgundy-300)'));
  assert.ok(darkRule.body.includes('--s-accent-line:var(--p-color-burgundy-400)'));

  const warmRule = rules.find(
    (r) => r.selector === 'html[data-ag-cs-style]:not(#_)[data-ag-cs-palette="warm"]:not([data-ag-cs-theme="light"])'
  );
  assert.ok(warmRule && warmRule.body.includes('--s-surface-canvas:var(--p-color-jiaocha-950)'));

  const xuanzhiRule = rules.find(
    (r) =>
      r.selector ===
      'html[data-ag-cs-style]:not(#_)[data-ag-cs-theme="light"]:not([data-ag-cs-palette="host"]):not([data-ag-cs-light-preset="alabaster"])'
  );
  assert.ok(xuanzhiRule, 'Must emit default light xuanzhiLight rule (matching crystal)');
  assert.ok(xuanzhiRule.body.includes('--s-surface-canvas:var(--p-color-xuanzhi-50)'));
  assert.ok(xuanzhiRule.body.includes('--s-surface-sidebar:var(--p-color-sujuan-100)'));
  assert.ok(xuanzhiRule.body.includes('--s-surface-card:var(--p-color-shuxuan-50)'));
  assert.ok(xuanzhiRule.body.includes('--s-text-primary:var(--p-color-songyan-900)'));
  assert.ok(xuanzhiRule.body.includes('--s-accent-text:var(--p-color-burgundy-700)'));

  const songciRule = rules.find(
    (r) =>
      r.selector ===
      'html[data-ag-cs-style]:not(#_)[data-ag-cs-theme="light"]:not([data-ag-cs-palette="host"])[data-ag-cs-light-preset="alabaster"]'
  );
  assert.ok(songciRule, 'Must emit alabaster light songciLight rule');
  assert.ok(songciRule.body.includes('--s-surface-canvas:var(--p-color-ruyao-50)'));
  assert.ok(songciRule.body.includes('--s-surface-sidebar:var(--p-color-yingqing-100)'));
  assert.ok(songciRule.body.includes('--s-surface-card:var(--p-color-rubai-50)'));
  assert.ok(songciRule.body.includes('--s-text-primary:var(--p-color-daimo-900)'));

  // Explicit accent preservation: only follow or unset accent gets Burgundy override
  const accentRule = rules.find((r) => r.body.includes('--primary:var(--s-accent-text)!important'));
  assert.ok(accentRule, 'Must bind --primary to --s-accent-text');
  assert.ok(
    accentRule.selector.includes(':is(:not([data-ag-cs-accent]),[data-ag-cs-accent="follow"])'),
    'Accent binding must yield when user explicitly selects cobalt/iris/amber/mono'
  );
  for (const explicit of ['cobalt', 'iris', 'amber', 'mono']) {
    assert.equal(accentRule.selector.includes(explicit), false);
  }
});

test('4. 彻底去毛玻璃、哑光表面收敛、瑞士网格圆角/等宽数字与 swiss-safe-fallback.js 变量 100% 对齐', () => {
  const css = swissTokens.SWISS_TOKENS_CSS;
  assert.equal(/[^\x00-\x7F]/.test(css), false, 'SWISS_TOKENS_CSS must be 100% ASCII');
  assert.equal(/:has\(/i.test(css), false, 'SWISS_TOKENS_CSS must contain 0 :has(');
  assert.equal(/\bblur\s*\(/i.test(css), false, 'SWISS_TOKENS_CSS must contain 0 blur()');
  assert.ok(css.includes('backdrop-filter:none!important'));
  assert.ok(css.includes('-webkit-backdrop-filter:none!important'));
  assert.ok(css.includes('font-variant-numeric:tabular-nums!important'));

  // Verify key overlay containers + ::before / ::after coverage
  for (const sel of [
    '.surface-glass',
    '.ag-cs-home-panel',
    '.ag-cs-nav-outline-popover',
    '.ag-cs-ctx-menu',
    '.ag-cs-ctx-toast',
    '.agy-fastpick',
    '.agy-scroll-bottom',
    '.agy-selection-pill',
    '[data-peek-surface]',
    '[data-testid="side-question-panel"]',
    '::before',
    '::after',
  ]) {
    assert.ok(css.includes(sel), `Matte no-blur rules must cover ${sel}`);
  }

  // Opaque matte vars & zero sheen/shadow
  for (const decl of [
    '--ag-cs-panel-bg:var(--s-surface-card)!important',
    '--ag-cs-popover-bg:var(--s-surface-card)!important',
    '--ag-cs-menu-bg:var(--s-surface-card)!important',
    '--ag-cs-menu-bg-l:var(--s-surface-card)!important',
    '--ag-cs-dlg-bg:var(--s-surface-canvas)!important',
    '--ag-cs-pill-bg:var(--s-surface-sidebar)!important',
    '--ag-cs-menu-sheen:none!important',
    '--ag-cs-specular:#0000!important',
    '--_gs:none!important',
    '--_cp:none!important',
    '--ag-cs-surface-sh:none!important',
  ]) {
    assert.ok(css.includes(decl), `SWISS_TOKENS_CSS missing matte surface declaration: ${decl}`);
  }

  // 100% alignment with all variables consumed by swiss-safe-fallback.js
  const consumed = [
    ...new Set([...swissSafeFallback.SAFE_FALLBACK_CSS.matchAll(/var\(\s*(--(?:p|s|c)-[a-z0-9-]+)/g)].map((m) => m[1])),
  ].sort();
  assert.deepEqual(consumed, [
    '--c-accent-line',
    '--p-color-canghui-600',
    '--p-color-moxian-800',
    '--p-color-shahui-300',
    '--p-color-suhui-400',
    '--s-surface-canvas',
    '--s-surface-sidebar',
    '--s-text-primary',
  ]);
  for (const v of consumed) {
    assert.ok(css.includes(`${v}:`), `SWISS_TOKENS_CSS must export ${v} consumed by swiss-safe-fallback.js`);
  }
});

test('5. Ch32 swissSuite 沙盒全链路注入、adoptedStyleSheets 共存、REMOVE_EXPRESSION 卸载零残留、打包覆盖与 CLI --validate 退出码 0', async () => {
  // 5a) Ch32 swissSuite channel registration & Ch1 untouched budget
  const ch32 = cdp.findChannel('swissSuite');
  assert.ok(ch32, 'CHANNEL_REGISTRY must register swissSuite (Ch32)');
  assert.ok(ch32.files.includes('src/runtime/swiss-tokens.js'), 'Ch32 swissSuite must bundle src/runtime/swiss-tokens.js');

  // 5b) Ch1 budget & zero light leak in dark compiled expression
  const darkExpr = cdp.buildInjectExpression(
    { ...cdp.DEFAULT_CONFIG, themeOverride: 'dark', palette: 'obsidian' },
    { noDiskCache: true }
  );
  assert.equal(darkExpr.includes('[data-ag-cs-theme="light"]'), false, 'Dark obsidian Ch1 payload must not leak light-mode selector');
  assert.ok(Buffer.byteLength(darkExpr, 'utf8') < 450000, 'Dark Ch1 must stay < 450,000 B');

  const ch32Expr = ch32.build({ ...cdp.DEFAULT_CONFIG, themeOverride: 'dark', palette: 'obsidian' }, { noDiskCache: true });
  assert.ok(ch32Expr.length > 0 && Buffer.byteLength(ch32Expr, 'utf8') <= ch32.budgetBytes, 'Ch32 swissSuite must stay within budget');

  // 5c) Sandbox mount Ch1 (adoptedStyleSheets) + Ch32 (swiss-tokens) + clean teardown via REMOVE_EXPRESSION
  const env = createMockSandboxEnv();
  const sb = {
    window: null,
    globalThis: null,
    self: null,
    document: env.doc,
    location: env.doc.location,
    CSSStyleSheet: env.MockCSSStyleSheet,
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
  sb.window = sb.globalThis = sb.self = sb.top = sb;
  env.doc.defaultView = sb;
  env.doc.title = 'Antigravity';

  const res = vm.runInNewContext(darkExpr, sb);
  assert.equal(res.status, 'ok');
  assert.ok(env.doc.adoptedStyleSheets.length >= 1, 'Ch1 __agPrismCssMgr should mount style.css via adoptedStyleSheets');

  const ch32Res = vm.runInNewContext(ch32Expr, sb);
  assert.equal(ch32Res.ok, true);
  assert.ok(sb.__agPrismSwissTokens, 'Ch32 must expose window.__agPrismSwissTokens');

  const tokenStyleNode = env.doc.getElementById(swissTokens.STYLE_ID);
  assert.ok(tokenStyleNode, 'Ch32 swissSuite lifecycle must mount #ag-prism-swiss-tokens');
  assert.equal(tokenStyleNode.getAttribute('data-ag-swiss-tokens'), '1');
  assert.equal(tokenStyleNode.textContent, swissTokens.SWISS_TOKENS_CSS);

  // Teardown via REMOVE_EXPRESSION leaves 0 residue
  let disposeCalled = false;
  const origDispose = sb.__agPrismSwissTokens.dispose;
  sb.__agPrismSwissTokens.dispose = (d, w) => {
    disposeCalled = true;
    return origDispose(d, w);
  };
  vm.runInNewContext(cdp.REMOVE_EXPRESSION, sb);
  assert.equal(disposeCalled, true, 'REMOVE_EXPRESSION must call __agPrismSwissTokens.dispose');
  assert.equal(sb.__agPrismSwissTokens, undefined, 'REMOVE_EXPRESSION must delete __agPrismSwissTokens');
  assert.equal(env.doc.getElementById(swissTokens.STYLE_ID), null, 'REMOVE_EXPRESSION must remove #ag-prism-swiss-tokens');

  // 5d) Packaging coverage & deterministic compiler parity
  const { collectNativePluginEntries } = await import('../scripts/build-common.mjs');
  const pkgEntries = new Set(collectNativePluginEntries(path.join(ROOT, 'config.example.json')).map((e) => e.name));
  assert.ok(pkgEntries.has('native-plugin/src/runtime/swiss-tokens.js'));

  const tokens = loadTokensJson();
  const { readableCss, minifiedCss, hash } = compileTokensCss(tokens, buildTokenIndex(tokens));
  assert.equal(fs.readFileSync(PATHS.tokensCss, 'utf8'), readableCss);
  assert.equal(fs.readFileSync(PATHS.runtimeJs, 'utf8'), compileRuntimeJs(minifiedCss, hash));

  // 5e) style.css untouched baseline & CLI --validate exit 0
  const styleText = fs.readFileSync(PATHS.styleCss, 'utf8');
  assert.ok(styleText.split('\n').length <= 800, 'style.css must stay untouched baseline <= 800 lines');
  const cliOut = execFileSync(process.execPath, [path.join(REPO_ROOT, 'scripts', 'build-tokens.mjs'), '--validate'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    windowsHide: true,
  });
  assert.ok(cliOut.includes('VALIDATION PASS'), `CLI --validate expected VALIDATION PASS, got: ${cliOut}`);
});
