// Added 2026-12-16 (minimalist-traditional-agy-suite): Phase 2-4 Personal Studio daemon RPC bridge (0 third-party deps).
// Routes studio.* actions via existing REPO_BINDING -> repo-update-coordinator.mjs without adding bytes to rpc-dispatcher.mjs.
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { inspectGeminiExe, redactSecretText, resolveAllowedWorkspaceRoots } from './handoff-fsm-rpc.mjs';

const CORE_UNIVERSAL_PLUGINS = new Set([
  'obsidian-prism', 'personal-studio', 'codex-migrated', 'agent-skills', 'context7', 'browse', 'orbit',
]);
const LOOPBACK_IDB_RE = /^https?_(?:127\.0\.0\.1|localhost)_(\d+)\.indexeddb\.leveldb$/i;
const DEFAULT_IDB_MIN_AGE_MS = 24 * 60 * 60 * 1000;

export const STUDIO_ACTIONS = Object.freeze({
  PROJECT_STAMPS: 'studio.projectStamps',
  GEMINI_SPLIT: 'studio.geminiSplit',
  PROMPT_GUIDE: 'studio.promptGuide',
  ROUTE_MEDIA: 'studio.routeMedia',
  ALLOCATOR: 'studio.allocator',
  ALLOCATOR_STATUS: 'studio.allocatorStatus',
  ASSET_VAULT: 'studio.assetVault',
});
const ALLOCATOR_INTERVAL_DAYS = 3;
const ALLOCATOR_INTERVAL_MS = ALLOCATOR_INTERVAL_DAYS * 24 * 60 * 60 * 1000;
const STATUS_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_VAULT_META_BYTES = 64 * 1024;
const MAX_VAULT_ITEMS = 20;
const MAX_VAULT_SCAN = 200;

const normCmp = (p) => (process.platform === 'win32' ? path.resolve(p).toLowerCase() : path.resolve(p));
const isInsideDir = (rootReal, targetReal) => {
  const r = normCmp(rootReal), t = normCmp(targetReal);
  return t === r || t.startsWith(r.endsWith(path.sep) ? r : r + path.sep);
};

function hasSymlinkInExistingChain(fsApi, targetPath) {
  if (!targetPath) return true;
  const abs = path.resolve(targetPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    let st;
    try { st = fsApi.lstatSync(cur); } catch (e) {
      if (e?.code === 'ENOENT') return false;
      return true;
    }
    if (st.isSymbolicLink()) return true;
    if (i < segs.length - 1 && !st.isDirectory()) return true;
  }
  return false;
}

