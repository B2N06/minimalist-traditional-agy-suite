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
import { redactSecrets } from './hooks/session-handoff-detect.mjs';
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

function assertNoSymlinkChain(absPath, fsApi = fs) {
  const abs = path.resolve(absPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    let st;
    try { st = fsApi.lstatSync(cur); } catch (e) { if (e?.code === 'ENOENT') return; throw e; }
    if (st.isSymbolicLink()) throw new Error('workspace_symlink_rejected');
  }
}

function canonicalRealDir(p, fsApi = fs) {
  try { return fsApi.realpathSync(path.resolve(p)); } catch { return path.resolve(p); }
}

function resolveAllowedWorkspace(requestedPath, ctx = {}) {
  const fsApi = ctx.fs || fs;
  const fallbackWs = canonicalRealDir(ctx.defaultWorkspace || process.cwd(), fsApi);
  if (!requestedPath || typeof requestedPath !== 'string' || !requestedPath.trim()) return fallbackWs;
  const trimmed = requestedPath.trim();
  if (/[\0\r\n]/.test(trimmed) || /^[\\/]{2}/.test(trimmed) || /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(trimmed) || !path.isAbsolute(trimmed)) {
    throw new Error('invalid_workspace_path');
  }
  const abs = path.resolve(trimmed);
  assertNoSymlinkChain(abs, fsApi);
  const realAbs = canonicalRealDir(abs, fsApi);
  const allowedRoots = [fallbackWs];
  if (Array.isArray(ctx.allowedWorkspaces)) {
    for (const w of ctx.allowedWorkspaces) {
      if (typeof w === 'string' && w.trim()) allowedRoots.push(canonicalRealDir(w.trim(), fsApi));
    }
  } else {
    for (const p of loadRegisteredProjects(ctx.allocatorOpts || {})) {
      if (p.folderPath) allowedRoots.push(canonicalRealDir(p.folderPath, fsApi));
    }
  }
  if (!allowedRoots.some((root) => isInsideDir(root, realAbs))) {
    throw new Error('workspace_outside_allowed_projects');
  }
  return realAbs;
}

