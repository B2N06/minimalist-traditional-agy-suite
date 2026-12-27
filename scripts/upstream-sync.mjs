#!/usr/bin/env node
/**
 * 极简传统色 agy suite — 上游 Obsidian Prism 自动联动同步器 (scripts/upstream-sync.mjs)
 *
 * 零外部 npm 依赖，基于 upstream-sync.manifest.json 区分：
 *   - ownedFiles          : 本套件独有文件（永不覆盖、永不删除）
 *   - hookedUpstreamFiles : 最小侵入挂钩点（默认不盲覆盖，冲突时输出审查清单）
 *   - brandingFiles       : 品牌/图标/词典定制文件（默认不盲覆盖，冲突时输出审查清单）
 *   - 纯上游文件          : 可自动增量同步并跑全量门禁测试
 *
 * 用法：
 *   agy-node scripts/upstream-sync.mjs --check [--json]
 *   agy-node scripts/upstream-sync.mjs --dry-run [--ref <ref>] [--upstream-dir <dir>] [--json]
 *   agy-node scripts/upstream-sync.mjs --apply [--ref <ref>] [--upstream-dir <dir>] [--json]
 *   agy-node scripts/upstream-sync.mjs --fork-sync [--json]
 */

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
export const REPO_ROOT = path.resolve(path.dirname(__filename), '..');
export const DEFAULT_MANIFEST_PATH = path.join(REPO_ROOT, 'upstream-sync.manifest.json');

const IGNORED_TOP_SEGMENTS = new Set([
  '.git',
  'node_modules',
  'dist',
  '.bundle-cache',
  '.bundle-cache.json',
  'config.json',
  'daemon.log',
  '.daemon.pid',
  '.patched-shortcuts.json',
  '.relaunch-prompt-state.json',
]);
const SAFE_REF_RE = /^[A-Za-z0-9._/-]{1,128}$/;
const SAFE_SHA_RE = /^[0-9a-f]{40}$/i;
const SAFE_VER_RE = /^[0-9A-Za-z._+-]{1,64}$/;
const SAFE_REPO_SLUG_RE = /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;
const SAFE_UPSTREAM_URL_RE = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+(?:\.git)?$/;

export function isSafeRelPath(rel) {
  if (typeof rel !== 'string' || !rel || rel.includes('\0')) return false;
  if (rel.startsWith('/') || rel.startsWith('\\') || /^[a-zA-Z]:/.test(rel) || rel.startsWith('//')) return false;
  const norm = rel.replace(/\\/g, '/');
  const segs = norm.split('/');
  if (segs.some((s) => !s || s === '.' || s === '..')) return false;
  if (IGNORED_TOP_SEGMENTS.has(segs[0])) return false;
  return true;
}

export function isSafeGitRef(ref) {
  return typeof ref === 'string' && !ref.startsWith('-') && !ref.startsWith('/') && !ref.includes('..') && SAFE_REF_RE.test(ref);
}

export function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

export function collectRegularFiles(rootDir) {
  const out = new Map();
  const rootReal = fs.realpathSync(rootDir);
  const walk = (dirAbs, relPrefix) => {
    const ents = fs.readdirSync(dirAbs, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name));
    for (const ent of ents) {
      if (!relPrefix && IGNORED_TOP_SEGMENTS.has(ent.name)) continue;
      const abs = path.join(dirAbs, ent.name);
      const st = fs.lstatSync(abs);
      if (st.isSymbolicLink()) continue;
      const rel = relPrefix ? `${relPrefix}/${ent.name}` : ent.name;
      if (!isSafeRelPath(rel)) continue;
      if (st.isDirectory()) {
        walk(abs, rel);
      } else if (st.isFile()) {
        const realAbs = fs.realpathSync(abs);
        if (!realAbs.startsWith(rootReal + path.sep) && realAbs !== rootReal) continue;
        out.set(rel, { abs, size: st.size, sha256: sha256File(abs) });
      }
    }
  };
  if (fs.existsSync(rootDir)) walk(rootDir, '');
  return out;
}

