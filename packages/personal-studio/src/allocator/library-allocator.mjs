// Minimalist Traditional-Color agy suite — Phase 2 Zero-Copy Central Library Plugin & Skill Allocator.
// Enforces 3-day cadence, dry-run default, reversible backup-manifest.json, full ancestor/dangling symlink rejection, and host config.json SHA-256 invariance.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import {
  CORE_UNIVERSAL_PLUGINS,
  classifyProject,
  loadRegisteredProjects,
} from './project-classifier.mjs';

export const ALLOCATOR_INTERVAL_MS = 3 * 24 * 3600 * 1000;
const GENERATED_MARKER = 'personal-studio-library-allocator';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function normCmp(p) {
  return process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p);
}

function isInside(rootPath, targetPath) {
  const r = normCmp(rootPath);
  const t = normCmp(targetPath);
  return t === r || t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
}

function assertNoSymlink(targetPath, fsApi = fs) {
  let st;
  try {
    st = fsApi.lstatSync(targetPath);
  } catch (err) {
    if (err && err.code === 'ENOENT') return null;
    throw err;
  }
  if (st.isSymbolicLink()) throw new Error(`Symlink rejected: ${targetPath}`);
  return st;
}

function assertNoSymlinkAncestors(targetPath, fsApi = fs) {
  const abs = path.resolve(targetPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    const st = assertNoSymlink(cur, fsApi);
    if (!st) break;
  }
}

function sha256File(filePath, fsApi = fs) {
  if (!filePath) return '';
  const st = assertNoSymlink(filePath, fsApi);
  if (!st) return '';
  if (!st.isFile()) throw new Error(`Refusing non-regular file for SHA-256: ${filePath}`);
  return crypto.createHash('sha256').update(fsApi.readFileSync(filePath)).digest('hex');
}

