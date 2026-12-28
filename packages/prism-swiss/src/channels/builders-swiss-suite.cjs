// Ch32 (swissSuite 极简传统色个人套件) 独立隔离通道编译器：palette === 'host' 时严格 0 编译 / 0 注入 / 0 常驻内存
'use strict';

const path = require('path');
const { serializeJsonForEval } = require('../utils/fs-safe.cjs');
const { DEFAULT_CONFIG, reconcileConfigAliases } = require('../config/schema.cjs');
const { readCompiledChannelAssets, unwrapConfigAndOpts, minifyFiles } = require('./channel-assets.cjs');
const { minifySingleSource } = require('../compiler/js-string-pool.cjs');
const { CHANNEL_MAIN_FRAME_HOST_GUARD } = require('./host-guard.cjs');
const { tagChannelExpressionHash } = require('./channel-spec.cjs');

const DEFAULT_ROOT_DIR = path.resolve(__dirname, '..', '..');
const STANDALONE_MEM_CACHE = new Map();
const MAX_STANDALONE_CACHE_ENTRIES = 16;

const SWISS_SUITE_FILES = Object.freeze([
  'src/runtime/swiss-safe-fallback.js',
  'src/runtime/swiss-tokens.js',
  'src/runtime/swiss-kinetic.js',
  'src/runtime/swiss-chat-bg.js',
  'src/runtime/swiss-sidebar-folder-motion.js',
  'src/runtime/swiss-apple-motion.js',
  'src/runtime/swiss-v243-compat.js',
  'src/runtime/swiss-settings-data.js',
  'src/runtime/swiss-settings-suite.js',
  'src/runtime/swiss-dock-overrides.js',
  'src/runtime/swiss-brand-runtime.js',
  'vendor/prompt-enhancer/swiss-studio-bar.js',
  'vendor/context-guard/context-guard-handoff.js',
]);

const SWISS_SUITE_CONFIG_KEYS = Object.freeze([
  'palette',
  'themeOverride',
  'lightPreset',
  'accentTone',
  'cornerStyle',
  'ambientIntensity',
  'darkAura',
  'darkAuraStyle',
  'motionLevel',
  'performanceMode',
  'ignoreReducedMotion',
  'homeLayout',
  'promptEnhancer',
  'features',
  'hiddenDockTabs',
  'contextGuard',
  'compactThreshold',
  'telemetryModule',
  'telemetryQuotaMode',
  'hostLocalization',
  'language',
  'lang',
]);

