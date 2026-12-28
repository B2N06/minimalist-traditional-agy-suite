// Minimalist Traditional-Color Suite -- Swiss Theme Gallery (Built-in Traditional-Color Presets & Fine-Tuning Studio)
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;
  const A = Array.isArray, S = String, Fn = (v) => typeof v === 'function', O = (v) => Boolean(v && typeof v === 'object' && !A(v));
  const STYLE_ID = 'ag-prism-theme-gallery-css';

  const SWISS_BASE = Object.freeze({
    themeId: 'classic',
    homeRipple: false,
    homeGlow: false,
    ripple: 'off',
    convRipple: 'off',
    mascot: 'off',
    promptEnhancer: 'on',
    contextGuard: 'on',
    compactThreshold: '80',
    telemetryModule: 'on',
    telemetryQuotaMode: 'both',
    telemetryMetrics: 'five,week,flow,context',
    telemetryVialMode: 'bar',
    hostLocalization: 'auto',
    'themeAutoUpdate': false,
    'preAstraPalette': '',
  });

  const SWISS_THEMES = Object.freeze([
    Object.freeze({
      id: 'xuanmo',
      nameKey: 'swXuanmoName',
      tagKey: 'swXuanmoTag',
      patch: Object.freeze({
        ...SWISS_BASE,
        palette: 'obsidian',
        themeOverride: 'dark',
        lightPreset: 'alabaster',
        accentTone: 'follow',
        darkAuraStyle: 'prism',
        darkAura: 'balanced',
        ambientIntensity: '70',
      }),
      matches: (cfg, isDark) => isDark && (cfg.palette || 'obsidian') === 'obsidian' && (cfg.themeId || 'classic') === 'classic',
    }),
    Object.freeze({
      id: 'xuanzhi',
      nameKey: 'swXuanzhiName',
      tagKey: 'swXuanzhiTag',
      patch: Object.freeze({
        ...SWISS_BASE,
        palette: 'obsidian',
        themeOverride: 'light',
        lightPreset: 'crystal',
        accentTone: 'follow',
        darkAuraStyle: 'prism',
        darkAura: 'balanced',
        ambientIntensity: '70',
      }),
      matches: (cfg, isDark) => !isDark && (cfg.palette || 'obsidian') !== 'host' && (cfg.lightPreset || 'crystal') !== 'alabaster' && (cfg.themeId || 'classic') === 'classic',
    }),
    Object.freeze({
      id: 'songci',
      nameKey: 'swSongciName',
      tagKey: 'swSongciTag',
      patch: Object.freeze({
        ...SWISS_BASE,
        palette: 'obsidian',
        themeOverride: 'light',
        lightPreset: 'alabaster',
        accentTone: 'cobalt',
        darkAuraStyle: 'neon',
        darkAura: 'balanced',
        ambientIntensity: '70',
      }),
      matches: (cfg, isDark) => !isDark && (cfg.palette || 'obsidian') !== 'host' && cfg.lightPreset === 'alabaster' && (cfg.themeId || 'classic') === 'classic',
    }),
    Object.freeze({
      id: 'jiaocha',
      nameKey: 'swJiaochaName',
      tagKey: 'swJiaochaTag',
      patch: Object.freeze({
        ...SWISS_BASE,
        palette: 'warm',
        themeOverride: 'dark',
        lightPreset: 'alabaster',
        accentTone: 'amber',
        darkAuraStyle: 'neon',
        darkAura: 'balanced',
        ambientIntensity: '70',
      }),
      matches: (cfg, isDark) => isDark && cfg.palette === 'warm' && (cfg.themeId || 'classic') === 'classic',
    }),
    Object.freeze({
      id: 'host',
      nameKey: 'swHostName',
      tagKey: 'swHostTag',
      patch: Object.freeze({
        themeId: 'classic',
        palette: 'host',
        themeOverride: 'auto',
        themeAutoUpdate: false,
        preAstraPalette: '',
      }),
      matches: (cfg) => cfg.palette === 'host',
    }),
  ]);

  const getMod = (w, gk, rel, fn) => {
    const m = w?.[gk] || G[gk] || null;
    if (m && Fn(m[fn])) return m;
    if (typeof require === 'function') { try { const r = require(rel); if (r && Fn(r[fn])) return r; } catch {} }
    return null;
  };
  const getCovers = (w) => getMod(w, '__agPrismThemeCovers', './dock-theme-covers.js', 'renderThemeCover');
  const lt = (c, k, v) => { const m = getCovers(c?.win || G.window || G); return Fn(m?.lt) ? m.lt(c, k, v) : S(k || ''); };
  const resolveThemeId = (p) => {
    const ex = typeof p?.themeId === 'string' ? p.themeId.trim() : '';
    if (ex) return ex;
    const id = S(p?.id || '').trim();
    return id.startsWith('theme-') && id.length > 6 ? id.slice(6) : id;
  };
  const resolveDark = (c, cfg) => {
    if (Fn(c?.isDark)) { try { const v = c.isDark(); if (typeof v === 'boolean') return v; } catch {} }
    const o = S(cfg?.themeOverride || '').trim();
    if (o === 'dark' || o === 'light') return o === 'dark';
    const st = c?.state || {}, cd = st.resolvedTheme || st.effectiveTheme || st.hostTheme || st.activeTheme || st.theme;
    if (cd === 'light' || cd === 'dark') return cd === 'dark';
    try { const a = (c?.doc || G.document)?.documentElement?.getAttribute?.('data-ag-cs-theme'); if (a === 'light' || a === 'dark') return a === 'dark'; } catch {}
    return true;
  };
  const isWallpaperOn = (c, externalOnly = false) => {
    const st = c?.state || {}, sw = (c?.store || G.__agPrismDockStore)?.getState?.()?.wallpaper;
    const on = Boolean(st.wallpaper?.config?.enabled || st.wallpaper?.enabled || sw?.config?.enabled || sw?.enabled || (() => {
      try {
        const h = (c?.doc || G.document)?.documentElement, l = h?.getAttribute?.('data-ag-wp-live');
        return h?.getAttribute?.('data-ag-prism-wallpaper') === 'on' || l === '1' || l === 'dark' || l === 'light';
      } catch { return false; }
    })());
    if (!on || !externalOnly) return on;
    try {
      const ws = (c?.win || G.window || G).__agPrismWallpaper?.getState?.();
      if (ws && ws.activeSlot?.source?.kind === 'builtin') return false;
    } catch {}
    return true;
  };
  const ensureGalleryStyle = (c, hostEl) => {
    try {
      const doc = c?.doc || hostEl?.ownerDocument || G.document, css = getCovers(c?.win || G.window || G)?.GAL_CSS || '';
      if (!doc || !css || !Fn(doc.createElement)) return;
      const rn = Fn(hostEl?.getRootNode) ? hostEl.getRootNode() : null;
      const box = (rn && rn !== hostEl && (rn.host || rn.nodeType === 11)) ? rn : (c?.shadow && Fn(c.shadow.appendChild) ? c.shadow : doc.head);
      if (!box || !Fn(box.appendChild)) return;
      let s = (Fn(box.getElementById) ? box.getElementById(STYLE_ID) : null) || (Fn(box.querySelector) ? box.querySelector(`#${STYLE_ID}`) : null);
      if (!s) { s = doc.createElement('style'); s.id = STYLE_ID; s.setAttribute?.('data-ag-prism-owned', '1'); s.textContent = css; box.appendChild(s); }
      else if (s.textContent !== css) s.textContent = css;
    } catch {}
  };
  function elFactory(c) {
    const doc = c?.doc || G.document;
    return (tag, props = null, ...children) => {
      if (Fn(c?.el)) return c.el(tag, props, ...children);
      const node = doc.createElement(tag);
      if (props) {
        for (const [k, v] of Object.entries(props)) {
          if (v === undefined || v === null) continue;
          if (k === 'text') node.textContent = S(v);
          else if (k === 'class') node.className = S(v);
          else if (k === 'style' && O(v)) Object.assign(node.style, v);
          else if (k === 'disabled') { node.disabled = Boolean(v); if (v) node.setAttribute(k, ''); }
          else if (k.startsWith('on') && Fn(v)) node.addEventListener(k.slice(2).toLowerCase(), v);
          else node.setAttribute(k, v === true ? '' : S(v));
        }
      }
      for (const ch of children.flat()) if (ch) node.appendChild(typeof ch === 'string' ? doc.createTextNode(ch) : ch);
      return node;
    };
  }

  function renderThemeGallery(ctx, hostEl, helpers = {}) {
    if (!ctx || !hostEl) return null;
    ensureGalleryStyle(ctx, hostEl);
    const el = elFactory(ctx), win = ctx.win || G.window || G, doc = ctx.doc || hostEl.ownerDocument || G.document;
    const covers = getCovers(win), uS = helpers.uiState || (helpers.uiState = {});
    const tL = (k, v) => lt(ctx, k, v);
    const dv = (cls, props, ...kids) => el('div', { class: cls, ...props }, ...kids);
    const sp = (cls, text, props) => el('span', { class: cls, ...(text != null ? { text } : null), ...props });
    const bt = (cls, text, onClick, props) => el('button', { type: 'button', class: cls, text, ...(onClick ? { onClick } : null), ...props });
    let destroyed = false;
    const getCfg = () => ctx.state?.config || ctx.config || {};
    const stopEv = (ev) => { ev?.stopPropagation?.(); };

    const disableWallpaperForSwiss = (targetOv) => {
      if (!isWallpaperOn(ctx, false)) return;
      try {
        const wc = win?.__agPrismWallpaper || G.__agPrismWallpaper;
        if (Fn(wc?.applyConfig)) wc.applyConfig({ ...(wc.getState?.() || null), enabled: false });
      } catch {}
      try {
        const h = doc?.documentElement;
        h?.removeAttribute?.('data-ag-prism-wallpaper');
        h?.removeAttribute?.('data-ag-wp-live');
      } catch {}
      const payload = { enabled: false, preWallpaperTheme: targetOv || 'auto', slot: 'dark', slotKey: 'dark' };
      try {
        const nextWp = (ctx.store || G.__agPrismDockStore)?.setWallpaperState?.({ enabled: false, preWallpaperTheme: payload.preWallpaperTheme });
        if (ctx.state) {
          if (nextWp && O(nextWp)) ctx.state.wallpaper = nextWp;
          else if (O(ctx.state.wallpaper)) {
            ctx.state.wallpaper.enabled = false;
            if (O(ctx.state.wallpaper.config)) ctx.state.wallpaper.config.enabled = false;
          }
        }
      } catch {}
      if (Fn(ctx.callWallpaper)) void Promise.resolve(ctx.callWallpaper('save-config', payload)).catch(() => null);
    };

    const applySwissTheme = async (theme) => {
      if (!theme || !Fn(ctx.patchConfig)) return;
      const seq = (uS.applySeq = (uS.applySeq || 0) + 1);
      const patch = { ...theme.patch };
      if (theme.id !== 'host') disableWallpaperForSwiss(patch.themeOverride);
      const useToggle = Boolean(patch.themeOverride && Fn(ctx.setThemeMode));
      if (useToggle) {
        const { themeOverride, ...rest } = patch;
        if (Object.keys(rest).length) await Promise.resolve(ctx.patchConfig(rest, { rerender: false })).catch(() => null);
        if (seq !== uS.applySeq) return;
        try { await Promise.resolve(ctx.setThemeMode(themeOverride)); } catch {}
      } else {
        await Promise.resolve(ctx.patchConfig(patch)).catch(() => null);
      }
      if (seq !== uS.applySeq) return;
      if (ctx.state?.config) Object.assign(ctx.state.config, patch);
      try { win?.__agPrismSwissSuite?.sync?.(patch); } catch {}
      try { win?.__agPrismSwissV243Compat?.sync?.(doc); } catch {}
      if (destroyed) return;
      if (Fn(ctx.refresh)) ctx.refresh({ skipHydrate: true }); else redraw();
    };

    const patchForTheme = (_tid, entries) => {
      if (!Fn(ctx.patchConfig) || !O(entries)) return Promise.resolve(null);
      return Promise.resolve(ctx.patchConfig({ themeId: 'classic', ...entries }));
    };

    const reqDetail = S(helpers.detailThemeId || ctx.state?.activeSubtab || '').trim().toLowerCase();
    const isValidDetail = (tid) => tid === 'classic' || SWISS_THEMES.some((t) => t.id === tid);
    if (reqDetail && isValidDetail(reqDetail)) { if (uS.detailThemeId !== reqDetail) uS.detailThemeId = reqDetail; }
    else if (reqDetail === '' && uS.detailThemeId && !isValidDetail(uS.detailThemeId)) uS.detailThemeId = '';

    const openDetail = (tid) => { uS.detailThemeId = tid; uS.lastTransition = 'push'; ctx.onSubtabChange?.(tid); redraw(); };
    const closeDetail = () => { uS.detailThemeId = ''; uS.lastTransition = 'pop'; ctx.onSubtabChange?.(''); redraw(); };
    const unmountAll = () => { destroyed = true; if (uS.liveView?.hostEl === hostEl) uS.liveView = null; };
    if (Fn(ctx.onCleanup)) ctx.onCleanup(unmountAll);
    else if (Fn(ctx.onTabCleanup)) ctx.onTabCleanup(unmountAll);

    const bindCardNav = (card, tid) => {
      card.setAttribute('role', 'button'); card.setAttribute('tabindex', '0');
      card.addEventListener('click', () => openDetail(tid));
      card.addEventListener('keydown', (ev) => { if (!ev || ev.isComposing || ev.keyCode === 229) return; if (ev.key === 'Enter' || ev.key === ' ' || ev.code === 'Space') { ev.preventDefault?.(); openDetail(tid); } });
    };

    const mkCoverBox = (tid, cfg, isDark, pills) => {
      const box = dv('pd-theme-cover', { 'data-testid': `pd-theme-cover-${tid}`, 'data-cover-tone': `swiss-${tid}` });
      const svg = covers?.renderThemeCover?.(doc, { themeId: tid, isDark, palette: cfg.palette, lightPreset: cfg.lightPreset, accentTone: cfg.accentTone }) || null;
      if (svg) box.appendChild(svg);
      if (pills.length) box.appendChild(dv('pd-cover-badges', null, ...pills));
      return box;
    };

    const renderListView = (wrap) => {
      const cfg = getCfg(), isDark = resolveDark(ctx, cfg);
      wrap.appendChild(dv('pd-theme-sec-head', null, el('h4', { class: 'pd-theme-sec-title', text: `01 / ${tL('secTitle')}` })));
      for (const theme of SWISS_THEMES) {
        const isAct = theme.matches(cfg, isDark);
        const right = isAct
          ? el('span', { class: 'pd-theme-active-chip', 'data-testid': `pd-theme-active-${theme.id}` }, tL('activeBadge'), sp('pd-theme-active-chev', '\u203a', { 'aria-hidden': 'true' }))
          : bt('btn-primary', tL('enableBtn'), (ev) => { stopEv(ev); void applySwissTheme(theme); }, { 'data-theme-action': `enable-${theme.id}`, 'data-testid': `pd-theme-enable-${theme.id}` });
        const card = dv(`pd-theme-card is-clickable${isAct ? ' is-active' : ''}`, { 'data-theme-id': theme.id, 'data-testid': `pd-theme-card-${theme.id}` },
          mkCoverBox(theme.id, cfg, isDark, [sp('pd-cover-pill', tL('builtinBadge'))]),
          dv('pd-theme-foot', null,
            dv('pd-theme-meta', null,
              dv('pd-theme-title-row', null, el('strong', { class: 'pd-theme-name', text: tL(theme.nameKey) })),
              el('p', { class: 'pd-theme-tagline', text: tL(theme.tagKey) })
            ),
            dv('pd-theme-act', null, right)
          )
        );
        bindCardNav(card, theme.id);
        wrap.appendChild(card);
      }
    };

    const renderDetailView = (wrap, tid) => {
      const cfg = getCfg(), isDark = resolveDark(ctx, cfg);
      const theme = tid === 'classic'
        ? (SWISS_THEMES.find((t) => t.matches(cfg, isDark)) || SWISS_THEMES[0])
        : (SWISS_THEMES.find((t) => t.id === tid) || SWISS_THEMES[0]);
      const isAct = theme.matches(cfg, isDark);
      const titleText = tid === 'classic' ? tL('classicName') : tL(theme.nameKey);
      const acts = [];
      if (!isAct) {
        acts.push(bt('btn-primary', tL('enableThisBtn'), () => void applySwissTheme(theme), { 'data-theme-action': `enable-${theme.id}`, 'data-testid': 'pd-theme-detail-enable' }));
      }
      const stB = sp(`micro-badge${isAct ? ' is-ok' : ''}`, tL(isAct ? 'activeBadge' : 'previewBadge'), { 'data-testid': 'pd-theme-detail-status' });
      wrap.appendChild(dv('pd-detail-bar', { 'data-testid': `pd-theme-detail-${tid}`, 'data-theme-detail-id': tid },
        dv('pd-detail-nav', null, bt('pd-detail-back', `\u2190 ${tL('backAll')}`, closeDetail, { 'data-testid': 'pd-theme-detail-back' }), acts.length ? dv('pd-detail-actions', null, ...acts) : null),
        dv('pd-detail-head', null, dv('pd-detail-title-wrap', null, el('h3', { class: 'pd-detail-title', text: titleText }), stB))
      ));
      const body = dv('pd-detail-body');
      covers?.renderClassicDetail?.(body, ctx, { isDark, isWallpaperOn: isWallpaperOn(ctx, true), patchForTheme, colorsTitle: tL('colorsSec'), shapeTitle: tL('shapeSec') });
      wrap.appendChild(body);
    };

    const renderInto = (container) => {
      while (container.firstChild) container.removeChild(container.firstChild);
      const tr = uS.lastTransition || ''; uS.lastTransition = '';
      const wrap = dv(`pd-theme-gallery${tr === 'push' ? ' is-push' : tr === 'pop' ? ' is-pop' : ''}`, { 'data-testid': 'dock-theme-gallery', 'data-theme-view': uS.detailThemeId ? 'detail' : 'list' });
      container.appendChild(wrap);
      if (uS.detailThemeId) renderDetailView(wrap, uS.detailThemeId);
      else renderListView(wrap);
    };
    const redraw = () => { if (!destroyed) renderInto(hostEl); };
    uS.liveView = { hostEl, ctx, render: redraw, isAlive: () => !destroyed };
    renderInto(hostEl);
    return { unmount: unmountAll, rerender: redraw };
  }

  const api = { renderThemeGallery, resolveThemeId, SWISS_THEMES };
  if (typeof module === 'object' && module.exports) module.exports = api;
  G.__agPrismThemeGallery = api;
  if (typeof window !== 'undefined' && window) window.__agPrismThemeGallery = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
