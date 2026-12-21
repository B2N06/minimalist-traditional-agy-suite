import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  cleanOrphanIndexedDbCaches,
  restoreQuarantinedCaches,
  scanOrphanIndexedDbCaches,
} from '../src/allocator/cache-hygiene.mjs';
import {
  ALLOCATOR_INTERVAL_MS,
  applyLibraryAllocation,
  planLibraryAllocation,
  rollbackLibraryAllocation,
} from '../src/allocator/library-allocator.mjs';
import {
  CORE_UNIVERSAL_PLUGINS,
  classifyProject,
  decodeFolderUri,
  loadRegisteredProjects,
} from '../src/allocator/project-classifier.mjs';
import { resolveStampsForWorkspace } from '../src/stamps/project-stamps.mjs';

function makeTempDir(prefix = 'studio-p2-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

test('1. Project classifier decodes Windows file:/// URIs, rejects UNC/remote hosts, classifies all 5 personal archetypes & honors user locks', () => {
  const decoded = decodeFolderUri('file:///d%3A/%E5%88%9B%E6%84%8F%E5%AE%9E%E9%AA%8C');
  assert.ok(decoded.toLowerCase().endsWith('创意实验'));
  assert.equal(decodeFolderUri('\\\\evil-host\\share\\ws'), '');
  assert.equal(decodeFolderUri('\\/evil-host/share'), '');
  assert.equal(decodeFolderUri('file://attacker.local/share/ws'), '');

  // Missing IndexedDB directory must report numeric reclaimableMB: 0
  const missingScan = scanOrphanIndexedDbCaches({ indexedDbDir: path.join(os.tmpdir(), 'nonexistent-idb-dir-xyz') });
  assert.equal(missingScan.reclaimableMB, 0);

  const base = makeTempDir();
  try {
    const projectsDir = path.join(base, 'projects');
    const wsCreative = path.join(base, '创意实验');
    const wsVideo = path.join(base, '视频');
    const wsWeb = path.join(base, '网站建设');
    const wsGh = path.join(base, 'GitHub项目维护');
    const wsDaily = path.join(base, '日常任务');
    for (const d of [projectsDir, wsCreative, wsVideo, wsWeb, wsGh, wsDaily]) fs.mkdirSync(d, { recursive: true });

    const mkProj = (id, name, dir) =>
      fs.writeFileSync(
        path.join(projectsDir, `${id}.json`),
        JSON.stringify({ id, name, projectResources: { resources: [{ folderUri: `file:///${dir.replace(/\\/g, '/')}` }] } }),
        'utf8'
      );
    mkProj('p1', '创意实验', wsCreative);
    mkProj('p2', '视频', wsVideo);
    mkProj('p3', '网站建设', wsWeb);
    mkProj('p4', 'GitHub项目维护', wsGh);
    mkProj('p5', '日常任务', wsDaily);
    // Internal sidecar project without folderUri must be skipped
    fs.writeFileSync(path.join(projectsDir, 'sidecar.json'), JSON.stringify({ id: 's1', name: 'obsidian-prism/daemon', projectResources: {} }), 'utf8');

    const loaded = loadRegisteredProjects({ projectsDir });
    assert.equal(loaded.length, 5);

    const map = Object.fromEntries(loaded.map((p) => [p.name, classifyProject(p, { locks: { p2: { pin: ['cloudflare'], exclude: ['demolab'] } } })]));
    assert.equal(map['创意实验'].archetype, 'creative-lab');
    assert.equal(map['视频'].archetype, 'video-studio');
    assert.equal(map['网站建设'].archetype, 'web-builder');
    assert.equal(map['GitHub项目维护'].archetype, 'github-maint');
    assert.equal(map['日常任务'].archetype, 'daily-ops');
    assert.ok(map['视频'].recommendedPlugins.includes('cloudflare'), 'pinned plugin must be included');
    assert.equal(map['视频'].recommendedPlugins.includes('demolab'), false, 'excluded plugin must be omitted');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('2. Library allocator: dry-run 0 writes, apply zero-copy move + .agents/plugins.json + config.json SHA-256 lock + full rollback', () => {
  const base = makeTempDir();
  try {
    const pluginsDir = path.join(base, 'config', 'plugins');
    const libraryPluginsDir = path.join(base, 'library', 'plugins');
    const projectsDir = path.join(base, 'config', 'projects');
    const stateDir = path.join(base, 'state');
    const hostConfigPath = path.join(base, 'config', 'config.json');
    const wsVideo = path.join(base, '视频');
    const wsWeb = path.join(base, '网站建设');

    for (const d of [pluginsDir, projectsDir, stateDir, wsVideo, wsWeb]) fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(hostConfigPath, JSON.stringify({ theme: 'swiss', version: 1 }), 'utf8');
    const origSha = crypto.createHash('sha256').update(fs.readFileSync(hostConfigPath)).digest('hex');

    // Seed core + vertical plugins
    for (const p of [...CORE_UNIVERSAL_PLUGINS, 'ui-ux-pro-max', 'cloudflare', 'gemini-api', 'gcalendar']) {
      const pDir = path.join(pluginsDir, p);
      fs.mkdirSync(pDir, { recursive: true });
      fs.writeFileSync(path.join(pDir, 'plugin.json'), JSON.stringify({ name: p }), 'utf8');
    }

    // Pre-existing custom user entry in wsWeb/.agents/plugins.json must be preserved
    fs.mkdirSync(path.join(wsWeb, '.agents'), { recursive: true });
    fs.writeFileSync(
      path.join(wsWeb, '.agents', 'plugins.json'),
      JSON.stringify({ entries: [{ path: './local-custom-plugins' }] }, null, 2),
      'utf8'
    );

    const projects = [
      { id: 'pv', name: '视频', folderPath: wsVideo },
      { id: 'pw', name: '网站建设', folderPath: wsWeb },
    ];
    let nowMs = 1_700_000_000_000;
    const commonOpts = { pluginsDir, libraryPluginsDir, projectsDir, stateDir, hostConfigPath, projects, now: () => nowMs };

    // Dry-run makes zero mutations
    const dry = applyLibraryAllocation({ ...commonOpts, dryRun: true });
    assert.equal(dry.ok, true);
    assert.equal(dry.applied, false);
    assert.equal(dry.plan.summary.moveToLibraryCount, 4);
    assert.equal(fs.existsSync(libraryPluginsDir), false);

    // Apply moves vertical plugins to library, keeps core plugins global, writes .agents/plugins.json, preserves host config.json SHA-256
    const applied = applyLibraryAllocation({ ...commonOpts, dryRun: false });
    assert.equal(applied.ok, true);
    assert.equal(applied.applied, true);
    assert.equal(applied.movedCount, 4);
    assert.equal(applied.manifestsUpdated, 2);
    assert.equal(applied.hostConfigSha256, origSha);
    assert.equal(fs.existsSync(path.join(pluginsDir, 'obsidian-prism')), true);
    assert.equal(fs.existsSync(path.join(pluginsDir, 'cloudflare')), false);
    assert.equal(fs.existsSync(path.join(libraryPluginsDir, 'cloudflare')), true);

    const webManifest = JSON.parse(fs.readFileSync(path.join(wsWeb, '.agents', 'plugins.json'), 'utf8'));
    assert.equal(webManifest.entries.length, 2, 'must preserve existing user entry and append library entry');
    assert.equal(webManifest.entries[0].path, './local-custom-plugins');
    assert.ok(webManifest.entries[1].include_only.includes('cloudflare'));
    assert.ok(webManifest.entries[1].include_only.includes('ui-ux-pro-max'));

    // 3-day cadence check: not due 1 day later, due after 3 days
    nowMs += 24 * 3600 * 1000;
    assert.equal(planLibraryAllocation(commonOpts).due, false);
    nowMs += ALLOCATOR_INTERVAL_MS;
    assert.equal(planLibraryAllocation(commonOpts).due, true);

    // Full rollback restores every moved plugin and original .agents/plugins.json
    const rb = rollbackLibraryAllocation({ stateDir });
    assert.equal(rb.ok, true);
    assert.equal(rb.restoredPlugins, 4);
    assert.equal(rb.restoredManifests, 2);
    assert.equal(fs.existsSync(path.join(pluginsDir, 'cloudflare')), true);
    assert.equal(fs.existsSync(path.join(wsVideo, '.agents', 'plugins.json')), false);
    const restoredWeb = JSON.parse(fs.readFileSync(path.join(wsWeb, '.agents', 'plugins.json'), 'utf8'));
    assert.deepEqual(restoredWeb.entries, [{ path: './local-custom-plugins' }]);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('3. IndexedDB orphan cache hygiene: protects active ports, recent (<24h) & non-loopback dirs; reversible quarantine & restore', () => {
  const base = makeTempDir();
  try {
    const idbDir = path.join(base, 'IndexedDB');
    const stateDir = path.join(base, 'state');
    fs.mkdirSync(idbDir, { recursive: true });
    const nowMs = 1_700_000_000_000;
    const oldSec = Math.floor((nowMs - 72 * 3600 * 1000) / 1000);
    const freshSec = Math.floor((nowMs - 2 * 3600 * 1000) / 1000);

    const mkIdb = (name, sec, bytes = 2048) => {
      const d = path.join(idbDir, name);
      fs.mkdirSync(d, { recursive: true });
      const f = path.join(d, '000001.ldb');
      fs.writeFileSync(f, 'x'.repeat(bytes), 'utf8');
      fs.utimesSync(f, sec, sec);
      fs.utimesSync(d, sec, sec);
      return d;
    };

    mkIdb('https_127.0.0.1_50101.indexeddb.leveldb', oldSec, 4096); // orphan -> candidate
    mkIdb('https_127.0.0.1_50227.indexeddb.leveldb', oldSec, 4096); // active port -> protected
    mkIdb('https_127.0.0.1_50333.indexeddb.leveldb', freshSec, 4096); // recent <24h -> protected
    mkIdb('https_gemini.google.com_0.indexeddb.leveldb', oldSec, 4096); // non-loopback -> ignored

    const scan = scanOrphanIndexedDbCaches({
      indexedDbDir: idbDir,
      activePorts: [50227],
      lsAddress: '',
      prismDaemonLog: path.join(base, 'missing.log'),
      now: () => nowMs,
    });
    assert.equal(scan.totalLoopbackDirs, 3);
    assert.equal(scan.reclaimableCount, 1);
    assert.equal(scan.candidates[0].port, 50101);
    assert.equal(scan.skippedActiveCount, 1);
    assert.equal(scan.skippedRecentCount, 1);

    const cleanRes = cleanOrphanIndexedDbCaches({
      indexedDbDir: idbDir,
      stateDir,
      activePorts: [50227],
      lsAddress: '',
      prismDaemonLog: path.join(base, 'missing.log'),
      now: () => nowMs,
      dryRun: false,
    });
    assert.equal(cleanRes.ok, true);
    assert.equal(cleanRes.quarantinedCount, 1);
    assert.equal(fs.existsSync(path.join(idbDir, 'https_127.0.0.1_50101.indexeddb.leveldb')), false);
    assert.equal(fs.existsSync(path.join(idbDir, 'https_127.0.0.1_50227.indexeddb.leveldb')), true);
    assert.equal(fs.existsSync(path.join(idbDir, 'https_gemini.google.com_0.indexeddb.leveldb')), true);

    const rest = restoreQuarantinedCaches(cleanRes.quarantineManifestPath);
    assert.equal(rest.ok, true);
    assert.equal(rest.restored, 1);
    assert.equal(fs.existsSync(path.join(idbDir, 'https_127.0.0.1_50101.indexeddb.leveldb')), true);
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});

test('4. Project adaptive Swiss stamps omit removed Live2D QC stamp & return traditional-color stamps per archetype', () => {
  const creative = resolveStampsForWorkspace('D:\\创意实验');
  assert.equal(creative.archetype, 'creative-lab');
  assert.equal(creative.stamps.length, 3);
  assert.ok(creative.stamps.some((s) => s.id === 'taste-gate'));
  assert.equal(creative.stamps.some((s) => s.id === 'live2d-qa'), false, 'Live2D QC stamp must be removed');

  const video = resolveStampsForWorkspace('D:\\视频');
  assert.equal(video.archetype, 'video-studio');
  assert.equal(video.stamps.length, 4);
  assert.ok(video.stamps.some((s) => s.id === 'flow-board'));

  const gh = resolveStampsForWorkspace('D:\\GitHub项目维护');
  assert.equal(gh.archetype, 'github-maint');
  assert.equal(gh.stamps.length, 4);
  assert.ok(gh.stamps.some((s) => s.id === 'security-audit'));
});

test('5. Library allocator never deletes source plugin on EPERM locked move', () => {
  const base = makeTempDir('studio-eperm-');
  try {
    const pluginsDir = path.join(base, 'config', 'plugins');
    const libraryPluginsDir = path.join(base, 'library', 'plugins');
    const projectsDir = path.join(base, 'config', 'projects');
    const stateDir = path.join(base, 'state');
    const hostConfigPath = path.join(base, 'config', 'config.json');
    for (const d of [pluginsDir, projectsDir, stateDir]) fs.mkdirSync(d, { recursive: true });
    fs.writeFileSync(hostConfigPath, JSON.stringify({ theme: 'swiss' }), 'utf8');
    const lockedDir = path.join(pluginsDir, 'locked-plugin');
    fs.mkdirSync(lockedDir, { recursive: true });
    fs.writeFileSync(path.join(lockedDir, 'plugin.json'), '{"name":"locked-plugin"}', 'utf8');

    const fakeFs = {
      ...fs,
      renameSync: (src, dst) => {
        if (src === lockedDir) {
          const e = new Error('EPERM: operation not permitted');
          e.code = 'EPERM';
          throw e;
        }
        return fs.renameSync(src, dst);
      },
    };
    const res = applyLibraryAllocation({
      pluginsDir,
      libraryPluginsDir,
      projectsDir,
      stateDir,
      hostConfigPath,
      projects: [],
      dryRun: false,
      skipLocked: true,
      fs: fakeFs,
    });
    assert.equal(res.ok, true);
    assert.equal(res.lockedCount, 1);
    assert.equal(fs.existsSync(path.join(lockedDir, 'plugin.json')), true, 'locked source plugin must remain intact on EPERM');
    assert.equal(fs.existsSync(path.join(libraryPluginsDir, 'locked-plugin')), false, 'locked plugin must not be partially copied to library');
  } finally {
    fs.rmSync(base, { recursive: true, force: true });
  }
});