const GFLOW_DIRECT_WIRE_PY = [
  'import asyncio, json, os, sys, urllib.request',
  'def _emit(o):',
  '    sys.stdout.write(json.dumps(o, ensure_ascii=True) + "\\n")',
  '    sys.stdout.flush()',
  'try:',
  '    from gflow_cli import profile_store',
  '    from http.cookiejar import CookieJar, DefaultCookiePolicy',
  '    import httpx',
  '    from gflow_cli.api import flow_wire',
  '    from gflow_cli.api.dto import CreditsInfo',
  '    from gflow_cli.api.transports.batchexecute import parse_frames',
  '    from gflow_cli.auth.cookies import CookieStoreUnreadable, read_cookies_for',
  '    from gflow_cli.config import get_settings',
  'except Exception:',
  '    _emit({"ok": False, "status": "missing", "reason": "gflow_not_found", "credits": None})',
  '    raise SystemExit(0)',
  'async def _run():',
  '    profiles = profile_store.list_profiles()',
  '    default_name = profile_store.get_default_profile() or "default"',
  '    meta = next((p for p in profiles if p.name == default_name), None)',
  '    if meta is None and profiles:',
  '        meta = next((p for p in profiles if p.is_default), profiles[0])',
  '    if meta is None or not bool(getattr(meta, "cookies_present", False)):',
  '        _emit({"ok": False, "status": "unauthenticated", "reason": "no_profile_cookies", "profile": meta.name if meta else default_name, "credits": None})',
  '        return',
  '    settings = get_settings()',
  '    profile_dir = meta.profile_dir',
  '    def _norm_proxy(p):',
  '        if not p or not isinstance(p, str): return None',
  '        p = p.strip()',
  '        return None if not p else (p if "://" in p else "http://" + p)',
  '    def _resolve_proxy():',
  '        if getattr(settings, "browser_proxy", None): return _norm_proxy(settings.browser_proxy)',
  '        p = urllib.request.getproxies() or {}',
  '        for k in ("https", "all", "http"):',
  '            if p.get(k): return _norm_proxy(p[k])',
  '        if sys.platform == "win32" and hasattr(urllib.request, "getproxies_registry"):',
  '            r = urllib.request.getproxies_registry() or {}',
  '            for k in ("https", "all", "http"):',
  '                if r.get(k): return _norm_proxy(r[k])',
  '        return None',
  '    async def _wire_with_proxy():',
  '        ua = flow_wire.user_agent(profile_dir)',
  '        if not ua:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.NO_CHROME_VERSION)',
  '        try:',
  '            cookies = read_cookies_for(profile_dir)',
  '        except CookieStoreUnreadable:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.STORE_UNREADABLE) from None',
  '        if not cookies:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.STORE_UNREADABLE)',
  '        headers = {"user-agent": ua, "accept-language": "en-US,en;q=0.9", "cookie": "; ".join(f"{n}={v}" for n, v in cookies)}',
  '        try:',
  '            total_sec = max(2.0, min(60.0, float(os.environ.get("AG_FLOW_TIMEOUT_SEC", "18") or "18")))',
  '        except ValueError:',
  '            total_sec = 18.0',
  '        req_sec = max(1.5, total_sec - 2.0)',
  '        try:',
  '            async with asyncio.timeout(total_sec):',
  '                async with httpx.AsyncClient(follow_redirects=False, trust_env=True, proxy=_resolve_proxy(), timeout=httpx.Timeout(req_sec, connect=min(6.0, req_sec)), cookies=CookieJar(policy=DefaultCookiePolicy(allowed_domains=[]))) as client:',
  '                    tokens = await flow_wire.shell_tokens(client, profile_dir, headers, "nzlxg")',
  '                    req = flow_wire.build_rpc_request("nzlxg", tokens, headers)',
  '                    resp = await client.send(req)',
  '        except (httpx.RequestError, TimeoutError, ValueError, ImportError):',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.NETWORK) from None',
  '        if 300 <= resp.status_code < 400: raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.REDIRECT)',
  '        if resp.status_code == 400: raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.HTTP_400)',
  '        if resp.status_code == 401: raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.HTTP_401)',
  '        if resp.status_code == 429: raise RuntimeError("rate_limited")',
  '        if resp.status_code == 503: raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.NETWORK)',
  '        if resp.status_code != 200: raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.HTTP_ERROR)',
  '        frames = [p for rid, p in parse_frames(resp.text) if rid == "nzlxg"]',
  '        try:',
  '            return CreditsInfo.from_nzlxg(frames[0] if frames else None)',
  '        except ValueError:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.UNPARSEABLE) from None',
  '    try:',
  '        try:',
  '            info = await flow_wire.read_credits(profile_dir, settings=settings)',
  '        except flow_wire.WireReadUnavailable as exc:',
  '            if exc.reason == flow_wire.WireFallbackReason.PROXY_CONFIGURED:',
  '                info = await _wire_with_proxy()',
  '            else:',
  '                raise',
  '        _emit({"ok": True, "status": "ok", "reason": "gflow_wire_ok", "profile": meta.name, "credits": int(info.credits), "sku": info.sku or info.user_paygate_tier or info.service_tier or None})',
  '    except flow_wire.WireReadUnavailable as exc:',
  '        st = "unauthenticated" if exc.reason in flow_wire.AUTH_REASONS else "unavailable"',
  '        _emit({"ok": False, "status": st, "reason": str(exc.reason.value), "profile": meta.name, "credits": None})',
  '    except Exception as exc:',
  '        ename = type(exc).__name__',
  '        r = "rate_limited" if (ename == "RateLimitError" or str(exc) == "rate_limited") else "network" if ename == "NetworkError" else "wire_error"',
  '        _emit({"ok": False, "status": "unavailable", "reason": r, "profile": meta.name, "credits": None})',
  'asyncio.run(_run())',
].join('\n');

export function resolveSiblingPythonForGflow(gflowBin, fsApi = fs) {
  const fromEnv = process.env.GFLOW_PYTHON_PATH;
  if (fromEnv && fsApi.existsSync(fromEnv)) return fromEnv;
  if (!gflowBin) return null;
  const exeName = process.platform === 'win32' ? 'python.exe' : 'python3';
  const cand = path.join(path.dirname(gflowBin), exeName);
  return fsApi.existsSync(cand) ? cand : null;
}

