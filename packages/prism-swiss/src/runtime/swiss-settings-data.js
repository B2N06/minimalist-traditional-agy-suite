// Added 2026-12-28 (minimalist-traditional-agy-suite): Static data, presets, i18n, CSS & brand mark for swiss-settings-suite.js (__agPrismSwissSettingsData).
// Strict 0 DOM HTML-sink writes / 0 backdrop-filter / 0 :has() / <= 40 KB.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissSettingsData = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissSettingsData = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const F = Object.freeze;
  const STYLE_ID = 'ag-prism-swiss-settings-css';
  const SUITE_CARD_ATTR = 'data-ag-swiss-suite-card';
  const DOCK_SLOT_ID = 'swiss-personal-suite';
  const ORIG_ATTR = 'data-ag-swiss-orig-txt';
  const LEGACY_KEYS = F(['homeRipple', 'homeGlow', 'convRipple', 'mascot']);
  const COMPACT_THRESHOLDS = F(['75', '80', '85', '90']);
  const SPRING_FEELS = F(['snappy', 'smooth', 'bouncy', 'off']);
  const SWISS_MARK = F([
    [0.5, 0.5, 23, 23, '#F7F4ED', 4, '#D5CEC0', 1],
    [4, 4, 7.2, 12.4, '#1E1D1B'],
    [12.8, 4, 7.2, 6.8, '#7A2432'],
    [12.8, 11.9, 7.2, 1.2, '#35566B'],
    [12.8, 13.55, 7.2, 1.2, '#3B5E4B'],
    [12.8, 15.2, 7.2, 1.2, '#87562B'],
    [4, 18, 16, 2, '#1E1D1B'],
  ]);

  const BASE_SWISS_PRESET = F({
    palette: 'obsidian', homeRipple: false, homeGlow: false, ripple: 'off', convRipple: 'off', mascot: 'off',
    darkAuraStyle: 'prism', darkAura: 'balanced', ambientIntensity: '70', promptEnhancer: 'on', contextGuard: 'on',
    compactThreshold: '80', telemetryModule: 'on', telemetryQuotaMode: 'both',
    telemetryMetrics: 'five,week,flow,context', hostLocalization: 'auto',
  });

  const PERSONAL_PRESETS = F({
    xuanzhi: F({ ...BASE_SWISS_PRESET, themeOverride: 'light', lightPreset: 'crystal', accentTone: 'follow' }),
    xuanmo: F({ ...BASE_SWISS_PRESET, themeOverride: 'dark', lightPreset: 'alabaster', accentTone: 'follow' }),
    songci: F({ ...BASE_SWISS_PRESET, themeOverride: 'light', lightPreset: 'alabaster', accentTone: 'cobalt', darkAuraStyle: 'neon' }),
    jiaocha: F({ ...BASE_SWISS_PRESET, palette: 'warm', themeOverride: 'dark', lightPreset: 'alabaster', accentTone: 'amber', darkAuraStyle: 'neon' }),
    host: F({ themeId: 'classic', palette: 'host', themeOverride: 'auto', preAstraPalette: '' }),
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
    pJiaocha: e11('焦茶暖墨', '焦茶暖墨', 'Warm Ink'),
    pHost: e11('原生回退', '原生回退', 'Host Native'),
    rowTelemetry: e11('三源额度与 Flow 直连积分', '三源額度與 Flow 直連積分', '3-Source Quota & Flow Credits'),
    rowTelemetryDesc: e11('显示 512K 上下文、5h/周配额及零浏览器 Google Flow 实时余额', '顯示 512K 上下文、5h/週配額及零瀏覽器 Google Flow 即時餘額', 'Shows context, 5h/weekly pools & zero-browser Google Flow balance'),
    rowHandoff: e11('上下文超限 Handoff → /compact', '上下文超限 Handoff → /compact', 'Context Handoff -> /compact'),
    rowHandoffDesc: e11('达到警戒线后弹出 2px 勃艮第红提示，确认后生成脱敏交接文档并压缩', '達到警戒線後彈出 2px 勃艮第紅提示，確認後產生脫敏交接並壓縮', 'Shows 2px burgundy guard at threshold for redacted HANDOFF.md & /compact'),
    rowStudio: e11('个人 Studio 输入栏（Gemini 双端 + 媒体路由）', '個人 Studio 輸入欄（Gemini 雙端 + 媒體路由）', 'Personal Studio Bar (Gemini + Media)'),
    rowStudioDesc: e11('输入栏常驻 Gemini 分屏、网页提示词导读、Flow/内置四类媒体路由与资产溯源匣', '輸入欄常駐 Gemini 分屏、提示詞導讀、Flow/內置媒體路由與資產溯源匣', 'Composer bar for Gemini split, prompt guide, Flow/built-in media & asset vault'),
    rowSpring: e11('Apple 弹簧手感与侧栏文件夹动效', 'Apple 彈簧手感與側欄資料夾動效', 'Apple Spring Feel & Folder Motion'),
    rowSpringDesc: e11('独立调节全控件阻尼弹簧手感（清脆/柔和/灵动/关闭）与侧栏文件夹非线性展开', '獨立調節全控制項阻尼彈簧手感（清脆/柔和/靈動/關閉）與側欄資料夾非線性展開', 'Tune damped spring feel (Snappy/Smooth/Bouncy/Off) & sidebar folder motion independently'),
    sfSnappy: e11('清脆', '清脆', 'Snappy'),
    sfSmooth: e11('柔和', '柔和', 'Smooth'),
    sfBouncy: e11('灵动', '靈動', 'Bouncy'),
    sfOff: e11('关闭', '關閉', 'Off'),
    btnFolderMotion: e11('文件夹动效', '資料夾動效', 'Folder Motion'),
    rowI18n: e11('中文界面汉化', '中文介面漢化', 'Host Localization'),
    rowAlloc: e11('3 天周期插件零拷贝分配与缓存瘦身', '3 天週期插件零拷貝分配與快取瘦身', '3-Day Plugin Allocator & Cache Hygiene'),
    allocDueBadge: e11('待巡检', '待巡檢', 'Check Due'),
    btnOn: e11('已开启', '已開啟', 'On'),
    btnOff: e11('已关闭', '已關閉', 'Off'),
    btnRefreshFlow: e11('刷新 Flow 积分', '重新整理 Flow 積分', 'Refresh Flow'),
    btnGeminiSplit: e11('唤起 Gemini 分屏', '喚起 Gemini 分屏', 'Gemini Split'),
    btnScanAlloc: e11('干跑扫描分配与缓存', '乾跑掃描分配與快取', 'Dry-Run Scan'),
    legacyTag: e11('旧特效兼容项', '舊特效相容項', 'Legacy Compatibility'),
    dockNotice: e11('随时按 Alt+Shift+P 打开右侧极简传统色快捷控制栏', '隨時按 Alt+Shift+P 開啟右側極簡傳統色快捷控制欄', 'Press Alt+Shift+P anytime to open the Swiss Traditional Control Dock'),
  });

  const RC = (t, d, o, dDark) => ({ t, d, ...(dDark ? { dDark } : null), ...(o ? { o } : null) });
  const ROW_COPY = F({
    palette: RC(['套件配色基调', 'Suite Palette Base'], ['在「跟随原生」、焦茶暖墨与玄墨宣纸三套极简传统色基调间切换。', 'Switch between Host Native, Warm Ink, and Xuan Ink / Xuan Paper Swiss palettes.'], { host: ['跟随原生', 'Host Native'], warm: ['焦茶暖墨', 'Warm Ink'], obsidian: ['玄墨宣纸', 'Xuan Ink / Paper'] }),
    lightPreset: RC(['浅色传统纸瓷质感', 'Light Paper & Celadon Surface'], ['在宣纸素白与宋瓷汝窑青白两套传统浅色材质间切换。', 'Switch between Xuan Paper warm ivory and Song Celadon pale glaze in light mode.'], { crystal: ['宣纸素白', 'Xuan Paper'], alabaster: ['宋瓷汝窑', 'Song Celadon'] }, ['当前处于玄墨暗色，切换至浅色模式后生效（宣纸素白 / 宋瓷汝窑）。', 'Currently in dark Xuan Ink mode; applies when switching to light theme.']),
    darkAuraStyle: RC(['瑞士方块阵列风格', 'Swiss Square Grid Style'], ['切换聊天背景瑞士国际主义实色动效方块的配色排布：秩序方阵或四色传统色韵。', 'Choose chat background solid-square arrangement: architectural grid or 4-color traditional palette.'], { prism: ['秩序方阵', 'Ordered Grid'], neon: ['传统色韵', 'Traditional Palette'] }),
    accentTone: RC(['传统强调色倾向', 'Traditional Accent Tone'], ['调节线条高亮、焦点环、刻度指示与聊天背景悬停方块的中国传统色主调。', 'Adjust highlight lines, focus rings, telemetry ticks, and chat background hover accent.'], { follow: ['勃艮第红', 'Burgundy'], cobalt: ['花青靛', 'Huaqing Blue'], iris: ['雪青紫', 'Xueqing Iris'], amber: ['赭石暖', 'Zheshi Ochre'], mono: ['玄墨单色', 'Ink Mono'] }),
    cornerStyle: RC(['界面几何圆角', 'Geometric Corner Radius'], ['统一调节输入框、卡片与弹出面板的瑞士网格几何边角曲率。', 'Adjust Swiss grid geometric corner radius across composer, cards, and popovers.'], { sharp: ['瑞士锐角', 'Swiss Sharp'], balanced: ['均衡标准', 'Balanced'], soft: ['柔和圆润', 'Soft'] }),
    ambientIntensity: RC(['聊天方块背景透明度', 'Chat Square Background Opacity'], ['控制聊天界面瑞士国际主义实色动效方块的透明度，默认柔和（70%）不遮挡正文阅读。', 'Control opacity of the Swiss solid-color kinetic squares chat background (70% default, text-safe).'], { 0: ['关闭 (0%)', 'Off (0%)'], 35: ['微隐 (35%)', 'Subtle (35%)'], 70: ['柔和 (70%)', 'Soft (70%)'], 100: ['清晰 (100%)', 'Clear (100%)'] }),
    darkAura: RC(['方块动效活跃度', 'Square Motion Activity'], ['调节聊天背景瑞士方块在平常待机与鼠标滑过时的律动密度与响应幅度。', 'Adjust idle breathing density and hover response cadence of the Swiss square background.'], { subtle: ['静谧', 'Quiet'], balanced: ['均衡', 'Balanced'], vivid: ['灵动', 'Lively'] }),
    motionLevel: RC(['套件动效等级', 'Suite Motion Level'], ['控制 2px 瑞士线条、Apple 弹簧交互与聊天方块背景动效幅度；关闭后静态呈现，零持续动画开销。', 'Control 2px Swiss line traces, Apple spring controls, and chat square motion; Off renders statically at 0 rAF.']),
    performanceMode: RC(['套件性能模式', 'Suite Performance Mode'], ['在性能优先（1x DPR 降频）、均衡与画质优先之间调节聊天背景方块与交互动效开销。', 'Balance chat square background DPR/frame rate and transitions between Performance, Balanced, and Quality.']),
    ignoreReducedMotion: RC(['忽略系统减弱动效', 'Ignore System Reduced Motion'], ['开启后即使系统启用减弱动效，仍保留 2px 瑞士线条与聊天方块待机/悬停动效。', 'Keep 2px Swiss line traces and chat square motion active even when OS reduced motion is enabled.']),
    homeGlow: RC(['旧版首页地平线光晕', 'Legacy Home Horizon Glow'], ['瑞士模式下默认礼让关闭以保持纸本极简质感；切换「跟随原生」后生效。', 'Auto-yielded in Swiss mode for flat paper clarity; active in Host Native mode.']),
    targetFps: RC(['动效帧率上限', 'Motion Frame-Rate Cap'], ['控制聊天方块悬停交互与过渡动效的最高刷新率上限，兼顾流畅度与低功耗。', 'Cap refresh rate for hover interactions and transitions to balance smoothness and battery.']),
    homeLayout: RC(['欢迎页工作台版式', 'Welcome Workspace Layout'], ['切换欢迎页为个人极简瑞士工作台、经典布局或宿主原生首页。', 'Switch home view between Personal Swiss Studio, Classic, or Host Native layout.']),
    homeRipple: RC(['旧版首页水波纹', 'Legacy Home Ripple'], ['瑞士模式下默认礼让关闭以保持纸本极简质感；切换「跟随原生」后生效。', 'Auto-yielded in Swiss mode to preserve flat paper clarity; active in Host Native mode.']),
    convRipple: RC(['旧版对话极光涟漪', 'Legacy Conversation Aura'], ['已由瑞士国际主义实色动效方块聊天背景替代；切换「跟随原生」后可恢复。', 'Replaced by the Swiss solid-color kinetic squares background; available in Host Native mode.']),
    logoInk: RC(['品牌印记着色', 'Brand Mark Ink'], ['选择套件顶部标志采用当前传统强调色（勃艮第红等）或常规墨色。', 'Render the top brand mark using the active traditional accent or neutral ink.']),
    hostLocalization: RC(['界面中文汉化', 'Host Chinese Localization'], ['将宿主英文界面与菜单自动转译为简体中文，支持自动识别或手动开关。', 'Translate host UI and menus to Chinese automatically or toggle manually.']),
    composerRestyle: RC(['输入栏瑞士网格排版', 'Swiss Grid Composer'], ['为对话输入区应用 1px 网格细线、零毛玻璃卡片与个人 Studio 工具栏。', 'Apply 1px Swiss hairline framing, zero blur, and Personal Studio toolbar to composer.']),
    telemetryModule: RC(['三源额度与上下文条', '3-Source Telemetry Bar'], ['在对话栏显示上下文窗口占比、5h/周配额及 Google Flow 直连实时积分。', 'Display context usage, 5h/weekly quotas, and live Google Flow credits in chat.']),
    sidebarRestyle: RC(['侧边栏极简网格排版', 'Swiss Grid Sidebar'], ['为侧边栏应用宣纸/玄墨底色与 1px 瑞士分割线，减少视觉干扰。', 'Apply traditional paper/ink tones and 1px Swiss hairlines to the sidebar.']),
    mascot: RC(['旧版桌面宠物', 'Legacy Desktop Mascot'], ['瑞士极简模式下默认关闭以专注对话阅读；需要时可手动开启。', 'Disabled by default in Minimalist Swiss mode for distraction-free reading.']),
  });

  const SEC = 'html[data-ag-cs-style]:not(#_) #ag-cs-settings-sec[data-ag-swiss-suite="1"]';
  const CARD_ACC = [['cobalt', '#35566B', '#6B9AB8'], ['iris', '#5B4B7A', '#9F8EC4'], ['amber', '#87562B', '#D49B6A'], ['mono', '#5E584F', '#8C857A']]
    .map(([k, l, d]) => `.ag-swiss-suite-card[data-sw-ac="${k}"]{--sw-ac:${l}}html[data-ag-cs-theme="dark"] .ag-swiss-suite-card[data-sw-ac="${k}"],:host([data-theme="dark"]) .ag-swiss-suite-card[data-sw-ac="${k}"]{--sw-ac:${d};--sw-on:#141312}`).join('');
  const TONE_DOTS = [['follow', '#7A2432'], ['cobalt', '#35566B'], ['iris', '#5B4B7A'], ['amber', '#87562B'], ['mono', '#5E584F']]
    .map(([k, c]) => `${SEC} .ag-cs-tone-dot[data-tone="${k}"]{background:${c}!important}`).join('');
  const SUITE_CSS = (
    `$E{$R;$N;$F}$E .ag-cs-settings-fold-head{$R;background:$Sc,#1C1A18)!;border:1px solid $Sh,#2C2926)!;border-top:2px solid $Sa,#B24C5D)!;$N;$F}` +
    `$E .ag-cs-settings-card{border-radius:4px!;background:$Sc,#1C1A18)!;border:1px solid $Sh,#2C2926)!;$N;$F}` +
    `$E :is(.ag-cs-subtabs,.ag-cs-seg,.ag-cs-seg-group){background:$Sv,#141312)!;border:1px solid $Sh,#2C2926)!;$R;$N;$F}` +
    `$E :is(.ag-cs-subtab-btn,.ag-cs-seg-btn,.ag-cs-cfg-btn,.ag-cs-preset-btn,.ag-cs-thought-btn,.ag-cs-thought-prof-chip,.ag-cs-cfg-footer){$R;$N;$F}` +
    `$E :is(.ag-cs-subtab-btn:is([aria-selected="true"],.is-active),.ag-cs-seg-btn:is([aria-pressed="true"],[data-active="1"],.is-active)){background:$Sa,#B24C5D)!;color:var(--s-accent-on-fill,#FAF8F3)!;border-color:$Sa,#B24C5D)!}` +
    `$E .ag-cs-beta-notice{background:var(--s-surface-sidebar,#1C1A18)!;border:1px solid $Sh,#2C2926)!;border-left:2px solid $Sa,#B24C5D)!;$R;color:var(--s-text-secondary,#A39C90)!;$N}` +
    '$C-card{--sw-ac:var(--c-accent-line,#7A2432);--sw-on:var(--s-accent-on-fill,#FAF8F3);display:flex;flex-direction:column;gap:10px;padding:12px 14px;margin:4px 0 10px;border:1px solid $B;border-top:2px solid var(--sw-ac);border-radius:2px;background:var(--card,#FAF8F3);font-variant-numeric:tabular-nums}' +
    'html[data-ag-cs-theme="dark"] $C-card,:host([data-theme="dark"]) $C-card{--sw-ac:var(--c-accent-line,#B24C5D);--sw-on:#FAF8F3;background:#1C1A18;border-color:#2E2A26;border-top-color:var(--sw-ac)}' +
    CARD_ACC +
    '$C-hdr{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;padding-bottom:6px;border-bottom:1px solid $B}' +
    '$C-brand{display:inline-flex;align-items:center;gap:7px;min-width:0}$C-title{font-size:13.5px;font-weight:700;letter-spacing:.02em;color:$P}' +
    '$C-sub,.ag-swiss-status{font-size:11px;color:$M}$C-presets,.ag-swiss-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}' +
    '$C-pills,.ag-swiss-row-act{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap}' +
    '.ag-swiss-btn{appearance:none;height:26px;padding:0 10px;border-radius:2px;border:1px solid $B;background:var(--ag-cs-pill-bg,transparent);color:$P;font-size:11.5px;font-weight:500;cursor:pointer;white-space:nowrap}' +
    '.ag-swiss-btn:hover{border-color:var(--sw-ac)}.ag-swiss-btn:focus-visible{outline:2px solid var(--sw-ac);outline-offset:1px}.ag-swiss-btn[data-active="1"]{background:var(--sw-ac);border-color:var(--sw-ac);color:var(--sw-on);font-weight:600}' +
    '$C-rows{display:flex;flex-direction:column;border-top:1px solid $B}.ag-swiss-row{gap:10px;padding:8px 0;border-bottom:1px solid $B}.ag-swiss-row:last-child{border-bottom:0;padding-bottom:2px}' +
    '.ag-swiss-row-meta{display:flex;flex-direction:column;gap:2px;min-width:180px;flex:1}.ag-swiss-row-t{font-size:12.5px;font-weight:600;color:$P}.ag-swiss-row-d{font-size:11px;color:$M;line-height:1.4}' +
    '.ag-swiss-badge{display:inline-flex;align-items:center;height:22px;padding:0 7px;border-radius:2px;border:1px solid $B;font-size:11px;font-weight:600;color:#35566B}' +
    '.ag-swiss-badge[data-warn="1"]{color:#87562B;border-color:#87562B}' +
    'html[data-ag-cs-theme="dark"] .ag-swiss-badge,:host([data-theme="dark"]) .ag-swiss-badge{color:#8AB6D3;border-color:#2E2A26}' +
    'html[data-ag-cs-theme="dark"] .ag-swiss-badge[data-warn="1"],:host([data-theme="dark"]) .ag-swiss-badge[data-warn="1"]{color:#D49B6A;border-color:#D49B6A}' +
    '.ag-swiss-status{line-height:1.45;padding:4px 0 0}[data-ag-swiss-legacy-row="1"]{opacity:.62}.ag-swiss-legacy-chip{display:inline-block;margin-left:6px;padding:0 5px;font-size:10px;border:1px solid $B;border-radius:2px;color:$M}' +
    '$E .ag-cs-tone-dot{$N;border-radius:1px!}'
  ).replace(/\$S[cvha]|\$[ENBFPMRC]/g, (m) => ({ $E: SEC, $C: '.ag-swiss-suite', $N: 'box-shadow:none!', $F: 'backdrop-filter:none!', $R: 'border-radius:2px!', $B: 'var(--hairline,var(--ag-cs-border-1,#D5CEC0))', $P: 'var(--ink-primary,var(--foreground))', $M: 'var(--ink-muted,var(--muted-foreground))', $Sc: 'var(--s-surface-card', $Sv: 'var(--s-surface-canvas', $Sh: 'var(--s-border-hairline', $Sa: 'var(--s-accent-line' }[m])).replace(/!/g, '!important') + TONE_DOTS;

  const normLocaleIdx = (l) => {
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
  const sa = (e, k, v) => e?.setAttribute?.(k, String(v));

  function mkBrandIcon(doc, size = 18) {
    if (!doc) return null;
    const NS = 'http://www.w3.org/2000/svg';
    const mkS = (t, a) => {
      const e = typeof doc.createElementNS === 'function' ? doc.createElementNS(NS, t) : doc.createElement(t);
      if (e && a) for (const [k, v] of Object.entries(a)) sa(e, k, v);
      return e;
    };
    const svg = mkS('svg', { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false', class: 'ag-swiss-brand-svg', 'data-swiss-mark': '1' });
    for (const [x, y, w, h, fill, rx, sk, sw] of SWISS_MARK) {
      svg.appendChild(mkS('rect', { x, y, width: w, height: h, fill, stroke: sk || 'none', ...(rx ? { rx } : null), ...(sw ? { 'stroke-width': sw } : null) }));
    }
    const gr = mkS('path', { d: 'M8 2v20M16 2v20M2 8h20M2 16h20', stroke: '#E5DFD3', 'stroke-width': 0.6, fill: 'none' });
    svg.insertBefore ? svg.insertBefore(gr, svg.children?.[1] || null) : svg.appendChild(gr);
    return svg;
  }

  return F({
    STYLE_ID, SUITE_CARD_ATTR, DOCK_SLOT_ID, ORIG_ATTR, LEGACY_KEYS, COMPACT_THRESHOLDS, SPRING_FEELS,
    PERSONAL_PRESETS, LOCALES, I18N, ROW_COPY, SUITE_CSS, normLocaleIdx, tx, pickPair, mkBrandIcon,
  });
});
