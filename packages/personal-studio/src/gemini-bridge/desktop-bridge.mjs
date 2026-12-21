// Minimalist Traditional-Color agy suite — Phase 3 Gemini.exe Side-by-Side Split-Screen & CUA Bridge.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { redactSecrets } from '../hooks/session-handoff-detect.mjs';

const MAX_PAYLOAD_CHARS = 8000;

function assertNoSymlinkAncestors(targetPath, fsApi = fs) {
  const abs = path.resolve(targetPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    let st;
    try { st = fsApi.lstatSync(cur); } catch (e) { if (e?.code === 'ENOENT') return; throw e; }
    if (st.isSymbolicLink()) throw new Error('symlink_rejected');
  }
}

function writeRelayAtomicSafe(relayFile, data, fsApi = fs) {
  assertNoSymlinkAncestors(relayFile, fsApi);
  fsApi.mkdirSync(path.dirname(relayFile), { recursive: true });
  const tmp = `${relayFile}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  try {
    fsApi.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
    fsApi.renameSync(tmp, relayFile);
  } catch (err) {
    try { fsApi.unlinkSync(tmp); } catch {}
    throw err;
  }
}

function isBadPath(s) {
  return typeof s !== 'string' || !s.trim() || /[\0\r\n]/.test(s) || /^[\\/]{2}/.test(s.trim());
}

export function resolveDefaultGeminiExe(env = process.env) {
  const localApp = typeof env?.LOCALAPPDATA === 'string' ? env.LOCALAPPDATA.trim() : '';
  return localApp ? path.join(localApp, 'Google', 'Gemini', 'Gemini.exe') : '';
}

export function inspectGeminiDesktopExe(opts = {}) {
  const fsApi = opts.fs || fs;
  const rawExe = typeof opts.geminiExePath === 'string' ? opts.geminiExePath.trim() : resolveDefaultGeminiExe(opts.env);
  if (!rawExe || isBadPath(rawExe) || /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(rawExe) || !path.isAbsolute(rawExe)) {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const abs = path.resolve(rawExe);
  if (path.basename(abs).toLowerCase() !== 'gemini.exe') {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  let st = null;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    try {
      st = fsApi.lstatSync(cur);
    } catch (e) {
      return { installed: false, exePath: '', reason: e?.code === 'ENOENT' ? 'gemini_not_installed' : 'gemini_stat_failed' };
    }
    if (st.isSymbolicLink()) return { installed: false, exePath: '', reason: 'gemini_symlink_rejected' };
    if (i < segs.length - 1 && !st.isDirectory()) return { installed: false, exePath: '', reason: 'gemini_symlink_rejected' };
  }
  if (!st || !st.isFile()) return { installed: false, exePath: '', reason: 'gemini_not_file' };
  try {
    const real = fsApi.realpathSync(abs);
    if (path.basename(real).toLowerCase() !== 'gemini.exe') return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
    return { installed: true, exePath: real, reason: 'ok' };
  } catch {
    return { installed: false, exePath: '', reason: 'gemini_realpath_failed' };
  }
}

export function computeSplitFrames(screen = {}) {
  const w = Number.isFinite(Number(screen.width)) && Number(screen.width) >= 800 ? Math.round(Number(screen.width)) : 1920;
  const h = Number.isFinite(Number(screen.height)) && Number(screen.height) >= 600 ? Math.round(Number(screen.height)) : 1040;
  const half = Math.floor(w / 2);
  return {
    antigravity: { x: 0, y: 0, width: half, height: h },
    gemini: { x: half, y: 0, width: w - half, height: h },
  };
}

export function buildDesktopRelayPlan(input = {}, opts = {}) {
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const exeChk = inspectGeminiDesktopExe(opts);
  const frames = computeSplitFrames(input.screen || opts.screen);
  const rawText = String(input.draft || input.selection || input.handoff || '').trim();
  const redacted = redactSecrets(rawText).slice(0, MAX_PAYLOAD_CHARS);
  const autoSend = input.autoSend === true; // Semi-auto by default: paste into Gemini composer without forced Enter unless explicitly requested

  const cuaSteps = [
    { tool: 'cua-driver:list_windows', args: { filter: 'Gemini' } },
    { tool: 'cua-driver:set_window_frame', args: { app: 'Antigravity', ...frames.antigravity } },
    { tool: 'cua-driver:bring_to_front', args: { app: 'Gemini' } },
    { tool: 'cua-driver:set_window_frame', args: { app: 'Gemini', ...frames.gemini } },
  ];
  if (redacted) {
    cuaSteps.push({ tool: 'cua-driver:clipboard_write', args: { text: redacted } });
    cuaSteps.push({ tool: 'cua-driver:hotkey', args: { keys: ['ctrl', 'v'] } });
    if (autoSend) cuaSteps.push({ tool: 'cua-driver:press_key', args: { key: 'enter' } });
  }

  return {
    ok: true,
    createdAt: nowMs,
    geminiInstalled: exeChk.installed,
    geminiExePath: exeChk.exePath,
    reason: exeChk.reason,
    autoSend,
    frames,
    payload: redacted,
    cuaSteps,
  };
}

export function launchGeminiSplitScreen(input = {}, opts = {}) {
  const fsApi = opts.fs || fs;
  const spawnFn = typeof opts.spawn === 'function' ? opts.spawn : spawn;
  const plan = buildDesktopRelayPlan(input, opts);

  let launched = false;
  if (input.dryRun !== true) {
    if (!plan.geminiInstalled) {
      return { ...plan, ok: false, launched: false };
    }
    try {
      const child = spawnFn(plan.geminiExePath, [], { detached: true, stdio: 'ignore', windowsHide: false });
      if (typeof child?.on === 'function') child.on('error', () => {});
      child?.unref?.();
      launched = true;
    } catch {
      return { ...plan, ok: false, launched: false, reason: 'spawn_failed' };
    }
  }

  const stateDir = opts.stateDir || path.join(os.homedir(), '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const relayFile = path.join(stateDir, 'gemini-relay.json');
  const entry = {
    id: `relay-${plan.createdAt}`,
    createdAt: plan.createdAt,
    direction: 'to_gemini',
    launched,
    payloadPreview: plan.payload.slice(0, 240),
    payload: plan.payload,
    reply: null,
  };
  if (input.persist !== false) {
    try {
      assertNoSymlinkAncestors(stateDir, fsApi);
      fsApi.mkdirSync(stateDir, { recursive: true });
      let prev = { history: [] };
      try {
        const st = fsApi.lstatSync(relayFile);
        if (st.isSymbolicLink()) throw new Error('symlink_rejected');
        if (st.isFile()) prev = JSON.parse(fsApi.readFileSync(relayFile, 'utf8'));
      } catch (e) {
        if (e?.message === 'symlink_rejected') throw e;
      }
      const history = [entry, ...(Array.isArray(prev?.history) ? prev.history : [])].slice(0, 30);
      writeRelayAtomicSafe(relayFile, { latestId: entry.id, history }, fsApi);
    } catch (err) {
      if (err?.message === 'symlink_rejected') return { ...plan, ok: false, launched, reason: 'symlink_rejected' };
    }
  }

  return { ...plan, launched, relayId: entry.id };
}

export function recordGeminiReturnReply(replyText, opts = {}) {
  const fsApi = opts.fs || fs;
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const stateDir = opts.stateDir || path.join(os.homedir(), '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const relayFile = path.join(stateDir, 'gemini-relay.json');
  const sanitized = redactSecrets(String(replyText || '').trim()).slice(0, MAX_PAYLOAD_CHARS);
  if (!sanitized) return { ok: false, reason: 'empty_reply' };

  try {
    assertNoSymlinkAncestors(stateDir, fsApi);
  } catch {
    return { ok: false, reason: 'symlink_rejected' };
  }
  fsApi.mkdirSync(stateDir, { recursive: true });
  let prev = { history: [] };
  try {
    const st = fsApi.lstatSync(relayFile);
    if (st.isSymbolicLink()) return { ok: false, reason: 'symlink_rejected' };
    if (st.isFile()) prev = JSON.parse(fsApi.readFileSync(relayFile, 'utf8'));
  } catch {}
  const history = Array.isArray(prev?.history) ? prev.history : [];
  if (history.length > 0 && !history[0].reply) {
    history[0].reply = sanitized;
    history[0].returnedAt = nowMs;
  } else {
    history.unshift({ id: `relay-${nowMs}`, createdAt: nowMs, returnedAt: nowMs, direction: 'from_gemini', reply: sanitized });
  }
  writeRelayAtomicSafe(relayFile, { latestId: history[0].id, history: history.slice(0, 30) }, fsApi);
  return { ok: true, relayId: history[0].id, reply: sanitized };
}
