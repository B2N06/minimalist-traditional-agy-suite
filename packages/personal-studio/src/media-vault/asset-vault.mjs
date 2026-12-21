// Minimalist Traditional-Color agy suite — Phase 4 Project Asset Provenance Vault (.meta.json).
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { redactSecrets } from '../hooks/session-handoff-detect.mjs';
import { MEDIA_TYPES } from './media-router.mjs';

const VAULT_REL_SEGS = Object.freeze(['assets', 'studio-vault']);
const SAFE_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const SAFE_MEDIA_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const MAX_META_BYTES = 256 * 1024;
export const MAX_ASSET_BYTES = 50 * 1024 * 1024;

function isBadPath(s) {
  return typeof s !== 'string' || !s.trim() || /[\0\r\n]/.test(s) || /^[\\/]{2}/.test(s.trim());
}

function normCmp(p) {
  return process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
}

function isInside(rootReal, targetReal) {
  const r = normCmp(rootReal);
  const t = normCmp(targetReal);
  return t === r || t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}

function verifyNoSymlinkAncestors(absPath, fsApi = fs) {
  const abs = path.resolve(absPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  let lastSt = null;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    let st;
    try {
      st = fsApi.lstatSync(cur);
    } catch (e) {
      if (e?.code === 'ENOENT') return { exists: false, stat: null };
      throw e;
    }
    if (st.isSymbolicLink()) throw new Error(`symlink_rejected: ${cur}`);
    lastSt = st;
  }
  return { exists: true, stat: lastSt };
}

function assertNoSymlinkChain(rootReal, relSegments, fsApi = fs) {
  let cur = rootReal;
  for (const seg of relSegments) {
    if (!seg || seg === '.' || seg === '..' || /[\\/\0]/.test(seg)) {
      throw new Error(`Invalid vault segment: ${seg}`);
    }
    cur = path.join(cur, seg);
    let st = null;
    try {
      st = fsApi.lstatSync(cur);
    } catch (e) {
      if (e?.code !== 'ENOENT') throw e;
    }
    if (st) {
      if (st.isSymbolicLink()) throw new Error(`Symlink rejected in vault: ${cur}`);
      if (!isInside(rootReal, fsApi.realpathSync(cur))) throw new Error(`Path traversal rejected: ${cur}`);
    }
  }
  return cur;
}

function safeFileName(rawName, fallbackExt = '.bin') {
  const base = path.basename(String(rawName || 'asset')).replace(/[^A-Za-z0-9._\-\u4e00-\u9fff]/g, '_');
  let cleaned = base.replace(/^\.+/, '').slice(0, 96) || 'asset';
  if (cleaned.toLowerCase().endsWith('.meta.json')) cleaned += '.dat';
  return path.extname(cleaned) ? cleaned : cleaned + fallbackExt;
}

function redactRecursive(val, depth = 0) {
  if (depth > 8 || val === null || val === undefined) return val;
  if (typeof val === 'string') return redactSecrets(val);
  if (Array.isArray(val)) return val.slice(0, 64).map((x) => redactRecursive(x, depth + 1));
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = redactRecursive(v, depth + 1);
    }
    return out;
  }
  return val;
}

function resolveValidatedProjectRoot(projectRoot, fsApi = fs) {
  if (isBadPath(projectRoot) || !path.isAbsolute(projectRoot.trim())) {
    throw new Error('invalid_project_root');
  }
  const abs = path.resolve(projectRoot.trim());
  const chk = verifyNoSymlinkAncestors(abs, fsApi);
  if (!chk.exists || !chk.stat?.isDirectory()) throw new Error('project_root_symlink_or_not_dir');
  return fsApi.realpathSync(abs);
}