const STAMPS_BY_ARCHETYPE = Object.freeze({
  'creative-lab': [
    { id: 'taste-gate', label: '品味门禁', accent: 'burgundy', prompt: '请用 design-taste-frontend 审查当前界面的留白、排版与去模板化质量，给出可执行修复。' },
    { id: 'idea-refine', label: '方案推演', accent: 'zhuqing', prompt: '请先对当前构想做一轮结构化发散与收敛评估，暴露高风险假设。' },
    { id: 'handoff-now', label: '交接归档', accent: 'zheshi', prompt: '请更新当前项目 HANDOFF.md（<=80 行、零密钥）并总结下一步起始动作。' },
  ],
  'video-studio': [
    { id: 'flow-board', label: 'Flow 分镜', accent: 'huaqing', prompt: '请将当前脚本拆分为镜头清单，并先询问每个镜头的生成引擎（Flow Veo/Nano Banana vs 内置模型）。' },
    { id: 'subtitle-polish', label: '字幕精修', accent: 'burgundy', prompt: '请核对当前视频工程的对白字幕时间轴、人声避让（ducking）与尾声过渡。' },
    { id: 'vault-archive', label: '资产入匣', accent: 'zhuqing', prompt: '请将本轮生成的图片/视频/音频产物归档至项目资产溯源匣并写入 .meta.json。' },
    { id: 'credits-check', label: '额度体检', accent: 'zheshi', prompt: '请检查当前 Google Flow 剩余积分与 5h 模型额度，规划零浪费生成顺序。' },
  ],
  'github-maint': [
    { id: 'security-audit', label: '安全审计', accent: 'burgundy', prompt: '请对当前改动执行对抗式安全与边界审查（路径穿越、符号链接、密钥脱敏与竞态）。' },
    { id: 'gate-check', label: '门禁体检', accent: 'zhuqing', prompt: '请运行全量门禁与回归测试，核对所有体积预算与冻结文件零漂移。' },
    { id: 'adr-record', label: 'ADR 记录', accent: 'huaqing', prompt: '请将本轮架构决策与取舍沉淀为简洁 ADR，并同步检查相关文档漂移。' },
    { id: 'simplify-diff', label: '精简重构', accent: 'zheshi', prompt: '请在不改变外部行为的前提下精简当前改动中的冗余复杂度与重复逻辑。' },
  ],
  'web-builder': [
    { id: 'design-tokens', label: '设计系统', accent: 'burgundy', prompt: '请核对三层 CSS Design Tokens、WCAG 对比度与瑞士网格 1px 线条规范。' },
    { id: 'cwv-perf', label: 'CWV 性能', accent: 'zhuqing', prompt: '请审计当前页面的 LCP、布局偏移与动画合成层预算，禁止重排动画。' },
    { id: 'a11y-check', label: '无障碍核查', accent: 'huaqing', prompt: '请核查语义化标签、键盘焦点可见性、ARIA 标注与暗色模式对比度。' },
    { id: 'cf-preview', label: 'CF 预检', accent: 'zheshi', prompt: '请检查 Cloudflare Workers / 静态资源配置并先输出部署前干跑核对清单。' },
  ],
  'daily-ops': [
    { id: 'schedule-check', label: '日程核查', accent: 'huaqing', prompt: '请梳理今日与本周的关键日程与冲突点，给出按优先级排序的行动清单。' },
    { id: 'prompt-guide', label: '提示词导读', accent: 'burgundy', prompt: '请优化我接下来的需求提示词，并附带相关领域核心概念与常见避坑简明导读。' },
    { id: 'brief-summary', label: '进展提炼', accent: 'zhuqing', prompt: '请将当前工作区近期交付与未完结事项提炼为一页可执行摘要。' },
    { id: 'handoff-sync', label: '交接续接', accent: 'zheshi', prompt: '请读取或更新当前工作区 HANDOFF.md，确认断点并列出下一步行动。' },
  ],
  'science-lab': [
    { id: 'lit-review', label: '文献综述', accent: 'huaqing', prompt: '请基于权威论文与一手来源核验当前研究假设，并列出引用清单。' },
    { id: 'exp-log', label: '实验记录', accent: 'zhuqing', prompt: '请将本轮实验参数、对照组结果与误差分析整理为可复现实验日志。' },
    { id: 'idea-refine', label: '假设推演', accent: 'burgundy', prompt: '请对当前实验设计进行对抗式压力测试，找出潜在偏差与盲区。' },
    { id: 'handoff-now', label: '交接归档', accent: 'zheshi', prompt: '请更新 HANDOFF.md（<=80 行、零密钥）以便跨会话无损续接。' },
  ],
  general: [
    { id: 'prompt-guide', label: '提示词导读', accent: 'burgundy', prompt: '请优化当前任务提示词，并给出关键背景概念与执行前注意事项。' },
    { id: 'plan-slice', label: '切片规划', accent: 'huaqing', prompt: '请将当前需求拆解为可独立验证的最小垂直切片，并明确验收门禁。' },
    { id: 'code-review', label: '代码复核', accent: 'zhuqing', prompt: '请从正确性、安全性、性能与可维护性四个维度复核当前改动。' },
    { id: 'handoff-now', label: '交接归档', accent: 'zheshi', prompt: '请更新 HANDOFF.md（<=80 行、零密钥）以便跨会话无损续接。' },
  ],
});