export function loadManifest(manifestPath = DEFAULT_MANIFEST_PATH) {
  const raw = fs.readFileSync(manifestPath, 'utf8');
  const data = JSON.parse(raw);
  if (!data || typeof data !== 'object' || !data.upstreamRepo || !data.targetSubdir) {
    throw new Error(`Invalid upstream-sync manifest at ${manifestPath}`);
  }
  if (!SAFE_REPO_SLUG_RE.test(String(data.upstreamRepo || ''))) {
    throw new Error(`Unsafe upstreamRepo in manifest: ${data.upstreamRepo}`);
  }
  if (data.forkRepo && !SAFE_REPO_SLUG_RE.test(String(data.forkRepo))) {
    throw new Error(`Unsafe forkRepo in manifest: ${data.forkRepo}`);
  }
  if (!isSafeRelPath(String(data.targetSubdir || '').replace(/\\/g, '/'))) {
    throw new Error(`Unsafe targetSubdir in manifest: ${data.targetSubdir}`);
  }
  if (!SAFE_UPSTREAM_URL_RE.test(String(data.upstreamUrl || ''))) {
    throw new Error(`Unsafe upstreamUrl in manifest: ${data.upstreamUrl}`);
  }
  const branch = String(data.upstreamBranch || 'main');
  if (!isSafeGitRef(branch)) {
    throw new Error(`Unsafe upstreamBranch in manifest: ${branch}`);
  }
  const normList = (arr) =>
    [...new Set((Array.isArray(arr) ? arr : []).map((p) => String(p || '').replace(/\\/g, '/').trim()).filter(isSafeRelPath))].sort();
  return {
    ...data,
    upstreamBranch: branch,
    ownedFiles: normList(data.ownedFiles),
    hookedUpstreamFiles: normList(data.hookedUpstreamFiles),
    brandingFiles: normList(data.brandingFiles),
  };
}

export function parseCliArgs(argv = process.argv.slice(2)) {
  let mode = '';
  let ref = '';
  let upstreamDir = '';
  let manifestPath = DEFAULT_MANIFEST_PATH;
  let asJson = false;
  let allowHookOverwrite = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check' || arg === '--dry-run' || arg === '--apply' || arg === '--fork-sync') {
      if (mode) throw new Error(`Conflicting mode flags: --${mode} and ${arg}`);
      mode = arg.slice(2);
    } else if (arg === '--json') {
      asJson = true;
    } else if (arg === '--allow-hook-overwrite') {
      allowHookOverwrite = true;
    } else if (arg === '--ref') {
      const next = argv[++i];
      if (!isSafeGitRef(next)) {
        throw new Error(`Invalid --ref value: ${next || '(empty)'}`);
      }
      ref = next;
    } else if (arg === '--upstream-dir') {
      const next = argv[++i];
      if (!next || next.startsWith('--')) throw new Error('Option --upstream-dir requires a directory path');
      upstreamDir = path.resolve(next);
    } else if (arg === '--manifest') {
      const next = argv[++i];
      if (!next || next.startsWith('--')) throw new Error('Option --manifest requires a file path');
      manifestPath = path.resolve(next);
    } else if (arg === '--help' || arg === '-h') {
      mode = 'help';
    } else {
      throw new Error(`Unknown option: ${arg}`);
    }
  }
  if (!mode) mode = 'check';
  return { mode, ref, upstreamDir, manifestPath, asJson, allowHookOverwrite };
}