export function recordVaultAsset(projectRoot, entry = {}, opts = {}) {
  const fsApi = opts.fs || fs;
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const rootReal = resolveValidatedProjectRoot(projectRoot, fsApi);

  const mediaType = String(entry.mediaType || '').trim().toLowerCase();
  if (!MEDIA_TYPES.includes(mediaType)) throw new Error(`invalid_media_type: ${mediaType}`);

  const typeDir = assertNoSymlinkChain(rootReal, [...VAULT_REL_SEGS, mediaType], fsApi);
  fsApi.mkdirSync(typeDir, { recursive: true });
  const typeDirReal = fsApi.realpathSync(typeDir);
  if (!isInside(rootReal, typeDirReal)) throw new Error('vault_dir_escape');

  const rawId = entry.id !== undefined && entry.id !== null && String(entry.id).trim() !== ''
    ? String(entry.id).trim()
    : `asset-${nowMs}-${crypto.randomBytes(3).toString('hex')}`;
  if (!SAFE_ID_RE.test(rawId)) throw new Error(`invalid_asset_id: ${rawId}`);
  const id = rawId;

  const allowedSourceRoots = [
    rootReal,
    ...(Array.isArray(opts.allowedSourceRoots)
      ? opts.allowedSourceRoots.map((r) => {
          try { return fsApi.realpathSync(path.resolve(r)); } catch { return path.resolve(r); }
        })
      : []),
  ];

  let storedFilePath = '';
  let sha256 = '';
  let sizeBytes = 0;

  if (entry.sourceFilePath) {
    const rawSrc = String(entry.sourceFilePath).trim();
    if (isBadPath(rawSrc) || !path.isAbsolute(rawSrc)) throw new Error('invalid_source_file_path');
    const srcAbs = path.resolve(rawSrc);
    const srcChk = verifyNoSymlinkAncestors(srcAbs, fsApi);
    if (!srcChk.exists || !srcChk.stat?.isFile()) throw new Error('source_file_symlink_or_not_file');
    const srcReal = fsApi.realpathSync(srcAbs);
    if (!allowedSourceRoots.some((r) => isInside(r, srcReal))) {
      throw new Error('source_file_outside_allowed_roots');
    }
    if (srcChk.stat.size > (opts.maxAssetBytes || MAX_ASSET_BYTES)) {
      throw new Error('source_file_exceeds_size_limit');
    }
    const buf = fsApi.readFileSync(srcReal);
    sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    sizeBytes = buf.length;
    const fname = safeFileName(entry.fileName || path.basename(srcReal), path.extname(srcReal) || '.bin');
    const dest = path.resolve(typeDirReal, `${id}-${fname}`);
    if (!isInside(typeDirReal, dest)) throw new Error('vault_dest_escape');
    fsApi.writeFileSync(dest, buf, { flag: 'wx' });
    storedFilePath = dest;
  } else if (typeof entry.content === 'string' || Buffer.isBuffer(entry.content)) {
    const buf = Buffer.isBuffer(entry.content) ? entry.content : Buffer.from(entry.content, 'utf8');
    if (buf.length > (opts.maxAssetBytes || MAX_ASSET_BYTES)) {
      throw new Error('asset_content_exceeds_size_limit');
    }
    sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    sizeBytes = buf.length;
    const fname = safeFileName(entry.fileName || `${id}.txt`, '.txt');
    const dest = path.resolve(typeDirReal, `${id}-${fname}`);
    if (!isInside(typeDirReal, dest)) throw new Error('vault_dest_escape');
    fsApi.writeFileSync(dest, buf, { flag: 'wx' });
    storedFilePath = dest;
  }

  const flowMediaId = entry.flowMediaId && SAFE_MEDIA_ID_RE.test(String(entry.flowMediaId).trim())
    ? String(entry.flowMediaId).trim()
    : null;
  const meta = {
    schema: 'personal-studio-asset-meta@v1',
    id,
    createdAt: new Date(nowMs).toISOString(),
    project: path.basename(rootReal),
    mediaType,
    engine: String(entry.engine || 'builtin'),
    model: String(entry.model || 'unknown'),
    prompt: redactSecrets(String(entry.prompt || '')),
    params: entry.params && typeof entry.params === 'object' ? redactRecursive(entry.params) : {},
    creditsSpent:
      typeof entry.creditsSpent !== 'boolean' && entry.creditsSpent !== null && entry.creditsSpent !== undefined && entry.creditsSpent !== '' && Number.isFinite(Number(entry.creditsSpent))
        ? Math.max(0, Number(entry.creditsSpent))
        : 0,
    flowMediaId,
    sourceAssetId: entry.sourceAssetId && SAFE_ID_RE.test(String(entry.sourceAssetId).trim()) ? String(entry.sourceAssetId).trim() : null,
    filePath: storedFilePath || (!isBadPath(entry.externalPath) ? redactSecrets(String(entry.externalPath).trim()) : ''),
    sizeBytes,
    sha256: sha256 || null,
  };

  const metaPath = path.resolve(typeDirReal, `${id}.meta.json`);
  if (!isInside(typeDirReal, metaPath)) {
    if (storedFilePath) {
      try { fsApi.unlinkSync(storedFilePath); } catch {}
    }
    throw new Error('vault_meta_escape');
  }
  try {
    fsApi.writeFileSync(metaPath, JSON.stringify(meta, null, 2) + '\n', { flag: 'wx' });
  } catch (err) {
    if (storedFilePath) {
      try { fsApi.unlinkSync(storedFilePath); } catch {}
    }
    throw err;
  }
  return { ok: true, id, metaPath, filePath: meta.filePath, meta };
}

