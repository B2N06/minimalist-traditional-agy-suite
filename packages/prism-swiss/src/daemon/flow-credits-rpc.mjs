// Added 2026-12-14 (minimalist-traditional-agy-suite): zero-browser cached Google Flow credits wire RPC probe.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

export const FLOW_CREDITS_TTL_MS = 300_000;
export const FLOW_CREDITS_ERROR_TTL_MS = 30_000;
export const FLOW_CREDITS_MISSING_TTL_MS = 60_000;
export const FLOW_CREDITS_TIMEOUT_MS = 5_000;
export const DEFAULT_GFLOW_SRC_DIR = 'D:\\视频\\gflow-cli\\src';
export const DEFAULT_PYTHON_CANDIDATES = Object.freeze([
  'D:\\视频\\.venv\\Scripts\\python.exe',
  'D:\\视频\\gflow-cli\\.venv\\Scripts\\python.exe',
]);

const VALID_STATUSES = new Set(['ok', 'unauthenticated', 'missing', 'unavailable', 'warming']);
const SAFE_REASON_RE = /^[a-z0-9_:-]{1,48}$/i;
const SAFE_PROFILE_RE = /^[A-Za-z0-9._-]{1,64}$/;
const UNSAFE_TEXT_RE = /@|https?:\/\/|[;=\r\n\t]|bearer\b|snlm0e|\bsid=/i;