const MEDIA_ROUTES = Object.freeze({
  image: {
    label: '图片生成',
    options: [
      { id: 'flow', label: 'Google Flow（Nano Banana / Imagen）', directive: '请通过 Google Flow（gflow MCP）生成图片，并在完成后归档至项目资产溯源匣（.meta.json）。' },
      { id: 'builtin', label: '内置生图（image-generator）', directive: '请使用内置 image-generator 生成图片，并在完成后归档至项目资产溯源匣（.meta.json）。' },
    ],
  },
  video: {
    label: '视频生成',
    options: [
      { id: 'flow', label: 'Google Flow（Veo 3.1 / Omni）', directive: '请先检查 Flow 剩余积分，再通过 Google Flow（gflow MCP Veo 3.1/Omni）生成视频并归档 .meta.json。' },
      { id: 'builtin', label: '内置模型（Gemini Omni 1.2 Flash）', directive: '请通过内置 gemini-omni-flash-api 生成/编辑视频，并在完成后归档 .meta.json。' },
    ],
  },
  ppt: {
    label: 'PPT 演示文稿',
    options: [
      { id: 'hybrid', label: '混合管线（Flow 配图 + slides 排版）', directive: '请采用混合管线：先用 Google Flow 生成统一风格配图，再用 slides/gslides 完成瑞士网格排版并归档 .meta.json。' },
      { id: 'builtin', label: '纯内置制作（slides / gslides）', directive: '请直接使用内置 slides / gslides 制作瑞士网格演示文稿并归档 .meta.json。' },
    ],
  },
  music: {
    label: '音乐与配乐',
    options: [
      { id: 'flow', label: 'Google Flow（gflow audio / Veo 音轨）', directive: '请通过 Google Flow（gflow audio / Veo 原生音轨）制作配乐并归档 .meta.json。' },
      { id: 'builtin', label: '内置模型（Gemini Lyria）', directive: '请使用内置 Gemini Lyria 音乐生成能力创作配乐并归档 .meta.json。' },
    ],
  },
});

function inferArchetype(nameOrPath) {
  const hay = String(nameOrPath || '').toLowerCase();
  if (/视频|video|film|gflow/.test(hay)) return 'video-studio';
  if (/网站|web|site|frontend/.test(hay)) return 'web-builder';
  if (/科研|论文|science|lab|bio|chem|arxiv/.test(hay)) return 'science-lab';
  if (/github|维护|maint|repo|suite/.test(hay)) return 'github-maint';
  if (/创意|实验|creative|design/.test(hay)) return 'creative-lab';
  if (/日常|daily|docs|notes/.test(hay)) return 'daily-ops';
  return 'general';
}

function listNonHiddenDirs(fsApi, dirPath) {
  try {
    if (!dirPath) return [];
    const st = fsApi.lstatSync(dirPath);
    if (st.isSymbolicLink() || !st.isDirectory()) return [];
    const out = [];
    for (const e of fsApi.readdirSync(dirPath, { withFileTypes: true })) {
      if (!e?.name || e.name.startsWith('.') || e.isSymbolicLink?.()) continue;
      try {
        const cst = fsApi.lstatSync(path.join(dirPath, e.name));
        if (!cst.isSymbolicLink() && cst.isDirectory()) out.push(e.name);
      } catch {}
    }
    return out.sort();
  } catch {
    return [];
  }
}