export function listVaultAssets(projectRoot, filter = {}, opts = {}) {
  const fsApi = opts.fs || fs;
  const rootReal = resolveValidatedProjectRoot(projectRoot, fsApi);
  const vaultRoot = assertNoSymlinkChain(rootReal, VAULT_REL_SEGS, fsApi);
  if (!fsApi.existsSync(vaultRoot)) {
    return { ok: true, project: path.basename(rootReal), workspacePath: rootReal, vaultRoot, total: 0, assets: [] };
  }
  const st = fsApi.lstatSync(vaultRoot);
  if (st.isSymbolicLink() || !st.isDirectory()) throw new Error('vault_root_symlink');
  if (!isInside(rootReal, fsApi.realpathSync(vaultRoot))) throw new Error('vault_root_escape');

  const wantType = filter.mediaType ? String(filter.mediaType).toLowerCase() : '';
  const wantEngine = filter.engine ? String(filter.engine).toLowerCase() : '';
  const query = filter.query ? String(filter.query).toLowerCase() : '';

  const assets = [];
  for (const mt of MEDIA_TYPES) {
    if (wantType && mt !== wantType) continue;
    const sub = path.join(vaultRoot, mt);
    let subSt = null;
    try { subSt = fsApi.lstatSync(sub); } catch (e) { if (e?.code !== 'ENOENT') continue; }
    if (!subSt || subSt.isSymbolicLink() || !subSt.isDirectory()) continue;
    if (!isInside(rootReal, fsApi.realpathSync(sub))) continue;
    for (const ent of fsApi.readdirSync(sub, { withFileTypes: true })) {
      if (!ent.isFile() || !ent.name.endsWith('.meta.json')) continue;
      const mp = path.join(sub, ent.name);
      try {
        const mSt = fsApi.lstatSync(mp);
        if (mSt.isSymbolicLink() || !mSt.isFile() || mSt.size > MAX_META_BYTES) continue;
        const parsed = JSON.parse(fsApi.readFileSync(mp, 'utf8'));
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) continue;
        const meta = redactRecursive(parsed);
        if (wantEngine && String(meta.engine || '').toLowerCase() !== wantEngine) continue;
        if (query) {
          const hay = `${meta.id} ${meta.prompt} ${meta.model} ${meta.flowMediaId || ''}`.toLowerCase();
          if (!hay.includes(query)) continue;
        }
        assets.push({ ...meta, metaPath: mp });
      } catch {}
    }
  }

  assets.sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  return { ok: true, project: path.basename(rootReal), workspacePath: rootReal, vaultRoot, total: assets.length, assets };
}

export function buildAssetFollowupAction(meta, action) {
  if (!meta || typeof meta !== 'object') return { ok: false, reason: 'missing_asset_meta' };
  const act = String(action || '').trim().toLowerCase();
  const safePrompt = redactSecrets(String(meta.prompt || '')).replace(/[\0\r\n]+/g, ' ').trim();
  const safeMediaId = meta.flowMediaId && SAFE_MEDIA_ID_RE.test(String(meta.flowMediaId)) ? String(meta.flowMediaId) : null;
  const rawPath = !isBadPath(meta.filePath) ? String(meta.filePath).trim() : '';
  const safePath = rawPath && path.isAbsolute(rawPath) && !rawPath.startsWith('-') ? rawPath : '';
  const targetSubcmd = String(meta.mediaType || '').toLowerCase() === 'video' ? 'video' : 'image';

  if (act === 'reuse_prompt') {
    return { ok: true, action: act, prompt: safePrompt, sourceAssetId: meta.id };
  }
  if (act === 'flow_upscale') {
    const target = safeMediaId || safePath;
    if (!target) return { ok: false, action: act, reason: 'missing_media_target', sourceAssetId: meta.id };
    const argv = ['gflow', targetSubcmd, 'upscale', target];
    return {
      ok: true,
      action: act,
      engine: 'flow',
      mcpServer: 'gflow',
      sourceAssetId: meta.id,
      flowMediaId: safeMediaId,
      filePath: safePath,
      argv,
    };
  }
  if (act === 'flow_i2v') {
    if (!safePath) return { ok: false, action: act, reason: 'missing_source_image_path', sourceAssetId: meta.id };
    const promptArg = safePrompt.replace(/^-+/, '').trim().slice(0, 240) || 'Animate this frame smoothly';
    const argv = ['gflow', 'video', 'generate', promptArg, '--initial-frame', safePath];
    return {
      ok: true,
      action: act,
      engine: 'flow',
      mcpServer: 'gflow',
      sourceAssetId: meta.id,
      filePath: safePath,
      prompt: safePrompt,
      argv,
    };
  }
  return { ok: false, reason: 'unknown_followup_action' };
}
