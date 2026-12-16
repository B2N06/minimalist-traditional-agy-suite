import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { computeFileSha256, parseCliArgs, runSync } from '../scripts/sync-live.mjs';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const SYNC_SCRIPT_PATH = path.join(REPO_ROOT, 'scripts', 'sync-live.mjs');

function createSandbox({ usePartPreprocess = true } = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-suite-sync-test-'));
  const repoRoot = path.join(base, 'repo');
  const pluginsDir = path.join(base, 'plugins');
  const hostConfigDir = path.join(base, 'host-config');
  const backupRoot = path.join(base, 'backups');

  fs.mkdirSync(path.join(repoRoot, 'packages', 'prism-swiss', 'src', 'compiler'), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, 'packages', 'prism-swiss', 'src', 'platform'), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, 'packages', 'personal-studio', 'tests'), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, 'packages', 'personal-studio', 'src', 'tests'), { recursive: true });
  fs.mkdirSync(path.join(repoRoot, 'packages', 'personal-studio', 'skills', 'demo'), { recursive: true });
  fs.mkdirSync(path.join(pluginsDir, 'obsidian-prism'), { recursive: true });
  fs.mkdirSync(hostConfigDir, { recursive: true });

  if (usePartPreprocess) {
    // Static manifest loader should be preferred over cdp.js so cdp.js side effects never run.
    fs.writeFileSync(
      path.join(repoRoot, 'packages', 'prism-swiss', 'src', 'compiler', 'part-preprocess.cjs'),
      "module.exports = { buildSyncRootFiles: () => ['plugin.json', 'style.css'], SYNC_SUBDIRS: ['src'] };\n",
      'utf8'
    );
    fs.writeFileSync(
      path.join(repoRoot, 'packages', 'prism-swiss', 'cdp.js'),
      "throw new Error('cdp.js side effects must NOT run when part-preprocess.cjs exists');\n",
      'utf8'
    );
  } else {
    fs.writeFileSync(
      path.join(repoRoot, 'packages', 'prism-swiss', 'cdp.js'),
      "module.exports = { SYNC_ROOT_FILES: ['plugin.json', 'style.css'], SYNC_SUBDIRS: ['src'] };\n",
      'utf8'
    );
  }

  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'prism-swiss', 'plugin.json'),
    JSON.stringify({ name: 'obsidian-prism', version: '1.0.9-beta.10' }, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'prism-swiss', 'style.css'),
    ':root { --swiss-bg: #F7F4ED; }\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'prism-swiss', 'src', 'runtime.js'),
    'export const ok = true;\n',
    'utf8'
  );
  // Rogue runtime file in source must be skipped as protected
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'prism-swiss', 'config.json'),
    '{"rogue":true}\n',
    'utf8'
  );

  // personal-studio fixture (including nested tests/, .tmp.*, and non-root skills/demo/config.json)
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'plugin.json'),
    JSON.stringify({ name: 'personal-studio', displayName: '极简传统色 Studio', version: '0.1.0' }, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'README.md'),
    '# Personal Studio\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'tests', 'smoke.test.mjs'),
    '// must not sync root tests/\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'src', 'index.mjs'),
    'export const studio = 1;\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'src', 'tests', 'fixture.json'),
    '{"ignore":true}\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'src', 'scratch.tmp.1'),
    'temp\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(repoRoot, 'packages', 'personal-studio', 'skills', 'demo', 'config.json'),
    '{"skillTemplate":true}\n',
    'utf8'
  );

  // Live obsidian-prism pre-existing files + protected runtime state
  fs.writeFileSync(
    path.join(pluginsDir, 'obsidian-prism', 'plugin.json'),
    JSON.stringify({ name: 'obsidian-prism', version: '1.0.9-beta.10' }, null, 2) + '\n',
    'utf8'
  );
  fs.writeFileSync(
    path.join(pluginsDir, 'obsidian-prism', 'style.css'),
    ':root { --old-bg: #000000; }\n',
    'utf8'
  );
  fs.writeFileSync(path.join(pluginsDir, 'obsidian-prism', 'config.json'), '{"userTheme":"keep"}\n', 'utf8');
  fs.writeFileSync(path.join(pluginsDir, 'obsidian-prism', '.daemon.pid'), '12345\n', 'utf8');
  fs.writeFileSync(path.join(pluginsDir, 'obsidian-prism', 'daemon.log'), 'live log\n', 'utf8');
  fs.writeFileSync(path.join(pluginsDir, 'obsidian-prism', '.patched-shortcuts.json'), '{"lnk":1}\n', 'utf8');

  const hostConfigPath = path.join(hostConfigDir, 'config.json');
  fs.writeFileSync(hostConfigPath, JSON.stringify({ protectedHostSetting: true }, null, 2) + '\n', 'utf8');

  return { base, repoRoot, pluginsDir, hostConfigPath, backupRoot };
}