const READONLY_WIRE_PROBE_PY = [
  'import asyncio',
  'import json',
  'import os',
  'import sys',
  '',
  'def _emit(obj):',
  '    sys.stdout.write(json.dumps(obj, ensure_ascii=True) + "\\n")',
  '    sys.stdout.flush()',
  '',
  'src_dir = os.environ.get("AG_GFLOW_SRC_DIR", "").strip()',
  'if src_dir and os.path.isdir(src_dir) and src_dir not in sys.path:',
  '    sys.path.append(src_dir)',
  '',
  'try:',
  '    from gflow_cli import profile_store',
  'except Exception:',
  '    _emit({"ok": False, "status": "missing", "reason": "gflow_not_found", "profile": None, "authenticated": False, "credits": None, "sku": None})',
  '    raise SystemExit(0)',
  '',
  'async def _run():',
  '    profiles = profile_store.list_profiles()',
  '    default_name = profile_store.get_default_profile() or "default"',
  '    meta = next((p for p in profiles if p.name == default_name), None)',
  '    if meta is None and profiles:',
  '        meta = next((p for p in profiles if p.is_default), profiles[0])',
  '    if meta is None or not bool(getattr(meta, "cookies_present", False)):',
  '        _emit({',
  '            "ok": False,',
  '            "status": "unauthenticated",',
  '            "reason": "no_profile_cookies",',
  '            "profile": meta.name if meta is not None else default_name,',
  '            "authenticated": False,',
  '            "credits": None,',
  '            "sku": None,',
  '        })',
  '        return',
  '',
  '    try:',
  '        import urllib.request',
  '        from http.cookiejar import CookieJar, DefaultCookiePolicy',
  '        import httpx',
  '        from gflow_cli.api import flow_wire',
  '        from gflow_cli.api.dto import CreditsInfo',
  '        from gflow_cli.api.transports.batchexecute import parse_frames',
  '        from gflow_cli.auth.cookies import CookieStoreUnreadable, read_cookies_for',
  '        from gflow_cli.config import get_settings',
  '    except Exception:',
  '        _emit({"ok": False, "status": "missing", "reason": "gflow_not_found", "profile": meta.name, "authenticated": False, "credits": None, "sku": None})',
  '        return',
  '',
  '    settings = get_settings()',
  '    profile_dir = meta.profile_dir',
  '',
  '    def _normalize_proxy(p):',
  '        if not p or not isinstance(p, str):',
  '            return None',
  '        p = p.strip()',
  '        if not p:',
  '            return None',
  '        if "://" not in p:',
  '            return "http://" + p',
  '        return p',
  '',
  '    def _resolve_proxy():',
  '        if getattr(settings, "browser_proxy", None):',
  '            return _normalize_proxy(settings.browser_proxy)',
  '        proxies = urllib.request.getproxies() or {}',
  '        for k in ("https", "all", "http"):',
  '            if proxies.get(k):',
  '                return _normalize_proxy(proxies[k])',
  '        if sys.platform == "win32" and hasattr(urllib.request, "getproxies_registry"):',
  '            reg = urllib.request.getproxies_registry() or {}',
  '            for k in ("https", "all", "http"):',
  '                if reg.get(k):',
  '                    return _normalize_proxy(reg[k])',
  '        return None',
  '',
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
  '        headers = {',
  '            "user-agent": ua,',
  '            "accept-language": "en-US,en;q=0.9",',
  '            "cookie": "; ".join(f"{n}={v}" for n, v in cookies),',
  '        }',
  '        resolved_proxy = _resolve_proxy()',
  '        try:',
  '            total_sec = float(os.environ.get("AG_FLOW_TIMEOUT_SEC", "18") or "18")',
  '        except ValueError:',
  '            total_sec = 18.0',
  '        total_sec = max(2.0, min(60.0, total_sec))',
  '        req_sec = max(1.5, total_sec - 2.0)',
  '        async def _send_wire():',
  '            async with httpx.AsyncClient(',
  '                follow_redirects=False,',
  '                trust_env=True,',
  '                proxy=resolved_proxy,',
  '                timeout=httpx.Timeout(req_sec, connect=min(6.0, req_sec)),',
  '                cookies=CookieJar(policy=DefaultCookiePolicy(allowed_domains=[])),',
  '            ) as client:',
  '                tokens = await flow_wire.shell_tokens(client, profile_dir, headers, "nzlxg")',
  '                req = flow_wire.build_rpc_request("nzlxg", tokens, headers)',
  '                return await client.send(req)',
  '        try:',
  '            resp = await asyncio.wait_for(_send_wire(), timeout=total_sec)',
  '        except (httpx.RequestError, asyncio.TimeoutError, TimeoutError, ValueError, ImportError):',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.NETWORK) from None',
  '        st = resp.status_code',
  '        if 300 <= st < 400:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.REDIRECT)',
  '        if st == 400:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.HTTP_400)',
  '        if st == 401:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.HTTP_401)',
  '        if st == 429:',
  '            raise RuntimeError("rate_limited")',
  '        if st == 503:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.NETWORK)',
  '        if st != 200:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.HTTP_ERROR)',
  '        frames = [p for rid, p in parse_frames(resp.text) if rid == "nzlxg"]',
  '        try:',
  '            return CreditsInfo.from_nzlxg(frames[0] if frames else None)',
  '        except ValueError:',
  '            raise flow_wire.WireReadUnavailable(flow_wire.WireFallbackReason.UNPARSEABLE) from None',
  '',
  '    try:',
  '        try:',
  '            info = await flow_wire.read_credits(profile_dir, settings=settings)',
  '        except flow_wire.WireReadUnavailable as exc:',
  '            if exc.reason == flow_wire.WireFallbackReason.PROXY_CONFIGURED:',
  '                info = await _wire_with_proxy()',
  '            else:',
  '                raise',
  '        credits_val = int(info.credits)',
  '        _emit({',
  '            "ok": True,',
  '            "status": "ok",',
  '            "reason": None,',
  '            "profile": meta.name,',
  '            "authenticated": True,',
  '            "credits": credits_val,',
  '            "sku": info.sku or info.user_paygate_tier or info.service_tier or None,',
  '        })',
  '    except flow_wire.WireReadUnavailable as exc:',
  '        st_kind = "unauthenticated" if exc.reason in flow_wire.AUTH_REASONS else "unavailable"',
  '        _emit({',
  '            "ok": False,',
  '            "status": st_kind,',
  '            "reason": str(exc.reason.value),',
  '            "profile": meta.name,',
  '            "authenticated": False,',
  '            "credits": None,',
  '            "sku": None,',
  '        })',
  '        return',
  '    except Exception as exc:',
  '        ename = type(exc).__name__',
  '        reason = "rate_limited" if (ename == "RateLimitError" or str(exc) == "rate_limited") else "network" if ename == "NetworkError" else "wire_error"',
  '        _emit({',
  '            "ok": False,',
  '            "status": "unavailable",',
  '            "reason": reason,',
  '            "profile": meta.name,',
  '            "authenticated": False,',
  '            "credits": None,',
  '            "sku": None,',
  '        })',
  '        return',
  '',
  'asyncio.run(_run())',
  '',
].join('\n');

