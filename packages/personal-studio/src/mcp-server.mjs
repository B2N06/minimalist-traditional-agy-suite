#!/usr/bin/env node
// Minimalist Traditional-Color agy suite — Personal Studio Zero-Dep Stdio MCP Server (JSON-RPC 2.0 + MCP Apps ui://).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

import { cleanOrphanIndexedDbCaches, scanOrphanIndexedDbCaches } from './allocator/cache-hygiene.mjs';
import {
  applyLibraryAllocation,
  loadAllocatorLocks,
  planLibraryAllocation,
  rollbackLibraryAllocation,
  saveAllocatorLocks,
} from './allocator/library-allocator.mjs';
import { loadRegisteredProjects } from './allocator/project-classifier.mjs';
import { launchGeminiSplitScreen, recordGeminiReturnReply } from './gemini-bridge/desktop-bridge.mjs';
import { enhancePromptWithGuide } from './gemini-bridge/web-prompt-guide.mjs';
import { buildAssetFollowupAction, listVaultAssets, recordVaultAsset } from './media-vault/asset-vault.mjs';
import { routeMediaRequest } from './media-vault/media-router.mjs';
import { readUnifiedQuotaSnapshot } from './quota-bridge/open-source-quota-bridge.mjs';
import { resolveStampsForWorkspace } from './stamps/project-stamps.mjs';

const PKG_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_STATE_DIR = path.join(os.homedir(), '.gemini', 'config', 'plugins', 'personal-studio', 'state');
const UI_ALLOCATOR_URI = 'ui://personal-studio/allocator-matrix.html';
const UI_VAULT_URI = 'ui://personal-studio/asset-vault.html';
const MCP_APP_MIME = 'text/html;profile=mcp-app';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function normPathCmp(p) {
  const abs = path.resolve(p);
  return process.platform === 'win32' ? abs.toLowerCase() : abs;
}

function isInsideDir(rootDir, targetDir) {
  const r = normPathCmp(rootDir);
  const t = normPathCmp(targetDir);
  return t === r || t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}

function toStrictNum(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function resolveAllowedWorkspace(requestedPath, ctx = {}) {
  const fallbackWs = path.resolve(ctx.defaultWorkspace || process.cwd());
  if (!requestedPath || typeof requestedPath !== 'string' || !requestedPath.trim()) return fallbackWs;
  const trimmed = requestedPath.trim();
  if (/[\0\r\n]/.test(trimmed) || /^[\\/]{2}/.test(trimmed) || !path.isAbsolute(trimmed)) {
    throw new Error('invalid_workspace_path');
  }
  const abs = path.resolve(trimmed);
  const allowedRoots = [fallbackWs];
  if (Array.isArray(ctx.allowedWorkspaces)) {
    for (const w of ctx.allowedWorkspaces) {
      if (typeof w === 'string' && w.trim()) allowedRoots.push(path.resolve(w.trim()));
    }
  } else {
    for (const p of loadRegisteredProjects(ctx.allocatorOpts || {})) {
      if (p.folderPath) allowedRoots.push(path.resolve(p.folderPath));
    }
  }
  if (!allowedRoots.some((root) => isInsideDir(root, abs))) {
    throw new Error('workspace_outside_allowed_projects');
  }
  return abs;
}

function readLocalGflowCreditsWire(gflowBin) {
  return new Promise((resolve) => {
    if (!gflowBin || !fs.existsSync(gflowBin)) {
      resolve({ ok: false, status: 'missing', reason: 'gflow_not_found', credits: null });
      return;
    }
    let settled = false;
    let out = '';
    const finish = (v) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(v);
    };
    let child;
    try {
      child = spawn(gflowBin, ['credits', '--json'], {
        stdio: ['ignore', 'pipe', 'ignore'],
        windowsHide: true,
        env: { ...process.env, GFLOW_CLI_WIRE_READS: '1' },
      });
    } catch {
      finish({ ok: false, status: 'unavailable', reason: 'spawn_failed', credits: null });
      return;
    }
    const timer = setTimeout(() => {
      try { child.kill(); } catch {}
      finish({ ok: false, status: 'timeout', reason: 'gflow_credits_timeout', credits: null });
    }, 3500);
    timer?.unref?.();
    child.stdout?.on('data', (chunk) => {
      if (out.length < 16384) out += String(chunk);
    });
    child.on('error', () => finish({ ok: false, status: 'unavailable', reason: 'spawn_error', credits: null }));
    child.on('close', () => {
      try {
        const j = JSON.parse(out.trim());
        const c = toStrictNum(j?.credits ?? j?.balance ?? j?.availableCredits);
        if (c !== null) {
          finish({ ok: true, status: 'ok', credits: c, sku: j?.sku || null, reason: 'gflow_cli_ok' });
          return;
        }
      } catch {}
      finish({ ok: false, status: 'unauthenticated', reason: 'no_profile_cookies_or_non_json', credits: null });
    });
  });
}