function runGit(args, { cwd = REPO_ROOT, timeout = 30000 } = {}) {
  const safeCfg = [
    '-c', 'protocol.ext.allow=never',
    '-c', 'submodule.recurse=false',
    '-c', 'core.fsmonitor=false',
    '-c', 'core.quotepath=false',
  ];
  return execFileSync('git', [...safeCfg, ...args], {
    cwd,
    encoding: 'utf8',
    windowsHide: true,
    timeout,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

export function classifyUpstreamDiff({ targetDir, upstreamDir, manifest, upstreamChangedFiles = null }) {
  const ownedSet = new Set(manifest.ownedFiles);
  const hookedSet = new Set(manifest.hookedUpstreamFiles);
  const brandingSet = new Set(manifest.brandingFiles);
  const changedSet = Array.isArray(upstreamChangedFiles) ? new Set(upstreamChangedFiles.map((f) => f.replace(/\\/g, '/'))) : null;

  const targetFiles = collectRegularFiles(targetDir);
  const upstreamFiles = collectRegularFiles(upstreamDir);

  const safeAdds = [];
  const safeUpdates = [];
  const safeDeletes = [];
  const hookedConflicts = [];
  const brandingConflicts = [];
  const ownedPreserved = [];

  for (const [rel, upMeta] of upstreamFiles.entries()) {
    if (ownedSet.has(rel)) {
      ownedPreserved.push(rel);
      continue;
    }
    const curMeta = targetFiles.get(rel);
    const sameContent = Boolean(curMeta && curMeta.sha256 === upMeta.sha256);
    if (hookedSet.has(rel)) {
      if (!sameContent && (!changedSet || changedSet.has(rel))) hookedConflicts.push(rel);
      continue;
    }
    if (brandingSet.has(rel)) {
      if (!sameContent && (!changedSet || changedSet.has(rel))) brandingConflicts.push(rel);
      continue;
    }
    if (!curMeta) safeAdds.push(rel);
    else if (!sameContent) safeUpdates.push(rel);
  }

  for (const rel of targetFiles.keys()) {
    if (ownedSet.has(rel)) {
      if (!ownedPreserved.includes(rel)) ownedPreserved.push(rel);
      continue;
    }
    if (!upstreamFiles.has(rel)) {
      if (hookedSet.has(rel)) hookedConflicts.push(rel);
      else if (brandingSet.has(rel)) brandingConflicts.push(rel);
      else safeDeletes.push(rel);
    }
  }

  for (const list of [safeAdds, safeUpdates, safeDeletes, hookedConflicts, brandingConflicts, ownedPreserved]) {
    list.sort();
  }

  return {
    safeAdds,
    safeUpdates,
    safeDeletes,
    hookedConflicts,
    brandingConflicts,
    ownedPreserved,
    hasConflicts: hookedConflicts.length > 0 || brandingConflicts.length > 0,
  };
}

export function assertSafePathInsideRoot(rootDir, rel, { requireExists = false } = {}) {
  if (!isSafeRelPath(rel)) throw new Error(`Unsafe relative path: ${rel}`);
  const rootReal = fs.realpathSync(rootDir);
  const segs = rel.replace(/\\/g, '/').split('/');
  let cur = rootReal;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    let st = null;
    try {
      st = fs.lstatSync(cur);
    } catch (err) {
      if (err && err.code === 'ENOENT') {
        if (requireExists) throw new Error(`Missing path: ${rel}`);
        continue;
      }
      throw err;
    }
    if (st.isSymbolicLink()) {
      throw new Error(`Refusing symlink in path chain: ${rel}`);
    }
    if (i < segs.length - 1 && !st.isDirectory()) {
      throw new Error(`Non-directory ancestor in path chain: ${rel}`);
    }
  }
  const dest = path.resolve(rootReal, ...segs);
  if (!dest.startsWith(rootReal + path.sep)) throw new Error(`Path escapes root: ${rel}`);
  return { rootReal, dest };
}

function pruneEmptyParents(dirAbs, rootReal) {
  let cur = path.resolve(dirAbs);
  while (cur.length > rootReal.length && cur.startsWith(rootReal + path.sep)) {
    try {
      const ents = fs.readdirSync(cur);
      if (ents.length > 0) break;
      fs.rmdirSync(cur);
    } catch {
      break;
    }
    cur = path.dirname(cur);
  }
}

export function applyUpstreamPlan({
  targetDir,
  upstreamDir,
  plan,
  manifestPath = null,
  manifest = null,
  upstreamMeta = null,
  allowHookOverwrite = false,
  dryRun = false,
}) {
  const filesToCopy = [...plan.safeAdds, ...plan.safeUpdates];
  const filesToDelete = [...plan.safeDeletes];
  if (allowHookOverwrite) {
    for (const rel of [...plan.hookedConflicts, ...plan.brandingConflicts]) {
      const upPath = path.join(upstreamDir, ...rel.split('/'));
      let st = null;
      try { st = fs.lstatSync(upPath); } catch {}
      if (st && st.isFile() && !st.isSymbolicLink()) filesToCopy.push(rel);
      else if (!st) filesToDelete.push(rel);
    }
  }

  if (!dryRun) {
    for (const rel of filesToCopy) {
      const { dest: src } = assertSafePathInsideRoot(upstreamDir, rel, { requireExists: true });
      const { rootReal, dest: dst } = assertSafePathInsideRoot(targetDir, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      const parentReal = fs.realpathSync(path.dirname(dst));
      if (parentReal !== rootReal && !parentReal.startsWith(rootReal + path.sep)) {
        throw new Error(`Parent escapes target root: ${rel}`);
      }
      fs.copyFileSync(src, dst);
    }
    for (const rel of filesToDelete) {
      const { rootReal, dest: dst } = assertSafePathInsideRoot(targetDir, rel);
      try {
        const st = fs.lstatSync(dst);
        if (st.isSymbolicLink()) throw new Error(`Refusing to delete symlink: ${rel}`);
        fs.unlinkSync(dst);
        pruneEmptyParents(path.dirname(dst), rootReal);
      } catch (err) {
        if (!err || err.code !== 'ENOENT') throw err;
      }
    }
    if (manifestPath && manifest && upstreamMeta?.commit) {
      const cleanSync = !plan.hasConflicts || allowHookOverwrite;
      const safeVer = SAFE_VER_RE.test(String(upstreamMeta.version || '')) ? String(upstreamMeta.version) : manifest.syncedVersion;
      const nextManifest = {
        ...manifest,
        ...(cleanSync
          ? {
              syncedCommit: upstreamMeta.commit,
              syncedVersion: safeVer,
              syncedAt: new Date().toISOString().slice(0, 10),
            }
          : {
              pendingUpstreamCommit: upstreamMeta.commit,
              pendingUpstreamVersion: safeVer,
            }),
      };
      if (cleanSync) {
        delete nextManifest.pendingUpstreamCommit;
        delete nextManifest.pendingUpstreamVersion;
      }
      fs.writeFileSync(manifestPath, JSON.stringify(nextManifest, null, 2) + '\n', 'utf8');
    }
  }

  return {
    dryRun,
    copiedCount: filesToCopy.length,
    deletedCount: filesToDelete.length,
    manifestAdvanced: Boolean(!dryRun && manifestPath && upstreamMeta?.commit && (!plan.hasConflicts || allowHookOverwrite)),
  };
}

export function readPackageVersion(dirPath) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(dirPath, 'package.json'), 'utf8'));
    const ver = typeof pkg?.version === 'string' ? pkg.version.trim() : '';
    return SAFE_VER_RE.test(ver) ? ver : '';
  } catch {
    return '';
  }
}