function sanitizeReason(val, fallback = null) {
  if (typeof val !== 'string') return fallback;
  const s = val.trim().toLowerCase();
  if (!s || UNSAFE_TEXT_RE.test(s) || !SAFE_REASON_RE.test(s)) return fallback;
  return s;
}

function sanitizeProfile(val) {
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s || UNSAFE_TEXT_RE.test(s) || !SAFE_PROFILE_RE.test(s)) return null;
  return s;
}

function sanitizeSku(val) {
  if (typeof val !== 'string') return null;
  const s = val.trim().replace(/\s+/g, ' ');
  if (!s || s.length > 48 || UNSAFE_TEXT_RE.test(s)) return null;
  return s;
}

export function normalizeFlowCreditsSnapshot(raw, fetchedAt = null) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const rawCredits = typeof src.credits === 'number' && Number.isFinite(src.credits) && src.credits >= 0
    ? Math.trunc(src.credits)
    : null;
  const rawStatus = typeof src.status === 'string' && VALID_STATUSES.has(src.status) ? src.status : null;
  const isOk = src.ok === true && rawCredits !== null && (rawStatus === null || rawStatus === 'ok');
  const status = isOk ? 'ok' : (rawStatus && rawStatus !== 'ok' ? rawStatus : 'unavailable');
  const reason = isOk ? null : sanitizeReason(src.reason, status === 'missing' ? 'gflow_not_found' : status === 'warming' ? 'warming' : 'unavailable');
  const ts = typeof fetchedAt === 'number' && Number.isFinite(fetchedAt) ? fetchedAt : null;
  return {
    ok: isOk,
    status,
    reason,
    profile: sanitizeProfile(src.profile),
    authenticated: isOk ? true : Boolean(src.authenticated === true && status === 'ok'),
    credits: isOk ? rawCredits : null,
    sku: isOk ? sanitizeSku(src.sku) : null,
    fetchedAt: ts,
  };
}

function findPythonOnPath(env, existsSync) {
  const rawPath = String(env?.PATH || env?.Path || '');
  if (!rawPath) return null;
  const names = process.platform === 'win32' ? ['python.exe', 'python3.exe'] : ['python3', 'python'];
  for (const dir of rawPath.split(path.delimiter)) {
    const clean = dir.trim().replace(/^"+|"+$/g, '');
    if (!clean) continue;
    for (const bin of names) {
      const full = path.join(clean, bin);
      try { if (existsSync(full)) return full; } catch {}
    }
  }
  return null;
}

export function resolveFlowPythonEnv(opts = {}) {
  const env = opts.env || process.env;
  const existsSync = typeof opts.existsSync === 'function' ? opts.existsSync : fs.existsSync;
  const gflowSrcDir = String(opts.gflowSrcDir ?? env.GFLOW_SRC_DIR ?? DEFAULT_GFLOW_SRC_DIR).trim();
  const hasSrcDir = Boolean(gflowSrcDir && (() => { try { return existsSync(gflowSrcDir); } catch { return false; } })());
  const check = (p) => {
    if (!p || typeof p !== 'string') return null;
    const trimmed = p.trim();
    if (!trimmed) return null;
    try { return existsSync(trimmed) ? trimmed : null; } catch { return null; }
  };

  if (Object.hasOwn(opts, 'pythonPath')) {
    const explicit = check(opts.pythonPath);
    return { pythonPath: explicit, gflowSrcDir: hasSrcDir ? gflowSrcDir : '' };
  }

  const fromEnv = check(env.GFLOW_PYTHON_PATH);
  if (fromEnv) return { pythonPath: fromEnv, gflowSrcDir: hasSrcDir ? gflowSrcDir : '' };

  const candidates = Array.isArray(opts.candidatePythons) ? opts.candidatePythons : DEFAULT_PYTHON_CANDIDATES;
  for (const cand of candidates) {
    const hit = check(cand);
    if (hit) return { pythonPath: hit, gflowSrcDir: hasSrcDir ? gflowSrcDir : '' };
  }

  if (opts.searchSystemPath !== false) {
    const sysPy = findPythonOnPath(env, existsSync);
    if (sysPy) return { pythonPath: sysPy, gflowSrcDir: hasSrcDir ? gflowSrcDir : '' };
  }

  return { pythonPath: null, gflowSrcDir: hasSrcDir ? gflowSrcDir : '' };
}

