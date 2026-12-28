// 跨平台 CDP 启动参数词法操作、主进程目标签名判别与快捷方式修补记录（供 win-lnk / linux-desktop / host-relaunch 共用）
// Modified 2026-12-13 (minimalist-traditional-agy-suite): support AntigravityLauncher.exe / antigravity-launcher(.sh) targets and quote-aware --remote-debugging-port lexer.
'use strict';

const fs = require('fs');
const path = require('path');

const CDP_OPT_IN_SWITCH = '--remote-debugging-port=0';
const CDP_SWITCH_PREFIX = '--remote-debugging-port';
const RELAUNCH_STATE_FILENAME = '.relaunch-prompt-state.json';
const PATCHED_SHORTCUTS_FILENAME = '.patched-shortcuts.json';
const EXCLUDED_TARGET_FRAGMENTS = Object.freeze([
  'antigravity-tools',
  'antigravity_tools',
  'uninstall',
  'chrome_crashpad_handler',
  'language_server',
  'obsidian-prism',
]);

function hasExcludedTargetFragment(normPath) {
  return EXCLUDED_TARGET_FRAGMENTS.some((frag) => normPath.includes(frag));
}

// 引号感知线性词法扫描器（零嵌套正则、O(n) 线性扫描，保留原始 token 与去引号语义值）
function tokenizeCommandArguments(rawArgs) {
  const s = String(rawArgs || '');
  const tokens = [];
  let i = 0;
  const len = s.length;
  while (i < len) {
    while (i < len && (s[i] === ' ' || s[i] === '\t' || s[i] === '\r' || s[i] === '\n')) i++;
    if (i >= len) break;
    const start = i;
    let inQuote = '';
    let value = '';
    while (i < len) {
      const ch = s[i];
      if (inQuote) {
        if (ch === '\\' && i + 1 < len && (s[i + 1] === inQuote || s[i + 1] === '\\')) {
          value += s[i + 1];
          i += 2;
          continue;
        }
        if (ch === inQuote) {
          inQuote = '';
          i++;
          continue;
        }
        value += ch;
        i++;
      } else {
        if (ch === ' ' || ch === '\t' || ch === '\r' || ch === '\n') break;
        if (ch === '"' || ch === "'") {
          inQuote = ch;
          i++;
          continue;
        }
        value += ch;
        i++;
      }
    }
    tokens.push({ raw: s.slice(start, i), value, start, end: i });
  }
  return tokens;
}

// 引号感知线性扫描检测命令行是否已显式携带独立 --remote-debugging-port 开关（引号内嵌字面量不误判）
function hasRemoteDebuggingPortSwitch(commandLine) {
  const raw = String(commandLine || '');
  if (!raw) return false;
  const tokens = tokenizeCommandArguments(raw);
  for (const tok of tokens) {
    const low = tok.value.toLowerCase();
    if (!low || /\s/.test(low)) continue;
    if (low === CDP_SWITCH_PREFIX || low.startsWith(`${CDP_SWITCH_PREFIX}=`)) {
      return true;
    }
  }
  return false;
}

// 引号感知线性扫描检测命令行是否携带 --remote-debugging-pipe 开关
function hasRemoteDebuggingPipeSwitch(commandLine) {
  const raw = String(commandLine || '');
  if (!raw) return false;
  const tokens = tokenizeCommandArguments(raw);
  for (const tok of tokens) {
    const low = tok.value.toLowerCase();
    if (!low || /\s/.test(low)) continue;
    if (low === '--remote-debugging-pipe' || low.startsWith('--remote-debugging-pipe=')) {
      return true;
    }
  }
  return false;
}

// 引号感知线性提取 --remote-debugging-port=N 或 --remote-debugging-port N 的整数端口（0..65535，遵循 Chromium 最后一项覆盖语义，区分 0 与 null）
function extractRemoteDebuggingPort(commandLine) {
  const raw = String(commandLine || '');
  if (!raw) return null;
  const tokens = tokenizeCommandArguments(raw);
  let lastValid = null;
  for (let i = 0; i < tokens.length; i++) {
    const low = tokens[i].value.toLowerCase();
    if (!low || /\s/.test(low)) continue;
    let numStr = '';
    if (low.startsWith(`${CDP_SWITCH_PREFIX}=`)) {
      numStr = tokens[i].value.slice(CDP_SWITCH_PREFIX.length + 1).trim();
    } else if (low === CDP_SWITCH_PREFIX && i + 1 < tokens.length) {
      numStr = tokens[i + 1].value.trim();
    } else {
      continue;
    }
    if (!/^\d{1,5}$/.test(numStr)) continue;
    const n = Number.parseInt(numStr, 10);
    if (Number.isInteger(n) && n >= 0 && n <= 65535) lastValid = n;
  }
  return lastValid;
}

// 无损追加 --remote-debugging-port=0（若已含任意 --remote-debugging-port 则原样保留）
function appendCdpFlagToArguments(rawArgs) {
  const orig = String(rawArgs || '');
  if (hasRemoteDebuggingPortSwitch(orig)) {
    return { args: orig, changed: false };
  }
  const trimmed = orig.trim();
  if (!trimmed) {
    return { args: CDP_OPT_IN_SWITCH, changed: true };
  }
  return { args: `${trimmed} ${CDP_OPT_IN_SWITCH}`, changed: true };
}

// 复用引号感知线性词法扫描剥离 --remote-debugging-port=0，100% 保留引号内空白与用户其余参数
function stripCdpFlagFromArguments(rawArgs) {
  const s = String(rawArgs || '');
  if (!s) return { args: '', changed: false };
  const tokens = tokenizeCommandArguments(s);
  const kept = [];
  let removed = false;
  for (const tok of tokens) {
    if (tok.value.toLowerCase() === CDP_OPT_IN_SWITCH) {
      removed = true;
    } else {
      kept.push(tok.raw);
    }
  }
  if (!removed) return { args: s, changed: false };
  return { args: kept.join(' '), changed: true };
}