function readJsonOrNull(filePath, fsApi = fs) {
  try {
    const st = assertNoSymlink(filePath, fsApi);
    if (!st || !st.isFile()) return null;
    return JSON.parse(fsApi.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function writeTextAtomic(filePath, text, fsApi = fs) {
  assertNoSymlinkAncestors(filePath, fsApi);
  const dir = path.dirname(filePath);
  fsApi.mkdirSync(dir, { recursive: true });
  assertNoSymlink(filePath, fsApi);
  const rand = crypto.randomBytes(4).toString('hex');
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}-${rand}`;
  fsApi.writeFileSync(tmp, text, 'utf8');
  fsApi.renameSync(tmp, filePath);
}

function writeJsonAtomic(filePath, obj, fsApi = fs) {
  writeTextAtomic(filePath, JSON.stringify(obj, null, 2) + '\n', fsApi);
}

function formatStamp(ms) {
  const d = new Date(ms);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}-${crypto.randomBytes(2).toString('hex')}`;
}

export function listInstalledPluginNames(dirPath, fsApi = fs) {
  if (!dirPath) return [];
  const st = assertNoSymlink(dirPath, fsApi);
  if (!st || !st.isDirectory()) return [];
  return fsApi
    .readdirSync(dirPath, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('.'))
    .map((d) => d.name)
    .sort();
}

export function buildProjectPluginsManifest(existingObj, libraryPluginsRef, includeOnly) {
  const base = existingObj && typeof existingObj === 'object' ? { ...existingObj } : {};
  const prevEntries = Array.isArray(base.entries) ? base.entries : [];
  const preserved = prevEntries.filter(
    (e) => e && typeof e === 'object' && e.path !== libraryPluginsRef && e._managedBy !== GENERATED_MARKER
  );
  const nextEntries = [...preserved];
  if (includeOnly.length > 0) {
    nextEntries.push({
      path: libraryPluginsRef,
      include_only: [...new Set(includeOnly)].sort(),
    });
  }
  const out = {};
  for (const [k, v] of Object.entries(base)) {
    if (k === 'entries' || FORBIDDEN_KEYS.has(k)) continue;
    out[k] = v;
  }
  out.entries = nextEntries;
  return out;
}

export function loadAllocatorState(stateDir, fsApi = fs) {
  const statePath = path.join(stateDir, 'allocator-state.json');
  return readJsonOrNull(statePath, fsApi) || { lastRunAt: 0, lastMode: 'none', lastBackupManifest: null };
}

export function loadAllocatorLocks(stateDir, fsApi = fs) {
  const raw = readJsonOrNull(path.join(stateDir, 'allocator-locks.json'), fsApi);
  if (!raw || typeof raw !== 'object') return { globalCore: [], projects: {} };
  const safeProjects = Object.create(null);
  if (raw.projects && typeof raw.projects === 'object') {
    for (const [k, v] of Object.entries(raw.projects)) {
      if (!FORBIDDEN_KEYS.has(k) && v && typeof v === 'object') safeProjects[k] = v;
    }
  }
  return {
    globalCore: Array.isArray(raw.globalCore) ? raw.globalCore.filter((x) => typeof x === 'string') : [],
    projects: safeProjects,
  };
}

export function saveAllocatorLocks(stateDir, locks, fsApi = fs) {
  const safeProjects = {};
  if (locks?.projects && typeof locks.projects === 'object') {
    for (const [k, v] of Object.entries(locks.projects)) {
      if (!FORBIDDEN_KEYS.has(k) && v && typeof v === 'object') {
        safeProjects[k] = {
          pin: Array.isArray(v.pin) ? v.pin.filter((x) => typeof x === 'string') : [],
          exclude: Array.isArray(v.exclude) ? v.exclude.filter((x) => typeof x === 'string') : [],
        };
      }
    }
  }
  writeJsonAtomic(
    path.join(stateDir, 'allocator-locks.json'),
    {
      globalCore: Array.isArray(locks?.globalCore) ? locks.globalCore.filter((x) => typeof x === 'string') : [],
      projects: safeProjects,
    },
    fsApi
  );
}

export function planLibraryAllocation(opts = {}) {
  const fsApi = opts.fs || fs;
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const homeDir = opts.homeDir || os.homedir();
  const pluginsDir = opts.pluginsDir || path.join(homeDir, '.gemini', 'config', 'plugins');
  const libraryPluginsDir = opts.libraryPluginsDir || path.join(homeDir, '.gemini', 'library', 'plugins');
  const projectsDir = opts.projectsDir || path.join(homeDir, '.gemini', 'config', 'projects');
  const hostConfigPath = opts.hostConfigPath || path.join(homeDir, '.gemini', 'config', 'config.json');
  const stateDir = opts.stateDir || path.join(homeDir, '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const libraryRefPath = opts.libraryRefPath || '~/.gemini/library/plugins';

  const state = loadAllocatorState(stateDir, fsApi);
  const locks = opts.locks || loadAllocatorLocks(stateDir, fsApi);
  const due = Boolean(opts.force || !state.lastRunAt || nowMs - Number(state.lastRunAt) >= ALLOCATOR_INTERVAL_MS);

  const coreSet = new Set([
    ...CORE_UNIVERSAL_PLUGINS,
    ...(Array.isArray(opts.corePlugins) ? opts.corePlugins : []),
    ...(Array.isArray(locks.globalCore) ? locks.globalCore : []),
  ]);

  const activeGlobalPlugins = listInstalledPluginNames(pluginsDir, fsApi);
  const libraryPlugins = listInstalledPluginNames(libraryPluginsDir, fsApi);
  const librarySet = new Set(libraryPlugins);
  const allKnownPlugins = new Set([...activeGlobalPlugins, ...libraryPlugins]);

  const conflicts = activeGlobalPlugins.filter((name) => !coreSet.has(name) && librarySet.has(name));
  const pluginsToMoveToLibrary = activeGlobalPlugins.filter((name) => !coreSet.has(name) && !librarySet.has(name));
  const keptInGlobal = activeGlobalPlugins.filter((name) => coreSet.has(name));

  const registered = opts.projects || loadRegisteredProjects({ projectsDir, fs: fsApi });
  const classified = registered.map((proj) => classifyProject(proj, { fs: fsApi, locks: locks.projects || {} }));

  const projectPlans = [];
  for (const cp of classified) {
    const workspaceExists = Boolean(cp.folderPath && fsApi.existsSync(cp.folderPath));
    const mountable = cp.recommendedPlugins.filter((p) => !coreSet.has(p) && allKnownPlugins.has(p));
    const manifestPath = path.join(cp.folderPath, '.agents', 'plugins.json');
    const existing = workspaceExists ? readJsonOrNull(manifestPath, fsApi) : null;
    const nextManifest = buildProjectPluginsManifest(existing, libraryRefPath, mountable);
    const existingSerialized = existing ? JSON.stringify(existing, null, 2) + '\n' : '';
    const nextSerialized = JSON.stringify(nextManifest, null, 2) + '\n';
    const changed = workspaceExists && existingSerialized !== nextSerialized && (mountable.length > 0 || existing !== null);

    projectPlans.push({
      id: cp.id,
      name: cp.name,
      folderPath: cp.folderPath,
      workspaceExists,
      archetype: cp.archetype,
      markers: cp.markers,
      mountedFromLibrary: mountable,
      pinnedPlugins: cp.pinnedPlugins,
      excludedPlugins: cp.excludedPlugins,
      manifestPath,
      changed,
      nextManifest,
    });
  }

  return {
    ok: conflicts.length === 0,
    conflicts,
    generatedAt: nowMs,
    due,
    nextDueAt: state.lastRunAt ? Number(state.lastRunAt) + ALLOCATOR_INTERVAL_MS : nowMs,
    pluginsDir,
    libraryPluginsDir,
    libraryRefPath,
    hostConfigPath,
    hostConfigSha256: sha256File(hostConfigPath, fsApi),
    stateDir,
    summary: {
      totalKnownPlugins: allKnownPlugins.size,
      keptInGlobalCount: keptInGlobal.length,
      moveToLibraryCount: pluginsToMoveToLibrary.length,
      alreadyInLibraryCount: libraryPlugins.length,
      conflictCount: conflicts.length,
      projectsScanned: projectPlans.length,
      manifestsToUpdate: projectPlans.filter((p) => p.changed).length,
    },
    keptInGlobal,
    pluginsToMoveToLibrary,
    alreadyInLibrary: libraryPlugins,
    projectPlans,
  };
}

function copyDirSafe(srcDir, dstDir, fsApi = fs) {
  fsApi.mkdirSync(dstDir, { recursive: true });
  for (const ent of fsApi.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    const st = fsApi.lstatSync(s);
    if (st.isSymbolicLink()) {
      throw new Error(`symlink_inside_plugin_rejected: ${s}`);
    }
    if (st.isDirectory()) {
      copyDirSafe(s, d, fsApi);
    } else if (st.isFile()) {
      fsApi.copyFileSync(s, d);
    }
  }
}

function moveDirResilient(src, dst, fsApi = fs) {
  try {
    fsApi.renameSync(src, dst);
    return;
  } catch (err) {
    // Only fall back to copy+remove on cross-device moves (EXDEV). Never delete src on EPERM (Windows locked files).
    if (err?.code !== 'EXDEV') throw err;
    if (typeof fsApi.copyFileSync !== 'function' || typeof fsApi.rmSync !== 'function') throw err;
    try {
      copyDirSafe(src, dst, fsApi);
      fsApi.rmSync(src, { recursive: true, force: true, maxRetries: 2, retryDelay: 50 });
    } catch (mvErr) {
      try {
        if (fsApi.existsSync(dst)) fsApi.rmSync(dst, { recursive: true, force: true });
      } catch {}
      throw mvErr;
    }
  }
}

export function applyLibraryAllocation(opts = {}) {
  const fsApi = opts.fs || fs;
  const dryRun = opts.dryRun !== false;
  const plan = planLibraryAllocation(opts);
  if (dryRun) {
    return { ok: plan.ok, mode: 'dry-run', applied: false, backupManifestPath: null, conflicts: plan.conflicts, plan };
  }
  if (plan.conflicts.length > 0) {
    return { ok: false, mode: 'apply', applied: false, error: `library_name_conflicts: ${plan.conflicts.join(', ')}`, conflicts: plan.conflicts, plan };
  }

  const shaBefore = sha256File(plan.hostConfigPath, fsApi);
  const stamp = formatStamp(plan.generatedAt);
  const backupsDir = path.join(plan.stateDir, 'backups', `allocator-${stamp}`);

  assertNoSymlinkAncestors(plan.pluginsDir, fsApi);
  assertNoSymlinkAncestors(plan.libraryPluginsDir, fsApi);
  assertNoSymlinkAncestors(backupsDir, fsApi);
  fsApi.mkdirSync(backupsDir, { recursive: true });
  fsApi.mkdirSync(plan.libraryPluginsDir, { recursive: true });

  const movedPlugins = [];
  const lockedPlugins = [];
  const manifestBackups = [];
  const skipLocked = opts.skipLocked === true;

  try {
    for (const pluginName of plan.pluginsToMoveToLibrary) {
      const src = path.join(plan.pluginsDir, pluginName);
      const dst = path.join(plan.libraryPluginsDir, pluginName);
      assertNoSymlink(src, fsApi);
      const dstSt = assertNoSymlink(dst, fsApi);
      if (dstSt) throw new Error(`Destination already exists in library: ${dst}`);
      try {
        moveDirResilient(src, dst, fsApi);
        movedPlugins.push({ name: pluginName, from: src, to: dst });
      } catch (mvErr) {
        if (skipLocked && (mvErr?.code === 'EPERM' || mvErr?.code === 'EBUSY' || mvErr?.code === 'EACCES' || mvErr?.code === 'ENOTEMPTY')) {
          lockedPlugins.push({ name: pluginName, code: mvErr.code, message: mvErr.message });
          continue;
        }
        throw mvErr;
      }
    }

    for (const proj of plan.projectPlans) {
      if (!proj.changed || !proj.workspaceExists) continue;
      assertNoSymlinkAncestors(proj.folderPath, fsApi);
      const agentsDir = path.join(proj.folderPath, '.agents');
      assertNoSymlink(agentsDir, fsApi);
      const mSt = assertNoSymlink(proj.manifestPath, fsApi);
      const existed = Boolean(mSt);
      const prevContent = existed ? fsApi.readFileSync(proj.manifestPath, 'utf8') : null;
      manifestBackups.push({ manifestPath: proj.manifestPath, projectRoot: proj.folderPath, existed, prevContent });
      writeJsonAtomic(proj.manifestPath, proj.nextManifest, fsApi);
    }

    const shaAfter = sha256File(plan.hostConfigPath, fsApi);
    if (shaBefore !== shaAfter) {
      throw new Error(`HOST_CONFIG_SHA256_MISMATCH: before=${shaBefore} after=${shaAfter}`);
    }

    const manifest = {
      kind: 'library-allocator-backup',
      createdAt: plan.generatedAt,
      pluginsDir: plan.pluginsDir,
      libraryPluginsDir: plan.libraryPluginsDir,
      hostConfigSha256: shaAfter,
      movedPlugins,
      manifestBackups,
    };
    const backupManifestPath = path.join(backupsDir, 'backup-manifest.json');
    writeJsonAtomic(backupManifestPath, manifest, fsApi);
    writeJsonAtomic(
      path.join(plan.stateDir, 'allocator-state.json'),
      { lastRunAt: plan.generatedAt, lastMode: 'apply', lastBackupManifest: backupManifestPath },
      fsApi
    );

    return {
      ok: true,
      mode: 'apply',
      applied: true,
      backupManifestPath,
      movedCount: movedPlugins.length,
      lockedCount: lockedPlugins.length,
      lockedPlugins,
      manifestsUpdated: manifestBackups.length,
      hostConfigSha256: shaAfter,
      plan,
    };
  } catch (err) {
    const rollbackErrors = [];
    for (let i = manifestBackups.length - 1; i >= 0; i--) {
      const b = manifestBackups[i];
      try {
        assertNoSymlink(b.manifestPath, fsApi);
        if (b.existed && b.prevContent !== null) writeTextAtomic(b.manifestPath, b.prevContent, fsApi);
        else if (!b.existed && fsApi.existsSync(b.manifestPath)) fsApi.unlinkSync(b.manifestPath);
      } catch (e) {
        rollbackErrors.push(`manifest ${b.manifestPath}: ${e.message}`);
      }
    }
    for (let i = movedPlugins.length - 1; i >= 0; i--) {
      const m = movedPlugins[i];
      try {
        assertNoSymlink(m.to, fsApi);
        assertNoSymlink(m.from, fsApi);
        if (fsApi.existsSync(m.to) && !fsApi.existsSync(m.from)) moveDirResilient(m.to, m.from, fsApi);
      } catch (e) {
        rollbackErrors.push(`plugin ${m.name}: ${e.message}`);
      }
    }
    return {
      ok: false,
      mode: 'apply',
      applied: false,
      error: err.message,
      rolledBack: rollbackErrors.length === 0,
      rollbackErrors,
      plan,
    };
  }
}

export function rollbackLibraryAllocation(opts = {}) {
  const fsApi = opts.fs || fs;
  const homeDir = opts.homeDir || os.homedir();
  const hasExplicitRoots = Boolean(opts.pluginsDir || opts.libraryPluginsDir || opts.homeDir);
  const expectedPluginsDir = path.resolve(opts.pluginsDir || path.join(homeDir, '.gemini', 'config', 'plugins'));
  const expectedLibraryDir = path.resolve(opts.libraryPluginsDir || path.join(homeDir, '.gemini', 'library', 'plugins'));
  const stateDir = opts.stateDir || path.join(homeDir, '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const state = loadAllocatorState(stateDir, fsApi);
  const manifestPath = opts.backupManifestPath || state.lastBackupManifest;
  if (!manifestPath) return { ok: false, error: 'backup_manifest_not_found' };
  try { assertNoSymlinkAncestors(manifestPath, fsApi); } catch { return { ok: false, error: 'manifest_symlink_rejected' }; }
  const mSt = assertNoSymlink(manifestPath, fsApi);
  if (!mSt || !mSt.isFile()) return { ok: false, error: 'backup_manifest_not_found' };

  const manifest = readJsonOrNull(manifestPath, fsApi);
  if (!manifest || manifest.kind !== 'library-allocator-backup') {
    return { ok: false, error: 'invalid_backup_manifest' };
  }
  if (typeof manifest.pluginsDir !== 'string' || !path.isAbsolute(manifest.pluginsDir) || path.basename(path.resolve(manifest.pluginsDir)).toLowerCase() !== 'plugins') {
    return { ok: false, error: 'invalid_manifest_plugins_dir' };
  }
  if (typeof manifest.libraryPluginsDir !== 'string' || !path.isAbsolute(manifest.libraryPluginsDir) || path.basename(path.resolve(manifest.libraryPluginsDir)).toLowerCase() !== 'plugins') {
    return { ok: false, error: 'invalid_manifest_library_dir' };
  }
  const allowedPluginsDir = hasExplicitRoots ? expectedPluginsDir : path.resolve(manifest.pluginsDir);
  const allowedLibraryDir = hasExplicitRoots ? expectedLibraryDir : path.resolve(manifest.libraryPluginsDir);

  let restoredManifests = 0;
  let restoredPlugins = 0;
  const errors = [];

  for (let i = (manifest.manifestBackups || []).length - 1; i >= 0; i--) {
    const b = manifest.manifestBackups[i];
    try {
      if (!b || typeof b.manifestPath !== 'string' || !path.isAbsolute(b.manifestPath)) {
        throw new Error(`Invalid rollback manifest path: ${b?.manifestPath}`);
      }
      if (path.basename(b.manifestPath).toLowerCase() !== 'plugins.json' || path.basename(path.dirname(b.manifestPath)) !== '.agents') {
        throw new Error(`Invalid rollback manifest path: ${b.manifestPath}`);
      }
      if (typeof b.projectRoot !== 'string' || !b.projectRoot.trim() || !path.isAbsolute(b.projectRoot) || !isInside(b.projectRoot, b.manifestPath)) {
        throw new Error(`Rollback manifest escapes projectRoot: ${b.manifestPath}`);
      }
      assertNoSymlinkAncestors(b.manifestPath, fsApi);
      const st = assertNoSymlink(b.manifestPath, fsApi);
      if (b.existed && typeof b.prevContent === 'string') {
        writeTextAtomic(b.manifestPath, b.prevContent, fsApi);
      } else if (!b.existed && st) {
        fsApi.unlinkSync(b.manifestPath);
      }
      restoredManifests += 1;
    } catch (e) {
      errors.push(`manifest ${b?.manifestPath}: ${e.message}`);
    }
  }

  for (let i = (manifest.movedPlugins || []).length - 1; i >= 0; i--) {
    const m = manifest.movedPlugins[i];
    try {
      if (!m || typeof m.to !== 'string' || typeof m.from !== 'string' || !path.isAbsolute(m.to) || !path.isAbsolute(m.from)) {
        throw new Error(`Invalid rollback plugin paths: ${m?.name}`);
      }
      if (!isInside(allowedLibraryDir, m.to)) {
        throw new Error(`Rollback source escapes libraryPluginsDir: ${m.to}`);
      }
      if (!isInside(allowedPluginsDir, m.from)) {
        throw new Error(`Rollback target escapes pluginsDir: ${m.from}`);
      }
      assertNoSymlinkAncestors(m.to, fsApi);
      assertNoSymlinkAncestors(m.from, fsApi);
      const toSt = assertNoSymlink(m.to, fsApi);
      const fromSt = assertNoSymlink(m.from, fsApi);
      if (toSt && !fromSt) {
        fsApi.mkdirSync(path.dirname(m.from), { recursive: true });
        moveDirResilient(m.to, m.from, fsApi);
        restoredPlugins += 1;
      }
    } catch (e) {
      errors.push(`plugin ${m?.name}: ${e.message}`);
    }
  }

  writeJsonAtomic(
    path.join(stateDir, 'allocator-state.json'),
    { ...state, lastMode: 'rollback', lastRollbackAt: Date.now() },
    fsApi
  );
  return { ok: errors.length === 0, restoredPlugins, restoredManifests, errors, backupManifestPath: manifestPath };
}
