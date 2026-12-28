#!/usr/bin/env node
/**
 * 极简传统色 agy suite — 双包无损热同步与回滚引擎 (scripts/sync-live.mjs)
 *
 * 硬性安全红线：
 * 1. 默认 --dry-run 只读模式：仅输出文件差异清单，不写入任何目标文件；
 * 2. 严禁执行任何 kill / 重启 Antigravity.exe 或强杀守护进程的操作（全脚本零 child_process）；
 * 3. --apply 执行 4 阶段原子提交：同卷全量预暂存 + SHA-256 校验 -> 差异备份至 .backups/<timestamp>/ 并原子写 backup-manifest.json -> 快速 rename 替换 -> 复核与宿主 config.json 完整性校验（失败自动逆序回滚并暴露明细）；
 * 4. 严格保护本机运行态文件（config.json / .daemon.pid / daemon.log / .patched-shortcuts.json / .relaunch-prompt-state.json / .bundle-cache 等）不被覆盖或删除；
 * 5. 运行前后强制计算并断言宿主 ~/.gemini/config/config.json 的 SHA-256 完全一致。
 */

import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_PLUGINS_DIR = path.join(os.homedir(), '.gemini', 'config', 'plugins');
const DEFAULT_HOST_CONFIG_PATH = path.join(os.homedir(), '.gemini', 'config', 'config.json');
const DEFAULT_BACKUP_ROOT = path.join(REPO_ROOT, '.backups');

const RETRY_BACKOFFS_MS = Object.freeze([100, 250, 500]);

const EXTRA_PRISM_PROTECTED_PATHS = Object.freeze([
  'config.json',
  '.daemon.pid',
  '.watch.pid',
  '.watch.lock',
  'daemon.log',
  '.patched-shortcuts.json',
  '.relaunch-prompt-state.json',
  '.pending-restore-run-in-bg.json',
  'project-partitions.json',
  'llm-profiles.json',
  'custom.css',
  '.bundle-cache.json',
  '.bundle-cache/',
  'repo-meta.json',
  'wallpapers/',
  'backups/',
  'backups/snapshots/',
  'dlc/',
  'install-manifest.json',
]);

const STUDIO_PROTECTED_PATHS = Object.freeze([
  'config.json',
  '.daemon.pid',
  '.watch.pid',
  '.watch.lock',
  'daemon.log',
  '.patched-shortcuts.json',
  '.relaunch-prompt-state.json',
  'backups/',
  'state/',
]);

const STUDIO_ROOT_FILES = Object.freeze([
  'plugin.json',
  'package.json',
  'README.md',
  'mcp_config.json',
  'hooks.json',
]);

const STUDIO_SYNC_SUBDIRS = Object.freeze(['src', 'skills', 'bin', 'assets', 'ui', 'rules']);

const EXCLUDED_RUNTIME_FILE_RE = /\.(?:test|spec)\.(?:mjs|cjs|js)$/i;

function computeBufferSha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function computeFileSha256(filePath) {
  const st = fs.lstatSync(filePath);
  if (st.isSymbolicLink() || !st.isFile()) {
    throw new Error(`Refusing non-regular file for SHA-256 check: ${filePath}`);
  }
  return computeBufferSha256(fs.readFileSync(filePath));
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
    throw new Error(`Unsafe relative path rejected: "${relPath}"`);
  }
  const absRoot = path.resolve(rootDir);
  const absTarget = path.resolve(absRoot, ...relPath.split('/'));
  const cmpRoot = process.platform === 'win32' ? absRoot.toLowerCase() : absRoot;
  const cmpTarget = process.platform === 'win32' ? absTarget.toLowerCase() : absTarget;
  const prefix = cmpRoot.endsWith(path.sep) ? cmpRoot : cmpRoot + path.sep;
  if (!cmpTarget.startsWith(prefix)) {
    throw new Error(`Resolved path escapes root directory: "${relPath}"`);
  }
  return absTarget;
}

export function assertDirNotSymlink(dirPath, { allowMissing = true } = {}) {
  const absDir = path.resolve(dirPath);
  let st;
  try {
    st = fs.lstatSync(absDir);
  } catch (err) {
    if (err && err.code === 'ENOENT' && allowMissing) return false;
    throw err;
  }
  if (st.isSymbolicLink() || !st.isDirectory()) {
    throw new Error(`Refusing symlink/junction or non-directory root: ${absDir}`);
  }
  return true;
}

function assertNoSymlinkRelative(rootDir, relPath) {
  assertDirNotSymlink(rootDir, { allowMissing: true });
  let cur = path.resolve(rootDir);
  for (const seg of relPath.split('/').filter(Boolean)) {
    cur = path.join(cur, seg);
    try {
      if (fs.lstatSync(cur).isSymbolicLink()) {
        throw new Error(`Refusing symbolic link segment: ${cur}`);
      }
    } catch (err) {
      if (err && err.code === 'ENOENT') break;
      throw err;
    }
  }
}

function normalizeProtectedSet(rules) {
  const out = [];
  const seen = new Set();
  for (const raw of rules) {
    if (typeof raw !== 'string' || !raw.trim()) continue;
    const core = raw.trim().replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
    if (!core || !isSafeRelPath(core)) continue;
    const lower = core.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    out.push({ canonical: core, lower });
  }
  return out;
}

export function isProtectedRuntimePath(relPath, protectedRules) {
  if (typeof relPath !== 'string' || !relPath.trim()) return true;
  const clean = relPath.trim().replace(/\\/g, '/').replace(/^\.\//, '').replace(/\/+$/, '');
  if (!clean) return true;
  const lower = clean.toLowerCase();
  for (const rawRule of protectedRules) {
    const ruleLower = typeof rawRule === 'string' ? rawRule.toLowerCase() : rawRule.lower;
    if (lower === ruleLower || lower.startsWith(`${ruleLower}/`)) return true;
  }
  const base = path.posix.basename(lower);
  if (base.endsWith('.log') || base.endsWith('.pid') || base === '.patched-shortcuts.json') {
    return true;
  }
  return false;
}

function sleepSync(ms) {
  const duration = Math.max(1, Number(ms) || 1);
  try {
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, duration);
  } catch {
    const end = Date.now() + duration;
    while (Date.now() < end) {}
  }
}