function createDefaultQuotaOpts() {
  const gflowBin = process.env.GFLOW_BIN_PATH || 'D:\\视频\\.venv\\Scripts\\gflow.exe';
  return {
    gflowBin,
    readGflowCredits: () => readLocalGflowCreditsWire(gflowBin),
  };
}

export const STUDIO_RESOURCES = Object.freeze([
  {
    uri: UI_ALLOCATOR_URI,
    name: 'Swiss Plugin Allocation Matrix & Cache Hygiene',
    description: 'Interactive Swiss-grid matrix for 3-day central library plugin mounts and orphan IndexedDB cache cleanup.',
    mimeType: MCP_APP_MIME,
    filePath: path.join(PKG_ROOT, 'ui', 'allocator-matrix.html'),
    _meta: { ui: { prefersBorder: false } },
  },
  {
    uri: UI_VAULT_URI,
    name: 'Creative Asset Provenance Vault',
    description: 'Swiss-grid asset vault displaying .meta.json provenance for image/video/PPT/music generations.',
    mimeType: MCP_APP_MIME,
    filePath: path.join(PKG_ROOT, 'ui', 'asset-vault.html'),
    _meta: { ui: { prefersBorder: false } },
  },
]);

export const STUDIO_TOOLS = Object.freeze([
  {
    name: 'personal_studio_allocator_matrix',
    title: '插件分配矩阵',
    description: 'Plan, inspect, apply (with backup snapshot), or rollback 3-day zero-copy central library plugin mounts and IndexedDB hygiene.',
    inputSchema: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['plan', 'apply', 'rollback', 'lock'], default: 'plan' },
        dryRun: { type: 'boolean', default: true },
        force: { type: 'boolean', default: false },
        projectId: { type: 'string' },
        pin: { type: 'array', items: { type: 'string' } },
        exclude: { type: 'array', items: { type: 'string' } },
      },
    },
    _meta: {
      ui: { resourceUri: UI_ALLOCATOR_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: '插件分配矩阵' },
          { type: 'global', title: '插件分配矩阵' },
        ],
      },
    },
  },
  {
    name: 'personal_studio_cache_hygiene',
    title: '孤儿缓存瘦身',
    description: 'Scan or safely quarantine orphan 127.0.0.1 IndexedDB ephemeral port caches (dryRun=true by default).',
    inputSchema: {
      type: 'object',
      properties: {
        dryRun: { type: 'boolean', default: true },
        minAgeHours: { type: 'number', default: 24 },
      },
    },
  },
  {
    name: 'personal_studio_project_stamps',
    title: '项目瑞士印章',
    description: 'Resolve 4 traditional-color Swiss stamp quick-prompts tailored to the active workspace archetype.',
    inputSchema: {
      type: 'object',
      properties: {
        workspacePath: { type: 'string' },
        projectName: { type: 'string' },
      },
    },
  },
  {
    name: 'personal_studio_quota_overview',
    title: '三源额度总览',
    description: 'Read unified Gemini 5h/weekly quota & Google Flow credits via open-source GitHub plugin adapters (ffroliva/gflow-cli + n2ns/antigravity-panel + obsidian-prism).',
    inputSchema: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'personal_studio_gemini_split',
    title: 'Gemini 分屏协同',
    description: 'Prepare side-by-side split-screen cua-driver handoff to local Gemini.exe (semi-auto default) or record a return reply.',
    inputSchema: {
      type: 'object',
      properties: {
        operation: { type: 'string', enum: ['launch', 'plan', 'record_reply'], default: 'plan' },
        draft: { type: 'string' },
        reply: { type: 'string' },
        autoSend: { type: 'boolean', default: false },
      },
    },
  },
  {
    name: 'personal_studio_prompt_guide',
    title: '提示词优化与导读',
    description: 'Optimize a user prompt and return a dual-column Swiss card (Optimized Prompt + Domain Concept Guide) reusing a single pinned Gemini Web session.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: { type: 'string' },
        projectName: { type: 'string' },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'personal_studio_route_media',
    title: '四类媒体双入口路由',
    description: 'Route image/video/PPT/music tasks between Google Flow (ffroliva/gflow-cli) and built-in capabilities with default ask-every-time selection and credit spend guards.',
    inputSchema: {
      type: 'object',
      properties: {
        mediaType: { type: 'string', enum: ['image', 'video', 'ppt', 'music'] },
        mode: { type: 'string', enum: ['ask', 'flow', 'builtin', 'hybrid'], default: 'ask' },
        prompt: { type: 'string' },
        maxCredits: { type: 'number' },
        noSpend: { type: 'boolean', default: false },
      },
      required: ['mediaType'],
    },
  },
  {
    name: 'personal_studio_asset_vault',
    title: '创作资产溯源匣',
    description: 'List, record (.meta.json), or trigger follow-up actions (reuse_prompt, flow_upscale, flow_i2v) for project media assets.',
    inputSchema: {
      type: 'object',
      properties: {
        operation: { type: 'string', enum: ['list', 'record', 'followup'], default: 'list' },
        workspacePath: { type: 'string' },
        mediaType: { type: 'string', enum: ['image', 'video', 'ppt', 'music'] },
        engine: { type: 'string' },
        model: { type: 'string' },
        prompt: { type: 'string' },
        creditsSpent: { type: 'number' },
        flowMediaId: { type: 'string' },
        sourceFilePath: { type: 'string' },
        assetId: { type: 'string' },
        followupAction: { type: 'string', enum: ['reuse_prompt', 'flow_upscale', 'flow_i2v'] },
      },
    },
    _meta: {
      ui: { resourceUri: UI_VAULT_URI },
      'com.google.antigravity/ui': {
        entrypoints: [
          { type: 'aux_pane', title: '创作资产溯源匣' },
          { type: 'global', title: '创作资产溯源匣' },
        ],
      },
    },
  },
]);

