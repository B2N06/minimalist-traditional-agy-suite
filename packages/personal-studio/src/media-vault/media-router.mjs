// Minimalist Traditional-Color agy suite — Phase 4 Four-Media Dual-Entry Router (Google Flow gflow-cli vs Built-in).
import fs from 'node:fs';
import path from 'node:path';
import { redactSecrets } from '../hooks/session-handoff-detect.mjs';

export const MEDIA_TYPES = Object.freeze(['image', 'video', 'ppt', 'music']);
export const ROUTE_MODES = Object.freeze(['ask', 'flow', 'builtin', 'hybrid']);

export const MEDIA_ROUTE_MATRIX = Object.freeze({
  image: {
    label: '图片生成',
    accent: 'burgundy',
    defaultMode: 'ask',
    options: [
      { id: 'flow', label: 'Google Flow（Nano Banana / Imagen）', mcpServer: 'gflow', cli: 'gflow image generate', estimatedCredits: 0, note: '走 gflow-cli，当前生图不扣视频积分（计入日限额）' },
      { id: 'builtin', label: '内置生图（image-generator）', tool: 'image-generator', estimatedCredits: 0, note: '直接调用 Antigravity 内置 Nano Banana 生图子代理' },
    ],
  },
  video: {
    label: '视频生成',
    accent: 'huaqing',
    defaultMode: 'ask',
    options: [
      { id: 'flow', label: 'Google Flow（Veo 3.1 / Omni）', mcpServer: 'gflow', cli: 'gflow video generate', estimatedCredits: 20, note: '支持图生视频 I2V、角色一致性与镜头串联（消耗 Flow 积分）' },
      { id: 'builtin', label: '内置模型（Gemini Omni 1.2 Flash）', skill: 'gemini-omni-flash-api', estimatedCredits: 0, note: '调用 Gemini API 视频生成与剪辑工作流' },
    ],
  },
  ppt: {
    label: 'PPT 演示文稿',
    accent: 'zheshi',
    defaultMode: 'ask',
    options: [
      { id: 'hybrid', label: '混合管线（Flow 统一生图 + slides/gslides 排版）', mcpServer: 'gflow', skill: 'slides', estimatedCredits: 0, note: '推荐：Flow 生成风格一致的高质量配图，再交由 slides/gslides 瑞士网格排版' },
      { id: 'builtin', label: '纯内置制作（slides / gslides）', skill: 'slides', estimatedCredits: 0, note: '纯 HTML/Chart.js 或 Google Slides 快速成稿，零外部依赖' },
    ],
  },
  music: {
    label: '音乐与配乐',
    accent: 'zhuqing',
    defaultMode: 'ask',
    options: [
      { id: 'flow', label: 'Google Flow（gflow audio / Veo 原生音轨）', mcpServer: 'gflow', cli: 'gflow audio', estimatedCredits: 10, note: '适合画面同步声效与 Veo 视频原生配乐提取' },
      { id: 'builtin', label: '内置模型（Gemini Lyria 音乐生成）', skill: 'gemini-api-cli', estimatedCredits: 0, note: '调用 Gemini API 音乐生成与编辑能力' },
    ],
  },
});

function toStrictNum(v) {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function isTruthyEnvFlag(v) {
  const s = String(v ?? '').trim().toLowerCase();
  return s === '1' || s === 'true' || s === 'yes' || s === 'on';
}

function isRegularFileSafe(filePath, fsApi = fs) {
  if (!filePath || typeof filePath !== 'string') return false;
  try {
    if (typeof fsApi.lstatSync === 'function') {
      const st = fsApi.lstatSync(filePath);
      return Boolean(st && !st.isSymbolicLink() && st.isFile());
    }
    return Boolean(fsApi.existsSync?.(filePath));
  } catch {
    return false;
  }
}

function resolveGflowBin(opts = {}, fsApi = fs) {
  const env = opts.env || process.env;
  if (opts.gflowBin) return opts.gflowBin;
  if (env.GFLOW_BIN_PATH) return env.GFLOW_BIN_PATH;
  const exe = process.platform === 'win32' ? 'gflow.exe' : 'gflow';
  for (const dir of String(env.PATH || '').split(path.delimiter).filter(Boolean)) {
    const cand = path.join(dir, exe);
    if (isRegularFileSafe(cand, fsApi)) return cand;
  }
  return 'D:\\视频\\.venv\\Scripts\\gflow.exe';
}

export function routeMediaRequest(input = {}, opts = {}) {
  const fsApi = opts.fs || fs;
  const mediaType = String(input.mediaType || '').trim().toLowerCase();
  if (!MEDIA_TYPES.includes(mediaType)) {
    return { ok: false, reason: 'invalid_media_type', supported: MEDIA_TYPES };
  }
  const rawMode = String(input.engine || input.mode || 'ask').trim().toLowerCase();
  if (!ROUTE_MODES.includes(rawMode)) {
    return { ok: false, reason: 'invalid_mode', supported: ROUTE_MODES };
  }
  const mode = rawMode;
  const prompt = redactSecrets(String(input.prompt || '').trim());
  const gflowBin = resolveGflowBin(opts, fsApi);
  const gflowInstalled = isRegularFileSafe(gflowBin, fsApi);
  const env = opts.env || process.env;
  const noSpend = input.noSpend === true || isTruthyEnvFlag(env.GFLOW_MCP_NO_SPEND);
  const parsedMax = toStrictNum(input.maxCredits);
  const maxCredits = parsedMax !== null ? Math.max(0, parsedMax) : null;
  const availableCredits = toStrictNum(input.availableCredits);

  const spec = MEDIA_ROUTE_MATRIX[mediaType];
  const options = spec.options.map((opt) => {
    const usesFlowSpend = opt.mcpServer === 'gflow' && opt.estimatedCredits > 0;
    let blockedReason = null;
    if (opt.mcpServer === 'gflow' && !gflowInstalled) blockedReason = 'gflow_not_installed';
    else if (usesFlowSpend && noSpend) blockedReason = 'no_spend_guard_active';
    else if (usesFlowSpend && maxCredits !== null && opt.estimatedCredits > maxCredits) blockedReason = 'exceeds_max_credits';
    else if (usesFlowSpend && availableCredits !== null && availableCredits < opt.estimatedCredits) blockedReason = 'insufficient_flow_credits';
    return { ...opt, available: blockedReason === null, blockedReason };
  });

  if (mode === 'ask') {
    return {
      ok: true,
      needsUserChoice: true,
      mediaType,
      label: spec.label,
      accent: spec.accent,
      prompt,
      gflowInstalled,
      options,
      instruction: `请先向用户呈现「${spec.label}」双入口选项卡片（Google Flow vs 内置模型），确认后再执行生成并在完成后归档至项目资产溯源匣。`,
    };
  }

  const chosen = options.find((o) => o.id === mode);
  if (!chosen) {
    return {
      ok: false,
      needsUserChoice: true,
      mediaType,
      requestedEngine: mode,
      reason: 'unsupported_engine_for_media_type',
      options,
    };
  }
  if (!chosen.available) {
    const fallback = options.find((o) => o.available) || null;
    return {
      ok: false,
      needsUserChoice: true,
      mediaType,
      requestedEngine: mode,
      reason: chosen.blockedReason,
      suggestedFallback: fallback,
      options,
    };
  }

  return {
    ok: true,
    needsUserChoice: false,
    mediaType,
    label: spec.label,
    accent: spec.accent,
    engine: chosen.id,
    selected: chosen,
    prompt,
    gflowInstalled,
    spendGuard: { noSpend, maxCredits, estimatedCredits: chosen.estimatedCredits },
  };
}
