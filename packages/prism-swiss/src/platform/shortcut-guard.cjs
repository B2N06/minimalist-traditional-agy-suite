// 跨平台 Antigravity 快捷方式 CDP 参数补齐与卸载还原统一门面（Windows .lnk / Linux XDG .desktop）
// Modified 2026-12-13 (minimalist-traditional-agy-suite): add dryRun preview, pre-write binary snapshot backup-manifest.json, and restoreAntigravityShortcutsFromSnapshot.
'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const {
  IS_WIN,
  assertSafeRegularFileSync,
  isSymlinkPathSync,
  writeFileAtomicNoSymlinkSync,
} = require('../utils/fs-safe.cjs');
const {
  PATCHED_SHORTCUTS_FILENAME,
  appendCdpFlagToArguments,
  stripCdpFlagFromArguments,
  isAntigravityShortcutTarget,
  readPatchedShortcutsRecord,
  writePatchedShortcutsRecord,
} = require('./shortcut-flags.cjs');
const {
  LNK_MAX_FILE_BYTES,
  runWindowsShortcutAdapter,
  runWindowsShortcutAdapterAsync,
} = require('./win-lnk.cjs');
const {
  ensureLinuxDesktopShortcutsCdpFlag,
  restoreLinuxDesktopShortcutsCdpFlag,
} = require('./linux-desktop.cjs');

const BACKUP_MANIFEST_FILENAME = 'backup-manifest.json';
const BACKUP_FILES_SUBDIR = 'files';
const BACKUP_SCHEMA_VERSION = 1;

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function isSafeRelPath(relPath) {
  if (typeof relPath !== 'string' || relPath.length === 0 || relPath.trim() !== relPath) return false;
  if (/[\0\r\n]/.test(relPath)) return false;
  const unified = relPath.replace(/\\/g, '/');
  if (unified.startsWith('/') || /^[a-zA-Z]:/.test(unified) || unified.includes(':')) return false;
  if (unified.endsWith('/')) return false;
  for (const seg of unified.split('/')) {
    if (!seg || seg === '.' || seg === '..') return false;
  }
  const normalized = path.posix.normalize(unified);
  return normalized === unified && !normalized.startsWith('../') && !normalized.startsWith('/');
}

function resolveUnderRootStrict(rootDir, relPath) {
  if (!isSafeRelPath(relPath)) {
    throw new Error(`Unsafe snapshot relative path rejected: ${relPath}`);
  }
  const absRoot = path.resolve(rootDir);
  const absTarget = path.resolve(absRoot, ...relPath.split('/'));
  const cmpRoot = IS_WIN ? absRoot.toLowerCase() : absRoot;
  const cmpTarget = IS_WIN ? absTarget.toLowerCase() : absTarget;
  const prefix = cmpRoot.endsWith(path.sep) ? cmpRoot : cmpRoot + path.sep;
  if (!cmpTarget.startsWith(prefix)) {
    throw new Error(`Snapshot path escapes root directory: ${relPath}`);
  }
  return absTarget;
}

function assertDirNotSymlinkSync(dirPath, allowMissing = false) {
  const resolved = path.resolve(String(dirPath || ''));
  if (!resolved) throw new Error('Empty directory path');
  let st;
  try {
    st = fs.lstatSync(resolved);
  } catch (err) {
    if (err && err.code === 'ENOENT' && allowMissing) {
      let cur = path.dirname(resolved);
      while (cur && cur !== path.dirname(cur)) {
        try {
          const parentSt = fs.lstatSync(cur);
          if (parentSt.isSymbolicLink() || !parentSt.isDirectory()) {
            throw new Error(`Refusing symbolic link or non-directory ancestor: ${cur}`);
          }
          break;
        } catch (parentErr) {
          if (parentErr && parentErr.code === 'ENOENT') {
            cur = path.dirname(cur);
            continue;
          }
          throw parentErr;
        }
      }
      return { resolved, exists: false };
    }
    throw err;
  }
  if (st.isSymbolicLink() || !st.isDirectory()) {
    throw new Error(`Refusing symbolic link or non-directory path: ${resolved}`);
  }
  return { resolved, exists: true };
}

function ensureSafeDirSync(dirPath) {
  const { resolved } = assertDirNotSymlinkSync(dirPath, true);
  fs.mkdirSync(resolved, { recursive: true });
  assertDirNotSymlinkSync(resolved, false);
  return resolved;
}

