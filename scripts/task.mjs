#!/usr/bin/env node
/**
 * 极简传统色 agy suite — 零 npm 依赖任务调度器 (scripts/task.mjs)
 *
 * 自动使用当前进程可执行文件（process.execPath，兼容 agy-node 与全局 node），
 * 解决本机 PATH 缺失全局 node/npm 时无法跑通 package.json scripts 的问题。
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

function parseShortcutDryRunArgs(extraArgs) {
  const searchDirs = [];
  let asJson = false;
  for (let i = 0; i < extraArgs.length; i++) {
    const arg = extraArgs[i];
    if (arg === '--json') {
      asJson = true;
      continue;
    }
    if (arg === '--dir') {
      const next = extraArgs[i + 1];
      if (!next || next.startsWith('--')) {
        throw new Error('Option --dir requires a directory path');
      }
      searchDirs.push(path.resolve(next));
      i += 1;
      continue;
    }
    throw new Error(`Unknown option for shortcut:dry-run: ${arg}`);
  }
  return { searchDirs: searchDirs.length > 0 ? searchDirs : null, asJson };
}

function runShortcutDryRun(extraArgs = []) {
  let cli;
  try {
    cli = parseShortcutDryRunArgs(extraArgs);
  } catch (err) {
    console.error(`[shortcut:dry-run] ${err.message}`);
    return 1;
  }

  const winLnk = require(path.join(REPO_ROOT, 'packages', 'prism-swiss', 'src', 'platform', 'win-lnk.cjs'));
  const shortcutGuard = require(path.join(
    REPO_ROOT,
    'packages',
    'prism-swiss',
    'src',
    'platform',
    'shortcut-guard.cjs'
  ));

  const effectiveDirs = cli.searchDirs || (process.platform === 'win32' ? winLnk.getDefaultWindowsShortcutDirs() : []);
  const res = shortcutGuard.ensureAntigravityShortcutsCdpFlag({
    dryRun: true,
    searchDirs: cli.searchDirs,
  });

  if (cli.asJson) {
    console.log(
      JSON.stringify(
        {
          mode: 'dry-run',
          diskWrites: 0,
          searchDirs: effectiveDirs,
          ...res,
        },
        null,
        2
      )
    );
    return res.error ? 1 : 0;
  }

  console.log('[shortcut:dry-run] mode=dry-run (0 disk writes)');
  console.log(`[shortcut:dry-run] searchDirs (${effectiveDirs.length}):`);
  for (const d of effectiveDirs) {
    console.log(`  - ${d}`);
  }
  console.log(
    `[shortcut:dry-run] summary: supported=${res.supported} scanned=${res.scanned} matched=${res.matched} ` +
      `planned=${res.planned.length} alreadySet=${res.alreadySet.length} patched=${res.patched.length}`
  );

  if (res.error) {
    console.error(`[shortcut:dry-run] error: ${res.error}`);
    return 1;
  }

  if (res.matchedEntries.length === 0) {
    console.log('[shortcut:dry-run] no matching Antigravity shortcuts found.');
    return 0;
  }

  console.log('[shortcut:dry-run] matched shortcuts:');
  for (const entry of res.matchedEntries) {
    const status = entry.changed ? 'NEEDS_PATCH' : 'ALREADY_SET';
    console.log(`  * ${path.basename(entry.lnkPath)} [matched: true | ${status}]`);
    console.log(`      lnkPath   : ${entry.lnkPath}`);
    console.log(`      targetPath: ${entry.targetPath}`);
    console.log(`      beforeArgs: ${entry.beforeArgs || '(empty)'}`);
    console.log(`      afterArgs : ${entry.afterArgs || '(empty)'}`);
  }
  return 0;
}

const TASKS = {
  'test:gates': {
    desc: 'Run prism-swiss 28 official gate tests',
    runs: [{ cwd: REPO_ROOT, args: ['packages/prism-swiss/scripts/run-tests.mjs', '--gates'] }],
  },
  'test:shortcut': {
    desc: 'Run prism-swiss shortcut guard & proxy compatibility unit tests',
    runs: [
      {
        cwd: REPO_ROOT,
        args: [
          '--test',
          'packages/prism-swiss/test/shortcut-guard-proxy.test.mjs',
          'packages/prism-swiss/test/win-lnk-shell-folders.test.mjs',
        ],
      },
    ],
  },
  'tokens:build': {
    desc: 'Compile assets/design-tokens.json into assets/swiss-tokens.css & src/runtime/swiss-tokens.js',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/build-tokens.mjs', '--write'] }],
  },
  'tokens:validate': {
    desc: 'Validate three-layer Design Tokens, WCAG 2.1 contrast, zero-blur & Ch1 budget',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/build-tokens.mjs', '--validate'] }],
  },
  'test:tokens': {
    desc: 'Run prism-swiss swiss-design-tokens contract & runtime unit tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/swiss-design-tokens.test.mjs'] }],
  },
  'test:kinetic': {
    desc: 'Run prism-swiss swiss-kinetic GPU line motion, Swiss chat background, sidebar folder motion & Apple spring motion tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/swiss-kinetic-budget.test.mjs', 'packages/prism-swiss/test/swiss-chat-bg.test.mjs', 'packages/prism-swiss/test/swiss-sidebar-folder-motion.test.mjs', 'packages/prism-swiss/test/swiss-apple-motion.test.mjs'] }],
  },
  'test:telemetry': {
    desc: 'Run prism-swiss Flow credits RPC & Swiss 3-source Ch13 telemetry tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/flow-credits-rpc.test.mjs'] }],
  },
  'test:handoff': {
    desc: 'Run prism-swiss semi-auto 2px burgundy alert & dual-gate Handoff -> Lessons -> /compact FSM tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/handoff-compact-fsm.test.mjs'] }],
  },
  'test:escape': {
    desc: 'Run prism-swiss 5h quota forecaster & Gemini.exe cross-app escape relay tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/quota-escape-relay.test.mjs'] }],
  },
  'test:hook': {
    desc: 'Run personal-studio SessionStart HANDOFF.md protojson hook & Windows cmd /c smoke tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/personal-studio/tests/session-handoff-hook.test.mjs'] }],
  },
  'test:studio-bar': {
    desc: 'Run prism-swiss Ch23 Swiss Studio Bar & daemon studio.* bridge tests (Phases 2-4)',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/swiss-studio-bar.test.mjs'] }],
  },
  'test:settings-suite': {
    desc: 'Run prism-swiss Ch9 Personal Swiss Settings Suite, Dock slot & Antigravity 2.43.1 compat tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/swiss-settings-suite.test.mjs', 'packages/prism-swiss/test/swiss-v243-compat.test.mjs'] }],
  },
  'allocator:dry-run': {
    desc: 'Preview 3-day central library plugin allocation & orphan IndexedDB cache hygiene (read-only)',
    runs: [{ cwd: REPO_ROOT, args: ['packages/personal-studio/bin/allocator-cli.mjs', '--dry-run'], passthrough: true }],
  },
  'test:fallback': {
    desc: 'Run prism-swiss swiss-safe-fallback unit tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'packages/prism-swiss/test/swiss-safe-fallback.test.mjs'] }],
  },
  'test:prism:fast': {
    desc: 'Run prism-swiss fast test suite',
    runs: [{ cwd: REPO_ROOT, args: ['packages/prism-swiss/scripts/run-tests.mjs', '--fast'] }],
  },
  'test:prism': {
    desc: 'Run prism-swiss full test suite',
    runs: [{ cwd: REPO_ROOT, args: ['packages/prism-swiss/scripts/run-tests.mjs', '--all'] }],
  },
  'test:studio': {
    desc: 'Run personal-studio unit tests',
    runs: [{ cwd: REPO_ROOT }],
    globDir: 'packages/personal-studio/tests',
  },
  'test:sync': {
    desc: 'Run scripts/sync-live.mjs sandbox unit tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'tests/sync-live.test.mjs'] }],
  },
  'test:upstream-sync': {
    desc: 'Run scripts/upstream-sync.mjs manifest, diff classification & safe-sync tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'tests/upstream-sync.test.mjs'] }],
  },
  'test:verify-live': {
    desc: 'Run scripts/verify-live.mjs read-only CDP health probe unit tests',
    runs: [{ cwd: REPO_ROOT, args: ['--test', 'tests/verify-live.test.mjs'] }],
  },
  test: {
    desc: 'Run full Phase 1-4 verification suites (test:gates + tokens:validate + test:tokens + test:kinetic + test:telemetry + test:handoff + test:escape + test:hook + test:studio-bar + test:settings-suite + test:shortcut + test:fallback + test:studio + test:sync + test:upstream-sync + test:verify-live)',
    sequence: ['test:gates', 'tokens:validate', 'test:tokens', 'test:kinetic', 'test:telemetry', 'test:handoff', 'test:escape', 'test:hook', 'test:studio-bar', 'test:settings-suite', 'test:shortcut', 'test:fallback', 'test:studio', 'test:sync', 'test:upstream-sync', 'test:verify-live'],
  },
  'verify:live': {
    desc: 'Run read-only live CDP health check against active Antigravity window (0 writes)',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/verify-live.mjs'], passthrough: true }],
  },
  'upstream:check': {
    desc: 'Check upstream RMvdesi/obsidian-prism for newer commits (read-only)',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/upstream-sync.mjs', '--check'], passthrough: true }],
  },
  'upstream:dry-run': {
    desc: 'Preview upstream obsidian-prism diff & hook conflict report (read-only)',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/upstream-sync.mjs', '--dry-run'], passthrough: true }],
  },
  'upstream:sync': {
    desc: 'Apply safe upstream obsidian-prism updates without clobbering Swiss hooks/branding',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/upstream-sync.mjs', '--apply'], passthrough: true }],
  },
  'upstream:fork-sync': {
    desc: 'Sync fork B2N06/obsidian-prism with upstream RMvdesi/obsidian-prism main',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/upstream-sync.mjs', '--fork-sync'], passthrough: true }],
  },
  'shortcut:dry-run': {
    desc: 'Preview Antigravity shortcut CDP flag matches & planned args (read-only, 0 disk writes)',
    handler: runShortcutDryRun,
  },
  'sync:dry-run': {
    desc: 'Preview lossless live sync diff (read-only)',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/sync-live.mjs', '--dry-run'], passthrough: true }],
  },
  'sync:apply': {
    desc: 'Atomically sync packages to ~/.gemini/config/plugins with backup snapshot',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/sync-live.mjs', '--apply'], passthrough: true }],
  },
  'sync:rollback': {
    desc: 'Rollback live plugins from latest or specified backup snapshot',
    runs: [{ cwd: REPO_ROOT, args: ['scripts/sync-live.mjs', '--rollback'], passthrough: true }],
  },
};

function collectTestFiles(relDir) {
  const absDir = path.join(REPO_ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  return fs
    .readdirSync(absDir, { withFileTypes: true })
    .filter((d) => d.isFile() && d.name.endsWith('.test.mjs'))
    .map((d) => path.posix.join(relDir.replace(/\\/g, '/'), d.name))
    .sort();
}

function runCommand(args, cwd) {
  const res = spawnSync(process.execPath, args, {
    cwd,
    stdio: 'inherit',
    env: process.env,
    windowsHide: true,
  });
  if (res.error) {
    console.error(`[task] Failed to spawn ${process.execPath}: ${res.error.message}`);
    return 1;
  }
  return res.status ?? 1;
}

function executeTask(name, extraArgs = []) {
  const spec = TASKS[name];
  if (!spec) {
    console.error(`[task] Unknown task "${name}". Run with --help to list supported tasks.`);
    return 1;
  }
  if (typeof spec.handler === 'function') {
    return spec.handler(extraArgs);
  }
  if (Array.isArray(spec.sequence)) {
    for (const sub of spec.sequence) {
      console.log(`\n>>> [task] ${sub}`);
      const code = executeTask(sub, []);
      if (code !== 0) return code;
    }
    return 0;
  }

  for (const step of spec.runs) {
    let args = Array.isArray(step.args) ? [...step.args] : [];
    if (spec.globDir) {
      const files = collectTestFiles(spec.globDir);
      if (files.length === 0) {
        console.error(`[task] No *.test.mjs files found under ${spec.globDir}`);
        return 1;
      }
      args = ['--test', ...files];
    }
    if (step.passthrough && extraArgs.length > 0) {
      args.push(...extraArgs);
    }
    const code = runCommand(args, step.cwd);
    if (code !== 0) return code;
  }
  return 0;
}

function printHelp() {
  console.log(`Usage: agy-node scripts/task.mjs <task> [extra args...]
   (or: node scripts/task.mjs <task> [extra args...])

Tasks:`);
  for (const [k, v] of Object.entries(TASKS)) {
    console.log(`  ${k.padEnd(18)} ${v.desc}`);
  }
}

const [, , taskName, ...restArgs] = process.argv;
if (!taskName || taskName === '--help' || taskName === '-h') {
  printHelp();
  process.exit(0);
}

process.exit(executeTask(taskName, restArgs));
