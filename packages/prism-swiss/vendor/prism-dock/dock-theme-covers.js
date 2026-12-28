// Minimalist Traditional-Color Suite -- Swiss Theme Cover Posters & Fine-Tuning Studio
(function (root) {
  'use strict';
  const G = root || (typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : null);
  if (!G) return;
  const NS = 'http://www.w3.org/2000/svg';
  const Fn = (v) => typeof v === 'function', S = String, A = Array.isArray;
  const DEFAULT_BOREALIS_REPO = 'https://github.com/B2N06/minimalist-traditional-agy-suite';
  const SAFE_REPO_RE = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\/.*)?$/;
  const ACCENT_DOTS = Object.freeze({
    follow: '#B24C5D',
    cobalt: '#35566B',
    iris: '#5B4B7A',
    amber: '#87562B',
    mono: '#5E584F',
  });
  const BR_PALS = Object.freeze({ dark: Object.freeze({}), light: Object.freeze({}) });

  const mks = (doc, tag, attrs = null, kids = null) => {
    const n = Fn(doc?.createElementNS) ? doc.createElementNS(NS, tag) : doc.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v != null && v !== false) n.setAttribute?.(k, S(v));
      }
    }
    if (A(kids)) for (const c of kids) if (c) n.appendChild(c);
    return n;
  };
  const sanitizeRepoUrl = (raw, fallback = '') => {
    const u = S(raw || '').trim();
    if (SAFE_REPO_RE.test(u)) return u;
    return SAFE_REPO_RE.test(fallback) ? fallback : '';
  };

  // Pure Swiss International-Style + Chinese Traditional Color vector posters (0fps idle, 0 external downloads)
  function renderThemeCover(doc, opts = {}) {
    if (!doc || !Fn(doc.createElement)) return null;
    const tid = S(opts.themeId || 'xuanmo').trim().toLowerCase();
    const isL = opts.isDark === false;
    const SPEC = {
      xuanmo: { bg: '#141312', grid: '#2C2926', c1: '#1C1A18', ac: '#B24C5D', a2: '#6B9AB8', a3: '#D49B6A', a4: '#78A68C', ink: '#E8E3D9' },
      xuanzhi: { bg: '#F7F4ED', grid: '#D5CEC0', c1: '#EFEAE0', ac: '#7A2432', a2: '#35566B', a3: '#87562B', a4: '#3B5E4B', ink: '#1E1D1B' },
      songci: { bg: '#EEF2F1', grid: '#C5D0CE', c1: '#E3E9E7', ac: '#35566B', a2: '#3B5E4B', a3: '#7A2432', a4: '#87562B', ink: '#1A2024' },
      jiaocha: { bg: '#161412', grid: '#312B25', c1: '#221E1A', ac: '#D49B6A', a2: '#B24C5D', a3: '#78A68C', a4: '#6B9AB8', ink: '#E8E3D9' },
      host: { bg: isL ? '#F1F3F5' : '#18191B', grid: isL ? '#D4D8DD' : '#2C2E33', c1: isL ? '#E5E8EC' : '#222428', ac: isL ? '#5E584F' : '#8C857A', a2: isL ? '#8A8F98' : '#555A64', a3: isL ? '#A8AEB8' : '#454A52', a4: isL ? '#C0C5CE' : '#383C44', ink: isL ? '#26292E' : '#C8CCD4' },
    };
    const p = SPEC[tid] || (isL ? SPEC.xuanzhi : SPEC.xuanmo);
    const kids = [
      mks(doc, 'rect', { x: 0, y: 0, width: 340, height: 158, fill: p.bg }),
      mks(doc, 'path', { d: 'M56 0V158M112 0V158M168 0V158M224 0V158M280 0V158M0 40H340M0 80H340M0 120H340', stroke: p.grid, 'stroke-width': 1, fill: 'none' }),
      mks(doc, 'rect', { x: 0, y: 0, width: 340, height: 3, fill: p.ac }),
      mks(doc, 'rect', { x: 56, y: 40, width: 56, height: 80, fill: p.c1 }),
      mks(doc, 'rect', { x: 112, y: 40, width: 56, height: 40, fill: p.ac }),
      mks(doc, 'rect', { x: 168, y: 80, width: 56, height: 40, fill: p.a2, opacity: '0.88' }),
      mks(doc, 'rect', { x: 224, y: 40, width: 56, height: 40, fill: p.a3, opacity: '0.85' }),
      mks(doc, 'rect', { x: 224, y: 80, width: 56, height: 40, fill: p.a4, opacity: '0.82' }),
      mks(doc, 'rect', { x: 56, y: 126, width: 112, height: 6, fill: p.ink, opacity: '0.78' }),
      mks(doc, 'rect', { x: 176, y: 126, width: 48, height: 6, fill: p.ac }),
    ];
    return mks(doc, 'svg', {
      class: `pd-cover-svg pd-cover-${tid}`,
      viewBox: '0 0 340 158',
      preserveAspectRatio: 'xMidYMid slice',
      'aria-hidden': 'true',
    }, kids);
  }

  function createCoverLoader() {
    return {
      bindImage() {},
      revokeAll() {},
      prunePolarity() {},
      invalidate() {},
      clearCache() {},
      isRevoked: () => false,
    };
  }

  const getReadme = (win) => {
    const r = win?.__agPrismThemeReadme || G.__agPrismThemeReadme || null;
    if (r && Fn(r.renderThemeReadmeCard)) return r;
    if (typeof require === 'function') {
      try { const m = require('./dock-theme-readme.js'); if (m && Fn(m.renderThemeReadmeCard)) return m; } catch {}
    }
    return null;
  };
  const renderThemeReadmeCard = (el, ctx, opts = {}) => {
    const rm = getReadme(ctx?.win || G.window || G);
    if (Fn(rm?.renderThemeReadmeCard)) return rm.renderThemeReadmeCard(el, ctx, { fallbackDesc: lt(ctx, 'extTag'), ...opts });
    return null;
  };

  // Swiss Traditional-Color dedicated fine-tuning studio
  function renderClassicDetail(host, ctx, helpers = {}) {
    const K = ctx?.uiKit || G.__agPrismDockUiKit;
    const B = ctx?.bridges || G.__agPrismDockBridges;
    const SP = ctx?.specimen || G.__agPrismDockSpecimen;
    if (!host || !ctx || !K) return null;
    const cfg = ctx.state?.config || ctx.config || {};
    const isDark = helpers.isDark !== false;
    const wpOn = Boolean(helpers.isWallpaperOn);
    const tx = (k, fb) => (Fn(B?.tx) ? B.tx(ctx, k, fb) : (Fn(ctx.t) ? ctx.t(k, fb) : (fb || k)));
    const patch = (entries) => (Fn(helpers.patchForTheme) ? helpers.patchForTheme('classic', entries) : ctx.patchConfig?.(entries));
    const opts = (s) => s.split(' ').map((p) => { const [v, k] = p.split(':'); return [v, tx(`ao.${k || v}`, v)]; });
    const sR = (k, lk, oS, ex) => {
      const isAcc = k === 'accentTone';
      const os = opts(oS).map(([v, l]) => (isAcc ? { value: v, label: l, dot: ACCENT_DOTS[v] } : [v, l]));
      const val = cfg[k] || os[0][0] || os[0].value;
      const curO = ex && typeof ex === 'object' ? ex : {};
      const tId = curO.testId || `prism-dock-ctrl-${k}`;
      const r = K.segmentRow(ctx, {
        key: k, title: tx(lk), value: val, defaultValue: k === 'palette' ? 'obsidian' : (os[0][0] || os[0].value),
        options: os, ...(isAcc ? { segClass: 'seg-group is-row-5' } : null), onChange: (nx) => void patch({ [k]: nx }), ...curO,
        attrs: { 'data-testid': tId, ...(curO.attrs || null) },
      });
      if (r && (k === 'palette' || k === 'lightPreset' || isAcc)) {
        const bs = r.querySelectorAll?.('button') || [];
        for (const bt of bs) {
          const pv = bt.getAttribute?.('data-value');
          if (!pv) continue;
          if (k === 'palette' || k === 'lightPreset') bt.setAttribute?.('data-testid', `prism-dock-${k}-${pv}`);
          if (isAcc && ACCENT_DOTS[pv]) {
            const dot = K.mk(ctx, 'span', { class: 'accent-dot', style: `background:${ACCENT_DOTS[pv]}`, 'aria-hidden': 'true' });
            if (Fn(bt.insertBefore)) bt.insertBefore(dot, bt.firstChild || null);
            else bt.appendChild?.(dot);
          }
        }
      }
      return r;
    };

    const wrap = K.mk(ctx, 'div', { class: 'pd-classic-detail', 'data-testid': 'pd-classic-detail-studio' });
    if (Fn(SP?.renderLiveOpticalSpecimen)) {
      const sp = SP.renderLiveOpticalSpecimen(ctx);
      if (sp) wrap.appendChild(sp);
    }
    const showPalHint = (cfg.palette || 'obsidian') !== 'host';
    const colorItems = [
      sR('palette', 'appPalette', isDark ? 'host obsidian:obs warm' : 'host obsidian:obs'),
      showPalHint ? K.mk(ctx, 'p', { class: 'ctrl-desc', text: tx('appPaletteHostHint', 'Minimalist Traditional-Color Suite active; switch to Host Native to use Antigravity built-in themes'), 'data-testid': 'prism-palette-host-hint' }) : null,
      !isDark ? sR('lightPreset', 'appLightPreset', 'crystal:crys alabaster:alab') : null,
      (isDark || showPalHint) ? sR('darkAuraStyle', 'appDarkAuraStyle', 'prism neon', wpOn ? { disabled: true } : null) : null,
      (isDark || showPalHint) ? sR('darkAura', 'appDarkAura', 'subtle balanced:bal vivid', wpOn ? { disabled: true } : null) : null,
      sR('accentTone', 'appAccentTone', 'follow cobalt iris amber mono'),
    ];
    const sec1 = K.section(ctx, {
      id: 'classic-colors',
      className: 'dock-group is-spacious',
      title: `01 / ${helpers.colorsTitle || tx('appGrpAtmosphere', 'Traditional Colors & Grid')}`,
      children: colorItems.filter(Boolean),
    });
    const sec2 = K.section(ctx, {
      id: 'classic-shape',
      className: 'dock-group',
      title: `02 / ${helpers.shapeTitle || tx('swSecOpticsFine', 'Swiss Geometry & Mark')}`,
      children: [
        sR('cornerStyle', 'appCornerStyle', 'sharp balanced:bal soft'),
        sR('logoInk', 'appLogoInk', 'accent foreground:fg'),
      ],
    });
    wrap.appendChild(sec1);
    wrap.appendChild(sec2);
    host.appendChild(wrap);
    return wrap;
  }

  const GAL_CSS = '@keyframes pdThemePushIn{from{opacity:0;transform:translate3d(18px,0,0)}to{opacity:1;transform:none}}'
    + '@keyframes pdThemePopIn{from{opacity:0;transform:translate3d(-14px,0,0)}to{opacity:1;transform:none}}'
    + '.pd-theme-gallery{display:flex;flex-direction:column;gap:12px;padding:12px 16px 16px}'
    + '.pd-theme-gallery.is-push{animation:pdThemePushIn 210ms cubic-bezier(.22,1,.36,1) both}'
    + '.pd-theme-gallery.is-pop{animation:pdThemePopIn 190ms cubic-bezier(.22,1,.36,1) both}'
    + '.pd-theme-sec-head{display:flex;align-items:center;justify-content:space-between;padding:0 2px;min-height:18px}'
    + '.pd-theme-sec-title{margin:0;font-size:11.5px;font-weight:600;letter-spacing:.03em;line-height:1.4;color:var(--ink-muted)}'
    + '.pd-theme-card{display:flex;flex-direction:column;border-radius:4px;overflow:hidden;background:var(--group-bg);box-shadow:inset 0 0 0 1px var(--hairline);transition:transform 180ms cubic-bezier(.22,1,.36,1),box-shadow 180ms ease}'
    + '.pd-theme-card.is-clickable{cursor:pointer}'
    + '.pd-theme-card.is-clickable:hover{transform:translate3d(0,-1px,0);box-shadow:inset 0 0 0 1px var(--hairline-strong)}'
    + '.pd-theme-card.is-active{box-shadow:inset 0 0 0 1.5px var(--s-accent-line,#B24C5D)}'
    + '.pd-theme-card:focus-visible{outline:2px solid var(--s-accent-line,#B24C5D);outline-offset:2px}'
    + '.pd-theme-cover{position:relative;width:100%;height:132px;overflow:hidden;background:var(--recessed);border-bottom:1px solid var(--hairline)}'
    + '.pd-cover-svg{position:absolute;inset:0;display:block;width:100%;height:100%}'
    + '.pd-cover-badges{position:absolute;top:8px;right:8px;display:inline-flex;align-items:center;gap:5px;z-index:3;pointer-events:none}'
    + '.pd-cover-pill{display:inline-flex;align-items:center;gap:4px;height:20px;padding:0 8px;border-radius:2px;font-size:10.5px;font-weight:560;letter-spacing:.01em;background:rgba(20,19,18,.82);color:#F7F4ED;border:1px solid rgba(247,244,237,.16);white-space:nowrap}'
    + ':host([data-theme="light"]) .pd-cover-pill{background:rgba(247,244,237,.92);color:#1E1D1B;border-color:rgba(30,29,27,.14)}'
    + '.pd-theme-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;min-width:0}'
    + '.pd-theme-meta{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1 1 auto}'
    + '.pd-theme-title-row{display:flex;align-items:baseline;gap:6px;min-width:0}'
    + '.pd-theme-name{font-size:13px;font-weight:640;line-height:1.3;color:var(--ink-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.pd-theme-tagline{margin:0;font-size:11px;line-height:1.4;color:var(--ink-secondary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.pd-theme-act{display:inline-flex;align-items:center;gap:6px;flex:none}'
    + '.pd-theme-act>button{height:26px;padding:0 11px;border-radius:2px;font-size:11.5px;white-space:nowrap}'
    + '.pd-theme-active-chip{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px;border-radius:2px;font-size:11.5px;font-weight:580;background:var(--ok-soft);color:var(--ok);white-space:nowrap}'
    + '.pd-theme-active-chev{font-size:13px;line-height:1;opacity:.68;transition:transform 160ms ease}'
    + '.pd-theme-card.is-clickable:hover .pd-theme-active-chev{transform:translateX(2px);opacity:1}'
    + '.pd-detail-bar{display:flex;flex-direction:column;gap:8px;padding:2px 0 8px;border-bottom:1px solid var(--hairline)}'
    + '.pd-detail-nav{display:flex;align-items:center;justify-content:space-between;gap:8px;min-width:0}'
    + '.pd-detail-back{display:inline-flex;align-items:center;gap:5px;height:26px;padding:0 10px 0 8px;border-radius:2px;background:var(--group-bg);border:1px solid var(--hairline);color:var(--ink-primary);font-size:12px;font-weight:550;cursor:pointer;white-space:nowrap}'
    + '.pd-detail-head{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:0 2px;min-width:0}'
    + '.pd-detail-title-wrap{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0;flex:1 1 auto}'
    + '.pd-detail-title{margin:0;font-size:14.5px;font-weight:640;line-height:1.25;color:var(--ink-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.pd-detail-actions{display:inline-flex;align-items:center;gap:6px;flex:none}'
    + '.pd-detail-actions>button{height:26px;padding:0 11px;border-radius:2px;font-size:11.5px;white-space:nowrap}'
    + '.pd-detail-body,.pd-classic-detail{display:flex;flex-direction:column;gap:12px;min-width:0}'
    + '.pd-classic-detail .swiss-hero-band{padding:0!important;margin:0!important;border:0!important}'
    + '.pd-classic-detail .dock-group{margin:0!important}'
    + ':host([data-motion="off"]) :is(.pd-theme-gallery,.pd-theme-card,.pd-theme-active-chev){animation:none!important;transition:none!important}'
    + '@media (prefers-reduced-motion:reduce){:host(:not([data-ignore-rm="1"])) :is(.pd-theme-gallery,.pd-theme-card,.pd-theme-active-chev){animation:none!important;transition:none!important}}';

  const KEYS = 'secTitle|classicName|classicTag|extTag|activeBadge|builtinBadge|previewBadge|enableBtn|enableThisBtn|backAll|colorsSec|shapeSec|swXuanmoName|swXuanmoTag|swXuanzhiName|swXuanzhiTag|swSongciName|swSongciTag|swJiaochaName|swJiaochaTag|swHostName|swHostTag'.split('|');
  const ROWS = {
    'zh-CN': '极简传统色主题|极简传统色 · 瑞士网格|瑞士国际主义网格 · 中国传统色|扩展主题包|已启用|内置|点击精调|启用|启用此预设|所有预设|传统色与方块背景|瑞士几何与印记|玄墨暗色 · 勃艮第朱|瑞士国际主义深色网格 · 玄墨底色与勃艮第朱红动效|宣纸浅色 · 朱砂版画|宣纸米白瑞士排版底色 · 勃艮第红与松烟墨细线|宋瓷清浅 · 青瓷汝窑|汝窑青白极简底色 · 花青靛与竹青四色传统色韵|焦茶暖墨 · 赭石金墨|焦茶深暖纸墨底色 · 赭石秋香与四色传统色方块|原生回退 · Antigravity Host|临时停用传统色覆盖，一键恢复 Antigravity 原生配色',
    'zh-TW': '極簡傳統色主題|極簡傳統色 · 瑞士網格|瑞士國際主義網格 · 中國傳統色|擴充主題包|已啟用|內建|點擊精調|啟用|啟用此預設|所有預設|傳統色與方塊背景|瑞士幾何與印記|玄墨暗色 · 勃艮第朱|瑞士國際主義深色網格 · 玄墨底色與勃艮第朱紅動效|宣紙淺色 · 朱砂版畫|宣紙米白瑞士排版底色 · 勃艮第紅與松煙墨細線|宋瓷清淺 · 青瓷汝窯|汝窯青白極簡底色 · 花青靛與竹青四色傳統色韻|焦茶暖墨 · 赭石金墨|焦茶深暖紙墨底色 · 赭石秋香與四色傳統色方塊|原生回退 · Antigravity Host|暫時停用傳統色覆蓋，一鍵恢復 Antigravity 原生配色',
    en: 'Swiss Traditional Themes|Minimalist Traditional Suite|Swiss grid geometry & Chinese traditional palette|External theme pack|Active|Built-in|Tune|Enable|Enable Preset|All Presets|Traditional Colors & Grid|Swiss Geometry & Mark|Xuan Ink Dark · Burgundy|Swiss dark grid on Xuan Ink with Burgundy kinetic accents|Xuan Paper Light · Cinnabar|Warm Xuan Paper editorial grid with Burgundy & Songyan ink rules|Song Celadon · Ruyao Glaze|Cool Song Celadon light surface with Huaqing & Bamboo accents|Jiaocha Warm Ink · Ochre|Warm dark tea-ink canvas with Zheshi Ochre & 4-color Swiss tiles|Host Native · Antigravity|Temporarily yield overrides and restore native Antigravity colors',
    ja: 'スイス伝統色テーマ|極簡伝統色スイート|スイス格子と中国伝統色パレット|外部テーマパック|有効|内蔵|調整|有効化|このプリセットを有効化|すべて|伝統色と格子背景|幾何学と印章|玄墨ダーク · 勃艮第朱|玄墨キャンバスと勃艮第レッドのスイス格子|宣紙ライト · 朱砂版画|宣紙アイボリーと松煙墨の繊細なスイス組版|宋磁ライト · 青磁汝窯|汝窯青磁の静謐な明色と花青・竹青アクセント|焦茶ウォーム · 赭石金墨|温かな焦茶ダークと赭石・四色スイスタイル|ホスト標準 · Antigravity|伝統色オーバーライドを解除し標準配色へ復帰',
    ko: '스위스 전통색 테마|미니멀 전통색 스위트|스위스 그리드와 동양 전통색 팔레트|외부 테마 팩|활성|내장|미세 조정|활성화|이 프리셋 활성화|모든 프리셋|전통색 및 배경|기하학 및 마크|현묵 다크 · 버건디|현묵 배경과 버건디 스위스 그리드 모션|선지 라이트 · 주사 판화|따뜻한 선지 아이보리와 송연묵 헤어라인 그리드|송자 라이트 · 청자 여요|청자빛 여요 밝은 화면과 화청·죽청 포인트|초차 웜 다크 · 저석 황토|깊은 초차 다크 캔버스와 저석·4색 스위스 타일|네이티브 복귀 · Antigravity|전통색 오버라이드를 끄고 Antigravity 기본 테마 사용',
    es: 'Temas Tradicionales Suizos|Suite Tradicional Suiza|Retícula suiza y paleta tradicional china|Paquete externo|Activo|Integrado|Ajustar|Activar|Activar preajuste|Todos|Colores tradicionales y fondo|Geometría suiza y marca|Tinta Xuan Oscura · Borgoña|Retícula oscura sobre tinta Xuan con acentos Borgoña|Papel Xuan Claro · Cinabrio|Retícula editorial en papel Xuan con líneas Borgoña|Celadón Song · Esmalte Ruyao|Superficie clara celadón con acentos Huaqing y Bambú|Tinta Té Cálida · Ocre|Lienzo oscuro cálido con bloques Ocre y Borgoña|Nativo · Antigravity|Restaurar los colores nativos de Antigravity',
    fr: 'Thèmes Traditionnels Suisses|Suite Traditionnelle Suisse|Grille suisse et palette traditionnelle chinoise|Pack externe|Actif|Intégré|Affiner|Activer|Activer ce thème|Tous|Couleurs traditionnelles et grille|Géométrie suisse et marque|Encre Xuan Sombre · Bordeaux|Grille suisse sombre sur encre Xuan et accents Bordeaux|Papier Xuan Clair · Cinabre|Grille éditoriale papier Xuan aux filets Bordeaux|Céladon Song · Émail Ruyao|Surface claire céladon aux accents Huaqing et Bambou|Encre Thé Chaude · Ocre|Toile sombre chaude aux blocs Ocre et Bordeaux|Natif · Antigravity|Rétablir les couleurs natives d\'Antigravity',
    de: 'Schweizer Traditions-Themes|Minimalistische Traditions-Suite|Schweizer Raster & chinesische Traditionsfarben|Externes Theme|Aktiv|Integriert|Feintuning|Aktivieren|Preset aktivieren|Alle|Traditionsfarben & Raster|Schweizer Geometrie & Zeichen|Xuan-Tinte Dunkel · Burgund|Dunkles Schweizer Raster mit Burgund-Akzenten|Xuan-Papier Hell · Zinnober|Warmes Xuan-Papier mit Burgund- und Tuschelinien|Song-Seladon · Ruyao-Glasur|Kühles Seladon mit Huaqing- und Bambus-Akzenten|Jiaocha Warm-Dunkel · Ocker|Warme dunkle Teetusche mit Ocker- & Burgund-Blöcken|Nativ · Antigravity|Native Antigravity-Farben wiederherstellen',
    tr: 'İsviçre Geleneksel Temalar|Geleneksel Renk Paketi|İsviçre ızgarası ve geleneksel Çin renkleri|Harici tema paketi|Etkin|Yerleşik|İnce Ayar|Etkinleştir|Ön Ayarı Etkinleştir|Tüm Temalar|Geleneksel Renkler ve Izgara|İsviçre Geometri ve Simge|Xuan Mürekkep Koyu · Bordo|Xuan Mürekkep zemin ve Bordo İsviçre ızgarası|Xuan Kağıt Açık · Zencefre|Sıcak Xuan kağıt zemin ve Bordo çizgiler|Song Seladon · Ruyao Sırı|Serin seladon açık zemin ve Huaqing vurguları|Jiaocha Sıcak Koyu · Aşı Boyası|Sıcak koyu zemin ve dört renkli İsviçre kareleri|Yerel · Antigravity|Yerel Antigravity renklerini geri yükle',
    vi: 'Chủ đề Sắc Màu Truyền Thống|Bộ Sắc Màu Truyền Thống|Lưới Thụy Sĩ và bảng màu truyền thống|Gói giao diện ngoài|Đang bật|Tích hợp|Tinh chỉnh|Bật|Bật chủ đề này|Tất cả|Sắc màu truyền thống & Lưới|Hình khối & Biểu trưng|Mực Huyền Tối · Đỏ Burgundy|Lưới tối Mực Huyền cùng điểm nhấn Đỏ Burgundy|Giấy Tuyên Sáng · Chu Sa|Nền Giấy Tuyên ấm cùng nét mảnh Đỏ Burgundy|Men Thanh Từ Tống · Nhữ Diêu|Nền men ngọc sáng cùng điểm nhấn Hoa Thanh & Trúc|Mực Trà Ấm · Hoàng Thổ|Nền tối trà ấm với khối vuông Thụy Sĩ bốn sắc|Mặc định · Antigravity|Tạm tắt lớp phủ để dùng màu gốc Antigravity',
    'pt-BR': 'Temas Tradicionais Suíços|Suíte Tradicional Suíça|Grade suíça e paleta tradicional chinesa|Pacote externo|Ativo|Integrado|Ajustar|Ativar|Ativar tema|Todos|Cores Tradicionais e Grade|Geometria Suíça e Marca|Tinta Xuan Escura · Borgonha|Grade escura em Tinta Xuan com acentos Borgonha|Papel Xuan Claro · Cinábrio|Grade editorial em Papel Xuan com linhas Borgonha|Celadon Song · Esmalte Ruyao|Superfície clara celadon com acentos Huaqing e Bambu|Tinta Chá Quente · Ocre|Tela escura quente com blocos Ocre e Borgonha|Nativo · Antigravity|Restaurar as cores nativas do Antigravity',
  };
  const DICT = Object.freeze(Object.fromEntries(Object.entries(ROWS).map(([l, row]) => {
    const vals = row.split('|'), map = {};
    for (let i = 0; i < KEYS.length; i += 1) map[KEYS[i]] = vals[i] || '';
    return [l, Object.freeze(map)];
  })));
  const normLang = (raw) => {
    const s = S(raw || 'en').trim().toLowerCase();
    return /^zh-(tw|hk)|hant/.test(s) ? 'zh-TW' : s.startsWith('zh') ? 'zh-CN' : s.startsWith('pt') ? 'pt-BR' : (['ja', 'ko', 'es', 'fr', 'de', 'tr', 'vi'].find((k) => s.startsWith(k)) || 'en');
  };
  const lt = (ctx, key, vars) => {
    const l = normLang(ctx?.state?.lang || ctx?.state?.config?.language);
    let txt = (DICT[l] || DICT.en)[key] || DICT.en[key] || '';
    if (!txt) { const rm = getReadme(ctx?.win || G.window || G); txt = (rm?.DICT?.[l] || rm?.DICT?.en)?.[key] || key; }
    if (vars) txt = txt.replace(/\{(\w+)\}/g, (_, k) => (vars[k] != null ? S(vars[k]) : ''));
    return txt;
  };

  const api = Object.freeze({
    renderThemeCover,
    renderClassicDetail,
    renderThemeReadmeCard,
    createCoverLoader,
    sanitizeRepoUrl,
    DEFAULT_BOREALIS_REPO,
    BR_PALS,
    GAL_CSS,
    DICT,
    lt,
    normLang,
  });
  if (typeof module === 'object' && module.exports) module.exports = api;
  G.__agPrismThemeCovers = api;
  if (typeof window !== 'undefined' && window) window.__agPrismThemeCovers = api;
})(typeof globalThis !== 'undefined' ? globalThis : window);