// 精准匹配 Antigravity.exe 与透传参数的代理启动器 AntigravityLauncher.exe（严格排除 tools/uninstall/crashpad/language_server/obsidian-prism）
function isAntigravityShortcutTarget(targetPath) {
  const cleaned = String(targetPath || '').trim().replace(/^["']+|["']+$/g, '');
  if (!cleaned) return false;
  const norm = cleaned.replace(/\\/g, '/').toLowerCase();
  if (hasExcludedTargetFragment(norm)) return false;
  const parts = norm.split('/');
  const base = (parts[parts.length - 1] || '').trim();
  return base === 'antigravity.exe' || base === 'antigravitylauncher.exe';
}

// 严格识别 Linux 下的 Antigravity 主可执行目标（原生二进制、代理启动器、.AppImage，排除 crashpad/language_server/tools/obsidian-prism）
function isAntigravityLinuxTarget(targetPath) {
  const cleaned = String(targetPath || '').trim().replace(/^["']+|["']+$/g, '');
  if (!cleaned) return false;
  const lowPath = cleaned.replace(/\\/g, '/').toLowerCase();
  if (hasExcludedTargetFragment(lowPath)) return false;
  const parts = lowPath.split('/');
  const base = (parts[parts.length - 1] || '').trim();
  if (!base) return false;
  if (base === 'antigravity' || base === 'antigravity-launcher' || base === 'antigravity-launcher.sh') return true;
  if (/^antigravity(?:[-_.][a-z0-9._+-]+)?\.appimage$/i.test(base)) return true;
  return false;
}

// 精准识别真正的 Antigravity 主进程（过滤 --type= 渲染/GPU 子进程、crashpad、language_server、sidecar_sdk 守护进程与第三方 antigravity-tools）
function isMainAntigravityProcessSignature(imageName, commandLine = '') {
  const rawImg = String(imageName || '').trim().replace(/^["']+|["']+$/g, '');
  const normImg = rawImg.replace(/\\/g, '/').toLowerCase();
  if (
    normImg.includes('antigravity-tools') ||
    normImg.includes('antigravity_tools') ||
    normImg.includes('uninstall') ||
    normImg.includes('chrome_crashpad_handler') ||
    normImg.includes('language_server')
  ) {
    return false;
  }
  const imgParts = normImg.split('/');
  const baseImg = (imgParts[imgParts.length - 1] || '').trim();
  const isValidBase =
    baseImg === 'antigravity' ||
    baseImg === 'antigravity.exe' ||
    /^antigravity(?:[-_.][a-z0-9._+-]+)?\.appimage$/i.test(baseImg);
  if (!isValidBase) {
    return false;
  }
  const normCmd = String(commandLine || '').replace(/\\/g, '/').toLowerCase();
  if (!normCmd) return true;
  if (normCmd.includes('--type=')) return false;
  if (
    normCmd.includes('chrome_crashpad_handler') ||
    normCmd.includes('language_server') ||
    normCmd.includes('sidecar_sdk') ||
    normCmd.includes('register_loader.js') ||
    normCmd.includes('sidecars/daemon/boot.mjs') ||
    normCmd.includes('/daemon/boot.mjs') ||
    normCmd.includes('sidecars/daemon/main.mjs') ||
    normCmd.includes('/daemon/main.mjs') ||
    normCmd.includes('/watch.js') ||
    normCmd.includes('--run-guard') ||
    normCmd.includes('antigravity-tools') ||
    normCmd.includes('antigravity_tools') ||
    normCmd.includes('uninstall antigravity')
  ) {
    return false;
  }
  return true;
}

function readPatchedShortcutsRecord(pluginDir) {
  if (!pluginDir) return [];
  try {
    const recFile = path.join(pluginDir, PATCHED_SHORTCUTS_FILENAME);
    if (!fs.existsSync(recFile)) return [];
    const parsed = JSON.parse(fs.readFileSync(recFile, 'utf8'));
    const list = Array.isArray(parsed?.patchedPaths) ? parsed.patchedPaths : [];
    return list.filter((p) => typeof p === 'string' && p.length > 0);
  } catch {
    return [];
  }
}

function writePatchedShortcutsRecord(pluginDir, pathsList) {
  if (!pluginDir) return;
  try {
    fs.mkdirSync(pluginDir, { recursive: true });
    const uniq = Array.from(new Set(pathsList.filter((p) => typeof p === 'string' && p.length > 0)));
    const recFile = path.join(pluginDir, PATCHED_SHORTCUTS_FILENAME);
    const tmpFile = `${recFile}.${process.pid}.tmp`;
    fs.writeFileSync(
      tmpFile,
      JSON.stringify({ patchedPaths: uniq, updatedAt: Date.now() }, null, 2) + '\n',
      { encoding: 'utf8', mode: 0o600 }
    );
    fs.renameSync(tmpFile, recFile);
  } catch {}
}

module.exports = {
  CDP_OPT_IN_SWITCH,
  RELAUNCH_STATE_FILENAME,
  PATCHED_SHORTCUTS_FILENAME,
  tokenizeCommandArguments,
  hasRemoteDebuggingPortSwitch,
  hasRemoteDebuggingPipeSwitch,
  extractRemoteDebuggingPort,
  appendCdpFlagToArguments,
  stripCdpFlagFromArguments,
  isAntigravityShortcutTarget,
  isAntigravityLinuxTarget,
  isMainAntigravityProcessSignature,
  readPatchedShortcutsRecord,
  writePatchedShortcutsRecord,
};
