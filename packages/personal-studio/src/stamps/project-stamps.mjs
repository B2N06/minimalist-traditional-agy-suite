// Minimalist Traditional-Color agy suite — Phase 2 Project Adaptive Swiss Prompt Stamps.
import path from 'node:path';
import { classifyProject } from '../allocator/project-classifier.mjs';

export const STAMP_CATALOG = Object.freeze({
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
    { id: 'lit-check', label: '文献核验', accent: 'huaqing', prompt: '请检索相关最新一手文献与权威参考，逐条核验方法学假设与统计结论。' },
    { id: 'exp-log', label: '实验复盘', accent: 'zhuqing', prompt: '请整理本轮实验参数、对照组指标与误差来源，生成可复现记录。' },
    { id: 'data-audit', label: '数据校验', accent: 'burgundy', prompt: '请检查数据处理脚本的边界条件、单位换算与异常值处理是否存在静默偏差。' },
    { id: 'handoff-now', label: '交接归档', accent: 'zheshi', prompt: '请更新 HANDOFF.md（<=80 行、零密钥）记录实验断点与下阶段验证计划。' },
  ],
  general: [
    { id: 'prompt-guide', label: '提示词导读', accent: 'burgundy', prompt: '请优化当前任务提示词，并给出关键背景概念与执行前注意事项。' },
    { id: 'plan-slice', label: '切片规划', accent: 'huaqing', prompt: '请将当前需求拆解为可独立验证的最小垂直切片，并明确验收门禁。' },
    { id: 'code-review', label: '代码复核', accent: 'zhuqing', prompt: '请从正确性、安全性、性能与可维护性四个维度复核当前改动。' },
    { id: 'handoff-now', label: '交接归档', accent: 'zheshi', prompt: '请更新 HANDOFF.md（<=80 行、零密钥）以便跨会话无损续接。' },
  ],
});

export function resolveStampsForWorkspace(workspacePath, opts = {}) {
  const folderPath = typeof workspacePath === 'string' && workspacePath.trim() ? path.resolve(workspacePath.trim()) : '';
  const name = opts.projectName || (folderPath ? path.basename(folderPath) : 'workspace');
  const classified = classifyProject({ id: opts.projectId || name, name, folderPath }, opts);
  const stamps = STAMP_CATALOG[classified.archetype] || STAMP_CATALOG.general;
  return {
    ok: true,
    projectName: classified.name,
    folderPath: classified.folderPath,
    archetype: classified.archetype,
    stamps: stamps.map((s) => ({ ...s })),
  };
}