function scanRealAllocatorAndHygiene(fsApi, opts = {}) {
  const env = opts.env || process.env;
  const home = opts.homeDir || env.USERPROFILE || env.HOME || '';
  const pluginsDir = opts.pluginsDir || (home ? path.join(home, '.gemini', 'config', 'plugins') : '');
  const libDir = opts.libraryPluginsDir || (home ? path.join(home, '.gemini', 'library', 'plugins') : '');
  const globalDirs = listNonHiddenDirs(fsApi, pluginsDir);
  const libDirs = listNonHiddenDirs(fsApi, libDir);
  const libSet = new Set(libDirs);
  const kept = globalDirs.filter((n) => CORE_UNIVERSAL_PLUGINS.has(n));
  const nonCore = globalDirs.filter((n) => !CORE_UNIVERSAL_PLUGINS.has(n));
  const conflicts = nonCore.filter((n) => libSet.has(n));
  const toMove = nonCore.filter((n) => !libSet.has(n));

  const appData = opts.appDataDir || env.APPDATA || (home ? path.join(home, 'AppData', 'Roaming') : '');
  const idbDir = opts.indexedDbDir || (appData ? path.join(appData, 'Antigravity', 'IndexedDB') : '');
  const protectedPorts = new Set();
  const lsMatch = /:(\d+)(?:\/|$)/.exec(String(env.ANTIGRAVITY_LS_ADDRESS || ''));
  if (lsMatch) protectedPorts.add(Number(lsMatch[1]));
  try {
    const prismDir = pluginsDir ? path.join(pluginsDir, 'obsidian-prism') : '';
    const logPath = prismDir ? path.join(prismDir, 'daemon.log') : '';
    if (logPath && !hasSymlinkInExistingChain(fsApi, logPath)) {
      const pst = fsApi.lstatSync(prismDir);
      const st = pst.isDirectory() && !pst.isSymbolicLink() ? fsApi.lstatSync(logPath) : null;
      if (st && !st.isSymbolicLink() && st.isFile() && st.size > 0) {
        let txt = '';
        if (typeof fsApi.openSync === 'function' && typeof fsApi.readSync === 'function' && typeof fsApi.closeSync === 'function') {
          const len = Math.min(st.size, 32768);
          const fd = fsApi.openSync(logPath, 'r');
          try {
            const buf = Buffer.allocUnsafe(len);
            const n = fsApi.readSync(fd, buf, 0, len, Math.max(0, st.size - len));
            txt = buf.subarray(0, n).toString('utf8');
          } finally {
            try { fsApi.closeSync(fd); } catch {}
          }
        } else {
          txt = fsApi.readFileSync(logPath, 'utf8').slice(-32768);
        }
        for (const m of txt.matchAll(/(?:activePort=|127\.0\.0\.1:|localhost:)(\d{4,5})/gi)) protectedPorts.add(Number(m[1]));
      }
    }
  } catch {}

  let totalLoopbackDirs = 0;
  let reclaimableCount = 0;
  let reclaimableBytes = 0;
  const nowMs = typeof opts.now === 'function' ? opts.now() : Date.now();
  const dirBytesAndMtime = (dir) => {
    let bytes = 0, latest = 0;
    const stack = [dir];
    let visited = 0;
    while (stack.length && visited < 4000) {
      const cur = stack.pop();
      visited += 1;
      let ents;
      try { ents = fsApi.readdirSync(cur, { withFileTypes: true }); } catch { continue; }
      for (const ent of ents) {
        const full = path.join(cur, ent.name);
        let st;
        try { st = fsApi.lstatSync(full); } catch { continue; }
        if (st.isSymbolicLink()) continue;
        if (st.mtimeMs > latest) latest = st.mtimeMs;
        if (st.isDirectory()) stack.push(full);
        else if (st.isFile()) bytes += st.size;
      }
    }
    return { bytes, latest };
  };
  try {
    if (idbDir) {
      const idbSt = fsApi.lstatSync(idbDir);
      if (!idbSt.isSymbolicLink() && idbSt.isDirectory()) {
        for (const ent of fsApi.readdirSync(idbDir, { withFileTypes: true })) {
          const m = LOOPBACK_IDB_RE.exec(ent.name);
          if (!m) continue;
          totalLoopbackDirs += 1;
          const port = Number(m[1]);
          const full = path.join(idbDir, ent.name);
          let st;
          try { st = fsApi.lstatSync(full); } catch { continue; }
          if (st.isSymbolicLink() || !st.isDirectory()) continue;
          if (protectedPorts.has(port)) continue;
          const info = dirBytesAndMtime(full);
          const ageMs = Math.max(0, nowMs - (info.latest || st.mtimeMs));
          if (ageMs >= DEFAULT_IDB_MIN_AGE_MS) {
            reclaimableCount += 1;
            reclaimableBytes += info.bytes;
          }
        }
      }
    }
  } catch {}

  return {
    allocator: {
      plan: {
        conflicts,
        moveToLibrary: toMove,
        summary: {
          keptInGlobalCount: kept.length,
          alreadyInLibraryCount: libDirs.length,
          moveToLibraryCount: toMove.length,
          conflictCount: conflicts.length,
        },
      },
    },
    hygiene: {
      scan: {
        totalLoopbackDirs,
        reclaimableCount,
        reclaimableBytes,
        reclaimableMB: Math.round((reclaimableBytes / (1024 * 1024)) * 100) / 100,
      },
    },
  };
}

