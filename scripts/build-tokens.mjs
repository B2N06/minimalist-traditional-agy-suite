#!/usr/bin/env node
/**
 * 极简传统色 agy suite — 三层传统色瑞士网格 Design Tokens 编译器与门禁校验器
 *
 * 读取单一真相源 assets/design-tokens.json，零外部依赖编译生成：
 *   1. assets/swiss-tokens.css                        (纯 ASCII 离线参考样式表)
 *   2. packages/prism-swiss/src/runtime/swiss-tokens.js (UMD 运行时注入模块，0 innerHTML，:not(#_) 特异性防护)
 *
 * 用法：
 *   agy-node scripts/build-tokens.mjs [--write]     生成并落盘（默认模式）
 *   agy-node scripts/build-tokens.mjs --validate    执行 7 项硬门禁校验（失败返回非 0）
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(__filename), '..');
const PRISM_ROOT = path.join(REPO_ROOT, 'packages', 'prism-swiss');

export const PATHS = Object.freeze({
  repoRoot: REPO_ROOT,
  prismRoot: PRISM_ROOT,
  tokensJson: path.join(REPO_ROOT, 'assets', 'design-tokens.json'),
  tokensCss: path.join(REPO_ROOT, 'assets', 'swiss-tokens.css'),
  runtimeJs: path.join(PRISM_ROOT, 'src', 'runtime', 'swiss-tokens.js'),
  styleCss: path.join(PRISM_ROOT, 'style.css'),
  safeFallbackJs: path.join(PRISM_ROOT, 'src', 'runtime', 'swiss-safe-fallback.js'),
});

const TARGET_LOCALES = Object.freeze(['auto', 'zh-CN', 'zh-TW', 'en', 'ja', 'ko', 'es', 'fr', 'de', 'tr']);
const CH1_HARD_LIMIT = 450000;
const DARK_ACTIVE_CSS_LIMIT = 180 * 1024;
const STYLE_CSS_MAX_LINES = 800;

// Allowed upstream Prism short/underscore CSS vars explicitly overridden to neutralize glassmorphism
const ALLOWED_UPSTREAM_MATTE_VARS = new Set([
  '--_gs', '--_cp', '--_sp', '--_sh', '--_cx', '--_fs2', '--_bs', '--_cg', '--_k0', '--_kb', '--_kd',
  '--card', '--link',
]);

const OVERLAY_CONTAINERS = [
  '.surface-glass',
  '.agy-overlay',
  '.ag-cs-home-panel',
  '.ag-cs-nav-outline-popover',
  '.ag-cs-ctx-menu',
  '.ag-cs-ctx-toast',
  '.agy-fastpick',
  '[data-testid="fastpick"]',
  '[data-testid="slash-command-menu"]',
  '.quick-input-widget',
  '.agy-scroll-bottom',
  '.agy-selection-pill',
  '[data-peek-surface]',
  '.floating-comment-card',
  '[data-testid="side-question-panel"]',
  '[role="menu"]',
  '[role="listbox"]',
  '[role="tooltip"]',
  'div[role="dialog"]',
  '.agy-dialog',
  '[data-testid="permissions-menu"]',
  '[data-testid="context-menu-popup"]',
  '[data-testid="context-menu-submenu-popup"]',
  '[data-testid="model-selector-panel"]',
  '[data-testid="conversation-navigator-group-card"]',
  '[data-testid="holiday-frost-dismiss-button"]',
  '[data-testid="step-plan"]',
  '[data-ag-cs-overview-shell="1"]',
  '.animate-overview-panel',
  '.aux-drawer-popup',
  '.agy-toast',
  '.toast-root',
];

const OVERLAY_SOLID_BG_TARGETS = [
  '.surface-glass',
  '.ag-cs-home-panel',
  '.ag-cs-nav-outline-popover',
  '.ag-cs-ctx-menu',
  '.ag-cs-ctx-toast',
  '.agy-fastpick',
  '[data-testid="fastpick"]',
  '[data-testid="slash-command-menu"]',
  '.quick-input-widget',
  '.agy-scroll-bottom',
  '.agy-selection-pill',
  '[data-peek-surface]:not([data-has-browser-hole="true"])',
  '.floating-comment-card',
  '[data-testid="side-question-panel"]',
  'div[role="dialog"]:not(.agy-overlay):not(.ces-set)',
  '.agy-dialog',
  '[data-testid="step-plan"]',
  '.aux-drawer-popup',
  '.agy-toast',
  '.toast-root',
];

const OVERLAY_PSEUDO_TARGETS = [
  '.surface-glass',
  '.agy-overlay',
  '.ag-cs-home-panel',
  '.ag-cs-nav-outline-popover',
  '.ag-cs-ctx-menu',
  '.ag-cs-ctx-toast',
  '.agy-fastpick',
  '.agy-scroll-bottom',
  '.agy-selection-pill',
  '[data-peek-surface]',
  '[data-testid="side-question-panel"]',
  '[role="menu"]',
  'div[role="dialog"]',
  '.agy-dialog',
  '[data-testid="permissions-menu"]',
  '[data-testid="context-menu-popup"]',
  '[data-testid="context-menu-submenu-popup"]',
  '[data-ag-cs-overview-shell="1"]',
  '.animate-overview-panel',
  '.aux-drawer-popup',
  '.agy-toast',
  '.toast-root',
];

const OVERLAY_BEFORE_SURFACE_TARGETS = [
  '[data-ag-cs-overview-shell="1"]',
  '.animate-overview-panel',
  '.agy-overlay:not([data-hover-card-popup]):not([data-testid="model-selector-panel"])',
  '[data-testid="permissions-menu"]',
  '[data-testid="context-menu-popup"]',
  '[data-testid="context-menu-submenu-popup"]',
];

const TABULAR_NUMS_TARGETS = [
  'pre',
  'code',
  'kbd',
  'table',
  'th',
  'td',
  'time',
  '[data-testid="running-items-panel"]',
  '[data-testid="changed-files-card-header"]',
  '#ag-prism-pulse-bar',
  '[data-ag-prism-pulse-bar]',
  '#ag-pulse-status-bar',
  '[data-ag-pulse-bar="true"]',
  '.ag-cs-home-stat-value',
  '.ag-cs-quota-card',
  '.ag-cs-nav-outline-num',
  '.ag-cs-nav-outline-badge',
  '.ag-cs-code-fold-btn',
];

export function srgbChannelToLinear(c) {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex) {
  const clean = String(hex || '').trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) {
    throw new Error(`Invalid 6-digit hex color: ${hex}`);
  }
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return 0.2126 * srgbChannelToLinear(r) + 0.7152 * srgbChannelToLinear(g) + 0.0722 * srgbChannelToLinear(b);
}

export function contrastRatio(hexA, hexB) {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const hi = Math.max(l1, l2);
  const lo = Math.min(l1, l2);
  return (hi + 0.05) / (lo + 0.05);
}

export function loadTokensJson(jsonPath = PATHS.tokensJson) {
  const raw = fs.readFileSync(jsonPath, 'utf8');
  return JSON.parse(raw);
}

function assertValidCssVarName(cssVar, ctx) {
  if (typeof cssVar !== 'string' || !/^--[a-z][a-z0-9-]*$/.test(cssVar)) {
    throw new Error(`Invalid CSS var name "${cssVar}" at ${ctx}`);
  }
  if (cssVar.startsWith('--_')) {
    throw new Error(`Forbidden underscore CSS var "${cssVar}" at ${ctx}`);
  }
  if (cssVar.length - 2 < 5) {
    throw new Error(`CSS var "${cssVar}" must be >= 5 chars after "--" at ${ctx}`);
  }
}

export function buildTokenIndex(tokens) {
  const index = new Map();
  const seenCssVars = new Set();

  // Layer 1: Primitive
  for (const [group, entries] of Object.entries(tokens.primitive || {})) {
    for (const [key, entry] of Object.entries(entries)) {
      const refPath = `primitive.${group}.${key}`;
      assertValidCssVarName(entry.cssVar, refPath);
      if (seenCssVars.has(entry.cssVar)) {
        throw new Error(`Duplicate primitive CSS var "${entry.cssVar}" at ${refPath}`);
      }
      seenCssVars.add(entry.cssVar);
      if (typeof entry.value !== 'string' || !entry.value.trim()) {
        throw new Error(`Primitive token ${refPath} missing non-empty value`);
      }
      index.set(refPath, { layer: 'primitive', refPath, cssVar: entry.cssVar, value: entry.value, role: entry.role || '' });
    }
  }

  // Layer 2a: Semantic presets — verify uniform schema & zero dangling refs
  const presets = tokens.semantic?.presets || {};
  const presetNames = Object.keys(presets);
  if (presetNames.length < 3) {
    throw new Error(`Expected at least 3 semantic presets, found ${presetNames.length}`);
  }
  const canonicalKeys = Object.keys(presets[presetNames[0]].tokens || {}).sort();
  const presetVarMap = new Map();

  for (const presetName of presetNames) {
    const preset = presets[presetName];
    const keys = Object.keys(preset.tokens || {}).sort();
    if (JSON.stringify(keys) !== JSON.stringify(canonicalKeys)) {
      throw new Error(`Preset "${presetName}" token keys diverge from "${presetNames[0]}"`);
    }
    if (preset.warmCanvasRef && !index.has(preset.warmCanvasRef)) {
      throw new Error(`Dangling warmCanvasRef "${preset.warmCanvasRef}" in preset "${presetName}"`);
    }
    for (const key of keys) {
      const entry = preset.tokens[key];
      const ctx = `semantic.presets.${presetName}.${key}`;
      assertValidCssVarName(entry.cssVar, ctx);
      if (!entry.ref || !index.has(entry.ref)) {
        throw new Error(`Dangling reference "${entry.ref}" at ${ctx}`);
      }
      const prevVar = presetVarMap.get(key);
      if (prevVar && prevVar !== entry.cssVar) {
        throw new Error(`Mismatched cssVar for semantic.preset.${key}: ${prevVar} vs ${entry.cssVar}`);
      }
      presetVarMap.set(key, entry.cssVar);
    }
  }
  for (const [key, cssVar] of presetVarMap.entries()) {
    index.set(`semantic.preset.${key}`, { layer: 'semantic', refPath: `semantic.preset.${key}`, cssVar });
  }

  // Layer 2b: Shared semantic tokens
  for (const [key, entry] of Object.entries(tokens.semantic?.shared || {})) {
    const refPath = `semantic.shared.${key}`;
    assertValidCssVarName(entry.cssVar, refPath);
    if (entry.ref) {
      if (!index.has(entry.ref)) {
        throw new Error(`Dangling reference "${entry.ref}" at ${refPath}`);
      }
    } else if (entry.template) {
      const refs = [...entry.template.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);
      if (refs.length === 0) {
        throw new Error(`Template without token refs at ${refPath}`);
      }
      for (const r of refs) {
        if (!index.has(r)) {
          throw new Error(`Dangling template reference "${r}" at ${refPath}`);
        }
      }
    } else if (typeof entry.value !== 'string' || !entry.value.trim()) {
      throw new Error(`Shared semantic token ${refPath} must declare ref, template, or value`);
    }
    index.set(refPath, { layer: 'semantic', refPath, cssVar: entry.cssVar, value: entry.value || '' });
  }

  // Layer 3: Component tokens
  for (const [key, entry] of Object.entries(tokens.component || {})) {
    const refPath = `component.${key}`;
    assertValidCssVarName(entry.cssVar, refPath);
    if (!entry.ref || !index.has(entry.ref)) {
      throw new Error(`Dangling reference "${entry.ref}" at ${refPath}`);
    }
    const target = index.get(entry.ref);
    if (target.layer !== 'semantic') {
      throw new Error(`Component token ${refPath} must reference semantic layer, got ${target.layer} (${entry.ref})`);
    }
    index.set(refPath, { layer: 'component', refPath, cssVar: entry.cssVar });
  }

  return index;
}

function resolveCssExpression(entry, index) {
  if (entry.ref) {
    const target = index.get(entry.ref);
    if (!target) throw new Error(`Unresolved ref: ${entry.ref}`);
    return `var(${target.cssVar})`;
  }
  if (entry.template) {
    return entry.template.replace(/\{([^}]+)\}/g, (_m, r) => {
      const target = index.get(r);
      if (!target) throw new Error(`Unresolved template ref: ${r}`);
      return `var(${target.cssVar})`;
    });
  }
  return entry.value;
}

export function auditContrast(tokens, index) {
  const results = [];
  const failures = [];

  for (const [presetName, preset] of Object.entries(tokens.semantic.presets)) {
    const resolveHex = (ref) => {
      const node = index.get(ref);
      if (!node || !node.value) throw new Error(`Missing hex for ${ref}`);
      return node.value;
    };

    const surfaces = [
      { name: 'canvas', hex: resolveHex(preset.tokens.surfaceCanvas.ref) },
      { name: 'sidebar', hex: resolveHex(preset.tokens.surfaceSidebar.ref) },
      { name: 'card', hex: resolveHex(preset.tokens.surfaceCard.ref) },
    ];
    if (preset.warmCanvasRef) {
      surfaces.push({ name: 'warmCanvas', hex: resolveHex(preset.warmCanvasRef) });
    }

    for (const [tokKey, tok] of Object.entries(preset.tokens)) {
      if (tok.role !== 'text-primary' && tok.role !== 'text' && tok.role !== 'line') continue;
      const fgHex = resolveHex(tok.ref);
      const minRatio = tok.role === 'text-primary' ? 10.0 : tok.role === 'text' ? 4.5 : 3.0;
      for (const surf of surfaces) {
        const ratio = contrastRatio(fgHex, surf.hex);
        const ok = ratio >= minRatio;
        const rec = {
          preset: presetName,
          token: tok.cssVar,
          role: tok.role,
          fg: fgHex,
          surface: surf.name,
          bg: surf.hex,
          ratio: Number(ratio.toFixed(2)),
          minRatio,
          ok,
        };
        results.push(rec);
        if (!ok) {
          failures.push(`${presetName} ${tok.cssVar}(${fgHex}) on ${surf.name}(${surf.hex}): ${rec.ratio}:1 < ${minRatio}:1`);
        }
      }
    }

    // Accent button foreground on accent background check
    const accentFgHex = resolveHex(preset.tokens.accentOnFill.ref);
    const accentBgHex = resolveHex(preset.tokens.accentText.ref);
    const btnRatio = contrastRatio(accentFgHex, accentBgHex);
    const btnOk = btnRatio >= 4.5;
    results.push({
      preset: presetName,
      token: preset.tokens.accentOnFill.cssVar,
      role: 'on-accent',
      fg: accentFgHex,
      surface: 'accentText',
      bg: accentBgHex,
      ratio: Number(btnRatio.toFixed(2)),
      minRatio: 4.5,
      ok: btnOk,
    });
    if (!btnOk) {
      failures.push(`${presetName} ${preset.tokens.accentOnFill.cssVar}(${accentFgHex}) on accentText(${accentBgHex}): ${btnRatio.toFixed(2)}:1 < 4.5:1`);
    }
  }

  return { ok: failures.length === 0, results, failures };
}

function buildHostSurfaceBindings() {
  return [
    '--background:var(--s-surface-canvas)!important',
    '--content:var(--s-surface-canvas)!important',
    '--shell:var(--s-surface-canvas)!important',
    '--body-background:var(--s-surface-canvas)!important',
    '--sidebar:var(--s-surface-sidebar)!important',
    '--card:var(--s-surface-card)!important',
    '--card-border:var(--s-border-hairline)!important',
    '--border:var(--s-border-hairline)!important',
    '--secondary:var(--s-surface-card)!important',
    '--muted:var(--s-surface-sidebar)!important',
    '--foreground:var(--s-text-primary)!important',
    '--secondary-foreground:var(--s-text-secondary)!important',
    '--muted-foreground:var(--s-text-muted)!important',
    '--placeholder:var(--s-text-muted)!important',
    '--error:var(--s-status-danger-text)!important',
    '--warning:var(--s-status-warn-text)!important',
    '--success:var(--s-status-ok-text)!important',
    '--ag-cs-tonal-0:var(--s-surface-canvas)!important',
    '--ag-cs-tonal-1:var(--s-surface-canvas)!important',
    '--ag-cs-tonal-2:var(--s-surface-card)!important',
    '--ag-cs-tonal-3:var(--s-surface-card)!important',
    '--ag-cs-tonal-4:var(--s-surface-card)!important',
    '--_cg:var(--s-surface-card)!important',
    '--ag-cs-panel-bg:var(--s-surface-card)!important',
    '--ag-cs-popover-bg:var(--s-surface-card)!important',
    '--ag-cs-menu-bg:var(--s-surface-card)!important',
    '--ag-cs-menu-bg-l:var(--s-surface-card)!important',
    '--ag-cs-dlg-bg:var(--s-surface-canvas)!important',
    '--ag-cs-dlg-nav-bg:var(--s-surface-sidebar)!important',
    '--ag-cs-pill-bg:var(--s-surface-sidebar)!important',
    '--ag-cs-menu-bd:var(--s-border-hairline)!important',
    '--ag-cs-border-1:var(--s-border-hairline)!important',
    '--ag-cs-border-2:var(--s-border-hairline)!important',
    '--_k0:var(--s-surface-card)!important',
    '--_kb:var(--s-border-hairline)!important',
    '--_kd:var(--s-border-hairline)!important',
    '--ag-cs-bubble:var(--s-surface-card)!important',
  ];
}

export function compileTokensCss(tokens, index = buildTokenIndex(tokens)) {
  const { minifyCss } = require(path.join(PRISM_ROOT, 'src', 'compiler', 'css-pack.cjs'));

  // 1) Shared primitives + shared semantics + component tokens + host surface bindings + matte shadow resets
  const rootDecls = [];
  for (const entries of Object.values(tokens.primitive)) {
    for (const entry of Object.values(entries)) {
      rootDecls.push(`${entry.cssVar}:${entry.value}`);
    }
  }
  for (const entry of Object.values(tokens.semantic.shared)) {
    rootDecls.push(`${entry.cssVar}:${resolveCssExpression(entry, index)}`);
  }
  for (const entry of Object.values(tokens.component)) {
    rootDecls.push(`${entry.cssVar}:${resolveCssExpression(entry, index)}`);
  }
  rootDecls.push(
    ...buildHostSurfaceBindings(),
    '--ag-cs-menu-sheen:none!important',
    '--ag-cs-specular:#0000!important',
    '--_gs:none!important',
    '--_cp:none!important',
    '--_sp:none!important',
    '--_sh:none!important',
    '--_cx:none!important',
    '--_fs2:none!important',
    '--_bs:none!important',
    '--ag-cs-surface-sh:none!important',
    '--ag-cs-mono-stack:var(--s-font-tabular)'
  );

  const presetDecls = (presetObj, isLight) => {
    const list = [`color-scheme:${isLight ? 'light' : 'dark'}!important`];
    for (const entry of Object.values(presetObj.tokens)) {
      list.push(`${entry.cssVar}:${resolveCssExpression(entry, index)}`);
    }
    return list;
  };

  const darkPreset = tokens.semantic.presets.xuanmoDark;
  const xuanzhiPreset = tokens.semantic.presets.xuanzhiLight;
  const songciPreset = tokens.semantic.presets.songciLight;

  const warmCanvasVar = index.get(darkPreset.warmCanvasRef).cssVar;
  const accentFollowDecls = [
    '--primary:var(--s-accent-text)!important',
    '--primary-foreground:var(--s-accent-on-fill)!important',
    '--ag-cs-accent:var(--s-accent-text)!important',
    '--link:var(--s-status-info-text)!important',
  ];

  const ROOT_BASE = 'html[data-ag-cs-style]:not(#_):not([data-ag-cs-palette="host"])';
  const DARK_BASE = `${ROOT_BASE}:not([data-ag-cs-theme="light"])`;
  const LIGHT_ROOT = 'html[data-ag-cs-style]:not(#_)[data-ag-cs-theme="light"]:not([data-ag-cs-palette="host"])';
  const LIGHT_XUANZHI = `${LIGHT_ROOT}:not([data-ag-cs-light-preset="alabaster"])`;
  const LIGHT_SONGCI = `${LIGHT_ROOT}[data-ag-cs-light-preset="alabaster"]`;
  const WARM_DARK = 'html[data-ag-cs-style]:not(#_)[data-ag-cs-palette="warm"]:not([data-ag-cs-theme="light"])';

  const ACCENT_FOLLOW_SEL =
    `${ROOT_BASE}:is(:not([data-ag-cs-accent]),[data-ag-cs-accent="follow"]),` +
    `${ROOT_BASE}:is(:not([data-ag-cs-accent]),[data-ag-cs-accent="follow"])>body`;

  const CORNERS_SEL = `${ROOT_BASE}:not([data-ag-cs-corners="soft"]),${ROOT_BASE}:not([data-ag-cs-corners="soft"])>body`;

  const rules = [
    '/* Generated by scripts/build-tokens.mjs from assets/design-tokens.json -- DO NOT EDIT DIRECTLY */',
    `${ROOT_BASE}{${rootDecls.join(';')}}`,
    `${ROOT_BASE}>body{--glass:var(--s-surface-card)!important;--glass-border:var(--s-border-hairline)!important;--glass-highlight:#0000!important;--glass-shadow:none!important;--nux-chip-shadow:none!important}`,
    `${DARK_BASE}{${presetDecls(darkPreset, false).join(';')}}`,
    `${WARM_DARK}{--s-surface-canvas:var(${warmCanvasVar})}`,
    `${LIGHT_XUANZHI}{${presetDecls(xuanzhiPreset, true).join(';')}}`,
    `${LIGHT_SONGCI}{${presetDecls(songciPreset, true).join(';')}}`,
    `${ACCENT_FOLLOW_SEL}{${accentFollowDecls.join(';')}}`,
    `${ROOT_BASE} :is(${OVERLAY_CONTAINERS.join(',')}){backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background-image:none!important;box-shadow:none!important;border-color:var(--s-border-hairline)!important}`,
    `${ROOT_BASE} :is(${OVERLAY_SOLID_BG_TARGETS.join(',')}){background-color:var(--s-surface-card)!important}`,
    `${ROOT_BASE} :is(${OVERLAY_BEFORE_SURFACE_TARGETS.join(',')})::before{background-color:var(--s-surface-card)!important;background-image:none!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}`,
    `${ROOT_BASE} :is(${OVERLAY_PSEUDO_TARGETS.join(',')})::before,${ROOT_BASE} :is(${OVERLAY_PSEUDO_TARGETS.join(',')})::after{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background-image:none!important}`,
    `${CORNERS_SEL}{--ag-cs-r-sm:var(--s-radius-sharp)!important;--ag-cs-r-md:var(--s-radius-card)!important;--ag-cs-r-lg:var(--s-radius-card)!important;--nux-radius-md:var(--s-radius-sharp)!important;--nux-radius-lg:var(--s-radius-card)!important;--nux-radius-xl:var(--s-radius-card)!important;--nux-radius-2xl:var(--s-radius-card)!important}`,
    `${ROOT_BASE} :is([data-testid="sidebar-split"],[data-testid="aux-pane-split"][data-ag-cs-aux-dual="1"])>div:nth-child(2):not([data-sash-handle]){background:var(--s-border-hairline)!important;width:var(--p-border-hairline)!important;opacity:1!important}`,
    `${ROOT_BASE} :is(${TABULAR_NUMS_TARGETS.join(',')}){font-variant-numeric:tabular-nums!important}`,
  ];

  const readableCss = rules.join('\n') + '\n';
  const minifiedCss = minifyCss(readableCss);
  const hash = crypto.createHash('sha256').update(minifiedCss, 'utf8').digest('hex').slice(0, 12);

  return { readableCss, minifiedCss, hash };
}