function sanitizeBackupLeafName(filePath) {
  const base = path.basename(String(filePath || 'shortcut.lnk'));
  const safe = base.replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').replace(/^\.+/, '_');
  return (safe || 'shortcut.lnk').slice(0, 80);
}

function planWindowsShortcutUpdates(entries) {
  const updates = [];
  const planned = [];
  const matchedEntries = [];
  const alreadySet = [];
  let matched = 0;

  for (const item of entries) {
    if (!item || !isAntigravityShortcutTarget(item.targetPath)) continue;
    matched += 1;
    const beforeArgs = String(item.arguments || '');
    const next = appendCdpFlagToArguments(beforeArgs);
    const afterArgs = next.changed ? next.args : beforeArgs;
    matchedEntries.push({
      lnkPath: item.lnkPath,
      targetPath: item.targetPath,
      beforeArgs,
      afterArgs,
      changed: next.changed,
      alreadySet: !next.changed,
    });
    if (next.changed) {
      planned.push({
        lnkPath: item.lnkPath,
        targetPath: item.targetPath,
        beforeArgs,
        afterArgs,
      });
      updates.push({ lnkPath: item.lnkPath, arguments: afterArgs });
    } else {
      alreadySet.push(item.lnkPath);
    }
  }
  return { matched, updates, planned, matchedEntries, alreadySet };
}

// 改写前严格校验非符号链接、落盘原始 .lnk 二进制快照并原子写入 backup-manifest.json
function createBinaryShortcutSnapshotSync(backupDir, planned) {
  assertDirNotSymlinkSync(backupDir, true);
  const prepared = [];
  const preSkipped = [];

  for (const plan of planned) {
    try {
      const { resolved } = assertSafeRegularFileSync(plan.lnkPath, LNK_MAX_FILE_BYTES);
      const rawBuf = fs.readFileSync(resolved);
      prepared.push({
        plan,
        resolvedLnkPath: resolved,
        rawBuf,
        sha256: sha256Buffer(rawBuf),
        byteLength: rawBuf.length,
      });
    } catch {
      preSkipped.push(plan.lnkPath);
    }
  }

  if (prepared.length === 0) {
    return { manifestPath: null, snapshotDir: null, safeUpdates: [], preSkipped };
  }

  const snapshotDir = ensureSafeDirSync(backupDir);
  ensureSafeDirSync(path.join(snapshotDir, BACKUP_FILES_SUBDIR));
  const manifestEntries = [];
  const safeUpdates = [];

  for (let i = 0; i < prepared.length; i++) {
    const item = prepared[i];
    const seq = String(i + 1).padStart(3, '0');
    const leaf = `${seq}-${item.sha256.slice(0, 12)}-${sanitizeBackupLeafName(item.resolvedLnkPath)}`;
    const backupRelPath = `${BACKUP_FILES_SUBDIR}/${leaf}`;
    const backupAbsPath = resolveUnderRootStrict(snapshotDir, backupRelPath);
    writeFileAtomicNoSymlinkSync(backupAbsPath, item.rawBuf, {
      mkdir: false,
      maxBytes: LNK_MAX_FILE_BYTES,
      checkExistingRegular: false,
    });
    manifestEntries.push({
      lnkPath: item.resolvedLnkPath,
      targetPath: item.plan.targetPath,
      backupRelPath,
      sha256: item.sha256,
      byteLength: item.byteLength,
      beforeArgs: item.plan.beforeArgs,
      afterArgs: item.plan.afterArgs,
    });
    safeUpdates.push({ lnkPath: item.plan.lnkPath, arguments: item.plan.afterArgs });
  }

  const manifestPath = path.join(snapshotDir, BACKUP_MANIFEST_FILENAME);
  if (isSymlinkPathSync(manifestPath)) {
    throw new Error(`Refusing symbolic link manifest path: ${manifestPath}`);
  }
  const manifestPayload = {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    entries: manifestEntries,
  };
  writeFileAtomicNoSymlinkSync(manifestPath, JSON.stringify(manifestPayload, null, 2) + '\n', {
    mkdir: false,
    checkExistingRegular: false,
  });

  return { manifestPath, snapshotDir, safeUpdates, preSkipped };
}

function buildUnsupportedEnsureResult(dryRun) {
  return {
    supported: false,
    dryRun,
    scanned: 0,
    matched: 0,
    patched: [],
    alreadySet: [],
    skipped: [],
    planned: [],
    matchedEntries: [],
    backupManifestPath: null,
    backupSnapshotDir: null,
  };
}