test('sync-live.mjs static redline: zero child_process or process kill calls', () => {
  const raw = fs.readFileSync(SYNC_SCRIPT_PATH, 'utf8');
  const codeOnly = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  assert.equal(/\bchild_process\b/.test(codeOnly), false, 'sync-live.mjs code must not import or reference child_process');
  assert.equal(
    /\btaskkill\b|\bStop-Process\b|\bprocess\.kill\b/i.test(codeOnly),
    false,
    'sync-live.mjs code must never invoke kill/process termination'
  );
});

test('parseCliArgs defaults to dry-run, rejects conflicts, and validates option values', () => {
  assert.equal(parseCliArgs([]).mode, 'dry-run');
  assert.equal(parseCliArgs(['--dry-run']).mode, 'dry-run');
  assert.equal(parseCliArgs(['--apply']).mode, 'apply');
  assert.equal(parseCliArgs(['--rollback']).mode, 'rollback');
  assert.throws(() => parseCliArgs(['--dry-run', '--apply']), /Conflicting modes/);
  assert.throws(() => parseCliArgs(['--apply', '--rollback']), /Conflicting modes/);

  // Missing option value guards
  assert.throws(() => parseCliArgs(['--apply', '--target']), /Missing value for CLI option "--target"/);
  assert.throws(() => parseCliArgs(['--plugins-dir']), /Missing value for CLI option "--plugins-dir"/);
  assert.throws(() => parseCliArgs(['--snapshot', '--apply']), /Invalid value "--apply" for CLI option "--snapshot"/);
  assert.throws(() => parseCliArgs(['--target=']), /Missing value for CLI option "--target="/);
});

