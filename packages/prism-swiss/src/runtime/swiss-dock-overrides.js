// Added 2026-12-28 (minimalist-traditional-agy-suite): Runtime Dock/Wallpaper i18n & Specimen Swiss traditional-color overrides (__agPrismSwissDockOverrides).
// Keeps upstream dock-i18n-*.js, dock-specimen.js, hud-i18n.js & settings-ui-i18n.js 100% pure upstream with full reversible restore on palette=host / dispose().
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissDockOverrides = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissDockOverrides = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (G) {
  'use strict';

  const F = Object.freeze;
  const DOCK_I18N = F({
    'zh-CN': F({
      dockTitle: '极简传统色控制栏', dockTriggerTooltip: '打开 / 收起极简传统色控制栏',
      appThemeId: '传统色主题套件', appThemeClassic: '极简传统色', appGrpAtmosphere: '传统色与方块背景',
      appPalette: '套件配色基调', appDarkAuraStyle: '瑞士方块风格', appDarkAura: '方块动效活跃度',
      appLightPreset: '浅色纸瓷质感', appAccentTone: '传统强调色', appAmbient: '方块背景透明度',
      appCornerStyle: '瑞士几何圆角', appLogoInk: '品牌印记着色', appHomeGlow: '旧版边缘流光',
      appHomeRipple: '旧版首页波纹', appConvRipple: '旧版对话涟漪', wpCuratedWorlds: '内置传统色壁纸',
      wpWorldCaustics: '玄墨勃艮第', wpWorldBlinds: '宣纸朱砂', wpWorldMica: '宋瓷青釉',
      wpWorldFacets: '松烟赭石', wpWorldMeridian: '花青银朱', sysAboutTitle: '关于极简传统色套件',
      sysUninstallBtn: '卸载极简传统色套件', sysFirstRunHint: '点击右上角图标或 Alt+Shift+P 打开控制栏',
      'ao.obs': '玄墨宣纸', 'ao.warm': '焦茶暖墨', 'ao.prism': '方阵', 'ao.neon': '色韵',
      'ao.crys': '宣纸素白', 'ao.alab': '宋瓷汝窑', 'ao.follow': '勃艮第', 'ao.cobalt': '花青',
      'ao.iris': '雪青', 'ao.amber': '赭石', 'ao.mono': '玄墨',
      appPaletteHostHint: '由极简传统色套件主导；切回「原版色板」可用宿主自带主题',
      appScenePreset: '传统色场景预设', appPresetUltra: '典藏动效', appPresetFocus: '专注纸墨', appPresetEco: '静谧省电',
    }),
    'zh-TW': F({
      dockTitle: '極簡傳統色控制欄', dockTriggerTooltip: '開啟 / 收合極簡傳統色控制欄',
      appThemeId: '傳統色主題', appThemeClassic: '極簡傳統色', appGrpAtmosphere: '傳統色與方塊背景',
      appPalette: '套件配色基調', appDarkAuraStyle: '瑞士方塊風格', appDarkAura: '方塊動效活躍度',
      appLightPreset: '淺色紙瓷質感', appAccentTone: '傳統強調色', appAmbient: '方塊背景透明度',
      appCornerStyle: '瑞士幾何圓角', appLogoInk: '品牌印記著色', appHomeGlow: '舊版邊緣流光',
      appHomeRipple: '舊版首頁波紋', appConvRipple: '舊版對話漣漪', wpCuratedWorlds: '內建傳統色桌布',
      wpWorldCaustics: '玄墨勃艮第', wpWorldBlinds: '宣紙朱砂', wpWorldMica: '宋瓷青釉',
      wpWorldFacets: '松煙赭石', wpWorldMeridian: '花青銀朱', sysAboutTitle: '關於極簡傳統色套件',
      sysUninstallBtn: '解除安裝極簡傳統色套件', sysFirstRunHint: '點選右上角圖示或 Alt+Shift+P 開啟控制欄',
      'ao.obs': '玄墨宣紙', 'ao.warm': '焦茶暖墨', 'ao.prism': '方陣', 'ao.neon': '色韻',
      'ao.crys': '宣紙素白', 'ao.alab': '宋瓷汝窯', 'ao.follow': '勃艮第', 'ao.cobalt': '花青',
      'ao.iris': '雪青', 'ao.amber': '赭石', 'ao.mono': '玄墨', 'ao.sharp': '利落',
      appPaletteHostHint: '由極簡傳統色套件主導；切回「原版色板」可用宿主內建主題',
      appScenePreset: '傳統色場景預設', appPresetUltra: '典藏動效', appPresetFocus: '專注紙墨', appPresetEco: '靜謐省電',
    }),
    en: F({
      dockTitle: 'Swiss Traditional Dock', dockTriggerTooltip: 'Toggle Swiss Dock',
      appThemeId: 'Traditional Themes', appThemeClassic: 'Swiss Traditional', appGrpAtmosphere: 'Traditional Colors & Grid',
      appPalette: 'Palette Base', appDarkAuraStyle: 'Swiss Grid Style', appDarkAura: 'Square Motion',
      appLightPreset: 'Light Paper Surface', appAccentTone: 'Traditional Accent', appAmbient: 'Grid Opacity',
      appCornerStyle: 'Corner Geometry', appLogoInk: 'Brand Mark Ink', appHomeGlow: 'Legacy Edge Glow',
      appHomeRipple: 'Legacy Home Ripple', appConvRipple: 'Legacy Chat Aura', wpCuratedWorlds: 'Swiss Traditional Wallpapers',
      wpWorldCaustics: 'Xuan Ink Burgundy', wpWorldBlinds: 'Xuan Paper Cinnabar', wpWorldMica: 'Song Celadon',
      wpWorldFacets: 'Songyan Ochre', wpWorldMeridian: 'Huaqing Meridian', sysAboutTitle: 'About Swiss Suite',
      sysUninstallBtn: 'Uninstall Swiss Suite', sysFirstRunHint: 'Click top-right icon or Alt+Shift+P', 'ao.host': 'Host Native', 'ao.obs': 'Xuan Ink',
      'ao.warm': 'Warm Ink', 'ao.prism': 'Grid', 'ao.neon': '4-Color', 'ao.vivid': 'Lively',
      'ao.crys': 'Xuan Paper', 'ao.alab': 'Song Celadon', 'ao.follow': 'Burgundy', 'ao.cobalt': 'Huaqing',
      'ao.iris': 'Xueqing', 'ao.amber': 'Ochre', 'ao.mono': 'Ink Mono',
      appPaletteHostHint: 'Swiss Traditional active; use Host Native for built-in themes',
      appScenePreset: 'Swiss Scene Presets', appPresetUltra: 'Archival Motion', appPresetFocus: 'Focus Paper', appPresetEco: 'Quiet Eco',
    }),
  });

  const WP_HUD_I18N = F({
    'zh-CN': F({ studioTip: '打开极简传统色壁纸面板', studioHintToast: '请点击右上角插件图标（或按 Alt+Shift+P）打开壁纸设置栏' }),
    'zh-TW': F({ studioTip: '開啟極簡傳統色桌布面板', studioHintToast: '請點擊右上角外掛圖示（或按 Alt+Shift+P）開啟桌布設定欄' }),
    en: F({ studioTip: 'Open Swiss Dock Wallpaper', studioHintToast: 'Click the Swiss Suite icon at the top-right (or press Alt+Shift+P) to open Wallpaper settings' }),
  });

  const WP_SET_I18N = F({
    'zh-CN': F({ worldCaustics: '玄墨勃艮第', worldBlinds: '宣纸朱砂', worldMica: '宋瓷青釉', worldFacets: '松烟赭石', worldMeridian: '花青银朱' }),
    'zh-TW': F({ worldCaustics: '玄墨勃艮第', worldBlinds: '宣紙朱砂', worldMica: '宋瓷青釉', worldFacets: '松煙赭石', worldMeridian: '花青銀朱' }),
    en: F({ worldCaustics: 'Xuan Ink Burgundy', worldBlinds: 'Xuan Paper Cinnabar', worldMica: 'Song Celadon', worldFacets: 'Songyan Ochre', worldMeridian: 'Huaqing Meridian' }),
  });

  const ACC_MAP = F({
    follow: F({ d: '#B24C5D', l: '#7A2432', g: 'rgba(178,76,93,0.22)' }),
    cobalt: F({ d: '#6B9AB8', l: '#35566B', g: 'rgba(107,154,184,0.22)' }),
    iris: F({ d: '#9F8EC4', l: '#5B4B7A', g: 'rgba(159,142,196,0.22)' }),
    amber: F({ d: '#D49B6A', l: '#87562B', g: 'rgba(212,155,106,0.22)' }),
    mono: F({ d: '#8C857A', l: '#5E584F', g: 'rgba(140,133,122,0.16)' }),
  });

  const STATE = new WeakMap();
  const getSt = (w) => {
    let s = STATE.get(w);
    if (!s) { s = { dicts: new Map(), specs: new Map(), refreshQueued: false }; STATE.set(w, s); }
    return s;
  };

  function patchDict(st, target, overrides, applyOn) {
    if (!target || typeof target !== 'object') return false;
    let changed = false;
    let saved = st.dicts.get(target);
    if (applyOn) {
      if (!saved) { saved = new Map(); st.dicts.set(target, saved); }
      for (const [lang, kv] of Object.entries(overrides)) {
        const pack = target[lang];
        if (!pack || typeof pack !== 'object') continue;
        let lSaved = saved.get(lang);
        if (!lSaved) { lSaved = new Map(); saved.set(lang, lSaved); }
        for (const [k, v] of Object.entries(kv)) {
          if (!Object.prototype.hasOwnProperty.call(pack, k)) continue;
          if (!lSaved.has(k)) lSaved.set(k, pack[k]);
          if (pack[k] !== v) { pack[k] = v; changed = true; }
        }
      }
    } else if (saved) {
      for (const [lang, lSaved] of saved.entries()) {
        const pack = target[lang];
        if (!pack || typeof pack !== 'object') continue;
        for (const [k, orig] of lSaved.entries()) {
          if (pack[k] !== orig) { pack[k] = orig; changed = true; }
        }
      }
      st.dicts.delete(target);
    }
    return changed;
  }

  function patchSpecimen(st, target, applyOn) {
    if (!target || typeof target !== 'object') return false;
    const curObj = target.__agPrismDockSpecimen;
    if (!curObj || typeof curObj !== 'object') return false;
    if (applyOn) {
      if (curObj.__agSwissWrapped) return false;
      const origFn = curObj.renderAppearanceSpecimen;
      if (typeof origFn !== 'function') return false;
      const wrappedFn = function renderAppearanceSpecimenSwiss(ctx, opts = {}) {
        const el = origFn.call(this, ctx, opts);
        try {
          const specEl = el?.querySelector?.('[data-testid="prism-appearance-specimen"],.swiss-specimen') || el;
          if (specEl?.style && String(opts?.palette || 'obsidian') !== 'host') {
            const isL = opts?.resolvedTheme === 'light';
            const gs = String(opts?.glowStyle || 'prism');
            const acc = ACC_MAP[String(opts?.accentTone || 'follow')] || ACC_MAP.follow;
            const col = isL ? acc.l : acc.d;
            const rimGrad = gs === 'neon'
              ? 'linear-gradient(90deg,#7A2432 0%,#35566B 34%,#3B5E4B 67%,#87562B 100%)'
              : `linear-gradient(90deg,transparent,${col} 24%,${col} 76%,transparent)`;
            specEl.style.setProperty?.('--spec-accent', col);
            specEl.style.setProperty?.('--spec-accent-glow', acc.g);
            specEl.style.setProperty?.('--spec-rim-gradient', rimGrad);
            if (opts?.visualAccents) {
              specEl.style.setProperty?.('--spec-bubble-bg', isL ? `color-mix(in srgb,${col} 10%,#fbf9f4)` : `color-mix(in srgb,${col} 16%,#2e313d)`);
              specEl.style.setProperty?.('--spec-bubble-border', isL ? `color-mix(in srgb,${col} 26%,transparent)` : `color-mix(in srgb,${col} 34%,transparent)`);
            }
          }
        } catch {}
        return el;
      };
      const wrappedObj = F({ ...curObj, renderAppearanceSpecimen: wrappedFn, __agSwissWrapped: true });
      try {
        target.__agPrismDockSpecimen = wrappedObj;
        st.specs.set(target, { orig: curObj, wrapped: wrappedObj });
        return true;
      } catch {
        return false;
      }
    }
    const rec = st.specs.get(target);
    if (rec) {
      try {
        if (target.__agPrismDockSpecimen === rec.wrapped) target.__agPrismDockSpecimen = rec.orig;
      } catch {}
      st.specs.delete(target);
      return true;
    }
    return false;
  }

  function sync(winOv, isSwiss = true) {
    const w = winOv || (typeof window !== 'undefined' ? window : G);
    if (!w) return false;
    const st = getSt(w);
    const on = Boolean(isSwiss);
    let changed = false;
    const targets = w === G ? [w] : [w, G];
    for (const t of targets) {
      if (!t) continue;
      if (t.__agPrismDockI18n?.packs) changed = patchDict(st, t.__agPrismDockI18n.packs, DOCK_I18N, on) || changed;
      if (t.__agPrismWallpaperHudI18n?.HUD_I18N) changed = patchDict(st, t.__agPrismWallpaperHudI18n.HUD_I18N, WP_HUD_I18N, on) || changed;
      if (t.__agPrismWallpaperSettingsI18n?.WALLPAPER_I18N) changed = patchDict(st, t.__agPrismWallpaperSettingsI18n.WALLPAPER_I18N, WP_SET_I18N, on) || changed;
      if (t.__agPrismDockSpecimen) changed = patchSpecimen(st, t, on) || changed;
    }
    if (changed && !st.refreshQueued) {
      st.refreshQueued = true;
      Promise.resolve().then(() => {
        st.refreshQueued = false;
        try { w.__agPrismDock?.refresh?.({ skipHydrate: true }); } catch {}
      });
    }
    return changed;
  }

  function dispose(winOv) {
    return sync(winOv, false);
  }

  return F({ DOCK_I18N, WP_HUD_I18N, WP_SET_I18N, ACC_MAP, sync, dispose });
});