function parseProbeJson(stdout) {
  const lines = String(stdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].startsWith('{')) continue;
    try {
      const parsed = JSON.parse(lines[i]);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
    } catch {}
  }
  return null;
}

function defaultSpawnRunner({ pythonPath, gflowSrcDir, timeoutMs, script, env }) {
  return new Promise((resolve) => {
    let stdout = '';
    let settled = false;
    let timedOut = false;
    const childEnv = {
      ...env,
      PYTHONIOENCODING: 'utf-8',
      PYTHONUTF8: '1',
      AG_FLOW_TIMEOUT_SEC: String(Math.max(2, Math.floor((timeoutMs - 1000) / 1000))),
      ...(gflowSrcDir ? { AG_GFLOW_SRC_DIR: gflowSrcDir } : {}),
    };

    let child;
    try {
      child = spawn(pythonPath, ['-'], {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'pipe'],
        env: childEnv,
      });
    } catch {
      resolve({ ok: false, status: 'unavailable', reason: 'spawn_failed' });
      return;
    }

    const finish = (res) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(res);
    };

    const timer = setTimeout(() => {
      timedOut = true;
      try { child.kill(); } catch {}
      try { child.stdin?.destroy?.(); } catch {}
      try { child.stdout?.destroy?.(); } catch {}
      try { child.stderr?.destroy?.(); } catch {}
      finish({ ok: false, status: 'unavailable', reason: 'timeout' });
    }, timeoutMs);
    timer.unref?.();

    child.stdout?.setEncoding?.('utf8');
    child.stdout?.on('data', (chunk) => {
      if (stdout.length < 32768) stdout += String(chunk);
    });
    child.stderr?.on('data', () => {});
    child.on('error', () => {
      finish({ ok: false, status: 'unavailable', reason: 'spawn_error' });
    });
    child.on('close', (code) => {
      if (timedOut) return;
      const parsed = parseProbeJson(stdout);
      if (parsed) {
        finish(parsed);
      } else {
        finish({ ok: false, status: 'unavailable', reason: code === 0 ? 'invalid_output' : 'probe_failed' });
      }
    });

    try {
      child.stdin?.on('error', () => {});
      child.stdin?.end(script, 'utf8');
    } catch {
      try { child.kill(); } catch {}
      finish({ ok: false, status: 'unavailable', reason: 'stdin_failed' });
    }
  });
}

