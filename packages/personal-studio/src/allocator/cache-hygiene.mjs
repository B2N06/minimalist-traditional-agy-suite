// Minimalist Traditional-Color agy suite — Phase 2 Orphan IndexedDB Loopback Cache Hygiene Engine.
// Scans AppData\Roaming\Antigravity\IndexedDB\http(s)_127.0.0.1_* ephemeral port dirs; dry-run default; reversible quarantine on apply.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const LOOPBACK_IDB_RE = /^https?_(?:127\.0\.0\.1|localhost)_(\d+)\.indexeddb\.leveldb$/i;
export const DEFAULT_MIN_AGE_MS = 24 * 3600 * 1000;
const LOG_TAIL_BYTES = 4096;

function normCmp(p) {
  return process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
}

function isInside(rootDir, targetPath) {
  const r = normCmp(rootDir);
  const t = normCmp(targetPath);
  return t === r || t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}

function readTailBounded(filePath, maxBytes, fsApi = fs) {
  let fd;
  try {
    const st = fsApi.lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile()) return '';
    const size = Number(st.size) || 0;
    if (size === 0) return '';
    const len = Math.min(size, maxBytes);
    const start = Math.max(0, size - len);
    fd = fsApi.openSync(filePath, 'r');
    const buf = Buffer.allocUnsafe(len);
    const n = fsApi.readSync(fd, buf, 0, len, start);
    return buf.subarray(0, n).toString('utf8');
  } catch {
    return '';
  } finally {
    if (fd !== undefined) {
      try { fsApi.closeSync(fd); } catch {}
    }
  }
}

function dirStatsRecursive(dirPath, fsApi = fs) {
  let totalBytes = 0;
  let fileCount = 0;
  let latestMtimeMs = 0;
  const stack = [dirPath];
  while (stack.length > 0) {
    const cur = stack.pop();
    let st;
    try {
      st = fsApi.lstatSync(cur);
    } catch {
      continue;
    }
    if (st.isSymbolicLink()) continue;
    if (st.mtimeMs > latestMtimeMs) latestMtimeMs = st.mtimeMs;
    if (st.isFile()) {
      totalBytes += st.size;
      fileCount += 1;
      continue;
    }
    if (st.isDirectory()) {
      let ents = [];
      try {
        ents = fsApi.readdirSync(cur, { withFileTypes: true });
      } catch {}
      for (const e of ents) stack.push(path.join(cur, e.name));
    }
  }
  return { totalBytes, fileCount, latestMtimeMs };
}

function assertNoSymlinkAncestors(targetPath, fsApi = fs) {
  const abs = path.resolve(targetPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    let st;
    try { st = fsApi.lstatSync(cur); } catch (e) { if (e?.code === 'ENOENT') return; throw e; }
    if (st.isSymbolicLink()) throw new Error(`symlink_rejected: ${cur}`);
  }
}

function copyDirNoSymlinks(srcDir, dstDir, fsApi = fs) {
  fsApi.mkdirSync(dstDir, { recursive: true });
  for (const ent of fsApi.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    const st = fsApi.lstatSync(s);
    if (st.isSymbolicLink()) throw new Error(`symlink_rejected: ${s}`);
    if (st.isDirectory()) copyDirNoSymlinks(s, d, fsApi);
    else if (st.isFile()) fsApi.copyFileSync(s, d);
  }
}

function moveDirExdevSafe(src, dst, fsApi = fs) {
  try {
    fsApi.renameSync(src, dst);
  } catch (err) {
    if (err?.code !== 'EXDEV' || typeof fsApi.copyFileSync !== 'function' || typeof fsApi.rmSync !== 'function') throw err;
    try {
      copyDirNoSymlinks(src, dst, fsApi);
      fsApi.rmSync(src, { recursive: true, force: true });
    } catch (mvErr) {
      try { if (fsApi.existsSync(dst)) fsApi.rmSync(dst, { recursive: true, force: true }); } catch {}
      throw mvErr;
    }
  }
}

export function detectActiveProtectedPorts(opts = {}) {
  const ports = new Set();
  if (Array.isArray(opts.activePorts)) {
    for (const p of opts.activePorts) {
      const n = Number(p);
      if (Number.isInteger(n) && n > 0) ports.add(n);
    }
  }
  const lsAddr = String(opts.lsAddress ?? process.env.ANTIGRAVITY_LS_ADDRESS ?? '').trim();
  const mLs = /:(\d+)(?:\/|$)/.exec(lsAddr);
  if (mLs) ports.add(Number(mLs[1]));

  const fsApi = opts.fs || fs;
  const prismLog = opts.prismDaemonLog || path.join(os.homedir(), '.gemini', 'config', 'plugins', 'obsidian-prism', 'daemon.log');
  const tail = readTailBounded(prismLog, 32768, fsApi);
  for (const m of tail.matchAll(/(?:activePort=|127\.0\.0\.1:|localhost:)(\d{4,5})/gi)) {
    ports.add(Number(m[1]));
  }
  return ports;
}

