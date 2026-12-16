# 极简传统色 Studio (`personal-studio`)

`packages/personal-studio` 是《极简传统色 agy suite》的双包 Monorepo 中的 **Layer 2 独立调度与工具桥接插件**，独立于 `packages/prism-swiss`（基于 `RMvdesi/obsidian-prism`, `GPL-3.0-only`），两者仅通过本地环回 HTTP 或 JSON 文件契约交互，不进行源码静态混编。

## 规划能力范围

- **Phase 1（底座与交接续命闭环）**
  - `skills/auto-handoff/SKILL.md`：一键交接归档与项目踩坑沉淀（`.agents/rules/lessons.md`）
  - `hooks.json` + `SessionStart` 续接横幅检测脚本
- **Phase 2（3 天周期插件分配、缓存瘦身与项目印章）**
  - `~/.gemini/library/` 零拷贝插件/技能分配器与 `.agents/plugins.json` 生成
  - 失效 `IndexedDB` 临时端口孤儿缓存安全扫描与清理
- **Phase 3（Gemini 双端协同与提示词背景导读）**
  - `Gemini.exe` 半自动分屏桥接与固定网页单会话提示词导读
- **Phase 4（Google Flow 四类媒体路由与创作资产溯源匣）**
  - 挂载 `gflow-cli` MCP 与 `.meta.json` 项目资产归档索引

## 本地运行测试

```powershell
# 标准 Node 22+ 环境
node --test packages/personal-studio/tests/*.test.mjs

# 复用 Antigravity 内置 Node 运行时（无全局 node 时）
agy-node --test packages/personal-studio/tests/*.test.mjs
```
