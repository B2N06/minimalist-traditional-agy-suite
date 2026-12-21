// Added 2026-12-21 (minimalist-traditional-agy-suite): Personal Swiss Traditional-Color Settings Suite.
// Replaces default Obsidian Prism scene presets and surfaces all personal suite controls in Ch9 & Prism Dock.
// Strict 0 DOM HTML-sink writes / 0 backdrop-filter / <= 800 lines / <= 40 KB; preserves GPL-3.0 About/NOTICE credits.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissSettingsSuite = api;
  if (typeof window !== 'undefined' && window && window !== root) {
    window.__agPrismSwissSettingsSuite = api;
  }
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-swiss-settings-css';
  const SUITE_CARD_ATTR = 'data-ag-swiss-suite-card';
  const DOCK_SLOT_ID = 'swiss-personal-suite';
  const LEGACY_KEYS = Object.freeze([
    'homeRipple', 'homeGlow', 'convRipple', 'darkAuraStyle', 'darkAura', 'ambientIntensity', 'mascot',
  ]);
  const COMPACT_THRESHOLDS = Object.freeze(['75', '80', '85', '90']);
  let rpcReqSeq = 900000;
  const nextRpcId = () => { rpcReqSeq = (rpcReqSeq + 1) % 2000000000 || 900001; return rpcReqSeq; };

  const PERSONAL_PRESETS = Object.freeze({
    xuanzhi: Object.freeze({
      palette: 'obsidian',
      themeOverride: 'light',
      lightPreset: 'crystal',
      homeRipple: false,
      homeGlow: false,
      ripple: 'off',
      convRipple: 'off',
      mascot: 'off',
      darkAura: 'subtle',
      ambientIntensity: '0',
      promptEnhancer: 'on',
      contextGuard: 'on',
      compactThreshold: '80',
      telemetryModule: 'on',
      telemetryQuotaMode: 'both',
      telemetryMetrics: 'five,week,flow,context',
      hostLocalization: 'auto',
    }),
    xuanmo: Object.freeze({
      palette: 'obsidian',
      themeOverride: 'dark',
      lightPreset: 'alabaster',
      homeRipple: false,
      homeGlow: false,
      ripple: 'off',
      convRipple: 'off',
      mascot: 'off',
      darkAura: 'subtle',
      ambientIntensity: '0',
      promptEnhancer: 'on',
      contextGuard: 'on',
      compactThreshold: '80',
      telemetryModule: 'on',
      telemetryQuotaMode: 'both',
      telemetryMetrics: 'five,week,flow,context',
      hostLocalization: 'auto',
    }),
    songci: Object.freeze({
      palette: 'obsidian',
      themeOverride: 'light',
      lightPreset: 'alabaster',
      homeRipple: false,
      homeGlow: false,
      ripple: 'off',
      convRipple: 'off',
      mascot: 'off',
      darkAura: 'subtle',
      ambientIntensity: '0',
      promptEnhancer: 'on',
      contextGuard: 'on',
      compactThreshold: '80',
      telemetryModule: 'on',
      telemetryQuotaMode: 'both',
      telemetryMetrics: 'five,week,flow,context',
      hostLocalization: 'auto',
    }),
    host: Object.freeze({
      palette: 'host',
    }),
  });

  const LOCALES = Object.freeze(['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
  const I18N = Object.freeze({
    brand: [
      '极简传统色antigravity一键插件',
      '極簡傳統色antigravity一鍵插件',
      'Minimalist Traditional-Color Antigravity Suite',
      'Minimalist Traditional-Color Antigravity Suite',
      'Minimalist Traditional-Color Antigravity Suite',
      'Minimalist Traditional-Color Antigravity Suite',
      'Minimalist Traditional-Color Antigravity Suite',
      'Minimalist Traditional-Color Antigravity Suite',
      'Minimalist Traditional-Color Antigravity Suite',
    ],
    sub: [
      '瑞士国际主义网格 · 中国传统色 · 个人专属总控',
      '瑞士國際主義網格 · 中國傳統色 · 個人專屬總控',
      'Swiss Grid · Traditional Colors · Personal Control Center',
      'Swiss Grid · Traditional Colors · Personal Control Center',
      'Swiss Grid · Traditional Colors · Personal Control Center',
      'Swiss Grid · Traditional Colors · Personal Control Center',
      'Swiss Grid · Traditional Colors · Personal Control Center',
      'Swiss Grid · Traditional Colors · Personal Control Center',
      'Swiss Grid · Traditional Colors · Personal Control Center',
    ],
    presetsLbl: [
      '个人传统色预设', '個人傳統色預設', 'Personal Presets', 'Personal Presets', 'Personal Presets',
      'Personal Presets', 'Personal Presets', 'Personal Presets', 'Personal Presets',
    ],
    pXuanzhi: ['宣纸浅色', '宣紙淺色', 'Xuan Paper Light', 'Xuan Light', 'Xuan Light', 'Xuan Light', 'Xuan Light', 'Xuan Light', 'Xuan Light'],
    pXuanmo: ['玄墨暗色', '玄墨暗色', 'Xuan Ink Dark', 'Ink Dark', 'Ink Dark', 'Ink Dark', 'Ink Dark', 'Ink Dark', 'Ink Dark'],
    pSongci: ['宋瓷清浅', '宋瓷清淺', 'Song Celadon', 'Celadon', 'Celadon', 'Celadon', 'Celadon', 'Celadon', 'Celadon'],
    pHost: ['原生回退', '原生回退', 'Host Native', 'Host Native', 'Host Native', 'Host Native', 'Host Native', 'Host Native', 'Host Native'],
    rowTelemetry: ['三源额度与 Flow 直连积分', '三源額度與 Flow 直連積分', '3-Source Quota & Flow Credits', '3-Source Quota & Flow', '3-Source Quota & Flow', 'Quota & Flow Credits', 'Quota & Flow Credits', 'Quota & Flow Credits', 'Quota & Flow Credits'],
    rowTelemetryDesc: ['显示 512K 上下文、5h/周配额及零浏览器 Google Flow 实时余额', '顯示 512K 上下文、5h/週配額及零瀏覽器 Google Flow 即時餘額', 'Shows context, 5h/weekly pools & zero-browser Google Flow balance', 'Shows context, 5h/weekly pools & Google Flow balance', 'Shows context, 5h/weekly pools & Google Flow balance', 'Shows context, 5h/weekly pools & Google Flow balance', 'Shows context, 5h/weekly pools & Google Flow balance', 'Shows context, 5h/weekly pools & Google Flow balance', 'Shows context, 5h/weekly pools & Google Flow balance'],
    rowHandoff: ['上下文超限 Handoff → /compact', '上下文超限 Handoff → /compact', 'Context Handoff -> /compact', 'Context Handoff -> /compact', 'Context Handoff -> /compact', 'Context Handoff -> /compact', 'Context Handoff -> /compact', 'Context Handoff -> /compact', 'Context Handoff -> /compact'],
    rowHandoffDesc: ['达到警戒线后弹出 2px 勃艮第红提示，确认后生成脱敏交接文档并压缩', '達到警戒線後彈出 2px 勃艮第紅提示，確認後產生脫敏交接並壓縮', 'Shows 2px burgundy guard at threshold for redacted HANDOFF.md & /compact', 'Shows 2px burgundy guard for redacted HANDOFF.md & /compact', 'Shows 2px burgundy guard for redacted HANDOFF.md & /compact', 'Shows 2px burgundy guard for redacted HANDOFF.md & /compact', 'Shows 2px burgundy guard for redacted HANDOFF.md & /compact', 'Shows 2px burgundy guard for redacted HANDOFF.md & /compact', 'Shows 2px burgundy guard for redacted HANDOFF.md & /compact'],
    rowStudio: ['个人 Studio 输入栏（Gemini 双端 + 媒体路由）', '個人 Studio 輸入欄（Gemini 雙端 + 媒體路由）', 'Personal Studio Bar (Gemini + Media)', 'Personal Studio Bar', 'Personal Studio Bar', 'Personal Studio Bar', 'Personal Studio Bar', 'Personal Studio Bar', 'Personal Studio Bar'],
    rowStudioDesc: ['输入栏常驻 Gemini 分屏、网页提示词导读、Flow/内置四类媒体路由与资产溯源匣', '輸入欄常駐 Gemini 分屏、提示詞導讀、Flow/內置媒體路由與資產溯源匣', 'Composer bar for Gemini split, prompt guide, Flow/built-in media & asset vault', 'Composer bar for Gemini split, prompt guide & Flow media', 'Composer bar for Gemini split, prompt guide & Flow media', 'Composer bar for Gemini split, prompt guide & Flow media', 'Composer bar for Gemini split, prompt guide & Flow media', 'Composer bar for Gemini split, prompt guide & Flow media', 'Composer bar for Gemini split, prompt guide & Flow media'],
    rowI18n: ['中文界面汉化', '中文介面漢化', 'Host Localization', 'Host Localization', 'Host Localization', 'Host Localization', 'Host Localization', 'Host Localization', 'Host Localization'],
    rowAlloc: ['3 天周期插件零拷贝分配与缓存瘦身', '3 天週期插件零拷貝分配與快取瘦身', '3-Day Plugin Allocator & Cache Hygiene', 'Plugin Allocator & Cache', 'Plugin Allocator & Cache', 'Plugin Allocator & Cache', 'Plugin Allocator & Cache', 'Plugin Allocator & Cache', 'Plugin Allocator & Cache'],
    btnOn: ['已开启', '已開啟', 'On', 'On', 'On', 'On', 'On', 'On', 'On'],
    btnOff: ['已关闭', '已關閉', 'Off', 'Off', 'Off', 'Off', 'Off', 'Off', 'Off'],
    btnRefreshFlow: ['刷新 Flow 积分', '重新整理 Flow 積分', 'Refresh Flow', 'Refresh Flow', 'Refresh Flow', 'Refresh Flow', 'Refresh Flow', 'Refresh Flow', 'Refresh Flow'],
    btnGeminiSplit: ['唤起 Gemini 分屏', '喚起 Gemini 分屏', 'Gemini Split', 'Gemini Split', 'Gemini Split', 'Gemini Split', 'Gemini Split', 'Gemini Split', 'Gemini Split'],
    btnScanAlloc: ['干跑扫描分配与缓存', '乾跑掃描分配與快取', 'Dry-Run Scan', 'Dry-Run Scan', 'Dry-Run Scan', 'Dry-Run Scan', 'Dry-Run Scan', 'Dry-Run Scan', 'Dry-Run Scan'],
    legacyTag: ['原版 Obsidian 兼容项', '原版 Obsidian 相容項', 'Legacy Obsidian Option', 'Legacy Option', 'Legacy Option', 'Legacy Option', 'Legacy Option', 'Legacy Option', 'Legacy Option'],
  });

  const SUITE_CSS = [
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"]{border-radius:2px!important;backdrop-filter:none!important;box-shadow:none!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-preset-btn,#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-subtabs,#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-cfg-footer{border-radius:2px!important;box-shadow:none!important;backdrop-filter:none!important}',
    '.ag-swiss-suite-card{display:flex;flex-direction:column;gap:10px;padding:12px 14px;margin:4px 0 10px;border:1px solid var(--ag-cs-border-1,#D5CEC0);border-top:2px solid #7A2432;border-radius:2px;background:var(--card,#FAF8F3);font-variant-numeric:tabular-nums}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-suite-card,:host([data-theme="dark"]) .ag-swiss-suite-card{background:#1C1A18;border-color:#2E2A26;border-top-color:#CE6A7B}',
    '.ag-swiss-suite-hdr{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-bottom:6px;border-bottom:1px solid var(--ag-cs-border-1,#D5CEC0)}',
    '.ag-swiss-suite-title{font-size:13.5px;font-weight:700;letter-spacing:.02em;color:var(--foreground)}',
    '.ag-swiss-suite-sub{font-size:11px;color:var(--muted-foreground)}',
    '.ag-swiss-suite-presets{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
    '.ag-swiss-suite-pills{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.ag-swiss-btn{appearance:none;height:26px;padding:0 10px;border-radius:2px;border:1px solid var(--ag-cs-border-1,#D5CEC0);background:var(--ag-cs-pill-bg,transparent);color:var(--foreground);font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap}',
    '.ag-swiss-btn:hover{border-color:#7A2432}',
    '.ag-swiss-btn[data-active="1"]{background:#7A2432;border-color:#7A2432;color:#FAF8F3;font-weight:600}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-btn[data-active="1"],:host([data-theme="dark"]) .ag-swiss-btn[data-active="1"]{background:#9E3B4C;border-color:#CE6A7B;color:#FAF8F3}',
    '.ag-swiss-suite-rows{display:flex;flex-direction:column;gap:0;border-top:1px solid var(--ag-cs-border-1,#D5CEC0)}',
    '.ag-swiss-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:8px 0;border-bottom:1px solid var(--ag-cs-border-1,#D5CEC0)}',
    '.ag-swiss-row:last-child{border-bottom:0;padding-bottom:2px}',
    '.ag-swiss-row-meta{display:flex;flex-direction:column;gap:2px;min-width:180px;flex:1}',
    '.ag-swiss-row-t{font-size:12.5px;font-weight:600;color:var(--foreground)}',
    '.ag-swiss-row-d{font-size:11px;color:var(--muted-foreground);line-height:1.4}',
    '.ag-swiss-row-act{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.ag-swiss-badge{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:2px;border:1px solid var(--ag-cs-border-1,#D5CEC0);font-size:11px;font-weight:600;color:#35566B}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-badge,:host([data-theme="dark"]) .ag-swiss-badge{color:#8AB6D3;border-color:#2E2A26}',
    '.ag-swiss-status{font-size:11px;color:var(--muted-foreground);line-height:1.45;padding:4px 0 0}',
    '[data-ag-swiss-legacy-row="1"]{opacity:.62}',
    '.ag-swiss-legacy-chip{display:inline-block;margin-left:6px;padding:0 5px;font-size:10px;border:1px solid var(--ag-cs-border-1,#D5CEC0);border-radius:2px;color:var(--muted-foreground)}',
  ].join('\n');

  function normLocaleIdx(lang) {
    const r = String(lang || '').trim().toLowerCase().replace(/_/g, '-');
    if (!r || r === 'auto') return 0;
    if (r === 'zh-tw' || r === 'zh-hk' || r === 'zh-mo' || r.startsWith('zh-hant')) return 1;
    if (r === 'zh' || r.startsWith('zh-')) return 0;
    const idx = LOCALES.indexOf(r.split('-')[0]);
    return idx >= 0 ? idx : 2;
  }

  function tx(lang, key) {
    const arr = I18N[key];
    if (!arr) return key;
    return arr[normLocaleIdx(lang)] || arr[2] || key;
  }

  function mk(doc, tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function ensureStyle(doc, targetRoot = null) {
    if (!doc) return;
    const mountInto = (parent, finder) => {
      if (!parent || typeof parent.appendChild !== 'function') return;
      let st = typeof finder === 'function' ? finder() : null;
      if (!st) {
        st = doc.createElement('style');
        st.id = STYLE_ID;
        st.textContent = SUITE_CSS;
        parent.appendChild(st);
      } else if (st.textContent !== SUITE_CSS) {
        st.textContent = SUITE_CSS;
      }
    };
    if (doc.head) mountInto(doc.head, () => (typeof doc.getElementById === 'function' ? doc.getElementById(STYLE_ID) : null));
    if (targetRoot && targetRoot !== doc && targetRoot !== doc.head) {
      mountInto(targetRoot, () => (typeof targetRoot.getElementById === 'function' ? targetRoot.getElementById(STYLE_ID) : targetRoot.querySelector?.(`#${STYLE_ID}`) || null));
    }
  }

  function readCfgVal(ctx, key, fallback) {
    try {
      if (typeof ctx?.effVal === 'function') {
        const v = ctx.effVal(key, ctx.lang);
        if (v !== undefined && v !== null) return v;
      }
    } catch {}
    try {
      const cfg = (ctx?.win || G).__agPrism?.getState?.()?.cfg;
      if (cfg && Object.prototype.hasOwnProperty.call(cfg, key)) return cfg[key];
    } catch {}
    return fallback;
  }

  function withAiFeatureUnblocked(ctx, patch) {
    if (!patch || patch.promptEnhancer !== 'on') return patch;
    const next = { ...patch };
    const curFeat = readCfgVal(ctx, 'features', null);
    if (curFeat && typeof curFeat === 'object' && curFeat.ai === false) {
      next.features = { ...curFeat, ai: true };
    }
    const rawHidden = readCfgVal(ctx, 'hiddenDockTabs', '');
    const list = Array.isArray(rawHidden)
      ? rawHidden.map((s) => String(s || '').trim()).filter(Boolean)
      : String(rawHidden || '').split(',').map((s) => s.trim()).filter(Boolean);
    if (list.includes('ai')) {
      next.hiddenDockTabs = list.filter((t) => t !== 'ai').join(',');
    }
    return next;
  }

  function applyPatch(ctx, patch) {
    if (!patch || typeof patch !== 'object') return;
    const finalPatch = withAiFeatureUnblocked(ctx, patch);
    try {
      if (typeof ctx?.saveSettingsBatch === 'function') {
        ctx.saveSettingsBatch(finalPatch);
        return;
      }
      if (typeof ctx?.patchConfig === 'function') {
        void ctx.patchConfig(finalPatch);
        return;
      }
      if (typeof ctx?.saveSetting === 'function') {
        for (const [k, v] of Object.entries(finalPatch)) ctx.saveSetting(k, v);
      }
    } catch {}
  }

  function detectActivePreset(ctx) {
    const pal = String(readCfgVal(ctx, 'palette', 'obsidian'));
    if (pal === 'host') return 'host';
    const th = String(readCfgVal(ctx, 'themeOverride', 'dark'));
    const lp = String(readCfgVal(ctx, 'lightPreset', 'alabaster'));
    const pe = String(readCfgVal(ctx, 'promptEnhancer', 'off'));
    const cg = String(readCfgVal(ctx, 'contextGuard', 'off'));
    if (pe !== 'on' || cg !== 'on') return '';
    if (th === 'dark') return 'xuanmo';
    if (th === 'light' && lp === 'crystal') return 'xuanzhi';
    if (th === 'light' && lp === 'alabaster') return 'songci';
    return '';
  }

  function applyFlowResult(res, badgeEl, statusEl) {
    const fc = res?.flowCredits;
    if (fc?.ok && Number.isFinite(fc.credits)) {
      if (badgeEl) badgeEl.textContent = `Flow ${fc.credits} cr`;
      if (statusEl) statusEl.textContent = `Flow 实时积分已刷新：${fc.credits} 积分（profile: ${fc.profile || 'default'}）`;
    } else if (statusEl) {
      statusEl.textContent = `Flow 状态：${fc?.status || 'unavailable'}（${fc?.reason || '未登录或网络超时'}）`;
    }
  }

  function requestFlowRefresh(win, badgeEl, statusEl) {
    const bridge = win?.__agPrismMetricsBridge || G.__agPrismMetricsBridge;
    if (bridge && typeof bridge.getMetrics === 'function') {
      if (statusEl) statusEl.textContent = '正在零浏览器直连刷新 Google Flow 积分…';
      void Promise.resolve(bridge.getMetrics({ flowRefresh: true, force: true })).then(
        (res) => applyFlowResult(res, badgeEl, statusEl),
        (e) => { if (statusEl) statusEl.textContent = `Flow 刷新异常：${String(e?.message || e)}`; }
      );
      return;
    }
    const call = win?.__agPrismMetricsCall || G.__agPrismMetricsCall || win?.__agPrismMetrics || G.__agPrismMetrics;
    if (typeof call !== 'function') {
      if (statusEl) statusEl.textContent = 'Flow RPC 通道未连接（请确认 prism-swiss 守护进程运行中）';
      return;
    }
    if (statusEl) statusEl.textContent = '正在零浏览器直连刷新 Google Flow 积分…';
    const reqId = nextRpcId();
    const prevResolve = win.__agPrismMetricsResolve;
    let settled = false;
    const restoreResolve = () => {
      if (win.__agPrismMetricsResolve === myResolve) win.__agPrismMetricsResolve = prevResolve;
    };
    const myResolve = (id, res) => {
      if (Number(id) === reqId) {
        if (settled) return;
        settled = true;
        clearTimeout(prevTimer);
        restoreResolve();
        applyFlowResult(res, badgeEl, statusEl);
        return;
      }
      if (typeof prevResolve === 'function') prevResolve(id, res);
    };
    const prevTimer = setTimeout(() => {
      if (settled) return;
      settled = true;
      restoreResolve();
      if (statusEl && statusEl.textContent.includes('正在')) statusEl.textContent = '刷新请求超时或后台执行中，稍后自动更新顶栏';
    }, 22000);
    if (typeof prevTimer?.unref === 'function') prevTimer.unref();
    try {
      win.__agPrismMetricsResolve = myResolve;
      call(JSON.stringify({ id: reqId, input: { flowRefresh: true } }));
    } catch {
      settled = true;
      clearTimeout(prevTimer);
      restoreResolve();
    }
  }

  function callStudioAction(win, action, input, onResult) {
    const bridge = win?.__agPrismRepoBridge || G.__agPrismRepoBridge;
    const rawFn = win?.__agPrismRepoCall || G.__agPrismRepoCall || win?.__agPrismRepo || G.__agPrismRepo;
    const payload = { action, input: input || {} };
    if (typeof bridge === 'function') {
      void Promise.resolve(bridge(payload)).then((r) => onResult(r), (e) => onResult({ ok: false, reason: String(e?.message || e) }));
      return;
    }
    if (bridge && typeof bridge.call === 'function') {
      void Promise.resolve(bridge.call(payload)).then((r) => onResult(r), (e) => onResult({ ok: false, reason: String(e?.message || e) }));
      return;
    }
    if (typeof rawFn === 'function') {
      const id = nextRpcId();
      const prev = win.__agPrismRepoResolve;
      let settled = false;
      const restore = () => {
        if (win.__agPrismRepoResolve === myResolve) win.__agPrismRepoResolve = prev;
      };
      const myResolve = (rid, res) => {
        if (Number(rid) === id) {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          restore();
          onResult(res);
          return;
        }
        if (typeof prev === 'function') prev(rid, res);
      };
      const timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        restore();
        onResult({ ok: false, timeout: true, reason: 'studio_rpc_timeout' });
      }, 15000);
      if (typeof timer?.unref === 'function') timer.unref();
      try {
        win.__agPrismRepoResolve = myResolve;
        rawFn(JSON.stringify({ id, action, input: input || {} }));
      } catch (e) {
        settled = true;
        clearTimeout(timer);
        restore();
        onResult({ ok: false, reason: String(e?.message || e) });
      }
      return;
    }
    onResult({ ok: false, reason: 'studio_bridge_offline' });
  }

  function buildSuiteCard(doc, ctx) {
    const win = ctx.win || (typeof window !== 'undefined' ? window : G);
    const lang = ctx.lang || 'zh-CN';
    const card = mk(doc, 'div', 'ag-swiss-suite-card');
    card.setAttribute(SUITE_CARD_ATTR, '1');

    const hdr = mk(doc, 'div', 'ag-swiss-suite-hdr');
    hdr.appendChild(mk(doc, 'span', 'ag-swiss-suite-title', tx(lang, 'brand')));
    hdr.appendChild(mk(doc, 'span', 'ag-swiss-suite-sub', tx(lang, 'sub')));
    card.appendChild(hdr);

    // 1. Personal 4-preset bar
    const actPreset = detectActivePreset(ctx);
    const preRow = mk(doc, 'div', 'ag-swiss-suite-presets');
    preRow.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'presetsLbl')));
    const pills = mk(doc, 'div', 'ag-swiss-suite-pills');
    for (const [pid, lblKey] of [['xuanzhi', 'pXuanzhi'], ['xuanmo', 'pXuanmo'], ['songci', 'pSongci'], ['host', 'pHost']]) {
      const b = mk(doc, 'button', 'ag-swiss-btn', tx(lang, lblKey));
      b.type = 'button';
      b.setAttribute('data-ag-swiss-preset', pid);
      if (actPreset === pid) b.setAttribute('data-active', '1');
      b.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        applyPatch(ctx, PERSONAL_PRESETS[pid]);
      });
      pills.appendChild(b);
    }
    preRow.appendChild(pills);
    card.appendChild(preRow);

    const rows = mk(doc, 'div', 'ag-swiss-suite-rows');
    const statusEl = mk(doc, 'div', 'ag-swiss-status', '');

    // 2. Three-source telemetry + Flow credits
    const telVal = String(readCfgVal(ctx, 'telemetryModule', 'auto'));
    const telOn = telVal !== 'off' && telVal !== 'false';
    const rTel = mk(doc, 'div', 'ag-swiss-row');
    const rTelMeta = mk(doc, 'div', 'ag-swiss-row-meta');
    rTelMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'rowTelemetry')));
    rTelMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-d', tx(lang, 'rowTelemetryDesc')));
    const rTelAct = mk(doc, 'div', 'ag-swiss-row-act');
    const cachedFc = (() => {
      try { return (win?.__agPrismMetricsBridge || G.__agPrismMetricsBridge)?.getLatestSnapshot?.()?.flowCredits || null; }
      catch { return null; }
    })();
    const initFlowLbl = cachedFc?.ok && Number.isFinite(cachedFc.credits) ? `Flow ${cachedFc.credits} cr` : 'Flow ···';
    const flowBadge = mk(doc, 'span', 'ag-swiss-badge', initFlowLbl);
    flowBadge.setAttribute('data-ag-swiss-flow-badge', '1');
    const bTel = mk(doc, 'button', 'ag-swiss-btn', tx(lang, telOn ? 'btnOn' : 'btnOff'));
    bTel.type = 'button';
    bTel.setAttribute('data-ag-swiss-toggle', 'telemetryModule');
    if (telOn) bTel.setAttribute('data-active', '1');
    bTel.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      applyPatch(ctx, telOn
        ? { telemetryModule: 'off' }
        : { telemetryModule: 'on', telemetryQuotaMode: 'both', telemetryMetrics: 'five,week,flow,context' });
    });
    const bRef = mk(doc, 'button', 'ag-swiss-btn', tx(lang, 'btnRefreshFlow'));
    bRef.type = 'button';
    bRef.setAttribute('data-ag-swiss-action', 'refresh-flow');
    bRef.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      requestFlowRefresh(win, flowBadge, statusEl);
    });
    rTelAct.appendChild(flowBadge);
    rTelAct.appendChild(bTel);
    rTelAct.appendChild(bRef);
    rTel.appendChild(rTelMeta);
    rTel.appendChild(rTelAct);
    rows.appendChild(rTel);

    // 3. Context Handoff -> /compact guard + threshold
    const cgOn = String(readCfgVal(ctx, 'contextGuard', 'off')) === 'on';
    const curThresh = String(readCfgVal(ctx, 'compactThreshold', '80'));
    const rCg = mk(doc, 'div', 'ag-swiss-row');
    const rCgMeta = mk(doc, 'div', 'ag-swiss-row-meta');
    rCgMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'rowHandoff')));
    rCgMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-d', tx(lang, 'rowHandoffDesc')));
    const rCgAct = mk(doc, 'div', 'ag-swiss-row-act');
    const bCg = mk(doc, 'button', 'ag-swiss-btn', tx(lang, cgOn ? 'btnOn' : 'btnOff'));
    bCg.type = 'button';
    bCg.setAttribute('data-ag-swiss-toggle', 'contextGuard');
    if (cgOn) bCg.setAttribute('data-active', '1');
    bCg.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      applyPatch(ctx, { contextGuard: cgOn ? 'off' : 'on' });
    });
    rCgAct.appendChild(bCg);
    for (const th of COMPACT_THRESHOLDS) {
      const bt = mk(doc, 'button', 'ag-swiss-btn', th + '%');
      bt.type = 'button';
      bt.setAttribute('data-ag-swiss-threshold', th);
      if (curThresh === th) bt.setAttribute('data-active', '1');
      bt.addEventListener('click', (ev) => {
        ev?.stopPropagation?.();
        applyPatch(ctx, { contextGuard: 'on', compactThreshold: th });
      });
      rCgAct.appendChild(bt);
    }
    rCg.appendChild(rCgMeta);
    rCg.appendChild(rCgAct);
    rows.appendChild(rCg);

    // 4. Studio composer bar (Gemini split + prompt guide + media router)
    const peOn = String(readCfgVal(ctx, 'promptEnhancer', 'off')) === 'on';
    const rSt = mk(doc, 'div', 'ag-swiss-row');
    const rStMeta = mk(doc, 'div', 'ag-swiss-row-meta');
    rStMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'rowStudio')));
    rStMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-d', tx(lang, 'rowStudioDesc')));
    const rStAct = mk(doc, 'div', 'ag-swiss-row-act');
    const bPe = mk(doc, 'button', 'ag-swiss-btn', tx(lang, peOn ? 'btnOn' : 'btnOff'));
    bPe.type = 'button';
    bPe.setAttribute('data-ag-swiss-toggle', 'promptEnhancer');
    if (peOn) bPe.setAttribute('data-active', '1');
    bPe.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      applyPatch(ctx, { promptEnhancer: peOn ? 'off' : 'on' });
    });
    const bGem = mk(doc, 'button', 'ag-swiss-btn', tx(lang, 'btnGeminiSplit'));
    bGem.type = 'button';
    bGem.setAttribute('data-ag-swiss-action', 'gemini-split');
    bGem.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      statusEl.textContent = '正在准备 Gemini.exe 分屏协同…';
      callStudioAction(win, 'studio.geminiSplit', { dryRun: false, autoSend: false }, (res) => {
        statusEl.textContent = res?.ok ? 'Gemini 分屏协同已触发（半自动模式，已保护防误发）' : `Gemini 分屏未执行：${res?.reason || 'offline'}`;
      });
    });
    rStAct.appendChild(bPe);
    rStAct.appendChild(bGem);
    rSt.appendChild(rStMeta);
    rSt.appendChild(rStAct);
    rows.appendChild(rSt);

    // 5. Localization + 3-Day Allocator dry-run
    const hiVal = String(readCfgVal(ctx, 'hostLocalization', 'auto'));
    const hiOn = hiVal !== 'off';
    const rAl = mk(doc, 'div', 'ag-swiss-row');
    const rAlMeta = mk(doc, 'div', 'ag-swiss-row-meta');
    rAlMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'rowAlloc')));
    rAlMeta.appendChild(mk(doc, 'span', 'ag-swiss-row-d', `${tx(lang, 'rowI18n')}：${tx(lang, hiOn ? 'btnOn' : 'btnOff')}`));
    const rAlAct = mk(doc, 'div', 'ag-swiss-row-act');
    const bHi = mk(doc, 'button', 'ag-swiss-btn', `${tx(lang, 'rowI18n')} · ${tx(lang, hiOn ? 'btnOn' : 'btnOff')}`);
    bHi.type = 'button';
    bHi.setAttribute('data-ag-swiss-toggle', 'hostLocalization');
    if (hiOn) bHi.setAttribute('data-active', '1');
    bHi.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      applyPatch(ctx, { hostLocalization: hiOn ? 'off' : 'auto' });
    });
    const bScan = mk(doc, 'button', 'ag-swiss-btn', tx(lang, 'btnScanAlloc'));
    bScan.type = 'button';
    bScan.setAttribute('data-ag-swiss-action', 'scan-allocator');
    bScan.addEventListener('click', (ev) => {
      ev?.stopPropagation?.();
      statusEl.textContent = '正在干跑扫描插件库与孤儿 IndexedDB 缓存…';
      callStudioAction(win, 'studio.allocator', { dryRun: true }, (res) => {
        const s = res?.allocator?.plan?.summary || res?.plan?.summary;
        const h = res?.hygiene?.scan || res?.hygiene;
        if (s) {
          statusEl.textContent = `扫描完成：核心常驻 ${s.keptInGlobalCount ?? 0} 个 · 中央库 ${s.alreadyInLibraryCount ?? 0} 个 · 待收纳 ${s.moveToLibraryCount ?? 0} 个 · 可回收缓存 ${h?.reclaimableMB ?? 0} MB`;
        } else {
          statusEl.textContent = `扫描未返回汇总：${res?.reason || 'bridge_offline'}`;
        }
      });
    });
    rAlAct.appendChild(bHi);
    rAlAct.appendChild(bScan);
    rAl.appendChild(rAlMeta);
    rAl.appendChild(rAlAct);
    rows.appendChild(rAl);

    card.appendChild(rows);
    card.appendChild(statusEl);
    return card;
  }

  function markLegacyRows(rootEl, doc, lang) {
    const legacyTagText = tx(lang, 'legacyTag');
    for (const k of LEGACY_KEYS) {
      const btn = rootEl.querySelector?.(`button[data-ag-cs-key="${k}"]`);
      const row = btn?.closest?.('.py-2') || btn?.parentElement?.parentElement;
      if (!row) continue;
      row.setAttribute('data-ag-swiss-legacy-row', '1');
      const titleEl = row.querySelector?.('[data-k="t"]');
      if (titleEl && !row.querySelector?.('.ag-swiss-legacy-chip')) {
        titleEl.appendChild(mk(doc, 'span', 'ag-swiss-legacy-chip', legacyTagText));
      }
    }
  }

  function registerDockSlot(win) {
    if (!win) return;
    if (!Array.isArray(win.__agPrismDockSlots)) win.__agPrismDockSlots = [];
    if (win.__agPrismDockSlots.some((s) => s && s.id === DOCK_SLOT_ID)) return;
    win.__agPrismDockSlots.push({
      id: DOCK_SLOT_ID,
      tab: 'appearance',
      order: 1,
      render(container, dockCtx) {
        const doc = dockCtx?.doc || container?.ownerDocument || (typeof document !== 'undefined' ? document : null);
        if (!doc || !container) return;
        const rootNode = typeof container.getRootNode === 'function' ? container.getRootNode() : null;
        ensureStyle(doc, rootNode && rootNode !== doc ? rootNode : null);
        const cfg = dockCtx?.state?.config || {};
        const lang = dockCtx?.state?.lang || cfg.language || 'zh-CN';
        const card = buildSuiteCard(doc, {
          doc,
          win: dockCtx?.win || win,
          lang,
          effVal: (k) => cfg[k],
          patchConfig: dockCtx?.patchConfig,
        });
        container.replaceChildren ? container.replaceChildren(card) : (container.textContent = '', container.appendChild(card));
      },
    });
  }

  function sync(rootEl, ctx = {}) {
    if (!rootEl) return false;
    const doc = ctx.doc || rootEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
    if (!doc) return false;
    const win = ctx.win || doc.defaultView || (typeof window !== 'undefined' ? window : G);
    ensureStyle(doc);
    registerDockSlot(win);

    const pal = String(readCfgVal(ctx, 'palette', 'obsidian'));
    const isSwiss = pal !== 'host';
    if (isSwiss) rootEl.setAttribute('data-ag-swiss-suite', '1');
    else rootEl.removeAttribute('data-ag-swiss-suite');

    const lang = ctx.lang || 'zh-CN';
    const h3 = rootEl.querySelector?.('h3');
    if (h3) {
      if (isSwiss) {
        if (!h3.hasAttribute?.('data-ag-swiss-orig-h3')) {
          h3.setAttribute?.('data-ag-swiss-orig-h3', String(h3.textContent || ''));
        }
        const brandLabel = tx(lang, 'brand');
        if (h3.textContent !== brandLabel) h3.textContent = brandLabel;
      } else if (h3.hasAttribute?.('data-ag-swiss-orig-h3')) {
        const orig = h3.getAttribute('data-ag-swiss-orig-h3');
        if (orig) h3.textContent = orig;
        h3.removeAttribute?.('data-ag-swiss-orig-h3');
      }
    }
    if (!isSwiss) {
      try { rootEl.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.((n) => n.removeAttribute?.('data-ag-swiss-legacy-row')); } catch {}
      try { rootEl.querySelectorAll?.('.ag-swiss-legacy-chip')?.forEach?.((n) => n.remove?.()); } catch {}
    }

    // Hide legacy Obsidian 3-preset row when Swiss suite card provides the 4 personal presets
    const oldPresetRow = rootEl.querySelector?.('.ag-cs-preset-row');
    if (oldPresetRow) {
      if (isSwiss) oldPresetRow.setAttribute('hidden', '');
      else oldPresetRow.removeAttribute('hidden');
    }

    const sig = [
      lang,
      pal,
      readCfgVal(ctx, 'themeOverride', 'dark'),
      readCfgVal(ctx, 'lightPreset', 'alabaster'),
      readCfgVal(ctx, 'telemetryModule', 'auto'),
      readCfgVal(ctx, 'telemetryQuotaMode', 'both'),
      readCfgVal(ctx, 'contextGuard', 'off'),
      readCfgVal(ctx, 'compactThreshold', '80'),
      readCfgVal(ctx, 'promptEnhancer', 'off'),
      readCfgVal(ctx, 'hostLocalization', 'auto'),
    ].join('|');

    const existing = rootEl.querySelector?.(`[${SUITE_CARD_ATTR}="1"]`);
    if (existing && rootEl.__agSwissSuiteSig === sig) {
      if (isSwiss) markLegacyRows(rootEl, doc, lang);
      return true;
    }

    const mountAnchor = rootEl.querySelector?.('.ag-cs-settings-topdeck') || rootEl.querySelector?.('.ag-cs-settings-groups');
    if (mountAnchor && mountAnchor.parentNode) {
      const nextCard = buildSuiteCard(doc, { ...ctx, doc, win, lang });
      if (existing && existing.parentNode) existing.parentNode.replaceChild(nextCard, existing);
      else mountAnchor.parentNode.insertBefore(nextCard, mountAnchor);
      rootEl.__agSwissSuiteSig = sig;
    }
    if (isSwiss) markLegacyRows(rootEl, doc, lang);
    return true;
  }

  function dispose(docOverride, winOverride) {
    const doc = docOverride || (typeof document !== 'undefined' ? document : null);
    const win = winOverride || (typeof window !== 'undefined' ? window : G);
    try { doc?.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
    try { doc?.querySelectorAll?.(`[${SUITE_CARD_ATTR}="1"], .ag-swiss-legacy-chip`)?.forEach?.((n) => n.remove?.()); } catch {}
    try {
      const sec = doc?.getElementById?.('ag-cs-settings-sec');
      sec?.removeAttribute?.('data-ag-swiss-suite');
      sec?.querySelector?.('.ag-cs-preset-row')?.removeAttribute?.('hidden');
    } catch {}
    try {
      if (Array.isArray(win?.__agPrismDockSlots)) {
        win.__agPrismDockSlots = win.__agPrismDockSlots.filter((s) => s && s.id !== DOCK_SLOT_ID);
      }
    } catch {}
  }

  return {
    STYLE_ID,
    DOCK_SLOT_ID,
    PERSONAL_PRESETS,
    LEGACY_KEYS,
    LOCALES,
    I18N,
    sync,
    dispose,
  };
});
