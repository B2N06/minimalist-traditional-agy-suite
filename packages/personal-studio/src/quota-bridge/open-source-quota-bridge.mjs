// Minimalist Traditional-Color agy suite — Phase 3 Open-Source GitHub Quota & Flow Credits Bridge.
// Integrates schemas & runtimes from verified GitHub OSS repos:
//   - ffroliva/gflow-cli (MIT) — Google Flow CLI / MCP & zero-browser flow_wire credits
//   - n2ns/antigravity-panel (Apache-2.0) — Antigravity GetUserStatus / RetrieveUserQuotaSummary quota & Prompt/Flow credits model
//   - elviscjn-cjn/antigravity-context-viewer (MIT) — Antigravity context & multi-window quota ledger compatibility
//   - RMvdesi/obsidian-prism (GPL-3.0) — local prism-swiss telemetry snapshot reader
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const OPEN_SOURCE_QUOTA_CATALOG = Object.freeze([
  {
    id: 'ffroliva/gflow-cli',
    url: 'https://github.com/ffroliva/gflow-cli',
    license: 'MIT',
    role: 'Google Flow credits wire reader + Veo 3.1/Omni/Nano Banana MCP server',
    localDefaultBin: 'D:\\视频\\.venv\\Scripts\\gflow.exe',
  },
  {
    id: 'n2ns/antigravity-panel',
    url: 'https://github.com/n2ns/antigravity-panel',
    license: 'Apache-2.0',
    role: 'Antigravity LanguageServer GetUserStatus / RetrieveUserQuotaSummary quota & Google One AI Prompt/Flow credits schema',
    installRef: 'Open VSX: n2ns.antigravity-panel',
  },
  {
    id: 'elviscjn-cjn/antigravity-context-viewer',
    url: 'https://github.com/elviscjn-cjn/antigravity-context-viewer',
    license: 'MIT',
    role: 'Antigravity context meter, 5h/7d shared pool runway & ledger compatibility',
    installRef: 'GitHub Releases: elviscjn-cjn/antigravity-context-viewer',
  },
  {
    id: 'yuhuan-dev/antigravity-usage-monitor',
    url: 'https://github.com/yuhuan-dev/antigravity-usage-monitor',
    license: 'GPL-3.0',
    role: 'Optional standalone TPS/TTFT/token/subagent telemetry dashboard',
    installRef: 'GitHub: yuhuan-dev/antigravity-usage-monitor',
  },
  {
    id: 'RMvdesi/obsidian-prism',
    url: 'https://github.com/RMvdesi/obsidian-prism',
    license: 'GPL-3.0-only',
    role: 'Embedded local CDP telemetry & Swiss UI runtime base (packages/prism-swiss)',
    installRef: 'Local bundled package: packages/prism-swiss',
  },
]);

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

