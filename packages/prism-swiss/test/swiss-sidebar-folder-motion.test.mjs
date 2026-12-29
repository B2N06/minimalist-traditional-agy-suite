// Added 2026-12-27: Unit & lifecycle tests for non-linear sidebar folder expand/collapse choreography.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const modPath = path.join(ROOT, 'src', 'runtime', 'swiss-sidebar-folder-motion.js');
const folderMotion = require(modPath);

function makeSidebarEnv(initialAttrs = {}) {
  const animationsLog = [];

  function mkNode(tag) {
    const attrs = new Map();
    const listeners = new Map();
    let styleMap = {};
    const classSet = new Set();
    let rect = { top: 0, bottom: 30, left: 0, right: 240, width: 240, height: 30 };

    const node = {
      tagName: String(tag).toUpperCase(),
      children: [],
      parentNode: null,
      textContent: '',
      get parentElement() { return node.parentNode; },
      get firstChild() { return node.children[0] || null; },
      get firstElementChild() { return node.children[0] || null; },
      get isConnected() {
        let cur = node;
        while (cur) {
          if (cur === doc.documentElement) return true;
          cur = cur.parentNode;
        }
        return false;
      },
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      get className() { return [...classSet].join(' '); },
      set className(v) {
        classSet.clear();
        for (const p of String(v || '').trim().split(/\s+/)) if (p) classSet.add(p);
      },
      classList: {
        add: (...cs) => cs.forEach((c) => classSet.add(c)),
        remove: (...cs) => cs.forEach((c) => classSet.delete(c)),
        contains: (c) => classSet.has(c),
      },
      style: new Proxy(styleMap, {
        get(t, k) {
          if (k === 'removeProperty') return (prop) => { delete t[prop]; };
          return t[k] || '';
        },
        set(t, k, v) { t[k] = String(v); return true; },
      }),
      setRect(top, height = 30) { rect = { top, bottom: top + height, left: 8, right: 248, width: 240, height }; },
      getBoundingClientRect() { return { ...rect }; },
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
      cloneNode(deep = false) {
        const c = mkNode(node.tagName);
        c.textContent = node.textContent;
        c.className = node.className;
        for (const [k, v] of attrs.entries()) c.setAttribute(k, v);
        c.setRect(rect.top, rect.height);
        if (deep) for (const ch of node.children) c.appendChild(ch.cloneNode(true));
        return c;
      },
      closest(sel) {
        let cur = node;
        while (cur) {
          if (matches(cur, sel)) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelector(sel) { return walkFind(node, (n) => n !== node && matches(n, sel))[0] || null; },
      querySelectorAll(sel) { return walkFind(node, (n) => n !== node && matches(n, sel)); },
      addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
      removeEventListener(ev, fn) {
        const arr = listeners.get(ev);
        if (!arr) return;
        const idx = arr.indexOf(fn);
        if (idx >= 0) arr.splice(idx, 1);
      },
      emit(ev, payload) { for (const fn of [...(listeners.get(ev) || [])]) fn(payload); },
      animate(frames, opts) {
        if (win._rejectLinear && typeof opts?.easing === 'string' && opts.easing.startsWith('linear(')) {
          throw new Error('Unsupported linear() easing');
        }
        let resolveFin;
        let cancelled = false;
        const finished = new Promise((r) => { resolveFin = r; });
        const rec = {
          node,
          frames,
          opts,
          get cancelled() { return cancelled; },
          cancel() { cancelled = true; resolveFin(); },
          finish() { resolveFin(); },
          finished,
        };
        animationsLog.push(rec);
        return rec;
      },
    };
    return node;
  }

  function matches(el, sel) {
    if (!el || !sel) return false;
    for (const part of sel.split(',').map((s) => s.trim())) {
      if (part === '[data-testid="project-header"]' && el.getAttribute('data-testid') === 'project-header') return true;
      if (part === '[data-testid="project-header-container"]' && el.getAttribute('data-testid') === 'project-header-container') return true;
      if (part === '[data-testid="plugins-nav-collapse-button"]' && el.getAttribute('data-testid') === 'plugins-nav-collapse-button') return true;
      if (part === '[data-testid="conversation-row-sidebar"]' && el.getAttribute('data-testid') === 'conversation-row-sidebar') return true;
      if (part === 'a[href]' && el.tagName === 'A' && el.hasAttribute('href')) return true;
      if (/^\[([a-zA-Z0-9_-]+)\]$/.test(part) && el.hasAttribute(part.slice(1, -1))) return true;
      if (part === 'div.group' && el.tagName === 'DIV' && el.classList.contains('group')) return true;
      if (part.startsWith('.') && el.classList.contains(part.slice(1))) return true;
    }
    return false;
  }

  function walkFind(root, pred) {
    const out = [];
    const q = [root];
    while (q.length) {
      const cur = q.shift();
      if (pred(cur)) out.push(cur);
      for (const c of cur.children) q.push(c);
    }
    return out;
  }

  const html = mkNode('html');
  const head = mkNode('head');
  const body = mkNode('body');
  html.appendChild(head);
  html.appendChild(body);
  for (const [k, v] of Object.entries(initialAttrs)) html.setAttribute(k, v);

  const scrollWrap = mkNode('div');
  scrollWrap.className = 'overflow-y-auto';
  const listWrap = mkNode('div');
  listWrap.className = 'w-full relative';
  listWrap.setRect(200, 600);
  scrollWrap.appendChild(listWrap);
  body.appendChild(scrollWrap);

  const makeHeaderRow = (title, top, expanded) => {
    const item = mkNode('div');
    item.className = 'bg-sidebar pt-1 pb-[1px]';
    item.setRect(top, 33);
    const box = mkNode('div');
    box.setAttribute('data-testid', 'project-header-container');
    const h3 = mkNode('h3');
    const btn = mkNode('button');
    btn.setAttribute('data-testid', 'project-header');
    btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
    btn.textContent = title;
    h3.appendChild(btn);
    box.appendChild(h3);
    item.appendChild(box);
    return { item, btn };
  };

  const makeConvRow = (title, href, top) => {
    const item = mkNode('div');
    item.className = 'pb-[1px] pl-5';
    item.setRect(top, 31);
    const link = mkNode('a');
    link.setAttribute('href', href);
    link.textContent = title;
    item.appendChild(link);
    return item;
  };

  const f1 = makeHeaderRow('创意实验', 230, true);
  const r1 = makeConvRow('会话 A', '/c/a', 263);
  const r2 = makeConvRow('会话 B', '/c/b', 294);
  const r3 = makeConvRow('会话 C', '/c/c', 325);
  const f2 = makeHeaderRow('日常任务', 356, true);
  const r4 = makeConvRow('任务 D', '/c/d', 389);
  for (const n of [f1.item, r1, r2, r3, f2.item, r4]) listWrap.appendChild(n);

  const winListeners = new Map();
  const docListeners = new Map();
  let reducedMotion = false;

  const doc = {
    documentElement: html,
    head,
    body,
    hidden: false,
    createElement: (t) => mkNode(t),
    getElementById: (id) => walkFind(html, (n) => n.id === id)[0] || null,
    querySelectorAll: (sel) => walkFind(html, (n) => matches(n, sel)),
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
    matchMedia: () => ({ matches: reducedMotion }),
    requestAnimationFrame: (fn) => { Promise.resolve().then(fn); return 1; },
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

  const flushMicrotasks = async () => {
    for (let i = 0; i < 6; i += 1) await Promise.resolve();
  };

  return {
    doc, win, html, scrollWrap, listWrap, f1, f2, r1, r2, r3, r4,
    makeConvRow, animationsLog, flushMicrotasks,
    setReducedMotion: (v) => { reducedMotion = !!v; },
  };
}

test('1. Static safety: 0 innerHTML, 0 backdrop-filter, <= 40 KB, LF-only, 0 BOM', () => {
  const buf = fs.readFileSync(modPath);
  const src = buf.toString('utf8');
  assert.ok(buf.length <= 40 * 1024, `File too large: ${buf.length}`);
  assert.equal(src.charCodeAt(0) === 0xfeff, false, 'No UTF-8 BOM');
  assert.equal(src.includes('\r'), false, 'LF-only');
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML|backdrop-filter/.test(src), false, 'Zero HTML sinks / backdrop-filter');
});

test('2. Collapse & Expand choreography: ghost retract + non-linear FLIP glide + staggered spring reveal + clean teardown', async () => {
  const env = makeSidebarEnv({ 'data-ag-cs-style': '1', 'data-ag-cs-palette': 'obsidian', 'data-ag-cs-motion': 'standard' });
  const ctl = folderMotion.mountSwissFolderMotion({ doc: env.doc, win: env.win });
  assert.ok(ctl);
  assert.equal(ctl.getDebugState().styleMounted, true);

  // --- COLLAPSE f1 ---
  // Click fires capture listener BEFORE React unmounts r1..r3 and shifts f2/r4 upward by 93px
  env.win.emit('click', { target: env.f1.btn, button: 0, defaultPrevented: false });
  env.f1.btn.setAttribute('aria-expanded', 'false');
  env.r1.remove();
  env.r2.remove();
  env.r3.remove();
  env.f2.item.setRect(263, 33);
  env.r4.setRect(296, 31);
  await env.flushMicrotasks();

  const collapseDbg = ctl.getDebugState();
  assert.equal(collapseDbg.lastKind, 'collapse');
  assert.equal(collapseDbg.activeGhosts, 1, 'Collapse must mount 1 ghost overlay for retracting rows');
  assert.ok(collapseDbg.activeAnimations >= 3, 'Must animate sibling FLIP glide + ghost retract');
  const f2Slide = env.animationsLog.find((a) => a.node === env.f2.item);
  assert.ok(f2Slide, 'Sibling folder f2 must FLIP slide upward');
  assert.equal(f2Slide.frames[0].translate, '0 93px');
  assert.equal(f2Slide.frames[1].translate, '0 0');
  assert.equal(f2Slide.opts.easing, folderMotion.COLLAPSE_EASE);

  // Finishing all collapse animations removes ghost cleanly
  for (const a of env.animationsLog) a.finish();
  await env.flushMicrotasks();
  assert.equal(ctl.getDebugState().activeGhosts, 0, 'Ghost overlay must be removed after collapse finishes');
  assert.equal(env.doc.querySelectorAll('.' + folderMotion.GHOST_CLS).length, 0);

  // --- EXPAND f1 ---
  env.animationsLog.length = 0;
  env.win.emit('click', { target: env.f1.btn, button: 0, defaultPrevented: false });
  env.f1.btn.setAttribute('aria-expanded', 'true');
  const nr1 = env.makeConvRow('会话 A', '/c/a', 263);
  const nr2 = env.makeConvRow('会话 B', '/c/b', 294);
  const nr3 = env.makeConvRow('会话 C', '/c/c', 325);
  env.listWrap.insertBefore(nr1, env.f2.item);
  env.listWrap.insertBefore(nr2, env.f2.item);
  env.listWrap.insertBefore(nr3, env.f2.item);
  env.f2.item.setRect(356, 33);
  env.r4.setRect(389, 31);
  await env.flushMicrotasks();

  assert.equal(ctl.getDebugState().lastKind, 'expand');
  const f2ExpandSlide = env.animationsLog.find((a) => a.node === env.f2.item);
  assert.ok(f2ExpandSlide, 'Sibling folder f2 must FLIP spring downward');
  assert.equal(f2ExpandSlide.frames[0].translate, '0 -93px');
  assert.equal(f2ExpandSlide.opts.easing, folderMotion.EXPAND_SPRING);

  const revealAnims = [nr1, nr2, nr3].map((n) => env.animationsLog.find((a) => a.node === n));
  assert.ok(revealAnims.every(Boolean), 'All 3 newly revealed folder rows must animate');
  assert.ok(revealAnims[0].opts.delay < revealAnims[1].opts.delay && revealAnims[1].opts.delay < revealAnims[2].opts.delay, 'Rows must unfold with non-linear stagger');
  assert.equal(revealAnims[0].frames[0].opacity, 0);
  assert.equal(revealAnims[0].frames[1].opacity, 1);

  // Scroll mid-animation (wheel / user scroll) cancels cleanly with 0 leaks
  env.scrollWrap.emit('wheel', {});
  assert.equal(ctl.getDebugState().activeAnimations, 0);

  // Fallback when linear() easing is unsupported + ghost strips data-testid/role/href & sets inert
  env.win._rejectLinear = true;
  env.animationsLog.length = 0;
  env.win.emit('click', { target: env.f1.btn, button: 0, defaultPrevented: false });
  env.f1.btn.setAttribute('aria-expanded', 'false');
  nr1.remove(); nr2.remove(); nr3.remove();
  env.f2.item.setRect(263, 33);
  await env.flushMicrotasks();
  assert.ok(env.animationsLog.length > 0, 'Collapse & fallback easing must work cleanly');
  const ghostHost = env.doc.querySelectorAll('.' + folderMotion.GHOST_CLS)[0];
  assert.ok(ghostHost && ghostHost.hasAttribute('inert'), 'Ghost host must be inert');
  assert.equal(ghostHost.querySelectorAll('a[href]').length, 0, 'Ghost clone must strip href/testid/role');

  // Keyboard Enter activation + deduplication with synthetic click + reduced-motion chevron CSS preserves rotation
  const cssText = env.doc.getElementById(folderMotion.STYLE_ID)?.textContent || '';
  assert.equal(cssText.includes('svg{transition:none!important;transform:none!important}'), false, 'Reduced-motion CSS must never strip chevron rotation transform');
  for (const a of env.animationsLog) a.finish();
  await env.flushMicrotasks();
  env.animationsLog.length = 0;
  env.win.emit('keydown', { target: env.f1.btn, key: 'Enter', code: 'Enter', defaultPrevented: false, repeat: false, isComposing: false });
  env.f1.btn.setAttribute('aria-expanded', 'true');
  const kr1 = env.makeConvRow('键盘会话', '/c/k1', 263);
  env.listWrap.insertBefore(kr1, env.f2.item);
  env.f2.item.setRect(294, 33);
  // Synthetic click right after keydown already flipped aria-expanded must deduplicate
  env.win.emit('click', { target: env.f1.btn, button: 0, defaultPrevented: false });
  await env.flushMicrotasks();
  assert.equal(ctl.getDebugState().lastKind, 'expand');
  assert.ok(env.animationsLog.some((a) => a.node === kr1), 'Keyboard Enter expand must animate newly revealed rows');

  ctl.destroy();
  assert.equal(ctl.getDebugState().destroyed, true);
  assert.equal(env.doc.getElementById(folderMotion.STYLE_ID), null);
});

test('3. Respects motion=off, reduced-motion (+ ignore-rm override), battery-saving, and palette=host', async () => {
  const env = makeSidebarEnv({ 'data-ag-cs-style': '1', 'data-ag-cs-palette': 'obsidian', 'data-ag-cs-motion': 'off' });
  const ctl = folderMotion.mountSwissFolderMotion({ doc: env.doc, win: env.win });

  env.win.emit('click', { target: env.f1.btn, button: 0, defaultPrevented: false });
  env.f1.btn.setAttribute('aria-expanded', 'false');
  await env.flushMicrotasks();
  assert.equal(env.animationsLog.length, 0, 'motion=off must trigger 0 animations');

  env.html.setAttribute('data-ag-cs-motion', 'standard');
  env.setReducedMotion(true);
  assert.equal(ctl.getDebugState().mode, 'off');
  env.html.setAttribute('data-ag-cs-ignore-rm', '1');
  assert.equal(ctl.getDebugState().mode, 'full');

  env.html.setAttribute('data-ag-cs-battery-saving', '1');
  assert.equal(ctl.getDebugState().mode, 'off');
  env.html.removeAttribute('data-ag-cs-battery-saving');

  env.html.setAttribute('data-ag-swiss-folder-motion', 'off');
  assert.equal(ctl.getDebugState().mode, 'off', 'Independent folder-motion=off must disable folder motion');
  env.html.setAttribute('data-ag-swiss-folder-motion', 'on');
  assert.equal(ctl.getDebugState().mode, 'full');

  env.html.setAttribute('data-ag-cs-palette', 'host');
  ctl.sync();
  assert.equal(ctl.getDebugState().mode, 'off');
  assert.equal(env.doc.getElementById(folderMotion.STYLE_ID), null, 'palette=host removes folder motion style');
  ctl.destroy();
});
