// Added 2026-12-27: Unit, physics & lifecycle tests for universal Apple HIG / SwiftUI spring motion engine.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const modPath = path.join(ROOT, 'src', 'runtime', 'swiss-apple-motion.js');
const appleMotion = require(modPath);
const cdp = require(path.join(ROOT, 'cdp.js'));

function makeEnv(initialAttrs = {}) {
  const anims = [];
  const mos = [];
  const mediaListeners = new Set();
  let reducedMotion = false;

  function matchesSingle(el, raw) {
    const s = raw.trim();
    if (!s) return false;
    if (s.startsWith(':scope > ')) return matchesSingle(el, s.slice(9));
    const ch = /^([^>]+)>([^>]+)$/.exec(s);
    if (ch) return Boolean(el.parentElement && matchesSingle(el, ch[2]) && matchesSingle(el.parentElement, ch[1]));
    if (s.startsWith('#')) return el.id === s.slice(1);
    if (s.startsWith('.')) return el.classList.contains(s.slice(1));
    const am = /^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(s);
    if (am) return am[2] === undefined ? el.hasAttribute(am[1]) : el.getAttribute(am[1]) === am[2];
    const pm = /^\[([a-zA-Z0-9_-]+)\^="([^"]*)"\]$/.exec(s);
    if (pm) return String(el.getAttribute(pm[1]) || '').startsWith(pm[2]);
    const tm = /^([a-zA-Z0-9_-]+)\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/.exec(s);
    if (tm) return el.tagName === tm[1].toUpperCase() && (tm[3] === undefined ? el.hasAttribute(tm[2]) : el.getAttribute(tm[2]) === tm[3]);
    const tnot = /^([a-zA-Z0-9_-]+):not\(\[type="checkbox"\]\):not\(\[type="radio"\]\)$/.exec(s);
    if (tnot) return el.tagName === tnot[1].toUpperCase() && el.type !== 'checkbox' && el.type !== 'radio';
    const anot = /^\[([a-zA-Z0-9_-]+)="([^"]*)"\]:not\(\.([a-zA-Z0-9_-]+)\)$/.exec(s);
    if (anot) return el.getAttribute(anot[1]) === anot[2] && !el.classList.contains(anot[3]);
    return el.tagName === s.toUpperCase();
  }

  function matches(el, sel) {
    if (!el || el.nodeType !== 1) return false;
    return String(sel).split(',').some((part) => matchesSingle(el, part));
  }

  function walkFind(root, pred, out = []) {
    for (const ch of root.children || []) {
      if (pred(ch)) out.push(ch);
      walkFind(ch, pred, out);
    }
    return out;
  }

  function mkNode(tag, opts = {}) {
    const attrs = new Map(Object.entries(opts.attrs || {}));
    if (opts.type) attrs.set('type', String(opts.type));
    const classSet = new Set(String(opts.className || '').split(/\s+/).filter(Boolean));
    const listeners = new Map();
    let rect = opts.rect || { left: 10, top: 10, width: 100, height: 32, right: 110, bottom: 42 };
    const node = {
      nodeType: 1,
      tagName: String(tag).toUpperCase(),
      type: opts.type || '',
      disabled: Boolean(opts.disabled),
      open: Boolean(opts.open),
      hidden: Boolean(opts.hidden),
      children: [],
      parentNode: null,
      shadowRoot: null,
      textContent: '',
      get parentElement() { return node.parentNode && node.parentNode.nodeType === 1 ? node.parentNode : null; },
      get childElementCount() { return node.children.length; },
      get isConnected() {
        let cur = node;
        while (cur) {
          if (cur === doc.documentElement || cur === srOwner) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      get className() { return [...classSet].join(' '); },
      set className(v) { classSet.clear(); for (const c of String(v || '').split(/\s+/)) if (c) classSet.add(c); },
      classList: {
        add: (...cs) => cs.forEach((c) => classSet.add(c)),
        remove: (...cs) => cs.forEach((c) => classSet.delete(c)),
        contains: (c) => classSet.has(c),
      },
      setRect(r) { rect = { left: r.left ?? 0, top: r.top ?? 0, width: r.width ?? 100, height: r.height ?? 32, right: (r.left ?? 0) + (r.width ?? 100), bottom: (r.top ?? 0) + (r.height ?? 32) }; },
      getBoundingClientRect() { return { ...rect }; },
      setAttribute(k, v) {
        attrs.set(k, String(v));
        for (const mo of mos) mo.notifyAttr(node, k);
      },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) {
        attrs.delete(k);
        for (const mo of mos) mo.notifyAttr(node, k);
      },
      appendChild(c) {
        c.parentNode = node;
        node.children.push(c);
        for (const mo of mos) mo.notifyAdd(node, [c]);
        return c;
      },
      remove() {
        if (!node.parentNode) return;
        const i = node.parentNode.children.indexOf(node);
        if (i >= 0) node.parentNode.children.splice(i, 1);
        node.parentNode = null;
      },
      matches(sel) { return matches(node, sel); },
      closest(sel) {
        let cur = node;
        while (cur && cur.nodeType === 1) {
          if (matches(cur, sel)) return cur;
          cur = cur.parentElement;
        }
        return null;
      },
      querySelector(sel) { return walkFind(node, (n) => matches(n, sel))[0] || null; },
      querySelectorAll(sel) { return walkFind(node, (n) => matches(n, sel)); },
      getElementById(id) { return walkFind(node, (n) => n.id === id)[0] || null; },
      addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
      removeEventListener(ev, fn) {
        const arr = listeners.get(ev);
        if (!arr) return;
        const idx = arr.indexOf(fn);
        if (idx >= 0) arr.splice(idx, 1);
      },
      emit(ev, payload) { for (const fn of [...(listeners.get(ev) || [])]) fn(payload); },
      animate(frames, animOpts) {
        if (win._rejectLinear && typeof animOpts?.easing === 'string' && animOpts.easing.startsWith('linear(')) {
          throw new Error('linear() unsupported');
        }
        let resFin;
        let cancelled = false;
        const finished = new Promise((r) => { resFin = r; });
        const rec = {
          node, frames, opts: animOpts,
          get cancelled() { return cancelled; },
          cancel() { cancelled = true; resFin(); },
          finish() { resFin(); },
          finished,
        };
        anims.push(rec);
        return rec;
      },
    };
    return node;
  }

  let srOwner = null;
  function makeShadowRoot(host) {
    const sr = mkNode('shadow-root');
    sr.nodeType = 11;
    sr.host = host;
    host.shadowRoot = sr;
    srOwner = sr;
    return sr;
  }

  class MockMO {
    constructor(cb) { this.cb = cb; this.target = null; this.opts = null; mos.push(this); }
    observe(target, opts) { this.target = target; this.opts = opts || {}; }
    disconnect() { this.target = null; }
    notifyAttr(target, attrName) {
      if (!this.target || this.target !== target || !this.opts?.attributes) return;
      if (this.opts.attributeFilter && !this.opts.attributeFilter.includes(attrName)) return;
      this.cb([{ type: 'attributes', target, attributeName: attrName }]);
    }
    notifyAdd(parent, addedNodes) {
      if (!this.target || !this.opts?.childList) return;
      let cur = parent;
      let under = false;
      while (cur) {
        if (cur === this.target) { under = true; break; }
        cur = cur.parentNode;
      }
      if (!under) return;
      this.cb([{ type: 'childList', target: parent, addedNodes }]);
    }
  }

  const docEl = mkNode('html');
  for (const [k, v] of Object.entries({ 'data-ag-cs-style': '1', 'data-ag-cs-palette': 'obsidian', 'data-ag-cs-motion': 'standard', ...initialAttrs })) {
    docEl.setAttribute(k, v);
  }
  const head = mkNode('head');
  const body = mkNode('body');
  docEl.appendChild(head);
  docEl.appendChild(body);

  const docListeners = new Map();
  const winListeners = new Map();

  const doc = {
    documentElement: docEl,
    head,
    body,
    hidden: false,
    createElement: (t) => mkNode(t),
    getElementById: (id) => docEl.getElementById(id),
    querySelector: (sel) => docEl.querySelector(sel),
    querySelectorAll: (sel) => docEl.querySelectorAll(sel),
    addEventListener(ev, fn) { if (!docListeners.has(ev)) docListeners.set(ev, []); docListeners.get(ev).push(fn); },
    removeEventListener(ev, fn) {
      const arr = docListeners.get(ev);
      if (!arr) return;
      const idx = arr.indexOf(fn);
      if (idx >= 0) arr.splice(idx, 1);
    },
    emit(ev, payload) { for (const fn of [...(docListeners.get(ev) || [])]) fn(payload); },
  };

  const win = {
    document: doc,
    _rejectLinear: false,
    MutationObserver: MockMO,
    matchMedia: (q) => ({
      media: q,
      get matches() { return q.includes('prefers-reduced-motion') ? reducedMotion : false; },
      addEventListener(t, fn) { if (t === 'change') mediaListeners.add(fn); },
      removeEventListener(t, fn) { mediaListeners.delete(fn); },
    }),
    addEventListener(ev, fn) { if (!winListeners.has(ev)) winListeners.set(ev, []); winListeners.get(ev).push(fn); },
    removeEventListener(ev, fn) {
      const arr = winListeners.get(ev);
      if (!arr) return;
      const idx = arr.indexOf(fn);
      if (idx >= 0) arr.splice(idx, 1);
    },
    emit(ev, payload) { for (const fn of [...(winListeners.get(ev) || [])]) fn(payload); },
  };
  doc.defaultView = win;

  return {
    doc,
    win,
    docEl,
    head,
    body,
    mkNode,
    makeShadowRoot,
    anims,
    setReducedMotion(v) {
      reducedMotion = Boolean(v);
      for (const fn of [...mediaListeners]) fn({ matches: reducedMotion });
    },
    listenerCounts: () => ({
      win: [...winListeners.values()].reduce((s, a) => s + a.length, 0),
      doc: [...docListeners.values()].reduce((s, a) => s + a.length, 0),
      media: mediaListeners.size,
    }),
  };
}