test('dry-run uses static part-preprocess without cdp.js side effects and filters nested tests/tmp properly', () => {
  const sb = createSandbox({ usePartPreprocess: true });
  try {
    const beforeHostSha = computeFileSha256(sb.hostConfigPath);
    const beforeStyle = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8');

    const res = runSync({
      mode: 'dry-run',
      repoRoot: sb.repoRoot,
      pluginsDir: sb.pluginsDir,
      hostConfigPath: sb.hostConfigPath,
      backupRoot: sb.backupRoot,
    });

    assert.equal(res.ok, true);
    assert.equal(res.mode, 'dry-run');
    assert.equal(res.hostProcessTouched, false);
    assert.equal(res.hostConfigUnchanged, true);
    assert.equal(res.hostConfigSha256Before, beforeHostSha);
    assert.equal(res.hostConfigSha256After, beforeHostSha);

    const prism = res.targets.find((t) => t.key === 'prism-swiss');
    const studio = res.targets.find((t) => t.key === 'personal-studio');
    assert.equal(prism.updateCount, 1);
    assert.equal(prism.addCount, 2, 'src/runtime.js + src/compiler/part-preprocess.cjs');
    assert.equal(prism.unchangedCount, 1);
    assert.ok(prism.protectedPresentInTarget.includes('config.json'));
    assert.ok(prism.protectedPresentInTarget.includes('.daemon.pid'));
    assert.ok(prism.protectedPresentInTarget.includes('.patched-shortcuts.json'));

    const studioRels = studio.changes.map((c) => c.relPath);
    assert.ok(studioRels.includes('plugin.json'));
    assert.ok(studioRels.includes('README.md'));
    assert.ok(studioRels.includes('src/index.mjs'));
    assert.ok(studioRels.includes('skills/demo/config.json'), 'non-root config.json template should not be blocked');
    assert.equal(studioRels.some((r) => r.includes('tests/')), false, 'root and nested tests/ must be excluded');
    assert.equal(studioRels.some((r) => r.includes('scratch.tmp.1')), false, '*.tmp.* files must be excluded');

    // Zero disk mutations
    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8'), beforeStyle);
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'personal-studio')), false);
    assert.equal(fs.existsSync(sb.backupRoot), false);
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('apply creates backup snapshot, preserves protected runtime files, skips snapshot on 0-diff, and rollback restores', () => {
  const sb = createSandbox();
  try {
    const beforeHostSha = computeFileSha256(sb.hostConfigPath);
    const origStyle = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8');
    const origLiveConfig = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'config.json'), 'utf8');
    const origPid = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', '.daemon.pid'), 'utf8');
    const origShortcuts = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', '.patched-shortcuts.json'), 'utf8');

    const applyRes = runSync({
      mode: 'apply',
      repoRoot: sb.repoRoot,
      pluginsDir: sb.pluginsDir,
      hostConfigPath: sb.hostConfigPath,
      backupRoot: sb.backupRoot,
    });

    assert.equal(applyRes.ok, true);
    assert.equal(applyRes.hostConfigUnchanged, true);
    assert.ok(applyRes.snapshotDir && fs.existsSync(path.join(applyRes.snapshotDir, 'backup-manifest.json')));

    // Second apply with 0 diff must not create another snapshot directory
    const secondApply = runSync({
      mode: 'apply',
      repoRoot: sb.repoRoot,
      pluginsDir: sb.pluginsDir,
      hostConfigPath: sb.hostConfigPath,
      backupRoot: sb.backupRoot,
    });
    assert.equal(secondApply.totalChanges, 0);
    assert.equal(secondApply.snapshotDir, null);
    assert.equal(fs.readdirSync(sb.backupRoot).length, 1);

    // Delete one ADDed file on disk before rollback to verify removedCount only counts actually unlinked files
    fs.unlinkSync(path.join(sb.pluginsDir, 'personal-studio', 'README.md'));

    // Explicit snapshotId rollback
    const rbRes = runSync({
      mode: 'rollback',
      snapshotId: applyRes.snapshotId,
      repoRoot: sb.repoRoot,
      pluginsDir: sb.pluginsDir,
      hostConfigPath: sb.hostConfigPath,
      backupRoot: sb.backupRoot,
    });

    assert.equal(rbRes.ok, true);
    assert.equal(rbRes.hostConfigSha256After, beforeHostSha);
    assert.equal(rbRes.restoredCount, 1);
    assert.equal(rbRes.removedCount, 5, '6 added files minus 1 pre-deleted README.md = 5');

    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8'), origStyle);
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'obsidian-prism', 'src', 'runtime.js')), false);
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'personal-studio')), false);
    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'config.json'), 'utf8'), origLiveConfig);
    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', '.daemon.pid'), 'utf8'), origPid);
    assert.equal(
      fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', '.patched-shortcuts.json'), 'utf8'),
      origShortcuts
    );
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('apply --target isolates single package and rollback rejects missing target in snapshot', () => {
  const sb = createSandbox();
  try {
    const origStyle = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8');
    const res = runSync({
      mode: 'apply',
      target: 'personal-studio',
      repoRoot: sb.repoRoot,
      pluginsDir: sb.pluginsDir,
      hostConfigPath: sb.hostConfigPath,
      backupRoot: sb.backupRoot,
    });

    assert.equal(res.targets.length, 1);
    assert.equal(res.targets[0].key, 'personal-studio');
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'personal-studio', 'plugin.json')), true);
    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8'), origStyle);

    assert.throws(
      () =>
        runSync({
          mode: 'rollback',
          target: 'prism-swiss',
          snapshotId: res.snapshotId,
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
        }),
      /does not contain target "prism-swiss"/
    );
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('mid-commit failure automatically rolls back modified files and cleans empty created targetDir', () => {
  const sb = createSandbox();
  try {
    const origStyle = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8');

    assert.throws(
      () =>
        runSync({
          mode: 'apply',
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
          _testHooks: {
            beforeCommitFile(_relPath, idx) {
              if (idx === 3) {
                throw new Error('INJECTED_COMMIT_FAILURE');
              }
            },
          },
        }),
      (err) => {
        assert.match(err.message, /INJECTED_COMMIT_FAILURE/);
        assert.equal(err.rolledBack, true);
        assert.equal(err.rollbackResult.ok, true);
        assert.deepEqual(err.rollbackResult.failedFiles, []);
        return true;
      }
    );

    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8'), origStyle);
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'obsidian-prism', 'src', 'runtime.js')), false);
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'personal-studio')), false);
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('rollback failure surfaces ROLLBACK INCOMPLETE diagnostics and preserves snapshot backup', () => {
  const sb = createSandbox();
  try {
    assert.throws(
      () =>
        runSync({
          mode: 'apply',
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
          _testHooks: {
            beforeCommitFile(_relPath, idx) {
              if (idx === 3) {
                throw new Error('INJECTED_TRIGGER');
              }
            },
            rollbackRenameSync() {
              const e = new Error('LOCKED_DURING_ROLLBACK');
              e.code = 'EBUSY';
              throw e;
            },
          },
        }),
      (err) => {
        assert.match(err.message, /INJECTED_TRIGGER/);
        assert.match(err.message, /ROLLBACK INCOMPLETE/);
        assert.equal(err.rolledBack, false);
        assert.equal(err.rollbackResult.ok, false);
        assert.ok(err.rollbackResult.failedFiles.length > 0);
        assert.ok(err.snapshotDir && fs.existsSync(path.join(err.snapshotDir, 'backup-manifest.json')));
        return true;
      }
    );
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('HOST_CONFIG_SHA256_MISMATCH triggers automatic rollback and fails loudly', () => {
  const sb = createSandbox();
  try {
    const origStyle = fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8');

    assert.throws(
      () =>
        runSync({
          mode: 'apply',
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
          _testHooks: {
            afterCommitBeforeHostCheck() {
              fs.writeFileSync(sb.hostConfigPath, '{"tampered":true}\n', 'utf8');
            },
          },
        }),
      (err) => {
        assert.equal(err.code, 'HOST_CONFIG_SHA256_MISMATCH');
        assert.equal(err.rolledBack, true);
        return true;
      }
    );

    assert.equal(fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8'), origStyle);
    assert.equal(fs.existsSync(path.join(sb.pluginsDir, 'personal-studio')), false);
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('corrupted backup payload aborts rollback during pre-flight without partial writes', () => {
  const sb = createSandbox();
  try {
    const applyRes = runSync({
      mode: 'apply',
      repoRoot: sb.repoRoot,
      pluginsDir: sb.pluginsDir,
      hostConfigPath: sb.hostConfigPath,
      backupRoot: sb.backupRoot,
    });

    const backupStyle = path.join(applyRes.snapshotDir, 'files', 'prism-swiss', 'style.css');
    fs.writeFileSync(backupStyle, ':root { --corrupted: 1; }\n', 'utf8');

    assert.throws(
      () =>
        runSync({
          mode: 'rollback',
          snapshotId: applyRes.snapshotId,
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
        }),
      /Backup payload corrupted/
    );

    assert.equal(
      fs.readFileSync(path.join(sb.pluginsDir, 'obsidian-prism', 'style.css'), 'utf8'),
      ':root { --swiss-bg: #F7F4ED; }\n'
    );
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});

test('symlink / junction targetDir and dangling symlink targets are rejected before creating snapshots', () => {
  const sb = createSandbox();
  try {
    const realExternal = path.join(sb.base, 'external-dir');
    fs.mkdirSync(realExternal, { recursive: true });
    const junctionStudio = path.join(sb.pluginsDir, 'personal-studio');
    fs.symlinkSync(realExternal, junctionStudio, 'junction');

    assert.throws(
      () =>
        runSync({
          mode: 'dry-run',
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
        }),
      /Refusing symlink\/junction/
    );
    assert.throws(
      () =>
        runSync({
          mode: 'apply',
          repoRoot: sb.repoRoot,
          pluginsDir: sb.pluginsDir,
          hostConfigPath: sb.hostConfigPath,
          backupRoot: sb.backupRoot,
        }),
      /Refusing symlink\/junction/
    );
    assert.equal(fs.existsSync(sb.backupRoot), false);

    // Replace junction with normal dir, test dangling symlink detection if OS allows file symlink
    fs.unlinkSync(junctionStudio);
    const danglingDst = path.join(sb.pluginsDir, 'obsidian-prism', 'src', 'runtime.js');
    fs.mkdirSync(path.dirname(danglingDst), { recursive: true });
    let createdFileSymlink = false;
    try {
      fs.symlinkSync(path.join(sb.base, 'non-existent-target.js'), danglingDst, 'file');
      createdFileSymlink = true;
    } catch {
      // Unprivileged Windows without Developer Mode may disallow file symlinks (EPERM); junction test still enforces root check.
    }
    if (createdFileSymlink) {
      assert.throws(
        () =>
          runSync({
            mode: 'dry-run',
            target: 'prism-swiss',
            repoRoot: sb.repoRoot,
            pluginsDir: sb.pluginsDir,
            hostConfigPath: sb.hostConfigPath,
            backupRoot: sb.backupRoot,
          }),
        /symbolic link|Refusing symlink/i
      );
      assert.throws(
        () =>
          runSync({
            mode: 'apply',
            target: 'prism-swiss',
            repoRoot: sb.repoRoot,
            pluginsDir: sb.pluginsDir,
            hostConfigPath: sb.hostConfigPath,
            backupRoot: sb.backupRoot,
          }),
        /symbolic link|Refusing symlink/i
      );
      assert.equal(fs.existsSync(sb.backupRoot), false);
    }
  } finally {
    fs.rmSync(sb.base, { recursive: true, force: true });
  }
});
