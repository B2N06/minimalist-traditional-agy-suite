# Capability Map: 极简传统色 agy suite (V1)

> 遵循 `spec-driven-development` Phase 0 拆分原则：全量 14 项能力收敛为 8 个正交、可独立测试的单向依赖模块（DAG 无环），分四期渐进交付。

| Module ID | 所属包 | 核心职责（涵盖确认能力编号） | 依赖模块 (`Depends on`) | 交付期次 |
| :--- | :--- | :--- | :--- | :--- |
| `shortcut-compat-guard` | `packages/prism-swiss` | 兼容 `Antigravity.lnk` 与 `Antigravity (代理).lnk` 无损参数守护；宿主升级选择器失配自动降级纯 CSS 安全模式；热同步不杀宿主进程（能力 #1, #4） | — | **Phase 1** |
| `swiss-tokens-ui` | `packages/prism-swiss` | 三层 CSS Design Tokens（宣纸典籍/玄墨/宋瓷月白 + 勃艮第红/竹青/赭石/花青）、全界面去毛玻璃哑光网格重构、非线性彩色线条交互动效（能力 #2, #3） | `shortcut-compat-guard` | **Phase 1** |
| `swiss-telemetry-bar` | `packages/prism-swiss` | 重构 `Ch13` 为瑞士网格三源刻度状态栏：512K 上下文占比 + 5h/周模型额度耗尽预测 + `gflow-cli` 零消耗 Flow 积分联动（能力 #5） | `swiss-tokens-ui` | **Phase 1** |
| `handoff-compact-relay` | `packages/prism-swiss` + `packages/personal-studio` | 达阈值非线性线条告警 -> 点击“交接并压缩”串联归档、生成 `HANDOFF.md`、可选沉淀 `.agents/rules/lessons.md`、自动派发 `/compact`；新会话 `SessionStart` 续接横幅；5h 额度 `<15min` 跨端逃生包（能力 #6, #7, #8） | `swiss-telemetry-bar` | **Phase 1** |
| `library-allocator-hygiene` | `packages/personal-studio` | 主会话常驻 6~7 个核心插件，垂直插件归入 `~/.gemini/library/`，每 3 天巡查已注册项目写入 `.agents/plugins.json` & `skills.json`；同步扫描 `IndexedDB` 50+ 孤儿临时端口目录做安全瘦身；提供分配矩阵面板（能力 #9, #10） | `swiss-tokens-ui` | **Phase 2** |
| `project-prompt-stamps` | `packages/prism-swiss` + `packages/personal-studio` | 联动项目分类元数据，在输入框上方按当前活跃项目动态渲染 3~4 枚传统色瑞士印章快捷指令（能力 #11） | `library-allocator-hygiene` | **Phase 2** |
| `gemini-dual-bridge` | `packages/prism-swiss` + `packages/personal-studio` | 输入框 Gemini 键唤起/贴靠 `Gemini.exe` (`v1.26.0`) 并通过 `cua-driver` 半自动投递与一键回传；手动/快捷键后台复用固定 Gemini 网页单会话输出【优化提示词 + 背景导读】双栏瑞士卡片（能力 #12, #13） | `handoff-compact-relay` | **Phase 3** |
| `flow-media-vault` | `packages/prism-swiss` + `packages/personal-studio` | 挂载 `D:\视频\gflow-cli` MCP，提供四类媒体（图/视频/PPT/音乐）输入框路由胶囊 + “每次询问”卡片及混合管线；所有生成产物自动写入项目资产目录与 `.meta.json` 溯源匣（能力 #14） | `swiss-telemetry-bar` | **Phase 4** |

## 单向构建拓扑顺序（Build Order）

```text
Phase 1: shortcut-compat-guard ──► swiss-tokens-ui ──► swiss-telemetry-bar ──► handoff-compact-relay
                                         │                                            │
Phase 2:                                 └──► library-allocator-hygiene ──► project-prompt-stamps
                                                                                      │
Phase 3:                                                          gemini-dual-bridge ◄┘
                                                                  
Phase 4:                                      swiss-telemetry-bar ──► flow-media-vault
```