function getAllocatorStatePath(opts = {}) {
  if (typeof opts.allocatorStatePath === 'string' && opts.allocatorStatePath.trim()) return opts.allocatorStatePath.trim();
  const env = opts.env || process.env;
  const home = opts.homeDir || env.USERPROFILE || env.HOME || '';
  const pluginsDir = opts.pluginsDir || (home ? path.join(home, '.gemini', 'config', 'plugins') : '');
  return pluginsDir ? path.join(pluginsDir, 'personal-studio', 'state', 'allocator-state.json') : '';
}

function readAllocatorState(fsApi, statePath) {
  if (!statePath || hasSymlinkInExistingChain(fsApi, statePath)) return null;
  try {
    const st = fsApi.lstatSync(statePath);
    if (st.isSymbolicLink() || !st.isFile() || st.size > MAX_VAULT_META_BYTES) return null;
    const parsed = JSON.parse(fsApi.readFileSync(statePath, 'utf8'));
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getAllocatorStateSig(fsApi, statePath) {
  if (!statePath || hasSymlinkInExistingChain(fsApi, statePath)) return 'missing';
  try {
    const st = fsApi.lstatSync(statePath);
    if (st.isSymbolicLink() || !st.isFile()) return 'missing';
    return `${Number(st.mtimeMs) || 0}:${Number(st.size) || 0}`;
  } catch {
    return 'missing';
  }
}

function recordAllocatorCheckTimestamp(fsApi, statePath, nowMs) {
  if (!statePath || typeof fsApi.writeFileSync !== 'function') return false;
  if (hasSymlinkInExistingChain(fsApi, statePath)) return false;
  let tmp = '';
  try {
    const dir = path.dirname(statePath);
    if (hasSymlinkInExistingChain(fsApi, dir)) return false;
    try {
      const dst = fsApi.lstatSync(dir);
      if (dst.isSymbolicLink() || !dst.isDirectory()) return false;
    } catch (e) {
      if (e?.code !== 'ENOENT' || typeof fsApi.mkdirSync !== 'function') return false;
      fsApi.mkdirSync(dir, { recursive: true, mode: 0o700 });
      if (hasSymlinkInExistingChain(fsApi, dir)) return false;
      const dst = fsApi.lstatSync(dir);
      if (dst.isSymbolicLink() || !dst.isDirectory()) return false;
    }
    try {
      const fst = fsApi.lstatSync(statePath);
      if (fst.isSymbolicLink() || !fst.isFile()) return false;
    } catch (e) {
      if (e?.code !== 'ENOENT') return false;
    }
    const prev = readAllocatorState(fsApi, statePath) || {};
    const next = { ...prev, lastCheckedAt: new Date(nowMs).toISOString(), lastCheckedMs: nowMs };
    const payload = JSON.stringify(next, null, 2) + '\n';
    tmp = `${statePath}.tmp-${process.pid}-${nowMs}-${crypto.randomBytes(4).toString('hex')}`;
    fsApi.writeFileSync(tmp, payload, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    try {
      if (typeof fsApi.renameSync === 'function') fsApi.renameSync(tmp, statePath);
      else {
        fsApi.writeFileSync(statePath, payload, { encoding: 'utf8', mode: 0o600 });
        try { fsApi.unlinkSync?.(tmp); } catch {}
      }
      tmp = '';
    } catch {
      if (tmp) try { fsApi.unlinkSync?.(tmp); } catch {}
      return false;
    }
    return true;
  } catch {
    if (tmp) try { fsApi.unlinkSync?.(tmp); } catch {}
    return false;
  }
}

function buildAllocatorCycle(state, scanned, nowMs) {
  const rawTs = state?.lastCheckedMs ?? state?.lastCheckedAt ?? state?.lastAppliedAt ?? state?.updatedAt ?? null;
  const parsedMs = typeof rawTs === 'number' && Number.isFinite(rawTs) ? rawTs : (typeof rawTs === 'string' ? Date.parse(rawTs) : NaN);
  const hasTs = Number.isFinite(parsedMs) && parsedMs > 0;
  const ageMs = hasTs ? Math.max(0, nowMs - parsedMs) : null;
  const ageHours = ageMs !== null ? Math.round((ageMs / 3600000) * 10) / 10 : null;
  const due = !hasTs || ageMs >= ALLOCATOR_INTERVAL_MS;
  const s = scanned?.allocator?.plan?.summary || {};
  const h = scanned?.hygiene?.scan || {};
  const hasActionable = Number(s.moveToLibraryCount || 0) > 0 || Number(h.reclaimableMB || 0) >= 1;
  return {
    intervalDays: ALLOCATOR_INTERVAL_DAYS,
    lastCheckedAt: hasTs ? new Date(parsedMs).toISOString() : null,
    ageHours,
    due,
    reason: !hasTs ? 'never_checked' : (due ? 'overdue' : 'fresh'),
    hasActionable,
  };
}

function scanAssetVault(fsApi, upd, opts = {}, inp = {}) {
  const roots = resolveAllowedWorkspaceRoots(upd, opts, inp);
  const reqRaw = typeof inp?.workspaceRoot === 'string' ? inp.workspaceRoot.trim() : '';
  const reqKey = reqRaw && path.isAbsolute(reqRaw) && !/[\0\r\n]/.test(reqRaw) ? normCmp(reqRaw) : '';
  const orderedRoots = reqKey
    ? [...roots].sort((a, b) => Number(normCmp(b.real || b.abs) === reqKey) - Number(normCmp(a.real || a.abs) === reqKey))
    : roots;
  const items = [];
  let scannedRoot = '';
  for (const r of orderedRoots) {
    const base = r?.real || r?.abs;
    if (!base) continue;
    const assetsDir = path.join(base, 'assets');
    const vaultDir = path.join(assetsDir, 'studio-vault');
    try {
      const ast = fsApi.lstatSync(assetsDir);
      if (ast.isSymbolicLink() || !ast.isDirectory()) continue;
      const vst = fsApi.lstatSync(vaultDir);
      if (vst.isSymbolicLink() || !vst.isDirectory()) continue;
      if (typeof fsApi.realpathSync === 'function') {
        const vReal = fsApi.realpathSync(vaultDir);
        if (!isInsideDir(base, vReal)) continue;
      }
      scannedRoot = base;
      const ents = fsApi.readdirSync(vaultDir, { withFileTypes: true });
      let scannedFiles = 0;
      for (const ent of ents) {
        if (!ent?.name || !ent.name.endsWith('.meta.json') || ent.isSymbolicLink?.()) continue;
        if (++scannedFiles > MAX_VAULT_SCAN) break;
        const full = path.join(vaultDir, ent.name);
        let st;
        try { st = fsApi.lstatSync(full); } catch { continue; }
        if (st.isSymbolicLink() || !st.isFile() || st.size <= 0 || st.size > MAX_VAULT_META_BYTES) continue;
        if (typeof fsApi.realpathSync === 'function') {
          let fReal = '';
          try { fReal = fsApi.realpathSync(full); } catch { continue; }
          if (!isInsideDir(base, fReal)) continue;
        }
        let meta;
        try { meta = JSON.parse(fsApi.readFileSync(full, 'utf8')); } catch { continue; }
        if (!meta || typeof meta !== 'object') continue;
        const createdAt = String(meta.createdAt || meta.timestamp || new Date(st.mtimeMs || 0).toISOString());
        const sortMs = Date.parse(createdAt) || Number(st.mtimeMs) || 0;
        items.push({
          id: String(meta.id || ent.name.replace(/\.meta\.json$/, '')).slice(0, 80),
          file: ent.name,
          mediaType: String(meta.mediaType || meta.type || 'asset').slice(0, 24),
          engine: String(meta.engine || meta.provider || 'unknown').slice(0, 48),
          model: String(meta.model || '').slice(0, 64),
          credits: Number.isFinite(Number(meta.credits ?? meta.creditsSpent)) ? Number(meta.credits ?? meta.creditsSpent) : null,
          prompt: redactSecretText(String(meta.prompt || meta.brief || '').trim()).slice(0, 280),
          createdAt,
          sortMs,
        });
      }
      if (items.length) break;
    } catch {}
  }
  items.sort((a, b) => b.sortMs - a.sortMs);
  return {
    workspaceRoot: scannedRoot || (roots[0]?.real || ''),
    total: items.length,
    items: items.slice(0, MAX_VAULT_ITEMS).map(({ sortMs, ...rest }) => rest),
  };
}

function buildStructuredPromptGuide(rawPrompt, projectName) {
  const clean = redactSecretText(String(rawPrompt || '').trim()).slice(0, 3000);
  const safeProj = redactSecretText(String(projectName || '').trim()).slice(0, 120);
  if (!clean) return { ok: false, action: STUDIO_ACTIONS.PROMPT_GUIDE, reason: 'empty_prompt' };
  const arch = inferArchetype(`${safeProj} ${clean}`);
  const guideMap = {
    'web-builder': { domain: '前端与瑞士设计系统', concepts: ['三层 CSS Design Tokens', '纯合成层 transform 动效', 'WCAG 对比度门禁'], pitfalls: ['禁止使用 backdrop-filter 毛玻璃', '确保暗色/亮色双主题可读性'] },
    'video-studio': { domain: 'Google Flow 与视频创作', concepts: ['Veo 3.1 / Nano Banana 双入口路由', '.meta.json 提示词与种子溯源', 'gflow --max-credits 积分预算保护'], pitfalls: ['生成前先查 Flow 积分余额', '产物入匣防止 Downloads 丢失参数'] },
    'github-maint': { domain: '工程架构与安全门禁', concepts: ['零拷贝声明式插件挂载', 'lstatSync 祖先链防符号链接', '原子写入与可回滚快照'], pitfalls: ['禁止信任渲染层任意路径参数', '发布前核验冻结文件 0-DIFF'] },
    'creative-lab': { domain: '创意实验与交互美学', concepts: ['去模板化视觉与留白比例', '非线性贝塞尔线条反馈', '最小可验证切片迭代'], pitfalls: ['避免无意义的装饰发光与堆砌', '先做视觉门禁再扩大范围'] },
  };
  const g = guideMap[arch] || { domain: '通用任务拆解', concepts: ['明确目标与约束边界', '分阶段增量验收', '零密钥交接沉淀'], pitfalls: ['目标与实现细节混淆', '缺少可重复的验证命令'] };
  const optimizedPrompt = [
    safeProj ? `【项目】${safeProj}` : null,
    `【目标】${clean}`,
    '【约束】先核对现有文件与边界，采用最小可验证切片实施，零密钥泄露，完成后实跑自动化测试汇报结果。',
  ].filter(Boolean).join('\n');
  return {
    ok: true,
    action: STUDIO_ACTIONS.PROMPT_GUIDE,
    sessionUrl: 'https://gemini.google.com/app',
    pinnedSession: true,
    optimizedPrompt,
    conceptGuide: g,
  };
}

export function createPersonalStudioBridgeRpc(opts = {}) {
  const fsApi = opts.fs || fs;
  const spawnFn = typeof opts.spawn === 'function' ? opts.spawn : spawn;
  const nowFn = typeof opts.now === 'function' ? opts.now : () => Date.now();
  let statusCache = null;

  function handleAction(upd, rawInput = {}) {
    const inp = rawInput?.input && typeof rawInput.input === 'object' && !Array.isArray(rawInput.input)
      ? { ...rawInput.input, ...rawInput }
      : rawInput;
    const act = String(inp?.action || '');
    if (act === STUDIO_ACTIONS.PROJECT_STAMPS) {
      let telWs = '';
      try {
        const roots = resolveAllowedWorkspaceRoots(upd, opts, inp);
        if (roots.length > 0 && roots[0].real !== upd?.rootDir) telWs = roots[0].real;
      } catch {}
      const name = String(inp?.projectName || inp?.workspaceRoot || telWs || 'workspace');
      const archetype = inferArchetype(name);
      return { ok: true, action: act, archetype, stamps: STAMPS_BY_ARCHETYPE[archetype] || STAMPS_BY_ARCHETYPE.general };
    }
    if (act === STUDIO_ACTIONS.PROMPT_GUIDE) {
      return buildStructuredPromptGuide(inp?.prompt || inp?.draft, String(inp?.projectName || ''));
    }
    if (act === STUDIO_ACTIONS.ROUTE_MEDIA) {
      const mt = String(inp?.mediaType || '').toLowerCase();
      const spec = Object.hasOwn(MEDIA_ROUTES, mt) ? MEDIA_ROUTES[mt] : null;
      if (!spec) return { ok: false, action: act, reason: 'invalid_media_type' };
      const env = opts.env || process.env;
      const noSpend = /^(1|true|yes|on)$/i.test(String(env.GFLOW_MCP_NO_SPEND || '').trim());
      return { ok: true, action: act, mediaType: mt, label: spec.label, noSpend, options: spec.options };
    }
    const cacheKeyOf = (statePath) => {
      const env = opts.env || process.env;
      const home = opts.homeDir || env.USERPROFILE || env.HOME || '';
      return `${opts.pluginsDir || home}|${opts.libraryPluginsDir || ''}|${opts.indexedDbDir || env.APPDATA || ''}|${statePath}`;
    };
    if (act === STUDIO_ACTIONS.ALLOCATOR) {
      const nowMs = nowFn();
      const statePath = getAllocatorStatePath(opts);
      const scanned = scanRealAllocatorAndHygiene(fsApi, { ...opts, now: nowFn });
      let recorded = false;
      if (inp?.recordCheck === true) recorded = recordAllocatorCheckTimestamp(fsApi, statePath, nowMs);
      const stObj = recorded ? { lastCheckedMs: nowMs } : readAllocatorState(fsApi, statePath);
      const cycle = buildAllocatorCycle(stObj, scanned, nowMs);
      statusCache = { at: nowMs, key: cacheKeyOf(statePath), stateSig: getAllocatorStateSig(fsApi, statePath), stateObj: stObj, scanned };
      return { ok: true, action: act, mode: 'dry-run', recorded, cycle, ...scanned };
    }
    if (act === STUDIO_ACTIONS.ALLOCATOR_STATUS) {
      const nowMs = nowFn();
      const statePath = getAllocatorStatePath(opts);
      const key = cacheKeyOf(statePath);
      const stateSig = getAllocatorStateSig(fsApi, statePath);
      if (inp?.force !== true && statusCache && statusCache.key === key && statusCache.stateSig === stateSig && nowMs >= statusCache.at && nowMs - statusCache.at < STATUS_CACHE_TTL_MS) {
        const cycle = buildAllocatorCycle(statusCache.stateObj, statusCache.scanned, nowMs);
        return { ok: true, action: act, cached: true, cycle, ...statusCache.scanned };
      }
      const scanned = scanRealAllocatorAndHygiene(fsApi, { ...opts, now: nowFn });
      const stObj = readAllocatorState(fsApi, statePath);
      const cycle = buildAllocatorCycle(stObj, scanned, nowMs);
      statusCache = { at: nowMs, key, stateSig, stateObj: stObj, scanned };
      return { ok: true, action: act, cached: false, cycle, ...scanned };
    }
    if (act === STUDIO_ACTIONS.ASSET_VAULT) {
      const vault = scanAssetVault(fsApi, upd, opts, inp);
      return { ok: true, action: act, ...vault };
    }
    if (act === STUDIO_ACTIONS.GEMINI_SPLIT) {
      const exeChk = inspectGeminiExe(fsApi, opts);
      const payload = redactSecretText(String(inp?.draft || '').trim()).slice(0, 8000);
      if (inp?.dryRun === true) {
        return { ok: true, action: act, launched: false, geminiInstalled: exeChk.installed, payload, reason: exeChk.reason };
      }
      if (!exeChk.installed) {
        return { ok: false, action: act, launched: false, geminiInstalled: false, payload, reason: exeChk.reason };
      }
      try {
        const child = spawnFn(exeChk.exePath, [], { detached: true, stdio: 'ignore', windowsHide: false });
        if (typeof child?.on === 'function') child.on('error', () => {});
        child?.unref?.();
        return { ok: true, action: act, launched: true, geminiInstalled: true, payload, reason: 'launched' };
      } catch {
        return { ok: false, action: act, launched: false, geminiInstalled: true, payload, reason: 'spawn_failed' };
      }
    }
    return { ok: false, action: act, reason: 'unknown_studio_action' };
  }

  return { handleAction };
}

const defaultStudioRpc = createPersonalStudioBridgeRpc();
export function handleStudioRepoAction(upd, rawInput = {}, opts = null) {
  return (opts && typeof opts === 'object' ? createPersonalStudioBridgeRpc(opts) : defaultStudioRpc).handleAction(upd, rawInput);
}