const PROTECTED_CSS_VARS = [
  ['H', 'ag-cs-home-panel'],
  ['Q', 'side-question-panel'],
];

function buildPooledCssExpr(text) {
  let parts = [{ kind: 'str', val: text }];
  for (const [id, lit] of PROTECTED_CSS_VARS) {
    const next = [];
    for (const part of parts) {
      if (part.kind !== 'str' || !part.val.includes(lit)) {
        next.push(part);
        continue;
      }
      const segs = part.val.split(lit);
      for (let i = 0; i < segs.length; i++) {
        if (segs[i]) next.push({ kind: 'str', val: segs[i] });
        if (i + 1 < segs.length) next.push({ kind: 'id', val: id });
      }
    }
    parts = next;
  }
  const strDecls = [];
  const strMap = new Map();
  const usedIds = new Set();
  const exprTokens = [];
  for (const part of parts) {
    if (part.kind === 'id') {
      usedIds.add(part.val);
      exprTokens.push(part.val);
    } else {
      let name = strMap.get(part.val);
      if (!name) {
        name = `P${strDecls.length}`;
        strMap.set(part.val, name);
        strDecls.push(`  const ${name} = ${JSON.stringify(part.val)};`);
      }
      exprTokens.push(name);
    }
  }
  const idDecls = PROTECTED_CSS_VARS.filter(([id]) => usedIds.has(id)).map(
    ([id, lit]) => `  const ${id} = ${JSON.stringify(lit)};`
  );
  return { decls: [...idDecls, ...strDecls], joinExpr: exprTokens.join(' + ') };
}