function buildErrorEnsureResult(dryRun, err) {
  return {
    supported: true,
    dryRun,
    scanned: 0,
    matched: 0,
    patched: [],
    alreadySet: [],
    skipped: [],
    planned: [],
    matchedEntries: [],
    backupManifestPath: null,
    backupSnapshotDir: null,
    error: String(err && err.message ? err.message : err),
  };
}

// 异步非阻塞版：供常驻 Daemon 事件循环后台巡检快捷方式，支持 dryRun 零写盘预览与 backupDir 二进制快照
async function ensureAntigravityShortcutsCdpFlagAsync(opts = {}) {
  const dryRun = Boolean(opts.dryRun);
  const effectivePlatform = opts.platformOverride || process.platform;
  if (effectivePlatform === 'linux' && typeof opts.shortcutAdapter !== 'function') {
    if (dryRun) return buildUnsupportedEnsureResult(true);
    return ensureLinuxDesktopShortcutsCdpFlag(opts);
  }
  const isWinPlatform = effectivePlatform === 'win32';
  if (!isWinPlatform && typeof opts.shortcutAdapter !== 'function') {
    return buildUnsupportedEnsureResult(dryRun);
  }
  try {
    const adapter =
      typeof opts.shortcutAdapter === 'function'
        ? await opts.shortcutAdapter(opts.searchDirs || null, [])
        : await runWindowsShortcutAdapterAsync(opts.searchDirs || null, []);
    const entries = Array.isArray(adapter?.entries) ? adapter.entries : [];
    const plan = planWindowsShortcutUpdates(entries);
    if (dryRun) {
      return {
        supported: true,
        dryRun: true,
        scanned: entries.length,
        matched: plan.matched,
        patched: [],
        alreadySet: plan.alreadySet,
        skipped: [],
        planned: plan.planned,
        matchedEntries: plan.matchedEntries,
        backupManifestPath: null,
        backupSnapshotDir: null,
      };
    }

    let updatesToApply = plan.updates;
    let preSkipped = [];
    let backupManifestPath = null;
    let backupSnapshotDir = null;
    if (plan.updates.length > 0 && opts.backupDir) {
      const snap = createBinaryShortcutSnapshotSync(opts.backupDir, plan.planned);
      updatesToApply = snap.safeUpdates;
      preSkipped = snap.preSkipped;
      backupManifestPath = snap.manifestPath;
      backupSnapshotDir = snap.snapshotDir;
    }

    const writeRes =
      updatesToApply.length > 0 ? await adapter.applyUpdates(updatesToApply) : { applied: [], skipped: [] };
    if (opts.pluginDir && writeRes.applied.length > 0) {
      const prev = readPatchedShortcutsRecord(opts.pluginDir);
      writePatchedShortcutsRecord(opts.pluginDir, [...prev, ...writeRes.applied]);
    }
    return {
      supported: true,
      dryRun: false,
      scanned: entries.length,
      matched: plan.matched,
      patched: writeRes.applied,
      alreadySet: plan.alreadySet,
      skipped: [...preSkipped, ...writeRes.skipped],
      planned: plan.planned,
      matchedEntries: plan.matchedEntries,
      backupManifestPath,
      backupSnapshotDir,
    };
  } catch (err) {
    return buildErrorEnsureResult(dryRun, err);
  }
}