export function parseLsRemoteCommit(lsRemoteStdout) {
  const lines = String(lsRemoteStdout || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  if (lines.length === 0) return '';
  const peeled = lines.find((l) => /\^\{\}$/.test(l));
  const picked = peeled || lines[0];
  const commit = picked.split(/\s+/)[0] || '';
  return SAFE_SHA_RE.test(commit) ? commit.toLowerCase() : '';
}

function probeRemoteHead(manifest, ref) {
  if (ref && SAFE_SHA_RE.test(ref)) return ref.toLowerCase();
  const branchRef = ref || `refs/heads/${manifest.upstreamBranch || 'main'}`;
  const out = runGit(['ls-remote', '--', manifest.upstreamUrl, branchRef]);
  const commit = parseLsRemoteCommit(out);
  if (!commit) {
    throw new Error(`Could not resolve remote commit for ${manifest.upstreamUrl} (${branchRef})`);
  }
  return commit;
}

function cloneUpstreamTemp(manifest, ref, baseCommit = '') {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-upstream-sync-'));
  try {
    const args = ['clone', '--depth', '50'];
    if (!ref) args.push('--branch', manifest.upstreamBranch || 'main');
    args.push('--', manifest.upstreamUrl, tmpDir);
    runGit(args, { timeout: 120000 });
    if (ref) {
      try {
        runGit(['fetch', '--depth', '50', 'origin', '--', ref], { cwd: tmpDir, timeout: 60000 });
        runGit(['checkout', '--detach', 'FETCH_HEAD'], { cwd: tmpDir, timeout: 30000 });
      } catch {
        runGit(['checkout', '--detach', ref], { cwd: tmpDir, timeout: 30000 });
      }
    }
    if (baseCommit && SAFE_SHA_RE.test(baseCommit)) {
      let hasBase = false;
      try {
        runGit(['cat-file', '-e', `${baseCommit}^{commit}`], { cwd: tmpDir, timeout: 5000 });
        hasBase = true;
      } catch {}
      if (!hasBase) {
        try {
          runGit(['fetch', '--depth', '200', 'origin', baseCommit], { cwd: tmpDir, timeout: 60000 });
        } catch {
          try { runGit(['fetch', '--unshallow', 'origin'], { cwd: tmpDir, timeout: 90000 }); } catch {}
        }
      }
    }
    return tmpDir;
  } catch (err) {
    fs.rmSync(tmpDir, { recursive: true, force: true });
    throw err;
  }
}

function computeUpstreamChangedFiles(upstreamDir, baseCommit, headCommit) {
  if (!baseCommit || !headCommit) return null;
  if (baseCommit.toLowerCase() === headCommit.toLowerCase()) return [];
  try {
    const out = runGit(['diff', '--name-only', `${baseCommit}..${headCommit}`], { cwd: upstreamDir, timeout: 15000 });
    return out.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  } catch {
    return null;
  }
}

function runForkSync(manifest) {
  const ghOut = execFileSync('gh', ['repo', 'sync', manifest.forkRepo, '--source', manifest.upstreamRepo, '--branch', manifest.upstreamBranch || 'main'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    windowsHide: true,
    timeout: 60000,
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
  return { ok: true, forkRepo: manifest.forkRepo, upstreamRepo: manifest.upstreamRepo, output: ghOut || 'synced' };
}

function printResult(obj, asJson) {
  if (asJson) {
    console.log(JSON.stringify(obj, null, 2));
    return;
  }
  if (obj.mode === 'check') {
    console.log(`[upstream:check] upstream=${obj.upstreamRepo} synced=${obj.syncedVersion} (${obj.syncedCommit.slice(0, 7)}) latest=${obj.latestCommit.slice(0, 7)} hasUpdate=${obj.hasUpdate}`);
    return;
  }
  if (obj.mode === 'fork-sync') {
    console.log(`[upstream:fork-sync] ${obj.forkRepo} <- ${obj.upstreamRepo}: ${obj.output}`);
    return;
  }
  console.log(
    `[upstream:${obj.mode}] ${obj.upstreamRepo} ${obj.syncedVersion} (${obj.syncedCommit.slice(0, 7)}) -> ${obj.latestVersion || '?'} (${(obj.latestCommit || '').slice(0, 7)})`
  );
  console.log(
    `  safeAdds=${obj.plan.safeAdds.length} safeUpdates=${obj.plan.safeUpdates.length} safeDeletes=${obj.plan.safeDeletes.length} ` +
      `hookedConflicts=${obj.plan.hookedConflicts.length} brandingConflicts=${obj.plan.brandingConflicts.length} ownedPreserved=${obj.plan.ownedPreserved.length}`
  );
  if (obj.plan.hookedConflicts.length) console.log(`  hookedConflicts:\n    - ${obj.plan.hookedConflicts.join('\n    - ')}`);
  if (obj.plan.brandingConflicts.length) console.log(`  brandingConflicts:\n    - ${obj.plan.brandingConflicts.join('\n    - ')}`);
}

async function main() {
  const cli = parseCliArgs();
  if (cli.mode === 'help') {
    console.log('Usage: agy-node scripts/upstream-sync.mjs [--check|--dry-run|--apply|--fork-sync] [--ref <ref>] [--upstream-dir <dir>] [--json]');
    return 0;
  }
  const manifest = loadManifest(cli.manifestPath);
  const targetDir = path.resolve(path.dirname(cli.manifestPath), manifest.targetSubdir);

  if (cli.mode === 'fork-sync') {
    const res = { mode: 'fork-sync', ...runForkSync(manifest) };
    printResult(res, cli.asJson);
    return 0;
  }

  if (cli.mode === 'check') {
    let latestCommit = '';
    let latestVersion = '';
    if (cli.upstreamDir) {
      latestCommit = runGit(['rev-parse', 'HEAD'], { cwd: cli.upstreamDir }).toLowerCase();
      latestVersion = readPackageVersion(cli.upstreamDir);
    } else {
      latestCommit = probeRemoteHead(manifest, cli.ref);
    }
    const res = {
      ok: true,
      mode: 'check',
      upstreamRepo: manifest.upstreamRepo,
      syncedVersion: manifest.syncedVersion,
      syncedCommit: manifest.syncedCommit,
      latestVersion: latestVersion || manifest.syncedVersion,
      latestCommit,
      hasUpdate: latestCommit !== String(manifest.syncedCommit || '').toLowerCase(),
    };
    printResult(res, cli.asJson);
    return 0;
  }

  let tempDir = '';
  const upDir = cli.upstreamDir || (tempDir = cloneUpstreamTemp(manifest, cli.ref, manifest.syncedCommit));
  try {
    let latestCommit = '';
    try { latestCommit = runGit(['rev-parse', 'HEAD'], { cwd: upDir }).toLowerCase(); } catch {}
    const latestVersion = readPackageVersion(upDir);
    const upstreamChangedFiles = computeUpstreamChangedFiles(upDir, manifest.syncedCommit, latestCommit);
    const plan = classifyUpstreamDiff({ targetDir, upstreamDir: upDir, manifest, upstreamChangedFiles });
    const applied = applyUpstreamPlan({
      targetDir,
      upstreamDir: upDir,
      plan,
      manifestPath: cli.manifestPath,
      manifest,
      upstreamMeta: { commit: latestCommit, version: latestVersion },
      allowHookOverwrite: cli.allowHookOverwrite,
      dryRun: cli.mode === 'dry-run',
    });
    const res = {
      ok: true,
      mode: cli.mode,
      upstreamRepo: manifest.upstreamRepo,
      syncedVersion: manifest.syncedVersion,
      syncedCommit: manifest.syncedCommit,
      latestVersion,
      latestCommit,
      hasUpdate: latestCommit ? latestCommit !== String(manifest.syncedCommit || '').toLowerCase() : plan.safeAdds.length + plan.safeUpdates.length + plan.safeDeletes.length > 0,
      plan,
      applied,
    };
    printResult(res, cli.asJson);
    return 0;
  } finally {
    if (tempDir) fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  main().then((code) => process.exit(code)).catch((err) => {
    console.error(`[upstream-sync] ${err?.message || err}`);
    process.exit(1);
  });
}
