// Minimalist Traditional-Color agy suite — Phase 3 Pinned Single-Session Gemini Web Prompt Enhancer & Concept Guide.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { redactSecrets } from '../hooks/session-handoff-detect.mjs';

function assertNoSymlinkAncestors(targetPath, fsApi = fs) {
  const abs = path.resolve(targetPath);
  const { root } = path.parse(abs);
  const segs = abs.slice(root.length).split(path.sep).filter(Boolean);
  let cur = root;
  for (const seg of segs) {
    cur = path.join(cur, seg);
    let st;
    try { st = fsApi.lstatSync(cur); } catch (e) { if (e?.code === 'ENOENT') return; throw e; }
    if (st.isSymbolicLink()) throw new Error('symlink_rejected');
  }
}

function redactRecursive(val, depth = 0) {
  if (depth > 8 || val === null || val === undefined) return val;
  if (typeof val === 'string') return redactSecrets(val);
  if (Array.isArray(val)) return val.slice(0, 64).map((x) => redactRecursive(x, depth + 1));
  if (typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      out[k] = redactRecursive(v, depth + 1);
    }
    return out;
  }
  return val;
}

const normCount = (v) => Math.max(0, Math.trunc(Number(v) || 0));

export const DEFAULT_GEMINI_WEB_SESSION_URL = 'https://gemini.google.com/app';

const DOMAIN_PROFILES = Object.freeze([
  {
    id: 'frontend-ui',
    test: /css|ui|前端|页面|组件|布局|设计|token|wcag|动效|tailwind|react|vue|swiss|瑞士/i,
    label: '前端视觉与交互工程',
    concepts: [
      { term: '三层 Design Tokens', desc: '将原始色阶（Primitive）、语义角色（Semantic）与组件绑定（Component）解耦，避免业务样式硬编码色值。' },
      { term: '纯合成层动效', desc: '仅动画 transform / opacity / stroke-dashoffset，避免修改 width/height/top/left 触发主线程 Layout Reflow。' },
      { term: 'WCAG 对比度门禁', desc: '正文需 >= 4.5:1（纸本瑞士风推荐 >= 10:1），非文本线条与刻度需 >= 3.0:1。' },
    ],
    pitfalls: ['混用 backdrop-filter 毛玻璃导致合成层显存飙升', '忽略 prefers-reduced-motion 与暗色主题语义变量切换'],
  },
  {
    id: 'video-flow',
    test: /视频|video|veo|flow|gflow|分镜|混剪|字幕|音频|生图|imagen|banana|ppt|音乐|lyria/i,
    label: 'AI 媒体生成与 Google Flow 管线',
    concepts: [
      { term: '双入口引擎路由', desc: '在 Google Flow（Veo 3.1 / Nano Banana / Imagen）与模型内置能力之间按积分与画质需求显式选择。' },
      { term: '资产溯源（.meta.json）', desc: '每份产物自动绑定脱敏提示词、模型参数、消耗积分与 Flow media_id，便于二次超分或图生视频。' },
      { term: '积分防呆门禁', desc: '使用 gflow --no-spend 或 --max-credits 在批量生成前锁定预算上限。' },
    ],
    pitfalls: ['直接把原图/视频丢进 Downloads 导致提示词与种子丢失', '未检查 5h/Flow 剩余积分直接连发高消耗视频任务'],
  },
  {
    id: 'security-arch',
    test: /安全|audit|权限|hook|mcp|plugin|插件|daemon|rpc|symlink|路径|测试|门禁|refactor|重构/i,
    label: '系统架构、插件安全与测试门禁',
    concepts: [
      { term: '零拷贝声明式挂载', desc: '通过 .agents/plugins.json 与 include_only 引用中央库，避免物理复制污染 Git 仓库。' },
      { term: '边界防御与可逆快照', desc: '对路径逐级 lstatSync 拒绝符号链接，写盘前先生成 backup-manifest.json 支持一键回滚。' },
      { term: '最小垂直切片', desc: '每次改动限定清晰文件边界并配齐可重复执行的自动化回归测试。' },
    ],
    pitfalls: ['信任渲染层传入的路径或命令参数导致越权执行', '修改共享配置前未校验 SHA-256 与 dry-run 差异'],
  },
]);

function validateGeminiWebUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return '';
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.hostname !== 'gemini.google.com' || u.username || u.password) return '';
    return u.toString();
  } catch {
    return '';
  }
}

function writeJsonAtomicSafe(filePath, obj, fsApi = fs) {
  assertNoSymlinkAncestors(filePath, fsApi);
  fsApi.mkdirSync(path.dirname(filePath), { recursive: true });
  try {
    const st = fsApi.lstatSync(filePath);
    if (st.isSymbolicLink()) throw new Error('symlink_rejected');
  } catch (e) {
    if (e?.code !== 'ENOENT') throw e;
  }
  const tmp = `${filePath}.tmp-${process.pid}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}`;
  try {
    fsApi.writeFileSync(tmp, JSON.stringify(obj, null, 2) + '\n', 'utf8');
    fsApi.renameSync(tmp, filePath);
  } catch (err) {
    try { fsApi.unlinkSync(tmp); } catch {}
    throw err;
  }
}