export function scanOrphanIndexedDbCaches(opts = {}) {
  const fsApi = opts.fs || fs;
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const minAgeMs = Number.isFinite(opts.minAgeMs) ? Math.max(0, opts.minAgeMs) : DEFAULT_MIN_AGE_MS;
  const appData = opts.appDataDir || process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const indexedDbDir = opts.indexedDbDir || path.join(appData, 'Antigravity', 'IndexedDB');
  const protectedPorts = detectActiveProtectedPorts(opts);

  if (!fsApi.existsSync(indexedDbDir)) {
    return {
      ok: true,
      indexedDbDir,
      protectedPorts: [...protectedPorts].sort((a, b) => a - b),
      totalLoopbackDirs: 0,
      reclaimableCount: 0,
      reclaimableBytes: 0,
      reclaimableMB: 0,
      skippedActiveCount: 0,
      skippedRecentCount: 0,
      candidates: [],
      skipped: [],
    };
  }
  assertNoSymlinkAncestors(indexedDbDir, fsApi);

  const ents = fsApi.readdirSync(indexedDbDir, { withFileTypes: true });
  const candidates = [];
  const skipped = [];
  let totalLoopbackDirs = 0;

  for (const ent of ents) {
    if (!ent.isDirectory() && !ent.isSymbolicLink()) continue;
    const m = LOOPBACK_IDB_RE.exec(ent.name);
    if (!m) continue;
    totalLoopbackDirs += 1;
    const port = Number(m[1]);
    const fullPath = path.join(indexedDbDir, ent.name);
    let rootStat;
    try {
      rootStat = fsApi.lstatSync(fullPath);
    } catch {
      continue;
    }
    if (rootStat.isSymbolicLink()) {
      skipped.push({ name: ent.name, port, reason: 'symlink_rejected' });
      continue;
    }
    const stats = dirStatsRecursive(fullPath, fsApi);
    const ageMs = Math.max(0, nowMs - (stats.latestMtimeMs || rootStat.mtimeMs));
    if (protectedPorts.has(port)) {
      skipped.push({ name: ent.name, port, bytes: stats.totalBytes, reason: 'active_port_protected' });
      continue;
    }
    if (ageMs < minAgeMs) {
      skipped.push({ name: ent.name, port, bytes: stats.totalBytes, ageHours: Math.round((ageMs / 3600000) * 10) / 10, reason: 'recently_modified' });
      continue;
    }
    candidates.push({
      name: ent.name,
      fullPath,
      port,
      bytes: stats.totalBytes,
      fileCount: stats.fileCount,
      ageHours: Math.round((ageMs / 3600000) * 10) / 10,
    });
  }

  candidates.sort((a, b) => b.bytes - a.bytes || a.name.localeCompare(b.name));
  const reclaimableBytes = candidates.reduce((acc, c) => acc + c.bytes, 0);

  return {
    ok: true,
    indexedDbDir,
    protectedPorts: [...protectedPorts].sort((a, b) => a - b),
    totalLoopbackDirs,
    reclaimableCount: candidates.length,
    reclaimableBytes,
    reclaimableMB: Math.round((reclaimableBytes / (1024 * 1024)) * 100) / 100,
    skippedActiveCount: skipped.filter((s) => s.reason === 'active_port_protected').length,
    skippedRecentCount: skipped.filter((s) => s.reason === 'recently_modified').length,
    candidates,
    skipped,
  };
}