const SWISS_SUITE_CLEANUP_SNIPPET = `
      try { ((typeof window !== 'undefined' && window.__agPrismSwissSuitePending) || globalThis.__agPrismSwissSuitePending)?.(); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissSuite) || globalThis.__agPrismSwissSuite)?.destroy?.(); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissStudioBarActive) || globalThis.__agPrismSwissStudioBarActive)?.destroy?.(); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismContextGuard) || globalThis.__agPrismContextGuard)?.handoff?.()?.destroy?.(); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissBrandRuntime) || globalThis.__agPrismSwissBrandRuntime)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissDockOverrides) || globalThis.__agPrismSwissDockOverrides)?.dispose?.(typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissSettingsSuite) || globalThis.__agPrismSwissSettingsSuite)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissV243Compat) || globalThis.__agPrismSwissV243Compat)?.dispose?.(document); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissChatBg) || globalThis.__agPrismSwissChatBg)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissAppleMotion) || globalThis.__agPrismSwissAppleMotion)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissFolderMotion) || globalThis.__agPrismSwissFolderMotion)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissKinetic) || globalThis.__agPrismSwissKinetic)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissTokens) || globalThis.__agPrismSwissTokens)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      try { ((typeof window !== 'undefined' && window.__agPrismSwissSafeFallback) || globalThis.__agPrismSwissSafeFallback)?.dispose?.(document, typeof window !== 'undefined' ? window : globalThis); } catch {}
      for (const id of [
        'ag-prism-swiss-tokens', 'ag-prism-swiss-safe-css', 'ag-prism-swiss-kinetic', 'ag-swiss-bg-css', 'ag-prism-swiss-folder-motion-css', 'ag-prism-swiss-apple-motion-css',
        'ag-prism-swiss-v243-css', 'ag-prism-swiss-settings-css', 'ag-prism-swiss-studio-bar-css',
        'ag-prism-context-guard-handoff-css', 'ag-prism-swiss-studio-bar', 'ag-prism-swiss-studio-bar-card',
      ]) {
        try { document.getElementById?.(id)?.remove?.(); } catch {}
      }
      try { document.querySelectorAll?.('.ag-swiss-bg, .ag-swiss-folder-ghost, [data-ag-swiss-sb-owned="1"], [data-ag-swiss-suite-card="1"], [data-ag-swiss-brand-icon="1"], .ag-swiss-legacy-chip, [data-testid="ag-prism-context-guard-handoff"]')?.forEach?.((n) => n.remove?.()); } catch {}
      try {
        document.querySelectorAll?.('[data-ag-swiss-orig-icon]')?.forEach?.((svg) => {
          svg.hidden = false;
          svg.removeAttribute?.('hidden');
          svg.removeAttribute?.('data-ag-swiss-orig-icon');
        });
      } catch {}
      try {
        document.querySelectorAll?.('[data-ag-sbg], [data-ag-swiss-send-wrap], [data-ag-swiss-legacy-row]')?.forEach?.((n) => {
          n.removeAttribute?.('data-ag-sbg');
          n.removeAttribute?.('data-ag-swiss-send-wrap');
          n.removeAttribute?.('data-ag-swiss-legacy-row');
        });
      } catch {}
      try {
        const dockHost = document.querySelector?.('[data-testid="ag-prism-dock-host"]');
        const sr = dockHost && (dockHost.shadowRoot || dockHost);
        if (sr) {
          for (const sid of ['ag-prism-swiss-dock-css', 'ag-prism-swiss-apple-dock-css', 'ag-prism-swiss-settings-css']) {
            (sr.getElementById?.(sid) || sr.querySelector?.('#' + sid))?.remove?.();
          }
          sr.querySelectorAll?.('[data-ag-swiss-brand-icon="1"], [data-dock-slot-id="swiss-personal-suite"]')?.forEach?.((n) => n.remove?.());
        }
      } catch {}
      try {
        const de = document.documentElement;
        if (de) {
          for (const a of ['data-ag-swiss-kinetic', 'data-ag-swiss-safe-mode', 'data-ag-swiss-safe-reason', 'data-ag-swiss-rail']) {
            de.removeAttribute?.(a);
          }
        }
      } catch {}
      for (const k of [
        '__agPrismSwissSuite', '__agPrismSwissSuitePending', '__agPrismSwissSafeFallback',
        '__agPrismSwissTokens', '__agPrismSwissKinetic', '__agPrismSwissChatBg', '__agPrismSwissFolderMotion', '__agPrismSwissAppleMotion',
        '__agPrismSwissV243Compat', '__agPrismSwissSettingsData', '__agPrismSwissSettingsSuite', '__agPrismSwissDockOverrides', '__agPrismSwissBrandRuntime', '__agPrismSwissStudioBar', '__agPrismSwissStudioBarActive',
        '__agPrismContextGuardHandoff',
      ]) {
        try { if (typeof window !== 'undefined') delete window[k]; } catch {}
        try { delete globalThis[k]; } catch {}
      }`;

const SWISS_SUITE_REMOVE_EXPRESSION = `(() => {${SWISS_SUITE_CLEANUP_SNIPPET}
  return { ok: true, status: 'off' };
})()`;

let cachedWrapper = '';

function shouldEnableSwissSuite(cfg) {
  if (!cfg || typeof cfg !== 'object') return true;
  return cfg.palette !== 'host';
}

function pickSwissSuiteCfg(cfg) {
  return {
    palette: String(cfg.palette || 'obsidian'),
    themeOverride: String(cfg.themeOverride || 'auto'),
    lightPreset: String(cfg.lightPreset || 'crystal'),
    accentTone: String(cfg.accentTone || 'follow'),
    cornerStyle: String(cfg.cornerStyle || 'balanced'),
    ambientIntensity: String(cfg.ambientIntensity ?? '70'),
    darkAura: String(cfg.darkAura || 'balanced'),
    darkAuraStyle: String(cfg.darkAuraStyle || 'prism'),
    motionLevel: String(cfg.motionLevel || 'ultra'),
    performanceMode: String(cfg.performanceMode || 'balanced'),
    ignoreReducedMotion: Boolean(cfg.ignoreReducedMotion),
    homeLayout: String(cfg.homeLayout || 'studio'),
    promptEnhancer: cfg.promptEnhancer === 'on' || cfg.promptEnhancer === true ? 'on' : 'off',
    features: cfg.features && typeof cfg.features === 'object' ? { ai: cfg.features.ai !== false } : { ai: true },
    hiddenDockTabs: String(cfg.hiddenDockTabs || ''),
    contextGuard: cfg.contextGuard === 'on' || cfg.contextGuard === true ? 'on' : 'off',
    compactThreshold: String(cfg.compactThreshold || '80'),
    telemetryModule: String(cfg.telemetryModule || 'auto'),
    telemetryQuotaMode: String(cfg.telemetryQuotaMode || 'both'),
    hostLocalization: String(cfg.hostLocalization || 'auto'),
    language: String(cfg.language || cfg.lang || 'auto'),
    lang: String(cfg.language || cfg.lang || 'auto'),
  };
}

