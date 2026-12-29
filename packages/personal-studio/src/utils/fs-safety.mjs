// Minimalist Traditional-Color agy suite — Shared zero-dep filesystem & security helpers for personal-studio.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { redactSecrets } from '../hooks/session-handoff-detect.mjs';

export const FORBIDDEN_KEYS = Object.freeze(new Set(['__proto__', 'constructor', 'prototype']));

export function normPathCmp(p) {
  const abs = path.resolve(p);
  return process.platform === 'win32' ? abs.toLowerCase() : abs;
}

export function isInsideDir(rootDir, targetPath) {
  const r = normPathCmp(rootDir);
  const t = normPathCmp(targetPath);
  return t === r || t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}

export function toStrictNum(v) {
  if (v === null || v === undefined || typeof v === 'boolean' || (typeof v === 'string' && !v.trim())) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

export function assertNoSymlinkAncestors(targetPath, fsApi = fs, errorCode = 'symlink_rejected') {
  const abs = path.resolve(targetPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    let st;
    try {
      st = fsApi.lstatSync(cur);
    } catch (e) {
      if (e?.code === 'ENOENT') return;
      throw e;
    }
    if (st.isSymbolicLink()) throw new Error(errorCode);
  }
}

export function writeTextAtomicSafe(filePath, text, fsApi = fs) {
  assertNoSymlinkAncestors(filePath, fsApi);
  fsApi.mkdirSync(path.dirname(filePath), { recursive: true });
  try {
    const st = fsApi.lstatSync(filePath);
    if (st.isSymbolicLink()) throw new Error('symlink_rejected');
  } catch (e) {
    if (e?.code !== 'ENOENT') throw e;
  }
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  try {
    fsApi.writeFileSync(tmp, text, 'utf8');
    fsApi.renameSync(tmp, filePath);
  } catch (err) {
    try { fsApi.unlinkSync(tmp); } catch {}
    throw err;
  }
}

export function writeJsonAtomicSafe(filePath, obj, fsApi = fs) {
  writeTextAtomicSafe(filePath, JSON.stringify(obj, null, 2) + '\n', fsApi);
}

export function redactRecursive(val, depth = 0) {
  if (depth > 8 || val === null || val === undefined) return val;
  if (typeof val === 'string') return redactSecrets(val);
  if (Array.isArray(val)) return val.slice(0, 64).map((x) => redactRecursive(x, depth + 1));
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (FORBIDDEN_KEYS.has(k)) continue;
      out[k] = redactRecursive(v, depth + 1);
    }
    return out;
  }
  return val;
}

export function isRegularFileSafe(filePath, fsApi = fs) {
  if (!filePath || typeof filePath !== 'string') return false;
  try {
    if (typeof fsApi.lstatSync === 'function') {
      const st = fsApi.lstatSync(filePath);
      return Boolean(st && !st.isSymbolicLink() && st.isFile());
    }
    return Boolean(fsApi.existsSync?.(filePath));
  } catch {
    return false;
  }
}

export function resolveGflowBin(opts = {}, fsApi = fs) {
  const env = opts.env || process.env;
  if (opts.gflowBin) return opts.gflowBin;
  if (env.GFLOW_BIN_PATH) return env.GFLOW_BIN_PATH;
  const exe = process.platform === 'win32' ? 'gflow.exe' : 'gflow';
  for (const dir of String(env.PATH || '').split(path.delimiter).filter(Boolean)) {
    const cand = path.join(dir, exe);
    if (isRegularFileSafe(cand, fsApi)) return cand;
  }
  return 'D:\\视频\\.venv\\Scripts\\gflow.exe';
}