export function loadPinnedSession(opts = {}) {
  const fsApi = opts.fs || fs;
  const stateDir = opts.stateDir || path.join(os.homedir(), '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const filePath = path.join(stateDir, 'gemini-web-session.json');
  try {
    assertNoSymlinkAncestors(filePath, fsApi);
    const st = fsApi.lstatSync(filePath);
    if (!st.isSymbolicLink() && st.isFile()) {
      const data = JSON.parse(fsApi.readFileSync(filePath, 'utf8'));
      const valid = validateGeminiWebUrl(data?.sessionUrl);
      if (valid) return { ...data, sessionUrl: valid, reusedCount: normCount(data?.reusedCount), filePath };
    }
  } catch {}
  const optValid = validateGeminiWebUrl(opts.sessionUrl) || DEFAULT_GEMINI_WEB_SESSION_URL;
  return { sessionUrl: optValid, pinned: true, reusedCount: 0, filePath };
}

export function savePinnedSession(sessionData, opts = {}) {
  const fsApi = opts.fs || fs;
  const stateDir = opts.stateDir || path.join(os.homedir(), '.gemini', 'config', 'plugins', 'personal-studio', 'state');
  const filePath = path.join(stateDir, 'gemini-web-session.json');
  const url = validateGeminiWebUrl(sessionData?.sessionUrl || DEFAULT_GEMINI_WEB_SESSION_URL);
  if (!url) {
    throw new Error('Only strict https://gemini.google.com/ URLs are allowed for pinned Gemini Web session');
  }
  const next = {
    sessionUrl: url,
    pinned: true,
    reusedCount: normCount(sessionData?.reusedCount),
    updatedAt: typeof opts.now === 'function' ? opts.now() : Date.now(),
  };
  writeJsonAtomicSafe(filePath, next, fsApi);
  return { ...next, filePath };
}

function selectDomainProfile(text) {
  for (const p of DOMAIN_PROFILES) {
    if (p.test.test(text)) return p;
  }
  return {
    id: 'general-engineering',
    label: '通用任务拆解与工程协作',
    concepts: [
      { term: '明确验收标准', desc: '先定义可验证的输出格式、边界约束与成功条件，再启动具体实现。' },
      { term: '分阶段增量交付', desc: '优先跑通最小可验证闭环，再逐步叠加进阶能力，避免一次性范围失控。' },
      { term: '脱敏与交接沉淀', desc: '关键决策和断点写入 HANDOFF.md，且严禁包含任何密钥或凭据。' },
    ],
    pitfalls: ['需求目标与约束条件混在一起导致模型自由发挥过度', '未指定验收命令与文件路径导致结果难以复核'],
  };
}

export async function enhancePromptWithGuide(rawInput, opts = {}) {
  const raw = typeof rawInput === 'string' ? rawInput : String(rawInput?.prompt || rawInput?.draft || '');
  const sanitized = redactSecrets(raw.trim());
  if (!sanitized) return { ok: false, reason: 'empty_prompt' };

  const session = loadPinnedSession(opts);
  const projectName = redactSecrets(String(rawInput?.projectName || opts.projectName || '').trim()).slice(0, 120);
  const profile = selectDomainProfile(`${projectName} ${sanitized}`);

  // Optional pluggable live Gemini Web single-session runner (e.g. Orbit CDP bridge)
  if (typeof opts.liveRunner === 'function') {
    try {
      const live = await opts.liveRunner({ prompt: sanitized, sessionUrl: session.sessionUrl, projectName });
      if (live && typeof live.optimizedPrompt === 'string' && live.optimizedPrompt.trim()) {
        const nextUrl = validateGeminiWebUrl(live.sessionUrl) || session.sessionUrl;
        const nextCount = normCount(session.reusedCount) + 1;
        const nextSession = opts.persist !== false
          ? savePinnedSession({ sessionUrl: nextUrl, reusedCount: nextCount }, opts)
          : { ...session, sessionUrl: nextUrl, reusedCount: nextCount };
        return {
          ok: true,
          source: live.source || 'gemini-web-single-session',
          pinnedSession: true,
          sessionUrl: nextSession.sessionUrl,
          reusedCount: nextSession.reusedCount,
          optimizedPrompt: redactSecrets(live.optimizedPrompt.trim()),
          conceptGuide: live.conceptGuide ? redactRecursive(live.conceptGuide) : {
            domain: profile.label,
            summary: `围绕「${profile.label}」提炼核心概念与执行防线。`,
            coreConcepts: profile.concepts,
            pitfalls: profile.pitfalls,
          },
        };
      }
    } catch {}
  }

  // Deterministic offline structured fallback (0 latency, 0 API spend)
  const optimizedPrompt = [
    projectName ? `【项目上下文】${projectName}` : null,
    `【核心目标】${sanitized}`,
    '【执行要求】',
    '1. 先核对现有文件与边界约束，给出最小可验证改动方案；',
    '2. 严守零硬编码、零密钥泄露与可回滚原则；',
    '3. 完成后实跑对应自动化测试与干跑校验，汇报一手结果与文件路径。',
  ]
    .filter(Boolean)
    .join('\n');

  const nextSession = opts.persist !== false
    ? savePinnedSession({ sessionUrl: session.sessionUrl, reusedCount: normCount(session.reusedCount) + 1 }, opts)
    : { ...session, reusedCount: normCount(session.reusedCount) + 1 };

  return {
    ok: true,
    source: 'local-structured-guide',
    pinnedSession: true,
    sessionUrl: nextSession.sessionUrl,
    reusedCount: nextSession.reusedCount,
    optimizedPrompt,
    conceptGuide: {
      domain: profile.label,
      summary: `当前需求归属「${profile.label}」，已为你补齐目标、约束与验收闭环，并在右侧列出背景概念与避坑点。`,
      coreConcepts: profile.concepts,
      pitfalls: profile.pitfalls,
    },
  };
}