function getMinifiedWrapper() {
  if (cachedWrapper) return cachedWrapper;
  const tpl = `(() => {
  try {
${CHANNEL_MAIN_FRAME_HOST_GUARD}
    const isChannelOn = (c) => !c || c.palette !== 'host';
    const cleanupChannel = () => {${SWISS_SUITE_CLEANUP_SNIPPET}};
    const getLiveCfg = () => {
      try {
        const api = (typeof window !== 'undefined' && (window.__agPrism || window.__agClaudeStyle)) || globalThis.__agPrism || globalThis.__agClaudeStyle;
        const st = api?.getState?.();
        return st && st.cfg && typeof st.cfg === 'object' ? st.cfg : null;
      } catch { return null; }
    };
    const bootCfg = __BC__;
    const targetHash = __TH__;
    const GKEY = '__agPrismSwissSuite';
    const PKEY = '__agPrismSwissSuitePending';
    const mountOrReuse = () => {
      if (needDomMarkerOnReady && !hasDomMarker() && (isPlainHttpLocalhost || !/\\bantigravity\\b/i.test(String(document.title || '')))) {
        return { ok: false, status: 'skipped-non-host' };
      }
      const liveCfg = getLiveCfg();
      const effectiveCfg = liveCfg ? Object.assign({}, bootCfg, liveCfg) : bootCfg;
      if (liveCfg && !isChannelOn(effectiveCfg)) {
        cleanupChannel();
        return { ok: true, status: 'off', skippedByLiveCfg: true };
      }
      const resolvedLang = effectiveCfg.language || effectiveCfg.lang || 'auto';
      const syncOpts = Object.assign({}, effectiveCfg, { enabled: true, lang: resolvedLang, language: resolvedLang });
      const existing = (typeof window !== 'undefined' && window[GKEY]) || globalThis[GKEY];
      if (existing && !existing.getDebugState?.()?.destroyed && existing.getStatus?.()?.status !== 'destroyed' && existing.__prismCodeHash === targetHash) {
        try { existing.sync?.(syncOpts); } catch { return { ok: false, status: 'reuse-sync-failed', codeHash: targetHash }; }
        return { ok: true, reused: true, codeHash: targetHash };
      }
      cleanupChannel();
      __RAW_BODY__;
      const rootWin = typeof window !== 'undefined' ? window : globalThis;
      const doc = document;
      let destroyed = false;
      let tokensCtl = null;
      let fallbackCtl = null;
      let kineticCtl = null;
      let folderMotionCtl = null;
      let appleMotionCtl = null;
      let standaloneBar = null;
      let lastCfg = syncOpts;
      const syncAll = (nextCfg) => {
        if (destroyed) return;
        const cfg = Object.assign({}, lastCfg, nextCfg && typeof nextCfg === 'object' ? nextCfg : {});
        lastCfg = cfg;
        if (cfg.palette === 'host') {
          destroyAll();
          return;
        }
        try {
          if (!tokensCtl) tokensCtl = rootWin.__agPrismSwissTokens?.mountSwissTokens?.({ doc, win: rootWin }) || null;
          else tokensCtl.sync?.();
        } catch {}
        try {
          if (!fallbackCtl) fallbackCtl = rootWin.__agPrismSwissSafeFallback?.mountSwissSafeFallback?.({ doc, win: rootWin, deferInitial: true }) || null;
          else fallbackCtl.scheduleCheck?.();
        } catch {}
        try {
          const kOpts = { palette: cfg.palette, motionLevel: cfg.motionLevel, ignoreReducedMotion: Boolean(cfg.ignoreReducedMotion) };
          if (!kineticCtl) kineticCtl = rootWin.__agPrismSwissKinetic?.mountSwissKinetic?.({ doc, win: rootWin, ...kOpts }) || null;
          else kineticCtl.sync?.(kOpts);
        } catch {}
        try {
          if (!folderMotionCtl) folderMotionCtl = rootWin.__agPrismSwissFolderMotion?.mountSwissFolderMotion?.({ doc, win: rootWin }) || null;
          else folderMotionCtl.sync?.();
        } catch {}
        try {
          if (!appleMotionCtl) appleMotionCtl = rootWin.__agPrismSwissAppleMotion?.mountSwissAppleMotion?.({ doc, win: rootWin }) || null;
          else appleMotionCtl.sync?.();
        } catch {}
        try { rootWin.__agPrismSwissV243Compat?.sync?.(doc); } catch {}
        try { rootWin.__agPrismSwissBrandRuntime?.syncRuntime?.(doc, rootWin, cfg); } catch {}
        const ensureRail = (cfgRef) => {
          if (destroyed) return;
          const c = cfgRef || lastCfg;
          if (c.palette === 'host') return;
          try {
            const peOn = c.promptEnhancer === 'on' || c.promptEnhancer === true;
            const aiHidden = String(c.hiddenDockTabs || '').split(',').map((s) => s.trim()).includes('ai');
            const peEffective = peOn && c.features?.ai !== false && !aiHidden;
            const peActive = Boolean(rootWin.__agPrismPromptEnhancer?.getDebugState?.()?.active);
            if (standaloneBar?.getDebugState?.()?.destroyed) standaloneBar = null;
            if (!peEffective) {
              if (standaloneBar) { standaloneBar.destroy?.(); standaloneBar = null; }
            } else if (peActive) {
              if (standaloneBar) { standaloneBar.destroy?.(); standaloneBar = null; }
              rootWin.__agPrismPromptEnhancer?.sync?.();
            } else {
              if (!standaloneBar && typeof rootWin.__agPrismSwissStudioBar?.createStudioBarController === 'function') {
                standaloneBar = rootWin.__agPrismSwissStudioBar.createStudioBarController({ doc, win: rootWin, studioBarMode: 'swiss' });
                if (standaloneBar.mount?.()) void standaloneBar.syncProjectStamps?.();
              } else if (standaloneBar) {
                if (!standaloneBar.getDebugState?.()?.mounted) {
                  if (standaloneBar.mount?.()) void standaloneBar.syncProjectStamps?.();
                } else {
                  standaloneBar.syncSendWrap?.();
                }
              }
            }
          } catch {}
        };
        ensureRail(cfg);
      };
      const destroyAll = () => {
        if (destroyed) return;
        destroyed = true;
        try { standaloneBar?.destroy?.(); } catch {}
        standaloneBar = null;
        try { (rootWin.__agPrismSwissStudioBarActive || globalThis.__agPrismSwissStudioBarActive)?.destroy?.(); } catch {}
        try { (rootWin.__agPrismContextGuard || globalThis.__agPrismContextGuard)?.handoff?.()?.destroy?.(); } catch {}
        try { rootWin.__agPrismSwissBrandRuntime?.dispose?.(doc, rootWin); } catch {}
        try { rootWin.__agPrismSwissDockOverrides?.dispose?.(rootWin); } catch {}
        try { rootWin.__agPrismSwissSettingsSuite?.dispose?.(doc, rootWin); } catch {}
        try { rootWin.__agPrismSwissV243Compat?.dispose?.(doc); } catch {}
        try { rootWin.__agPrismSwissChatBg?.dispose?.(doc, rootWin); } catch {}
        try { appleMotionCtl?.destroy?.(); } catch {}
        appleMotionCtl = null;
        try { rootWin.__agPrismSwissAppleMotion?.dispose?.(doc, rootWin); } catch {}
        try { folderMotionCtl?.destroy?.(); } catch {}
        folderMotionCtl = null;
        try { rootWin.__agPrismSwissFolderMotion?.dispose?.(doc, rootWin); } catch {}
        try { kineticCtl?.destroy?.(); } catch {}
        kineticCtl = null;
        try { tokensCtl?.destroy?.(); } catch {}
        tokensCtl = null;
        try { fallbackCtl?.destroy?.(); } catch {}
        fallbackCtl = null;
      };
      const mounted = {
        __prismCodeHash: targetHash,
        sync: syncAll,
        ensureRail: () => { if (!destroyed && lastCfg.palette !== 'host') syncAll(lastCfg); },
        destroy: destroyAll,
        getStatus: () => ({ status: destroyed ? 'destroyed' : 'active', palette: lastCfg.palette }),
        getDebugState: () => ({
          destroyed,
          palette: lastCfg.palette,
          tokensMounted: Boolean(tokensCtl?.isMounted?.()),
          kineticState: kineticCtl?.getDebugState?.()?.state || 'off',
          folderMotion: folderMotionCtl?.getDebugState?.() || null,
          appleMotion: appleMotionCtl?.getDebugState?.() || null,
          standaloneBarMounted: Boolean(standaloneBar?.getDebugState?.()?.mounted),
        }),
      };
      try { if (typeof window !== 'undefined') window[GKEY] = mounted; } catch {}
      try { globalThis[GKEY] = mounted; } catch {}
      mounted.sync(syncOpts);
      return { ok: true, status: 'mounted', codeHash: targetHash };
    };
    if ((needDomMarkerOnReady || !document.documentElement) && typeof document.addEventListener === 'function') {
      let cancelled = false;
      const cancelPending = () => {
        cancelled = true;
        try { document.removeEventListener?.('DOMContentLoaded', onReady); } catch {}
        try { if (typeof window !== 'undefined' && window[PKEY] === cancelPending) delete window[PKEY]; } catch {}
        try { if (globalThis[PKEY] === cancelPending) delete globalThis[PKEY]; } catch {}
      };
      const onReady = () => { if (cancelled) return; cancelPending(); try { mountOrReuse(); } catch {} };
      try { ((typeof window !== 'undefined' && window[PKEY]) || globalThis[PKEY])?.(); } catch {}
      try { if (typeof window !== 'undefined') window[PKEY] = cancelPending; } catch {}
      try { globalThis[PKEY] = cancelPending; } catch {}
      document.addEventListener('DOMContentLoaded', onReady, { once: true });
      return { ok: true, status: 'deferred', codeHash: targetHash };
    }
    return mountOrReuse();
  } catch (err) {
    return __ERR_BND__(err);
  }
})()`;
  cachedWrapper = minifySingleSource(tpl, { allowMemberProps: false })
    .replace(/__ERR_BND__\(([^)]+)\)/, (_, v) => `{ ok: false, status: 'error', channel: 'swissSuite', error: String(${v} && ${v}.message || ${v}).slice(0, 300), stack: String(${v} && ${v}.stack || '').slice(0, 600) }`);
  return cachedWrapper;
}