// 扫描并无损为 Antigravity 快捷方式（Windows .lnk / Linux XDG .desktop）补齐 --remote-debugging-port=0
function ensureAntigravityShortcutsCdpFlag(opts = {}) {
  const dryRun = Boolean(opts.dryRun);
  const effectivePlatform = opts.platformOverride || process.platform;
  if (effectivePlatform === 'linux' && typeof opts.shortcutAdapter !== 'function') {
    if (dryRun) return buildUnsupportedEnsureResult(true);
    return ensureLinuxDesktopShortcutsCdpFlag(opts);
  }
  const isWinPlatform = effectivePlatform === 'win32';
  if (!isWinPlatform && typeof opts.shortcutAdapter !== 'function') {
    return buildUnsupportedEnsureResult(dryRun);
  }
  try {
    const adapter =
      typeof opts.shortcutAdapter === 'function'
        ? opts.shortcutAdapter(opts.searchDirs || null, [])
        : runWindowsShortcutAdapter(opts.searchDirs || null, []);
    const entries = Array.isArray(adapter?.entries) ? adapter.entries : [];
    const plan = planWindowsShortcutUpdates(entries);
    if (dryRun) {
      return {
        supported: true,
        dryRun: true,
        scanned: entries.length,
        matched: plan.matched,
        patched: [],
        alreadySet: plan.alreadySet,
        skipped: [],
        planned: plan.planned,
        matchedEntries: plan.matchedEntries,
        backupManifestPath: null,
        backupSnapshotDir: null,
      };
    }

    let updatesToApply = plan.updates;
    let preSkipped = [];
    let backupManifestPath = null;
    let backupSnapshotDir = null;
    if (plan.updates.length > 0 && opts.backupDir) {
      const snap = createBinaryShortcutSnapshotSync(opts.backupDir, plan.planned);
      updatesToApply = snap.safeUpdates;
      preSkipped = snap.preSkipped;
      backupManifestPath = snap.manifestPath;
      backupSnapshotDir = snap.snapshotDir;
    }

    const writeRes =
      updatesToApply.length > 0 ? adapter.applyUpdates(updatesToApply) : { applied: [], skipped: [] };
    if (opts.pluginDir && writeRes.applied.length > 0) {
      const prev = readPatchedShortcutsRecord(opts.pluginDir);
      writePatchedShortcutsRecord(opts.pluginDir, [...prev, ...writeRes.applied]);
    }
    return {
      supported: true,
      dryRun: false,
      scanned: entries.length,
      matched: plan.matched,
      patched: writeRes.applied,
      alreadySet: plan.alreadySet,
      skipped: [...preSkipped, ...writeRes.skipped],
      planned: plan.planned,
      matchedEntries: plan.matchedEntries,
      backupManifestPath,
      backupSnapshotDir,
    };
  } catch (err) {
    return buildErrorEnsureResult(dryRun, err);
  }
}

// 从 backup-manifest.json 二进制快照逐字节无损还原原始 .lnk（校验 SHA-256 与字节长度，防 symlink 与路径穿越）
function restoreAntigravityShortcutsFromSnapshot(snapshotPath, opts = {}) {
  const rawInput = String(snapshotPath || '').trim();
  if (!rawInput) {
    throw new Error('Snapshot directory or manifest path is required');
  }
  const resolvedInput = path.resolve(rawInput);
  const inputStat = fs.lstatSync(resolvedInput);
  if (inputStat.isSymbolicLink()) {
    throw new Error(`Refusing symbolic link snapshot path: ${resolvedInput}`);
  }
  const snapshotDir = inputStat.isDirectory() ? resolvedInput : path.dirname(resolvedInput);
  const manifestPath = inputStat.isDirectory()
    ? path.join(snapshotDir, BACKUP_MANIFEST_FILENAME)
    : resolvedInput;

  assertDirNotSymlinkSync(snapshotDir, false);
  const { resolved: safeManifestPath } = assertSafeRegularFileSync(manifestPath, LNK_MAX_FILE_BYTES);
  const manifest = JSON.parse(fs.readFileSync(safeManifestPath, 'utf8'));
  if (!manifest || typeof manifest !== 'object' || !Array.isArray(manifest.entries)) {
    throw new Error(`Invalid shortcut backup manifest: ${safeManifestPath}`);
  }

  const restored = [];
  const failed = [];

  for (const entry of manifest.entries) {
    const targetRaw = entry && typeof entry.lnkPath === 'string' ? entry.lnkPath.trim() : '';
    const relRaw = entry && typeof entry.backupRelPath === 'string' ? entry.backupRelPath.trim() : '';
    const expectedSha = entry && typeof entry.sha256 === 'string' ? entry.sha256.trim().toLowerCase() : '';
    const expectedBytes = entry && Number.isInteger(entry.byteLength) ? entry.byteLength : -1;

    if (!targetRaw || !relRaw || !/^[a-f0-9]{64}$/.test(expectedSha) || expectedBytes < 0) {
      failed.push({ lnkPath: targetRaw || '(invalid)', reason: 'invalid-manifest-entry' });
      continue;
    }

    try {
      const backupAbsPath = resolveUnderRootStrict(snapshotDir, relRaw);
      const { resolved: safeBackupPath } = assertSafeRegularFileSync(backupAbsPath, LNK_MAX_FILE_BYTES);
      const backupBuf = fs.readFileSync(safeBackupPath);
      if (backupBuf.length !== expectedBytes || sha256Buffer(backupBuf) !== expectedSha) {
        failed.push({ lnkPath: targetRaw, reason: 'snapshot-checksum-mismatch' });
        continue;
      }

      const targetLnkPath = path.resolve(targetRaw);
      assertDirNotSymlinkSync(path.dirname(targetLnkPath), false);
      let targetExists = false;
      try {
        fs.lstatSync(targetLnkPath);
        targetExists = true;
      } catch (statErr) {
        if (!statErr || statErr.code !== 'ENOENT') throw statErr;
      }
      if (targetExists) {
        assertSafeRegularFileSync(targetLnkPath, LNK_MAX_FILE_BYTES);
      }

      writeFileAtomicNoSymlinkSync(targetLnkPath, backupBuf, {
        mkdir: false,
        maxBytes: LNK_MAX_FILE_BYTES,
        checkExistingRegular: false,
      });

      const verifyBuf = fs.readFileSync(targetLnkPath);
      if (verifyBuf.length !== expectedBytes || sha256Buffer(verifyBuf) !== expectedSha) {
        failed.push({ lnkPath: targetLnkPath, reason: 'post-restore-verification-mismatch' });
        continue;
      }
      restored.push(targetLnkPath);
    } catch (err) {
      failed.push({
        lnkPath: targetRaw,
        reason: String(err && err.message ? err.message : err),
      });
    }
  }

  if (opts.pluginDir && restored.length > 0) {
    try {
      const restoredNorm = new Set(restored.map((p) => (IS_WIN ? path.resolve(p).toLowerCase() : path.resolve(p))));
      const prev = readPatchedShortcutsRecord(opts.pluginDir);
      const remaining = prev.filter((p) => {
        const key = IS_WIN ? path.resolve(p).toLowerCase() : path.resolve(p);
        return !restoredNorm.has(key);
      });
      const recFile = path.join(opts.pluginDir, PATCHED_SHORTCUTS_FILENAME);
      if (remaining.length === 0) {
        if (fs.existsSync(recFile) && !isSymlinkPathSync(recFile)) fs.unlinkSync(recFile);
      } else {
        writePatchedShortcutsRecord(opts.pluginDir, remaining);
      }
    } catch {}
  }

  return {
    ok: failed.length === 0,
    manifestPath: safeManifestPath,
    snapshotDir,
    restored,
    failed,
  };
}

