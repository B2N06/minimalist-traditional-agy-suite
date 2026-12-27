import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import {
  DEFAULT_MANIFEST_PATH,
  REPO_ROOT,
  applyUpstreamPlan,
  assertSafePathInsideRoot,
  classifyUpstreamDiff,
  isSafeRelPath,
  loadManifest,
  parseCliArgs,
  parseLsRemoteCommit,
  readPackageVersion,
} from '../scripts/upstream-sync.mjs';

function makeTmpDir(prefix = 'agy-upstream-test-') {
  return fs.mkdtempSync(path.join(os.tmpdir(), prefix));
}

function writeText(base, rel, content) {
  const abs = path.join(base, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content, 'utf8');
}

test('1. upstream-sync.manifest.json lists valid, existing, disjoint owned/hooked/branding paths', () => {
  const m = loadManifest(DEFAULT_MANIFEST_PATH);
  assert.equal(m.upstreamRepo, 'RMvdesi/obsidian-prism');
  assert.equal(m.forkRepo, 'B2N06/obsidian-prism');
  assert.equal(m.syncedVersion, '1.1.3');
  assert.match(m.syncedCommit, /^[0-9a-f]{40}$/);

  const targetDir = path.join(REPO_ROOT, m.targetSubdir);
  const seen = new Set();
  for (const [group, list] of [
    ['ownedFiles', m.ownedFiles],
    ['hookedUpstreamFiles', m.hookedUpstreamFiles],
    ['brandingFiles', m.brandingFiles],
  ]) {
    assert.ok(list.length > 0, `${group} must be non-empty`);
    for (const rel of list) {
      assert.equal(isSafeRelPath(rel), true, `${group}: unsafe path ${rel}`);
      assert.equal(seen.has(rel), false, `Duplicate path across manifest groups: ${rel}`);
      seen.add(rel);
      assert.equal(fs.existsSync(path.join(targetDir, ...rel.split('/'))), true, `${group}: missing file on disk: ${rel}`);
    }
  }
});

test('2. parseCliArgs and isSafeRelPath enforce strict validation and reject traversal/UNC/conflicts', () => {
  assert.equal(parseCliArgs([]).mode, 'check');
  assert.equal(parseCliArgs(['--dry-run', '--json']).mode, 'dry-run');
  assert.throws(() => parseCliArgs(['--check', '--apply']), /Conflicting mode/);
  assert.throws(() => parseCliArgs(['--ref', '../evil']), /Invalid --ref/);

  assert.equal(isSafeRelPath('src/runtime/swiss-tokens.js'), true);
  assert.equal(isSafeRelPath('../outside.js'), false);
  assert.equal(isSafeRelPath('/etc/passwd'), false);
  assert.equal(isSafeRelPath('C:/Windows/win.ini'), false);
  assert.equal(isSafeRelPath('//server/share/file'), false);
  assert.equal(isSafeRelPath('.git/config'), false);
});

