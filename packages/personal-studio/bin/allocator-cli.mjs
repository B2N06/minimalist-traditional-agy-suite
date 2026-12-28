#!/usr/bin/env node
// Minimalist Traditional-Color agy suite — Phase 2 Allocator & Cache Hygiene CLI (dry-run default).
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { cleanOrphanIndexedDbCaches, scanOrphanIndexedDbCaches } from '../src/allocator/cache-hygiene.mjs';
import {
  applyLibraryAllocation,
  planLibraryAllocation,
  rollbackLibraryAllocation,
} from '../src/allocator/library-allocator.mjs';
import { resolveStampsForWorkspace } from '../src/stamps/project-stamps.mjs';

export function parseAllocatorArgs(argv) {
  const opts = {
    mode: 'dry-run',
    includeHygiene: true,
    stampsPath: '',
    force: false,
    json: false,
    backupManifest: '',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.mode = 'dry-run';
    else if (a === '--apply') opts.mode = 'apply';
    else if (a === '--rollback') opts.mode = 'rollback';
    else if (a === '--hygiene') opts.mode = 'hygiene';
    else if (a === '--force') opts.force = true;
    else if (a === '--skip-locked') opts.skipLocked = true;
    else if (a === '--clean-cache') opts.cleanCache = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--stamps') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) throw new Error('Option --stamps requires a directory path');
      opts.stampsPath = argv[++i];
    } else if (a === '--manifest') {
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) throw new Error('Option --manifest requires a file path');
      opts.backupManifest = argv[++i];
    } else if (a === '--help' || a === '-h') opts.mode = 'help';
    else throw new Error(`Unknown argument: ${a}`);
  }
  return opts;
}

function main() {
  let cli;
  try {
    cli = parseAllocatorArgs(process.argv.slice(2));
  } catch (err) {
    console.error(`[allocator-cli] ${err.message}`);
    process.exitCode = 1;
    return;
  }
  if (cli.mode === 'help') {
    console.log('Usage: agy-node bin/allocator-cli.mjs [--dry-run | --apply | --rollback | --hygiene] [--stamps <dir>] [--force] [--json]');
    return;
  }
  if (cli.stampsPath) {
    const res = resolveStampsForWorkspace(cli.stampsPath);
    console.log(JSON.stringify(res, null, 2));
    return;
  }
  if (cli.mode === 'rollback') {
    const res = rollbackLibraryAllocation({ backupManifestPath: cli.backupManifest || undefined });
    console.log(JSON.stringify(res, null, 2));
    process.exitCode = res.ok ? 0 : 1;
    return;
  }
  if (cli.mode === 'hygiene') {
    const scan = scanOrphanIndexedDbCaches();
    console.log(JSON.stringify(scan, null, 2));
    return;
  }

  const alloc =
    cli.mode === 'apply'
      ? applyLibraryAllocation({ dryRun: false, force: cli.force, skipLocked: Boolean(cli.skipLocked) })
      : { ok: true, mode: 'dry-run', applied: false, plan: planLibraryAllocation({ force: cli.force }) };
  const hygiene =
    cli.mode === 'apply'
      ? cleanOrphanIndexedDbCaches({ dryRun: !cli.cleanCache })
      : { ok: true, mode: 'dry-run', scan: scanOrphanIndexedDbCaches() };

  const out = { allocator: alloc, hygiene };
  if (cli.json) {
    console.log(JSON.stringify(out, null, 2));
  } else {
    const p = alloc.plan;
    const h = hygiene.scan;
    console.log('=== 极简传统色 agy suite :: 3-Day Library Allocator & Cache Hygiene ===');
    console.log(`Mode                : ${alloc.mode.toUpperCase()}`);
    console.log(`3-Day Cadence Due   : ${p.due}`);
    console.log(`Global Core Kept    : ${p.summary.keptInGlobalCount} (${p.keptInGlobal.join(', ')})`);
    console.log(`Library Offload Plan: ${p.summary.moveToLibraryCount} plugins -> ${p.libraryPluginsDir}`);
    console.log(`Projects Scanned    : ${p.summary.projectsScanned} (manifests to update: ${p.summary.manifestsToUpdate})`);
    for (const pr of p.projectPlans) {
      console.log(`  - ${pr.name} [${pr.archetype}] -> mount (${pr.mountedFromLibrary.length}): ${pr.mountedFromLibrary.join(', ') || '(core only)'}`);
    }
    console.log(`IndexedDB Loopback  : ${h.totalLoopbackDirs} total | reclaimable=${h.reclaimableCount} (${h.reclaimableMB} MB) | activeProtected=${h.skippedActiveCount} | recentProtected=${h.skippedRecentCount}`);
  }
  process.exitCode = alloc.ok ? 0 : 1;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main();
}
