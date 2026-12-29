// Added 2026-12-27 (minimalist-traditional-agy-suite): Non-linear spring expand & collapse choreography for Antigravity sidebar folders (__agPrismSwissFolderMotion).
// Composes pure WAAPI standalone `translate`/`scale`/`opacity`/`clipPath` on top of TanStack Virtual `transform: translateY(...)` with 0 React DOM mutation conflict, 0 DOM HTML-sink writes, <= 40 KB.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissFolderMotion = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissFolderMotion = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-swiss-folder-motion-css';
  const GHOST_CLS = 'ag-swiss-folder-ghost';
  const EXPAND_SPRING = 'linear(0, 0.088, 0.295, 0.551, 0.772, 0.924, 1.006, 1.036, 1.034, 1.02, 1.008, 1.002, 0.999, 1)';
  const EXPAND_FALLBACK = 'cubic-bezier(0.22, 1, 0.36, 1)';
  const COLLAPSE_EASE = 'cubic-bezier(0.32, 0.08, 0.24, 1)';
  const CHV_EASE = 'cubic-bezier(0.34, 1.45, 0.64, 1)';
  const PROJ_BTN = '[data-testid="project-header"]';
  const PROJ_BOX = '[data-testid="project-header-container"]';
  const PLUG_BTN = '[data-testid="plugins-nav-collapse-button"]';
  const MAX_ANIM_ROWS = 12;
  const MAX_GHOST_ROWS = 10;

  const SC = 'html[data-ag-cs-style]:not(#_):not([data-ag-cs-palette="host"]):not([data-ag-cs-motion="off"]):not([data-ag-swiss-folder-motion="off"]):not([data-ag-cs-perf-mode="performance"]):not([data-ag-cs-battery-saving="1"]):not([data-ag-swiss-safe-mode="1"])';
  const RM = 'html[data-ag-cs-style]:not([data-ag-cs-palette="host"]):not([data-ag-cs-ignore-rm="1"])';
  const CSS =
    `${SC} :is(${PROJ_BTN},${PLUG_BTN}) svg{transition:transform 280ms ${CHV_EASE}!important}` +
    `${SC} ${PROJ_BTN}{transition:scale 240ms cubic-bezier(0.22,1,0.36,1)}` +
    `${SC} ${PROJ_BTN}:not(:disabled):not([aria-disabled="true"]):active{scale:0.986}` +
    `.${GHOST_CLS}{position:absolute;left:0;right:0;pointer-events:none!important;overflow:hidden;z-index:0;contain:layout style}` +
    `.${GHOST_CLS} *{pointer-events:none!important}` +
    '@media (prefers-reduced-motion:reduce){' +
    `${RM} :is(${PROJ_BTN},${PLUG_BTN}) svg,${RM} ${PROJ_BTN}{transition:none!important}` +
    `${RM} ${PROJ_BTN}:active{scale:none!important}}`;

  const ACT = new WeakMap();
  const sf = (fn) => { try { return fn(); } catch { return undefined; } };
  const isFn = (v) => typeof v === 'function';
  const rDoc = (d, w) => (d?.documentElement ? d : w?.document || (typeof document !== 'undefined' ? document : G?.document || null));
  const ga = (e, k) => e?.getAttribute?.(k) || '';
  const rc = (e) => (e && isFn(e.getBoundingClientRect) ? sf(() => e.getBoundingClientRect()) : null);

  function safeAnimate(el, frames, opts) {
    if (!el || !isFn(el.animate)) return null;
    try {
      return el.animate(frames, opts);
    } catch {
      if (opts && typeof opts.easing === 'string' && opts.easing.startsWith('linear(')) {
        try { return el.animate(frames, { ...opts, easing: EXPAND_FALLBACK }); } catch {}
      }
      return null;
    }
  }

  function itemIdentity(el) {
    if (!el) return '';
    const hdr = el.querySelector?.(PROJ_BTN);
    if (hdr) return 'h:' + String(hdr.textContent || '').trim();
    const link = el.querySelector?.('a[href]');
    const href = link?.getAttribute?.('href');
    if (href) return 'a:' + href;
    const row = el.querySelector?.('[data-testid="conversation-row-sidebar"]');
    const cid = row?.getAttribute?.('data-cascade-id') || el.getAttribute?.('data-cascade-id');
    if (cid) return 'c:' + cid;
    const txt = String(el.textContent || '').trim().slice(0, 64);
    return txt ? 't:' + txt : '';
  }

  function sortDirectChildrenByTop(parent, wrapTop) {
    if (!parent?.children) return [];
    const base = Number.isFinite(wrapTop) ? wrapTop : (rc(parent)?.top || 0);
    const out = [];
    for (const ch of parent.children) {
      if (!ch || ch.classList?.contains?.(GHOST_CLS)) continue;
      const r = rc(ch);
      if (!r || (r.height <= 0 && r.width <= 0)) continue;
      out.push({ el: ch, top: r.top - base, bottom: r.bottom - base, height: r.height });
    }
    out.sort((a, b) => a.top - b.top);
    return out;
  }

  function isHeaderItem(el) {
    return Boolean(el && (el.querySelector?.(PROJ_BTN) || el.querySelector?.(PROJ_BOX)));
  }

  const STRIP_ATTRS = ['id', 'tabindex', 'data-testid', 'data-cascade-id', 'role', 'href'];
  function sanitizeGhostClone(node) {
    if (!node) return node;
    try {
      for (const a of STRIP_ATTRS) node.removeAttribute?.(a);
      node.setAttribute?.('aria-hidden', 'true');
      node.setAttribute?.('data-ag-owned', '1');
      if (node.querySelectorAll) {
        for (const el of node.querySelectorAll('[id],[tabindex],[data-testid],[data-cascade-id],[role],[href]')) {
          for (const a of STRIP_ATTRS) el.removeAttribute?.(a);
        }
      }
    } catch {}
    return node;
  }

  function buildGhostOverlay(doc, listWrap, anchorBottomRel, childEntries) {
    if (!doc || !listWrap || !childEntries.length) return null;
    const slice = childEntries.slice(0, MAX_GHOST_ROWS);
    const totalH = Math.round(slice[slice.length - 1].bottom - anchorBottomRel);
    if (totalH <= 0 || totalH > 1400) return null;

    const host = doc.createElement('div');
    host.className = GHOST_CLS;
    host.inert = true;
    host.setAttribute('inert', '');
    host.setAttribute('aria-hidden', 'true');
    host.setAttribute('data-ag-owned', '1');
    host.style.top = `${Math.round(anchorBottomRel)}px`;
    host.style.height = `${totalH}px`;

    const clonedRows = [];
    for (const entry of slice) {
      if (!isFn(entry.el?.cloneNode)) continue;
      const clone = sanitizeGhostClone(entry.el.cloneNode(true));
      clone.style.position = 'absolute';
      clone.style.top = `${Math.round(entry.top - anchorBottomRel)}px`;
      clone.style.left = '0px';
      clone.style.width = '100%';
      clone.style.transform = 'none';
      clone.style.pointerEvents = 'none';
      clone.style.transformOrigin = 'top center';
      host.appendChild(clone);
      clonedRows.push(clone);
    }
    if (!clonedRows.length) return null;
    return { host, clonedRows, totalH };
  }

  function mountSwissFolderMotion(opts = {}) {
    const doc = rDoc(opts.doc, opts.win);
    const win = opts.win || doc?.defaultView || G;
    if (!doc?.documentElement || !win) return null;

    sf(() => ACT.get(doc)?.destroy?.());

    let destroyed = false;
    let generation = 0;
    let activeAnims = [];
    let activeGhosts = [];
    let modifiedOrigins = [];
    let styleEl = null;
    let animCount = 0;
    let lastKind = '';
    let scrollEl = null;
    let scrollBaseTop = 0;
    let scrollArmed = false;
    let armRaf1 = 0;
    let armRaf2 = 0;
    let pendingKey = null;

    const getMotionMode = () => {
      const h = doc.documentElement;
      if (!h) return 'off';
      if (ga(h, 'data-ag-cs-palette') === 'host') return 'off';
      if (ga(h, 'data-ag-swiss-folder-motion') === 'off') return 'off';
      if (ga(h, 'data-ag-swiss-safe-mode') === '1') return 'off';
      if (ga(h, 'data-ag-cs-battery-saving') === '1') return 'off';
      if (ga(h, 'data-ag-cs-perf-mode') === 'performance') return 'off';
      const m = ga(h, 'data-ag-cs-motion') || 'standard';
      if (m === 'off') return 'off';
      if (ga(h, 'data-ag-cs-ignore-rm') !== '1') {
        if (isFn(win.__agPrismReducedMotion) && sf(() => win.__agPrismReducedMotion(doc, win))) return 'off';
        if (sf(() => win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)) return 'off';
      }
      return m === 'subtle' ? 'subtle' : 'full';
    };

    const ensureStyle = () => {
      const p = doc.head || doc.documentElement;
      if (!p || !isFn(doc.createElement)) return;
      let s = doc.getElementById?.(STYLE_ID) || null;
      if (!s) {
        s = doc.createElement('style');
        s.id = STYLE_ID;
        s.setAttribute?.('data-ag-owned', '1');
        s.textContent = CSS;
        p.appendChild(s);
      } else if (s.textContent !== CSS) {
        s.textContent = CSS;
      }
      styleEl = s;
    };

    const detachScrollCancel = () => {
      if (scrollEl) {
        sf(() => scrollEl.removeEventListener('scroll', onScrollCancel, true));
        sf(() => scrollEl.removeEventListener('wheel', onUserScrollCancel, true));
        sf(() => scrollEl.removeEventListener('touchmove', onUserScrollCancel, true));
        scrollEl = null;
        scrollArmed = false;
      }
    };

    const cancelActive = () => {
      generation += 1;
      pendingKey = null;
      if (armRaf1) { sf(() => win.cancelAnimationFrame?.(armRaf1)); armRaf1 = 0; }
      if (armRaf2) { sf(() => win.cancelAnimationFrame?.(armRaf2)); armRaf2 = 0; }
      detachScrollCancel();
      for (const a of activeAnims) sf(() => a.cancel());
      activeAnims = [];
      for (const g of activeGhosts) sf(() => g.remove());
      activeGhosts = [];
      for (const [el, prev] of modifiedOrigins) {
        sf(() => {
          if (el?.style) {
            if (prev) el.style.transformOrigin = prev;
            else el.style.removeProperty?.('transform-origin');
          }
        });
      }
      modifiedOrigins = [];
    };

    const onUserScrollCancel = () => { if (activeAnims.length || activeGhosts.length) cancelActive(); };
    const onScrollCancel = (ev) => {
      if (!activeAnims.length && !activeGhosts.length) return;
      if (!scrollEl || (ev?.target && ev.target !== scrollEl)) return;
      const curTop = Number(scrollEl.scrollTop) || 0;
      if (!scrollArmed) { scrollBaseTop = curTop; return; }
      if (Math.abs(curTop - scrollBaseTop) >= 2) cancelActive();
    };

    const trackOrigin = (el) => {
      if (!el?.style) return;
      modifiedOrigins.push([el, el.style.transformOrigin || '']);
      el.style.transformOrigin = 'top center';
    };

    const commitWithWatch = (token, anims, scrollParent) => {
      if (!anims.length) {
        if (token === generation) cancelActive();
        return;
      }
      activeAnims = anims;
      animCount += 1;
      if (scrollParent && isFn(scrollParent.addEventListener)) {
        scrollEl = scrollParent;
        scrollBaseTop = Number(scrollParent.scrollTop) || 0;
        scrollArmed = false;
        sf(() => scrollParent.addEventListener('wheel', onUserScrollCancel, { passive: true, capture: true }));
        sf(() => scrollParent.addEventListener('touchmove', onUserScrollCancel, { passive: true, capture: true }));
        sf(() => scrollParent.addEventListener('scroll', onScrollCancel, { passive: true, capture: true }));
        const arm = () => {
          if (token === generation && scrollEl === scrollParent) {
            scrollBaseTop = Number(scrollParent.scrollTop) || 0;
            scrollArmed = true;
          }
        };
        if (isFn(win.requestAnimationFrame)) armRaf1 = win.requestAnimationFrame(() => { armRaf1 = 0; armRaf2 = win.requestAnimationFrame(() => { armRaf2 = 0; arm(); }); });
        else arm();
      }
      const finish = () => { if (token === generation) cancelActive(); };
      const waits = anims.map((a) => (a && a.finished && isFn(a.finished.then) ? a.finished : Promise.resolve()));
      Promise.all(waits).then(finish, finish);
    };

    function animateProjectFolder(btn, mode) {
      const container = btn.closest?.(PROJ_BOX);
      const rowItem = container?.parentElement;
      const listWrap = rowItem?.parentElement;
      if (!rowItem || !listWrap || !listWrap.children) return;

      const wasExpanded = ga(btn, 'aria-expanded') === 'true';
      cancelActive();
      const token = generation;

      const beforeWrapTop = rc(listWrap)?.top || 0;
      const beforeItems = sortDirectChildrenByTop(listWrap, beforeWrapTop);
      const rowIdx = beforeItems.findIndex((x) => x.el === rowItem);
      if (rowIdx < 0) return;

      const anchorBottomRel = beforeItems[rowIdx].bottom;
      const childRowsBefore = [];
      const belowByEl = new Map();
      const belowByKey = new Map();

      let inDirectChildren = wasExpanded;
      for (let i = rowIdx + 1; i < beforeItems.length; i += 1) {
        const item = beforeItems[i];
        const hdr = isHeaderItem(item.el);
        if (hdr) inDirectChildren = false;
        if (inDirectChildren) childRowsBefore.push(item);
        const idKey = itemIdentity(item.el);
        belowByEl.set(item.el, { top: item.top, idKey });
        if (idKey && !belowByKey.has(idKey)) belowByKey.set(idKey, item.top);
      }

      const ghostPlan = wasExpanded && childRowsBefore.length
        ? buildGhostOverlay(doc, listWrap, anchorBottomRel, childRowsBefore)
        : null;

      const runAfterCommit = (attempt) => {
        if (destroyed || token !== generation || !btn.isConnected || !listWrap.isConnected) return;
        const nowExpanded = ga(btn, 'aria-expanded') === 'true';
        if (nowExpanded === wasExpanded) {
          if (attempt < 1 && isFn(win.requestAnimationFrame)) {
            win.requestAnimationFrame(() => runAfterCommit(attempt + 1));
          }
          return;
        }
        if (pendingKey?.btn === btn) pendingKey = null;
        const mNow = getMotionMode();
        if (mNow === 'off') return;

        const isSubtle = mNow === 'subtle';
        const dur = nowExpanded ? (isSubtle ? 210 : 340) : (isSubtle ? 165 : 260);
        const stagger = isSubtle ? 10 : 18;
        const maxStagger = isSubtle ? 60 : 120;
        const slideEase = nowExpanded ? EXPAND_SPRING : COLLAPSE_EASE;
        lastKind = nowExpanded ? 'expand' : 'collapse';

        const afterWrapTop = rc(listWrap)?.top || 0;
        const afterItems = sortDirectChildrenByTop(listWrap, afterWrapTop);
        const afterRowIdx = afterItems.findIndex((x) => x.el === rowItem);
        if (afterRowIdx < 0) return;

        const anims = [];

        // 1. FLIP non-linear glide for all surviving items below the toggled folder
        const newlyMountedChildren = [];
        let collectingNewChildren = nowExpanded;
        for (let i = afterRowIdx + 1; i < afterItems.length; i += 1) {
          const item = afterItems[i];
          const hdr = isHeaderItem(item.el);
          if (hdr) collectingNewChildren = false;

          const idKey = itemIdentity(item.el);
          const elRec = belowByEl.get(item.el);
          let prevTop = elRec && (!idKey || !elRec.idKey || elRec.idKey === idKey) ? elRec.top : undefined;
          if (prevTop === undefined) {
            if (idKey && belowByKey.has(idKey)) prevTop = belowByKey.get(idKey);
          }

          if (collectingNewChildren && prevTop === undefined) {
            newlyMountedChildren.push(item.el);
            continue;
          }

          if (prevTop !== undefined) {
            const dy = prevTop - item.top;
            if (Math.abs(dy) > 1 && Math.abs(dy) < 1800) {
              const a = safeAnimate(
                item.el,
                [{ translate: `0 ${Math.round(dy)}px` }, { translate: '0 0' }],
                { duration: dur, easing: slideEase, fill: 'backwards' }
              );
              if (a) anims.push(a);
            }
          }
        }

        // 2a. Expand: non-linear staggered unfold of newly revealed folder rows
        if (nowExpanded && newlyMountedChildren.length) {
          const count = Math.min(newlyMountedChildren.length, MAX_ANIM_ROWS);
          for (let i = 0; i < count; i += 1) {
            const el = newlyMountedChildren[i];
            trackOrigin(el);
            const dropY = -(12 + Math.min(i, 6) * 4);
            const a = safeAnimate(
              el,
              [
                { opacity: 0, translate: `0 ${dropY}px`, scale: '0.975 0.88' },
                { opacity: 1, translate: '0 0', scale: '1 1' },
              ],
              {
                duration: dur,
                delay: Math.min(i * stagger, maxStagger),
                easing: EXPAND_SPRING,
                fill: 'backwards',
              }
            );
            if (a) anims.push(a);
          }
        }

        // 2b. Collapse: smooth non-linear tuck-in of ghost snapshot beneath sliding sibling headers
        if (!nowExpanded && ghostPlan && ghostPlan.host) {
          listWrap.insertBefore(ghostPlan.host, listWrap.firstChild || null);
          activeGhosts.push(ghostPlan.host);

          const gaHost = safeAnimate(
            ghostPlan.host,
            [
              { opacity: 1, clipPath: 'inset(0 0 0% 0)', translate: '0 0' },
              { opacity: 0, clipPath: 'inset(0 0 100% 0)', translate: '0 -8px' },
            ],
            { duration: dur, easing: COLLAPSE_EASE, fill: 'forwards' }
          );
          if (gaHost) anims.push(gaHost);

          const n = ghostPlan.clonedRows.length;
          for (let i = 0; i < n; i += 1) {
            const rowClone = ghostPlan.clonedRows[i];
            const rev = n - 1 - i;
            const a = safeAnimate(
              rowClone,
              [
                { opacity: 1, translate: '0 0', scale: '1 1' },
                { opacity: 0, translate: `0 ${-(10 + Math.min(i, 5) * 3)}px`, scale: '0.98 0.88' },
              ],
              {
                duration: Math.max(120, dur - Math.min(rev * 10, 50)),
                delay: Math.min(rev * 8, 40),
                easing: COLLAPSE_EASE,
                fill: 'forwards',
              }
            );
            if (a) anims.push(a);
          }
        }

        commitWithWatch(token, anims, listWrap.closest?.('.overflow-y-auto') || listWrap.parentElement);
      };

      // React's discrete click commit completes before this second microtask (before paint)
      Promise.resolve().then(() => Promise.resolve()).then(() => runAfterCommit(0));
    }

    function animatePluginNavSection(btn, mode) {
      const headerRow = btn.closest?.('div.group') || btn.parentElement?.parentElement;
      const listContainer = headerRow?.parentElement;
      if (!headerRow || !listContainer) return;

      const wasExpanded = ga(btn, 'aria-expanded') === 'true';
      cancelActive();
      const token = generation;

      const collectFollowing = () => {
        const out = [];
        let seen = false;
        for (const ch of listContainer.children || []) {
          if (ch === headerRow) { seen = true; continue; }
          if (seen && !ch.classList?.contains?.(GHOST_CLS)) out.push(ch);
        }
        return out;
      };

      const runAfterCommit = (attempt) => {
        if (destroyed || token !== generation || !btn.isConnected) return;
        const nowExpanded = ga(btn, 'aria-expanded') === 'true';
        if (nowExpanded === wasExpanded) {
          if (attempt < 1 && isFn(win.requestAnimationFrame)) win.requestAnimationFrame(() => runAfterCommit(attempt + 1));
          return;
        }
        if (pendingKey?.btn === btn) pendingKey = null;
        const mNow = getMotionMode();
        if (!nowExpanded || mNow === 'off') return;
        const isSubtle = mNow === 'subtle';
        const dur = isSubtle ? 200 : 300;
        const rows = collectFollowing().slice(0, MAX_ANIM_ROWS);
        const anims = [];
        lastKind = 'expand-section';
        for (let i = 0; i < rows.length; i += 1) {
          const el = rows[i];
          const target = el.classList?.contains?.('contents') && el.firstElementChild ? el.firstElementChild : el;
          trackOrigin(target);
          const a = safeAnimate(
            target,
            [
              { opacity: 0, translate: `0 ${-(10 + Math.min(i, 4) * 3)}px`, scale: '0.98 0.9' },
              { opacity: 1, translate: '0 0', scale: '1 1' },
            ],
            { duration: dur, delay: Math.min(i * (isSubtle ? 10 : 16), 80), easing: EXPAND_SPRING, fill: 'backwards' }
          );
          if (a) anims.push(a);
        }
        commitWithWatch(token, anims, listContainer.closest?.('.overflow-y-auto') || null);
      };

      Promise.resolve().then(() => Promise.resolve()).then(() => runAfterCommit(0));
    }

    const triggerForBtn = (projBtn, plugBtn, mode) => {
      if (projBtn) animateProjectFolder(projBtn, mode);
      else if (plugBtn) animatePluginNavSection(plugBtn, mode);
    };

    const onClick = (ev) => {
      if (destroyed || doc.hidden || !ev || ev.defaultPrevented || ev.button > 0) return;
      const raw = ev.target;
      const target = raw?.nodeType === 3 ? raw.parentElement : raw;
      if (!target?.closest) return;
      const projBtn = target.closest(PROJ_BTN);
      const plugBtn = !projBtn ? target.closest(PLUG_BTN) : null;
      const btn = projBtn || plugBtn;
      if (!btn) return;

      if (pendingKey && pendingKey.btn === btn && Date.now() - pendingKey.ts < 350) {
        const curExp = ga(btn, 'aria-expanded') === 'true';
        if (curExp !== pendingKey.wasExpanded || (pendingKey.key === 'Enter' && Date.now() - pendingKey.ts < 80)) { pendingKey = null; return; }
      }
      pendingKey = null;
      const mode = getMotionMode();
      if (mode === 'off') { cancelActive(); return; }
      triggerForBtn(projBtn, plugBtn, mode);
    };

    const onKeyDown = (ev) => {
      if (destroyed || doc.hidden || !ev || ev.defaultPrevented || ev.repeat || ev.isComposing || ev.keyCode === 229) return;
      if (ev.altKey || ev.ctrlKey || ev.metaKey) return;
      if (ev.key !== 'Enter' && ev.key !== ' ' && ev.code !== 'Space') return;
      const raw = ev.target;
      const target = raw?.nodeType === 3 ? raw.parentElement : raw;
      if (!target?.closest) return;
      const projBtn = target.closest(PROJ_BTN);
      const plugBtn = !projBtn ? target.closest(PLUG_BTN) : null;
      const btn = projBtn || plugBtn;
      if (!btn) return;

      const mode = getMotionMode();
      if (mode === 'off') { cancelActive(); return; }
      const wasExpanded = ga(btn, 'aria-expanded') === 'true';
      triggerForBtn(projBtn, plugBtn, mode);
      pendingKey = { btn, wasExpanded, ts: Date.now(), key: ev.key };
    };

    const onCancelEv = () => { if (!destroyed) cancelActive(); };

    win.addEventListener?.('click', onClick, true);
    win.addEventListener?.('keydown', onKeyDown, true);
    win.addEventListener?.('resize', onCancelEv, true);
    doc.addEventListener?.('visibilitychange', onCancelEv, true);

    const sync = () => {
      if (destroyed) return;
      if (ga(doc.documentElement, 'data-ag-cs-palette') === 'host') {
        cancelActive();
        sf(() => styleEl?.remove?.());
        styleEl = null;
        return;
      }
      ensureStyle();
    };
    sync();

    const destroy = () => {
      if (destroyed) return;
      destroyed = true;
      cancelActive();
      sf(() => styleEl?.remove?.());
      styleEl = null;
      sf(() => doc.getElementById?.(STYLE_ID)?.remove?.());
      sf(() => doc.querySelectorAll?.('.' + GHOST_CLS)?.forEach?.((n) => n.remove?.()));
      sf(() => win.removeEventListener?.('click', onClick, true));
      sf(() => win.removeEventListener?.('keydown', onKeyDown, true));
      sf(() => win.removeEventListener?.('resize', onCancelEv, true));
      sf(() => doc.removeEventListener?.('visibilitychange', onCancelEv, true));
      if (ACT.get(doc) === ctl) ACT.delete(doc);
    };

    const ctl = {
      styleId: STYLE_ID,
      sync,
      cancel: cancelActive,
      getDebugState: () => ({
        destroyed,
        mode: getMotionMode(),
        styleMounted: Boolean(doc.getElementById?.(STYLE_ID)),
        activeAnimations: activeAnims.length,
        activeGhosts: activeGhosts.length,
        animCount,
        lastKind,
      }),
      destroy,
      dispose: destroy,
    };

    ACT.set(doc, ctl);
    return ctl;
  }

  const dispose = (d, w) => {
    const doc = rDoc(d, w);
    const c = doc && ACT.get(doc);
    if (c) { c.destroy(); return; }
    if (doc) {
      sf(() => doc.getElementById?.(STYLE_ID)?.remove?.());
      sf(() => doc.querySelectorAll?.('.' + GHOST_CLS)?.forEach?.((n) => n.remove?.()));
    }
  };

  return Object.freeze({
    STYLE_ID,
    GHOST_CLS,
    EXPAND_SPRING,
    COLLAPSE_EASE,
    mountSwissFolderMotion,
    dispose,
  });
});