export function createFlowCreditsController(opts = {}) {
  const ttlMs = Number.isFinite(opts.ttlMs) && opts.ttlMs > 0 ? opts.ttlMs : FLOW_CREDITS_TTL_MS;
  const errorTtlMs = Number.isFinite(opts.errorTtlMs) && opts.errorTtlMs > 0 ? opts.errorTtlMs : Math.min(ttlMs, FLOW_CREDITS_ERROR_TTL_MS);
  const missingTtlMs = Number.isFinite(opts.missingTtlMs) && opts.missingTtlMs > 0 ? opts.missingTtlMs : Math.min(ttlMs, FLOW_CREDITS_MISSING_TTL_MS);
  const timeoutMs = Number.isFinite(opts.timeoutMs) && opts.timeoutMs > 0 ? opts.timeoutMs : FLOW_CREDITS_TIMEOUT_MS;
  const now = typeof opts.now === 'function' ? opts.now : Date.now;
  const runner = typeof opts.runner === 'function' ? opts.runner : null;
  const probeScript = typeof opts.probeScript === 'string' ? opts.probeScript : READONLY_WIRE_PROBE_PY;
  const env = opts.env || process.env;

  let cached = null;
  let inflight = null;
  let epoch = 0;

  const ttlFor = (entry) => (entry?.status === 'ok' ? ttlMs : entry?.status === 'missing' ? missingTtlMs : errorTtlMs);
  const isFresh = (entry) => Boolean(entry && typeof entry.fetchedAt === 'number' && now() - entry.fetchedAt < ttlFor(entry));

  async function refresh({ force = false } = {}) {
    if (!force && isFresh(cached)) return { ...cached };
    if (inflight) return inflight;

    const gen = epoch;
    const task = (async () => {
      let raw;
      if (runner) {
        try {
          const r = await runner({
            pythonPath: opts.pythonPath || null,
            gflowSrcDir: opts.gflowSrcDir ?? env.GFLOW_SRC_DIR ?? DEFAULT_GFLOW_SRC_DIR,
            timeoutMs,
            script: probeScript,
            env,
          });
          raw = typeof r === 'string'
            ? parseProbeJson(r)
            : (r && typeof r === 'object' && typeof r.stdout === 'string' && r.status === undefined && r.ok === undefined)
              ? parseProbeJson(r.stdout)
              : r;
        } catch {
          raw = { ok: false, status: 'unavailable', reason: 'runner_error' };
        }
      } else {
        const resolved = resolveFlowPythonEnv(opts);
        if (!resolved.pythonPath) {
          const next = normalizeFlowCreditsSnapshot(
            { ok: false, status: 'missing', reason: 'gflow_not_found', profile: null, authenticated: false, credits: null, sku: null },
            now()
          );
          if (gen === epoch) cached = next;
          return { ...next };
        }
        raw = await defaultSpawnRunner({
          pythonPath: resolved.pythonPath,
          gflowSrcDir: resolved.gflowSrcDir,
          timeoutMs,
          script: probeScript,
          env,
        });
      }
      const next = normalizeFlowCreditsSnapshot(raw, now());
      if (gen === epoch) cached = next;
      return { ...next };
    })();

    inflight = task;
    try {
      return await task;
    } finally {
      if (inflight === task) inflight = null;
    }
  }

  function getSnapshot({ allowBackgroundRefresh = true } = {}) {
    if (cached) {
      if (!isFresh(cached) && allowBackgroundRefresh && !inflight) {
        void refresh().catch(() => {});
      }
      return { ...cached };
    }
    if (allowBackgroundRefresh && !inflight) {
      void refresh().catch(() => {});
    }
    return {
      ok: false,
      status: 'warming',
      reason: 'warming',
      profile: null,
      authenticated: false,
      credits: null,
      sku: null,
      fetchedAt: null,
    };
  }

  function reset() {
    epoch += 1;
    cached = null;
    inflight = null;
  }

  return {
    TTL_MS: ttlMs,
    ERROR_TTL_MS: errorTtlMs,
    MISSING_TTL_MS: missingTtlMs,
    TIMEOUT_MS: timeoutMs,
    getSnapshot,
    refresh,
    reset,
    getCache: () => (cached ? { ...cached } : null),
  };
}

let defaultController = null;
export function getDefaultFlowCreditsController() {
  if (!defaultController) defaultController = createFlowCreditsController({ timeoutMs: 20_000 });
  return defaultController;
}

/**
 * Fallback adapter aligned with open-source n2ns/antigravity-panel (Apache-2.0) QUOTA_DATA_MODEL:
 * when local gflow-cli profile cookies are unauthenticated or absent, surfaces planStatus.availableFlowCredits if available.
 */
export function mergeHostPlanFlowCredits(flowSnap, hostMetrics = null) {
  if (flowSnap?.ok && Number.isFinite(flowSnap.credits)) return flowSnap;
  const plan = hostMetrics?.userStatus?.planStatus || hostMetrics?.planStatus || null;
  const raw = plan?.availableFlowCredits ?? plan?.availableCredits;
  if (raw === null || raw === undefined || typeof raw === 'boolean' || (typeof raw === 'string' && !raw.trim())) return flowSnap;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return flowSnap;
  return {
    ...(flowSnap || {}),
    ok: true,
    status: 'ok',
    source: 'host_plan_fallback',
    reason: 'antigravity_panel_plan_fallback',
    authenticated: Boolean(flowSnap?.authenticated),
    credits: Math.round(n),
    sku: sanitizeSku(plan?.planInfo?.planName || plan?.tier || flowSnap?.sku) || 'google-one-ai',
    fetchedAt: flowSnap?.fetchedAt || Date.now(),
  };
}
