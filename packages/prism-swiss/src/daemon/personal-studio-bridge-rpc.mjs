// Added 2026-12-16 (minimalist-traditional-agy-suite): Phase 2-4 Personal Studio daemon RPC bridge (0 third-party deps).
// Routes studio.* actions via existing REPO_BINDING -> repo-update-coordinator.mjs without adding bytes to rpc-dispatcher.mjs.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

import { redactSecretText, resolveAllowedWorkspaceRoots } from './handoff-fsm-rpc.mjs';

const CORE_UNIVERSAL_PLUGINS = new Set(['obsidian-prism', 'personal-studio', 'agent-skills', 'context7', 'browse']);
const LOOPBACK_IDB_RE = /^https?_(?:127\.0\.0\.1|localhost)_(\d+)\.indexeddb\.leveldb$/i;
const DEFAULT_IDB_MIN_AGE_MS = 24 * 60 * 60 * 1000;

export const STUDIO_ACTIONS = Object.freeze({
  PROJECT_STAMPS: 'studio.projectStamps',
  GEMINI_SPLIT: 'studio.geminiSplit',
  PROMPT_GUIDE: 'studio.promptGuide',
  ROUTE_MEDIA: 'studio.routeMedia',
  ALLOCATOR: 'studio.allocator',
});

const STAMPS_BY_ARCHETYPE = Object.freeze({
  'creative-lab': [
    { id: 'taste-gate', label: '品味门禁', accent: 'burgundy', prompt: '请用 design-taste-frontend 审查当前界面的留白、排版与去模板化质量，给出可执行修复。' },
    { id: 'live2d-qa', label: 'Live2D 质检', accent: 'huaqing', prompt: '请按 nb3-live2d-studio 验收当前模型网格、物理摆动与视觉截图门禁。' },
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
    if (!dirPath || !fsApi.existsSync(dirPath)) return [];
    return fsApi.readdirSync(dirPath, { withFileTypes: true })
      .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    return [];
  }
}

function scanRealAllocatorAndHygiene(fsApi, env = process.env) {
  const home = env.USERPROFILE || env.HOME || '';
  const pluginsDir = home ? path.join(home, '.gemini', 'config', 'plugins') : '';
  const libDir = home ? path.join(home, '.gemini', 'library', 'plugins') : '';
  const globalDirs = listNonHiddenDirs(fsApi, pluginsDir);
  const libDirs = listNonHiddenDirs(fsApi, libDir);
  const libSet = new Set(libDirs);
  const kept = globalDirs.filter((n) => CORE_UNIVERSAL_PLUGINS.has(n));
  const nonCore = globalDirs.filter((n) => !CORE_UNIVERSAL_PLUGINS.has(n));
  const conflicts = nonCore.filter((n) => libSet.has(n));
  const toMove = nonCore.filter((n) => !libSet.has(n));

  const appData = env.APPDATA || (home ? path.join(home, 'AppData', 'Roaming') : '');
  const idbDir = appData ? path.join(appData, 'Antigravity', 'IndexedDB') : '';
  const protectedPorts = new Set();
  const lsMatch = /:(\d+)(?:\/|$)/.exec(String(env.ANTIGRAVITY_LS_ADDRESS || ''));
  if (lsMatch) protectedPorts.add(Number(lsMatch[1]));
  try {
    const logPath = pluginsDir ? path.join(pluginsDir, 'obsidian-prism', 'daemon.log') : '';
    if (logPath) {
      const st = fsApi.lstatSync(logPath);
      if (!st.isSymbolicLink() && st.isFile() && st.size > 0) {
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
  const nowMs = Date.now();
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
    if (idbDir && fsApi.existsSync(idbDir)) {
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
  } catch {}

  return {
    allocator: {
      plan: {
        conflicts,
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

function inspectAllowlistedGeminiExe(fsApi, opts = {}) {
  const localApp = typeof process.env.LOCALAPPDATA === 'string' ? process.env.LOCALAPPDATA.trim() : '';
  const raw = typeof opts.geminiExePath === 'string' ? opts.geminiExePath.trim() : localApp ? path.join(localApp, 'Google', 'Gemini', 'Gemini.exe') : '';
  if (!raw || /[\0\r\n]/.test(raw) || /^[\\/]{2}/.test(raw) || /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(raw) || !path.isAbsolute(raw)) {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const abs = path.resolve(raw);
  if (path.basename(abs).toLowerCase() !== 'gemini.exe') return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  let st = null;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    try { st = fsApi.lstatSync(cur); } catch (e) { return { installed: false, exePath: '', reason: e?.code === 'ENOENT' ? 'gemini_not_installed' : 'gemini_stat_failed' }; }
    if (st.isSymbolicLink() || (i < segs.length - 1 && !st.isDirectory())) return { installed: false, exePath: '', reason: 'gemini_symlink_rejected' };
  }
  if (!st || !st.isFile()) return { installed: false, exePath: '', reason: 'gemini_not_file' };
  try {
    const real = fsApi.realpathSync(abs);
    return path.basename(real).toLowerCase() === 'gemini.exe'
      ? { installed: true, exePath: real, reason: 'ok' }
      : { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  } catch {
    return { installed: false, exePath: '', reason: 'gemini_realpath_failed' };
  }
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

  function handleAction(upd, rawInput = {}) {
    const inp = rawInput?.input && typeof rawInput.input === 'object' && !Array.isArray(rawInput.input)
      ? { ...rawInput.input, ...rawInput }
      : rawInput;
    const act = String(inp?.action || '');
    if (act === STUDIO_ACTIONS.PROJECT_STAMPS) {
      let telWs = '';
      try {
        const roots = resolveAllowedWorkspaceRoots(upd, {}, inp);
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
      const spec = MEDIA_ROUTES[mt];
      if (!spec) return { ok: false, action: act, reason: 'invalid_media_type' };
      const noSpend = /^(1|true|yes|on)$/i.test(String(process.env.GFLOW_MCP_NO_SPEND || '').trim());
      return { ok: true, action: act, mediaType: mt, label: spec.label, noSpend, options: spec.options };
    }
    if (act === STUDIO_ACTIONS.ALLOCATOR) {
      const scanned = scanRealAllocatorAndHygiene(fsApi);
      return { ok: true, action: act, mode: 'dry-run', ...scanned };
    }
    if (act === STUDIO_ACTIONS.GEMINI_SPLIT) {
      const exeChk = inspectAllowlistedGeminiExe(fsApi, opts);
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