export function compileRuntimeJs(minifiedCss, hash) {
  const { decls, joinExpr } = buildPooledCssExpr(minifiedCss);

  const lines = [
    '// Added 2026-12-13 (minimalist-traditional-agy-suite): generated three-layer traditional-color Swiss design tokens runtime (__agPrismSwissTokens).',
    '// Generated by scripts/build-tokens.mjs from assets/design-tokens.json -- DO NOT EDIT DIRECTLY.',
    '(function (root, factory) {',
    '  const api = factory(root);',
    '  if (root) root.__agPrismSwissTokens = api;',
    "  if (typeof window !== 'undefined' && window !== root) window.__agPrismSwissTokens = api;",
    "  if (typeof module === 'object' && module.exports) module.exports = api;",
    "})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (G) {",
    "  'use strict';",
    '',
    "  const STYLE_ID = 'ag-prism-swiss-tokens';",
    "  const TOKEN_ATTR = 'data-ag-swiss-tokens';",
    `  const TOKEN_HASH = ${JSON.stringify(hash)};`,
    ...decls,
    `  const SWISS_TOKENS_CSS = ${joinExpr};`,
    "  const ACTIVE = typeof WeakMap === 'function' ? new WeakMap() : null;",
    "  const isFn = (v) => typeof v === 'function';",
    '  const safe = (f) => { try { return f(); } catch {} };',
    "  const resolveDoc = (d, w) => (d && d.documentElement ? d : (w && w.document) || (typeof document < 'u' ? document : (G && G.document) || null));",
    '  const findStyle = (doc) => {',
    '    if (!doc) return null;',
    '    return (isFn(doc.getElementById) && safe(() => doc.getElementById(STYLE_ID))) ||',
    "      (isFn(doc.querySelector) && safe(() => doc.querySelector('#' + STYLE_ID))) || null;",
    '  };',
    '',
    '  function mountSwissTokens(opts) {',
    "    const o = opts && typeof opts === 'object' ? opts : {};",
    '    const doc = resolveDoc(o.doc, o.win);',
    '    let mounted = false;',
    '    const ensureMounted = () => {',
    '      if (!doc) return false;',
    '      const parent = doc.head || doc.documentElement;',
    '      if (!parent) return false;',
    '      let node = findStyle(doc);',
    '      if (!node && isFn(doc.createElement)) {',
    "        node = doc.createElement('style');",
    '        if (node) {',
    '          node.id = STYLE_ID;',
    "          safe(() => node.setAttribute && node.setAttribute('id', STYLE_ID));",
    "          safe(() => node.setAttribute && node.setAttribute(TOKEN_ATTR, '1'));",
    "          safe(() => node.setAttribute && node.setAttribute('data-ag-swiss-tokens-hash', TOKEN_HASH));",
    '        }',
    '      }',
    '      if (!node) return false;',
    '      if (node.textContent !== SWISS_TOKENS_CSS) node.textContent = SWISS_TOKENS_CSS;',
    '      if (node.parentNode !== parent && isFn(parent.appendChild)) {',
    '        safe(() => parent.appendChild(node));',
    '      }',
    '      mounted = true;',
    '      return true;',
    '    };',
    '    const destroy = () => {',
    '      mounted = false;',
    '      safe(() => findStyle(doc)?.remove?.());',
    '      if (ACTIVE && doc && ACTIVE.get(doc) === ctl) ACTIVE.delete(doc);',
    '    };',
    '    const ctl = {',
    '      styleId: STYLE_ID,',
    '      hash: TOKEN_HASH,',
    '      sync: ensureMounted,',
    '      isMounted: () => mounted && Boolean(findStyle(doc)),',
    '      destroy,',
    '      dispose: destroy,',
    '    };',
    '    if (ACTIVE && doc) ACTIVE.set(doc, ctl);',
    '    ensureMounted();',
    '    return ctl;',
    '  }',
    '',
    '  function dispose(docOverride, winOverride) {',
    '    const doc = resolveDoc(docOverride, winOverride);',
    '    if (ACTIVE && doc) {',
    '      safe(() => ACTIVE.get(doc)?.destroy?.());',
    '      ACTIVE.delete(doc);',
    '    }',
    '    safe(() => findStyle(doc)?.remove?.());',
    '  }',
    '',
    '  return {',
    '    STYLE_ID,',
    '    TOKEN_ATTR,',
    '    TOKEN_HASH,',
    '    SWISS_TOKENS_CSS,',
    '    mountSwissTokens,',
    '    dispose,',
    '  };',
    '});',
  ];
  return lines.join('\n') + '\n';
}

