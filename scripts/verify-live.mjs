#!/usr/bin/env node
/**
 * 极简传统色 agy suite — 实机只读 CDP 健康巡检工具 (scripts/verify-live.mjs)
 *
 * 严格零写盘、零进程触碰、零 DOM 破坏性改动：
 *   1. 校验宿主 ~/.gemini/config/config.json 存在性与 SHA-256 指纹
 *   2. 解析本地 obsidian-prism/daemon.log 获取活跃 CDP 端口与最新注入后错误计数
 *   3. 连接 127.0.0.1:<port>/json/list 定位 Antigravity 主窗口并评估 Ch32 (swissSuite) 全模块健康度
 *   4. 输出结构化 PASS / FAIL 体检报告（支持 --json）
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const DEFAULT_TIMEOUT_MS = 8000;
const MAX_CONFIG_BYTES = 10 * 1024 * 1024;
const MAX_LOG_TAIL_BYTES = 256 * 1024;
const MAX_HTTP_BODY_BYTES = 2 * 1024 * 1024;

function redactLine(line) {
  return String(line || '')
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/=-]{12,}/gi, '$1[REDACTED]')
    .replace(/\b(?:sk-[A-Za-z0-9_-]{12,}|gh[pousr]_[A-Za-z0-9_]{16,}|AIza[0-9A-Za-z_-]{20,})\b/g, '[REDACTED]')
    .replace(/\b((?:api_?key|token|cookie)["']?\s*[:=]\s*["']?)[^\s"',;]{4,}/gi, '$1[REDACTED]');
}

export function hasSymlinkInChain(filePath, fsApi = fs) {
  if (!filePath || typeof filePath !== 'string') return true;
  const abs = path.resolve(filePath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    let st;
    try { st = fsApi.lstatSync(cur); } catch { return true; }
    if (st.isSymbolicLink()) return true;
    if (i < segs.length - 1 && !st.isDirectory()) return true;
  }
  return false;
}

export function isLoopbackWsUrl(rawUrl) {
  try {
    const u = new URL(String(rawUrl || ''));
    return u.protocol === 'ws:' && (u.hostname === '127.0.0.1' || u.hostname === 'localhost');
  } catch {
    return false;
  }
}

export function parseCliArgs(argv = []) {
  const opts = {
    json: false,
    port: null,
    timeoutMs: DEFAULT_TIMEOUT_MS,
    logPath: '',
    configPath: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = String(argv[i] || '');
    if (a === '--json') { opts.json = true; continue; }
    if (a === '--help' || a === '-h') { opts.help = true; continue; }
    if (a === '--port') {
      const n = Number(argv[++i]);
      if (!Number.isInteger(n) || n < 1024 || n > 65535) throw new Error('Invalid --port (expected integer 1024..65535)');
      opts.port = n;
      continue;
    }
    if (a === '--timeout') {
      const n = Number(argv[++i]);
      if (!Number.isFinite(n) || n < 500 || n > 60000) throw new Error('Invalid --timeout (expected 500..60000 ms)');
      opts.timeoutMs = Math.round(n);
      continue;
    }
    if (a === '--log') {
      const p = String(argv[++i] || '').trim();
      if (!p || p.startsWith('--')) throw new Error('Option --log requires a file path');
      opts.logPath = p;
      continue;
    }
    if (a === '--config') {
      const p = String(argv[++i] || '').trim();
      if (!p || p.startsWith('--')) throw new Error('Option --config requires a file path');
      opts.configPath = p;
      continue;
    }
    throw new Error(`Unknown option: ${a}`);
  }
  return opts;
}

export function getDefaultPaths(env = process.env) {
  const home = env.USERPROFILE || env.HOME || os.homedir() || '';
  return {
    configPath: home ? path.join(home, '.gemini', 'config', 'config.json') : '',
    logPath: home ? path.join(home, '.gemini', 'config', 'plugins', 'obsidian-prism', 'daemon.log') : '',
  };
}

export function extractLatestActivePort(logText) {
  const lines = String(logText || '').split(/\r?\n/);
  for (let i = lines.length - 1; i >= 0; i--) {
    const m = /\bactivePort=(\d{4,5})\b/.exec(lines[i]);
    if (m) {
      const p = Number(m[1]);
      if (Number.isInteger(p) && p >= 1024 && p <= 65535) return p;
    }
  }
  return null;
}

export function inspectDaemonLogHealth(logText) {
  const lines = String(logText || '').split(/\r?\n/).filter(Boolean);
  let lastAttachIdx = -1;
  let lastAttachLine = '';
  for (let i = lines.length - 1; i >= 0; i--) {
    if (/Attached & injected Obsidian Prism/i.test(lines[i])) {
      lastAttachIdx = i;
      lastAttachLine = lines[i];
      break;
    }
  }
  const postAttachSlice = lastAttachIdx >= 0 ? lines.slice(lastAttachIdx + 1) : lines.slice(-20);
  const errorRe = /\[!\]|TypeError|ReferenceError|SyntaxError|UnhandledPromiseRejection/i;
  const postAttachErrors = postAttachSlice.filter((l) => errorRe.test(l));
  return {
    activePort: extractLatestActivePort(logText),
    hasAttachSuccess: lastAttachIdx >= 0,
    lastAttachLine: redactLine(lastAttachLine).slice(0, 240),
    postAttachErrorCount: postAttachErrors.length,
    postAttachErrors: postAttachErrors.slice(-5).map((l) => redactLine(l).slice(0, 240)),
  };
}

export function readDaemonLogTail(logPath, maxBytes = MAX_LOG_TAIL_BYTES, fsApi = fs) {
  if (!logPath || hasSymlinkInChain(logPath, fsApi)) return '';
  try {
    const st = fsApi.lstatSync(logPath);
    if (st.isSymbolicLink() || !st.isFile() || st.size <= 0) return '';
    if (st.size <= maxBytes) return fsApi.readFileSync(logPath, 'utf8');
    if (typeof fsApi.openSync === 'function' && typeof fsApi.readSync === 'function' && typeof fsApi.closeSync === 'function') {
      const fd = fsApi.openSync(logPath, 'r');
      try {
        const buf = Buffer.allocUnsafe(maxBytes);
        const n = fsApi.readSync(fd, buf, 0, maxBytes, Math.max(0, st.size - maxBytes));
        return buf.subarray(0, n).toString('utf8');
      } finally {
        try { fsApi.closeSync(fd); } catch {}
      }
    }
    return fsApi.readFileSync(logPath, 'utf8').slice(-maxBytes);
  } catch {
    return '';
  }
}

export function computeConfigSha256(configPath, fsApi = fs) {
  if (!configPath) return { exists: false, sha256: '' };
  try {
    if (hasSymlinkInChain(configPath, fsApi)) return { exists: false, sha256: '', reason: 'symlink_or_missing' };
    const st = fsApi.lstatSync(configPath);
    if (st.isSymbolicLink() || !st.isFile()) return { exists: false, sha256: '', reason: 'not_regular_file' };
    if (st.size > MAX_CONFIG_BYTES) return { exists: false, sha256: '', reason: 'file_too_large' };
    const buf = fsApi.readFileSync(configPath);
    return { exists: true, size: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
  } catch (e) {
    return { exists: false, sha256: '', reason: e?.code || 'read_failed' };
  }
}

export function buildLiveProbeExpression() {
  return `(() => {
    const w = window, d = document, de = d.documentElement;
    const cs = typeof getComputedStyle === 'function' && de ? getComputedStyle(de) : null;
    const dockHost = d.querySelector?.('[data-testid="ag-prism-dock-host"]') || null;
    const sr = dockHost ? (dockHost.shadowRoot || dockHost) : null;
    const suite = w.__agPrismSwissSuite || null;
    const apple = w.__agPrismSwissAppleMotion || null;
    const studioBar = w.__agPrismSwissStudioBarActive || null;
    const pal = de?.getAttribute?.('data-ag-cs-palette') || '';
    const isSwiss = pal !== 'host';
    return {
      title: String(d.title || '').slice(0, 120),
      prismVersion: w.__agPrism?.version || null,
      palette: pal || null,
      theme: de?.getAttribute?.('data-ag-cs-theme') || null,
      springFeel: de?.getAttribute?.('data-ag-swiss-spring-feel') || null,
      folderMotion: de?.getAttribute?.('data-ag-swiss-folder-motion') || null,
      isSwiss,
      suiteStatus: suite?.getStatus?.() || null,
      suiteDebug: suite?.getDebugState?.() || null,
      modules: {
        tokens: Boolean(w.__agPrismSwissTokens),
        kinetic: Boolean(w.__agPrismSwissKinetic),
        chatBg: Boolean(w.__agPrismSwissChatBg),
        folderMotion: Boolean(w.__agPrismSwissFolderMotion),
        appleMotion: Boolean(apple),
        v243Compat: Boolean(w.__agPrismSwissV243Compat),
        settingsData: Boolean(w.__agPrismSwissSettingsData),
        settingsSuite: Boolean(w.__agPrismSwissSettingsSuite),
        dockOverrides: Boolean(w.__agPrismSwissDockOverrides),
        brandRuntime: Boolean(w.__agPrismSwissBrandRuntime),
        studioBar: Boolean(studioBar || w.__agPrismSwissStudioBar),
      },
      styles: {
        tokensCss: Boolean(d.getElementById?.('ag-prism-swiss-tokens')),
        v243Css: Boolean(d.getElementById?.('ag-prism-swiss-v243-css')),
        appleHostCss: Boolean(d.getElementById?.('ag-prism-swiss-apple-motion-css')),
        appleDockCss: Boolean(sr && (sr.getElementById?.('ag-prism-swiss-apple-dock-css') || sr.querySelector?.('#ag-prism-swiss-apple-dock-css'))),
        folderCss: Boolean(d.getElementById?.('ag-prism-swiss-folder-motion-css')),
        springVarSnappy: cs ? cs.getPropertyValue('--ap-sn').trim().slice(0, 64) : '',
      },
      dock: {
        present: Boolean(dockHost),
        hasZhPack: Boolean(w.__agPrismDockI18n?.packs?.['zh-CN']),
        titleZh: w.__agPrismDockI18n?.packs?.['zh-CN']?.dockTitle || null,
        titleEn: w.__agPrismDockI18n?.packs?.en?.dockTitle || null,
        specimenWrapped: Boolean(w.__agPrismDockSpecimen?.__agSwissWrapped),
      },
      studioBarState: studioBar?.getDebugState?.() || null,
    };
  })()`;
}

export function evaluateLiveReport({ configCheck, logHealth, probe, cdpError = null }) {
  const checks = [];
  const add = (id, ok, detail) => checks.push({ id, ok: Boolean(ok), detail });

  add('host_config_intact', configCheck?.exists && /^[0-9a-f]{64}$/.test(configCheck.sha256 || ''),
    configCheck?.exists ? `SHA-256 ${configCheck.sha256.slice(0, 12)}... (${configCheck.size} B)` : `missing (${configCheck?.reason || 'unknown'})`);

  add('daemon_log_clean', Boolean(logHealth?.hasAttachSuccess) && logHealth?.postAttachErrorCount === 0,
    logHealth?.hasAttachSuccess
      ? `activePort=${logHealth.activePort || '?'} postAttachErrors=${logHealth.postAttachErrorCount}`
      : 'no successful Prism attach entry in daemon.log');

  if (cdpError || !probe) {
    add('cdp_connected', false, String(cdpError || 'probe_empty'));
    return { ok: false, checks };
  }

  add('cdp_connected', Boolean(probe.prismVersion), `Prism v${probe.prismVersion || '?'} | ${probe.title || 'Antigravity'}`);

  if (probe.isSwiss) {
    const m = probe.modules || {};
    const missingMods = Object.entries(m).filter(([, v]) => !v).map(([k]) => k);
    add('ch32_modules_mounted', probe.suiteStatus?.status === 'active' && missingMods.length === 0,
      missingMods.length === 0 ? `active (${Object.keys(m).length} modules)` : `missing: ${missingMods.join(', ')}`);

    const st = probe.styles || {};
    const okStyles = Boolean(st.tokensCss && st.v243Css && st.appleHostCss && st.folderCss && st.springVarSnappy);
    add('swiss_styles_and_springs', okStyles,
      `feel=${probe.springFeel || 'snappy'} folder=${probe.folderMotion || 'on'} --ap-sn=${st.springVarSnappy ? 'set' : 'missing'}`);

    const dk = probe.dock || {};
    const zhOk = dk.hasZhPack === false ? true : (dk.hasZhPack === true ? dk.titleZh === '极简传统色控制栏' : (!dk.titleZh || dk.titleZh === '极简传统色控制栏'));
    const dockOk = !dk.present || (zhOk && dk.titleEn === 'Swiss Traditional Dock' && dk.specimenWrapped);
    add('dock_runtime_overrides', dockOk,
      dk.present ? `zh="${dk.titleZh}" en="${dk.titleEn}" specimenWrapped=${dk.specimenWrapped}` : 'dock not open/mounted yet (skipped)');
  } else {
    add('host_native_mode', probe.suiteStatus == null || probe.suiteStatus.status !== 'active', `palette=${probe.palette}`);
  }

  return { ok: checks.every((c) => c.ok), checks };
}

function httpGetJson(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    let done = false;
    const finish = (err, val) => {
      if (done) return;
      done = true;
      clearTimeout(deadline);
      if (err) reject(err);
      else resolve(val);
    };
    const req = http.get(url, (res) => {
      if (res.statusCode !== 200) {
        res.resume();
        return finish(new Error(`http_status_${res.statusCode || 0}`));
      }
      let body = '';
      let bytes = 0;
      res.setEncoding('utf8');
      res.on('data', (c) => {
        bytes += Buffer.byteLength(c, 'utf8');
        if (bytes > MAX_HTTP_BODY_BYTES) {
          req.destroy(new Error('http_body_too_large'));
          return;
        }
        body += c;
      });
      res.on('error', (e) => finish(e));
      res.on('end', () => {
        try { finish(null, JSON.parse(body)); } catch (e) { finish(e); }
      });
    });
    const deadline = setTimeout(() => { req.destroy(new Error('http_timeout')); finish(new Error('http_timeout')); }, timeoutMs);
    deadline?.unref?.();
    req.setTimeout(timeoutMs, () => { req.destroy(new Error('http_timeout')); });
    req.on('error', (e) => finish(e));
  });
}

async function evaluateCdp(wsUrl, expression, timeoutMs) {
  if (!isLoopbackWsUrl(wsUrl)) throw new Error('non_loopback_ws_rejected');
  const ws = new WebSocket(wsUrl);
  try {
    await new Promise((resolve, reject) => {
      const tm = setTimeout(() => reject(new Error('ws_open_timeout')), timeoutMs);
      tm?.unref?.();
      ws.onopen = () => { clearTimeout(tm); resolve(); };
      ws.onerror = (e) => { clearTimeout(tm); reject(new Error(e?.message || 'ws_open_error')); };
      ws.onclose = () => { clearTimeout(tm); reject(new Error('ws_closed_before_open')); };
    });
    const id = 1;
    ws.send(JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true, awaitPromise: false } }));
    const msg = await new Promise((resolve, reject) => {
      const tm = setTimeout(() => reject(new Error('cdp_eval_timeout')), timeoutMs);
      tm?.unref?.();
      ws.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.data || '{}'));
          if (parsed.id === id) { clearTimeout(tm); resolve(parsed); }
        } catch {}
      };
      ws.onerror = (e) => { clearTimeout(tm); reject(new Error(e?.message || 'ws_eval_error')); };
      ws.onclose = () => { clearTimeout(tm); reject(new Error('ws_closed_during_eval')); };
    });
    if (msg?.error) {
      throw new Error(msg.error.message || 'cdp_protocol_error');
    }
    if (msg?.result?.exceptionDetails) {
      throw new Error(msg.result.exceptionDetails.text || 'cdp_eval_exception');
    }
    return msg?.result?.result?.value ?? null;
  } finally {
    ws.onopen = ws.onmessage = ws.onerror = ws.onclose = null;
    try { ws.close(); } catch {}
  }
}

export async function runLiveVerify(argv = []) {
  const opts = parseCliArgs(argv);
  if (opts.help) {
    console.log('Usage: agy-node scripts/verify-live.mjs [--json] [--port <N>] [--timeout <ms>] [--log <path>] [--config <path>]');
    return 0;
  }
  const defs = getDefaultPaths();
  const configPath = opts.configPath || defs.configPath;
  const logPath = opts.logPath || defs.logPath;

  const configCheck = computeConfigSha256(configPath);
  const logText = readDaemonLogTail(logPath);
  const logHealth = inspectDaemonLogHealth(logText);
  const port = opts.port || logHealth.activePort || 9222;

  let probe = null;
  let cdpError = null;
  try {
    const targets = await httpGetJson(`http://127.0.0.1:${port}/json/list`, opts.timeoutMs);
    const list = Array.isArray(targets) ? targets : [];
    const page = list.find((t) => t.type === 'page' && /antigravity|workbench/i.test(`${t.title || ''} ${t.url || ''}`) && t.webSocketDebuggerUrl)
      || list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
    if (!page) {
      cdpError = `no_page_target_on_port_${port}`;
    } else {
      probe = await evaluateCdp(page.webSocketDebuggerUrl, buildLiveProbeExpression(), opts.timeoutMs);
    }
  } catch (err) {
    cdpError = String(err?.message || err);
  }

  const report = evaluateLiveReport({ configCheck, logHealth, probe, cdpError });
  const payload = { ok: report.ok, port, configCheck, logHealth, probe, checks: report.checks };

  if (opts.json) {
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.log(`=== 极简传统色 agy suite :: Live CDP Verification (port ${port}) ===`);
    for (const c of report.checks) {
      console.log(`  [${c.ok ? 'PASS' : 'FAIL'}] ${c.id.padEnd(26)} ${c.detail}`);
    }
    console.log(`Result: ${report.ok ? 'PASS' : 'FAIL'}`);
  }
  return report.ok ? 0 : 1;
}

const samePath = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
const isMain = process.argv[1] && samePath(path.resolve(process.argv[1]), path.resolve(fileURLToPath(import.meta.url)));
if (isMain) {
  runLiveVerify(process.argv.slice(2))
    .then((code) => process.exit(code))
    .catch((err) => {
      console.error(`[verify:live] ${err?.message || err}`);
      process.exit(1);
    });
}