test('3. classifyUpstreamDiff & applyUpstreamPlan sync safe files, preserve owned/hooked/branding, and report conflicts', () => {
  const root = makeTmpDir();
  try {
    const targetDir = path.join(root, 'target');
    const upstreamDir = path.join(root, 'upstream');
    const manifestPath = path.join(root, 'manifest.json');
    fs.mkdirSync(targetDir, { recursive: true });
    fs.mkdirSync(upstreamDir, { recursive: true });

    const manifest = {
      schemaVersion: 1,
      upstreamRepo: 'RMvdesi/obsidian-prism',
      upstreamUrl: 'https://github.com/RMvdesi/obsidian-prism.git',
      upstreamBranch: 'main',
      forkRepo: 'B2N06/obsidian-prism',
      targetSubdir: 'target',
      syncedVersion: '1.1.3',
      syncedCommit: '1111111111111111111111111111111111111111',
      ownedFiles: ['src/runtime/swiss-tokens.js'],
      hookedUpstreamFiles: ['src/daemon/rpc-dispatcher.mjs'],
      brandingFiles: ['plugin.json'],
    };

    // Target files
    writeText(targetDir, 'src/runtime/swiss-tokens.js', '// swiss owned\n');
    writeText(targetDir, 'src/daemon/rpc-dispatcher.mjs', '// local hooked\n');
    writeText(targetDir, 'plugin.json', '{"displayName":"Swiss"}\n');
    writeText(targetDir, 'core.js', '// old upstream v1.1.3\n');
    writeText(targetDir, 'obsolete.js', '// removed in v1.1.4\n');

    // Upstream v1.1.4 files (modified core.js, added new-feature.js, removed obsolete.js, ALSO touched rpc-dispatcher.mjs)
    writeText(upstreamDir, 'src/daemon/rpc-dispatcher.mjs', '// upstream v1.1.4 change\n');
    writeText(upstreamDir, 'plugin.json', '{"displayName":"Obsidian Prism"}\n');
    writeText(upstreamDir, 'core.js', '// new upstream v1.1.4\n');
    writeText(upstreamDir, 'new-feature.js', '// brand new upstream feature\n');

    // A) With upstreamChangedFiles showing rpc-dispatcher.mjs changed (but NOT plugin.json):
    const planConflict = classifyUpstreamDiff({
      targetDir,
      upstreamDir,
      manifest,
      upstreamChangedFiles: ['core.js', 'new-feature.js', 'obsolete.js', 'src/daemon/rpc-dispatcher.mjs'],
    });
    assert.deepEqual(planConflict.safeAdds, ['new-feature.js']);
    assert.deepEqual(planConflict.safeUpdates, ['core.js']);
    assert.deepEqual(planConflict.safeDeletes, ['obsolete.js']);
    assert.deepEqual(planConflict.hookedConflicts, ['src/daemon/rpc-dispatcher.mjs']);
    assert.deepEqual(planConflict.brandingConflicts, []);
    assert.deepEqual(planConflict.ownedPreserved, ['src/runtime/swiss-tokens.js']);
    assert.equal(planConflict.hasConflicts, true);

    // Dry-run performs 0 disk writes
    const dryRes = applyUpstreamPlan({ targetDir, upstreamDir, plan: planConflict, dryRun: true });
    assert.equal(dryRes.dryRun, true);
    assert.equal(fs.readFileSync(path.join(targetDir, 'core.js'), 'utf8'), '// old upstream v1.1.3\n');
    assert.equal(fs.existsSync(path.join(targetDir, 'obsolete.js')), true);

    // Apply copies safe files, deletes obsolete safe files, NEVER overwrites owned/hooked/branding, and marks pendingUpstreamCommit
    const applyRes = applyUpstreamPlan({
      targetDir,
      upstreamDir,
      plan: planConflict,
      manifestPath,
      manifest,
      upstreamMeta: { commit: '2222222222222222222222222222222222222222', version: '1.1.4' },
      dryRun: false,
    });
    assert.equal(applyRes.copiedCount, 2);
    assert.equal(applyRes.deletedCount, 1);
    assert.equal(applyRes.manifestAdvanced, false);
    assert.equal(fs.readFileSync(path.join(targetDir, 'core.js'), 'utf8'), '// new upstream v1.1.4\n');
    assert.equal(fs.readFileSync(path.join(targetDir, 'new-feature.js'), 'utf8'), '// brand new upstream feature\n');
    assert.equal(fs.existsSync(path.join(targetDir, 'obsolete.js')), false);
    assert.equal(fs.readFileSync(path.join(targetDir, 'src/daemon/rpc-dispatcher.mjs'), 'utf8'), '// local hooked\n');
    assert.equal(fs.readFileSync(path.join(targetDir, 'src/runtime/swiss-tokens.js'), 'utf8'), '// swiss owned\n');
    assert.equal(fs.readFileSync(path.join(targetDir, 'plugin.json'), 'utf8'), '{"displayName":"Swiss"}\n');
    const savedPending = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(savedPending.syncedCommit, '1111111111111111111111111111111111111111');
    assert.equal(savedPending.pendingUpstreamCommit, '2222222222222222222222222222222222222222');

    // B) Conflict-free sync advances syncedCommit & clears pendingUpstreamCommit
    const planClean = classifyUpstreamDiff({
      targetDir,
      upstreamDir,
      manifest: savedPending,
      upstreamChangedFiles: ['core.js'],
    });
    assert.equal(planClean.hasConflicts, false);
    const cleanRes = applyUpstreamPlan({
      targetDir,
      upstreamDir,
      plan: planClean,
      manifestPath,
      manifest: savedPending,
      upstreamMeta: { commit: '3333333333333333333333333333333333333333', version: '1.1.5' },
      dryRun: false,
    });
    assert.equal(cleanRes.manifestAdvanced, true);
    const savedClean = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    assert.equal(savedClean.syncedCommit, '3333333333333333333333333333333333333333');
    assert.equal(savedClean.syncedVersion, '1.1.5');
    assert.equal(savedClean.pendingUpstreamCommit, undefined);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('4. Hardening: annotated tag peeling, workflow array quoting, version sanitization & empty dir pruning', () => {
  // Annotated tag ls-remote must select peeled ^{} commit SHA
  const lsOut = [
    'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa\trefs/tags/v1.1.4',
    'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb\trefs/tags/v1.1.4^{}',
  ].join('\n');
  assert.equal(parseLsRemoteCommit(lsOut), 'bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb');

  // readPackageVersion rejects newline/shell-injected version strings
  const tmp = makeTmpDir('agy-ver-');
  try {
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ version: '1.1.4\nhas_conflicts=false' }));
    assert.equal(readPackageVersion(tmp), '');
    fs.writeFileSync(path.join(tmp, 'package.json'), JSON.stringify({ version: '1.1.4-beta.1' }));
    assert.equal(readPackageVersion(tmp), '1.1.4-beta.1');

    // Empty parent directory is pruned when last safeDelete file is removed
    const tDir = path.join(tmp, 'target');
    const uDir = path.join(tmp, 'upstream');
    fs.mkdirSync(uDir, { recursive: true });
    writeText(tDir, 'nested/old-dir/gone.js', '// old\n');
    assertSafePathInsideRoot(tDir, 'nested/old-dir/gone.js', { requireExists: true });
    applyUpstreamPlan({
      targetDir: tDir,
      upstreamDir: uDir,
      plan: { safeAdds: [], safeUpdates: [], safeDeletes: ['nested/old-dir/gone.js'], hookedConflicts: [], brandingConflicts: [], ownedPreserved: [], hasConflicts: false },
      dryRun: false,
    });
    assert.equal(fs.existsSync(path.join(tDir, 'nested')), false, 'Empty ancestor directories must be pruned after safeDeletes');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // Workflow static security checks: quoted bash arrays, no git add -A, uses RUNNER_TEMP & --body-file
  const wf = fs.readFileSync(path.join(REPO_ROOT, '.github', 'workflows', 'upstream-sync.yml'), 'utf8');
  assert.equal(wf.includes('node scripts/upstream-sync.mjs $ARGS'), false, 'Workflow must never expand unquoted $ARGS');
  assert.ok(wf.includes('"${ARGS[@]}"'), 'Workflow must expand bash array "${ARGS[@]}"');
  assert.equal(wf.includes('git add -A'), false, 'Workflow must scope git add to packages/prism-swiss & manifest');
  assert.ok(wf.includes('RUNNER_TEMP') && wf.includes('--body-file'), 'Workflow must use RUNNER_TEMP & --body-file');
});