function assertNoBomNoCrlf(buf, label) {
  if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    throw new Error(`${label} contains UTF-8 BOM`);
  }
  if (buf.includes(0x0d)) {
    throw new Error(`${label} contains CRLF line endings`);
  }
}

function splitSelectorTopCommas(sel) {
  const parts = [];
  for (let i = 0, st = 0, d = 0, n = sel.length; i <= n; i++) {
    const c = i < n ? sel[i] : ',';
    if (c === '\\') { i++; continue; }
    if (c === '"' || c === "'") {
      for (i++; i < n && sel[i] !== c; i++) if (sel[i] === '\\') i++;
      continue;
    }
    if (c === '(' || c === '[') d++;
    else if ((c === ')' || c === ']') && d > 0) d--;
    else if (c === ',' && d === 0) {
      const p = sel.slice(st, i).trim();
      if (p) parts.push(p);
      st = i + 1;
    }
  }
  return parts;
}

function assertPureAsciiCssHygiene(css, label) {
  if (/[^\x00-\x7F]/.test(css)) {
    throw new Error(`${label} contains non-ASCII character(s)`);
  }
  if (/:has\(/i.test(css)) {
    throw new Error(`${label} contains forbidden :has() selector`);
  }
  if (/\bblur\s*\(/i.test(css)) {
    throw new Error(`${label} contains forbidden blur() call`);
  }
  let depth = 0;
  for (const ch of css) {
    if (ch === '{') depth += 1;
    else if (ch === '}') depth -= 1;
    if (depth < 0) throw new Error(`${label} has unbalanced closing brace`);
  }
  if (depth !== 0) throw new Error(`${label} has unbalanced braces (depth=${depth})`);

  const { splitTopLevelCssRules } = require(path.join(PRISM_ROOT, 'src', 'compiler', 'css-pack.cjs'));
  const rules = splitTopLevelCssRules(css);
  for (const r of rules) {
    const brace = r.indexOf('{');
    if (brace < 0) continue;
    const sel = r.slice(0, brace).trim();
    const cleaned = sel.replace(/\[[^\]]*\*[^\]]*\]/g, '');
    if (cleaned.includes('*')) {
      throw new Error(`${label} contains forbidden universal * selector: ${sel}`);
    }
    if (!sel.includes(':not(#_)')) {
      throw new Error(`${label} rule missing :not(#_) specificity guard against adoptedStyleSheets: ${sel}`);
    }
    // Check light-mode bucket isolation: never comma-merge light and non-light selectors in one rule
    const branches = splitSelectorTopCommas(sel);
    const lightFlags = branches.map((b) => {
      const noNot = b.replace(/:not\([^)]*\)/g, '');
      return noNot.includes('[data-ag-cs-theme="light"]');
    });
    const hasLight = lightFlags.some(Boolean);
    const hasNonLight = lightFlags.some((f) => !f);
    if (hasLight && hasNonLight) {
      throw new Error(`${label} mixes light and non-light selectors in one top-level rule: ${sel}`);
    }
  }

  // Verify declared CSS custom property names
  for (const m of css.matchAll(/(--[A-Za-z0-9_-]+)\s*:/g)) {
    const varName = m[1];
    if (ALLOWED_UPSTREAM_MATTE_VARS.has(varName)) continue;
    if (varName.startsWith('--_') || varName.length - 2 < 5) {
      throw new Error(`${label} declares forbidden short/underscore CSS variable: ${varName}`);
    }
  }
}