function createSwissSuiteBuilder({ rootDir = DEFAULT_ROOT_DIR, readConfig = null, bundleCache = null } = {}) {
  const resolveCfg = (rawConfig) => {
    if (rawConfig && typeof rawConfig === 'object') return reconcileConfigAliases(rawConfig);
    if (typeof readConfig === 'function') return reconcileConfigAliases(readConfig());
    return reconcileConfigAliases(DEFAULT_CONFIG);
  };

  function shouldEnable(config = null) {
    return shouldEnableSwissSuite(resolveCfg(config));
  }

  function build(config = null, opts = null) {
    const { resolvedCfg, resolvedOpts } = unwrapConfigAndOpts(config, opts, SWISS_SUITE_CONFIG_KEYS);
    const cfg = resolveCfg(resolvedCfg);
    if (!shouldEnableSwissSuite(cfg)) return '';
    const { minRuntime, codeHash } = readCompiledChannelAssets({
      standalone: STANDALONE_MEM_CACHE,
      limit: MAX_STANDALONE_CACHE_ENTRIES,
      channelName: 'swissSuite',
      relFiles: SWISS_SUITE_FILES,
      baseRootDir: rootDir,
      bundleCache,
      opts: resolvedOpts,
      compile: (sources) => getMinifiedWrapper().replace('__RAW_BODY__', () => minifyFiles(sources)),
    });
    if (!minRuntime || !codeHash) return '';
    const bootCfgJson = serializeJsonForEval(pickSwissSuiteCfg(cfg));
    const hashJson = serializeJsonForEval(codeHash);
    return tagChannelExpressionHash(
      minRuntime.replace('__BC__', () => bootCfgJson).replace('__TH__', () => hashJson),
      codeHash
    );
  }

  function clearMemCache() {
    for (const k of STANDALONE_MEM_CACHE.keys()) {
      if (k.startsWith('swissSuite:')) STANDALONE_MEM_CACHE.delete(k);
    }
    try { bundleCache?.setChannelMemCache?.('swissSuite', null); } catch {}
  }

  return {
    shouldEnableSwissSuite: shouldEnable,
    buildSwissSuiteChannel: build,
    clearSwissSuiteMemCache: clearMemCache,
    SWISS_SUITE_REMOVE_EXPRESSION,
  };
}

const standalone = createSwissSuiteBuilder();

module.exports = {
  SWISS_SUITE_FILES,
  SWISS_SUITE_CONFIG_KEYS,
  SWISS_SUITE_REMOVE_EXPRESSION,
  createSwissSuiteBuilder,
  shouldEnableSwissSuite: standalone.shouldEnableSwissSuite,
  buildSwissSuiteChannel: standalone.buildSwissSuiteChannel,
  clearSwissSuiteMemCache: standalone.clearSwissSuiteMemCache,
};
