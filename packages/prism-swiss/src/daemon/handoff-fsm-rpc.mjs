// Added 2026-12-14 (minimalist-traditional-agy-suite): controlled workspace archive, dual-gate poll & Gemini.exe escape RPC for Ch24 handoff FSM.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const HANDOFF_ACTIONS = Object.freeze({
  PREPARE_ARCHIVE: 'handoff.prepareArchive',
  POLL_STATUS: 'handoff.pollStatus',
  LAUNCH_GEMINI_ESCAPE: 'handoff.launchGeminiEscape',
});
export const HANDOFF_MIN_BYTES = 120;
export const HANDOFF_QUIET_MS = 500;
export const HANDOFF_FRESH_MS = 15 * 60_000;
const MAX_ARCHIVE_SUFFIX = 99;
const MAX_SCAN_BYTES = 256 * 1024;
const MAX_BRIEF_CHARS = 6000;

const SECRET_PATTERNS = Object.freeze([
  ['private_key', /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/],
  ['bearer', /\bBearer\s+(?!\[REDACTED\])[A-Za-z0-9._~+/=-]{12,}/i],
  ['jwt', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/],
  ['openai_sk', /\bsk-[A-Za-z0-9_-]{12,}\b/],
  ['github_pat', /\bgh[pousr]_[A-Za-z0-9_]{16,}\b/],
  ['google_key', /\bAIza[0-9A-Za-z_-]{20,}\b/],
  ['aws_akia', /\bAKIA[0-9A-Z]{16}\b/],
  ['api_key_assign', /\bapi_?key["']?\s*[:=]\s*["']?(?!\[REDACTED\])[^\s"',;]{4,}/i],
  ['snlm0e', /\bSNlM0e["']?\s*[:=]\s*["']?(?!\[REDACTED\])[^\s"',;]{8,}/i],
  ['sid_cookie', /\b(?:__Secure-1PSID|SAPISID|HSID|SSID|APISID|SID)\s*=\s*["']?(?!\[REDACTED\])[^\s"',;]{4,}/i],
]);

const sha256Buf = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const normCmp = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
const isInside = (rootReal, targetReal, strict) => {
  const r = normCmp(rootReal), t = normCmp(targetReal);
  if (t === r) return !strict;
  return t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
};
const isBadPath = (s) => typeof s !== 'string' || !s.trim() || /[\0\r\n]/.test(s) || /^[\\/]{2}/.test(s.trim());
const hasDotDot = (s) => /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(String(s || ''));
const failRes = (action, reason, extra = {}) => ({ ok: false, action, error: reason, reason, ...extra });

function formatStamp(ms) {
  const d = new Date(ms), p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export function scanSecretPatterns(text) {
  const s = String(text || ''), matches = [];
  if (s) for (const [id, re] of SECRET_PATTERNS) if (re.test(s)) matches.push(id);
  return { detected: matches.length > 0, matches };
}

const REDACT_REPLACEMENTS = Object.freeze([
  [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[REDACTED]'],
  [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*$/g, '[REDACTED]'],
  [/(\bBearer\s+)(?!\[REDACTED\])[A-Za-z0-9._~+/=-]{12,}/gi, '$1[REDACTED]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED]'],
  [/\bsk-[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]'],
  [/\bgh[pousr]_[A-Za-z0-9_]{16,}\b/g, '[REDACTED]'],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED]'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED]'],
  [/(\bapi_?key["']?\s*[:=]\s*["']?)(?!\[REDACTED\])[^\s"',;]{4,}/gi, '$1[REDACTED]'],
  [/(\bSNlM0e["']?\s*[:=]\s*["']?)(?!\[REDACTED\])[^\s"',;]{8,}/gi, '$1[REDACTED]'],
  [/(\b(?:__Secure-1PSID|SAPISID|HSID|SSID|APISID|SID)\s*=\s*["']?)(?!\[REDACTED\])[^\s"',;]{4,}/gi, '$1[REDACTED]'],
]);

export function redactSecretText(text) {
  let out = String(text || '');
  for (const [re, rep] of REDACT_REPLACEMENTS) out = out.replace(re, rep);
  return out;
}

function resolveDefaultGeminiExePath() {
  const localAppData = process.env.LOCALAPPDATA;
  if (typeof localAppData !== 'string' || !localAppData.trim()) return '';
  return path.join(localAppData.trim(), 'Google', 'Gemini', 'Gemini.exe');
}

export function inspectGeminiExe(fsApi, opts = {}) {
  const rawExe = typeof opts.geminiExePath === 'string' ? opts.geminiExePath.trim() : resolveDefaultGeminiExePath();
  if (!rawExe || isBadPath(rawExe) || hasDotDot(rawExe) || !path.isAbsolute(rawExe)) {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const abs = path.resolve(rawExe);
  if (path.basename(abs).toLowerCase() !== 'gemini.exe') {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const { root: pRoot } = path.parse(abs), segs = abs.slice(pRoot.length).split(path.sep).filter(Boolean);
  let cur = pRoot, st = null;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    try { st = fsApi.lstatSync(cur); } catch (e) { return { installed: false, exePath: '', reason: e?.code === 'ENOENT' ? 'gemini_not_installed' : 'gemini_stat_failed' }; }
    if (st.isSymbolicLink() || (i < segs.length - 1 && !st.isDirectory())) return { installed: false, exePath: '', reason: 'gemini_symlink_rejected' };
  }
  if (!st?.isFile()) return { installed: false, exePath: '', reason: 'gemini_not_file' };
  try {
    const real = fsApi.realpathSync(abs);
    return path.basename(real).toLowerCase() === 'gemini.exe' ? { installed: true, exePath: real, reason: 'ok' } : { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  } catch { return { installed: false, exePath: '', reason: 'gemini_realpath_failed' }; }
}

function buildEscapeBrief(root, hSnap, nowAt, rawInput = {}) {
  const wsName = path.basename(root) || root;
  const rawPct = rawInput?.quota5hPct ?? rawInput?.remainingPct;
  const pctNum = rawPct === null || rawPct === undefined || rawPct === '' ? NaN : Number(rawPct);
  const pctLine = Number.isFinite(pctNum) ? `${Math.max(0, Math.min(100, Math.round(pctNum)))}%` : 'unknown';
  const iso = new Date(nowAt).toISOString();
  if (hSnap.exists && hSnap.text.trim()) {
    const body = redactSecretText(hSnap.text).replace(/\r\n/g, '\n').trim();
    const header = `[Quota Escape Handoff | Workspace: ${wsName} | 5h Remaining: ${pctLine} | Exported: ${iso}]\n\n`;
    const merged = header + body;
    return merged.length > MAX_BRIEF_CHARS ? merged.slice(0, MAX_BRIEF_CHARS) + '\n...[truncated]' : merged;
  }
  return redactSecretText([
    '# Task Handoff (Quota Escape Fallback)',
    `- Workspace: ${wsName}`,
    `- Exported: ${iso}`,
    `- 5h Quota Remaining: ${pctLine}`,
    '- Note: HANDOFF.md was not found; continue directly from the current workspace state.',
  ].join('\n'));
}

function makeFsApi(opts = {}) {
  const b = opts.fs && typeof opts.fs === 'object' ? opts.fs : fs;
  return {
    existsSync: b.existsSync || fs.existsSync,
    lstatSync: b.lstatSync || fs.lstatSync,
    realpathSync: b.realpathSync || fs.realpathSync,
    readFileSync: b.readFileSync || fs.readFileSync,
    writeFileSync: b.writeFileSync || fs.writeFileSync,
    mkdirSync: b.mkdirSync || fs.mkdirSync,
  };
}

function toLocalWorkspaceDir(raw) {
  let s = typeof raw === 'string' ? raw.trim() : '';
  if (!s) return '';
  if (/^file:\/\//i.test(s)) {
    try {
      const u = new URL(s);
      if (u.protocol !== 'file:' || (u.hostname && u.hostname.toLowerCase() !== 'localhost')) return '';
      let p = decodeURIComponent(u.pathname || '');
      if (process.platform === 'win32' && /^\/[A-Za-z]:(?:\/|$)/.test(p)) p = p.slice(1);
      s = process.platform === 'win32' ? p.replace(/\//g, '\\') : p;
    } catch { return ''; }
  }
  return isBadPath(s) || hasDotDot(s) || !path.isAbsolute(s) ? '' : s;
}

function collectTelemetryWorkspaceRoots(upd, rawInput = {}) {
  const tel = upd?.telemetry;
  if (!tel || typeof tel !== 'object') return [];
  const rawCid = typeof rawInput?.cascadeId === 'string' ? rawInput.cascadeId.trim() : '';
  const cid = rawCid.toLowerCase();
  const pri = [], rest = [];
  const push = (it, hit) => {
    if (!it || typeof it !== 'object') return;
    const arr = Array.isArray(it.workspaces) ? it.workspaces : (Array.isArray(it.trajectoryMetadata?.workspaces) ? it.trajectoryMetadata.workspaces : []);
    for (const u of [...arr, it.workspaceUri, it.workspacePath, it.trajectoryMetadata?.workspaceUri]) {
      const p = toLocalWorkspaceDir(typeof u === 'string' ? u : (u?.workspaceFolderAbsoluteUri || u?.gitRootAbsoluteUri || u?.uri || u?.path || ''));
      if (p) (hit ? pri : rest).push(p);
    }
  };
  const scanPack = (pk) => {
    if (!pk || typeof pk !== 'object') return;
    if (cid && pk.byId instanceof Map) push(pk.byId.get(rawCid) || pk.byId.get(cid), true);
    if (Array.isArray(pk.list)) for (const it of pk.list.slice(0, 32)) push(it, Boolean(cid && String(it?.id || '').toLowerCase() === cid));
  };
  for (const cache of [tel._backendSummariesCache, tel._scopedSummariesCache]) {
    if (!cache || typeof cache !== 'object') continue;
    if (cache instanceof Map) {
      for (const e of [...cache.values()].sort((a, b) => (Number(b?.at) || 0) - (Number(a?.at) || 0))) scanPack(e?.pack || e);
    } else scanPack(cache);
  }
  try {
    const warm = typeof tel.getWarmReaderSummaries === 'function' ? tel.getWarmReaderSummaries() : null;
    if (warm && typeof warm === 'object') {
      const ents = warm instanceof Map ? [...warm.entries()] : Object.entries(warm);
      for (const [k, s] of ents.slice(0, 64)) push(s, Boolean(cid && (String(k).toLowerCase() === cid || String(s?.cascadeId || s?.id || '').toLowerCase() === cid)));
    }
  } catch {}
  return pri.concat(rest);
}

export function resolveAllowedWorkspaceRoots(upd, opts = {}, rawInput = {}) {
  const fsApi = makeFsApi(opts), rawList = [];
  if (Array.isArray(opts.allowedRoots)) rawList.push(...opts.allowedRoots);
  else {
    rawList.push(...collectTelemetryWorkspaceRoots(upd, rawInput));
    if (Array.isArray(upd?.allowedWorkspaceRoots)) rawList.push(...upd.allowedWorkspaceRoots);
    if (Array.isArray(upd?.handoffAllowedRoots)) rawList.push(...upd.handoffAllowedRoots);
    if (!rawList.length) {
      try { const g = typeof upd?.resolveGitRepoDir === 'function' ? upd.resolveGitRepoDir() : null; if (g) rawList.push(g); } catch {}
      if (typeof upd?.gitRepoDir === 'string' && upd.gitRepoDir.trim()) rawList.push(upd.gitRepoDir);
      const rd = typeof upd?.rootDir === 'string' ? upd.rootDir.trim() : '';
      if (rd && !(fsApi.existsSync?.(path.join(rd, 'plugin.json')) && fsApi.existsSync?.(path.join(rd, 'cdp.js')))) rawList.push(rd);
    }
  }
  const seen = new Set(), out = [];
  for (const cand of rawList) {
    if (isBadPath(cand) || hasDotDot(cand)) continue;
    const abs = path.resolve(cand.trim());
    try {
      const st = fsApi.lstatSync(abs);
      if (st.isSymbolicLink() || !st.isDirectory()) continue;
      const real = fsApi.realpathSync(abs), k = normCmp(real);
      if (!seen.has(k)) { seen.add(k); out.push({ abs, real }); }
    } catch {}
  }
  return out;
}

function validateWorkspaceRoot(rawWs, allowedRoots, fsApi) {
  if (!allowedRoots.length) return { ok: false, reason: 'no_allowed_roots' };
  const hasExplicit = rawWs !== undefined && rawWs !== null && String(rawWs).trim() !== '';
  if (!hasExplicit) return { ok: true, workspaceReal: allowedRoots[0].real };
  const raw = String(rawWs).trim();
  if (isBadPath(raw)) return { ok: false, reason: 'invalid_workspace_path' };
  if (hasDotDot(raw) || !path.isAbsolute(raw)) return { ok: false, reason: 'path_traversal' };
  const abs = path.resolve(raw);
  let st;
  try { st = fsApi.lstatSync(abs); } catch (e) { return { ok: false, reason: e?.code === 'ENOENT' ? 'workspace_not_found' : 'workspace_stat_failed' }; }
  if (st.isSymbolicLink()) return { ok: false, reason: 'symlink_rejected' };
  if (!st.isDirectory()) return { ok: false, reason: 'workspace_not_directory' };
  let real;
  try { real = fsApi.realpathSync(abs); } catch { return { ok: false, reason: 'workspace_realpath_failed' }; }
  const matched = allowedRoots.find((r) => isInside(r.real, real, false));
  if (!matched) return { ok: false, reason: 'workspace_not_allowed' };
  const rel = path.relative(matched.real, abs);
  if (rel && rel !== '.') {
    if (rel.startsWith('..') || path.isAbsolute(rel)) return { ok: false, reason: 'path_traversal' };
    let cur = matched.real;
    for (const seg of rel.split(path.sep).filter(Boolean)) {
      cur = path.join(cur, seg);
      let s;
      try { s = fsApi.lstatSync(cur); } catch (e) { return { ok: false, reason: e?.code === 'ENOENT' ? 'workspace_not_found' : 'workspace_stat_failed' }; }
      if (s.isSymbolicLink()) return { ok: false, reason: 'symlink_rejected' };
      if (!s.isDirectory()) return { ok: false, reason: 'workspace_not_directory' };
    }
  }
  return { ok: true, workspaceReal: real };
}

function inspectChildChain(fsApi, workspaceReal, segments, expectKind = 'any') {
  let cur = workspaceReal;
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (!seg || seg === '.' || seg === '..' || /[\\/\0]/.test(seg)) return { ok: false, reason: 'path_traversal' };
    cur = path.join(cur, seg);
    let st;
    try { st = fsApi.lstatSync(cur); } catch (e) {
      if (e?.code === 'ENOENT') return { ok: true, exists: false, targetPath: path.join(workspaceReal, ...segments) };
      return { ok: false, reason: 'stat_failed' };
    }
    if (st.isSymbolicLink()) return { ok: false, reason: 'symlink_rejected' };
    let realCur;
    try { realCur = fsApi.realpathSync(cur); } catch { return { ok: false, reason: 'realpath_failed' }; }
    if (!isInside(workspaceReal, realCur, true)) return { ok: false, reason: 'path_traversal' };
    const isLeaf = i === segments.length - 1;
    if (!isLeaf && !st.isDirectory()) return { ok: false, reason: 'not_a_directory' };
    if (isLeaf) {
      if (expectKind === 'file' && !st.isFile()) return { ok: false, reason: 'not_a_file' };
      if (expectKind === 'dir' && !st.isDirectory()) return { ok: false, reason: 'not_a_directory' };
      return { ok: true, exists: true, stat: st, targetPath: cur, realPath: realCur };
    }
  }
  return { ok: false, reason: 'invalid_segments' };
}

function ensureSafeSubdirs(fsApi, workspaceReal, segments) {
  let cur = workspaceReal;
  for (const seg of segments) {
    cur = path.join(cur, seg);
    let st = null;
    try { st = fsApi.lstatSync(cur); } catch (e) { if (e?.code !== 'ENOENT') return { ok: false, reason: 'mkdir_stat_failed' }; }
    if (!st) {
      try { fsApi.mkdirSync(cur); } catch (e) { if (e?.code !== 'EEXIST') return { ok: false, reason: 'mkdir_failed' }; }
      try { st = fsApi.lstatSync(cur); } catch { return { ok: false, reason: 'mkdir_stat_failed' }; }
    }
    if (st.isSymbolicLink()) return { ok: false, reason: 'symlink_rejected' };
    if (!st.isDirectory()) return { ok: false, reason: 'not_a_directory' };
    let realCur;
    try { realCur = fsApi.realpathSync(cur); } catch { return { ok: false, reason: 'realpath_failed' }; }
    if (!isInside(workspaceReal, realCur, true)) return { ok: false, reason: 'path_traversal' };
  }
  return { ok: true, dirPath: cur };
}

function writeArchiveWx(fsApi, handoffsDir, workspaceReal, stamp, buf) {
  for (let i = 0; i <= MAX_ARCHIVE_SUFFIX; i++) {
    const dest = path.join(handoffsDir, `HANDOFF-${stamp}${i ? `-${String(i).padStart(2, '0')}` : ''}.md`);
    try {
      if (fsApi.lstatSync(dest).isSymbolicLink()) return { ok: false, reason: 'symlink_rejected' };
      continue;
    } catch (e) { if (e?.code !== 'ENOENT') return { ok: false, reason: 'archive_stat_failed' }; }
    try {
      fsApi.writeFileSync(dest, buf, { flag: 'wx' });
      if (!isInside(workspaceReal, fsApi.realpathSync(dest), true)) return { ok: false, reason: 'path_traversal' };
      return { ok: true, archivePath: dest };
    } catch (e) {
      if (e?.code === 'EEXIST') continue;
      return { ok: false, reason: e?.code || 'archive_write_failed' };
    }
  }
  return { ok: false, reason: 'archive_collision_exhausted' };
}

function readSafeFile(fsApi, workspaceReal, segments) {
  const chk = inspectChildChain(fsApi, workspaceReal, segments, 'file');
  if (!chk.ok) return chk;
  if (!chk.exists) return { ok: true, exists: false, mtimeMs: 0, sha256: '', size: 0, text: '' };
  if (Number(chk.stat?.size) > MAX_SCAN_BYTES) return { ok: false, reason: 'file_too_large' };
  let buf;
  try {
    buf = fsApi.readFileSync(chk.targetPath);
  } catch (e) {
    return { ok: false, reason: e?.code === 'ENOENT' ? 'file_disappeared' : 'read_failed' };
  }
  if (buf.length > MAX_SCAN_BYTES) return { ok: false, reason: 'file_too_large' };
  return { ok: true, exists: true, mtimeMs: Number(chk.stat.mtimeMs) || 0, sha256: sha256Buf(buf), size: buf.length, buf, text: buf.toString('utf8') };
}

export function createHandoffFsmRpc(opts = {}) {
  const nowFn = typeof opts.now === 'function' ? opts.now : () => Date.now();
  const quietMs = Number.isFinite(Number(opts.quietMs)) ? Math.max(0, Number(opts.quietMs)) : HANDOFF_QUIET_MS;
  const fsApi = makeFsApi(opts);
  const spawnFn = typeof opts.spawn === 'function' ? opts.spawn : spawn;

  const unwrapInput = (rawInput = {}) =>
    rawInput?.input && typeof rawInput.input === 'object' && !Array.isArray(rawInput.input)
      ? { ...rawInput.input, ...rawInput }
      : rawInput;

  function prepareArchive(upd, rawArg = {}) {
    const rawInput = unwrapInput(rawArg);
    const act = HANDOFF_ACTIONS.PREPARE_ARCHIVE;
    const ws = validateWorkspaceRoot(rawInput?.workspaceRoot, resolveAllowedWorkspaceRoots(upd, opts, rawInput), fsApi);
    if (!ws.ok) return failRes(act, ws.reason);
    const root = ws.workspaceReal;
    const hSnap = readSafeFile(fsApi, root, ['HANDOFF.md']);
    if (!hSnap.ok) return failRes(act, hSnap.reason);
    for (const segs of [['.agents'], ['.agents', 'handoffs']]) {
      const c = inspectChildChain(fsApi, root, segs, 'dir');
      if (!c.ok) return failRes(act, c.reason);
    }
    const lSnap = readSafeFile(fsApi, root, ['.agents', 'rules', 'lessons.md']);
    if (!lSnap.ok) return failRes(act, lSnap.reason);

    let archivePath = null;
    if (hSnap.exists) {
      const dir = ensureSafeSubdirs(fsApi, root, ['.agents', 'handoffs']);
      if (!dir.ok) return failRes(act, dir.reason);
      const wr = writeArchiveWx(fsApi, dir.dirPath, root, formatStamp(nowFn()), hSnap.buf);
      if (!wr.ok) return failRes(act, wr.reason);
      archivePath = wr.archivePath;
    }
    const runId = typeof rawInput?.runId === 'string' && /^[A-Za-z0-9._:-]{4,64}$/.test(rawInput.runId.trim())
      ? rawInput.runId.trim()
      : `ho-${nowFn()}-${crypto.randomBytes(4).toString('hex')}`;
    return {
      ok: true, action: act, runId, workspaceRoot: root, archivePath,
      baseline: {
        existed: hSnap.exists, mtimeMs: hSnap.mtimeMs, sha256: hSnap.sha256, size: hSnap.size,
        lessonsExisted: lSnap.exists, lessonsMtimeMs: lSnap.mtimeMs, lessonsSha256: lSnap.sha256,
      },
    };
  }

  function pollStatus(upd, rawArg = {}) {
    const rawInput = unwrapInput(rawArg);
    const act = HANDOFF_ACTIONS.POLL_STATUS;
    const runId = typeof rawInput?.runId === 'string' ? rawInput.runId.trim() : '';
    const ws = validateWorkspaceRoot(rawInput?.workspaceRoot, resolveAllowedWorkspaceRoots(upd, opts, rawInput), fsApi);
    if (!ws.ok) return failRes(act, ws.reason, { runId });
    const root = ws.workspaceReal;
    const hSnap = readSafeFile(fsApi, root, ['HANDOFF.md']);
    if (!hSnap.ok) return failRes(act, hSnap.reason, { runId });
    const lSnap = readSafeFile(fsApi, root, ['.agents', 'rules', 'lessons.md']);
    if (!lSnap.ok) return failRes(act, lSnap.reason, { runId });

    const base = rawInput?.baseline && typeof rawInput.baseline === 'object' ? rawInput.baseline : {};
    const baseExisted = Boolean(base.existed), baseMtime = Number(base.mtimeMs) || 0, baseSha = String(base.sha256 || '');
    const lBaseEx = Boolean(base.lessonsExisted), lBaseMt = Number.isFinite(Number(base.lessonsMtimeMs)) && Number(base.lessonsMtimeMs) > 0 ? Number(base.lessonsMtimeMs) : 0, lBaseSha = String(base.lessonsSha256 || '');
    const lessonsUpdated = Boolean(lSnap.exists && lSnap.size > 0 && (!lBaseEx || (lSnap.mtimeMs >= lBaseMt && lSnap.sha256 !== lBaseSha)));

    const lSec = lessonsUpdated ? scanSecretPatterns(lSnap.text) : { detected: false };
    if (!hSnap.exists) {
      const lWarn = Boolean(lSec.detected);
      return { ok: true, action: act, runId, ready: false, stable: false, mtimeMs: 0, sha256: '', size: 0, secretWarning: lWarn, lessonsUpdated, observation: null, reason: lWarn ? 'secret_detected' : 'not_created' };
    }
    const nowAt = nowFn();
    const prev = rawInput?.prevObservation && typeof rawInput.prevObservation === 'object' ? rawInput.prevObservation : null;
    const samePrev = Boolean(prev && Number.isFinite(Number(prev.at)) && Number(prev.size) === hSnap.size && String(prev.sha256 || '') === hSnap.sha256);
    const obsAt = samePrev ? Number(prev.at) : nowAt;
    const observation = { at: obsAt, size: hSnap.size, sha256: hSnap.sha256 };
    const stable = Boolean(samePrev && nowAt - obsAt >= quietMs);
    const mtimeOk = !baseExisted || hSnap.mtimeMs > baseMtime || (hSnap.mtimeMs >= baseMtime && hSnap.sha256 !== baseSha);
    const hashOk = !baseExisted ? Boolean(hSnap.sha256) : hSnap.sha256 !== baseSha;
    const hChanged = mtimeOk && hashOk;
    const structureOk = hSnap.size >= HANDOFF_MIN_BYTES && /^#\s+/m.test(hSnap.text) && /^##\s+/m.test(hSnap.text);
    const hSec = hChanged ? scanSecretPatterns(hSnap.text) : { detected: false };
    const secretWarning = Boolean(hSec.detected || lSec.detected);

    let reason = 'ready', ready = false;
    if (lessonsUpdated && lSec.detected) reason = 'secret_detected';
    else if (!mtimeOk) reason = 'unchanged_mtime';
    else if (!hashOk) reason = 'unchanged_hash';
    else if (secretWarning) reason = 'secret_detected';
    else if (!structureOk) reason = hSnap.size < HANDOFF_MIN_BYTES ? 'too_small' : 'invalid_structure';
    else if (!stable) reason = 'settling';
    else ready = true;

    return { ok: true, action: act, runId, ready, stable, mtimeMs: hSnap.mtimeMs, sha256: hSnap.sha256, size: hSnap.size, secretWarning, lessonsUpdated, observation, reason };
  }

  function launchGeminiEscape(upd, rawArg = {}) {
    const rawInput = unwrapInput(rawArg);
    const act = HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE;
    const exeChk = inspectGeminiExe(fsApi, opts);
    const ws = validateWorkspaceRoot(rawInput?.workspaceRoot, resolveAllowedWorkspaceRoots(upd, opts, rawInput), fsApi);
    if (!ws.ok) {
      return failRes(act, ws.reason, { launched: false, geminiInstalled: exeChk.installed, handoffFresh: false, brief: '' });
    }
    const root = ws.workspaceReal;
    const hSnap = readSafeFile(fsApi, root, ['HANDOFF.md']);
    if (!hSnap.ok) {
      return failRes(act, hSnap.reason, { launched: false, geminiInstalled: exeChk.installed, handoffFresh: false, brief: '' });
    }
    const nowAt = nowFn();
    const handoffFresh = Boolean(hSnap.exists && nowAt - hSnap.mtimeMs <= HANDOFF_FRESH_MS);
    const brief = buildEscapeBrief(root, hSnap, nowAt, rawInput);
    if (rawInput?.dryCheck === true) {
      return { ok: true, action: act, launched: false, geminiInstalled: exeChk.installed, handoffFresh, brief, reason: exeChk.installed ? (handoffFresh ? 'fresh_ready' : 'stale_or_missing') : exeChk.reason };
    }
    if (!exeChk.installed) return failRes(act, exeChk.reason, { launched: false, geminiInstalled: false, handoffFresh, brief });
    try {
      const child = spawnFn(exeChk.exePath, [], { detached: true, stdio: 'ignore', windowsHide: false });
      child?.on?.('error', () => {});
      child?.unref?.();
    } catch {
      return failRes(act, 'spawn_failed', { launched: false, geminiInstalled: true, handoffFresh, brief });
    }
    return { ok: true, action: act, launched: true, geminiInstalled: true, handoffFresh, brief, reason: 'launched' };
  }

  const handleAction = (upd, rawArg = {}) => {
    const rawInput = unwrapInput(rawArg);
    if (rawInput?.action === HANDOFF_ACTIONS.PREPARE_ARCHIVE) return prepareArchive(upd, rawInput);
    if (rawInput?.action === HANDOFF_ACTIONS.POLL_STATUS) return pollStatus(upd, rawInput);
    if (rawInput?.action === HANDOFF_ACTIONS.LAUNCH_GEMINI_ESCAPE) return launchGeminiEscape(upd, rawInput);
    return failRes(String(rawInput?.action || ''), 'unknown_handoff_action');
  };
  return { prepareArchive, pollStatus, launchGeminiEscape, handleAction };
}

const defaultRpc = createHandoffFsmRpc();
export function handleHandoffRepoAction(upd, rawInput = {}, opts = null) {
  return (opts && typeof opts === 'object' ? createHandoffFsmRpc(opts) : defaultRpc).handleAction(upd, rawInput);
}