export function writeTokenArtifacts() {
  const tokens = loadTokensJson();
  const index = buildTokenIndex(tokens);
  const contrast = auditContrast(tokens, index);
  if (!contrast.ok) {
    throw new Error(`WCAG 2.1 contrast audit failed:\n${contrast.failures.join('\n')}`);
  }
  const { readableCss, minifiedCss, hash } = compileTokensCss(tokens, index);
  const runtimeJs = compileRuntimeJs(minifiedCss, hash);

  assertPureAsciiCssHygiene(minifiedCss, 'compiled SWISS_TOKENS_CSS');
  fs.mkdirSync(path.dirname(PATHS.tokensCss), { recursive: true });
  fs.mkdirSync(path.dirname(PATHS.runtimeJs), { recursive: true });
  fs.writeFileSync(PATHS.tokensCss, readableCss, 'utf8');
  fs.writeFileSync(PATHS.runtimeJs, runtimeJs, 'utf8');

  return {
    hash,
    tokensCssBytes: Buffer.byteLength(readableCss, 'utf8'),
    minifiedCssBytes: Buffer.byteLength(minifiedCss, 'utf8'),
    runtimeJsBytes: Buffer.byteLength(runtimeJs, 'utf8'),
    contrastChecks: contrast.results.length,
  };
}

