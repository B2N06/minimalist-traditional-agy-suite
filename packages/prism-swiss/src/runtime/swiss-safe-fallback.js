// 宿主升级选择器失配安全降级运行时（Task 2b）：作用域感知关键契约检测、传统色安全 CSS 降级与浮层停机
// Added 2026-12-13 (minimalist-traditional-agy-suite): scope-aware critical selector fallback runtime (__agPrismSwissSafeFallback).
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissSafeFallback = api;
  if (typeof window !== 'undefined' && window !== root) window.__agPrismSwissSafeFallback = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (G) {
  'use strict';

  const SAFE_MODE_ATTR = 'data-ag-swiss-safe-mode', SAFE_REASON_ATTR = 'data-ag-swiss-safe-reason', SAFE_STYLE_ID = 'ag-prism-swiss-safe-css', DEFAULT_HYDRATE_DELAY_MS = 180;
  const HOME_SEL = '.agy-home, [data-testid="home-greeting"]', CONV_SEL = '[data-cascade-id]', CONV_ROUTE_RE = /(?:^|\/)c\/[^/?#]+/i;
  const OVERLAYS = ['__agPrismHomeRippleHost', '__agPrismConvAura', '__agDualMascotRig', '__agPrismRimCanvas', '__agPrismHostEnhancer'];
  const mkC = (id, scope, primary, fallback, structural) => Object.freeze({ id, tier: 'critical', scope, primary, fallback, structural });
  const SHELL_CRITICAL_CONTRACTS = Object.freeze([
    mkC('sidebarSplit', 'shell', '[data-testid="sidebar-split"]', '[data-testid="conversation-list-sidebar"], .agy-shell [data-testid="sidebar-sash"]', '.agy-shell aside, .agy-shell nav'),
    mkC('chatBackdropChain', 'shell', '.agy-shell, [data-testid="chat-backdrop-root"]', 'body.theme-standalone, body.monaco-workbench', '.agy-layout-vars'),
    mkC('mainContentBody', 'shell', '[data-testid="main-content-body"], [data-testid="pane-titlebar-toolbar"]', '.agy-shell main, .agy-home, .agy-shell .surface-glass', '.agy-shell > div'),
  ]);
  const CONV_CRITICAL_CONTRACTS = Object.freeze([
    mkC('modelSelectorTrigger', 'conversation', '[data-testid="model-selector-trigger"]', 'button[aria-haspopup="listbox"][aria-label*="model" i], .agy-model-trigger', '.agy-composer-footer button[aria-expanded], [data-testid="composer-footer"] button[aria-expanded]'),
    mkC('composerEditor', 'conversation', '[data-testid="agent-input-box"], [data-testid="composer-editor"]', '.agy-composer [contenteditable="true"], .ProseMirror[contenteditable="true"]', 'div[role="textbox"][contenteditable="true"]'),
    mkC('conversationView', 'conversation', '[data-testid="conversation-view"], [data-cascade-id]', '.agy-conversation, [data-testid="chat-panel"]', 'main [data-testid*="conversation"]'),
  ]);
  const CRITICAL_CONTRACTS = Object.freeze([...SHELL_CRITICAL_CONTRACTS, ...CONV_CRITICAL_CONTRACTS]);

  const S = 'html[data-ag-swiss-safe-mode="1"]', V = '--ag-swiss-safe-';
  const SAFE_FALLBACK_CSS =
    `${S}{${V}canvas:var(--s-surface-canvas,#F7F4ED);${V}sidebar:var(--s-surface-sidebar,#EFEAE0);${V}border:var(--p-color-shahui-300,#D5CEC0);${V}ink:var(--s-text-primary,#1E1D1B);${V}muted:var(--p-color-canghui-600,#5E584F);${V}accent:var(--c-accent-line,#7A2432)}` +
    `${S}[data-theme="dark"],${S}[data-ag-cs-theme="dark"],${S}.dark{${V}canvas:var(--s-surface-canvas,#141312);${V}sidebar:var(--s-surface-sidebar,#1C1A18);${V}border:var(--p-color-moxian-800,#2C2926);${V}ink:var(--s-text-primary,#E8E3D9);${V}muted:var(--p-color-suhui-400,#A39C90);${V}accent:var(--c-accent-line,#B24C5D)}` +
    `${S},${S} body{background-color:var(${V}canvas)!important;color:var(${V}ink)!important}` +
    `${S} body{border-top:2px solid var(${V}accent)}` +
    `${S} .agy-shell,${S} main,${S} aside{background-color:var(${V}sidebar);border-color:var(${V}border)}` +
    `${S} *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}` +
    `${S} .ag-cs-ripple-layer,${S} .ag-cs-ripple-host,${S} .ag-cs-conv-aura-host,${S} .ag-cs-prism-rim-cv,${S} .ag-cs-crab,${S} .ag-cs-dual-stage,${S} .ag-v2-mascot-stage{display:none!important}`;

  const ACTIVE = typeof WeakMap === 'function' ? new WeakMap() : null;
  const isFn = (v) => typeof v === 'function', safe = (f) => { try { return f(); } catch {} };
  const rDoc = (d, w) => (d?.documentElement ? d : w?.document || (typeof document < 'u' ? document : G?.document || null));
  const rWin = (w, d) => (w && (w.location || isFn(w.setTimeout) || w.document) ? w : d?.defaultView || (typeof window < 'u' ? window : G || null));
  const hasMatch = (doc, sel) => Boolean(doc && sel && ((isFn(doc.querySelector) && safe(() => doc.querySelector(sel))) || (isFn(doc.querySelectorAll) && safe(() => doc.querySelectorAll(sel))?.length > 0)));
  const isHomeView = (doc) => hasMatch(doc, HOME_SEL);
  const isConversationView = (doc, win) => {
    if (!doc || isHomeView(doc)) return false;
    const loc = win?.location || (typeof location < 'u' ? location : null);
    return (loc && CONV_ROUTE_RE.test(`${loc.pathname || ''} ${loc.hash || ''}`)) || hasMatch(doc, CONV_SEL);
  };
  const findBroken = (doc, list) => list.filter((c) => !hasMatch(doc, c.primary) && !hasMatch(doc, c.fallback) && !hasMatch(doc, c.structural)).map((c) => c.id);
  function evaluateCriticalSelectors(doc, win) {
    if (!doc) return { status: 'OK', convView: false, shellBroken: [], convBroken: [], brokenIds: [], reason: '' };
    const shellBroken = findBroken(doc, SHELL_CRITICAL_CONTRACTS), convView = isConversationView(doc, win);
    const convBroken = convView ? findBroken(doc, CONV_CRITICAL_CONTRACTS) : [], brokenIds = shellBroken.concat(convBroken);
    return { status: brokenIds.length ? 'BROKEN_CRITICAL' : 'OK', convView, shellBroken, convBroken, brokenIds, reason: brokenIds[0] || '' };
  }
  function sleepOverlays(win) {
    for (const k of OVERLAYS) {
      const m = (win && win[k]) || (G && G[k]);
      if (m && typeof m === 'object') for (const fn of ['sleep', 'pause', 'park', 'unmount', 'teardown', 'dispose', 'destroy']) if (isFn(m[fn])) { safe(() => m[fn].call(m)); break; }
    }
  }
  const findStyle = (doc) => doc ? (isFn(doc.getElementById) && safe(() => doc.getElementById(SAFE_STYLE_ID))) || (isFn(doc.querySelector) && safe(() => doc.querySelector('#' + SAFE_STYLE_ID))) || null : null;
  function setAttrs(doc, reason) {
    const de = doc?.documentElement; if (!de) return;
    if (reason) { safe(() => de.setAttribute?.(SAFE_MODE_ATTR, '1')); safe(() => de.setAttribute?.(SAFE_REASON_ATTR, reason)); }
    else { safe(() => de.removeAttribute?.(SAFE_MODE_ATTR)); safe(() => de.removeAttribute?.(SAFE_REASON_ATTR)); }
  }

  function mountSwissSafeFallback(opts) {
    const o = opts && typeof opts === 'object' ? opts : {}, doc = rDoc(o.doc, o.win), win = rWin(o.win, doc);
    if (ACTIVE && doc) safe(() => ACTIVE.get(doc)?.destroy?.());
    const delay = Math.max(0, Number.isFinite(Number(o.hydrateDelayMs)) ? Number(o.hydrateDelayMs) : DEFAULT_HYDRATE_DELAY_MS);
    const setT = isFn(o.setTimeout) ? o.setTimeout : win?.setTimeout ? win.setTimeout.bind(win) : setTimeout;
    const clrT = isFn(o.clearTimeout) ? o.clearTimeout : win?.clearTimeout ? win.clearTimeout.bind(win) : clearTimeout;
    const onDegrade = isFn(o.onDegrade) ? o.onDegrade : null, onRecover = isFn(o.onRecover) ? o.onRecover : null;
    let dead = false, deg = false, reason = '', convView = false, brokenIds = [], tid = 0;

    const clr = () => { if (tid) { safe(() => clrT(tid)); tid = 0; } };
    const getState = () => ({ degraded: deg, reason, pendingHydrate: Boolean(tid), convView, brokenIds: brokenIds.slice(), destroyed: dead });
    const applyDeg = (nextReason) => {
      const first = !deg; deg = true; reason = nextReason; setAttrs(doc, nextReason);
      let node = findStyle(doc);
      if (!node && doc && isFn(doc.createElement)) {
        node = doc.createElement('style');
        if (node) { node.id = SAFE_STYLE_ID; safe(() => node.setAttribute?.('id', SAFE_STYLE_ID)); safe(() => (doc.head || doc.documentElement)?.appendChild?.(node)); }
      }
      if (node && node.textContent !== SAFE_FALLBACK_CSS) node.textContent = SAFE_FALLBACK_CSS;
      if (first) { sleepOverlays(win); if (onDegrade) safe(() => onDegrade(getState())); }
    };
    const clearDeg = (notify) => {
      const was = deg; clr(); deg = false; reason = ''; setAttrs(doc, ''); safe(() => findStyle(doc)?.remove?.());
      if (was && notify && onRecover) safe(() => onRecover(getState()));
    };
    const reconcile = (fromT) => {
      if (dead) return getState();
      const ev = evaluateCriticalSelectors(doc, win);
      convView = ev.convView; brokenIds = ev.brokenIds;
      if (ev.shellBroken.length) { clr(); applyDeg(ev.shellBroken[0]); }
      else if (ev.convView && ev.convBroken.length) {
        if (fromT || deg || !delay) { clr(); applyDeg(ev.convBroken[0]); }
        else if (!tid) tid = safe(() => setT(() => { tid = 0; reconcile(true); }, delay)) || 0;
      } else clearDeg(true);
      return getState();
    };
    const scheduleCheck = () => { if (!dead && !tid) tid = safe(() => setT(() => { tid = 0; reconcile(true); }, delay)) || 0; return getState(); };
    const destroy = () => { if (dead) return; dead = true; clearDeg(false); if (ACTIVE && doc && ACTIVE.get(doc) === ctl) ACTIVE.delete(doc); };
    const ctl = { checkNow: () => reconcile(false), scheduleCheck, getState, destroy, dispose: destroy };
    if (ACTIVE && doc) ACTIVE.set(doc, ctl);
    if (o.deferInitial) scheduleCheck(); else reconcile(false);
    return ctl;
  }

  function dispose(docOverride, winOverride) {
    const doc = rDoc(docOverride, winOverride);
    if (ACTIVE && doc) { safe(() => ACTIVE.get(doc)?.destroy?.()); ACTIVE.delete(doc); }
    setAttrs(doc, ''); safe(() => findStyle(doc)?.remove?.());
  }

  return {
    SAFE_MODE_ATTR, SAFE_REASON_ATTR, SAFE_STYLE_ID, DEFAULT_HYDRATE_DELAY_MS,
    SHELL_CRITICAL_CONTRACTS, CONV_CRITICAL_CONTRACTS, CRITICAL_CONTRACTS, SAFE_FALLBACK_CSS,
    isHomeView, isConversationView, evaluateCriticalSelectors, mountSwissSafeFallback, dispose,
  };
});
