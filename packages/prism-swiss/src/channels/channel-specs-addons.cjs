// 新增扩展交互通道静态规格表（供 Phase 2 并入 channel-specs.cjs / registry.cjs）
'use strict';

const { defineSpec, resolveChannelLocaleSig } = require('./channel-spec.cjs');
const { stdProbe } = require('./channel-specs-assets.cjs');

const ADDON_CHANNEL_SPECS = Object.freeze([
  defineSpec({
    id: 'convReorder',
    channelNumber: 31,
    order: 310,
    tier: 'addon',
    topLevelPack: true,
    label: 'Sidebar Conversation Drag-to-Reorder',
    configKeys: ['convReorder'],
    files: [
      'vendor/conv-reorder/conv-reorder-client.js',
    ],
    mountGlobal: '__agPrismConvReorder',
    respectSkippedByLiveCfg: true,
    tracksSkippedNonHost: true,
    budgetBytes: 24 * 1024,
    probeLines: stdProbe(
      'hasConvReorder',
      'convReorderCodeHash',
      '__agPrismConvReorder',
      "!$g.getDebugState?.()?.destroyed && $g.getStatus?.()?.status !== 'destroyed'"
    ),
    fieldOverrides: {
      skippedField: 'convReorderSkipped',
      cdpShouldFn: 'shouldEnableConvReorder',
      cdpBuildFn: 'buildConvReorderExpression',
      cdpRemoveConst: 'CONV_REORDER_REMOVE_EXPRESSION',
    },
    defaultShouldEnable: (cfg) => cfg?.convReorder !== 'off' && cfg?.convReorder !== false,
    cfgSig: (cfg) => (cfg?.convReorder === 'off' || cfg?.convReorder === false ? 'off' : 'on'),
  }),
  defineSpec({
    id: 'swissSuite',
    channelNumber: 32,
    order: 25,
    tier: 'core',
    topLevelPack: true,
    label: 'Minimalist Traditional-Color Swiss Suite',
    configKeys: [
      'palette', 'themeOverride', 'lightPreset', 'accentTone', 'cornerStyle',
      'ambientIntensity', 'darkAura', 'darkAuraStyle', 'motionLevel',
      'performanceMode', 'ignoreReducedMotion', 'homeLayout', 'promptEnhancer',
      'features', 'hiddenDockTabs', 'contextGuard', 'compactThreshold',
      'telemetryModule', 'telemetryQuotaMode', 'hostLocalization', 'language',
    ],
    files: [
      'src/runtime/swiss-safe-fallback.js',
      'src/runtime/swiss-tokens.js',
      'src/runtime/swiss-kinetic.js',
      'src/runtime/swiss-chat-bg.js',
      'src/runtime/swiss-sidebar-folder-motion.js',
      'src/runtime/swiss-v243-compat.js',
      'src/runtime/swiss-settings-suite.js',
      'src/runtime/swiss-brand-runtime.js',
      'vendor/prompt-enhancer/swiss-studio-bar.js',
      'vendor/context-guard/context-guard-handoff.js',
    ],
    mountGlobal: '__agPrismSwissSuite',
    respectSkippedByLiveCfg: true,
    tracksSkippedNonHost: false,
    budgetBytes: 128 * 1024,
    probeLines: stdProbe(
      'hasSwissSuite',
      'swissSuiteCodeHash',
      '__agPrismSwissSuite',
      "!$g.getDebugState?.()?.destroyed && $g.getStatus?.()?.status !== 'destroyed'"
    ),
    fieldOverrides: {
      skippedField: 'swissSuiteSkipped',
      cdpShouldFn: 'shouldEnableSwissSuite',
      cdpBuildFn: 'buildSwissSuiteChannel',
      cdpRemoveConst: 'SWISS_SUITE_REMOVE_EXPRESSION',
    },
    defaultShouldEnable: (cfg) => cfg?.palette !== 'host',
    cfgSig: (cfg) => {
      if (cfg?.palette === 'host') return 'off';
      const hidden = String(cfg?.hiddenDockTabs || '').split(',').map((s) => s.trim());
      const aiOn = cfg?.features?.ai === false || hidden.includes('ai') ? 0 : 1;
      return `on:${String(cfg?.palette || 'obsidian')}:${String(cfg?.themeOverride || 'auto')}:${String(cfg?.lightPreset || 'crystal')}:${String(cfg?.accentTone || 'follow')}:${String(cfg?.motionLevel || 'ultra')}:${cfg?.ignoreReducedMotion ? 1 : 0}:${cfg?.promptEnhancer === 'on' || cfg?.promptEnhancer === true ? 1 : 0}:${aiOn}:${cfg?.contextGuard === 'on' || cfg?.contextGuard === true ? 1 : 0}:${String(cfg?.compactThreshold || '80')}:${String(cfg?.telemetryModule || 'auto')}:${String(cfg?.telemetryQuotaMode || 'both')}:${String(cfg?.hostLocalization || 'auto')}:${resolveChannelLocaleSig(cfg)}`;
    },
  }),
]);

module.exports = { ADDON_CHANNEL_SPECS };