export function validateTokenArtifacts() {
  const errors = [];
  const report = {};

  // 1) Token JSON closure & naming
  const tokensJsonBuf = fs.readFileSync(PATHS.tokensJson);
  assertNoBomNoCrlf(tokensJsonBuf, 'assets/design-tokens.json');
  const tokens = JSON.parse(tokensJsonBuf.toString('utf8'));
  const index = buildTokenIndex(tokens);
  report.indexedTokens = index.size;

  // 2) Deterministic idempotency (in-memory output === disk byte-for-byte)
  const { readableCss, minifiedCss, hash } = compileTokensCss(tokens, index);
  const expectedRuntimeJs = compileRuntimeJs(minifiedCss, hash);
  report.hash = hash;
  report.minifiedCssBytes = Buffer.byteLength(minifiedCss, 'utf8');

  if (!fs.existsSync(PATHS.tokensCss)) {
    errors.push('Missing generated file: assets/swiss-tokens.css (run --write first)');
  } else {
    const diskCssBuf = fs.readFileSync(PATHS.tokensCss);
    assertNoBomNoCrlf(diskCssBuf, 'assets/swiss-tokens.css');
    if (diskCssBuf.toString('utf8') !== readableCss) {
      errors.push('assets/swiss-tokens.css is out of sync with assets/design-tokens.json (run --write)');
    }
  }

  if (!fs.existsSync(PATHS.runtimeJs)) {
    errors.push('Missing generated file: packages/prism-swiss/src/runtime/swiss-tokens.js (run --write first)');
  } else {
    const diskJsBuf = fs.readFileSync(PATHS.runtimeJs);
    assertNoBomNoCrlf(diskJsBuf, 'packages/prism-swiss/src/runtime/swiss-tokens.js');
    const diskJs = diskJsBuf.toString('utf8');
    if (diskJs !== expectedRuntimeJs) {
      errors.push('packages/prism-swiss/src/runtime/swiss-tokens.js is out of sync with assets/design-tokens.json (run --write)');
    }
    if (/\b(?:innerHTML|outerHTML|insertAdjacentHTML)\b/.test(diskJs)) {
      errors.push('packages/prism-swiss/src/runtime/swiss-tokens.js must contain 0 innerHTML writes');
    }
    const jsLines = diskJs.split('\n').length;
    if (jsLines > 240 || diskJsBuf.length > 20480) {
      errors.push(`swiss-tokens.js exceeds compact budget (${jsLines} lines / ${diskJsBuf.length} B)`);
    }
    report.runtimeJsBytes = diskJsBuf.length;
    report.runtimeJsLines = jsLines;
  }

  // 3) Full WCAG 2.1 contrast audit across all 3 presets & surfaces
  const contrast = auditContrast(tokens, index);
  report.contrastChecks = contrast.results.length;
  if (!contrast.ok) {
    errors.push(...contrast.failures.map((f) => `WCAG contrast failure: ${f}`));
  }

  // 4) CSS hygiene, 0 blur(), explicit backdrop-filter:none!important, and untouched style.css baseline
  try {
    assertPureAsciiCssHygiene(minifiedCss, 'SWISS_TOKENS_CSS');
  } catch (err) {
    errors.push(err.message);
  }
  if (!minifiedCss.includes('backdrop-filter:none!important') || !minifiedCss.includes('-webkit-backdrop-filter:none!important')) {
    errors.push('SWISS_TOKENS_CSS must explicitly declare backdrop-filter:none!important and -webkit-backdrop-filter:none!important');
  }

  const styleBuf = fs.readFileSync(PATHS.styleCss);
  assertNoBomNoCrlf(styleBuf, 'packages/prism-swiss/style.css');
  const styleText = styleBuf.toString('utf8');
  const styleLines = styleText.split('\n').length;
  if (/[^\x00-\x7F]/.test(styleText)) errors.push('packages/prism-swiss/style.css must remain 100% pure ASCII');
  if (/:has\(/i.test(styleText)) errors.push('packages/prism-swiss/style.css must contain 0 :has(');
  if (styleLines > STYLE_CSS_MAX_LINES) {
    errors.push(`packages/prism-swiss/style.css line count (${styleLines}) must remain untouched baseline <= ${STYLE_CSS_MAX_LINES}`);
  }
  const cssPack = require(path.join(PRISM_ROOT, 'src', 'compiler', 'css-pack.cjs'));
  const cssFlatten = require(path.join(PRISM_ROOT, 'src', 'compiler', 'css-flatten.cjs'));
  const flatStyle = cssPack.minifyCss(cssFlatten.flattenNestedCss(cssPack.minifyCss(styleText)));
  const buckets = cssPack.splitCssIntoBuckets(flatStyle);
  const darkChatActiveBytes = ['core', 'viewSidebar', 'motionFull'].reduce(
    (sum, k) => sum + Buffer.byteLength(buckets[k] || '', 'utf8'),
    0
  );
  report.styleCssLines = styleLines;
  report.darkChatActiveBytes = darkChatActiveBytes;
  if (darkChatActiveBytes >= DARK_ACTIVE_CSS_LIMIT) {
    errors.push(`style.css darkChatActiveBytes (${darkChatActiveBytes} B) >= ${DARK_ACTIVE_CSS_LIMIT} B`);
  }

  // 5) Dark Ch1 compile check (0 light leak) & all 10 locales < 450,000 B
  const cdp = require(path.join(PRISM_ROOT, 'cdp.js'));
  const darkExpr = cdp.buildInjectExpression(
    { ...cdp.DEFAULT_CONFIG, themeOverride: 'dark', palette: 'obsidian' },
    { noDiskCache: true }
  );
  if (darkExpr.includes('[data-ag-cs-theme="light"]')) {
    errors.push('Dark obsidian compiled Ch1 payload leaked literal [data-ag-cs-theme="light"]');
  }
  let maxCh1Bytes = 0;
  let maxCh1Locale = '';
  for (const locale of TARGET_LOCALES) {
    const expr = cdp.buildInjectExpression({ ...cdp.DEFAULT_CONFIG, language: locale }, { noDiskCache: true });
    const bytes = Buffer.byteLength(expr, 'utf8');
    if (bytes > maxCh1Bytes) {
      maxCh1Bytes = bytes;
      maxCh1Locale = locale;
    }
    if (bytes >= CH1_HARD_LIMIT) {
      errors.push(`Ch1 [${locale}] payload ${bytes} B >= hard limit ${CH1_HARD_LIMIT} B`);
    }
  }
  report.maxCh1Bytes = maxCh1Bytes;
  report.maxCh1Locale = maxCh1Locale;

  // 6) swiss-safe-fallback.js consumed variable alignment
  const fallbackSrc = fs.readFileSync(PATHS.safeFallbackJs, 'utf8');
  const consumedVars = [...new Set([...fallbackSrc.matchAll(/var\(\s*(--(?:p|s|c)-[a-z0-9-]+)/g)].map((m) => m[1]))].sort();
  if (consumedVars.length === 0) {
    errors.push('Failed to detect consumed --p/--s/--c variables in swiss-safe-fallback.js');
  }
  const missingFallbackVars = consumedVars.filter((v) => !minifiedCss.includes(`${v}:`));
  if (missingFallbackVars.length > 0) {
    errors.push(`SWISS_TOKENS_CSS missing variable(s) consumed by swiss-safe-fallback.js: ${missingFallbackVars.join(', ')}`);
  }
  report.safeFallbackVars = consumedVars;

  return { ok: errors.length === 0, errors, report, contrast };
}

function main() {
  const args = new Set(process.argv.slice(2));
  const isValidate = args.has('--validate');
  const isWrite = args.has('--write') || !isValidate;

  if (isWrite) {
    const res = writeTokenArtifacts();
    console.log(
      `[build-tokens] wrote assets/swiss-tokens.css (${res.tokensCssBytes} B) & ` +
        `packages/prism-swiss/src/runtime/swiss-tokens.js (${res.runtimeJsBytes} B) ` +
        `| minCss=${res.minifiedCssBytes} B | hash=${res.hash} | wcagChecks=${res.contrastChecks}`
    );
  }
  if (isValidate) {
    const res = validateTokenArtifacts();
    if (!res.ok) {
      console.error('[build-tokens] VALIDATION FAILED:');
      for (const err of res.errors) console.error(`  - ${err}`);
      process.exit(1);
    }
    const r = res.report;
    console.log(
      `[build-tokens] VALIDATION PASS | tokens=${r.indexedTokens} | wcag=${r.contrastChecks}/pass | ` +
        `minCss=${r.minifiedCssBytes} B | runtime=${r.runtimeJsLines} lines/${r.runtimeJsBytes} B | ` +
        `style.css=${r.styleCssLines} lines (darkActive=${r.darkChatActiveBytes}/${DARK_ACTIVE_CSS_LIMIT} B) | ` +
        `Ch1 max=${r.maxCh1Bytes}/${CH1_HARD_LIMIT} B (${r.maxCh1Locale}) | fallbackVars=${r.safeFallbackVars.length}/${r.safeFallbackVars.length}`
    );
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main();
}