function retryFsOp(fn) {
  let lastErr = null;
  for (let attempt = 0; attempt <= RETRY_BACKOFFS_MS.length; attempt++) {
    try {
      return fn();
    } catch (err) {
      const code = err && err.code;
      if ((code !== 'EBUSY' && code !== 'EPERM' && code !== 'EACCES') || attempt >= RETRY_BACKOFFS_MS.length) {
        throw err;
      }
      lastErr = err;
      sleepSync(RETRY_BACKOFFS_MS[attempt]);
    }
  }
  throw lastErr;
}

function clearReadOnlyIfRegular(filePath) {
  try {
    const st = fs.lstatSync(filePath);
    if (st.isSymbolicLink() || !st.isFile()) return;
    if (process.platform === 'win32') fs.chmodSync(filePath, 0o666);
    else if ((st.mode & 0o200) === 0) fs.chmodSync(filePath, (st.mode & 0o777) | 0o200);
  } catch {}
}

function atomicWriteFileSync(destAbs, buf, expectedSha256, renameFn = fs.renameSync) {
  fs.mkdirSync(path.dirname(destAbs), { recursive: true });
  const token = `${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
  const tmpAbs = `${destAbs}.sync-tmp-${token}`;
  try {
    fs.writeFileSync(tmpAbs, buf);
    const writtenSha = computeFileSha256(tmpAbs);
    if (writtenSha !== expectedSha256) {
      throw new Error(`Staging SHA-256 verification failed for ${destAbs}`);
    }
    clearReadOnlyIfRegular(destAbs);
    retryFsOp(() => renameFn(tmpAbs, destAbs));
  } catch (err) {
    try {
      if (fs.existsSync(tmpAbs)) fs.unlinkSync(tmpAbs);
    } catch {}
    throw err;
  }
}

function pruneEmptyParentDirs(filePath, stopRoot) {
  const absStop = path.resolve(stopRoot);
  const cmpStop = process.platform === 'win32' ? absStop.toLowerCase() : absStop;
  const prefix = cmpStop.endsWith(path.sep) ? cmpStop : cmpStop + path.sep;
  let cur = path.dirname(path.resolve(filePath));
  for (let depth = 0; depth < 32; depth++) {
    const cmpCur = process.platform === 'win32' ? cur.toLowerCase() : cur;
    if (cmpCur === cmpStop || !cmpCur.startsWith(prefix)) break;
    try {
      const st = fs.lstatSync(cur);
      if (st.isSymbolicLink() || !st.isDirectory()) break;
      if (fs.readdirSync(cur).length > 0) break;
      fs.rmdirSync(cur);
      cur = path.dirname(cur);
    } catch {
      break;
    }
  }
}

function removeDirIfEmpty(dirPath) {
  try {
    const st = fs.lstatSync(dirPath);
    if (st.isSymbolicLink() || !st.isDirectory()) return false;
    if (fs.readdirSync(dirPath).length === 0) {
      fs.rmdirSync(dirPath);
      return true;
    }
  } catch {}
  return false;
}

function walkManagedDirectory(rootDir, subDir, excludeFn) {
  const absRoot = path.resolve(rootDir);
  assertDirNotSymlink(absRoot, { allowMissing: false });
  const realRoot = fs.realpathSync(absRoot);
  const startAbs = resolveUnderRootStrict(absRoot, subDir);
  let startStat;
  try {
    startStat = fs.lstatSync(startAbs);
  } catch (err) {
    if (err && err.code === 'ENOENT') return [];
    throw err;
  }
  if (startStat.isSymbolicLink() || !startStat.isDirectory()) return [];

  const results = [];
  const walk = (curAbs, curRel, depth) => {
    if (depth > 20) return;
    for (const ent of fs.readdirSync(curAbs, { withFileTypes: true })) {
      const name = ent.name;
      if (!name || name.startsWith('.') || ent.isSymbolicLink()) continue;
      const nextRel = `${curRel}/${name}`;
      if (!isSafeRelPath(nextRel)) continue;
      if (excludeFn(nextRel, name)) continue;
      const nextAbs = path.join(curAbs, name);
      const st = fs.lstatSync(nextAbs);
      if (st.isSymbolicLink()) continue;
      const realNext = fs.realpathSync(nextAbs);
      const relFromReal = path.relative(realRoot, realNext);
      if (relFromReal.startsWith('..') || path.isAbsolute(relFromReal)) continue;
      if (st.isDirectory()) {
        walk(nextAbs, nextRel, depth + 1);
      } else if (st.isFile()) {
        results.push(nextRel);
      }
    }
  };
  walk(startAbs, subDir, 0);
  return results;
}

function loadPrismSyncContract(prismSourceDir) {
  const partPreprocessPath = path.join(prismSourceDir, 'src', 'compiler', 'part-preprocess.cjs');
  const cdpPath = path.join(prismSourceDir, 'cdp.js');
  const manifestModPath = path.join(prismSourceDir, 'src', 'platform', 'install-manifest.cjs');
  let syncRootFiles = [];
  let syncSubdirs = ['assets', 'src', 'vendor', 'sidecars'];
  let upstreamProtected = [];
  let upstreamExcludeFn = () => false;

  // 优先读取纯静态无副作用编译清单，避免触发 cdp.js 顶层运行时状态初始化
  if (fs.existsSync(partPreprocessPath)) {
    const pp = require(partPreprocessPath);
    if (typeof pp.buildSyncRootFiles === 'function') {
      syncRootFiles = [...pp.buildSyncRootFiles(prismSourceDir)];
    } else if (Array.isArray(pp.SYNC_ROOT_FILES)) {
      syncRootFiles = [...pp.SYNC_ROOT_FILES];
    }
    if (Array.isArray(pp.SYNC_SUBDIRS) && pp.SYNC_SUBDIRS.length > 0) {
      syncSubdirs = [...pp.SYNC_SUBDIRS];
    }
  } else if (fs.existsSync(cdpPath)) {
    const cdp = require(cdpPath);
    if (Array.isArray(cdp.SYNC_ROOT_FILES)) syncRootFiles = [...cdp.SYNC_ROOT_FILES];
    if (Array.isArray(cdp.SYNC_SUBDIRS) && cdp.SYNC_SUBDIRS.length > 0) syncSubdirs = [...cdp.SYNC_SUBDIRS];
  }

  if (fs.existsSync(manifestModPath)) {
    const im = require(manifestModPath);
    if (Array.isArray(im.PROTECTED_USER_PATHS)) upstreamProtected = [...im.PROTECTED_USER_PATHS];
    if (typeof im.shouldExcludeSyncRelPath === 'function') upstreamExcludeFn = im.shouldExcludeSyncRelPath;
  }
  return { syncRootFiles, syncSubdirs, upstreamProtected, upstreamExcludeFn };
}

function collectPrismRuntimeFiles(prismSourceDir) {
  const { syncRootFiles, syncSubdirs, upstreamProtected, upstreamExcludeFn } = loadPrismSyncContract(prismSourceDir);
  const protectedRules = normalizeProtectedSet([...upstreamProtected, ...EXTRA_PRISM_PROTECTED_PATHS]);
  const seen = new Set();
  const files = [];
  const protectedSkipped = [];

  const consider = (rawRel) => {
    const rel = String(rawRel || '').replace(/\\/g, '/');
    if (!isSafeRelPath(rel)) return;
    const key = rel.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    if (upstreamExcludeFn(rel)) return;
    if (EXCLUDED_RUNTIME_FILE_RE.test(path.posix.basename(rel))) return;

    const abs = resolveUnderRootStrict(prismSourceDir, rel);
    let st;
    try {
      st = fs.lstatSync(abs);
    } catch (err) {
      if (err && err.code === 'ENOENT') return;
      throw err;
    }
    if (st.isSymbolicLink() || !st.isFile()) return;
    assertNoSymlinkRelative(prismSourceDir, rel);

    if (isProtectedRuntimePath(rel, protectedRules)) {
      protectedSkipped.push(rel);
      return;
    }
    files.push(rel);
  };

  for (const rel of [...syncRootFiles, 'NOTICE', 'AGENTS.md']) {
    consider(rel);
  }
  for (const sub of syncSubdirs) {
    const subFiles = walkManagedDirectory(prismSourceDir, sub, (rel, name) => {
      if (upstreamExcludeFn(rel)) return true;
      if (EXCLUDED_RUNTIME_FILE_RE.test(name)) return true;
      return false;
    });
    for (const rel of subFiles) consider(rel);
  }

  files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  protectedSkipped.sort();
  return { files, protectedRules, protectedSkipped };
}

function collectStudioRuntimeFiles(studioSourceDir) {
  const protectedRules = normalizeProtectedSet(STUDIO_PROTECTED_PATHS);
  const seen = new Set();
  const files = [];
  const protectedSkipped = [];

  const consider = (rawRel) => {
    const rel = String(rawRel || '').replace(/\\/g, '/');
    if (!isSafeRelPath(rel)) return;
    const key = rel.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);

    if (EXCLUDED_RUNTIME_FILE_RE.test(path.posix.basename(rel))) return;

    const abs = resolveUnderRootStrict(studioSourceDir, rel);
    let st;
    try {
      st = fs.lstatSync(abs);
    } catch (err) {
      if (err && err.code === 'ENOENT') return;
      throw err;
    }
    if (st.isSymbolicLink() || !st.isFile()) return;
    assertNoSymlinkRelative(studioSourceDir, rel);

    if (isProtectedRuntimePath(rel, protectedRules)) {
      protectedSkipped.push(rel);
      return;
    }
    files.push(rel);
  };

  for (const rel of STUDIO_ROOT_FILES) {
    consider(rel);
  }
  for (const sub of STUDIO_SYNC_SUBDIRS) {
    const subFiles = walkManagedDirectory(studioSourceDir, sub, (rel, name) => {
      if (/(?:^|\/)tests(?:\/|$)/i.test(rel)) return true;
      if (EXCLUDED_RUNTIME_FILE_RE.test(name)) return true;
      if (name.endsWith('.log') || /\.tmp(?:\.|$)|\.sync-tmp-/i.test(name)) return true;
      return false;
    });
    for (const rel of subFiles) consider(rel);
  }

  files.sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  protectedSkipped.sort();
  return { files, protectedRules, protectedSkipped };
}

function listPresentProtectedInTarget(targetDir, protectedRules) {
  if (!assertDirNotSymlink(targetDir, { allowMissing: true })) return [];
  const present = [];
  for (const rule of protectedRules) {
    const absCanonical = path.resolve(targetDir, ...rule.canonical.split('/'));
    let hit = false;
    try {
      fs.lstatSync(absCanonical);
      hit = true;
    } catch {}
    if (!hit && rule.lower !== rule.canonical) {
      const absLower = path.resolve(targetDir, ...rule.lower.split('/'));
      try {
        fs.lstatSync(absLower);
        hit = true;
      } catch {}
    }
    if (hit) present.push(rule.canonical);
  }
  present.sort();
  return present;
}

function planTargetDiff({ key, label, sourceDir, targetDir, collected }) {
  const { files, protectedRules, protectedSkipped } = collected;
  const targetExists = assertDirNotSymlink(targetDir, { allowMissing: true });
  const changes = [];
  let unchangedCount = 0;

  for (const rel of files) {
    const srcAbs = resolveUnderRootStrict(sourceDir, rel);
    const dstAbs = resolveUnderRootStrict(targetDir, rel);
    const srcBuf = fs.readFileSync(srcAbs);
    const srcSha = computeBufferSha256(srcBuf);

    assertNoSymlinkRelative(targetDir, rel);
    let dstStat = null;
    try {
      dstStat = fs.lstatSync(dstAbs);
    } catch (err) {
      if (!err || err.code !== 'ENOENT') throw err;
    }

    if (dstStat) {
      if (dstStat.isSymbolicLink() || !dstStat.isFile()) {
        throw new Error(`Refusing symlink or non-regular target file: ${dstAbs}`);
      }
      const dstSha = computeFileSha256(dstAbs);
      if (dstSha === srcSha) {
        unchangedCount += 1;
      } else {
        changes.push({
          action: 'UPDATE',
          relPath: rel,
          srcAbs,
          dstAbs,
          existedBefore: true,
          beforeSha256: dstSha,
          afterSha256: srcSha,
          size: srcBuf.length,
        });
      }
    } else {
      changes.push({
        action: 'ADD',
        relPath: rel,
        srcAbs,
        dstAbs,
        existedBefore: false,
        beforeSha256: null,
        afterSha256: srcSha,
        size: srcBuf.length,
      });
    }
  }

  const protectedPresentInTarget = listPresentProtectedInTarget(targetDir, protectedRules);
  return {
    key,
    label,
    sourceDir: path.resolve(sourceDir),
    targetDir: path.resolve(targetDir),
    targetExists,
    managedTotal: files.length,
    unchangedCount,
    addCount: changes.filter((c) => c.action === 'ADD').length,
    updateCount: changes.filter((c) => c.action === 'UPDATE').length,
    protectedRules,
    protectedSkipped,
    protectedPresentInTarget,
    changes,
  };
}

function formatSnapshotId(now = new Date()) {
  const pad = (n, len = 2) => String(n).padStart(len, '0');
  return [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate()),
    '-',
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds()),
    '-',
    pad(now.getMilliseconds(), 3),
  ].join('');
}

function readHostConfigSha256Strict(hostConfigPath) {
  const absPath = path.resolve(hostConfigPath);
  if (!fs.existsSync(absPath)) {
    throw new Error(`Host config.json not found for SHA-256 guard: ${absPath}`);
  }
  return computeFileSha256(absPath);
}

function assertHostConfigUnchanged(hostConfigPath, beforeSha256) {
  const afterSha256 = readHostConfigSha256Strict(hostConfigPath);
  if (afterSha256 !== beforeSha256) {
    const err = new Error(
      `HOST_CONFIG_SHA256_MISMATCH: ${hostConfigPath} changed during sync (${beforeSha256} !== ${afterSha256})`
    );
    err.code = 'HOST_CONFIG_SHA256_MISMATCH';
    throw err;
  }
  return afterSha256;
}

function resolveSyncTargets({ repoRoot, pluginsDir, targetFilter }) {
  const allTargets = [
    {
      key: 'prism-swiss',
      label: 'packages/prism-swiss -> plugins/obsidian-prism',
      sourceDir: path.join(repoRoot, 'packages', 'prism-swiss'),
      targetDir: path.join(pluginsDir, 'obsidian-prism'),
      collect: collectPrismRuntimeFiles,
    },
    {
      key: 'personal-studio',
      label: 'packages/personal-studio -> plugins/personal-studio',
      sourceDir: path.join(repoRoot, 'packages', 'personal-studio'),
      targetDir: path.join(pluginsDir, 'personal-studio'),
      collect: collectStudioRuntimeFiles,
    },
  ];
  if (targetFilter === 'all') return allTargets;
  const matched = allTargets.filter((t) => t.key === targetFilter);
  if (matched.length === 0) {
    throw new Error(`Unknown --target value "${targetFilter}". Expected one of: all, prism-swiss, personal-studio`);
  }
  return matched;
}

function serializePlanSummary(p) {
  return {
    key: p.key,
    label: p.label,
    sourceDir: p.sourceDir,
    targetDir: p.targetDir,
    targetExists: p.targetExists,
    managedTotal: p.managedTotal,
    unchangedCount: p.unchangedCount,
    addCount: p.addCount,
    updateCount: p.updateCount,
    protectedSkipped: p.protectedSkipped,
    protectedPresentInTarget: p.protectedPresentInTarget,
    changes: p.changes.map((c) => ({
      action: c.action,
      relPath: c.relPath,
      size: c.size,
      beforeSha256: c.beforeSha256,
      afterSha256: c.afterSha256,
    })),
  };
}

export function runSync({
  mode = 'dry-run',
  target = 'all',
  repoRoot = REPO_ROOT,
  pluginsDir = DEFAULT_PLUGINS_DIR,
  hostConfigPath = DEFAULT_HOST_CONFIG_PATH,
  backupRoot = DEFAULT_BACKUP_ROOT,
  snapshotId = null,
  _testHooks = null,
} = {}) {
  if (!['dry-run', 'apply', 'rollback'].includes(mode)) {
    throw new Error(`Unsupported mode: ${mode}`);
  }

  const hooks = _testHooks && typeof _testHooks === 'object' ? _testHooks : {};
  const hostConfigAbs = path.resolve(hostConfigPath);
  const hostConfigSha256Before = readHostConfigSha256Strict(hostConfigAbs);
  const resolvedPluginsDir = path.resolve(pluginsDir);
  const resolvedBackupRoot = path.resolve(backupRoot);

  assertDirNotSymlink(resolvedPluginsDir, { allowMissing: true });
  assertDirNotSymlink(resolvedBackupRoot, { allowMissing: true });

  if (mode === 'rollback') {
    return executeRollback({
      backupRoot: resolvedBackupRoot,
      snapshotId,
      targetFilter: target,
      hostConfigAbs,
      hostConfigSha256Before,
      hooks,
    });
  }

  const targets = resolveSyncTargets({
    repoRoot: path.resolve(repoRoot),
    pluginsDir: resolvedPluginsDir,
    targetFilter: target,
  });

  const plans = targets.map((t) => {
    assertDirNotSymlink(t.sourceDir, { allowMissing: false });
    const collected = t.collect(t.sourceDir);
    return planTargetDiff({
      key: t.key,
      label: t.label,
      sourceDir: t.sourceDir,
      targetDir: t.targetDir,
      collected,
    });
  });

  const totalChanges = plans.reduce((acc, p) => acc + p.changes.length, 0);

  if (mode === 'dry-run') {
    const hostConfigSha256After = assertHostConfigUnchanged(hostConfigAbs, hostConfigSha256Before);
    return {
      ok: true,
      mode: 'dry-run',
      hostProcessTouched: false,
      hostConfigPath: hostConfigAbs,
      hostConfigSha256Before,
      hostConfigSha256After,
      hostConfigUnchanged: hostConfigSha256Before === hostConfigSha256After,
      totalChanges,
      snapshotDir: null,
      targets: plans.map(serializePlanSummary),
    };
  }

  if (totalChanges === 0) {
    const hostConfigSha256After = assertHostConfigUnchanged(hostConfigAbs, hostConfigSha256Before);
    return {
      ok: true,
      mode: 'apply',
      hostProcessTouched: false,
      hostConfigPath: hostConfigAbs,
      hostConfigSha256Before,
      hostConfigSha256After,
      hostConfigUnchanged: true,
      totalChanges: 0,
      snapshotDir: null,
      targets: plans.map(serializePlanSummary),
    };
  }

  const renameFn = typeof hooks.renameSync === 'function' ? hooks.renameSync : fs.renameSync;
  const rollbackRenameFn = typeof hooks.rollbackRenameSync === 'function' ? hooks.rollbackRenameSync : fs.renameSync;
  const token = `${process.pid}-${crypto.randomBytes(4).toString('hex')}`;

  let resolvedSnapshotId = formatSnapshotId();
  let snapshotDir = path.join(resolvedBackupRoot, resolvedSnapshotId);
  let suffix = 1;
  while (fs.existsSync(snapshotDir)) {
    resolvedSnapshotId = `${formatSnapshotId()}-${suffix++}`;
    snapshotDir = path.join(resolvedBackupRoot, resolvedSnapshotId);
  }

  const createdTargetDirs = [];
  const stagingDirs = [];
  let snapshotCreated = false;

  const cleanupPreCommit = () => {
    for (const sd of stagingDirs) {
      try {
        fs.rmSync(sd, { recursive: true, force: true });
      } catch {}
    }
    if (snapshotCreated) {
      try {
        fs.rmSync(snapshotDir, { recursive: true, force: true });
      } catch {}
    }
    for (let i = createdTargetDirs.length - 1; i >= 0; i--) {
      removeDirIfEmpty(createdTargetDirs[i]);
    }
  };

  // Stage 1: 同卷全量预暂存 + SHA-256 校验（在动线上任何目标文件或建正式快照前完成）
  try {
    for (const plan of plans) {
      if (plan.changes.length === 0) continue;
      if (!plan.targetExists) {
        fs.mkdirSync(plan.targetDir, { recursive: true });
        createdTargetDirs.push(plan.targetDir);
      }
      const stagingDir = path.join(plan.targetDir, `.sync-staging-${token}`);
      fs.mkdirSync(stagingDir, { recursive: true });
      stagingDirs.push(stagingDir);

      for (const change of plan.changes) {
        if (isProtectedRuntimePath(change.relPath, plan.protectedRules)) {
          throw new Error(`Refusing to modify protected runtime path: ${plan.key}/${change.relPath}`);
        }
        const srcBuf = fs.readFileSync(change.srcAbs);
        const srcSha = computeBufferSha256(srcBuf);
        if (srcSha !== change.afterSha256) {
          throw new Error(`Source file changed concurrently before staging: ${change.relPath}`);
        }
        const stageAbs = resolveUnderRootStrict(stagingDir, change.relPath);
        fs.mkdirSync(path.dirname(stageAbs), { recursive: true });
        fs.writeFileSync(stageAbs, srcBuf);
        const stagedSha = computeFileSha256(stageAbs);
        if (stagedSha !== change.afterSha256) {
          throw new Error(`Staging SHA-256 mismatch for ${plan.key}/${change.relPath}`);
        }
        change.stageAbs = stageAbs;
      }
    }

    // Stage 2: 差异备份 + 原子写 backup-manifest.json
    fs.mkdirSync(snapshotDir, { recursive: true });
    snapshotCreated = true;

    const manifestTargets = [];
    for (const plan of plans) {
      const manifestEntries = [];
      for (const change of plan.changes) {
        let backupRelPath = null;
        if (change.existedBefore) {
          backupRelPath = path.posix.join('files', plan.key, change.relPath);
          const backupAbs = resolveUnderRootStrict(snapshotDir, backupRelPath);
          fs.mkdirSync(path.dirname(backupAbs), { recursive: true });
          fs.copyFileSync(change.dstAbs, backupAbs);
          const backupSha = computeFileSha256(backupAbs);
          if (backupSha !== change.beforeSha256) {
            throw new Error(`Backup verification failed for ${plan.key}/${change.relPath}`);
          }
          change.backupAbs = backupAbs;
        } else {
          change.backupAbs = null;
        }
        manifestEntries.push({
          action: change.action,
          relPath: change.relPath,
          existedBefore: change.existedBefore,
          beforeSha256: change.beforeSha256,
          afterSha256: change.afterSha256,
          backupRelPath,
        });
      }
      manifestTargets.push({
        key: plan.key,
        label: plan.label,
        targetDir: plan.targetDir,
        targetExistedBefore: plan.targetExists,
        protectedPaths: plan.protectedRules.map((r) => r.canonical),
        entries: manifestEntries,
      });
    }

    const backupManifest = {
      schemaVersion: 1,
      snapshotId: resolvedSnapshotId,
      createdAt: new Date().toISOString(),
      hostConfigPath: hostConfigAbs,
      hostConfigSha256Before,
      targets: manifestTargets,
    };
    const manifestBuf = Buffer.from(`${JSON.stringify(backupManifest, null, 2)}\n`, 'utf8');
    const manifestSha = computeBufferSha256(manifestBuf);
    atomicWriteFileSync(path.join(snapshotDir, 'backup-manifest.json'), manifestBuf, manifestSha);
  } catch (err) {
    cleanupPreCommit();
    throw err;
  }

  // Stage 3 & Stage 4: 快速 rename 提交（package.json / plugin.json 置后，避免触发守护进程半更新重启风暴） + 全量复核 + 宿主 config.json SHA-256 守卫
  const committed = [];
  let hostConfigSha256After;
  const isDeferredMetaFile = (relPath) => relPath === 'package.json' || relPath === 'plugin.json';
  try {
    let commitIdx = 0;
    for (const plan of plans) {
      const orderedChanges = [
        ...plan.changes.filter((c) => !isDeferredMetaFile(c.relPath)),
        ...plan.changes.filter((c) => isDeferredMetaFile(c.relPath)),
      ];
      for (const change of orderedChanges) {
        if (typeof hooks.beforeCommitFile === 'function') {
          hooks.beforeCommitFile(change.relPath, commitIdx, plan.key);
        }
        commitIdx += 1;
        assertNoSymlinkRelative(plan.targetDir, change.relPath);
        fs.mkdirSync(path.dirname(change.dstAbs), { recursive: true });
        clearReadOnlyIfRegular(change.dstAbs);
        retryFsOp(() => renameFn(change.stageAbs, change.dstAbs));
        committed.push({
          planKey: plan.key,
          relPath: change.relPath,
          targetDir: plan.targetDir,
          targetExistedBefore: plan.targetExists,
          dstAbs: change.dstAbs,
          existedBefore: change.existedBefore,
          beforeSha256: change.beforeSha256,
          backupAbs: change.backupAbs,
        });
      }
    }

    for (const plan of plans) {
      for (const change of plan.changes) {
        const postSha = computeFileSha256(change.dstAbs);
        if (postSha !== change.afterSha256) {
          throw new Error(`Post-commit SHA-256 mismatch for ${plan.key}/${change.relPath}`);
        }
      }
    }

    if (typeof hooks.afterCommitBeforeHostCheck === 'function') {
      hooks.afterCommitBeforeHostCheck({ plans, snapshotDir, hostConfigPath: hostConfigAbs });
    }
    hostConfigSha256After = assertHostConfigUnchanged(hostConfigAbs, hostConfigSha256Before);

    for (const sd of stagingDirs) {
      try {
        fs.rmSync(sd, { recursive: true, force: true });
      } catch {}
    }
  } catch (err) {
    const failedFiles = [];
    for (let i = committed.length - 1; i >= 0; i--) {
      const op = committed[i];
      try {
        if (op.existedBefore) {
          if (!op.backupAbs || !fs.existsSync(op.backupAbs)) {
            throw new Error(`Missing backup snapshot for ${op.planKey}/${op.relPath}`);
          }
          const origBuf = fs.readFileSync(op.backupAbs);
          if (computeBufferSha256(origBuf) !== op.beforeSha256) {
            throw new Error(`Corrupted backup snapshot for ${op.planKey}/${op.relPath}`);
          }
          assertNoSymlinkRelative(op.targetDir, op.relPath);
          atomicWriteFileSync(op.dstAbs, origBuf, op.beforeSha256, rollbackRenameFn);
        } else {
          if (fs.existsSync(op.dstAbs)) {
            assertNoSymlinkRelative(op.targetDir, op.relPath);
            const st = fs.lstatSync(op.dstAbs);
            if (st.isSymbolicLink() || !st.isFile()) {
              throw new Error(`Refusing to delete non-regular rollback target: ${op.planKey}/${op.relPath}`);
            }
            clearReadOnlyIfRegular(op.dstAbs);
            retryFsOp(() => fs.unlinkSync(op.dstAbs));
            pruneEmptyParentDirs(op.dstAbs, op.targetDir);
          }
        }
      } catch (rbErr) {
        failedFiles.push({
          path: `${op.planKey}/${op.relPath}`,
          destAbs: op.dstAbs,
          backupAbs: op.backupAbs || null,
          error: String(rbErr && rbErr.message ? rbErr.message : rbErr),
        });
      }
    }

    for (const sd of stagingDirs) {
      try {
        fs.rmSync(sd, { recursive: true, force: true });
      } catch {}
    }
    for (let i = createdTargetDirs.length - 1; i >= 0; i--) {
      removeDirIfEmpty(createdTargetDirs[i]);
    }

    const rollbackOk = failedFiles.length === 0;
    if (err && typeof err === 'object') {
      err.rolledBack = rollbackOk;
      err.rollbackResult = { ok: rollbackOk, failedFiles };
      err.snapshotDir = snapshotDir;
      if (!rollbackOk) {
        const failedList = failedFiles.map((f) => f.path).join(', ');
        err.message = `${err.message} [ROLLBACK INCOMPLETE: failed to restore ${failedList}; backup preserved at ${snapshotDir}]`;
      }
    }
    throw err;
  }

  return {
    ok: true,
    mode: 'apply',
    hostProcessTouched: false,
    hostConfigPath: hostConfigAbs,
    hostConfigSha256Before,
    hostConfigSha256After,
    hostConfigUnchanged: true,
    totalChanges,
    snapshotId: resolvedSnapshotId,
    snapshotDir,
    targets: plans.map(serializePlanSummary),
  };
}

function findLatestValidSnapshotDir(backupRoot) {
  assertDirNotSymlink(backupRoot, { allowMissing: false });
  const candidates = fs
    .readdirSync(backupRoot, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.') && !d.isSymbolicLink())
    .map((d) => d.name)
    .sort()
    .reverse();

  for (const name of candidates) {
    const dir = path.join(backupRoot, name);
    assertDirNotSymlink(dir, { allowMissing: false });
    if (fs.existsSync(path.join(dir, 'backup-manifest.json'))) {
      return { id: name, dir };
    }
  }
  throw new Error(`No valid backup snapshot containing backup-manifest.json found in: ${backupRoot}`);
}

function executeRollback({
  backupRoot,
  snapshotId,
  targetFilter = 'all',
  hostConfigAbs,
  hostConfigSha256Before,
  hooks = {},
}) {
  let snapshotDir;
  let resolvedId;
  if (snapshotId) {
    if (!isSafeRelPath(snapshotId) || snapshotId.includes('/')) {
      throw new Error(`Invalid snapshot ID: "${snapshotId}"`);
    }
    resolvedId = snapshotId;
    snapshotDir = resolveUnderRootStrict(backupRoot, snapshotId);
  } else {
    const latest = findLatestValidSnapshotDir(backupRoot);
    resolvedId = latest.id;
    snapshotDir = latest.dir;
  }

  assertDirNotSymlink(snapshotDir, { allowMissing: false });
  const manifestPath = path.join(snapshotDir, 'backup-manifest.json');
  let manifestStat;
  try {
    manifestStat = fs.lstatSync(manifestPath);
  } catch {
    throw new Error(`Missing backup-manifest.json in snapshot: ${snapshotDir}`);
  }
  if (manifestStat.isSymbolicLink() || !manifestStat.isFile()) {
    throw new Error(`Invalid backup-manifest.json file type in snapshot: ${snapshotDir}`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  if (!manifest || manifest.schemaVersion !== 1 || !Array.isArray(manifest.targets)) {
    throw new Error(`Invalid backup-manifest.json format in snapshot: ${snapshotDir}`);
  }

  if (targetFilter !== 'all' && !['prism-swiss', 'personal-studio'].includes(targetFilter)) {
    throw new Error(`Unknown --target value "${targetFilter}". Expected one of: all, prism-swiss, personal-studio`);
  }

  const selectedTargets =
    targetFilter === 'all' ? manifest.targets : manifest.targets.filter((t) => t.key === targetFilter);
  if (selectedTargets.length === 0) {
    throw new Error(`Snapshot "${resolvedId}" does not contain target "${targetFilter}"`);
  }

  // Pre-flight 校验所有快照负载与目标安全边界，不提前写盘
  for (const target of selectedTargets) {
    assertDirNotSymlink(target.targetDir, { allowMissing: true });
    const protectedRules = normalizeProtectedSet(target.protectedPaths || []);
    for (const entry of target.entries || []) {
      if (!isSafeRelPath(entry.relPath)) {
        throw new Error(`Unsafe relPath in backup manifest: "${entry.relPath}"`);
      }
      if (isProtectedRuntimePath(entry.relPath, protectedRules)) {
        throw new Error(`Refusing rollback on protected runtime path: ${target.key}/${entry.relPath}`);
      }
      assertNoSymlinkRelative(target.targetDir, entry.relPath);
      if (entry.existedBefore) {
        if (!entry.backupRelPath || !isSafeRelPath(entry.backupRelPath)) {
          throw new Error(`Invalid backupRelPath for ${target.key}/${entry.relPath}`);
        }
        assertNoSymlinkRelative(snapshotDir, entry.backupRelPath);
        const backupAbs = resolveUnderRootStrict(snapshotDir, entry.backupRelPath);
        if (!fs.existsSync(backupAbs)) {
          throw new Error(`Missing backup payload file: ${backupAbs}`);
        }
        const actualSha = computeFileSha256(backupAbs);
        if (actualSha !== entry.beforeSha256) {
          throw new Error(`Backup payload corrupted for ${target.key}/${entry.relPath}`);
        }
      }
    }
  }

  const rollbackRenameFn = typeof hooks.rollbackRenameSync === 'function' ? hooks.rollbackRenameSync : fs.renameSync;
  let restoredCount = 0;
  let removedCount = 0;
  const failedFiles = [];

  for (let tIdx = selectedTargets.length - 1; tIdx >= 0; tIdx--) {
    const target = selectedTargets[tIdx];
    const entries = Array.isArray(target.entries) ? target.entries : [];
    for (let eIdx = entries.length - 1; eIdx >= 0; eIdx--) {
      const entry = entries[eIdx];
      const dstAbs = resolveUnderRootStrict(target.targetDir, entry.relPath);
      try {
        assertNoSymlinkRelative(target.targetDir, entry.relPath);
        if (entry.existedBefore) {
          const backupAbs = resolveUnderRootStrict(snapshotDir, entry.backupRelPath);
          const origBuf = fs.readFileSync(backupAbs);
          atomicWriteFileSync(dstAbs, origBuf, entry.beforeSha256, rollbackRenameFn);
          restoredCount += 1;
        } else {
          let dstStat = null;
          try {
            dstStat = fs.lstatSync(dstAbs);
          } catch (e) {
            if (!e || e.code !== 'ENOENT') throw e;
          }
          if (dstStat) {
            if (dstStat.isSymbolicLink() || !dstStat.isFile()) {
              throw new Error(`Refusing to unlink symlink/non-regular file: ${dstAbs}`);
            }
            clearReadOnlyIfRegular(dstAbs);
            retryFsOp(() => fs.unlinkSync(dstAbs));
            pruneEmptyParentDirs(dstAbs, target.targetDir);
            removedCount += 1;
          }
        }
      } catch (err) {
        failedFiles.push({
          path: `${target.key}/${entry.relPath}`,
          destAbs: dstAbs,
          error: String(err && err.message ? err.message : err),
        });
      }
    }
    if (target.targetExistedBefore === false) {
      removeDirIfEmpty(target.targetDir);
    }
  }

  const hostConfigSha256After = assertHostConfigUnchanged(hostConfigAbs, hostConfigSha256Before);

  if (failedFiles.length > 0) {
    const failedList = failedFiles.map((f) => f.path).join(', ');
    const err = new Error(
      `ROLLBACK INCOMPLETE: failed to restore/remove ${failedList}; backup preserved at ${snapshotDir}`
    );
    err.code = 'ROLLBACK_INCOMPLETE';
    err.rollbackResult = { ok: false, failedFiles, restoredCount, removedCount };
    err.snapshotDir = snapshotDir;
    throw err;
  }

  return {
    ok: true,
    mode: 'rollback',
    target: targetFilter,
    hostProcessTouched: false,
    hostConfigPath: hostConfigAbs,
    hostConfigSha256Before,
    hostConfigSha256After,
    hostConfigUnchanged: true,
    snapshotId: resolvedId,
    snapshotDir,
    restoredCount,
    removedCount,
  };
}

function readFlagValue(flagName, argv, currentIndex) {
  const nextIdx = currentIndex + 1;
  if (nextIdx >= argv.length) {
    throw new Error(`Missing value for CLI option "${flagName}"`);
  }
  const value = argv[nextIdx];
  if (!value || value.startsWith('--')) {
    throw new Error(`Invalid value "${value}" for CLI option "${flagName}"`);
  }
  return { value, nextIdx };
}

export function parseCliArgs(argv) {
  const opts = {
    mode: null,
    target: 'all',
    pluginsDir: DEFAULT_PLUGINS_DIR,
    hostConfigPath: DEFAULT_HOST_CONFIG_PATH,
    backupRoot: DEFAULT_BACKUP_ROOT,
    snapshotId: null,
    json: false,
    help: false,
  };

  const setMode = (next) => {
    if (opts.mode && opts.mode !== next) {
      throw new Error(`Conflicting modes specified: --${opts.mode} and --${next}`);
    }
    opts.mode = next;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      setMode('dry-run');
    } else if (arg === '--apply') {
      setMode('apply');
    } else if (arg === '--rollback') {
      setMode('rollback');
      const next = argv[i + 1];
      if (next && !next.startsWith('--')) {
        opts.snapshotId = next;
        i += 1;
      }
    } else if (arg.startsWith('--rollback=')) {
      setMode('rollback');
      const val = arg.slice('--rollback='.length);
      if (!val) throw new Error('Missing value for CLI option "--rollback="');
      opts.snapshotId = val;
    } else if (arg === '--snapshot') {
      const res = readFlagValue('--snapshot', argv, i);
      opts.snapshotId = res.value;
      i = res.nextIdx;
    } else if (arg.startsWith('--snapshot=')) {
      const val = arg.slice('--snapshot='.length);
      if (!val) throw new Error('Missing value for CLI option "--snapshot="');
      opts.snapshotId = val;
    } else if (arg === '--target') {
      const res = readFlagValue('--target', argv, i);
      opts.target = res.value;
      i = res.nextIdx;
    } else if (arg.startsWith('--target=')) {
      const val = arg.slice('--target='.length);
      if (!val) throw new Error('Missing value for CLI option "--target="');
      opts.target = val;
    } else if (arg === '--plugins-dir') {
      const res = readFlagValue('--plugins-dir', argv, i);
      opts.pluginsDir = res.value;
      i = res.nextIdx;
    } else if (arg.startsWith('--plugins-dir=')) {
      const val = arg.slice('--plugins-dir='.length);
      if (!val) throw new Error('Missing value for CLI option "--plugins-dir="');
      opts.pluginsDir = val;
    } else if (arg === '--host-config') {
      const res = readFlagValue('--host-config', argv, i);
      opts.hostConfigPath = res.value;
      i = res.nextIdx;
    } else if (arg.startsWith('--host-config=')) {
      const val = arg.slice('--host-config='.length);
      if (!val) throw new Error('Missing value for CLI option "--host-config="');
      opts.hostConfigPath = val;
    } else if (arg === '--backup-root') {
      const res = readFlagValue('--backup-root', argv, i);
      opts.backupRoot = res.value;
      i = res.nextIdx;
    } else if (arg.startsWith('--backup-root=')) {
      const val = arg.slice('--backup-root='.length);
      if (!val) throw new Error('Missing value for CLI option "--backup-root="');
      opts.backupRoot = val;
    } else if (arg === '--json') {
      opts.json = true;
    } else if (arg === '--help' || arg === '-h') {
      opts.help = true;
    } else {
      throw new Error(`Unknown CLI argument: ${arg}`);
    }
  }

  if (!opts.mode) opts.mode = 'dry-run';
  return opts;
}

function formatHumanReport(result) {
  const lines = [];
  lines.push('=== 极简传统色 agy suite :: Lossless Live Sync ===');
  lines.push(`Mode                : ${result.mode.toUpperCase()}${result.mode === 'dry-run' ? ' (read-only preview; zero writes)' : ''}`);
  lines.push(`Host Process Guard  : zero process kill / restart (pure fs atomic sync)`);
  lines.push(`Host config.json    : ${result.hostConfigPath}`);
  lines.push(`SHA-256 (before)    : ${result.hostConfigSha256Before}`);
  lines.push(`SHA-256 (after)     : ${result.hostConfigSha256After}`);
  lines.push(`Integrity Assertion : ${result.hostConfigUnchanged ? 'PASS (identical)' : 'FAIL'}`);

  if (result.mode === 'rollback') {
    lines.push(`Target Filter       : ${result.target || 'all'}`);
    lines.push(`Snapshot            : ${result.snapshotId} (${result.snapshotDir})`);
    lines.push(`Restored UPDATEs    : ${result.restoredCount}`);
    lines.push(`Removed ADDs        : ${result.removedCount}`);
    return lines.join('\n');
  }

  if (result.snapshotDir) {
    lines.push(`Backup Snapshot     : ${result.snapshotDir}`);
  }
  lines.push(`Total Pending/Applied Changes: ${result.totalChanges}`);

  for (const t of result.targets) {
    lines.push('');
    lines.push(`[Target: ${t.key}] ${t.label}`);
    lines.push(`  Target Dir   : ${t.targetDir} (${t.targetExists ? 'exists' : 'new'})`);
    lines.push(`  Managed Files: ${t.managedTotal} (unchanged: ${t.unchangedCount}, add: ${t.addCount}, update: ${t.updateCount})`);
    if (t.protectedSkipped && t.protectedSkipped.length > 0) {
      lines.push(`  Protected Source Files Skipped (${t.protectedSkipped.length}): ${t.protectedSkipped.join(', ')}`);
    }
    if (t.protectedPresentInTarget.length > 0) {
      lines.push(`  Protected Runtime Files Preserved (${t.protectedPresentInTarget.length}): ${t.protectedPresentInTarget.join(', ')}`);
    }
    if (t.changes.length === 0) {
      lines.push('  Diff         : 0 differences (exact byte parity)');
    } else {
      lines.push(`  Diff (${t.changes.length} file${t.changes.length > 1 ? 's' : ''}):`);
      for (const c of t.changes) {
        lines.push(`    [${c.action.padEnd(6)}] ${c.relPath} (${c.size} B)`);
      }
    }
  }
  return lines.join('\n');
}

function printHelp() {
  console.log(`Usage: agy-node scripts/sync-live.mjs [mode] [options]
   (or: node scripts/sync-live.mjs [mode] [options])

Modes (mutually exclusive, default: --dry-run):
  --dry-run                Preview file differences without modifying target directories (default)
  --apply                  4-stage staging + backup to .backups/<timestamp>/ + atomic rename sync
  --rollback [snapshotId]  Restore files from latest (or specified) backup snapshot

Options:
  --target <all|prism-swiss|personal-studio>  Limit sync/rollback to a single package (default: all)
  --plugins-dir <path>     Override live Antigravity plugins directory
  --host-config <path>     Override ~/.gemini/config/config.json path for SHA-256 guard
  --backup-root <path>     Override .backups/ snapshot directory
  --snapshot <id>          Explicit snapshot ID for --rollback
  --json                   Print machine-readable JSON summary
  --help, -h               Show this help message`);
}

const isCliEntry = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isCliEntry) {
  try {
    const cli = parseCliArgs(process.argv.slice(2));
    if (cli.help) {
      printHelp();
      process.exit(0);
    }
    const result = runSync(cli);
    if (cli.json) {
      console.log(JSON.stringify(result, null, 2));
    } else {
      console.log(formatHumanReport(result));
    }
  } catch (err) {
    console.error(`[sync-live] ERROR: ${err && err.message ? err.message : err}`);
    process.exit(1);
  }
}