// 卸载时精准剥离 Antigravity 快捷方式（Windows .lnk / Linux XDG .desktop + Shadow Copy 撤回）中的 --remote-debugging-port=0
function restoreAntigravityShortcutsCdpFlag(opts = {}) {
  const effectivePlatform = opts.platformOverride || process.platform;
  if (effectivePlatform === 'linux' && typeof opts.shortcutAdapter !== 'function') {
    return restoreLinuxDesktopShortcutsCdpFlag(opts);
  }
  const isWinPlatform = effectivePlatform === 'win32';
  if (!isWinPlatform && typeof opts.shortcutAdapter !== 'function') {
    return { supported: false, restored: [], skipped: [] };
  }
  try {
    const recorded = opts.pluginDir ? readPatchedShortcutsRecord(opts.pluginDir) : [];
    const adapter =
      typeof opts.shortcutAdapter === 'function'
        ? opts.shortcutAdapter(opts.searchDirs || null, recorded)
        : runWindowsShortcutAdapter(opts.searchDirs || null, recorded);
    const entries = Array.isArray(adapter?.entries) ? adapter.entries : [];
    const updates = [];
    for (const item of entries) {
      if (!item || !isAntigravityShortcutTarget(item.targetPath)) continue;
      const next = stripCdpFlagFromArguments(item.arguments);
      if (next.changed) {
        updates.push({ lnkPath: item.lnkPath, arguments: next.args });
      }
    }
    const writeRes = updates.length > 0 ? adapter.applyUpdates(updates) : { applied: [], skipped: [] };
    if (opts.pluginDir) {
      try {
        const recFile = path.join(opts.pluginDir, PATCHED_SHORTCUTS_FILENAME);
        if (fs.existsSync(recFile)) fs.unlinkSync(recFile);
      } catch {}
    }
    return {
      supported: true,
      restored: writeRes.applied,
      skipped: writeRes.skipped,
    };
  } catch (err) {
    return {
      supported: true,
      restored: [],
      skipped: [],
      error: String(err && err.message ? err.message : err),
    };
  }
}

module.exports = {
  BACKUP_MANIFEST_FILENAME,
  ensureAntigravityShortcutsCdpFlagAsync,
  ensureAntigravityShortcutsCdpFlag,
  restoreAntigravityShortcutsFromSnapshot,
  restoreAntigravityShortcutsCdpFlag,
};
