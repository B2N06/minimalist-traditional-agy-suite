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

  const F = Object.freeze, STYLE_ID = 'ag-prism-swiss-settings-css', SUITE_CARD_ATTR = 'data-ag-swiss-suite-card', DOCK_SLOT_ID = 'swiss-personal-suite', ORIG_ATTR = 'data-ag-swiss-orig-txt';
  const LEGACY_KEYS = F(['homeRipple', 'homeGlow', 'convRipple', 'mascot']), COMPACT_THRESHOLDS = F(['75', '80', '85', '90']);
  const SWISS_MARK = F([[0.5,0.5,23,23,'#F7F4ED',4,'#D5CEC0',1],[4,4,7.2,12.4,'#1E1D1B'],[12.8,4,7.2,6.8,'#7A2432'],[12.8,11.9,7.2,1.2,'#35566B'],[12.8,13.55,7.2,1.2,'#3B5E4B'],[12.8,15.2,7.2,1.2,'#87562B'],[4,18,16,2,'#1E1D1B']]);
  let rpcReqSeq = 900000;
  const nextRpcId = () => { rpcReqSeq = (rpcReqSeq + 1) % 2000000000 || 900001; return rpcReqSeq; };

  const BASE_SWISS_PRESET = F({
    palette: 'obsidian', homeRipple: false, homeGlow: false, ripple: 'off', convRipple: 'off', mascot: 'off',
    darkAuraStyle: 'prism', darkAura: 'balanced', ambientIntensity: '70', promptEnhancer: 'on', contextGuard: 'on',
    compactThreshold: '80', telemetryModule: 'on', telemetryQuotaMode: 'both',
    telemetryMetrics: 'five,week,flow,context', hostLocalization: 'auto',
  });

  const PERSONAL_PRESETS = F({
    xuanzhi: F({ ...BASE_SWISS_PRESET, themeOverride: 'light', lightPreset: 'crystal' }),
    xuanmo: F({ ...BASE_SWISS_PRESET, themeOverride: 'dark', lightPreset: 'alabaster' }),
    songci: F({ ...BASE_SWISS_PRESET, themeOverride: 'light', lightPreset: 'alabaster', darkAuraStyle: 'neon' }),
    host: F({ palette: 'host' }),
  });

  const LOCALES = F(['zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr', 'vi', 'pt-BR']);
  const e11 = (sc, tc, en) => F([sc, tc, en, en, en, en, en, en, en, en, en]);
  const I18N = F({
    brand: e11('极简传统色antigravity一键插件', '極簡傳統色antigravity一鍵插件', 'Minimalist Traditional-Color Antigravity Suite'),
    sub: e11('瑞士国际主义网格 · 中国传统色 · 个人专属总控', '瑞士國際主義網格 · 中國傳統色 · 個人專屬總控', 'Swiss Grid · Traditional Colors · Personal Control Center'),
    presetsLbl: e11('个人传统色预设', '個人傳統色預設', 'Personal Presets'),
    pXuanzhi: e11('宣纸浅色', '宣紙淺色', 'Xuan Paper Light'),
    pXuanmo: e11('玄墨暗色', '玄墨暗色', 'Xuan Ink Dark'),
    pSongci: e11('宋瓷清浅', '宋瓷清淺', 'Song Celadon'),
    pHost: e11('原生回退', '原生回退', 'Host Native'),
    rowTelemetry: e11('三源额度与 Flow 直连积分', '三源額度與 Flow 直連積分', '3-Source Quota & Flow Credits'),
    rowTelemetryDesc: e11('显示 512K 上下文、5h/周配额及零浏览器 Google Flow 实时余额', '顯示 512K 上下文、5h/週配額及零瀏覽器 Google Flow 即時餘額', 'Shows context, 5h/weekly pools & zero-browser Google Flow balance'),
    rowHandoff: e11('上下文超限 Handoff → /compact', '上下文超限 Handoff → /compact', 'Context Handoff -> /compact'),
    rowHandoffDesc: e11('达到警戒线后弹出 2px 勃艮第红提示，确认后生成脱敏交接文档并压缩', '達到警戒線後彈出 2px 勃艮第紅提示，確認後產生脫敏交接並壓縮', 'Shows 2px burgundy guard at threshold for redacted HANDOFF.md & /compact'),
    rowStudio: e11('个人 Studio 输入栏（Gemini 双端 + 媒体路由）', '個人 Studio 輸入欄（Gemini 雙端 + 媒體路由）', 'Personal Studio Bar (Gemini + Media)'),
    rowStudioDesc: e11('输入栏常驻 Gemini 分屏、网页提示词导读、Flow/内置四类媒体路由与资产溯源匣', '輸入欄常駐 Gemini 分屏、提示詞導讀、Flow/內置媒體路由與資產溯源匣', 'Composer bar for Gemini split, prompt guide, Flow/built-in media & asset vault'),
    rowI18n: e11('中文界面汉化', '中文介面漢化', 'Host Localization'),
    rowAlloc: e11('3 天周期插件零拷贝分配与缓存瘦身', '3 天週期插件零拷貝分配與快取瘦身', '3-Day Plugin Allocator & Cache Hygiene'),
    btnOn: e11('已开启', '已開啟', 'On'),
    btnOff: e11('已关闭', '已關閉', 'Off'),
    btnRefreshFlow: e11('刷新 Flow 积分', '重新整理 Flow 積分', 'Refresh Flow'),
    btnGeminiSplit: e11('唤起 Gemini 分屏', '喚起 Gemini 分屏', 'Gemini Split'),
    btnScanAlloc: e11('干跑扫描分配与缓存', '乾跑掃描分配與快取', 'Dry-Run Scan'),
    legacyTag: e11('旧特效兼容项', '舊特效相容項', 'Legacy Compatibility'),
    dockNotice: e11('随时按 Alt+Shift+P 打开右侧极简传统色快捷控制栏', '隨時按 Alt+Shift+P 開啟右側極簡傳統色快捷控制欄', 'Press Alt+Shift+P anytime to open the Swiss Traditional Control Dock'),
  });

  const ROW_COPY = F({
    palette: { t: ['套件配色基调', 'Suite Palette Base'], d: ['在「跟随原生」、焦茶暖墨与玄墨宣纸三套极简传统色基调间切换。', 'Switch between Host Native, Warm Ink, and Xuan Ink / Xuan Paper Swiss palettes.'], o: { host: ['跟随原生', 'Host Native'], warm: ['焦茶暖墨', 'Warm Ink'], obsidian: ['玄墨宣纸', 'Xuan Ink / Paper'] } },
    lightPreset: { t: ['浅色传统纸瓷质感', 'Light Paper & Celadon Surface'], d: ['在宣纸素白与宋瓷汝窑青白两套传统浅色材质间切换。', 'Switch between Xuan Paper warm ivory and Song Celadon pale glaze in light mode.'], dDark: ['当前处于玄墨暗色，切换至浅色模式后生效（宣纸素白 / 宋瓷汝窑）。', 'Currently in dark Xuan Ink mode; applies when switching to light theme.'], o: { crystal: ['宣纸素白', 'Xuan Paper'], alabaster: ['宋瓷汝窑', 'Song Celadon'] } },
    darkAuraStyle: { t: ['瑞士方块阵列风格', 'Swiss Square Grid Style'], d: ['切换聊天背景瑞士国际主义实色动效方块的配色排布：秩序方阵或四色传统色韵。', 'Choose chat background solid-square arrangement: architectural grid or 4-color traditional palette.'], o: { prism: ['秩序方阵', 'Ordered Grid'], neon: ['传统色韵', 'Traditional Palette'] } },
    accentTone: { t: ['传统强调色倾向', 'Traditional Accent Tone'], d: ['调节线条高亮、焦点环、刻度指示与聊天背景悬停方块的中国传统色主调。', 'Adjust highlight lines, focus rings, telemetry ticks, and chat background hover accent.'], o: { follow: ['勃艮第红', 'Burgundy'], cobalt: ['花青靛', 'Huaqing Blue'], iris: ['雪青紫', 'Xueqing Iris'], amber: ['赭石暖', 'Zheshi Ochre'], mono: ['玄墨单色', 'Ink Mono'] } },
    cornerStyle: { t: ['界面几何圆角', 'Geometric Corner Radius'], d: ['统一调节输入框、卡片与弹出面板的瑞士网格几何边角曲率。', 'Adjust Swiss grid geometric corner radius across composer, cards, and popovers.'], o: { sharp: ['瑞士锐角', 'Swiss Sharp'], balanced: ['均衡标准', 'Balanced'], soft: ['柔和圆润', 'Soft'] } },
    ambientIntensity: { t: ['聊天方块背景透明度', 'Chat Square Background Opacity'], d: ['控制聊天界面瑞士国际主义实色动效方块的透明度，默认柔和（70%）不遮挡正文阅读。', 'Control opacity of the Swiss solid-color kinetic squares chat background (70% default, text-safe).'], o: { 0: ['关闭 (0%)', 'Off (0%)'], 35: ['微隐 (35%)', 'Subtle (35%)'], 70: ['柔和 (70%)', 'Soft (70%)'], 100: ['清晰 (100%)', 'Clear (100%)'] } },
    darkAura: { t: ['方块动效活跃度', 'Square Motion Activity'], d: ['调节聊天背景瑞士方块在平常待机与鼠标滑过时的律动密度与响应幅度。', 'Adjust idle breathing density and hover response cadence of the Swiss square background.'], o: { subtle: ['静谧', 'Quiet'], balanced: ['均衡', 'Balanced'], vivid: ['灵动', 'Lively'] } },
    motionLevel: { t: ['套件动效等级', 'Suite Motion Level'], d: ['控制 2px 瑞士线条与聊天方块背景动效幅度；关闭后静态呈现，零持续动画开销。', 'Control 2px Swiss line traces and chat square background motion; Off renders statically at 0 rAF.'] },
    performanceMode: { t: ['套件性能模式', 'Suite Performance Mode'], d: ['在性能优先（1x DPR 降频）、均衡与画质优先之间调节聊天背景方块与交互动效开销。', 'Balance chat square background DPR/frame rate and transitions between Performance, Balanced, and Quality.'] },
    ignoreReducedMotion: { t: ['忽略系统减弱动效', 'Ignore System Reduced Motion'], d: ['开启后即使系统启用减弱动效，仍保留 2px 瑞士线条与聊天方块待机/悬停动效。', 'Keep 2px Swiss line traces and chat square motion active even when OS reduced motion is enabled.'] },
    homeGlow: { t: ['旧版首页地平线光晕', 'Legacy Home Horizon Glow'], d: ['瑞士模式下默认礼让关闭以保持纸本极简质感；切换「跟随原生」后生效。', 'Auto-yielded in Swiss mode for flat paper clarity; active in Host Native mode.'] },
    targetFps: { t: ['动效帧率上限', 'Motion Frame-Rate Cap'], d: ['控制聊天方块悬停交互与过渡动效的最高刷新率上限，兼顾流畅度与低功耗。', 'Cap refresh rate for hover interactions and transitions to balance smoothness and battery.'] },
    homeLayout: { t: ['欢迎页工作台版式', 'Welcome Workspace Layout'], d: ['切换欢迎页为个人极简瑞士工作台、经典布局或宿主原生首页。', 'Switch home view between Personal Swiss Studio, Classic, or Host Native layout.'] },
    homeRipple: { t: ['旧版首页水波纹', 'Legacy Home Ripple'], d: ['瑞士模式下默认礼让关闭以保持纸本极简质感；切换「跟随原生」后生效。', 'Auto-yielded in Swiss mode to preserve flat paper clarity; active in Host Native mode.'] },
    convRipple: { t: ['旧版对话极光涟漪', 'Legacy Conversation Aura'], d: ['已由瑞士国际主义实色动效方块聊天背景替代；切换「跟随原生」后可恢复。', 'Replaced by the Swiss solid-color kinetic squares background; available in Host Native mode.'] },
    logoInk: { t: ['品牌印记着色', 'Brand Mark Ink'], d: ['选择套件顶部标志采用当前传统强调色（勃艮第红等）或常规墨色。', 'Render the top brand mark using the active traditional accent or neutral ink.'] },
    hostLocalization: { t: ['界面中文汉化', 'Host Chinese Localization'], d: ['将宿主英文界面与菜单自动转译为简体中文，支持自动识别或手动开关。', 'Translate host UI and menus to Chinese automatically or toggle manually.'] },
    composerRestyle: { t: ['输入栏瑞士网格排版', 'Swiss Grid Composer'], d: ['为对话输入区应用 1px 网格细线、零毛玻璃卡片与个人 Studio 工具栏。', 'Apply 1px Swiss hairline framing, zero blur, and Personal Studio toolbar to composer.'] },
    telemetryModule: { t: ['三源额度与上下文条', '3-Source Telemetry Bar'], d: ['在对话栏显示上下文窗口占比、5h/周配额及 Google Flow 直连实时积分。', 'Display context usage, 5h/weekly quotas, and live Google Flow credits in chat.'] },
    sidebarRestyle: { t: ['侧边栏极简网格排版', 'Swiss Grid Sidebar'], d: ['为侧边栏应用宣纸/玄墨底色与 1px 瑞士分割线，减少视觉干扰。', 'Apply traditional paper/ink tones and 1px Swiss hairlines to the sidebar.'] },
    mascot: { t: ['旧版桌面宠物', 'Legacy Desktop Mascot'], d: ['瑞士极简模式下默认关闭以专注对话阅读；需要时可手动开启。', 'Disabled by default in Minimalist Swiss mode for distraction-free reading.'] },
  });

  const SEC = 'html[data-ag-cs-style]:not(#_) #ag-cs-settings-sec[data-ag-swiss-suite="1"]';
  const CARD_ACC = [['cobalt','#35566B','#6B9AB8'],['iris','#5B4B7A','#9F8EC4'],['amber','#87562B','#D49B6A'],['mono','#5E584F','#8C857A']]
    .map(([k,l,d])=>`.ag-swiss-suite-card[data-sw-ac="${k}"]{--sw-ac:${l}}html[data-ag-cs-theme="dark"] .ag-swiss-suite-card[data-sw-ac="${k}"],:host([data-theme="dark"]) .ag-swiss-suite-card[data-sw-ac="${k}"]{--sw-ac:${d}}`).join('');
  const TONE_DOTS = [['follow','#7A2432'],['cobalt','#35566B'],['iris','#5B4B7A'],['amber','#87562B'],['mono','#5E584F']]
    .map(([k,c])=>`${SEC} .ag-cs-tone-dot[data-tone="${k}"]{background:${c}!important}`).join('');
  const SUITE_CSS = (
    `$E{$R;$N;$F}$E .ag-cs-settings-fold-head{$R;background:$Sc,#1C1A18)!;border:1px solid $Sh,#2C2926)!;border-top:2px solid $Sa,#B24C5D)!;$N;$F}` +
    `$E .ag-cs-settings-card{border-radius:4px!;background:$Sc,#1C1A18)!;border:1px solid $Sh,#2C2926)!;$N;$F}` +
    `$E :is(.ag-cs-subtabs,.ag-cs-seg,.ag-cs-seg-group){background:$Sv,#141312)!;border:1px solid $Sh,#2C2926)!;$R;$N;$F}` +
    `$E :is(.ag-cs-subtab-btn,.ag-cs-seg-btn,.ag-cs-cfg-btn,.ag-cs-preset-btn,.ag-cs-thought-btn,.ag-cs-thought-prof-chip,.ag-cs-cfg-footer){$R;$N;$F}` +
    `$E :is(.ag-cs-subtab-btn:is([aria-selected="true"],.is-active),.ag-cs-seg-btn:is([aria-pressed="true"],[data-active="1"],.is-active)){background:$Sa,#B24C5D)!;color:var(--s-accent-on-fill,#FAF8F3)!;border-color:$Sa,#B24C5D)!}` +
    `$E .ag-cs-beta-notice{background:var(--s-surface-sidebar,#1C1A18)!;border:1px solid $Sh,#2C2926)!;border-left:2px solid $Sa,#B24C5D)!;$R;color:var(--s-text-secondary,#A39C90)!;$N}` +
    '$C-card{--sw-ac:var(--c-accent-line,#7A2432);--sw-on:var(--s-accent-on-fill,#FAF8F3);display:flex;flex-direction:column;gap:10px;padding:12px 14px;margin:4px 0 10px;border:1px solid $B;border-top:2px solid var(--sw-ac);border-radius:2px;background:var(--card,#FAF8F3);font-variant-numeric:tabular-nums}' +
    'html[data-ag-cs-theme="dark"] $C-card,:host([data-theme="dark"]) $C-card{--sw-ac:var(--c-accent-line,#CE6A7B);--sw-on:var(--s-accent-on-fill,#141312);background:#1C1A18;border-color:#2E2A26;border-top-color:var(--sw-ac)}' +
    CARD_ACC +
    '$C-hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-bottom:6px;border-bottom:1px solid $B}' +
    '$C-brand{display:inline-flex;align-items:center;gap:7px;min-width:0}$C-title{font-size:13.5px;font-weight:700;letter-spacing:.02em;color:$P}' +
    '$C-sub,.ag-swiss-status{font-size:11px;color:$M}$C-presets,.ag-swiss-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}' +
    '$C-pills,.ag-swiss-row-act{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.ag-swiss-btn{appearance:none;height:26px;padding:0 10px;border-radius:2px;border:1px solid $B;background:var(--ag-cs-pill-bg,transparent);color:$P;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap}' +
    '.ag-swiss-btn:hover{border-color:var(--sw-ac)}.ag-swiss-btn[data-active="1"]{background:var(--sw-ac);border-color:var(--sw-ac);color:var(--sw-on);font-weight:600}' +
    '$C-rows{display:flex;flex-direction:column;border-top:1px solid $B}.ag-swiss-row{gap:10px;padding:8px 0;border-bottom:1px solid $B}.ag-swiss-row:last-child{border-bottom:0;padding-bottom:2px}' +
    '.ag-swiss-row-meta{display:flex;flex-direction:column;gap:2px;min-width:180px;flex:1}.ag-swiss-row-t{font-size:12.5px;font-weight:600;color:$P}.ag-swiss-row-d{font-size:11px;color:$M;line-height:1.4}' +
    '.ag-swiss-badge{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:2px;border:1px solid $B;font-size:11px;font-weight:600;color:#35566B}' +
    'html[data-ag-cs-theme="dark"] .ag-swiss-badge,:host([data-theme="dark"]) .ag-swiss-badge{color:#8AB6D3;border-color:#2E2A26}' +
    '.ag-swiss-status{line-height:1.45;padding:4px 0 0}[data-ag-swiss-legacy-row="1"]{opacity:.62}.ag-swiss-legacy-chip{display:inline-block;margin-left:6px;padding:0 5px;font-size:10px;border:1px solid $B;border-radius:2px;color:$M}' +
    '$E .ag-cs-tone-dot{$N;border-radius:1px!}'
  ).replace(/\$S[cvha]|\$[ENBFPMRC]/g,m=>({$E:SEC,$C:'.ag-swiss-suite',$N:'box-shadow:none!',$F:'backdrop-filter:none!',$R:'border-radius:2px!',$B:'var(--ag-cs-border-1,#D5CEC0)',$P:'var(--foreground)',$M:'var(--muted-foreground)',$Sc:'var(--s-surface-card',$Sv:'var(--s-surface-canvas',$Sh:'var(--s-border-hairline',$Sa:'var(--s-accent-line'}[m])).replace(/!/g,'!important') + TONE_DOTS;

  const normLocaleIdx = l => {
    const r = String(l || '').trim().toLowerCase().replace(/_/g, '-');
    if (!r || r === 'auto') return 0;
    if (r === 'zh-tw' || r === 'zh-hk' || r === 'zh-mo' || r.startsWith('zh-hant')) return 1;
    if (r === 'zh' || r.startsWith('zh-')) return 0;
    if (r === 'pt' || r.startsWith('pt-')) return 10;
    const i = LOCALES.indexOf(r.split('-')[0]);
    return i >= 0 ? i : 2;
  };
  const tx = (l, k) => (I18N[k] ? I18N[k][normLocaleIdx(l)] || I18N[k][2] || k : k);
  const pickPair = (p, l) => (Array.isArray(p) ? (normLocaleIdx(l) <= 1 ? p[0] : p[1]) : '');
  const mk = (d, t, c, x) => { const n = d.createElement(t); if (c) n.className = c; if (x != null) n.textContent = '' + x; return n; };
  const sa = (e, k, v) => e?.setAttribute?.(k, String(v)), qs = (r, s) => r?.querySelector?.(s);

  function mkBrandIcon(doc, size = 18) {
    if (!doc) return null;
    const NS = 'http://www.w3.org/2000/svg', mkS = (t, a) => { const e = typeof doc.createElementNS === 'function' ? doc.createElementNS(NS, t) : doc.createElement(t); if (e && a) for (const [k, v] of Object.entries(a)) sa(e, k, v); return e; };
    const svg = mkS('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', class: 'ag-swiss-brand-svg', 'data-swiss-mark': '1' });
    for (const [x, y, w, h, fill, rx, sk, sw] of SWISS_MARK) svg.appendChild(mkS('rect', { x, y, width: w, height: h, fill, stroke: sk || 'none', ...(rx ? { rx } : null), ...(sw ? { 'stroke-width': sw } : null) }));
    const gr = mkS('path', { d: 'M8 2v20M16 2v20M2 8h20M2 16h20', stroke: '#E5DFD3', 'stroke-width': 0.6, fill: 'none' });
    svg.insertBefore ? svg.insertBefore(gr, svg.children?.[1] || null) : svg.appendChild(gr);
    return svg;
  }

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
  const applyPatch = (c, p) => {
    if (!p || typeof p !== 'object') return;
    const fp = withAiFeatureUnblocked(c, p);
    try {
      if (typeof c?.saveSettingsBatch === 'function') return c.saveSettingsBatch(fp);
      if (typeof c?.patchConfig === 'function') return void c.patchConfig(fp);
      if (typeof c?.saveSetting === 'function') for (const [k, v] of Object.entries(fp)) c.saveSetting(k, v);
    } catch {}
  };
  const detectActivePreset = c => {
    const pal = String(readCfgVal(c, 'palette', 'obsidian'));
    if (pal === 'host') return 'host';
    if (String(readCfgVal(c, 'promptEnhancer', 'off')) !== 'on' || String(readCfgVal(c, 'contextGuard', 'off')) !== 'on') return '';
    const th = String(readCfgVal(c, 'themeOverride', 'dark'));
    if (th === 'dark') return 'xuanmo';
    const lp = String(readCfgVal(c, 'lightPreset', 'alabaster'));
    return th === 'light' ? (lp === 'crystal' ? 'xuanzhi' : lp === 'alabaster' ? 'songci' : '') : '';
  };
  function callRawRpc(win, rk, fn, py, ms, ok, to) {
    const id = nextRpcId(), prev = win[rk]; let done = 0;
    const rs = () => { if (win[rk] === my) win[rk] = prev; };
    const my = (rid, r) => { if (Number(rid) === id) { if (done) return; done = 1; clearTimeout(tm); rs(); ok(r); return; } if (typeof prev === 'function') prev(rid, r); };
    const tm = setTimeout(() => { if (done) return; done = 1; rs(); to(); }, ms); tm?.unref?.();
    try { win[rk] = my; fn(JSON.stringify({ id, ...py })); } catch (e) { done = 1; clearTimeout(tm); rs(); ok({ ok: false, reason: String(e?.message || e) }); }
  }
  const applyFlowResult = (r, bg, st) => {
    const fc = r?.flowCredits;
    if (fc?.ok && Number.isFinite(fc.credits)) { if (bg) bg.textContent = `Flow ${fc.credits} cr`; if (st) st.textContent = `Flow 实时积分已刷新：${fc.credits} 积分（profile: ${fc.profile || 'default'}）`; }
    else if (st) st.textContent = `Flow 状态：${fc?.status || 'unavailable'}（${fc?.reason || '未登录或网络超时'}）`;
  };
  function requestFlowRefresh(win, bg, st) {
    const b = win?.__agPrismMetricsBridge || G.__agPrismMetricsBridge;
    if (b && typeof b.getMetrics === 'function') {
      if (st) st.textContent = '正在零浏览器直连刷新 Google Flow 积分…';
      return void Promise.resolve(b.getMetrics({ flowRefresh: true, force: true })).then(r => applyFlowResult(r, bg, st), e => { if (st) st.textContent = `Flow 刷新异常：${String(e?.message || e)}`; });
    }
    const call = win?.__agPrismMetricsCall || G.__agPrismMetricsCall || win?.__agPrismMetrics || G.__agPrismMetrics;
    if (typeof call !== 'function') { if (st) st.textContent = 'Flow RPC 通道未连接（请确认 prism-swiss 守护进程运行中）'; return; }
    if (st) st.textContent = '正在零浏览器直连刷新 Google Flow 积分…';
    callRawRpc(win, '__agPrismMetricsResolve', call, { input: { flowRefresh: true } }, 22000, r => applyFlowResult(r, bg, st), () => { if (st && st.textContent.includes('正在')) st.textContent = '刷新请求超时或后台执行中，稍后自动更新顶栏'; });
  }
  function callStudioAction(win, action, input, cb) {
    const b = win?.__agPrismRepoBridge || G.__agPrismRepoBridge, raw = win?.__agPrismRepoCall || G.__agPrismRepoCall || win?.__agPrismRepo || G.__agPrismRepo, py = { action, input: input || {} };
    if (typeof b === 'function') return void Promise.resolve(b(py)).then(cb, e => cb({ ok: false, reason: String(e?.message || e) }));
    if (b && typeof b.call === 'function') return void Promise.resolve(b.call(py)).then(cb, e => cb({ ok: false, reason: String(e?.message || e) }));
    if (typeof raw === 'function') return void callRawRpc(win, '__agPrismRepoResolve', raw, py, 15000, cb, () => cb({ ok: false, timeout: true, reason: 'studio_rpc_timeout' }));
    cb({ ok: false, reason: 'studio_bridge_offline' });
  }

  function buildSuiteCard(doc, ctx) {
    const win = ctx.win || (typeof window !== 'undefined' ? window : G), lang = ctx.lang || 'zh-CN';
    const card = mk(doc, 'div', 'ag-swiss-suite-card');
    card.setAttribute(SUITE_CARD_ATTR, '1');
    const accTone = String(readCfgVal(ctx, 'accentTone', doc?.documentElement?.getAttribute?.('data-ag-cs-accent') || 'follow'));
    if (accTone && accTone !== 'follow') card.setAttribute('data-sw-ac', accTone);

    const hdr = mk(doc, 'div', 'ag-swiss-suite-hdr'), brWrap = mk(doc, 'span', 'ag-swiss-suite-brand');
    const bIcon = mkBrandIcon(doc, 18);
    if (bIcon) brWrap.appendChild(bIcon);
    brWrap.appendChild(mk(doc, 'span', 'ag-swiss-suite-title', tx(lang, 'brand')));
    hdr.appendChild(brWrap);
    hdr.appendChild(mk(doc, 'span', 'ag-swiss-suite-sub', tx(lang, 'sub')));
    card.appendChild(hdr);

    const mkBtn = (label, active, ak, av, onClick) => {
      const b = mk(doc, 'button', 'ag-swiss-btn', label);
      b.type = 'button';
      if (ak) b.setAttribute(ak, av);
      if (active) b.setAttribute('data-active', '1');
      b.addEventListener('click', (ev) => { ev?.stopPropagation?.(); onClick(); });
      return b;
    };

    const actPreset = detectActivePreset(ctx), preRow = mk(doc, 'div', 'ag-swiss-suite-presets'), pills = mk(doc, 'div', 'ag-swiss-suite-pills');
    preRow.appendChild(mk(doc, 'span', 'ag-swiss-row-t', tx(lang, 'presetsLbl')));
    for (const [pid, lk] of [['xuanzhi', 'pXuanzhi'], ['xuanmo', 'pXuanmo'], ['songci', 'pSongci'], ['host', 'pHost']]) {
      pills.appendChild(mkBtn(tx(lang, lk), actPreset === pid, 'data-ag-swiss-preset', pid, () => applyPatch(ctx, PERSONAL_PRESETS[pid])));
    }
    preRow.appendChild(pills);
    card.appendChild(preRow);

    const rows = mk(doc, 'div', 'ag-swiss-suite-rows'), statusEl = mk(doc, 'div', 'ag-swiss-status', '');
    const addRow = (title, desc, ctrls) => {
      const r = mk(doc, 'div', 'ag-swiss-row'), meta = mk(doc, 'div', 'ag-swiss-row-meta'), act = mk(doc, 'div', 'ag-swiss-row-act');
      meta.appendChild(mk(doc, 'span', 'ag-swiss-row-t', title));
      meta.appendChild(mk(doc, 'span', 'ag-swiss-row-d', desc));
      for (const el of ctrls) act.appendChild(el);
      r.appendChild(meta); r.appendChild(act); rows.appendChild(r);
    };

    const telVal = String(readCfgVal(ctx, 'telemetryModule', 'auto')), telOn = telVal !== 'off' && telVal !== 'false';
    const cachedFc = (() => { try { return (win?.__agPrismMetricsBridge || G.__agPrismMetricsBridge)?.getLatestSnapshot?.()?.flowCredits || null; } catch { return null; } })();
    const flowBadge = mk(doc, 'span', 'ag-swiss-badge', cachedFc?.ok && Number.isFinite(cachedFc.credits) ? `Flow ${cachedFc.credits} cr` : 'Flow ···');
    flowBadge.setAttribute('data-ag-swiss-flow-badge', '1');
    addRow(tx(lang, 'rowTelemetry'), tx(lang, 'rowTelemetryDesc'), [
      flowBadge,
      mkBtn(tx(lang, telOn ? 'btnOn' : 'btnOff'), telOn, 'data-ag-swiss-toggle', 'telemetryModule', () => applyPatch(ctx, telOn ? { telemetryModule: 'off' } : { telemetryModule: 'on', telemetryQuotaMode: 'both', telemetryMetrics: 'five,week,flow,context' })),
      mkBtn(tx(lang, 'btnRefreshFlow'), false, 'data-ag-swiss-action', 'refresh-flow', () => requestFlowRefresh(win, flowBadge, statusEl)),
    ]);

    const cgOn = String(readCfgVal(ctx, 'contextGuard', 'off')) === 'on', curThresh = String(readCfgVal(ctx, 'compactThreshold', '80'));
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
          const s = res?.allocator?.plan?.summary || res?.plan?.summary, h = res?.hygiene?.scan || res?.hygiene;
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

  function applyHeaderBrand(rootEl, doc, lang, isSwiss) {
    isSwiss ? rootEl.setAttribute('data-ag-swiss-suite', '1') : rootEl.removeAttribute('data-ag-swiss-suite');
    if (!isSwiss) return;
    const brand = tx(lang, 'brand');
    const h3 = rootEl.querySelector?.('h3');
    if (h3) setReversibleText(h3, brand);
    const bm = rootEl.querySelector?.('.ag-cs-settings-brand-mark');
    if (bm && !bm.querySelector?.('[data-swiss-mark="1"]')) {
      const ico = mkBrandIcon(doc, 20);
      if (ico) { ico.setAttribute?.('class', 'ag-cs-brand-logo-svg'); bm.replaceChildren ? bm.replaceChildren(ico) : (bm.textContent = '', bm.appendChild(ico)); }
    }
    const nTxt = rootEl.querySelector?.('[data-ag-cs-migrate="1"]')?.querySelector?.('span') || rootEl.querySelector?.('.ag-cs-beta-notice')?.querySelector?.('span');
    if (nTxt) setReversibleText(nTxt, tx(lang, 'dockNotice'));
    const aboutTitle = rootEl.querySelector?.('.ag-cs-about-repo-info')?.querySelector?.('span');
    if (aboutTitle) {
      const m = String(aboutTitle.textContent || '').match(/(v[0-9][^\s]*)/);
      setReversibleText(aboutTitle, m ? `${brand} ${m[1]}` : brand);
    }
  }

  function applySwissRowCopy(rootEl, doc, lang, ctx, isSwiss) {
    if (!rootEl) return;
    if (!isSwiss) { restoreReversibleText(rootEl); return; }
    const thOv = String(readCfgVal(ctx, 'themeOverride', 'auto'));
    const isDark = thOv === 'light' ? false : thOv === 'dark' ? true : doc?.documentElement?.getAttribute?.('data-ag-cs-theme') !== 'light';
    for (const [key, spec] of Object.entries(ROW_COPY)) {
      const row = rootEl.querySelector?.(`[data-ag-cs-row="${key}"]`) || rootEl.querySelector?.(`button[data-ag-cs-key="${key}"]`)?.closest?.('.py-2');
      if (!row) continue;
      const tEl = row.querySelector?.('[data-k="t"]');
      if (tEl && spec.t) { tEl.querySelector?.('.ag-swiss-legacy-chip')?.remove?.(); setReversibleText(tEl, pickPair(spec.t, lang)); }
      const dEl = row.querySelector?.('[data-k="d"]'), dSrc = (isDark && spec.dDark) ? spec.dDark : spec.d;
      if (dEl && dSrc) setReversibleText(dEl, pickPair(dSrc, lang));
      if (spec.o) {
        for (const btn of row.querySelectorAll?.(`button[data-ag-cs-key="${key}"]`) || []) {
          const rawVal = btn.getAttribute?.('data-ag-cs-val');
          if (rawVal == null) continue;
          let parsed = rawVal;
          try { parsed = JSON.parse(rawVal); } catch {}
          const optPair = spec.o[String(parsed)];
          if (!optPair) continue;
          const lbl = pickPair(optPair, lang);
          if (key === 'accentTone') { const sp = btn.querySelector?.('span:not(.ag-cs-tone-dot)'); if (sp) setReversibleText(sp, lbl); }
          else setReversibleText(btn, lbl);
        }
      }
    }
  }

  function markLegacyRows(rootEl, doc, lang) {
    const tagTxt = tx(lang, 'legacyTag');
    for (const k of LEGACY_KEYS) {
      const btn = rootEl.querySelector?.(`button[data-ag-cs-key="${k}"]`), row = btn?.closest?.('.py-2') || btn?.parentElement?.parentElement;
      if (!row) continue;
      row.setAttribute('data-ag-swiss-legacy-row', '1');
      const titleEl = row.querySelector?.('[data-k="t"]');
      if (titleEl && !row.querySelector?.('.ag-swiss-legacy-chip')) titleEl.appendChild(mk(doc, 'span', 'ag-swiss-legacy-chip', tagTxt));
    }
  }

  function registerDockSlot(win) {
    if (!win) return;
    const slot = {
      id: DOCK_SLOT_ID, tab: 'appearance', order: 1,
      render(container, dockCtx) {
        const doc = dockCtx?.doc || container?.ownerDocument || (typeof document < 'u' ? document : null);
        if (!doc || !container) return;
        const rn = typeof container.getRootNode === 'function' ? container.getRootNode() : null;
        ensureStyle(doc, rn && rn !== doc ? rn : null);
        try { (dockCtx?.win || win)?.__agPrismSwissV243Compat?.sync?.(doc); } catch {}
        const cfg = dockCtx?.state?.config || {}, lang = dockCtx?.state?.lang || cfg.language || 'zh-CN';
        const card = buildSuiteCard(doc, { doc, win: dockCtx?.win || win, lang, effVal: (k) => cfg[k], patchConfig: dockCtx?.patchConfig });
        container.replaceChildren ? container.replaceChildren(card) : (container.textContent = '', container.appendChild(card));
      },
    };
    const arr = Array.isArray(G.__agPrismDockSlots) ? G.__agPrismDockSlots : (Array.isArray(win.__agPrismDockSlots) ? win.__agPrismDockSlots : []);
    const had = arr.some((s) => s && s.id === DOCK_SLOT_ID);
    for (let i = arr.length - 1; i >= 0; i--) if (!arr[i] || arr[i].id === DOCK_SLOT_ID) arr.splice(i, 1);
    arr.push(slot);
    try { G.__agPrismDockSlots = arr; win.__agPrismDockSlots = arr; } catch {}
    if (!had) try { if (win.__agPrismDock?.getState?.()?.open) win.__agPrismDock.refresh?.({ skipHydrate: true }); } catch {}
  }

  function syncHeader(palOverride, docOv, langOv) {
    const doc = docOv || (typeof document < 'u' ? document : G?.document || null);
    const sec = doc?.getElementById?.('ag-cs-settings-sec');
    if (!sec) return false;
    const win = doc.defaultView || (typeof window < 'u' ? window : G);
    const pal = String(palOverride || doc.documentElement?.getAttribute?.('data-ag-cs-palette') || win?.__agPrism?.getState?.()?.cfg?.palette || 'obsidian');
    const lang = langOv || doc.documentElement?.getAttribute?.('data-ag-cs-lang') || win?.__agPrism?.getState?.()?.cfg?.language || 'zh-CN';
    const isSwiss = pal !== 'host';
    ensureStyle(doc, getDockSr(doc));
    applyHeaderBrand(sec, doc, lang, isSwiss);
    if (!isSwiss) restoreReversibleText(sec);
    return true;
  }

  function formatSummary(pal, lightPreset, motLvl, ui = {}) {
    const isZhUi = /[\u4e00-\u9fff]/.test(String(ui.optObsidian || ui.optMotionStandard || ui.sectionTitle || ''));
    const lang = isZhUi ? 'zh-CN' : 'en';
    const runHdr = () => { try { syncHeader(pal, null, lang); } catch {} };
    runHdr();
    try { Promise.resolve().then(runHdr); } catch {}
    if (pal === 'host') {
      const palLbl = ui.optHost || 'Host';
      const lightLbl = lightPreset === 'alabaster' ? (ui.optLightAlabaster || 'Warm Alabaster') : (ui.optLightCrystal || 'Daylight Crystal');
      const motLbl = ({ off: ui.optMotionOff || 'Off', subtle: ui.optMotionSubtle || 'Subtle', standard: ui.optMotionStandard || 'Standard' })[motLvl] || ui.optMotionUltra || 'Ultra';
      return `${palLbl} · ${lightLbl} · ${motLbl}`;
    }
    const palLbl = pickPair(ROW_COPY.palette.o[pal === 'warm' ? 'warm' : 'obsidian'], lang);
    const lightLbl = pickPair(ROW_COPY.lightPreset.o[lightPreset === 'alabaster' ? 'alabaster' : 'crystal'], lang);
    const motLbl = ({ off: ui.optMotionOff || (isZhUi ? '关闭' : 'Off'), subtle: ui.optMotionSubtle || (isZhUi ? '静谧' : 'Subtle'), standard: ui.optMotionStandard || (isZhUi ? '标准' : 'Standard') })[motLvl] || ui.optMotionUltra || (isZhUi ? '完整' : 'Full');
    return `${palLbl} · ${lightLbl} · ${motLbl}`;
  }

  function sync(rootEl, ctx = {}) {
    if (!rootEl) return false;
    const doc = ctx.doc || rootEl.ownerDocument || (typeof document < 'u' ? document : null);
    if (!doc) return false;
    const win = ctx.win || doc.defaultView || (typeof window < 'u' ? window : G);
    ensureStyle(doc, getDockSr(doc));
    try { win?.__agPrismSwissV243Compat?.sync?.(doc); } catch {}
    registerDockSlot(win);
    const pal = String(readCfgVal(ctx, 'palette', 'obsidian')), isSwiss = pal !== 'host', lang = ctx.lang || 'zh-CN';
    applyHeaderBrand(rootEl, doc, lang, isSwiss);
    if (!isSwiss) {
      try { rootEl.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.((n) => n.removeAttribute?.('data-ag-swiss-legacy-row')); } catch {}
      try { rootEl.querySelectorAll?.('.ag-swiss-legacy-chip')?.forEach?.((n) => n.remove?.()); } catch {}
    }
    applySwissRowCopy(rootEl, doc, lang, ctx, isSwiss);
    const oldP = rootEl.querySelector?.('.ag-cs-preset-row');
    if (oldP) isSwiss ? oldP.setAttribute('hidden', '') : oldP.removeAttribute('hidden');
    const acc = String(readCfgVal(ctx, 'accentTone', doc?.documentElement?.getAttribute?.('data-ag-cs-accent') || 'follow'));
    const sig = [lang, pal, acc, readCfgVal(ctx, 'themeOverride', 'dark'), readCfgVal(ctx, 'lightPreset', 'alabaster'), readCfgVal(ctx, 'telemetryModule', 'auto'), readCfgVal(ctx, 'telemetryQuotaMode', 'both'), readCfgVal(ctx, 'contextGuard', 'off'), readCfgVal(ctx, 'compactThreshold', '80'), readCfgVal(ctx, 'promptEnhancer', 'off'), readCfgVal(ctx, 'hostLocalization', 'auto')].join('|');
    const ex = rootEl.querySelector?.(`[${SUITE_CARD_ATTR}="1"]`);
    if (ex && rootEl.__agSwissSuiteSig === sig) { if (isSwiss) markLegacyRows(rootEl, doc, lang); return true; }
    const anc = rootEl.querySelector?.('.ag-cs-settings-topdeck') || rootEl.querySelector?.('.ag-cs-settings-groups');
    if (anc && anc.parentNode) {
      const next = buildSuiteCard(doc, { ...ctx, doc, win, lang });
      ex && ex.parentNode ? ex.parentNode.replaceChild(next, ex) : anc.parentNode.insertBefore(next, anc);
      rootEl.__agSwissSuiteSig = sig;
    }
    if (isSwiss) markLegacyRows(rootEl, doc, lang);
    return true;
  }

  function dispose(docOv, winOv) {
    const doc = docOv || (typeof document < 'u' ? document : null), win = winOv || (typeof window < 'u' ? window : G);
    try { doc?.getElementById?.(STYLE_ID)?.remove?.(); } catch {}
    try {
      const sr = getDockSr(doc);
      sr?.getElementById?.(STYLE_ID)?.remove?.();
      sr?.querySelectorAll?.(`[data-dock-slot-id="${DOCK_SLOT_ID}"]`)?.forEach?.((n) => n.remove?.());
    } catch {}
    try { doc?.querySelectorAll?.(`[${SUITE_CARD_ATTR}="1"], .ag-swiss-legacy-chip`)?.forEach?.((n) => n.remove?.()); } catch {}
    try {
      const sec = doc?.getElementById?.('ag-cs-settings-sec');
      sec?.removeAttribute?.('data-ag-swiss-suite');
      sec?.querySelector?.('.ag-cs-preset-row')?.removeAttribute?.('hidden');
      sec?.querySelectorAll?.('[data-ag-swiss-legacy-row="1"]')?.forEach?.((n) => n.removeAttribute?.('data-ag-swiss-legacy-row'));
      restoreReversibleText(sec);
    } catch {}
    for (const tg of [win, G]) {
      try { if (Array.isArray(tg?.__agPrismDockSlots)) tg.__agPrismDockSlots = tg.__agPrismDockSlots.filter((s) => !s || s.id !== DOCK_SLOT_ID); } catch {}
    }
    try { if (win?.__agPrismDock?.getState?.()?.open) win.__agPrismDock.refresh?.({ skipHydrate: true }); } catch {}
  }

  return { STYLE_ID, DOCK_SLOT_ID, PERSONAL_PRESETS, LEGACY_KEYS, ROW_COPY, LOCALES, I18N, mkBrandIcon, registerDockSlot, syncHeader, formatSummary, sync, dispose };
});