test('1. Hygiene, Laws (0 BOM/LF/ASCII/0 innerHTML/0 rAF/0 :has/0 blur) & Ch32 budget', () => {
  const buf = fs.readFileSync(modPath);
  const src = buf.toString('utf8');
  assert.equal(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf, false, '0 UTF-8 BOM');
  assert.equal(buf.includes(0x0d), false, 'LF-only');
  assert.equal(/[^\x00-\x7F]/.test(src), false, '100% pure ASCII');
  assert.ok(buf.length <= 40960, `size ${buf.length} <= 40960 B`);
  assert.ok(src.split('\n').length <= 800, 'lines <= 800');
  assert.equal(/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(src), false, '0 innerHTML');
  assert.equal(/\b(?:requestAnimationFrame|setInterval)\b/.test(src), false, '0 idle rAF/setInterval');
  assert.equal(/:has\(/i.test(appleMotion.HOST_CSS + appleMotion.DOCK_CSS), false, '0 :has()');
  assert.equal(/\bblur\s*\(/i.test(appleMotion.HOST_CSS + appleMotion.DOCK_CSS), false, '0 blur()');
  assert.ok(appleMotion.HOST_CSS.includes('linear('), 'HOST_CSS includes SwiftUI linear() spring curve');
  assert.ok(appleMotion.DOCK_CSS.includes('linear('), 'DOCK_CSS includes SwiftUI linear() spring curve');
  assert.ok(appleMotion.HOST_CSS.includes('scale:0.962'), 'HOST_CSS uses standalone scale (not transform) on generic buttons');
  assert.ok(appleMotion.HOST_CSS.includes('translate var(--ap-s) var(--ap-sn)'), 'HOST_CSS animates Tailwind v4 translate on native Settings switch thumb');
  assert.ok(appleMotion.DOCK_CSS.includes('.prism-dock:not(.is-resizing)'), 'DOCK_CSS preserves Dock drag-resize instant response');
  assert.ok(appleMotion.DOCK_CSS.includes('width 210ms var(--ap-sm)!important'), 'DOCK_CSS uses smooth non-overshooting easing for Dock width');
  assert.ok(appleMotion.DOCK_CSS.includes('grid-template-rows 260ms var(--ap-sm)'), 'DOCK_CSS uses smooth non-overshooting easing for ws-subparams');
  assert.ok(appleMotion.DOCK_CSS.includes('.rail-btn svg{transition:scale'), 'DOCK_CSS springs rail icon SVG without distorting outer rail-btn box');
  assert.ok(appleMotion.DOCK_CSS.includes('width:17px'), 'DOCK_CSS uses inward width expansion for iOS switch thumb without track overflow');
  assert.equal(appleMotion.HOST_CSS.includes('translate:2px 0'), false, 'HOST_CSS must not clip/trap stacking context on virtualized/menu rows');

  const ch32 = cdp.findChannel('swissSuite');
  assert.ok(ch32.files.includes('src/runtime/swiss-apple-motion.js'), 'Ch32 registers swiss-apple-motion.js');
  const compiled = ch32.build({ ...cdp.DEFAULT_CONFIG, palette: 'obsidian' }, { noDiskCache: true });
  const bytes = Buffer.byteLength(compiled, 'utf8');
  assert.ok(bytes <= ch32.budgetBytes, `Ch32 compiled ${bytes} B must be <= ${ch32.budgetBytes} B`);
  assert.equal(ch32.build({ ...cdp.DEFAULT_CONFIG, palette: 'host' }, { noDiskCache: true }), '', 'Ch32 compiles to 0 B on host palette');
});

test('2. Size-adaptive Apple tactile spring rebound on pointer release, keyboard activation & fallback', () => {
  const env = makeEnv();
  const ctl = appleMotion.mountSwissAppleMotion({ doc: env.doc, win: env.win });
  assert.equal(ctl.getDebugState().styleMounted, true);

  const iconBtn = env.mkNode('button', { rect: { width: 32, height: 32 } });
  const medBtn = env.mkNode('button', { rect: { width: 120, height: 34 } });
  const wideRow = env.mkNode('button', { rect: { width: 260, height: 34 } });
  const hugeBox = env.mkNode('div', { attrs: { role: 'button' }, rect: { width: 700, height: 400 } });
  const disBtn = env.mkNode('button', { disabled: true, rect: { width: 80, height: 32 } });
  const textInp = env.mkNode('input', { type: 'text', rect: { width: 200, height: 32 } });
  env.body.appendChild(iconBtn);
  env.body.appendChild(medBtn);
  env.body.appendChild(wideRow);
  env.body.appendChild(hugeBox);
  env.body.appendChild(disBtn);
  env.body.appendChild(textInp);

  // Small icon -> 0.91
  env.win.emit('pointerdown', { button: 0, target: iconBtn, clientX: 20, clientY: 20 });
  env.win.emit('pointerup', { button: 0, target: iconBtn, clientX: 21, clientY: 21 });
  assert.equal(env.anims.length, 1);
  assert.equal(env.anims[0].frames[0].scale, '0.91');
  assert.equal(env.anims[0].opts.easing, appleMotion.SPRING_BOUNCY);

  // Medium button -> 0.955
  env.win.emit('pointerdown', { button: 0, target: medBtn, clientX: 50, clientY: 20 });
  env.win.emit('pointerup', { button: 0, target: medBtn, clientX: 50, clientY: 20 });
  assert.equal(env.anims[1].frames[0].scale, '0.955');

  // Wide row -> 0.982
  env.win.emit('pointerdown', { button: 0, target: wideRow, clientX: 50, clientY: 20 });
  env.win.emit('pointerup', { button: 0, target: wideRow, clientX: 50, clientY: 20 });
  assert.equal(env.anims[2].frames[0].scale, '0.982');

  // Drag > 18px cancels rebound
  env.win.emit('pointerdown', { button: 0, target: medBtn, clientX: 10, clientY: 10 });
  env.win.emit('pointerup', { button: 0, target: medBtn, clientX: 40, clientY: 10 });
  assert.equal(env.anims.length, 3);

  // Huge container, disabled button, text input skipped
  for (const skipEl of [hugeBox, disBtn, textInp]) {
    env.win.emit('pointerdown', { button: 0, target: skipEl, clientX: 10, clientY: 10 });
    env.win.emit('pointerup', { button: 0, target: skipEl, clientX: 10, clientY: 10 });
  }
  assert.equal(env.anims.length, 3);

  // Keyboard Enter triggers spring; repeat / modifier skipped
  env.win.emit('keydown', { key: 'Enter', target: medBtn });
  assert.equal(env.anims.length, 4);
  env.win.emit('keydown', { key: 'Enter', repeat: true, target: medBtn });
  env.win.emit('keydown', { key: 'Enter', ctrlKey: true, target: medBtn });
  assert.equal(env.anims.length, 4);

  // linear() rejection falls back cleanly to cubic-bezier
  env.win._rejectLinear = true;
  env.win.emit('keydown', { key: ' ', code: 'Space', target: iconBtn });
  assert.equal(env.anims.length, 5);
  assert.ok(env.anims[4].opts.easing.startsWith('cubic-bezier('));

  ctl.destroy();
});

test('3. Switch thumb squish, checkbox pop, segmented FLIP glide & <details> reveal', async () => {
  const env = makeEnv();
  const ctl = appleMotion.mountSwissAppleMotion({ doc: env.doc, win: env.win });

  const sw = env.mkNode('button', { attrs: { role: 'switch' } });
  const thumb = env.mkNode('span', { attrs: { 'data-slot': 'switch-thumb' } });
  sw.appendChild(thumb);
  const chk = env.mkNode('input', { type: 'checkbox', rect: { width: 18, height: 18 } });
  env.body.appendChild(sw);
  env.body.appendChild(chk);

  env.win.emit('click', { button: 0, target: sw });
  assert.equal(env.anims.length, 1);
  assert.equal(env.anims[0].node, sw);
  assert.equal(env.anims[0].frames[0].scale, '0.94');

  // Checkbox pointerup does not double-fire; click triggers 0.84 -> 1 bouncy pop
  env.win.emit('pointerdown', { button: 0, target: chk, clientX: 5, clientY: 5 });
  env.win.emit('pointerup', { button: 0, target: chk, clientX: 5, clientY: 5 });
  assert.equal(env.anims.length, 1);
  env.win.emit('click', { button: 0, target: chk });
  assert.equal(env.anims.length, 2);
  assert.equal(env.anims[1].frames[0].scale, '0.84');

  // Toggle-group & Settings sidebar: in-place damped spring (zero cross-slot translate flying glitch)
  const tg = env.mkNode('div', { attrs: { 'data-slot': 'toggle-group' } });
  const b1 = env.mkNode('button', { attrs: { 'data-pressed': '' }, rect: { left: 10, top: 10, width: 80, height: 30 } });
  const b2 = env.mkNode('button', { rect: { left: 100, top: 10, width: 80, height: 30 } });
  tg.appendChild(b1);
  tg.appendChild(b2);
  env.body.appendChild(tg);

  env.win.emit('click', { button: 0, target: b2 });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(env.anims.length, 3);
  assert.equal(env.anims[2].node, b2);
  assert.equal(env.anims[2].frames[0].translate, undefined, 'Toggle-group button must not translate across neighbors');
  assert.equal(env.anims[2].frames[0].scale, '0.96');

  const sSide = env.mkNode('div', { attrs: { 'data-testid': 'settings-sidebar' } });
  const nav1 = env.mkNode('button', { attrs: { 'data-testid': 'settings-nav-item-general', 'aria-current': 'page' }, rect: { left: 0, top: 0, width: 200, height: 34 } });
  const nav2 = env.mkNode('button', { attrs: { 'data-testid': 'settings-nav-item-models' }, rect: { left: 0, top: 40, width: 200, height: 34 } });
  sSide.appendChild(nav1);
  sSide.appendChild(nav2);
  env.body.appendChild(sSide);
  env.win.emit('click', { button: 0, target: nav2 });
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(env.anims.length, 4);
  assert.equal(env.anims[3].node, nav2);
  assert.equal(env.anims[3].frames[0].translate, undefined, 'Settings sidebar nav item must not slide over neighboring rows');
  assert.equal(env.anims[3].frames[0].scale, '0.982');

  // Native <details> open reveal
  const det = env.mkNode('details', { open: true });
  const sum = env.mkNode('summary');
  const content = env.mkNode('div');
  det.appendChild(sum);
  det.appendChild(content);
  env.body.appendChild(det);
  env.doc.emit('toggle', { target: det });
  assert.equal(env.anims.length, 5);
  assert.equal(env.anims[4].node, content);
  assert.equal(ctl.getDebugState().disclosureCount, 1);

  ctl.destroy();
});

test('4. Popover/Dialog entrance MutationObserver skips streaming viewport & deduplicates', () => {
  const env = makeEnv();
  const ctl = appleMotion.mountSwissAppleMotion({ doc: env.doc, win: env.win });

  // Streaming nodes inside autoscroll-viewport must NEVER trigger popover animation
  const vp = env.mkNode('div', { attrs: { 'data-testid': 'autoscroll-viewport' } });
  env.body.appendChild(vp);
  const streamFakeMenu = env.mkNode('div', { attrs: { role: 'menu' } });
  vp.appendChild(streamFakeMenu);
  assert.equal(env.anims.length, 0);

  // Real menu popover animates once
  const menu = env.mkNode('div', { attrs: { role: 'menu' }, rect: { width: 220, height: 180 } });
  env.body.appendChild(menu);
  assert.equal(env.anims.length, 1);
  assert.equal(env.anims[0].frames[0].scale, '0.94');
  assert.equal(ctl.getDebugState().lastKind, 'popover');

  // Re-appending same node does not double-animate (WeakSet dedup)
  env.body.appendChild(menu);
  assert.equal(env.anims.length, 1);

  // Full Settings modal shell is skipped to preserve position:fixed portals & avoid double-bounce
  const settingsShell = env.mkNode('div', { className: 'settings-modal-container', attrs: { role: 'dialog' }, rect: { width: 820, height: 600 } });
  const nestedDlg = env.mkNode('div', { attrs: { role: 'dialog' }, rect: { width: 520, height: 380 } });
  settingsShell.appendChild(nestedDlg);
  env.body.appendChild(settingsShell);
  assert.equal(env.anims.length, 1, 'settings-modal-container and its nested dialog subtree must not be animated by popIn on mount');

  // Studio Rail must NOT run layout-reflow width/padding transitions (GPU morph handled in swiss-studio-bar.js)
  assert.equal(appleMotion.HOST_CSS.includes('.ag-sb{transition:width'), false);
  assert.ok(appleMotion.HOST_CSS.includes('.ag-sb{transition:border-color'));
  // Right-side Prism Dock close transform completes inside dock-shell 220ms hide timer & opens via @starting-style glide
  assert.ok(appleMotion.DOCK_CSS.includes('transition:transform 210ms var(--ap-sm),translate 240ms var(--ap-sm),opacity 180ms var(--ap-sm)'));
  assert.ok(appleMotion.DOCK_CSS.includes('@starting-style{'));
  // Studio Rail right-anchored flyout card slides horizontally from right edge instead of jumping upward
  const sbCard = env.mkNode('div', { className: 'ag-sb-c', attrs: { role: 'dialog' }, rect: { width: 420, height: 320 } });
  env.body.appendChild(sbCard);
  assert.equal(env.anims.length, 2);
  assert.equal(env.anims[1].frames[0].translate, '12px 0');
  assert.equal(env.anims[1].opts.easing, appleMotion.SPRING_SMOOTH);

  // Base UI Select/Menu portals (.animate-slideIn / [data-select-popup] / [data-base-ui-portal]) own their transition and must NOT be double-animated by popIn or ag-cs-lens-in
  assert.ok(appleMotion.HOST_CSS.includes(':is(.agy-overlay.animate-slideIn,[data-select-popup]){animation:none!important}'));
  const portal = env.mkNode('div', { attrs: { 'data-base-ui-portal': '' }, rect: { width: 1700, height: 0 } });
  const selectPopup = env.mkNode('div', { className: 'agy-overlay animate-slideIn', attrs: { 'data-select-popup': '', 'data-starting-style': '' }, rect: { width: 186, height: 243 } });
  const innerListbox = env.mkNode('div', { attrs: { role: 'listbox' }, rect: { width: 168, height: 232 } });
  selectPopup.appendChild(innerListbox);
  portal.appendChild(selectPopup);
  env.body.appendChild(portal);
  assert.equal(env.anims.length, 2, 'Base UI select popup and inner [role="listbox"] must not receive competing popIn WAAPI spring');

  // Dropdown/Select triggers (.agy-select-trigger / combobox / aria-haspopup=listbox|menu) must not run WAAPI bouncy rebound; html carries data-no-press-spring while mounted
  assert.equal(env.docEl.getAttribute('data-no-press-spring'), '1', 'Mounted Swiss motion suppresses upstream motion-engine 504ms duplicate btn-press spring');
  const selectTrig = env.mkNode('button', { className: 'agy-select-trigger', attrs: { role: 'combobox', 'aria-haspopup': 'listbox' }, rect: { width: 140, height: 30 } });
  env.body.appendChild(selectTrig);
  env.win.emit('pointerdown', { button: 0, target: selectTrig, clientX: 20, clientY: 15 });
  env.win.emit('pointerup', { button: 0, target: selectTrig, clientX: 20, clientY: 15 });
  env.win.emit('keydown', { key: 'Enter', target: selectTrig });
  assert.equal(env.anims.length, 2, 'Select combobox trigger must not fire WAAPI bouncy spring on open');

  // Compact dialog sheet uses smooth spring
  const dlg = env.mkNode('div', { className: 'agy-dialog', rect: { width: 520, height: 380 } });
  env.body.appendChild(dlg);
  assert.equal(env.anims.length, 3);
  assert.equal(env.anims[2].frames[0].scale, '0.96');
  assert.equal(env.anims[2].opts.easing, appleMotion.SPRING_SMOOTH);
  assert.equal(ctl.getDebugState().lastKind, 'dialog');

  ctl.destroy();
  assert.equal(env.docEl.getAttribute('data-no-press-spring'), null, 'destroy removes data-no-press-spring from documentElement');
});

test('5. Prism Dock Shadow DOM hooking, motion/reduced-motion/host gates & clean teardown', () => {
  const env = makeEnv();
  const ctl = appleMotion.mountSwissAppleMotion({ doc: env.doc, win: env.win });
  assert.equal(ctl.getDebugState().dockHooked, false);

  // Late-mounted Prism Dock host triggers Shadow DOM style + spring listener attach
  const dockHost = env.mkNode('div', { attrs: { 'data-testid': 'ag-prism-dock-host' } });
  const sr = env.makeShadowRoot(dockHost);
  const dockBtn = env.mkNode('button', { className: 'head-btn', rect: { width: 26, height: 26 } });
  const railBtn = env.mkNode('button', { className: 'rail-btn', rect: { width: 48, height: 44 } });
  const segBtn = env.mkNode('button', { className: 'seg-btn', rect: { width: 80, height: 28 } });
  const subtabBtn = env.mkNode('button', { className: 'dock-subtab-btn', rect: { width: 90, height: 34 } });
  const foldSum = env.mkNode('summary', { className: 'prism-fold-summary', rect: { width: 340, height: 40 } });
  sr.appendChild(dockBtn);
  sr.appendChild(railBtn);
  sr.appendChild(segBtn);
  sr.appendChild(subtabBtn);
  sr.appendChild(foldSum);
  env.body.appendChild(dockHost);

  assert.equal(ctl.getDebugState().dockHooked, true);
  assert.equal(ctl.getDebugState().dockStyleMounted, true);

  // Regular Dock button springs cleanly; FLIP-owned Dock controls never scale outer box
  sr.emit('pointerdown', { button: 0, target: dockBtn, clientX: 12, clientY: 12 });
  sr.emit('pointerup', { button: 0, target: dockBtn, clientX: 12, clientY: 12 });
  assert.equal(env.anims.length, 1);
  assert.equal(env.anims[0].node, dockBtn);
  for (const flipEl of [railBtn, segBtn, subtabBtn, foldSum]) {
    sr.emit('pointerdown', { button: 0, target: flipEl, clientX: 12, clientY: 12 });
    sr.emit('pointerup', { button: 0, target: flipEl, clientX: 12, clientY: 12 });
  }
  assert.equal(env.anims.length, 1, 'Dock FLIP-managed rail/seg/subtab/fold-summary must skip outer-box WAAPI scale');

  // battery-saving="1" removes Dock style and blocks springs
  env.docEl.setAttribute('data-ag-cs-battery-saving', '1');
  assert.equal(ctl.getDebugState().mode, 'off');
  assert.equal(ctl.getDebugState().dockStyleMounted, false);
  sr.emit('keydown', { key: 'Enter', target: dockBtn });
  assert.equal(env.anims.length, 1);

  // Restoring battery-saving re-mounts Dock style
  env.docEl.removeAttribute('data-ag-cs-battery-saving');
  assert.equal(ctl.getDebugState().dockStyleMounted, true);

  // prefers-reduced-motion blocks AND syncs Dock style removal unless ignore-rm=1
  env.setReducedMotion(true);
  assert.equal(ctl.getDebugState().mode, 'off');
  assert.equal(ctl.getDebugState().dockStyleMounted, false);
  env.docEl.setAttribute('data-ag-cs-ignore-rm', '1');
  assert.equal(ctl.getDebugState().mode, 'full');
  assert.equal(ctl.getDebugState().dockStyleMounted, true);
  env.docEl.removeAttribute('data-ag-cs-ignore-rm');
  env.setReducedMotion(false);
  assert.equal(ctl.getDebugState().dockStyleMounted, true);

  // performanceMode="performance" disables motion & removes Dock style
  env.docEl.setAttribute('data-ag-cs-perf-mode', 'performance');
  assert.equal(ctl.getDebugState().mode, 'off');
  assert.equal(ctl.getDebugState().dockStyleMounted, false);
  env.docEl.removeAttribute('data-ag-cs-perf-mode');
  assert.equal(ctl.getDebugState().dockStyleMounted, true);

  // palette="host" yields completely (removes both host & Dock styles and data-no-press-spring)
  env.docEl.setAttribute('data-ag-cs-palette', 'host');
  assert.equal(ctl.getDebugState().styleMounted, false);
  assert.equal(ctl.getDebugState().dockStyleMounted, false);
  assert.equal(ctl.getDebugState().dockHooked, false);
  assert.equal(env.docEl.getAttribute('data-no-press-spring'), null);

  // Switching back restores everything
  env.docEl.setAttribute('data-ag-cs-palette', 'obsidian');
  assert.equal(ctl.getDebugState().styleMounted, true);
  assert.equal(ctl.getDebugState().dockStyleMounted, true);
  assert.equal(env.docEl.getAttribute('data-no-press-spring'), '1');

  // destroy() removes styles, listeners & observers cleanly
  ctl.destroy();
  assert.equal(env.doc.getElementById(appleMotion.STYLE_ID), null);
  assert.equal(sr.getElementById(appleMotion.DOCK_STYLE_ID), null);
  const lc = env.listenerCounts();
  assert.equal(lc.win, 0);
  assert.equal(lc.doc, 0);
  assert.equal(lc.media, 0);
});

test('6. Ch32 SWISS_SUITE_REMOVE_EXPRESSION cleans up __agPrismSwissAppleMotion and both styles', () => {
  const env = makeEnv();
  const dockHost = env.mkNode('div', { attrs: { 'data-testid': 'ag-prism-dock-host' } });
  const sr = env.makeShadowRoot(dockHost);
  env.body.appendChild(dockHost);

  const ctl = appleMotion.mountSwissAppleMotion({ doc: env.doc, win: env.win });
  assert.ok(env.doc.getElementById(appleMotion.STYLE_ID));
  assert.ok(sr.getElementById(appleMotion.DOCK_STYLE_ID));

  const ch32 = cdp.findChannel('swissSuite');
  const sb = {
    window: env.win,
    globalThis: null,
    document: env.doc,
  };
  sb.globalThis = sb;
  env.win.__agPrismSwissAppleMotion = appleMotion;
  sb.__agPrismSwissAppleMotion = appleMotion;

  const res = vm.runInNewContext(cdp.SWISS_SUITE_REMOVE_EXPRESSION, sb);
  assert.equal(res.ok, true);
  assert.equal(env.doc.getElementById(appleMotion.STYLE_ID), null);
  assert.equal(sr.getElementById(appleMotion.DOCK_STYLE_ID), null);
  assert.equal(env.win.__agPrismSwissAppleMotion, undefined);
  assert.equal(ctl.getDebugState().destroyed, true);
});

test('7. Round 1 regressions: skip swiss-drawer/.dock-rail, Space on <a>, contenteditable, viewport backdrops & non-Shadow fallback dedup', () => {
  const env = makeEnv();
  env.win.innerWidth = 1280;
  env.win.innerHeight = 720;
  const ctl = appleMotion.mountSwissAppleMotion({ doc: env.doc, win: env.win });

  // details.swiss-drawer skipped (dock-specimen owns choreography)
  const swDet = env.mkNode('details', { className: 'prism-fold swiss-drawer', open: true });
  swDet.appendChild(env.mkNode('summary'));
  swDet.appendChild(env.mkNode('div'));
  env.body.appendChild(swDet);
  env.doc.emit('toggle', { target: swDet });
  assert.equal(env.anims.length, 0);

  // Space on <a href> skipped, Enter activates
  const link = env.mkNode('a', { attrs: { href: 'https://example.com' }, rect: { width: 100, height: 24 } });
  env.body.appendChild(link);
  env.win.emit('keydown', { key: ' ', code: 'Space', target: link });
  assert.equal(env.anims.length, 0);
  env.win.emit('keydown', { key: 'Enter', target: link });
  assert.equal(env.anims.length, 1);

  // isContentEditable skipped
  const ce = env.mkNode('div', { attrs: { role: 'button' }, rect: { width: 120, height: 32 } });
  ce.isContentEditable = true;
  env.body.appendChild(ce);
  env.win.emit('keydown', { key: 'Enter', target: ce });
  assert.equal(env.anims.length, 1);

  // Full-viewport backdrop on 1280x720 skipped
  const backdrop = env.mkNode('div', { attrs: { role: 'dialog' }, rect: { width: 1280, height: 720 } });
  env.body.appendChild(backdrop);
  assert.equal(env.anims.length, 1);

  // Non-ShadowRoot Dock fallback never double-fires on win+host
  const lightDock = env.mkNode('div', { attrs: { 'data-testid': 'ag-prism-dock-host' } });
  const btn = env.mkNode('button', { rect: { width: 40, height: 40 } });
  lightDock.appendChild(btn);
  env.body.appendChild(lightDock);
  const keyEv = { key: 'Enter', target: btn };
  env.win.emit('keydown', keyEv);
  lightDock.emit('keydown', keyEv);
  assert.equal(env.anims.length, 2);

  // Round 2 regressions: right-button pointerup ignored; Dock mounted while hidden hooks on visibilitychange
  const medBtn = env.mkNode('button', { rect: { width: 100, height: 32 } });
  env.body.appendChild(medBtn);
  env.win.emit('pointerdown', { button: 0, target: medBtn, clientX: 10, clientY: 10 });
  env.win.emit('pointerup', { button: 2, target: medBtn, clientX: 10, clientY: 10 });
  assert.equal(env.anims.length, 2, 'Right-button pointerup must not trigger or cancel primary press');
  env.win.emit('pointerup', { button: 0, target: medBtn, clientX: 10, clientY: 10 });
  assert.equal(env.anims.length, 3);

  // Switch pointerdown + pointerup + click produces strictly 1 animation (0 double-restart)
  const swOnly = env.mkNode('button', { attrs: { role: 'switch' }, rect: { width: 34, height: 18 } });
  env.body.appendChild(swOnly);
  env.win.emit('pointerdown', { button: 0, target: swOnly, clientX: 5, clientY: 5 });
  env.win.emit('pointerup', { button: 0, target: swOnly, clientX: 5, clientY: 5 });
  env.win.emit('click', { button: 0, target: swOnly });
  assert.equal(env.anims.length, 4, 'Switch activation must produce strictly 1 WAAPI spring');

  // Dock mounted while document.hidden=true hooks cleanly once visibility returns
  lightDock.remove();
  ctl.sync();
  assert.equal(ctl.getDebugState().dockHooked, false);
  env.doc.hidden = true;
  const hiddenDock = env.mkNode('div', { attrs: { 'data-testid': 'ag-prism-dock-host' } });
  env.makeShadowRoot(hiddenDock);
  env.body.appendChild(hiddenDock);
  assert.equal(ctl.getDebugState().dockHooked, false);
  env.doc.hidden = false;
  env.doc.emit('visibilitychange', {});
  assert.equal(ctl.getDebugState().dockHooked, true);
  assert.equal(ctl.getDebugState().dockStyleMounted, true);

  // Independent spring-feel control: snappy -> smooth -> bouncy -> off (+ Dock host sync)
  assert.equal(ctl.getDebugState().feel, 'snappy');
  assert.equal(hiddenDock.getAttribute('data-swiss-spring-feel'), 'snappy');
  env.docEl.setAttribute('data-ag-swiss-spring-feel', 'smooth');
  ctl.sync();
  assert.equal(ctl.getDebugState().feel, 'smooth');
  assert.equal(ctl.getDebugState().mode, 'subtle');
  assert.equal(hiddenDock.getAttribute('data-swiss-spring-feel'), 'smooth');
  env.docEl.setAttribute('data-ag-swiss-spring-feel', 'bouncy');
  ctl.sync();
  assert.equal(ctl.getDebugState().feel, 'bouncy');
  assert.equal(ctl.getDebugState().mode, 'bouncy');
  assert.equal(hiddenDock.getAttribute('data-swiss-spring-feel'), 'bouncy');
  env.docEl.setAttribute('data-ag-swiss-spring-feel', 'off');
  ctl.sync();
  assert.equal(ctl.getDebugState().mode, 'off');
  assert.equal(ctl.getDebugState().dockStyleMounted, false, 'spring-feel=off removes Dock spring CSS');

  ctl.destroy();
  assert.equal(hiddenDock.getAttribute('data-swiss-spring-feel'), null, 'destroy removes data-swiss-spring-feel from Dock host');
});
