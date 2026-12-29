// Added 2026-12-27 (minimalist-traditional-agy-suite): Ch32 Swiss Dock/Bridge icon branding & live observer (__agPrismSwissBrandRuntime).
// Strict 0 DOM HTML-sink writes / 0 :has() / <= 40 KB.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissBrandRuntime = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissBrandRuntime = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (G) {
  'use strict';

  const RT_OBS = new WeakMap();
  const qs = (r, s) => r?.querySelector?.(s);
  const sa = (e, k, v) => e?.setAttribute?.(k, String(v));
  const getDockSr = (d) => { try { return qs(d, '[data-testid="ag-prism-dock-host"]')?.shadowRoot || null; } catch { return null; } };
  const getSuite = (w) => w?.__agPrismSwissSettingsSuite || G.__agPrismSwissSettingsSuite || null;

  function stampDockIcons(doc, win, isSwiss) {
    if (!doc) return;
    const suite = getSuite(win);
    const mkBrandIcon = suite?.mkBrandIcon;
    try {
      const trig = qs(doc, '[data-testid="ag-prism-dock-trigger"]');
      if (trig) {
        if (!isSwiss) {
          trig.querySelectorAll?.('[data-ag-swiss-brand-icon="1"]')?.forEach?.((n) => n.remove?.());
          trig.querySelectorAll?.('[data-ag-swiss-orig-icon]')?.forEach?.((s) => {
            s.hidden = false;
            s.removeAttribute?.('hidden');
            s.removeAttribute?.('data-ag-swiss-orig-icon');
          });
        } else if (typeof mkBrandIcon === 'function' && !qs(trig, '[data-ag-swiss-brand-icon="1"]')) {
          const orig = Array.from(trig.children || []).find((c) => String(c?.tagName || '').toLowerCase() === 'svg' && !c.hasAttribute?.('data-swiss-mark')) || qs(trig, 'svg:not([data-swiss-mark])');
          if (orig) { orig.hidden = true; sa(orig, 'hidden', ''); sa(orig, 'data-ag-swiss-orig-icon', '1'); }
          const ico = mkBrandIcon(doc, 18);
          if (ico) { sa(ico, 'data-ag-swiss-brand-icon', '1'); trig.appendChild(ico); }
        }
      }
    } catch {}
    try {
      const sr = getDockSr(doc);
      if (sr) {
        const hd = qs(sr, '.dock-head-top'), ttl = hd && qs(hd, '.dock-title');
        if (!isSwiss) {
          sr.querySelectorAll?.('[data-ag-swiss-brand-icon="1"]')?.forEach?.((n) => n.remove?.());
        } else if (typeof mkBrandIcon === 'function' && hd && ttl && !qs(hd, '[data-ag-swiss-brand-icon="1"]')) {
          const ico = mkBrandIcon(doc, 18);
          const row = ttl.parentNode || hd;
          if (ico && row) { sa(ico, 'data-ag-swiss-brand-icon', '1'); ico.style && (ico.style.flex = 'none'); row.insertBefore(ico, ttl); }
        }
      }
    } catch {}
    try {
      const sec = doc.getElementById?.('ag-cs-settings-sec');
      if (sec && sec.getAttribute?.('data-ag-prism-settings-bridge') === '1') {
        const box = qs(sec, 'div'), hEl = box && qs(box, 'b');
        if (!isSwiss) {
          sec.querySelectorAll?.('[data-ag-swiss-brand-icon="1"]')?.forEach?.((n) => n.remove?.());
        } else if (typeof mkBrandIcon === 'function' && box && hEl && !qs(sec, '[data-ag-swiss-brand-icon="1"]')) {
          const ico = mkBrandIcon(doc, 18);
          if (ico) { sa(ico, 'data-ag-swiss-brand-icon', '1'); ico.style && (ico.style.marginRight = '6px', ico.style.verticalAlign = 'middle'); box.insertBefore(ico, hEl); }
        }
      }
    } catch {}
  }

  function syncRuntime(docOv, winOv, cfgOv) {
    const doc = docOv || (typeof document < 'u' ? document : G?.document || null);
    if (!doc) return false;
    const win = winOv || doc.defaultView || (typeof window < 'u' ? window : G);
    const suite = getSuite(win);
    const cfg = cfgOv && typeof cfgOv === 'object' ? cfgOv : (win?.__agPrism?.getState?.()?.cfg || {});
    const pal = String(cfg.palette || doc.documentElement?.getAttribute?.('data-ag-cs-palette') || 'obsidian');
    const isSwiss = pal !== 'host';
    const lang = cfg.language || cfg.lang || doc.documentElement?.getAttribute?.('data-ag-cs-lang') || 'zh-CN';
    const patchBatch = (p) => {
      try { win?.__agPrismSetting?.(JSON.stringify({ action: 'patch-batch', entries: p })); } catch {}
    };
    let inApply = false;
    const applyAll = (cNow) => {
      if (inApply) return;
      inApply = true;
      try {
        const pNow = String(cNow.palette || doc.documentElement?.getAttribute?.('data-ag-cs-palette') || 'obsidian');
        const sw = pNow !== 'host';
        const lNow = cNow.language || cNow.lang || doc.documentElement?.getAttribute?.('data-ag-cs-lang') || lang;
        try { win?.__agPrismSwissV243Compat?.sync?.(doc); } catch {}
        try { (win?.__agPrismSwissDockOverrides || G.__agPrismSwissDockOverrides)?.sync?.(win, sw); } catch {}
        stampDockIcons(doc, win, sw);
        const sec = doc.getElementById?.('ag-cs-settings-sec');
        if (sec && suite?.sync) suite.sync(sec, { doc, win, lang: lNow, effVal: (k) => cNow[k], saveSettingsBatch: patchBatch });
        const peOn = cNow.promptEnhancer === 'on' || cNow.promptEnhancer === true;
        const aiHidden = String(cNow.hiddenDockTabs || '').split(',').map((s) => s.trim()).includes('ai');
        if (sw && peOn && cNow.features?.ai !== false && !aiHidden && !doc.getElementById?.('ag-prism-swiss-studio-bar') && qs(doc, '[data-testid="agent-input-box"],[data-testid="composer-editor"],.surface-composer')) {
          try { win?.__agPrismSwissSuite?.ensureRail?.(); } catch {}
        }
      } finally {
        inApply = false;
      }
    };
    if (!isSwiss) {
      try { const rec = RT_OBS.get(doc); if (rec) { rec.stop(); RT_OBS.delete(doc); } } catch {}
      try { (win?.__agPrismSwissDockOverrides || G.__agPrismSwissDockOverrides)?.dispose?.(win); } catch {}
      try { suite?.dispose?.(doc, win); } catch {}
      stampDockIcons(doc, win, false);
      return true;
    }
    try { suite?.registerDockSlot?.(win); } catch {}
    applyAll(cfg);
    const obsTarget = doc.body || doc.documentElement;
    const prevRec = RT_OBS.get(doc);
    if (prevRec) {
      prevRec.cfg = cfg;
    } else if (obsTarget) {
      let timer = 0;
      const rec = { cfg, stop: () => {} };
      const sched = () => {
        if (timer) return;
        timer = setTimeout(() => { timer = 0; applyAll(win?.__agPrism?.getState?.()?.cfg || rec.cfg); }, 180);
        timer?.unref?.();
      };
      const bus = win?.__agPrismDomBus || G.__agPrismDomBus;
      let off = null;
      if (typeof bus?.subscribe === 'function') {
        off = bus.subscribe('swiss-brand-sync', sched, { doc, win, priority: 'low', throttleMs: 250, ignoreEditor: true });
      } else if (typeof win?.MutationObserver === 'function') {
        const mo = new win.MutationObserver(sched);
        mo.observe(obsTarget, { childList: true, subtree: true });
        off = () => mo.disconnect();
      }
      rec.stop = () => { if (timer) { clearTimeout(timer); timer = 0; } try { off?.(); } catch {} };
      RT_OBS.set(doc, rec);
    }
    return true;
  }

  function dispose(docOv, winOv) {
    const doc = docOv || (typeof document < 'u' ? document : null);
    const win = winOv || (typeof window < 'u' ? window : G);
    try { const rec = doc && RT_OBS.get(doc); if (rec) { rec.stop(); RT_OBS.delete(doc); } } catch {}
    try { (win?.__agPrismSwissDockOverrides || G.__agPrismSwissDockOverrides)?.dispose?.(win); } catch {}
    stampDockIcons(doc, win, false);
  }

  return Object.freeze({ stampDockIcons, syncRuntime, dispose });
});
