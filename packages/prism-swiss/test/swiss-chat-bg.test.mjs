// Added 2026-12-21: Unit & lifecycle tests for Swiss solid-color kinetic squares chat background.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const chatBg = require(path.join(ROOT, 'src', 'runtime', 'swiss-chat-bg.js'));

function makeBgEnv(initialAttrs = {}) {
  const mkNode = (tag) => {
    const attrs = new Map();
    const listeners = new Map();
    const calls = { fills: [], strokes: [], clears: 0 };
    const ctx2d = {
      globalAlpha: 1,
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      setTransform() {},
      clearRect() { calls.clears += 1; },
      fillRect(x, y, w, h) {
        calls.fills.push({ x, y, w, h, alpha: ctx2d.globalAlpha, fill: ctx2d.fillStyle });
      },
      strokeRect(x, y, w, h) {
        calls.strokes.push({ x, y, w, h, alpha: ctx2d.globalAlpha, stroke: ctx2d.strokeStyle });
      },
    };
    const node = {
      tagName: String(tag).toUpperCase(),
      children: [],
      parentNode: null,
      get parentElement() { return node.parentNode; },
      get firstChild() { return node.children[0] || null; },
      get isConnected() {
        let cur = node;
        while (cur) {
          if (cur === doc.documentElement) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      clientWidth: 800,
      clientHeight: 600,
      width: 0,
      height: 0,
      textContent: '',
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      get className() { return attrs.get('class') || ''; },
      set className(v) { attrs.set('class', String(v)); },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      appendChild(c) { c.parentNode = node; node.children.push(c); return c; },
      insertBefore(c, ref) {
        c.parentNode = node;
        const i = node.children.indexOf(ref);
        if (i >= 0) node.children.splice(i, 0, c);
        else node.children.push(c);
        return c;
      },
      remove() {
        if (!node.parentNode) return;
        const i = node.parentNode.children.indexOf(node);
        if (i >= 0) node.parentNode.children.splice(i, 1);
        node.parentNode = null;
      },
      getContext(kind) { return kind === '2d' ? ctx2d : null; },
      getBoundingClientRect() { return { left: 100, top: 40, width: 800, height: 600 }; },
      addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
      removeEventListener(ev, fn) {
        const arr = listeners.get(ev);
        if (!arr) return;
        const idx = arr.indexOf(fn);
        if (idx >= 0) arr.splice(idx, 1);
      },
      emit(ev, payload) { for (const fn of [...(listeners.get(ev) || [])]) fn(payload); },
      _calls: calls,
      _listeners: listeners,
    };
    return node;
  };

  const html = mkNode('html');
  const head = mkNode('head');
  const body = mkNode('body');
  html.appendChild(head);
  html.appendChild(body);
  for (const [k, v] of Object.entries(initialAttrs)) html.setAttribute(k, v);

  const stage = mkNode('div');
  stage.id = 'chat-stage';
  const conv = mkNode('div');
  conv.setAttribute('data-testid', 'conversation-view');
  stage.appendChild(conv);
  body.appendChild(stage);

  let nowMs = 1000;
  let rafSeq = 0;
  const rafQueue = new Map();
  let reducedMotion = false;
  const winListeners = new Map();
  const docListeners = new Map();

  const walkFind = (root, pred) => {
    const out = [];
    const stack = [root];
    while (stack.length) {
      const cur = stack.shift();
      if (pred(cur)) out.push(cur);
      for (const c of cur.children) stack.push(c);
    }
    return out;
  };

  const doc = {
    documentElement: html,
    head,
    body,
    hidden: false,
    createElement: (t) => mkNode(t),
    getElementById: (id) => walkFind(html, (n) => n.id === id)[0] || null,
    querySelector: (sel) => {
      if (sel === '[data-testid="conversation-view"]') {
        return walkFind(body, (n) => n.getAttribute('data-testid') === 'conversation-view')[0] || null;
      }
      if (sel === '.agy-home') {
        return walkFind(body, (n) => (n.className || '').split(/\s+/).includes('agy-home'))[0] || null;
      }
      return null;
    },
    querySelectorAll: (sel) => {
      if (sel.startsWith('.')) {
        const cls = sel.slice(1);
        return walkFind(html, (n) => (n.className || '').split(/\s+/).includes(cls));
      }
      return [];
    },
    addEventListener(ev, fn) { if (!docListeners.has(ev)) docListeners.set(ev, []); docListeners.get(ev).push(fn); },
    removeEventListener(ev, fn) {
      const arr = docListeners.get(ev);
      if (!arr) return;
      const idx = arr.indexOf(fn);
      if (idx >= 0) arr.splice(idx, 1);
    },
    emit(ev, payload) { for (const fn of [...(docListeners.get(ev) || [])]) fn(payload); },
  };

  let moCallback = null;
  const moObserved = [];
  const win = {
    document: doc,
    devicePixelRatio: 2,
    performance: { now: () => nowMs },
    requestAnimationFrame(fn) {
      const id = ++rafSeq;
      rafQueue.set(id, fn);
      return id;
    },
    cancelAnimationFrame(id) { rafQueue.delete(id); },
    matchMedia: () => ({ matches: reducedMotion }),
    ResizeObserver: class { observe() {} disconnect() {} },
    MutationObserver: class {
      constructor(cb) { moCallback = cb; }
      observe(target, opts) { moObserved.push({ target, opts }); }
      disconnect() {}
    },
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

  const stepFrame = (deltaMs = 80) => {
    nowMs += deltaMs;
    const entries = [...rafQueue.entries()];
    rafQueue.clear();
    for (const [, fn] of entries) fn(nowMs);
  };

  const getCanvasCalls = () => {
    const host = stage.children.find((c) => c.className === chatBg.HOST_CLASS);
    const canvas = host?.children?.[0];
    return canvas?._calls || { fills: [], strokes: [], clears: 0 };
  };

  return {
    doc,
    win,
    html,
    head,
    body,
    stage,
    conv,
    mkNode,
    rafQueue,
    stepFrame,
    getCanvasCalls,
    setReducedMotion: (v) => { reducedMotion = !!v; },
    triggerAttrMutation: () => moCallback?.(),
    moObserved,
    advanceClock: (ms) => { nowMs += ms; },
  };
}

test('1. Mounts Swiss squares behind conversation-view, stays <= 0.26 alpha across all themes, and reacts to hover + idle motion', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src', 'runtime', 'swiss-chat-bg.js'), 'utf8');
  assert.equal(/innerHTML|backdrop-filter|\[data-ag-cs-theme="light"\]/.test(src), false, 'Zero innerHTML / backdrop-filter / light selector literal');

  const env = makeBgEnv({
    'data-ag-cs-palette': 'obsidian',
    'data-ag-cs-theme': 'dark',
    'data-ag-cs-ambient': '0.7',
    'data-ag-cs-dark-aura': 'balanced',
    'data-ag-cs-dark-aura-style': 'prism',
  });

  const ctl = chatBg.mountSwissChatBg({ doc: env.doc, win: env.win });
  assert.ok(ctl);
  const st0 = ctl.getDebugState();
  assert.equal(st0.mounted, true);
  assert.equal(st0.activeRaf, 1);
  assert.equal(st0.theme, 'dark');
  assert.equal(env.stage.getAttribute('data-ag-sbg'), '1');
  assert.equal(env.stage.firstChild.className, chatBg.HOST_CLASS);
  assert.equal(env.stage.firstChild.getAttribute('aria-hidden'), 'true');
  const styleEl = env.doc.getElementById(chatBg.STYLE_ID);
  assert.ok(styleEl && styleEl.textContent.includes('pointer-events:none') && styleEl.textContent.includes('z-index:0'));

  // Initial idle draw produces restrained low-opacity squares (<= 0.26)
  const calls = env.getCanvasCalls();
  assert.ok(calls.fills.length > 0, 'Must draw idle Swiss squares immediately');
  for (const f of calls.fills) {
    assert.ok(f.alpha <= 0.2601, `Idle square alpha ${f.alpha} must stay <= 0.26 for readability`);
  }

  // Pointer hover activates smooth hover motion + architectural 1px stroke
  calls.fills.length = 0;
  calls.strokes.length = 0;
  env.win.emit('pointermove', { clientX: 320, clientY: 220 });
  for (let i = 0; i < 6; i++) env.stepFrame(25);
  assert.ok(ctl.getDebugState().hot > 0.4, `Expected hot > 0.4 during hover, got ${ctl.getDebugState().hot}`);
  assert.ok(calls.strokes.length > 0, 'Hovered primary square must draw 1px accent frame');
  for (const f of calls.fills) assert.ok(f.alpha <= 0.2601, 'Hover fill alpha must remain <= 0.26');

  // Resting pointer inside keeps soft persistent hover (~0.58)
  for (let i = 0; i < 40; i++) env.stepFrame(100);
  const settledHot = ctl.getDebugState().hot;
  assert.ok(settledHot >= 0.55 && settledHot <= 0.62, `Expected soft resting hover ~0.58, got ${settledHot}`);

  // Pointer leave fades hover cleanly back to 0
  env.html.emit('pointerleave', {});
  for (let i = 0; i < 80; i++) env.stepFrame(80);
  assert.equal(ctl.getDebugState().hot, 0);

  // Switch themes: dark warm -> light crystal (宣纸) -> light alabaster (宋瓷) + accent cobalt + neon style
  for (const [attrs, expectTheme, expectStyle] of [
    [{ 'data-ag-cs-palette': 'warm', 'data-ag-cs-theme': 'dark', 'data-ag-cs-accent': 'cobalt', 'data-ag-cs-dark-aura-style': 'neon' }, 'dark', 'neon'],
    [{ 'data-ag-cs-palette': 'obsidian', 'data-ag-cs-theme': 'light', 'data-ag-cs-light-preset': 'crystal', 'data-ag-cs-ambient': '1', 'data-ag-cs-dark-aura': 'vivid' }, 'light', 'neon'],
    [{ 'data-ag-cs-theme': 'light', 'data-ag-cs-light-preset': 'alabaster', 'data-ag-cs-dark-aura-style': 'prism', 'data-ag-cs-accent': 'mono' }, 'light', 'prism'],
  ]) {
    for (const [k, v] of Object.entries(attrs)) env.html.setAttribute(k, v);
    calls.fills.length = 0;
    env.triggerAttrMutation();
    const st = ctl.getDebugState();
    assert.equal(st.theme, expectTheme);
    assert.equal(st.style, expectStyle);
    assert.ok(calls.fills.length > 0);
    for (const f of calls.fills) assert.ok(f.alpha <= 0.2601, `Theme ${expectTheme} alpha ${f.alpha} > 0.26`);
  }

  // SPA conversation container swap resets hover state (no ghost hover on new chat)
  env.win.emit('pointermove', { clientX: 250, clientY: 180 });
  env.stepFrame(30);
  assert.ok(ctl.getDebugState().hot > 0);
  const stage2 = env.mkNode('div');
  const conv2 = env.mkNode('div');
  conv2.setAttribute('data-testid', 'conversation-view');
  stage2.appendChild(conv2);
  env.stage.remove();
  env.body.appendChild(stage2);
  ctl.sync();
  assert.equal(ctl.getDebugState().hot, 0, 'SPA swap must reset hover state to avoid ghost hover');
  assert.equal(stage2.getAttribute('data-ag-sbg'), '1');

  // SPA navigation to Home screen (.agy-home) mounts same Swiss background using non-div host (avoids .agy-home>div layout rules)
  const home = env.mkNode('div');
  home.className = 'agy-home';
  const homeBody = env.mkNode('div');
  home.appendChild(homeBody);
  stage2.remove();
  env.body.appendChild(home);
  ctl.sync();
  assert.equal(ctl.getDebugState().mounted, true);
  assert.equal(home.getAttribute('data-ag-sbg'), '1');
  assert.equal(home.firstChild.className, chatBg.HOST_CLASS);
  assert.equal(home.firstChild.tagName, 'SECTION', 'Host must be non-div/non-aside block element so .agy-home>div & aside rules never capture it');
  assert.equal(stage2.getAttribute('data-ag-sbg'), null);

  ctl.destroy();
  assert.equal(ctl.getDebugState().destroyed, true);
  assert.equal(env.doc.getElementById(chatBg.STYLE_ID), null);
  assert.equal(home.getAttribute('data-ag-sbg'), null);
  assert.equal(env.rafQueue.size, 0);
});

test('2. Strict 0-rAF sleep on hidden, win-blur, motion=off, reduced-motion, ambient=0, and palette=host', () => {
  const env = makeBgEnv({
    'data-ag-cs-palette': 'obsidian',
    'data-ag-cs-theme': 'dark',
    'data-ag-cs-ambient': '0.7',
  });
  const ctl = chatBg.mountSwissChatBg({ doc: env.doc, win: env.win });
  assert.equal(ctl.getDebugState().activeRaf, 1);

  // Hidden tab -> 0 rAF
  env.doc.hidden = true;
  env.doc.emit('visibilitychange', {});
  assert.equal(ctl.getDebugState().activeRaf, 0);
  assert.equal(env.rafQueue.size, 0);

  // Restore visible -> resumes rAF
  env.doc.hidden = false;
  env.doc.emit('visibilitychange', {});
  assert.equal(ctl.getDebugState().activeRaf, 1);

  // Window blur -> 0 rAF
  env.html.setAttribute('data-ag-cs-win-blur', '1');
  ctl.sync();
  assert.equal(ctl.getDebugState().activeRaf, 0);
  env.html.removeAttribute('data-ag-cs-win-blur');
  ctl.sync();
  assert.equal(ctl.getDebugState().activeRaf, 1);

  // Reduced motion -> static canvas (mounted, 0 rAF), overridden by ignore-rm=1
  env.setReducedMotion(true);
  ctl.sync();
  assert.equal(ctl.getDebugState().mounted, true);
  assert.equal(ctl.getDebugState().reduced, true);
  assert.equal(ctl.getDebugState().activeRaf, 0);
  env.html.setAttribute('data-ag-cs-ignore-rm', '1');
  ctl.sync();
  assert.equal(ctl.getDebugState().reduced, false);
  assert.equal(ctl.getDebugState().activeRaf, 1);
  env.setReducedMotion(false);
  env.html.removeAttribute('data-ag-cs-ignore-rm');

  // Ambient = 0 -> cleanly unmounts DOM & style with 0 rAF
  env.html.setAttribute('data-ag-cs-ambient', '0');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().off, true);
  assert.equal(ctl.getDebugState().mounted, false);
  assert.equal(ctl.getDebugState().activeRaf, 0);
  assert.equal(env.doc.getElementById(chatBg.STYLE_ID), null);

  // Re-enable ambient=0.7 then switch palette=host -> cleanly unmounts
  env.html.setAttribute('data-ag-cs-ambient', '0.7');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, true);
  env.html.setAttribute('data-ag-cs-palette', 'host');
  ctl.sync();
  assert.equal(ctl.getDebugState().off, true);
  assert.equal(ctl.getDebugState().mounted, false);
  assert.equal(env.rafQueue.size, 0);

  // Accent tone dynamically syncs --s-accent-line / --s-accent-text even when ambient=0, and clears on follow or host
  env.html.setAttribute('data-ag-cs-palette', 'obsidian');
  env.html.setAttribute('data-ag-cs-theme', 'dark');
  env.html.setAttribute('data-ag-cs-ambient', '0');
  env.html.setAttribute('data-ag-cs-accent', 'iris');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, false);
  const irisCss = env.doc.getElementById(chatBg.STYLE_ID)?.textContent || '';
  assert.ok(irisCss.includes('--s-accent-line:#9F8EC4!important') && irisCss.includes('--s-accent-text:#9F8EC4!important'));
  env.html.setAttribute('data-ag-cs-theme', 'light');
  env.html.setAttribute('data-ag-cs-accent', 'cobalt');
  env.triggerAttrMutation();
  const cobaltCss = env.doc.getElementById(chatBg.STYLE_ID)?.textContent || '';
  assert.ok(cobaltCss.includes('--s-accent-line:#35566B!important'));
  env.html.setAttribute('data-ag-cs-accent', 'follow');
  env.triggerAttrMutation();
  assert.equal(env.doc.getElementById(chatBg.STYLE_ID), null, 'follow + ambient=0 removes style cleanly');

  chatBg.dispose(env.doc, env.win);
  assert.equal(env.doc.getElementById(chatBg.STYLE_ID), null);
});