export function cleanOrphanIndexedDbCaches(opts = {}) {
  const fsApi = opts.fs || fs;
  const dryRun = opts.dryRun !== false;
  const scan = scanOrphanIndexedDbCaches(opts);
  if (dryRun) {
    return { ok: true, mode: 'dry-run', quarantinedCount: 0, reclaimedBytes: 0, quarantineManifestPath: null, scan };
  }
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const stateDir = opts.stateDir || path.join(os.homedir(), '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const qDir = path.join(stateDir, 'quarantine', `idb-${nowMs}-${crypto.randomBytes(2).toString('hex')}`);
  assertNoSymlinkAncestors(qDir, fsApi);
  fsApi.mkdirSync(qDir, { recursive: true });

  const moved = [];
  const failed = [];
  for (const cand of scan.candidates) {
    const dest = path.join(qDir, cand.name);
    try {
      const st = fsApi.lstatSync(cand.fullPath);
      if (st.isSymbolicLink()) {
        failed.push({ name: cand.name, error: 'symlink_rejected' });
        continue;
      }
      moveDirExdevSafe(cand.fullPath, dest, fsApi);
      moved.push({ name: cand.name, from: cand.fullPath, to: dest, bytes: cand.bytes });
    } catch (err) {
      failed.push({ name: cand.name, error: err.message });
    }
  }

  const manifestPath = path.join(qDir, 'backup-manifest.json');
  fsApi.writeFileSync(
    manifestPath,
    JSON.stringify({ kind: 'indexeddb-quarantine-backup', createdAt: nowMs, indexedDbDir: scan.indexedDbDir, quarantineDir: qDir, moved, failed }, null, 2) + '\n',
    'utf8'
  );

  return {
    ok: failed.length === 0,
    mode: 'apply',
    quarantinedCount: moved.length,
    failedCount: failed.length,
    reclaimedBytes: moved.reduce((acc, m) => acc + m.bytes, 0),
    quarantineManifestPath: manifestPath,
    scan,
  };
}

export function restoreQuarantinedCaches(manifestPath, opts = {}) {
  const fsApi = opts.fs || fs;
  if (!manifestPath) return { ok: false, error: 'manifest_not_found' };
  try { assertNoSymlinkAncestors(manifestPath, fsApi); } catch { return { ok: false, error: 'manifest_symlink_rejected' }; }
  let mSt;
  try {
    mSt = fsApi.lstatSync(manifestPath);
  } catch {
    return { ok: false, error: 'manifest_not_found' };
  }
  if (mSt.isSymbolicLink() || !mSt.isFile()) return { ok: false, error: 'manifest_symlink_rejected' };

  let manifest;
  try {
    manifest = JSON.parse(fsApi.readFileSync(manifestPath, 'utf8'));
  } catch {
    return { ok: false, error: 'invalid_manifest_json' };
  }
  if (!manifest || manifest.kind !== 'indexeddb-quarantine-backup') return { ok: false, error: 'invalid_manifest' };

  const qDir = path.dirname(path.resolve(manifestPath));
  const hasExplicitIdb = Boolean(opts.indexedDbDir || opts.appDataDir);
  const appData = opts.appDataDir || process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming');
  const expectedIdbDir = path.resolve(opts.indexedDbDir || path.join(appData, 'Antigravity', 'IndexedDB'));
  if (!hasExplicitIdb && (typeof manifest.indexedDbDir !== 'string' || !path.isAbsolute(manifest.indexedDbDir) || path.basename(path.resolve(manifest.indexedDbDir)).toLowerCase() !== 'indexeddb')) {
    return { ok: false, error: 'invalid_manifest_indexeddb_dir' };
  }
  const allowedIdbDir = hasExplicitIdb ? expectedIdbDir : path.resolve(manifest.indexedDbDir);
  let restored = 0;
  const errors = [];
  for (let i = (manifest.moved || []).length - 1; i >= 0; i--) {
    const item = manifest.moved[i];
    try {
      const base = path.basename(String(item.from || ''));
      if (!LOOPBACK_IDB_RE.test(base)) throw new Error(`Invalid restore target name: ${base}`);
      if (!isInside(qDir, item.to)) throw new Error(`Quarantine source escapes dir: ${item.to}`);
      if (!isInside(allowedIdbDir, item.from)) {
        throw new Error(`Restore target escapes indexedDbDir: ${item.from}`);
      }
      assertNoSymlinkAncestors(item.to, fsApi);
      assertNoSymlinkAncestors(item.from, fsApi);
      let toSt = null;
      try { toSt = fsApi.lstatSync(item.to); } catch (e) { if (e?.code !== 'ENOENT') throw e; }
      if (!toSt) continue;
      if (toSt.isSymbolicLink()) throw new Error(`Symlink rejected: ${item.to}`);
      let fromSt = null;
      try { fromSt = fsApi.lstatSync(item.from); } catch (e) { if (e?.code !== 'ENOENT') throw e; }
      if (fromSt) {
        if (fromSt.isSymbolicLink()) throw new Error(`Symlink rejected: ${item.from}`);
        continue;
      }
      moveDirExdevSafe(item.to, item.from, fsApi);
      restored += 1;
    } catch (e) {
      errors.push(`${item?.name || i}: ${e.message}`);
    }
  }
  return { ok: errors.length === 0, restored, errors };
}