export async function dispatchToolCall(name, args = {}, ctx = {}) {
  const safeArgs = args && typeof args === 'object' ? args : {};
  const unifiedStateDir = ctx.allocatorOpts?.stateDir || ctx.stateDir || DEFAULT_STATE_DIR;

  if (name === 'personal_studio_allocator_matrix') {
    const allocOpts = { ...(ctx.allocatorOpts || {}), stateDir: unifiedStateDir };
    const act = safeArgs.action || 'plan';
    if (act === 'rollback') {
      const res = rollbackLibraryAllocation(allocOpts);
      return { structuredContent: res, text: JSON.stringify(res, null, 2) };
    }
    if (act === 'lock' && typeof safeArgs.projectId === 'string' && safeArgs.projectId.trim()) {
      const pid = safeArgs.projectId.trim();
      if (FORBIDDEN_KEYS.has(pid)) throw new Error('invalid_project_id');
      const locks = loadAllocatorLocks(unifiedStateDir);
      locks.projects = locks.projects || Object.create(null);
      locks.projects[pid] = {
        pin: Array.isArray(safeArgs.pin) ? safeArgs.pin.filter((x) => typeof x === 'string') : [],
        exclude: Array.isArray(safeArgs.exclude) ? safeArgs.exclude.filter((x) => typeof x === 'string') : [],
      };
      saveAllocatorLocks(unifiedStateDir, locks);
    }
    const dryRun = act === 'apply' ? safeArgs.dryRun !== false : true;
    const alloc = dryRun
      ? { ok: true, mode: 'dry-run', applied: false, plan: planLibraryAllocation({ ...allocOpts, force: Boolean(safeArgs.force) }) }
      : applyLibraryAllocation({ ...allocOpts, dryRun: false, force: Boolean(safeArgs.force) });
    const hygiene = { ok: true, mode: 'dry-run', scan: scanOrphanIndexedDbCaches(ctx.hygieneOpts || {}) };
    const payload = { ok: alloc.ok, mode: alloc.mode, allocator: alloc, hygiene };
    return {
      structuredContent: payload,
      text: `Allocator (${alloc.mode}): ${alloc.plan.summary.keptInGlobalCount} core kept, ${alloc.plan.summary.moveToLibraryCount} library offload, ${alloc.plan.summary.projectsScanned} projects; IndexedDB reclaimable: ${hygiene.scan.reclaimableCount} dirs (${hygiene.scan.reclaimableMB} MB).`,
    };
  }

  if (name === 'personal_studio_cache_hygiene') {
    const parsedHrs = toStrictNum(safeArgs.minAgeHours);
    const minAgeMs = parsedHrs !== null ? Math.max(0, parsedHrs) * 3600000 : undefined;
    const res = cleanOrphanIndexedDbCaches({ ...(ctx.hygieneOpts || {}), stateDir: unifiedStateDir, dryRun: safeArgs.dryRun !== false, minAgeMs });
    return { structuredContent: res, text: JSON.stringify(res, null, 2) };
  }

  if (name === 'personal_studio_project_stamps') {
    const ws = resolveAllowedWorkspace(safeArgs.workspacePath, ctx);
    const res = resolveStampsForWorkspace(ws, { projectName: safeArgs.projectName });
    return { structuredContent: res, text: JSON.stringify(res, null, 2) };
  }

  if (name === 'personal_studio_quota_overview') {
    const res = await readUnifiedQuotaSnapshot(ctx.quotaOpts || createDefaultQuotaOpts());
    return { structuredContent: res, text: JSON.stringify(res, null, 2) };
  }

  if (name === 'personal_studio_gemini_split') {
    const op = safeArgs.operation || 'plan';
    const gOpts = { stateDir: unifiedStateDir, ...(ctx.geminiOpts || {}) };
    if (op === 'record_reply') {
      const res = recordGeminiReturnReply(safeArgs.reply || '', gOpts);
      return { structuredContent: res, text: JSON.stringify(res, null, 2) };
    }
    const res = launchGeminiSplitScreen(
      { draft: safeArgs.draft || '', autoSend: safeArgs.autoSend === true, dryRun: op !== 'launch' },
      gOpts
    );
    return { structuredContent: res, text: JSON.stringify(res, null, 2) };
  }

  if (name === 'personal_studio_prompt_guide') {
    const res = await enhancePromptWithGuide(
      { prompt: safeArgs.prompt || '', projectName: safeArgs.projectName || '' },
      { stateDir: unifiedStateDir, ...(ctx.guideOpts || {}) }
    );
    return { structuredContent: res, text: JSON.stringify(res, null, 2) };
  }

  if (name === 'personal_studio_route_media') {
    const res = routeMediaRequest(
      {
        mediaType: safeArgs.mediaType,
        mode: safeArgs.mode,
        prompt: safeArgs.prompt,
        maxCredits: safeArgs.maxCredits,
        noSpend: safeArgs.noSpend,
      },
      ctx.mediaOpts || {}
    );
    return { structuredContent: res, text: JSON.stringify(res, null, 2) };
  }

  if (name === 'personal_studio_asset_vault') {
    const ws = resolveAllowedWorkspace(safeArgs.workspacePath, ctx);
    const op = safeArgs.operation || 'list';
    if (op === 'record') {
      // Explicit allowlisted fields only (blocks arbitrary id / untrusted extra properties)
      const res = recordVaultAsset(
        ws,
        {
          mediaType: safeArgs.mediaType,
          engine: safeArgs.engine,
          model: safeArgs.model,
          prompt: safeArgs.prompt,
          creditsSpent: safeArgs.creditsSpent,
          flowMediaId: safeArgs.flowMediaId,
          sourceFilePath: safeArgs.sourceFilePath,
        },
        ctx.vaultOpts || {}
      );
      return { structuredContent: res, text: JSON.stringify(res, null, 2) };
    }
    const listed = listVaultAssets(ws, { mediaType: safeArgs.mediaType, engine: safeArgs.engine }, ctx.vaultOpts || {});
    if (op === 'followup' && safeArgs.assetId) {
      const found = listed.assets.find((a) => a.id === safeArgs.assetId);
      const actRes = buildAssetFollowupAction(found, safeArgs.followupAction);
      return { structuredContent: { ...actRes, assets: listed.assets }, text: JSON.stringify(actRes, null, 2) };
    }
    return { structuredContent: listed, text: `Asset Vault (${listed.project}): ${listed.total} archived items.` };
  }

  throw new Error(`Unknown tool: ${name}`);
}

