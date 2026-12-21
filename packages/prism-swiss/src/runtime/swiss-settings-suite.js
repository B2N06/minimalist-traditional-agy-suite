// Added 2026-12-21 (minimalist-traditional-agy-suite): Personal Swiss Traditional-Color Settings Suite.
// Replaces default Obsidian Prism scene presets, adapts settings copy to our suite, and registers Prism Dock slot.
// Strict 0 DOM HTML-sink writes / 0 backdrop-filter / <= 800 lines / <= 40 KB; preserves GPL-3.0 About/NOTICE credits.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissSettingsSuite = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissSettingsSuite = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-swiss-settings-css';
  const SUITE_CARD_ATTR = 'data-ag-swiss-suite-card';
  const DOCK_SLOT_ID = 'swiss-personal-suite';
  const ORIG_ATTR = 'data-ag-swiss-orig-txt';
  const LEGACY_KEYS = Object.freeze(['homeRipple', 'homeGlow', 'convRipple', 'mascot']);
  const COMPACT_THRESHOLDS = Object.freeze(['75', '80', '85', '90']);
  let rpcReqSeq = 900000;
  const nextRpcId = () => { rpcReqSeq = (rpcReqSeq + 1) % 2000000000 || 900001; return rpcReqSeq; };

  const BASE_SWISS_PRESET = Object.freeze({
    palette: 'obsidian',
    homeRipple: false,
    homeGlow: false,
    ripple: 'off',
    convRipple: 'off',
    mascot: 'off',
    darkAuraStyle: 'prism',
    darkAura: 'balanced',
    ambientIntensity: '70',
    promptEnhancer: 'on',
    contextGuard: 'on',
    compactThreshold: '80',
    telemetryModule: 'on',
    telemetryQuotaMode: 'both',
    telemetryMetrics: 'five,week,flow,context',
    hostLocalization: 'auto',
  });

  const PERSONAL_PRESETS = Object.freeze({
    xuanzhi: Object.freeze({ ...BASE_SWISS_PRESET, themeOverride: 'light', lightPreset: 'crystal' }),
    xuanmo: Object.freeze({ ...BASE_SWISS_PRESET, themeOverride: 'dark', lightPreset: 'alabaster' }),
    songci: Object.freeze({ ...BASE_SWISS_PRESET, themeOverride: 'light', lightPreset: 'alabaster', darkAuraStyle: 'neon' }),
    host: Object.freeze({ palette: 'host' }),
  });

  const LOCALES = Object.freeze(['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
  const e9 = (sc, tc, en) => Object.freeze([sc, tc, en, en, en, en, en, en, en]);
  const I18N = Object.freeze({
    brand: e9('极简传统色antigravity一键插件', '極簡傳統色antigravity一鍵插件', 'Minimalist Traditional-Color Antigravity Suite'),
    sub: e9('瑞士国际主义网格 · 中国传统色 · 个人专属总控', '瑞士國際主義網格 · 中國傳統色 · 個人專屬總控', 'Swiss Grid · Traditional Colors · Personal Control Center'),
    presetsLbl: e9('个人传统色预设', '個人傳統色預設', 'Personal Presets'),
    pXuanzhi: e9('宣纸浅色', '宣紙淺色', 'Xuan Paper Light'),
    pXuanmo: e9('玄墨暗色', '玄墨暗色', 'Xuan Ink Dark'),
    pSongci: e9('宋瓷清浅', '宋瓷清淺', 'Song Celadon'),
    pHost: e9('原生回退', '原生回退', 'Host Native'),
    rowTelemetry: e9('三源额度与 Flow 直连积分', '三源額度與 Flow 直連積分', '3-Source Quota & Flow Credits'),
    rowTelemetryDesc: e9('显示 512K 上下文、5h/周配额及零浏览器 Google Flow 实时余额', '顯示 512K 上下文、5h/週配額及零瀏覽器 Google Flow 即時餘額', 'Shows context, 5h/weekly pools & zero-browser Google Flow balance'),
    rowHandoff: e9('上下文超限 Handoff → /compact', '上下文超限 Handoff → /compact', 'Context Handoff -> /compact'),
    rowHandoffDesc: e9('达到警戒线后弹出 2px 勃艮第红提示，确认后生成脱敏交接文档并压缩', '達到警戒線後彈出 2px 勃艮第紅提示，確認後產生脫敏交接並壓縮', 'Shows 2px burgundy guard at threshold for redacted HANDOFF.md & /compact'),
    rowStudio: e9('个人 Studio 输入栏（Gemini 双端 + 媒体路由）', '個人 Studio 輸入欄（Gemini 雙端 + 媒體路由）', 'Personal Studio Bar (Gemini + Media)'),
    rowStudioDesc: e9('输入栏常驻 Gemini 分屏、网页提示词导读、Flow/内置四类媒体路由与资产溯源匣', '輸入欄常駐 Gemini 分屏、提示詞導讀、Flow/內置媒體路由與資產溯源匣', 'Composer bar for Gemini split, prompt guide, Flow/built-in media & asset vault'),
    rowI18n: e9('中文界面汉化', '中文介面漢化', 'Host Localization'),
    rowAlloc: e9('3 天周期插件零拷贝分配与缓存瘦身', '3 天週期插件零拷貝分配與快取瘦身', '3-Day Plugin Allocator & Cache Hygiene'),
    btnOn: e9('已开启', '已開啟', 'On'),
    btnOff: e9('已关闭', '已關閉', 'Off'),
    btnRefreshFlow: e9('刷新 Flow 积分', '重新整理 Flow 積分', 'Refresh Flow'),
    btnGeminiSplit: e9('唤起 Gemini 分屏', '喚起 Gemini 分屏', 'Gemini Split'),
    btnScanAlloc: e9('干跑扫描分配与缓存', '乾跑掃描分配與快取', 'Dry-Run Scan'),
    legacyTag: e9('旧特效兼容项', '舊特效相容項', 'Legacy Compatibility'),
  });

  // Settings panel row copy overrides ([zh, en]): preserves every adjustable control/value while replacing Obsidian Prism descriptions.
  const ROW_COPY = Object.freeze({
    palette: {
      t: ['套件配色基调', 'Suite Palette Base'],
      d: ['在「跟随原生」、焦茶暖墨与玄墨宣纸三套极简传统色基调间切换。', 'Switch between Host Native, Warm Ink, and Xuan Ink / Xuan Paper Swiss palettes.'],
      o: { host: ['跟随原生', 'Host Native'], warm: ['焦茶暖墨', 'Warm Ink'], obsidian: ['玄墨宣纸', 'Xuan Ink / Paper'] },
    },
    lightPreset: {
      t: ['浅色传统纸瓷质感', 'Light Paper & Celadon Surface'],
      d: ['在宣纸素白与宋瓷汝窑青白两套传统浅色材质间切换。', 'Switch between Xuan Paper warm ivory and Song Celadon pale glaze in light mode.'],
      dDark: ['当前处于玄墨暗色，切换至浅色模式后生效（宣纸素白 / 宋瓷汝窑）。', 'Currently in dark Xuan Ink mode; applies when switching to light theme.'],
      o: { crystal: ['宣纸素白', 'Xuan Paper'], alabaster: ['宋瓷汝窑', 'Song Celadon'] },
    },
    darkAuraStyle: {
      t: ['瑞士方块阵列风格', 'Swiss Square Grid Style'],
      d: ['切换聊天背景瑞士国际主义实色动效方块的配色排布：秩序方阵或四色传统色韵。', 'Choose chat background solid-square arrangement: architectural grid or 4-color traditional palette.'],
      o: { prism: ['秩序方阵', 'Ordered Grid'], neon: ['传统色韵', 'Traditional Palette'] },
    },
    accentTone: {
      t: ['传统强调色倾向', 'Traditional Accent Tone'],
      d: ['调节线条高亮、焦点环、刻度指示与聊天背景悬停方块的中国传统色主调。', 'Adjust highlight lines, focus rings, telemetry ticks, and chat background hover accent.'],
      o: { follow: ['勃艮第红', 'Burgundy'], cobalt: ['花青靛', 'Huaqing Blue'], iris: ['雪青紫', 'Xueqing Iris'], amber: ['赭石暖', 'Zheshi Ochre'], mono: ['玄墨单色', 'Ink Mono'] },
    },
    cornerStyle: {
      t: ['界面几何圆角', 'Geometric Corner Radius'],
      d: ['统一调节输入框、卡片与弹出面板的瑞士网格几何边角曲率。', 'Adjust Swiss grid geometric corner radius across composer, cards, and popovers.'],
      o: { sharp: ['瑞士锐角', 'Swiss Sharp'], balanced: ['均衡标准', 'Balanced'], soft: ['柔和圆润', 'Soft'] },
    },
    ambientIntensity: {
      t: ['聊天方块背景透明度', 'Chat Square Background Opacity'],
      d: ['控制聊天界面瑞士国际主义实色动效方块的透明度，默认柔和（70%）不遮挡正文阅读。', 'Control opacity of the Swiss solid-color kinetic squares chat background (70% default, text-safe).'],
      o: { 0: ['关闭 (0%)', 'Off (0%)'], 35: ['微隐 (35%)', 'Subtle (35%)'], 70: ['柔和 (70%)', 'Soft (70%)'], 100: ['清晰 (100%)', 'Clear (100%)'] },
    },
    darkAura: {
      t: ['方块动效活跃度', 'Square Motion Activity'],
      d: ['调节聊天背景瑞士方块在平常待机与鼠标滑过时的律动密度与响应幅度。', 'Adjust idle breathing density and hover response cadence of the Swiss square background.'],
      o: { subtle: ['静谧', 'Quiet'], balanced: ['均衡', 'Balanced'], vivid: ['灵动', 'Lively'] },
    },
    motionLevel: {
      t: ['套件动效等级', 'Suite Motion Level'],
      d: ['控制 2px 瑞士线条与聊天方块背景动效幅度；关闭后静态呈现，零持续动画开销。', 'Control 2px Swiss line traces and chat square background motion; Off renders statically at 0 rAF.'],
    },
    performanceMode: {
      t: ['套件性能模式', 'Suite Performance Mode'],
      d: ['在性能优先（1x DPR 降频）、均衡与画质优先之间调节聊天背景方块与交互动效开销。', 'Balance chat square background DPR/frame rate and transitions between Performance, Balanced, and Quality.'],
    },
    ignoreReducedMotion: {
      t: ['忽略系统减弱动效', 'Ignore System Reduced Motion'],
      d: ['开启后即使系统启用减弱动效，仍保留 2px 瑞士线条与聊天方块待机/悬停动效。', 'Keep 2px Swiss line traces and chat square motion active even when OS reduced motion is enabled.'],
    },
    homeGlow: {
      t: ['旧版首页地平线光晕', 'Legacy Home Horizon Glow'],
      d: ['瑞士模式下默认礼让关闭以保持纸本极简质感；切换「跟随原生」后生效。', 'Auto-yielded in Swiss mode for flat paper clarity; active in Host Native mode.'],
    },
    targetFps: {
      t: ['动效帧率上限', 'Motion Frame-Rate Cap'],
      d: ['控制聊天方块悬停交互与过渡动效的最高刷新率上限，兼顾流畅度与低功耗。', 'Cap refresh rate for hover interactions and transitions to balance smoothness and battery.'],
    },
    homeLayout: {
      t: ['欢迎页工作台版式', 'Welcome Workspace Layout'],
      d: ['切换欢迎页为个人极简瑞士工作台、经典布局或宿主原生首页。', 'Switch home view between Personal Swiss Studio, Classic, or Host Native layout.'],
    },
    homeRipple: {
      t: ['旧版首页水波纹', 'Legacy Home Ripple'],
      d: ['瑞士模式下默认礼让关闭以保持纸本极简质感；切换「跟随原生」后生效。', 'Auto-yielded in Swiss mode to preserve flat paper clarity; active in Host Native mode.'],
    },
    convRipple: {
      t: ['旧版对话极光涟漪', 'Legacy Conversation Aura'],
      d: ['已由瑞士国际主义实色动效方块聊天背景替代；切换「跟随原生」后可恢复。', 'Replaced by the Swiss solid-color kinetic squares background; available in Host Native mode.'],
    },
    logoInk: {
      t: ['品牌印记着色', 'Brand Mark Ink'],
      d: ['选择套件顶部标志采用当前传统强调色（勃艮第红等）或常规墨色。', 'Render the top brand mark using the active traditional accent or neutral ink.'],
    },
    hostLocalization: {
      t: ['界面中文汉化', 'Host Chinese Localization'],
      d: ['将宿主英文界面与菜单自动转译为简体中文，支持自动识别或手动开关。', 'Translate host UI and menus to Chinese automatically or toggle manually.'],
    },
    composerRestyle: {
      t: ['输入栏瑞士网格排版', 'Swiss Grid Composer'],
      d: ['为对话输入区应用 1px 网格细线、零毛玻璃卡片与个人 Studio 工具栏。', 'Apply 1px Swiss hairline framing, zero blur, and Personal Studio toolbar to composer.'],
    },
    telemetryModule: {
      t: ['三源额度与上下文条', '3-Source Telemetry Bar'],
      d: ['在对话栏显示上下文窗口占比、5h/周配额及 Google Flow 直连实时积分。', 'Display context usage, 5h/weekly quotas, and live Google Flow credits in chat.'],
    },
    sidebarRestyle: {
      t: ['侧边栏极简网格排版', 'Swiss Grid Sidebar'],
      d: ['为侧边栏应用宣纸/玄墨底色与 1px 瑞士分割线，减少视觉干扰。', 'Apply traditional paper/ink tones and 1px Swiss hairlines to the sidebar.'],
    },
    mascot: {
      t: ['旧版桌面宠物', 'Legacy Desktop Mascot'],
      d: ['瑞士极简模式下默认关闭以专注对话阅读；需要时可手动开启。', 'Disabled by default in Minimalist Swiss mode for distraction-free reading.'],
    },
  });

  const SUITE_CSS = [
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"]{border-radius:2px!important;backdrop-filter:none!important;box-shadow:none!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-preset-btn,#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-subtabs,#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-cfg-footer{border-radius:2px!important;box-shadow:none!important;backdrop-filter:none!important}',
    '.ag-swiss-suite-card{--sw-ac:var(--c-accent-line,#7A2432);--sw-on:var(--s-accent-on-fill,#FAF8F3);display:flex;flex-direction:column;gap:10px;padding:12px 14px;margin:4px 0 10px;border:1px solid var(--ag-cs-border-1,#D5CEC0);border-top:2px solid var(--sw-ac);border-radius:2px;background:var(--card,#FAF8F3);font-variant-numeric:tabular-nums}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-suite-card,:host([data-theme="dark"]) .ag-swiss-suite-card{--sw-ac:var(--c-accent-line,#CE6A7B);--sw-on:var(--s-accent-on-fill,#141312);background:#1C1A18;border-color:#2E2A26;border-top-color:var(--sw-ac)}',
    '.ag-swiss-suite-card[data-sw-ac="cobalt"]{--sw-ac:#35566B}.ag-swiss-suite-card[data-sw-ac="iris"]{--sw-ac:#5B4B7A}.ag-swiss-suite-card[data-sw-ac="amber"]{--sw-ac:#87562B}.ag-swiss-suite-card[data-sw-ac="mono"]{--sw-ac:#5E584F}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-suite-card[data-sw-ac="cobalt"],:host([data-theme="dark"]) .ag-swiss-suite-card[data-sw-ac="cobalt"]{--sw-ac:#6B9AB8}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-suite-card[data-sw-ac="iris"],:host([data-theme="dark"]) .ag-swiss-suite-card[data-sw-ac="iris"]{--sw-ac:#9F8EC4}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-suite-card[data-sw-ac="amber"],:host([data-theme="dark"]) .ag-swiss-suite-card[data-sw-ac="amber"]{--sw-ac:#D49B6A}',
    'html[data-ag-cs-theme="dark"] .ag-swiss-suite-card[data-sw-ac="mono"],:host([data-theme="dark"]) .ag-swiss-suite-card[data-sw-ac="mono"]{--sw-ac:#8C857A}',
    '.ag-swiss-suite-hdr{display:flex;align-items:baseline;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-bottom:6px;border-bottom:1px solid var(--ag-cs-border-1,#D5CEC0)}',
    '.ag-swiss-suite-title{font-size:13.5px;font-weight:700;letter-spacing:.02em;color:var(--foreground)}',
    '.ag-swiss-suite-sub{font-size:11px;color:var(--muted-foreground)}',
    '.ag-swiss-suite-presets{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}',
    '.ag-swiss-suite-pills{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}',
    '.ag-swiss-btn{appearance:none;height:26px;padding:0 10px;border-radius:2px;border:1px solid var(--ag-cs-border-1,#D5CEC0);background:var(--ag-cs-pill-bg,transparent);color:var(--foreground);font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap}',
    '.ag-swiss-btn:hover{border-color:var(--sw-ac)}',
    '.ag-swiss-btn[data-active="1"]{background:var(--sw-ac);border-color:var(--sw-ac);color:var(--sw-on);font-weight:600}',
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
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-tone-dot{box-shadow:none!important;border-radius:1px!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-tone-dot[data-tone="follow"]{background:#7A2432!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-tone-dot[data-tone="cobalt"]{background:#35566B!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-tone-dot[data-tone="iris"]{background:#5B4B7A!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-tone-dot[data-tone="amber"]{background:#87562B!important}',
    '#ag-cs-settings-sec[data-ag-swiss-suite="1"] .ag-cs-tone-dot[data-tone="mono"]{background:#5E584F!important}',
  ].join('\n');

  function normLocaleIdx(lang) {
    const r = String(lang || '').trim().toLowerCase().replace(/_/g, '-');
    if (!r || r === 'auto') return 0;
    if (r === 'zh-tw' || r === 'zh-hk' || r === 'zh-mo' || r.startsWith('zh-hant')) return 1;
    if (r === 'zh' || r.startsWith('zh-')) return 0;
    const idx = LOCALES.indexOf(r.split('-')[0]);
    return idx >= 0 ? idx : 2;
  }

  const tx = (lang, key) => (I18N[key] ? I18N[key][normLocaleIdx(lang)] || I18N[key][2] || key : key);
  const pickPair = (pair, lang) => (Array.isArray(pair) ? (normLocaleIdx(lang) <= 1 ? pair[0] : pair[1]) : '');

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
    if (doc.head) mountInto(doc.head, () => doc.getElementById?.(STYLE_ID) || null);
    if (targetRoot && targetRoot !== doc && targetRoot !== doc.head) {
      mountInto(targetRoot, () => targetRoot.getElementById?.(STYLE_ID) || targetRoot.querySelector?.(`#${STYLE_ID}`) || null);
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
    if (curFeat && typeof curFeat === 'object' && curFeat.ai === false) next.features = { ...curFeat, ai: true };
    const rawHidden = readCfgVal(ctx, 'hiddenDockTabs', '');
    const list = (Array.isArray(rawHidden) ? rawHidden : String(rawHidden || '').split(',')).map((s) => String(s || '').trim()).filter(Boolean);
    if (list.includes('ai')) next.hiddenDockTabs = list.filter((t) => t !== 'ai').join(',');
    return next;
  }

  function applyPatch(ctx, patch) {
    if (!patch || typeof patch !== 'object') return;
    const finalPatch = withAiFeatureUnblocked(ctx, patch);
    try {
      if (typeof ctx?.saveSettingsBatch === 'function') return ctx.saveSettingsBatch(finalPatch);
      if (typeof ctx?.patchConfig === 'function') return void ctx.patchConfig(finalPatch);
      if (typeof ctx?.saveSetting === 'function') for (const [k, v] of Object.entries(finalPatch)) ctx.saveSetting(k, v);
    } catch {}
  }

  function detectActivePreset(ctx) {
    const pal = String(readCfgVal(ctx, 'palette', 'obsidian'));
    if (pal === 'host') return 'host';
    if (String(readCfgVal(ctx, 'promptEnhancer', 'off')) !== 'on' || String(readCfgVal(ctx, 'contextGuard', 'off')) !== 'on') return '';
    const th = String(readCfgVal(ctx, 'themeOverride', 'dark'));
    if (th === 'dark') return 'xuanmo';
    const lp = String(readCfgVal(ctx, 'lightPreset', 'alabaster'));
    return th === 'light' ? (lp === 'crystal' ? 'xuanzhi' : lp === 'alabaster' ? 'songci' : '') : '';
  }

  function callRawRpc(win, resolveKey, callFn, payload, timeoutMs, onDone, onTimeout) {
    const id = nextRpcId();
    const prev = win[resolveKey];
    let settled = false;
    const restore = () => { if (win[resolveKey] === myResolve) win[resolveKey] = prev; };
    const myResolve = (rid, res) => {
      if (Number(rid) === id) {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        restore();
        onDone(res);
        return;
      }
      if (typeof prev === 'function') prev(rid, res);
    };
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      restore();
      onTimeout();
    }, timeoutMs);
    timer?.unref?.();
    try {
      win[resolveKey] = myResolve;
      callFn(JSON.stringify({ id, ...payload }));
    } catch (e) {
      settled = true;
      clearTimeout(timer);
      restore();
      onDone({ ok: false, reason: String(e?.message || e) });
    }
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
    callRawRpc(
      win, '__agPrismMetricsResolve', call, { input: { flowRefresh: true } }, 22000,
      (res) => applyFlowResult(res, badgeEl, statusEl),
      () => { if (statusEl && statusEl.textContent.includes('正在')) statusEl.textContent = '刷新请求超时或后台执行中，稍后自动更新顶栏'; }
    );
  }

  function callStudioAction(win, action, input, onResult) {
    const bridge = win?.__agPrismRepoBridge || G.__agPrismRepoBridge;
    const rawFn = win?.__agPrismRepoCall || G.__agPrismRepoCall || win?.__agPrismRepo || G.__agPrismRepo;
    const payload = { action, input: input || {} };
    if (typeof bridge === 'function') {
      void Promise.resolve(bridge(payload)).then(onResult, (e) => onResult({ ok: false, reason: String(e?.message || e) }));
      return;
    }
    if (bridge && typeof bridge.call === 'function') {
      void Promise.resolve(bridge.call(payload)).then(onResult, (e) => onResult({ ok: false, reason: String(e?.message || e) }));
      return;
    }
    if (typeof rawFn === 'function') {
      callRawRpc(
        win, '__agPrismRepoResolve', rawFn, payload, 15000,
        onResult,
        () => onResult({ ok: false, timeout: true, reason: 'studio_rpc_timeout' })
      );
      return;
    }
    onResult({ ok: false, reason: 'studio_bridge_offline' });
  }

  function buildSuiteCard(doc, ctx) {
    const win = ctx.win || (typeof window !== 'undefined' ? window : G);
    const lang = ctx.lang || 'zh-CN';
    const card = mk(doc, 'div', 'ag-swiss-suite-card');
    card.setAttribute(SUITE_CARD_ATTR, '1');
    const accTone = String(readCfgVal(ctx, 'accentTone', doc?.documentElement?.getAttribute?.('data-ag-cs-accent') || 'follow'));
    if (accTone && accTone !== 'follow') card.setAttribute('data-sw-ac', accTone);

    const hdr = mk(doc, 'div', 'ag-swiss-suite-hdr');
    hdr.appendChild(mk(doc, 'span', 'ag-swiss-suite-title', tx(lang, 'brand')));
    hdr.appendChild(mk(doc, 'span', 'ag-swiss-suite-sub', tx(lang, 'sub')));
    card.appendChild(hdr);

    const mkBtn = (label, active, attrKey, attrVal, onClick) => {
      const b = mk(doc, 'button', 'ag-swiss-btn', label);
      b.type = 'button';
      if (attrKey) b.setAttribute(attrKey, attrVal);
      if (active) b.setAttribute('data-active', '1');
      b.addEventListener('click', (ev) => { ev?.stopPropagation?.(); onClick(); });
      return b;
    };

    const actPreset = detectActivePreset(ctx);
    const preRow = mk(doc, 'div', 'ag-swiss-suite-presets');
    preRow.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'presetsLbl')));
    const pills = mk(doc, 'div', 'ag-swiss-suite-pills');
    for (const [pid, lblKey] of [['xuanzhi', 'pXuanzhi'], ['xuanmo', 'pXuanmo'], ['songci', 'pSongci'], ['host', 'pHost']]) {
      pills.appendChild(mkBtn(tx(lang, lblKey), actPreset === pid, 'data-ag-swiss-preset', pid, () => applyPatch(ctx, PERSONAL_PRESETS[pid])));
    }
    preRow.appendChild(pills);
    card.appendChild(preRow);

    const rows = mk(doc, 'div', 'ag-swiss-suite-rows');
    const statusEl = mk(doc, 'div', 'ag-swiss-status', '');
    const addRow = (title, desc, controls) => {
      const r = mk(doc, 'div', 'ag-swiss-row');
      const meta = mk(doc, 'div', 'ag-swiss-row-meta');
      meta.appendChild(mk(doc, 'span', 'ag-swiss-row-t', title));
      meta.appendChild(mk(doc, 'span', 'ag-swiss-row-d', desc));
      const act = mk(doc, 'div', 'ag-swiss-row-act');
      for (const el of controls) act.appendChild(el);
      r.appendChild(meta);
      r.appendChild(act);
      rows.appendChild(r);
    };

    const telVal = String(readCfgVal(ctx, 'telemetryModule', 'auto'));
    const telOn = telVal !== 'off' && telVal !== 'false';
    const cachedFc = (() => {
      try { return (win?.__agPrismMetricsBridge || G.__agPrismMetricsBridge)?.getLatestSnapshot?.()?.flowCredits || null; }
      catch { return null; }
    })();
    const flowBadge = mk(doc, 'span', 'ag-swiss-badge', cachedFc?.ok && Number.isFinite(cachedFc.credits) ? `Flow ${cachedFc.credits} cr` : 'Flow ···');
    flowBadge.setAttribute('data-ag-swiss-flow-badge', '1');
    addRow(tx(lang, 'rowTelemetry'), tx(lang, 'rowTelemetryDesc'), [
      flowBadge,
      mkBtn(tx(lang, telOn ? 'btnOn' : 'btnOff'), telOn, 'data-ag-swiss-toggle', 'telemetryModule', () => applyPatch(ctx, telOn
        ? { telemetryModule: 'off' }
        : { telemetryModule: 'on', telemetryQuotaMode: 'both', telemetryMetrics: 'five,week,flow,context' })),
      mkBtn(tx(lang, 'btnRefreshFlow'), false, 'data-ag-swiss-action', 'refresh-flow', () => requestFlowRefresh(win, flowBadge, statusEl)),
    ]);

    const cgOn = String(readCfgVal(ctx, 'contextGuard', 'off')) === 'on';
    const curThresh = String(readCfgVal(ctx, 'compactThreshold', '80'));
    addRow(tx(lang, 'rowHandoff'), tx(lang, 'rowHandoffDesc'), [
      mkBtn(tx(lang, cgOn ? 'btnOn' : 'btnOff'), cgOn, 'data-ag-swiss-toggle', 'contextGuard', () => applyPatch(ctx, { contextGuard: cgOn ? 'off' : 'on' })),
      ...COMPACT_THRESHOLDS.map((th) => mkBtn(th + '%', curThresh === th, 'data-ag-swiss-threshold', th, () => applyPatch(ctx, { contextGuard: 'on', compactThreshold: th }))),
    ]);

    const peOn = String(readCfgVal(ctx, 'promptEnhancer', 'off')) === 'on';
    addRow(tx(lang, 'rowStudio'), tx(lang, 'rowStudioDesc'), [
      mkBtn(tx(lang, peOn ? 'btnOn' : 'btnOff'), peOn, 'data-ag-swiss-toggle', 'promptEnhancer', () => applyPatch(ctx, { promptEnhancer: peOn ? 'off' : 'on' })),
      mkBtn(tx(lang, 'btnGeminiSplit'), false, 'data-ag-swiss-action', 'gemini-split', () => {
        statusEl.textContent = '正在准备 Gemini.exe 分屏协同…';
        callStudioAction(win, 'studio.geminiSplit', { dryRun: false, autoSend: false }, (res) => {
          statusEl.textContent = res?.ok ? 'Gemini 分屏协同已触发（半自动模式，已保护防误发）' : `Gemini 分屏未执行：${res?.reason || 'offline'}`;
        });
      }),
    ]);

    const hiOn = String(readCfgVal(ctx, 'hostLocalization', 'auto')) !== 'off';
    addRow(tx(lang, 'rowAlloc'), `${tx(lang, 'rowI18n')}：${tx(lang, hiOn ? 'btnOn' : 'btnOff')}`, [
      mkBtn(`${tx(lang, 'rowI18n')} · ${tx(lang, hiOn ? 'btnOn' : 'btnOff')}`, hiOn, 'data-ag-swiss-toggle', 'hostLocalization', () => applyPatch(ctx, { hostLocalization: hiOn ? 'off' : 'auto' })),
      mkBtn(tx(lang, 'btnScanAlloc'), false, 'data-ag-swiss-action', 'scan-allocator', () => {
        statusEl.textContent = '正在干跑扫描插件库与孤儿 IndexedDB 缓存…';
        callStudioAction(win, 'studio.allocator', { dryRun: true }, (res) => {
          const s = res?.allocator?.plan?.summary || res?.plan?.summary;
          const h = res?.hygiene?.scan || res?.hygiene;
          statusEl.textContent = s
            ? `扫描完成：核心常驻 ${s.keptInGlobalCount ?? 0} 个 · 中央库 ${s.alreadyInLibraryCount ?? 0} 个 · 待收纳 ${s.moveToLibraryCount ?? 0} 个 · 可回收缓存 ${h?.reclaimableMB ?? 0} MB`
            : `扫描未返回汇总：${res?.reason || 'bridge_offline'}`;
        });
      }),
    ]);

    card.appendChild(rows);
    card.appendChild(statusEl);
    return card;
  }

  function setReversibleText(el, nextText) {
    if (!el || typeof nextText !== 'string' || !nextText) return;
    if (!el.hasAttribute?.(ORIG_ATTR)) el.setAttribute?.(ORIG_ATTR, String(el.textContent || ''));
    if (el.textContent !== nextText) el.textContent = nextText;
  }

  function restoreReversibleText(rootEl) {
    if (!rootEl) return;
    try {
      rootEl.querySelectorAll?.(`[${ORIG_ATTR}]`)?.forEach?.((n) => {
        const orig = n.getAttribute(ORIG_ATTR);
        if (orig !== null && n.textContent !== orig) n.textContent = orig;
        n.removeAttribute?.(ORIG_ATTR);
      });
    } catch {}
  }

  function applySwissRowCopy(rootEl, doc, lang, ctx, isSwiss) {
    if (!rootEl) return;
    if (!isSwiss) {
      restoreReversibleText(rootEl);
      return;
    }
    const thOv = String(readCfgVal(ctx, 'themeOverride', 'auto'));
    const isDark = thOv === 'light' ? false : thOv === 'dark' ? true : doc?.documentElement?.getAttribute?.('data-ag-cs-theme') !== 'light';
    for (const [key, spec] of Object.entries(ROW_COPY)) {
      const row = rootEl.querySelector?.(`[data-ag-cs-row="${key}"]`)
        || rootEl.querySelector?.(`button[data-ag-cs-key="${key}"]`)?.closest?.('.py-2');
      if (!row) continue;
      const tEl = row.querySelector?.('[data-k="t"]');
      if (tEl && spec.t) {
        tEl.querySelector?.('.ag-swiss-legacy-chip')?.remove?.();
        setReversibleText(tEl, pickPair(spec.t, lang));
      }
      const dEl = row.querySelector?.('[data-k="d"]');
      if (dEl) {
        const dSrc = (isDark && spec.dDark) ? spec.dDark : spec.d;
        if (dSrc) setReversibleText(dEl, pickPair(dSrc, lang));
      }
      if (spec.o) {
        for (const btn of row.querySelectorAll?.(`button[data-ag-cs-key="${key}"]`) || []) {
          const rawVal = btn.getAttribute?.('data-ag-cs-val');
          if (rawVal === null || rawVal === undefined) continue;
          let parsed = rawVal;
          try { parsed = JSON.parse(rawVal); } catch {}
          const optPair = spec.o[String(parsed)];
          if (!optPair) continue;
          const labelText = pickPair(optPair, lang);
          if (key === 'accentTone') {
            const lblSpan = btn.querySelector?.('span:not(.ag-cs-tone-dot)');
            if (lblSpan) setReversibleText(lblSpan, labelText);
          } else {
            setReversibleText(btn, labelText);
          }
        }
      }
    }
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
    if (h3 && isSwiss) setReversibleText(h3, tx(lang, 'brand'));
    if (!isSwiss) {
      try { rootEl.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.((n) => n.removeAttribute?.('data-ag-swiss-legacy-row')); } catch {}
      try { rootEl.querySelectorAll?.('.ag-swiss-legacy-chip')?.forEach?.((n) => n.remove?.()); } catch {}
    }
    applySwissRowCopy(rootEl, doc, lang, ctx, isSwiss);

    const oldPresetRow = rootEl.querySelector?.('.ag-cs-preset-row');
    if (oldPresetRow) {
      if (isSwiss) oldPresetRow.setAttribute('hidden', '');
      else oldPresetRow.removeAttribute('hidden');
    }

    const sig = [
      lang, pal,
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
      sec?.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.((n) => n.removeAttribute?.('data-ag-swiss-legacy-row'));
      restoreReversibleText(sec);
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
    ROW_COPY,
    LOCALES,
    I18N,
    sync,
    dispose,
  };
});