function toFiniteNum(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Normalizes Antigravity LanguageServer GetUserStatus + RetrieveUserQuotaSummary payloads
 * according to the open-source n2ns/antigravity-panel (Apache-2.0) QUOTA_DATA_MODEL.
 */
export function normalizeAntigravityPanelStatus(rawUserStatus = null, rawQuotaSummary = null) {
  const us = rawUserStatus?.userStatus || rawUserStatus || {};
  const plan = us?.planStatus || us?.plan || {};

  const promptCredits = {
    available: toFiniteNum(plan.availablePromptCredits ?? us.availablePromptCredits),
    monthly: toFiniteNum(plan.monthlyPromptCredits ?? us.monthlyPromptCredits),
  };
  const flowCredits = {
    available: toFiniteNum(plan.availableFlowCredits ?? us.availableFlowCredits ?? plan.availableCredits),
    monthly: toFiniteNum(plan.monthlyFlowCredits ?? us.monthlyFlowCredits),
  };

  // 1. Parse model rows (skip disabled models without quotaInfo)
  const rawModels =
    us?.cascadeModelConfigData?.clientModelConfigs ||
    us?.modelConfigs ||
    rawUserStatus?.clientModelConfigs ||
    [];
  const models = [];
  for (const row of Array.isArray(rawModels) ? rawModels : []) {
    if (!row || row.disabled === true) continue;
    const qi = row.quotaInfo || row.quota || null;
    const frac = toFiniteNum(qi?.remainingFraction ?? row.remainingFraction);
    if (frac === null) continue;
    models.push({
      label: String(row.label || row.name || row.modelOrAlias?.model || 'unknown'),
      modelId: String(row.modelOrAlias?.model || row.modelId || row.id || ''),
      remainingFraction: clamp01(frac),
      remainingPercent: Math.round(clamp01(frac) * 100),
      resetTime: qi?.resetTime || qi?.resetAt || null,
    });
  }

  // 2. Parse RetrieveUserQuotaSummary buckets (gemini-5h, gemini-weekly, 3p-5h, 3p-weekly)
  const pools = {};
  const groups = Array.isArray(rawQuotaSummary?.groups)
    ? rawQuotaSummary.groups
    : Array.isArray(us?.groups)
      ? us.groups
      : [];
  for (const g of groups) {
    const buckets = Array.isArray(g?.buckets) ? g.buckets : [];
    for (const b of buckets) {
      if (!b || b.remainingAmount !== undefined && b.remainingFraction === undefined) continue;
      const frac = b.remainingFraction === undefined ? 0 : toFiniteNum(b.remainingFraction);
      if (frac === null) continue;
      const key = String(b.bucketId || `${g.id || 'pool'}-${b.window || '5h'}`);
      pools[key] = {
        bucketId: key,
        window: String(b.window || (key.includes('weekly') ? 'weekly' : '5h')),
        remainingFraction: clamp01(frac),
        remainingPercent: Math.round(clamp01(frac) * 100),
        resetTime: b.resetTime || b.resetAt || null,
      };
    }
    // Also support obsidian-prism / context-viewer normalized group.windows shape
    if (g?.windows && typeof g.windows === 'object') {
      for (const winKey of ['5h', 'weekly']) {
        const w = g.windows[winKey];
        if (!w || w.disabled || w.available === false) continue;
        const frac = toFiniteNum(w.remaining ?? w.remainingFraction);
        if (frac === null) continue;
        const key = String(w.id || `${g.id || 'pool'}-${winKey}`);
        pools[key] = {
          bucketId: key,
          window: winKey,
          remainingFraction: clamp01(frac),
          remainingPercent: Math.round(clamp01(frac) * 100),
          resetTime: w.resetAt || w.resetTime || null,
        };
      }
    }
  }

  return {
    schema: 'n2ns/antigravity-panel@v1',
    tier: String(plan?.planInfo?.planName || plan?.tier || us?.tier || 'unknown'),
    promptCredits,
    flowCredits,
    pools,
    models,
  };
}

export function detectInstalledOpenSourceTools(opts = {}) {
  const fsApi = opts.fs || fs;
  const homeDir = opts.homeDir || os.homedir();
  const gflowBin = opts.gflowBin || process.env.GFLOW_BIN_PATH || 'D:\\视频\\.venv\\Scripts\\gflow.exe';
  const prismDir = opts.prismDir || path.join(homeDir, '.gemini', 'config', 'plugins', 'obsidian-prism');
  const extDirs = [
    path.join(homeDir, '.antigravity', 'extensions'),
    path.join(homeDir, '.vscode', 'extensions'),
  ];
  const detectedExtensions = [];
  for (const dir of extDirs) {
    try {
      if (!fsApi.existsSync(dir)) continue;
      for (const ent of fsApi.readdirSync(dir, { withFileTypes: true })) {
        if (!ent.isDirectory()) continue;
        if (/antigravity-panel|antigravity-context-viewer|antigravity-usage-monitor/i.test(ent.name)) {
          detectedExtensions.push({ name: ent.name, path: path.join(dir, ent.name) });
        }
      }
    } catch {}
  }

  return {
    gflowCli: { installed: Boolean(gflowBin && fsApi.existsSync(gflowBin)), binPath: gflowBin },
    prismSwiss: { installed: Boolean(prismDir && fsApi.existsSync(prismDir)), dirPath: prismDir },
    githubExtensions: detectedExtensions,
  };
}

export async function readUnifiedQuotaSnapshot(opts = {}) {
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const tools = detectInstalledOpenSourceTools(opts);
  const panelNorm = normalizeAntigravityPanelStatus(opts.userStatus || null, opts.quotaSummary || null);

  let flowSnap = opts.flowSnapshot || null;
  if (!flowSnap && typeof opts.readGflowCredits === 'function') {
    try {
      flowSnap = await opts.readGflowCredits();
    } catch (err) {
      flowSnap = { ok: false, status: 'error', reason: err.message, credits: null };
    }
  }

  // Merge: prefer direct ffroliva/gflow-cli wire credits when authenticated; otherwise fall back to n2ns/antigravity-panel planStatus.availableFlowCredits
  let effectiveFlow = {
    source: 'none',
    status: flowSnap?.status || 'unavailable',
    credits: toFiniteNum(flowSnap?.credits),
    sku: flowSnap?.sku || null,
    reason: flowSnap?.reason || 'not_configured',
  };
  if (flowSnap?.ok && effectiveFlow.credits !== null) {
    effectiveFlow = {
      source: 'ffroliva/gflow-cli',
      status: 'ok',
      credits: effectiveFlow.credits,
      sku: flowSnap.sku || null,
      reason: 'gflow_wire_ok',
    };
  } else if (panelNorm.flowCredits.available !== null) {
    effectiveFlow = {
      source: 'n2ns/antigravity-panel-schema',
      status: 'ok',
      credits: panelNorm.flowCredits.available,
      monthly: panelNorm.flowCredits.monthly,
      sku: panelNorm.tier,
      reason: 'plan_status_fallback',
    };
  }

  return {
    ok: true,
    sampledAt: nowMs,
    sources: OPEN_SOURCE_QUOTA_CATALOG,
    installed: tools,
    geminiQuota: {
      tier: panelNorm.tier,
      promptCredits: panelNorm.promptCredits,
      pools: panelNorm.pools,
      models: panelNorm.models,
    },
    flowCredits: effectiveFlow,
  };
}