export async function handleJsonRpcMessage(msg, ctx = {}) {
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }
  const { id, method, params } = msg;
  if (typeof method !== 'string' || !method) {
    return id !== undefined ? { jsonrpc: '2.0', id, error: { code: -32600, message: 'Invalid Request' } } : null;
  }
  if (method === 'notifications/initialized' || id === undefined) return null;

  try {
    if (method === 'initialize') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          protocolVersion: params?.protocolVersion || '2025-03-26',
          capabilities: { tools: {}, resources: {} },
          serverInfo: { name: 'personal-studio', version: '0.2.0' },
        },
      };
    }
    if (method === 'ping') {
      return { jsonrpc: '2.0', id, result: {} };
    }
    if (method === 'tools/list') {
      return { jsonrpc: '2.0', id, result: { tools: STUDIO_TOOLS } };
    }
    if (method === 'resources/list') {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          resources: STUDIO_RESOURCES.map(({ uri, name, description, mimeType, _meta }) => ({
            uri,
            name,
            description,
            mimeType,
            _meta,
          })),
        },
      };
    }
    if (method === 'resources/read') {
      const resDef = STUDIO_RESOURCES.find((r) => r.uri === params?.uri);
      if (!resDef) throw new Error(`Resource not found: ${params?.uri}`);
      const html = fs.readFileSync(resDef.filePath, 'utf8');
      return {
        jsonrpc: '2.0',
        id,
        result: {
          contents: [{ uri: resDef.uri, mimeType: resDef.mimeType, text: html, _meta: resDef._meta }],
        },
      };
    }
    if (method === 'tools/call') {
      const out = await dispatchToolCall(params?.name, params?.arguments || {}, ctx);
      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: out.text }],
          structuredContent: out.structuredContent,
        },
      };
    }
    return { jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } };
  } catch (err) {
    return { jsonrpc: '2.0', id, error: { code: -32000, message: String(err?.message || err) } };
  }
}

function writeOutSafe(obj) {
  try {
    process.stdout.write(JSON.stringify(obj) + '\n');
  } catch {}
}

function startStdioServer() {
  process.stdout.on('error', () => {});
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let chain = Promise.resolve();
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    chain = chain.then(async () => {
      let parsed;
      try {
        parsed = JSON.parse(trimmed);
      } catch {
        writeOutSafe({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
        return;
      }
      const resp = await handleJsonRpcMessage(parsed);
      if (resp) writeOutSafe(resp);
    });
  });
}

function isMainEntry() {
  try {
    const arg1 = process.argv[1];
    if (!arg1) return false;
    return normPathCmp(arg1) === normPathCmp(fileURLToPath(import.meta.url));
  } catch {
    return false;
  }
}

if (isMainEntry()) {
  startStdioServer();
}
