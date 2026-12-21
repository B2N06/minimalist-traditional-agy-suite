// Added 2026-12-21 (minimalist-traditional-agy-suite): Unit tests for Personal Swiss Settings Suite (Ch9 + Prism Dock slot).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const suite = require(path.join(ROOT, 'src', 'runtime', 'swiss-settings-suite.js'));
const cdp = require(path.join(ROOT, 'cdp.js'));

function makeMiniDom() {
  const mkNode = (tag) => {
    const attrs = new Map();
    const listeners = new Map();
    const n = {
      tagName: String(tag).toUpperCase(),
      children: [],
      parentNode: null,
      style: {},
      textContent: '',
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      get className() { return attrs.get('class') || ''; },
      set className(v) { attrs.set('class', String(v)); },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      appendChild(c) { c.parentNode = n; n.children.push(c); return c; },
      insertBefore(c, ref) {
        c.parentNode = n;
        const i = n.children.indexOf(ref);
        if (i >= 0) n.children.splice(i, 0, c);
        else n.children.push(c);
        return c;
      },
      replaceChild(next, old) {
        const i = n.children.indexOf(old);
        if (i >= 0) { next.parentNode = n; old.parentNode = null; n.children[i] = next; }
        return old;
      },
      replaceChildren(...cs) { n.children = []; for (const c of cs) n.appendChild(c); },
      remove() {
        if (!n.parentNode) return;
        const i = n.parentNode.children.indexOf(n);
        if (i >= 0) n.parentNode.children.splice(i, 1);
        n.parentNode = null;
      },
      addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
      click() { for (const fn of listeners.get('click') || []) fn({ stopPropagation() {} }); },
      querySelectorAll(sel) {
        const out = [];
        const match = (el) => {
          if (sel === 'h3') return el.tagName === 'H3';
          if (sel.startsWith('.')) return (el.className || '').split(/\s+/).includes(sel.slice(1));
          const am = sel.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/);
          if (am) return el.hasAttribute(am[1]) && (am[2] === undefined || el.getAttribute(am[1]) === am[2]);
          const bm = sel.match(/^button\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/);
          if (bm) return el.tagName === 'BUTTON' && el.getAttribute(bm[1]) === bm[2];
          return false;
        };
        const walk = (cur) => {
          for (const c of cur.children || []) {
            if (match(c)) out.push(c);
            walk(c);
          }
        };
        walk(n);
        return out;
      },
      querySelector(sel) { return n.querySelectorAll(sel)[0] || null; },
      closest(cls) {
        let cur = n;
        while (cur) {
          if (cls.startsWith('.') && (cur.className || '').split(/\s+/).includes(cls.slice(1))) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
    };
    return n;
  };

  const head = mkNode('head');
  const body = mkNode('body');
  const doc = {
    head,
    body,
    createElement: (t) => mkNode(t),
    getElementById(id) {
      for (const root of [head, body]) {
        const stack = [root];
        while (stack.length) {
          const cur = stack.pop();
          if (cur.id === id) return cur;
          for (const c of cur.children || []) stack.push(c);
        }
      }
      return null;
    },
    querySelectorAll(sel) {
      const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
      const out = [];
      for (const p of parts) {
        out.push(...head.querySelectorAll(p), ...body.querySelectorAll(p));
      }
      return out;
    },
  };
  const win = { document: doc, __agPrismDockSlots: [] };
  doc.defaultView = win;
  return { doc, win, head, body, mkNode };
}

test('1. Personal Swiss Settings Suite mounts personal presets, toggles, hides legacy Obsidian preset row & registers Dock slot', () => {
  const { doc, win, body, mkNode } = makeMiniDom();
  const sec = mkNode('section');
  sec.id = 'ag-cs-settings-sec';
  const h3 = mkNode('h3');
  h3.textContent = 'Obsidian Prism';
  const topDeck = mkNode('div');
  topDeck.className = 'ag-cs-settings-topdeck';
  const oldPreset = mkNode('div');
  oldPreset.className = 'ag-cs-preset-row';
  topDeck.appendChild(oldPreset);
  const legacyRow = mkNode('div');
  legacyRow.className = 'py-2';
  const legacyTitle = mkNode('span');
  legacyTitle.setAttribute('data-k', 't');
  legacyTitle.textContent = 'Home Ripple';
  const legacyBtn = mkNode('button');
  legacyBtn.setAttribute('data-ag-cs-key', 'homeRipple');
  legacyRow.appendChild(legacyTitle);
  legacyRow.appendChild(legacyBtn);
  sec.appendChild(h3);
  sec.appendChild(topDeck);
  sec.appendChild(legacyRow);
  body.appendChild(sec);

  const cfg = {
    palette: 'obsidian',
    themeOverride: 'dark',
    lightPreset: 'alabaster',
    telemetryModule: 'on',
    telemetryQuotaMode: 'both',
    contextGuard: 'on',
    compactThreshold: '80',
    promptEnhancer: 'on',
    hostLocalization: 'auto',
  };
  const patches = [];
  const ctx = {
    doc,
    win,
    lang: 'zh-CN',
    effVal: (k) => cfg[k],
    saveSettingsBatch: (p) => { Object.assign(cfg, p); patches.push(p); },
  };

  assert.equal(suite.sync(sec, ctx), true);
  assert.equal(sec.getAttribute('data-ag-swiss-suite'), '1');
  assert.equal(h3.textContent, '极简传统色antigravity一键插件');
  assert.equal(oldPreset.hasAttribute('hidden'), true);
  assert.equal(legacyRow.getAttribute('data-ag-swiss-legacy-row'), '1');
  assert.ok(doc.getElementById(suite.STYLE_ID), 'Swiss settings style must mount');
  assert.ok(win.__agPrismDockSlots.some((s) => s.id === suite.DOCK_SLOT_ID), 'Dock slot must register');

  // Clicking xuanzhi preset applies full personal light Swiss config (crystal = Xuan Paper in swiss-tokens.js)
  const xuanzhiBtn = sec.querySelector('button[data-ag-swiss-preset="xuanzhi"]');
  assert.ok(xuanzhiBtn);
  xuanzhiBtn.click();
  assert.equal(cfg.themeOverride, 'light');
  assert.equal(cfg.lightPreset, 'crystal');
  assert.equal(cfg.homeRipple, false);
  assert.equal(cfg.promptEnhancer, 'on');
  assert.equal(cfg.contextGuard, 'on');
  assert.equal(cfg.telemetryMetrics, 'five,week,flow,context');

  // Clicking songci preset applies Song Celadon (alabaster = Ruyao in swiss-tokens.js)
  const songciBtn = sec.querySelector('button[data-ag-swiss-preset="songci"]');
  assert.ok(songciBtn);
  songciBtn.click();
  assert.equal(cfg.themeOverride, 'light');
  assert.equal(cfg.lightPreset, 'alabaster');

  // Threshold buttons must match schema.cjs enum (75/80/85/90)
  assert.equal(sec.querySelector('button[data-ag-swiss-threshold="70"]'), null);
  const thBtn = sec.querySelector('button[data-ag-swiss-threshold="75"]');
  assert.ok(thBtn);
  thBtn.click();
  assert.equal(cfg.compactThreshold, '75');
  assert.equal(cfg.contextGuard, 'on');
  const th90Btn = sec.querySelector('button[data-ag-swiss-threshold="90"]');
  assert.ok(th90Btn);
  th90Btn.click();
  assert.equal(cfg.compactThreshold, '90');

  // Refresh Flow button must use safe 32-bit reqId (matching | 0 in rpc-dispatcher) via __agPrismMetricsCall
  let lastMetricsPayload = null;
  win.__agPrismMetricsCall = (raw) => {
    lastMetricsPayload = JSON.parse(raw);
    win.__agPrismMetricsResolve?.(lastMetricsPayload.id | 0, { flowCredits: { ok: true, credits: 53, profile: 'default' } });
  };
  const refBtn = sec.querySelector('button[data-ag-swiss-action="refresh-flow"]');
  assert.ok(refBtn);
  refBtn.click();
  assert.ok(lastMetricsPayload && lastMetricsPayload.input?.flowRefresh === true);
  assert.equal(lastMetricsPayload.id | 0, lastMetricsPayload.id, 'Metrics reqId must survive 32-bit | 0 truncation');
  assert.equal(sec.querySelector('[data-ag-swiss-flow-badge="1"]').textContent, 'Flow 53 cr');

  // Switching to host (原生回退) must restore original h3, unhide legacy presets & strip legacy row tags
  const hostBtn = sec.querySelector('button[data-ag-swiss-preset="host"]');
  assert.ok(hostBtn);
  hostBtn.click();
  assert.equal(cfg.palette, 'host');
  assert.equal(suite.sync(sec, ctx), true);
  assert.equal(h3.textContent, 'Obsidian Prism');
  assert.equal(oldPreset.hasAttribute('hidden'), false);
  assert.equal(legacyRow.getAttribute('data-ag-swiss-legacy-row'), null);
  assert.equal(sec.querySelector('.ag-swiss-legacy-chip'), null);

  // Clean dispose removes style, card, attributes, and Dock slot
  suite.dispose(doc, win);
  assert.equal(doc.getElementById(suite.STYLE_ID), null);
  assert.equal(sec.querySelector('[data-ag-swiss-suite-card="1"]'), null);
  assert.equal(oldPreset.hasAttribute('hidden'), false);
  assert.equal(win.__agPrismDockSlots.some((s) => s.id === suite.DOCK_SLOT_ID), false);
});

test('2. Static safety & channel compilation: 0 innerHTML, 0 CJK in non-CJK locales, <= 40 KB & Ch9 settings bundle within budget', () => {
  const srcPath = path.join(ROOT, 'src', 'runtime', 'swiss-settings-suite.js');
  const buf = fs.readFileSync(srcPath);
  const src = buf.toString('utf8');
  assert.ok(buf.length <= 40960, `swiss-settings-suite.js exceeds 40 KB (${buf.length} B)`);
  assert.ok(src.split('\n').length <= 800, 'swiss-settings-suite.js exceeds 800 lines');
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(src), false, 'Must contain 0 HTML sink writes');

  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
  for (const [k, arr] of Object.entries(suite.I18N)) {
    assert.equal(arr.length, 9, `I18N.${k} must cover all 9 locales`);
    for (let i = 2; i < 9; i++) {
      assert.equal(CJK_RE.test(arr[i]), false, `I18N.${k}[${suite.LOCALES[i]}] leaked CJK: ${arr[i]}`);
    }
  }

  const ch9Expr = cdp.findChannel('settings').build({ ...cdp.DEFAULT_CONFIG }, { noDiskCache: true });
  const ch9Bytes = Buffer.byteLength(ch9Expr, 'utf8');
  assert.ok(ch9Expr.includes('__agPrismSwissSettingsSuite'), 'Ch9 settings bundle must include swiss-settings-suite');
  assert.ok(ch9Bytes <= 512000, `Ch9 settings bundle exceeds 500 KB budget (${ch9Bytes} B)`);
});