test('3. Yields on homeLayout=off, wallpaper=on, browser-hole, collapsed pane (<24px); Home beats coexisting conversation-view; dispose cleans data-ag-sbg', () => {
  const env = makeBgEnv({
    'data-ag-cs-palette': 'obsidian',
    'data-ag-cs-theme': 'dark',
    'data-ag-cs-ambient': '0.7',
  });
  const home = env.mkNode('div');
  home.className = 'agy-home';
  env.body.appendChild(home);
  const ctl = chatBg.mountSwissChatBg({ doc: env.doc, win: env.win });
  // Home beats coexisting conversation-view
  assert.equal(home.getAttribute('data-ag-sbg'), '1');
  assert.equal(env.stage.getAttribute('data-ag-sbg'), null);

  // homeLayout=off detaches from .agy-home (falls back to conversation-view)
  env.html.setAttribute('data-ag-cs-home', 'off');
  env.triggerAttrMutation();
  assert.equal(home.getAttribute('data-ag-sbg'), null);
  assert.equal(env.stage.getAttribute('data-ag-sbg'), '1');

  // Wallpaper=on (external / unknown) yields with 0 rAF, while builtin Swiss wallpaper keeps Swiss kinetic squares active
  env.html.setAttribute('data-ag-prism-wallpaper', 'on');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, false);
  assert.equal(ctl.getDebugState().activeRaf, 0);
  env.win.__agPrismWallpaper = { getState: () => ({ activeSlot: { source: { kind: 'builtin', builtinId: 'obsidian-caustics' } } }) };
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, true, 'Builtin wallpaper must NOT kill Swiss kinetic squares');
  assert.equal(ctl.getDebugState().activeRaf, 1);
  env.win.__agPrismWallpaper = { getState: () => ({ activeSlot: { source: { kind: 'custom' } } }) };
  env.win.emit('ag-prism-wp-vars-updated', {});
  assert.equal(ctl.getDebugState().mounted, false, 'Custom image/video wallpaper must yield immediately on ag-prism-wp-vars-updated');
  delete env.win.__agPrismWallpaper;
  env.html.removeAttribute('data-ag-prism-wallpaper');
  env.html.setAttribute('data-has-browser-hole', 'true');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, false);
  env.html.removeAttribute('data-has-browser-hole');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, true);

  // Body drawer browser-hole attribute is observed and yields with 0 rAF
  assert.ok(env.moObserved.some((o) => o.target === env.body && o.opts?.attributeFilter?.includes('data-has-drawer-browser-hole')));
  env.body.setAttribute('data-has-drawer-browser-hole', 'true');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, false);
  assert.equal(ctl.getDebugState().activeRaf, 0);
  env.body.removeAttribute('data-has-drawer-browser-hole');
  env.triggerAttrMutation();
  assert.equal(ctl.getDebugState().mounted, true);

  // Collapsed pane (<24px) stops rAF and pointermove across collapsed strip must NOT restart rAF
  env.stage.clientWidth = 10;
  ctl.sync();
  assert.equal(ctl.getDebugState().activeRaf, 0);
  env.win.emit('pointermove', { clientX: 5, clientY: 50 });
  assert.equal(ctl.getDebugState().activeRaf, 0, 'pointermove while collapsed (<24px) must not restart rAF');
  env.stage.clientWidth = 800;
  ctl.sync();
  assert.equal(ctl.getDebugState().activeRaf, 1);

  // Fallback dispose without controller clears data-ag-sbg
  ctl.destroy();
  env.stage.setAttribute('data-ag-sbg', '1');
  const stray = env.mkNode('section');
  stray.className = chatBg.HOST_CLASS;
  env.stage.appendChild(stray);
  env.doc.querySelectorAll = (sel) => {
    if (sel === '[data-ag-sbg]') return env.stage.hasAttribute('data-ag-sbg') ? [env.stage] : [];
    if (sel === '.' + chatBg.HOST_CLASS) return env.stage.children.filter((c) => c.className === chatBg.HOST_CLASS);
    return [];
  };
  chatBg.dispose(env.doc, env.win);
  assert.equal(env.stage.getAttribute('data-ag-sbg'), null);
});
