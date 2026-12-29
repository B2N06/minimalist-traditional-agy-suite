// Added 2026-12-21 (minimalist-traditional-agy-suite): Personal Swiss Traditional-Color Settings Suite.
// Replaces Obsidian Prism branding/copy/icons with Swiss Traditional-Color suite & registers Prism Dock slot.
// Strict 0 DOM HTML-sink writes / 0 backdrop-filter / <= 800 lines / <= 40 KB; preserves GPL-3.0 About/NOTICE credits.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissSettingsSuite = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissSettingsSuite = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const DATA = G.__agPrismSwissSettingsData || (typeof window !== 'undefined' && window.__agPrismSwissSettingsData) || (typeof require === 'function' ? require('./swiss-settings-data.js') : null);
  const {
    STYLE_ID, SUITE_CARD_ATTR, DOCK_SLOT_ID, ORIG_ATTR, LEGACY_KEYS, COMPACT_THRESHOLDS, SPRING_FEELS,
    PERSONAL_PRESETS, LOCALES, I18N, ROW_COPY, SUITE_CSS, tx, pickPair, mkBrandIcon,
  } = DATA;
  const isFn = v => typeof v === 'function', isObj = v => !!(v && typeof v === 'object' && !Array.isArray(v));
  const ALLOC_CACHE = new WeakMap();
  const ALLOC_CACHE_TTL_MS = 60000;
  let rpcReqSeq = 900000;
  const nextRpcId = () => ((rpcReqSeq = (rpcReqSeq + 1) % 2000000000 || 900001));
  const mk = (d, t, c, x) => { const n = d.createElement(t); if (c) n.className = c; if (x != null) n.textContent = '' + x; return n; };
  const sa = (e, k, v) => e?.setAttribute?.(k, String(v)), qs = (r, s) => r?.querySelector?.(s);

  function ensureStyle(doc, tr = null) {
    if (!doc) return;
    const mt = (p, f) => { if (!p || typeof p.appendChild !== 'function') return; let st = f(); if (!st) { st = doc.createElement('style'); st.id = STYLE_ID; st.textContent = SUITE_CSS; p.appendChild(st); } else if (st.textContent !== SUITE_CSS) st.textContent = SUITE_CSS; };
    if (doc.head) mt(doc.head, () => doc.getElementById?.(STYLE_ID) || null);
    if (tr && tr !== doc && tr !== doc.head) mt(tr, () => tr.getElementById?.(STYLE_ID) || qs(tr, '#' + STYLE_ID) || null);
  }

  const getDockSr = d => { try { return qs(d, '[data-testid="ag-prism-dock-host"]')?.shadowRoot || null; } catch { return null; } };
  const readCfgVal = (c, k, fb) => {
    try { if (typeof c?.effVal === 'function') { const v = c.effVal(k, c.lang); if (v != null) return v; } } catch {}
    try { const cfg = (c?.win || G).__agPrism?.getState?.()?.cfg; if (cfg && Object.prototype.hasOwnProperty.call(cfg, k)) return cfg[k]; } catch {}
    return fb;
  };
  const withAiFeatureUnblocked = (c, p) => {
    if (!p || p.promptEnhancer !== 'on') return p;
    const nx = { ...p }, cf = readCfgVal(c, 'features', null);
    if (cf && typeof cf === 'object' && cf.ai === false) nx.features = { ...cf, ai: true };
    const rh = readCfgVal(c, 'hiddenDockTabs', ''), ls = (Array.isArray(rh) ? rh : String(rh || '').split(',')).map(s => String(s || '').trim()).filter(Boolean);
    if (ls.includes('ai')) nx.hiddenDockTabs = ls.filter(t => t !== 'ai').join(',');
    return nx;
  };
  const disableWpForSwiss = (w, d, ov) => {
    const h = d?.documentElement;
    const on = h && (h.getAttribute?.('data-ag-prism-wallpaper') === 'on' || /^(?:1|dark|light)$/.test(h.getAttribute?.('data-ag-wp-live') || ''));
    if (!on) return;
    try { const wc = w?.__agPrismWallpaper || G.__agPrismWallpaper; wc?.applyConfig?.({ ...(wc.getState?.() || null), enabled: !1 }); } catch {}
    try { h.removeAttribute?.('data-ag-prism-wallpaper'); h.removeAttribute?.('data-ag-wp-live'); } catch {}
    const pre = ov || 'auto', pay = { enabled: !1, preWallpaperTheme: pre, slot: 'dark', slotKey: 'dark' };
    try { const dk = w?.__agPrismDock || G.__agPrismDock; if (isFn(dk?.syncWp)) dk.syncWp({ enabled: !1, preWallpaperTheme: pre }); else (w?.__agPrismDockStore || G.__agPrismDockStore)?.setWallpaperState?.({ enabled: !1, preWallpaperTheme: pre }); } catch {}
    try { const f = w?.__agPrismWallpaperCall || G.__agPrismWallpaperCall; if (isFn(f)) f(JSON.stringify({ id: nextRpcId(), action: 'save-config', payload: pay })); } catch {}
  };
  const applyPatch = (c, p) => {
    if (!isObj(p)) return;
    const fp = withAiFeatureUnblocked(c, p), w = c?.win || G, d = c?.doc || w?.document || G?.document;
    if (fp.palette && fp.palette !== 'host') disableWpForSwiss(w, d, fp.themeOverride);
    const tg = fp.themeOverride && isFn(w?.__agPrismToggleTheme) ? w.__agPrismToggleTheme : null;
    const batch = tg ? Object.fromEntries(Object.entries(fp).filter(([k]) => k !== 'themeOverride')) : fp;
    try {
      if (Object.keys(batch).length) {
        if (isFn(c?.saveSettingsBatch)) c.saveSettingsBatch(batch);
        else if (isFn(c?.patchConfig)) c.patchConfig(batch);
        else if (isFn(c?.saveSetting)) for (const [k, v] of Object.entries(batch)) c.saveSetting(k, v);
      }
      if (tg) {
        tg(fp.themeOverride);
        try { if (w?.__agPrismDock?.getState?.()?.open) w.__agPrismDock.refresh?.({ skipHydrate: !0 }); } catch {}
      }
    } catch {}
  };
  const detectActivePreset = c => {
    const pal = String(readCfgVal(c, 'palette', 'obsidian'));
    if (pal === 'host') return 'host';
    if (String(readCfgVal(c, 'promptEnhancer', 'off')) !== 'on' || String(readCfgVal(c, 'contextGuard', 'off')) !== 'on') return '';
    let th = String(readCfgVal(c, 'themeOverride', 'auto'));
    if (th !== 'dark' && th !== 'light') th = (c?.doc || G?.document)?.documentElement?.getAttribute?.('data-ag-cs-theme') === 'light' ? 'light' : 'dark';
    if (th === 'dark') return pal === 'warm' ? 'jiaocha' : 'xuanmo';
    const lp = String(readCfgVal(c, 'lightPreset', 'alabaster'));
    return lp === 'crystal' ? 'xuanzhi' : lp === 'alabaster' ? 'songci' : '';
  };
  const RPC_MAPS = new WeakMap();
  function callRawRpc(win, rk, fn, py, ms, ok, to) {
    let mp = RPC_MAPS.get(win); if (!mp) RPC_MAPS.set(win, mp = Object.create(null));
    let reg = mp[rk];
    if (!reg) {
      const m = new Map();
      let inD = 0;
      reg = mp[rk] = { m, prev: win[rk], disp: null };
      reg.disp = (rid, r) => { const e = m.get(Number(rid)); if (e) { m.delete(Number(rid)); clearTimeout(e.tm); e.ok(r); return; } if (inD || !isFn(reg.prev)) return; inD = 1; try { reg.prev(rid, r); } finally { inD = 0; } };
      win[rk] = reg.disp;
    } else if (win[rk] !== reg.disp) { reg.prev = win[rk]; win[rk] = reg.disp; }
    const id = nextRpcId(), tm = setTimeout(() => { if (!reg.m.delete(id)) return; to(); }, ms); tm?.unref?.();
    reg.m.set(id, { ok, tm });
    try { fn(JSON.stringify({ id, ...py })); } catch (e) { if (reg.m.delete(id)) { clearTimeout(tm); ok({ ok: !1, reason: String(e?.message || e) }); } }
  }
  const applyFlowResult = (r, bg, st) => {
    const fc = r?.flowCredits;
    if (fc?.ok && Number.isFinite(fc.credits)) { if (bg) bg.textContent = `Flow ${fc.credits} cr`; if (st) st.textContent = `Flow 实时积分已刷新：${fc.credits} 积分（profile: ${fc.profile || 'default'}）`; }
    else if (st) st.textContent = `Flow 状态：${fc?.status || 'unavailable'}（${fc?.reason || '未登录或网络超时'}）`;
  };
  function requestFlowRefresh(w, bg, st) {
    const b = w?.__agPrismMetricsBridge || G.__agPrismMetricsBridge;
    if (isFn(b?.getMetrics)) {
      if (st) st.textContent = '正在零浏览器直连刷新 Google Flow 积分…';
      return void Promise.resolve(b.getMetrics({ flowRefresh: !0, force: !0 })).then(r => applyFlowResult(r, bg, st), e => { if (st) st.textContent = `Flow 刷新异常：${String(e?.message || e)}`; });
    }
    const call = w?.__agPrismMetricsCall || G.__agPrismMetricsCall || w?.__agPrismMetrics || G.__agPrismMetrics;
    if (!isFn(call)) { if (st) st.textContent = 'Flow RPC 通道未连接（请确认守护进程运行中）'; return; }
    if (st) st.textContent = '正在零浏览器直连刷新 Google Flow 积分…';
    callRawRpc(w, '__agPrismMetricsResolve', call, { input: { flowRefresh: !0 } }, 22000, r => applyFlowResult(r, bg, st), () => { if (st?.textContent.includes('正在')) st.textContent = '刷新请求超时或后台执行中，稍后自动更新'; });
  }
  function callStudioAction(w, a, inp, cb) {
    const b = w?.__agPrismRepoBridge || G.__agPrismRepoBridge, raw = w?.__agPrismRepoCall || G.__agPrismRepoCall || w?.__agPrismRepo || G.__agPrismRepo, py = { action: a, input: inp || {} };
    const fail = e => cb({ ok: !1, reason: String(e?.message || e) });
    if (isFn(b)) return void Promise.resolve(b(py)).then(cb, fail);
    if (isFn(b?.call)) return void Promise.resolve(b.call(py)).then(cb, fail);
    if (isFn(raw)) return void callRawRpc(w, '__agPrismRepoResolve', raw, py, 15000, cb, () => cb({ ok: !1, timeout: !0, reason: 'studio_rpc_timeout' }));
    cb({ ok: !1, reason: 'studio_bridge_offline' });
  }
  function buildSuiteCard(d, c) {
    const w = c.win || (typeof window < 'u' ? window : G), l = c.lang || 'zh-CN', cd = mk(d, 'div', 'ag-swiss-suite-card');
    cd.setAttribute(SUITE_CARD_ATTR, '1');
    const ac = String(readCfgVal(c, 'accentTone', d?.documentElement?.getAttribute?.('data-ag-cs-accent') || 'follow'));
    if (ac && ac !== 'follow') cd.setAttribute('data-sw-ac', ac);
    const hd = mk(d, 'div', 'ag-swiss-suite-hdr'), bw = mk(d, 'span', 'ag-swiss-suite-brand'), ic = mkBrandIcon(d, 18);
    if (ic) bw.appendChild(ic);
    bw.appendChild(mk(d, 'span', 'ag-swiss-suite-title', tx(l, 'brand')));
    hd.appendChild(bw); hd.appendChild(mk(d, 'span', 'ag-swiss-suite-sub', tx(l, 'sub'))); cd.appendChild(hd);
    const mB = (lb, act, ak, av, fn) => {
      const b = mk(d, 'button', 'ag-swiss-btn', lb); b.type = 'button';
      if (ak) b.setAttribute(ak, av);
      if (act) b.setAttribute('data-active', '1');
      b.addEventListener('click', ev => { ev?.stopPropagation?.(); fn(); });
      return b;
    };
    const ap = detectActivePreset(c), pr = mk(d, 'div', 'ag-swiss-suite-presets'), pl = mk(d, 'div', 'ag-swiss-suite-pills');
    pr.appendChild(mk(d, 'span', 'ag-swiss-row-t', tx(l, 'presetsLbl')));
    for (const [id, lk] of [['xuanzhi', 'pXuanzhi'], ['xuanmo', 'pXuanmo'], ['songci', 'pSongci'], ['jiaocha', 'pJiaocha'], ['host', 'pHost']]) pl.appendChild(mB(tx(l, lk), ap === id, 'data-ag-swiss-preset', id, () => applyPatch(c, PERSONAL_PRESETS[id])));
    pr.appendChild(pl); cd.appendChild(pr);
    const rs = mk(d, 'div', 'ag-swiss-suite-rows'), st = mk(d, 'div', 'ag-swiss-status', '');
    const row = (t, ds, cs) => {
      const r = mk(d, 'div', 'ag-swiss-row'), m = mk(d, 'div', 'ag-swiss-row-meta'), a = mk(d, 'div', 'ag-swiss-row-act');
      m.appendChild(mk(d, 'span', 'ag-swiss-row-t', t)); m.appendChild(mk(d, 'span', 'ag-swiss-row-d', ds));
      for (const e of cs) a.appendChild(e);
      r.appendChild(m); r.appendChild(a); rs.appendChild(r);
    };
    const tv = String(readCfgVal(c, 'telemetryModule', 'auto')), tOn = tv !== 'off' && tv !== 'false';
    const fc = (() => { try { return (w?.__agPrismMetricsBridge || G.__agPrismMetricsBridge)?.getLatestSnapshot?.()?.flowCredits || null; } catch { return null; } })();
    const fb = mk(d, 'span', 'ag-swiss-badge', fc?.ok && Number.isFinite(fc.credits) ? `Flow ${fc.credits} cr` : 'Flow ···');
    fb.setAttribute('data-ag-swiss-flow-badge', '1');
    row(tx(l, 'rowTelemetry'), tx(l, 'rowTelemetryDesc'), [fb, mB(tx(l, tOn ? 'btnOn' : 'btnOff'), tOn, 'data-ag-swiss-toggle', 'telemetryModule', () => applyPatch(c, tOn ? { telemetryModule: 'off' } : { telemetryModule: 'on', telemetryQuotaMode: 'both', telemetryMetrics: 'five,week,flow,context' })), mB(tx(l, 'btnRefreshFlow'), !1, 'data-ag-swiss-action', 'refresh-flow', () => requestFlowRefresh(w, fb, st))]);
    const cOn = String(readCfgVal(c, 'contextGuard', 'off')) === 'on', cTh = String(readCfgVal(c, 'compactThreshold', '80'));
    row(tx(l, 'rowHandoff'), tx(l, 'rowHandoffDesc'), [mB(tx(l, cOn ? 'btnOn' : 'btnOff'), cOn, 'data-ag-swiss-toggle', 'contextGuard', () => applyPatch(c, { contextGuard: cOn ? 'off' : 'on' })), ...COMPACT_THRESHOLDS.map(th => mB(th + '%', cTh === th, 'data-ag-swiss-threshold', th, () => applyPatch(c, { contextGuard: 'on', compactThreshold: th })))]);
    const pOn = String(readCfgVal(c, 'promptEnhancer', 'off')) === 'on';
    row(tx(l, 'rowStudio'), tx(l, 'rowStudioDesc'), [mB(tx(l, pOn ? 'btnOn' : 'btnOff'), pOn, 'data-ag-swiss-toggle', 'promptEnhancer', () => applyPatch(c, { promptEnhancer: pOn ? 'off' : 'on' })), mB(tx(l, 'btnGeminiSplit'), !1, 'data-ag-swiss-action', 'gemini-split', () => { st.textContent = '正在准备 Gemini.exe 分屏协同…'; callStudioAction(w, 'studio.geminiSplit', { dryRun: !1, autoSend: !1 }, r => { st.textContent = r?.ok ? 'Gemini 分屏协同已触发（半自动模式，已保护防误发）' : `Gemini 分屏未执行：${r?.reason || 'offline'}`; }); })]);
    const readFullTp = () => {
      const cand = [
        (() => { try { return w?.__agPrismDock?.getState?.()?.config?.themePrefs; } catch { return null; } })(),
        (() => { try { return w?.__agPrism?.getState?.()?.cfg?.themePrefs; } catch { return null; } })(),
        readCfgVal(c, 'themePrefs', null),
      ];
      return cand.find(isObj) || {};
    };
    const initTp = readFullTp(), initSw = isObj(initTp.swiss) ? initTp.swiss : {};
    let curSf = /^(snappy|smooth|bouncy|off)$/.test(String(initSw.springFeel || '')) ? String(initSw.springFeel) : String(d?.documentElement?.getAttribute?.('data-ag-swiss-spring-feel') || 'snappy');
    let curFm = initSw.folderMotion !== void 0 ? (initSw.folderMotion !== !1 && initSw.folderMotion !== 'off') : d?.documentElement?.getAttribute?.('data-ag-swiss-folder-motion') !== 'off';
    const patchSwissPref = (delta) => {
      const liveTp = readFullTp(), liveSw = isObj(liveTp.swiss) ? liveTp.swiss : {};
      const nextSw = { ...liveSw, springFeel: curSf, folderMotion: curFm, ...delta };
      curSf = nextSw.springFeel;
      curFm = nextSw.folderMotion !== !1 && nextSw.folderMotion !== 'off';
      try { d?.documentElement?.setAttribute?.('data-ag-swiss-spring-feel', curSf); d?.documentElement?.setAttribute?.('data-ag-swiss-folder-motion', curFm ? 'on' : 'off'); } catch {}
      applyPatch(c, { themePrefs: { ...liveTp, swiss: nextSw } });
    };
    const sfLbl = { snappy: 'sfSnappy', smooth: 'sfSmooth', bouncy: 'sfBouncy', off: 'sfOff' };
    row(tx(l, 'rowSpring'), tx(l, 'rowSpringDesc'), [
      ...SPRING_FEELS.map(f => mB(tx(l, sfLbl[f]), curSf === f, 'data-ag-swiss-spring-feel', f, () => patchSwissPref({ springFeel: f }))),
      mB(`${tx(l, 'btnFolderMotion')} · ${tx(l, curFm ? 'btnOn' : 'btnOff')}`, curFm, 'data-ag-swiss-toggle', 'folderMotion', () => patchSwissPref({ folderMotion: !curFm })),
    ]);
    const hOn = String(readCfgVal(c, 'hostLocalization', 'auto')) !== 'off';
    const alBadge = mk(d, 'span', 'ag-swiss-badge', '');
    alBadge.setAttribute('data-ag-swiss-alloc-badge', '1');
    alBadge.hidden = !0; alBadge.setAttribute('hidden', '');
    const paintAllocBadge = (r) => {
      if (alBadge.isConnected === !1) return;
      const cy = r?.cycle, hy = r?.hygiene?.scan;
      if (cy?.due && cy?.hasActionable) {
        const mb = hy?.reclaimableMB || 0;
        alBadge.textContent = mb >= 1 ? `${tx(l, 'allocDueBadge')} · ${mb} MB` : tx(l, 'allocDueBadge');
        alBadge.setAttribute('data-warn', '1'); alBadge.hidden = !1; alBadge.removeAttribute('hidden');
      } else {
        alBadge.removeAttribute('data-warn'); alBadge.hidden = !0; alBadge.setAttribute('hidden', '');
      }
    };
    if (w?.__agPrismRepoBridge || G.__agPrismRepoBridge || w?.__agPrismRepoCall || G.__agPrismRepoCall || w?.__agPrismRepo || G.__agPrismRepo) {
      const hit = ALLOC_CACHE.get(w);
      if (hit?.pending) {
        hit.waiters.push(paintAllocBadge);
      } else if (hit && Date.now() - hit.at < ALLOC_CACHE_TTL_MS) {
        if (hit.res?.ok) paintAllocBadge(hit.res);
      } else {
        const ent = { at: Date.now(), pending: !0, res: null, waiters: [paintAllocBadge] };
        ALLOC_CACHE.set(w, ent);
        callStudioAction(w, 'studio.allocatorStatus', {}, r => {
          if (ALLOC_CACHE.get(w) !== ent) return;
          ent.pending = !1; ent.at = Date.now(); ent.res = r;
          const ws = ent.waiters.splice(0);
          if (r?.ok) for (const fn of ws) fn(r);
        });
      }
    }
    row(tx(l, 'rowAlloc'), `${tx(l, 'rowI18n')} · ${tx(l, hOn ? 'btnOn' : 'btnOff')}`, [alBadge, mB(`${tx(l, 'rowI18n')} · ${tx(l, hOn ? 'btnOn' : 'btnOff')}`, hOn, 'data-ag-swiss-toggle', 'hostLocalization', () => applyPatch(c, { hostLocalization: hOn ? 'off' : 'auto' })), mB(tx(l, 'btnScanAlloc'), !1, 'data-ag-swiss-action', 'scan-allocator', () => { st.textContent = '正在干跑扫描插件库与孤儿 IndexedDB 缓存…'; callStudioAction(w, 'studio.allocator', { dryRun: !0, recordCheck: !0 }, r => { ALLOC_CACHE.set(w, { at: Date.now(), pending: !1, res: r }); if (r?.ok) paintAllocBadge(r); const s = r?.allocator?.plan?.summary || r?.plan?.summary, h = r?.hygiene?.scan || r?.hygiene; st.textContent = s ? `扫描完成（已记录 3 天巡检）：核心常驻 ${s.keptInGlobalCount ?? 0} 个 · 中央库 ${s.alreadyInLibraryCount ?? 0} 个 · 待收纳 ${s.moveToLibraryCount ?? 0} 个 · 可回收缓存 ${h?.reclaimableMB ?? 0} MB` : `扫描未返回汇总：${r?.reason || 'bridge_offline'}`; }); })]);
    cd.appendChild(rs); cd.appendChild(st);
    return cd;
  }

  const setRev=(e,t)=>{if(!e||typeof t!='string'||!t)return;if(!e.hasAttribute?.(ORIG_ATTR))e.setAttribute?.(ORIG_ATTR,''+(e.textContent||''));if(e.textContent!==t)e.textContent=t};
  const resRev=r=>{try{r?.querySelectorAll?.(`[${ORIG_ATTR}]`)?.forEach?.(n=>{const o=n.getAttribute(ORIG_ATTR);if(o!=null&&n.textContent!==o)n.textContent=o;n.removeAttribute?.(ORIG_ATTR)})}catch{}};
  const resMark=r=>{try{r?.querySelectorAll?.('[data-swiss-mark="1"]')?.forEach?.(n=>{if(n.closest?.('.ag-cs-settings-brand-mark'))n.remove?.()});r?.querySelectorAll?.('[data-ag-swiss-orig-icon="1"]')?.forEach?.(s=>{s.hidden=!1;s.removeAttribute?.('hidden');s.removeAttribute?.('data-ag-swiss-orig-icon')})}catch{}};
  function applyHeaderBrand(r,d,l,sw){
    sw?r.setAttribute('data-ag-swiss-suite','1'):r.removeAttribute('data-ag-swiss-suite');
    if(!sw)return resMark(r);
    const br=tx(l,'brand'),h3=qs(r,'h3'),bm=qs(r,'.ag-cs-settings-brand-mark');
    if(h3)setRev(h3,br);
    if(bm&&!qs(bm,'[data-swiss-mark="1"]')){const ic=mkBrandIcon(d,20);if(ic){sa(ic,'class','ag-cs-brand-logo-svg');bm.querySelectorAll?.('svg')?.forEach?.(s=>{if(s.getAttribute?.('data-swiss-mark')!=='1'){s.hidden=!0;sa(s,'hidden','');sa(s,'data-ag-swiss-orig-icon','1')}});bm.appendChild(ic)}}
    const nt=qs(qs(r,'[data-ag-cs-migrate="1"]')||qs(r,'.ag-cs-beta-notice'),'span');if(nt)setRev(nt,tx(l,'dockNotice'));
    const at=qs(qs(r,'.ag-cs-about-repo-info'),'span');if(at){const m=(''+(at.textContent||'')).match(/(v[0-9][^\s]*)/);setRev(at,m?`${br} ${m[1]}`:br)}
  }
  function applySwissRowCopy(r,d,l,c,sw){
    if(!r)return;if(!sw)return resRev(r);
    const ov=''+readCfgVal(c,'themeOverride','auto'),dk=ov==='light'?!1:ov==='dark'?!0:d?.documentElement?.getAttribute?.('data-ag-cs-theme')!=='light';
    for(const[k,sp]of Object.entries(ROW_COPY)){
      const rw=qs(r,`[data-ag-cs-row="${k}"]`)||qs(r,`button[data-ag-cs-key="${k}"]`)?.closest?.('.py-2');if(!rw)continue;
      const te=qs(rw,'[data-k="t"]'),de=qs(rw,'[data-k="d"]'),ds=dk&&sp.dDark?sp.dDark:sp.d;
      if(te&&sp.t){qs(te,'.ag-swiss-legacy-chip')?.remove?.();setRev(te,pickPair(sp.t,l))}
      if(de&&ds)setRev(de,pickPair(ds,l));
      if(sp.o)for(const b of rw.querySelectorAll?.(`button[data-ag-cs-key="${k}"]`)||[]){
        const rv=b.getAttribute?.('data-ag-cs-val');if(rv==null)continue;
        let pv=rv;try{pv=JSON.parse(rv)}catch{}const op=sp.o[''+pv];if(!op)continue;
        const lb=pickPair(op,l);
        if(k==='accentTone'){const s=qs(b,'span:not(.ag-cs-tone-dot)');if(s)setRev(s,lb)}else setRev(b,lb);
      }
    }
  }
  const markLegacyRows=(r,d,l)=>{const tg=tx(l,'legacyTag');for(const k of LEGACY_KEYS){const b=qs(r,`button[data-ag-cs-key="${k}"]`),rw=b?.closest?.('.py-2')||b?.parentElement?.parentElement;if(!rw)continue;rw.setAttribute('data-ag-swiss-legacy-row','1');const te=qs(rw,'[data-k="t"]');if(te&&!qs(rw,'.ag-swiss-legacy-chip'))te.appendChild(mk(d,'span','ag-swiss-legacy-chip',tg))}};
  function registerDockSlot(w) {
    if (!w) return;
    const slot = {
      id: DOCK_SLOT_ID, tab: 'appearance', order: 1,
      render(ct, dc) {
        const d = dc?.doc || ct?.ownerDocument || (typeof document < 'u' ? document : null);
        if (!d || !ct) return;
        const rn = isFn(ct.getRootNode) ? ct.getRootNode() : null;
        ensureStyle(d, rn && rn !== d ? rn : null);
        try { (dc?.win || w)?.__agPrismSwissV243Compat?.sync?.(d); } catch {}
        try { ((dc?.win || w)?.__agPrismSwissDockOverrides || G.__agPrismSwissDockOverrides)?.sync?.(dc?.win || w, !0); } catch {}
        const cf = dc?.state?.config || {}, l = dc?.state?.lang || cf.language || 'zh-CN';
        const cd = buildSuiteCard(d, { doc: d, win: dc?.win || w, lang: l, effVal: k => cf[k], patchConfig: dc?.patchConfig });
        ct.replaceChildren ? ct.replaceChildren(cd) : (ct.textContent = '', ct.appendChild(cd));
      },
    };
    const arr = Array.isArray(G.__agPrismDockSlots) ? G.__agPrismDockSlots : (Array.isArray(w.__agPrismDockSlots) ? w.__agPrismDockSlots : []);
    const had = arr.some(s => s && s.id === DOCK_SLOT_ID);
    for (let i = arr.length - 1; i >= 0; i--) if (!arr[i] || arr[i].id === DOCK_SLOT_ID) arr.splice(i, 1);
    arr.push(slot);
    try { G.__agPrismDockSlots = arr; w.__agPrismDockSlots = arr; } catch {}
    if (!had) try { if (w.__agPrismDock?.getState?.()?.open) w.__agPrismDock.refresh?.({ skipHydrate: !0 }); } catch {}
  }
  function syncHeader(po, dO, lO) {
    const d = dO || (typeof document < 'u' ? document : G?.document || null), s = d?.getElementById?.('ag-cs-settings-sec');
    if (!s) return !1;
    const w = d.defaultView || (typeof window < 'u' ? window : G);
    const p = String(po || d.documentElement?.getAttribute?.('data-ag-cs-palette') || w?.__agPrism?.getState?.()?.cfg?.palette || 'obsidian');
    const l = lO || d.documentElement?.getAttribute?.('data-ag-cs-lang') || w?.__agPrism?.getState?.()?.cfg?.language || 'zh-CN';
    const sw = p !== 'host';
    ensureStyle(d, getDockSr(d)); applyHeaderBrand(s, d, l, sw);
    if (!sw) resRev(s);
    return !0;
  }
  function formatSummary(p, lp, m, ui = {}) {
    const zh = /[\u4e00-\u9fff]/.test(String(ui.optObsidian || ui.optMotionStandard || ui.sectionTitle || '')), l = zh ? 'zh-CN' : 'en';
    const run = () => { try { syncHeader(p, null, l); } catch {} };
    run(); try { Promise.resolve().then(run); } catch {}
    const ml = ({ off: ui.optMotionOff || (zh ? '关闭' : 'Off'), subtle: ui.optMotionSubtle || (zh ? '静谧' : 'Subtle'), standard: ui.optMotionStandard || (zh ? '标准' : 'Standard') })[m] || ui.optMotionUltra || (zh ? '完整' : 'Full');
    if (p === 'host') return `${ui.optHost || 'Host'} · ${lp === 'alabaster' ? (ui.optLightAlabaster || 'Warm Alabaster') : (ui.optLightCrystal || 'Daylight Crystal')} · ${ml}`;
    return `${pickPair(ROW_COPY.palette.o[p === 'warm' ? 'warm' : 'obsidian'], l)} · ${pickPair(ROW_COPY.lightPreset.o[lp === 'alabaster' ? 'alabaster' : 'crystal'], l)} · ${ml}`;
  }
  function sync(r, c = {}) {
    if (!r) return !1;
    const d = c.doc || r.ownerDocument || (typeof document < 'u' ? document : null);
    if (!d) return !1;
    const w = c.win || d.defaultView || (typeof window < 'u' ? window : G);
    ensureStyle(d, getDockSr(d)); try { w?.__agPrismSwissV243Compat?.sync?.(d); } catch {} registerDockSlot(w);
    const p = String(readCfgVal(c, 'palette', 'obsidian')), sw = p !== 'host', l = c.lang || 'zh-CN';
    applyHeaderBrand(r, d, l, sw);
    if (!sw) {
      try { r.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.(n => n.removeAttribute?.('data-ag-swiss-legacy-row')); } catch {}
      try { r.querySelectorAll?.('.ag-swiss-legacy-chip')?.forEach?.(n => n.remove?.()); } catch {}
    }
    applySwissRowCopy(r, d, l, c, sw);
    const op = qs(r, '.ag-cs-preset-row'); if (op) sw ? op.setAttribute('hidden', '') : op.removeAttribute('hidden');
    const ac = String(readCfgVal(c, 'accentTone', d?.documentElement?.getAttribute?.('data-ag-cs-accent') || 'follow'));
    const tpNow = readCfgVal(c, 'themePrefs', null), swNow = isObj(tpNow?.swiss) ? tpNow.swiss : {};
    const sig = [l, p, ac, d?.documentElement?.getAttribute?.('data-ag-cs-theme') || '', readCfgVal(c, 'themeOverride', 'dark'), readCfgVal(c, 'lightPreset', 'alabaster'), readCfgVal(c, 'telemetryModule', 'auto'), readCfgVal(c, 'telemetryQuotaMode', 'both'), readCfgVal(c, 'contextGuard', 'off'), readCfgVal(c, 'compactThreshold', '80'), readCfgVal(c, 'promptEnhancer', 'off'), readCfgVal(c, 'hostLocalization', 'auto'), swNow.springFeel || 'snappy', swNow.folderMotion === false ? '0' : '1'].join('|');
    const ex = qs(r, `[${SUITE_CARD_ATTR}="1"]`);
    if (ex && r.__agSwissSuiteSig === sig) { if (sw) markLegacyRows(r, d, l); return !0; }
    const an = qs(r, '.ag-cs-settings-topdeck') || qs(r, '.ag-cs-settings-groups');
    if (an && an.parentNode) {
      const nx = buildSuiteCard(d, { ...c, doc: d, win: w, lang: l });
      ex && ex.parentNode ? ex.parentNode.replaceChild(nx, ex) : an.parentNode.insertBefore(nx, an);
      r.__agSwissSuiteSig = sig;
    }
    if (sw) markLegacyRows(r, d, l);
    return !0;
  }
  function dispose(dO, wO) {
    const d = dO || (typeof document < 'u' ? document : null), w = wO || d?.defaultView || (typeof window < 'u' ? window : G);
    try { if (w) ALLOC_CACHE.delete(w); } catch {}
    try {
      const mp = w && RPC_MAPS.get(w);
      if (mp) {
        for (const [rk, reg] of Object.entries(mp)) {
          for (const e of reg.m.values()) clearTimeout(e.tm);
          reg.m.clear();
          if (w[rk] === reg.disp) { if (reg.prev !== void 0) w[rk] = reg.prev; else delete w[rk]; }
        }
        RPC_MAPS.delete(w);
      }
    } catch {}
    try { d?.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
    try { const sr = getDockSr(d); (sr?.getElementById?.(STYLE_ID) || sr?.querySelector?.('#' + STYLE_ID))?.remove?.(); sr?.querySelectorAll?.(`[data-dock-slot-id="${DOCK_SLOT_ID}"]`)?.forEach?.(n => n.remove?.()); } catch {}
    try { d?.querySelectorAll?.(`[${SUITE_CARD_ATTR}="1"], .ag-swiss-legacy-chip`)?.forEach?.(n => n.remove?.()); } catch {}
    try {
      const s = d?.getElementById?.('ag-cs-settings-sec');
      s?.removeAttribute?.('data-ag-swiss-suite'); qs(s, '.ag-cs-preset-row')?.removeAttribute?.('hidden');
      s?.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.(n => n.removeAttribute?.('data-ag-swiss-legacy-row'));
      resMark(s); resRev(s);
    } catch {}
    for (const tg of [w, G]) try { if (Array.isArray(tg?.__agPrismDockSlots)) tg.__agPrismDockSlots = tg.__agPrismDockSlots.filter(s => !s || s.id !== DOCK_SLOT_ID); } catch {}
    try { if (w?.__agPrismDock?.getState?.()?.open) w.__agPrismDock.refresh?.({ skipHydrate: !0 }); } catch {}
  }

  return { STYLE_ID, DOCK_SLOT_ID, PERSONAL_PRESETS, LEGACY_KEYS, ROW_COPY, LOCALES, I18N, mkBrandIcon, registerDockSlot, syncHeader, formatSummary, sync, dispose };
});