export function parseGflowJsonOutput(rawText) {
  const trimmed = String(rawText || '').trim();
  if (!trimmed) return null;
  try {
    const whole = JSON.parse(trimmed);
    if (whole && typeof whole === 'object' && !Array.isArray(whole)) return whole;
  } catch {}
  const lastBrace = trimmed.lastIndexOf('}');
  if (lastBrace > 0) {
    let idx = trimmed.indexOf('{');
    while (idx !== -1 && idx < lastBrace) {
      try {
        const cand = JSON.parse(trimmed.slice(idx, lastBrace + 1));
        if (cand && typeof cand === 'object' && !Array.isArray(cand)) return cand;
      } catch {}
      idx = trimmed.indexOf('{', idx + 1);
    }
  }
  const lines = trimmed.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].startsWith('{')) continue;
    try {
      const parsed = JSON.parse(lines[i]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {}
  }
  return null;
}

export function readLocalGflowCreditsWire(gflowBin, opts = {}) {
  const fsApi = opts.fs || fs;
  const spawnFn = typeof opts.spawn === 'function' ? opts.spawn : spawn;
  const timeoutMs = Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0 ? opts.timeoutMs : 20000;
  return new Promise((resolve) => {
    const pythonBin = opts.pythonPath !== undefined ? opts.pythonPath : resolveSiblingPythonForGflow(gflowBin, fsApi);
    const useDirectWire = Boolean(pythonBin && fsApi.existsSync(pythonBin));
    const hasGflowBin = Boolean(gflowBin && fsApi.existsSync(gflowBin));
    if (!useDirectWire && !hasGflowBin) {
      resolve({ ok: false, status: 'missing', reason: 'gflow_not_found', credits: null });
      return;
    }
    let settled = false;
    let timer = null;
    let out = '';
    const finish = (v) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(v);
    };
    let child;
    try {
      child = useDirectWire
        ? spawnFn(pythonBin, ['-'], {
            stdio: ['pipe', 'pipe', 'ignore'],
            windowsHide: true,
            env: {
              ...process.env,
              PYTHONIOENCODING: 'utf-8',
              PYTHONUTF8: '1',
              GFLOW_CLI_WIRE_READS: '1',
              AG_FLOW_TIMEOUT_SEC: String(Math.max(2, Math.floor((timeoutMs - 1000) / 1000))),
            },
          })
        : spawnFn(gflowBin, ['credits', 'user', '--json'], {
            stdio: ['ignore', 'pipe', 'ignore'],
            windowsHide: true,
            env: { ...process.env, GFLOW_CLI_WIRE_READS: '1' },
          });
    } catch {
      finish({ ok: false, status: 'unavailable', reason: 'spawn_failed', credits: null });
      return;
    }
    timer = setTimeout(() => {
      try { child.kill(); } catch {}
      try { child.stdin?.destroy?.(); } catch {}
      try { child.stdout?.destroy?.(); } catch {}
      finish({ ok: false, status: 'timeout', reason: 'gflow_credits_timeout', credits: null });
    }, timeoutMs);
    timer?.unref?.();
    child.stdout?.setEncoding?.('utf8');
    child.stdout?.on('data', (chunk) => {
      if (out.length < 16384) out += String(chunk);
    });
    child.on('error', () => finish({ ok: false, status: 'unavailable', reason: 'spawn_error', credits: null }));
    child.on('close', () => {
      const j = parseGflowJsonOutput(out);
      if (j) {
        const c = toStrictNum(j?.credits ?? j?.balance ?? j?.availableCredits);
        if (j?.ok === true && c !== null) {
          finish({ ok: true, status: 'ok', credits: c, sku: j?.sku || null, profile: j?.profile || null, reason: j?.reason || 'gflow_wire_ok' });
          return;
        }
        if (c !== null && j?.ok !== false) {
          finish({ ok: true, status: 'ok', credits: c, sku: j?.sku || null, profile: j?.profile || null, reason: 'gflow_cli_ok' });
          return;
        }
        if (j?.ok === false && typeof j?.status === 'string') {
          finish({ ok: false, status: j.status, reason: String(j.reason || 'unavailable'), profile: j.profile || null, credits: null });
          return;
        }
      }
      finish({ ok: false, status: 'unauthenticated', reason: 'no_profile_cookies_or_non_json', credits: null });
    });
    if (useDirectWire) {
      try {
        child.stdin?.on('error', () => {});
        child.stdin?.end(GFLOW_DIRECT_WIRE_PY, 'utf8');
      } catch {
        try { child.kill(); } catch {}
        finish({ ok: false, status: 'unavailable', reason: 'stdin_failed', credits: null });
      }
    }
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
      additionalProperties: false,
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
        availableCredits: { type: 'number' },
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
    let lockApplied;
    if (act === 'lock') {
      if (typeof safeArgs.projectId !== 'string' || !safeArgs.projectId.trim()) {
        throw new Error('missing_project_id');
      }
      const pid = safeArgs.projectId.trim();
      if (FORBIDDEN_KEYS.has(pid)) throw new Error('invalid_project_id');
      const SAFE_PLUGIN_RE = /^[A-Za-z0-9._-]{1,128}$/;
      const cleanList = (arr) => Array.isArray(arr)
        ? arr.filter((x) => typeof x === 'string' && SAFE_PLUGIN_RE.test(x.trim()) && !FORBIDDEN_KEYS.has(x.trim())).map((x) => x.trim())
        : [];
      lockApplied = safeArgs.dryRun !== true;
      if (lockApplied) {
        const locks = loadAllocatorLocks(unifiedStateDir, allocOpts.fs);
        locks.projects = locks.projects || Object.create(null);
        locks.projects[pid] = {
          pin: cleanList(safeArgs.pin),
          exclude: cleanList(safeArgs.exclude),
        };
        saveAllocatorLocks(unifiedStateDir, locks, allocOpts.fs);
      }
    }
    const dryRun = act === 'apply' ? safeArgs.dryRun !== false : true;
    const alloc = dryRun
      ? { ok: true, mode: 'dry-run', applied: false, plan: planLibraryAllocation({ ...allocOpts, force: Boolean(safeArgs.force) }) }
      : applyLibraryAllocation({ ...allocOpts, dryRun: false, force: Boolean(safeArgs.force) });
    const hygiene = { ok: true, mode: 'dry-run', scan: scanOrphanIndexedDbCaches(ctx.hygieneOpts || {}) };
    const payload = { ok: alloc.ok, mode: alloc.mode, ...(lockApplied !== undefined ? { lockApplied } : {}), allocator: alloc, hygiene };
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
    const qOpts = ctx.quotaOpts || createDefaultQuotaOpts();
    const res = await readUnifiedQuotaSnapshot(qOpts);
    if (!qOpts.userStatus && !qOpts.quotaSummary && res?.geminiQuota) {
      res.geminiQuota = { ...res.geminiQuota, status: 'unconnected' };
    }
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
        availableCredits: safeArgs.availableCredits,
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
    if (op === 'followup') {
      if (typeof safeArgs.assetId !== 'string' || !safeArgs.assetId.trim()) {
        throw new Error('missing_asset_id');
      }
      const found = listed.assets.find((a) => a.id === safeArgs.assetId.trim());
      const actRes = buildAssetFollowupAction(found, safeArgs.followupAction);
      return {
        structuredContent: { ...actRes, workspacePath: listed.workspacePath, assets: listed.assets },
        text: JSON.stringify(actRes, null, 2),
      };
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
    return { jsonrpc: '2.0', id, error: { code: -32000, message: redactSecrets(String(err?.message || err)) } };
  }
}

function writeOutSafe(obj) {
  try {
    process.stdout.write(JSON.stringify(obj) + '\n');
  } catch {}
}

const FAST_CONCURRENT_METHODS = new Set(['initialize', 'ping', 'tools/list', 'resources/list', 'resources/read']);

function startStdioServer() {
  process.stdout.on('error', () => {});
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  let chain = Promise.resolve();
  let inflightFast = new Set();

  const dispatchParsed = async (parsed) => {
    try {
      const resp = await handleJsonRpcMessage(parsed);
      if (resp) writeOutSafe(resp);
    } catch (err) {
      if (parsed && parsed.id !== undefined) {
        writeOutSafe({ jsonrpc: '2.0', id: parsed.id, error: { code: -32603, message: redactSecrets(String(err?.message || err)) } });
      }
    }
  };

  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    let parsed;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      writeOutSafe({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
      return;
    }
    if (parsed && typeof parsed.method === 'string' && FAST_CONCURRENT_METHODS.has(parsed.method)) {
      const p = dispatchParsed(parsed).finally(() => inflightFast.delete(p));
      inflightFast.add(p);
      return;
    }
    chain = chain.then(() => dispatchParsed(parsed)).catch(() => {});
  });

  rl.on('close', () => {
    Promise.allSettled([chain, ...inflightFast]).finally(() => {
      process.exitCode = 0;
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
