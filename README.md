<p align="center">
  <img src="assets/icon.png" width="160" height="160" alt="极简传统色antigravity一键插件 图标" />
</p>

<h1 align="center">极简传统色antigravity一键插件</h1>

<p align="center">
  <strong>瑞士国际主义网格 × 中国传统色 · Google Antigravity 零依赖双包定制套件</strong>
</p>

<p align="center">
  哑光传统色与 4 套个人预设 · Apple 阻尼弹簧与侧边栏非线性动效 · 三源额度与零浏览器 Flow 积分 · 半自动 Handoff/Compact 护栏 · 3 天周期零拷贝插件分配 · Gemini 双端协同 · Google Flow 四类媒体双入口路由
</p>

---

## 设计哲学

本插件遵循**瑞士国际主义排版风格（Swiss International Typographic Style）**与中国传统哑光颜料色系的克制结合：

- **0 霓虹发光、0 毛玻璃模糊（`backdrop-filter: none`）、0 冗余装饰**，全部采用清晰 `1px` 网格线、等宽数字（`tabular-nums`）与纯合成层 GPU 细线动效。
- **四套个人传统色主题预设（全面替代原版 Obsidian 预设，支持一键原生回退）**：玄墨暗色（`#141312` / `#1C1A18`）、宣纸浅色（`#F7F4ED` / `#FAF8F3`）、宋瓷清浅（`#EEF2F1` / `#F6F9F8`）、焦茶暖墨（`#161412` / `#1C1A18`），全部通过 WCAG 2.1 AA/AAA 对比度门禁校验。
- **语义功能色标**：勃艮第红（`#7A2432` · 核心强调与交接警戒）、花青（`#35566B` · 额度与视频链路）、竹青（`#3B5E4B` · 正常状态与配乐链路）、赭石（`#87562B` · 缓存与演示文稿链路）。
- **克制的非线性物理动效**：参考 Apple HIG / SwiftUI 阻尼弹簧曲线为全界面可操作控件（按钮、开关、分段控件、弹窗与 Dock Shadow DOM）提供独立合成层回弹，并为侧边栏文件夹提供非线性展开/收纳与聊天界面瑞士实色方块待机/悬停动效；零空转 `rAF`，支持 `motion=off`、性能模式、省电模式与系统减弱动效全链路门控。

---

## 双包架构与许可证隔离

仓库严格采用物理隔离的双包结构，杜绝许可证污染与宿主破坏：

| 包目录 | 许可证 | 职责与核心能力 |
| :--- | :--- | :--- |
| [`packages/prism-swiss`](packages/prism-swiss) | `GPL-3.0-only` | 基于 `RMvdesi/obsidian-prism v1.1.3`（11 语言、原生 `GetUserStatus`/`modelQuotaApi` 2.43.1 配额与 `nativeSkin`）构建，通过独立隔离通道 **`Ch32 (swissSuite)`** 注入瑞士传统色视觉层、4 套个人传统色预设与运行期词典覆盖、Apple 阻尼弹簧全控件动效、侧边栏文件夹非线性展开、聊天实色方块动效背景、三源额度与零浏览器直连 Google Flow 积分、半自动上下文超限 `Handoff -> /compact` 状态机、`5h` 配额耗尽预警与右侧竖向 Studio 工具栏 |
| [`packages/personal-studio`](packages/personal-studio) | `UNLICENSED` | 零外部 `node_modules` 依赖的独立调度与 MCP 工具插件：承载 `SessionStart` 交接自动续接钩子、3 天周期中央插件库零拷贝分配与孤儿 IndexedDB 缓存瘦身、项目自适应传统色印章、Gemini 桌面分屏与网页端单会话提示词导读、四类媒体（图/视频/PPT/音乐）双入口路由与 `.meta.json` 创作资产溯源匣 |

---

## 核心功能总览

1. **视觉、交互动效与中文体验（`prism-swiss`）**
   - 75 项三层 Design Tokens（[`assets/design-tokens.json`](assets/design-tokens.json)），通过 `Ch32 (swissSuite)` 独立运行时注入，并在运行期覆盖 Dock/壁纸词典与 Specimen 预览（`palette=host` 或卸载时无损还原），不破坏上游核心 CSS 基线与 28 项官方门禁。
   - **Apple HIG 阻尼弹簧动效（`swiss-apple-motion.js`）** + **侧边栏文件夹非线性展开/收纳（`swiss-sidebar-folder-motion.js`）** + **聊天界面瑞士实色方块背景（`swiss-chat-bg.js`）**：支持独立调节弹簧手感（清脆 / 柔和 / 灵动 / 关闭）与侧栏文件夹动效开关；事件驱动合成层动画，零空转 `rAF`，完整兼容 React 虚拟列表与 Antigravity 2.43.1 Onyx 表面。
   - 全部核心遥测以静态极简刻度条默认渲染，无水瓶 Canvas 与空转动画。
2. **三源额度与零浏览器 Google Flow 直连积分**
   - 同步显示当前对话上下文占用、Gemini 5h / 每周配额池与 Google Flow 实时积分。
   - 内置代理感知的零浏览器 `flow_wire` 探针（兼容 Windows 系统代理与 `NO_PROXY` 环境，5 分钟 TTL 缓存、非阻塞后台刷新，不弹窗、不消耗积分），并兼容 `n2ns/antigravity-panel` 订阅额度兜底模型。
3. **上下文警戒 → 半自动 Handoff → `/compact` 闭环**
   - 达到上下文阈值后在输入栏呈现 `2px` 勃艮第红细线提示，经用户确认后按序生成脱敏 `HANDOFF.md` 与执行 `/compact`。
   - 新会话启动时由 `SessionStart` 钩子自动检测 72 小时内的有效 `HANDOFF.md`，脱敏后无缝续接上下文。
4. **3 天周期零拷贝插件分配、缓存瘦身与自动巡检提醒**
   - 自动识别各注册项目类型（创意实验 / 视频制作 / 网站建设 / 仓库维护 / 日常任务 / 科研实验），将通用核心插件保留在全局、垂直插件收纳至中央库并通过官方 `.agents/plugins.json` 按需挂载。
   - 内置轻量 3 天周期巡检状态提醒（超过 72 小时且有待收纳插件或 `>= 1 MB` 孤儿缓存时，在设置卡与右侧工具栏静默显示赭石色角标；零擅自迁移），并支持安全清理孤儿 `127.0.0.1_*` IndexedDB 缓存、快照备份与一键回滚，锁定宿主 `config.json` SHA-256 零篡改。
5. **右侧瑞士 Studio 工具栏、Gemini 双端联动与提示词导读**
   - 右侧竖向工具栏支持折叠记忆与 `Alt+Shift+S` 一键展开/收起，快捷印章采用非破坏性追加并支持一键还原草稿；直达创作资产溯源匣与 3 天巡检卡片。
   - 桌面端一键分屏唤起本机 `Gemini.exe`（默认半自动防误发、敏感信息自动脱敏）；网页端复用单条固定会话，输出双栏瑞士卡片（优化后提示词 + 领域核心概念导读）。
6. **四类媒体双入口路由与创作资产溯源匣**
   - 针对 **图片 / 视频 / PPT / 音乐** 四类创作，默认每次弹窗/卡片询问选择 **Google Flow（`gflow-cli` MCP）** 或 **模型内置能力**，并内置 `--no-spend` 与 `--max-credits` 积分消费门禁。
   - 所有生成物自动写入项目 `assets/studio-vault/` 并记录脱敏 `.meta.json` 溯源元数据（模型、提示词、消耗积分、SHA-256），支持复用提示词、Flow 图生视频（`--initial-frame`）与超分续作。

---

## 快速上手（一键校验与无损热同步）

本仓库**零外部 npm 依赖**，可直接使用 Antigravity 自带运行时 `agy-node.cmd`（无需全局安装 Node.js / npm）：

```powershell
# 1. 克隆仓库
git clone https://github.com/B2N06/minimalist-traditional-agy-suite.git
cd minimalist-traditional-agy-suite

# 2. 运行全套门禁与单元验证（28 项官方门禁 + 全部套件测试）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test

# 3. 预览无损热同步差异（纯只读，0 写入）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:dry-run

# 4. 一键无损热同步至本机 ~/.gemini/config/plugins/（自动快照备份，不重启 Antigravity，不触碰宿主 config.json）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:apply

# 5. 如需回滚至最近一次同步前快照
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:rollback

# 6. 一键实机只读 CDP 健康体检（核验 Ch32 全模块挂载、弹簧动效、Dock 覆盖与宿主 config.json SHA-256）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs verify:live
```

### 启用实时 Google Flow 媒体生成与直连积分（可选）

若本机已安装 [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli)（并在代理环境下使用）：

```powershell
# 1. 配置本地代理（按实际本地代理端口通过 --stdin 写入）
'http://127.0.0.1:7890' | gflow config set GFLOW_CLI_BROWSER_PROXY --stdin
gflow config set GFLOW_CLI_WIRE_READS true

# 2. 一次性交互式登录 Google Flow 并设为默认 profile
gflow auth login --profile default --browser chrome
gflow auth use default

# 3. 校验会话与实时积分（0 消耗）；短期会话过期时可无头续期
gflow auth status
gflow credits user --json
gflow auth renew --profile default --json
```

### 上游 Obsidian Prism 自动联动与定时同步

所有瑞士传统色模块已物理隔离至独立通道 **`Ch32 (swissSuite)`**，配合 [`upstream-sync.manifest.json`](upstream-sync.manifest.json)、[`scripts/upstream-sync.mjs`](scripts/upstream-sync.mjs) 与 GitHub Actions [`.github/workflows/upstream-sync.yml`](.github/workflows/upstream-sync.yml) 实现与 `RMvdesi/obsidian-prism` 的自动联动更新：

- **自动定时巡检（每 3 天）+ 双平台 CI（`ubuntu-latest` + `windows-latest`）**：自动检测上游新版本，安全同步非冲突上游文件并执行全套 28 项官方门禁、主题切换与套件测试；全绿且 0 冲突时自动提 PR，若上游触及挂钩点或品牌文件则自动创建追踪 Issue 防止盲覆盖。
- **本地一键命令**：

```powershell
# 1. 检查上游 RMvdesi/obsidian-prism 是否有新提交（纯只读）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs upstream:check

# 2. 干跑预览上游文件差异与挂钩点/品牌冲突清单（0 写盘）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs upstream:dry-run

# 3. 安全同步纯上游文件（永不覆盖 ownedFiles / hookedUpstreamFiles / brandingFiles）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs upstream:sync

# 4. 同步个人 Fork（B2N06/obsidian-prism）至上游 main 最新提交
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs upstream:fork-sync
```

### 3 天周期插件分配与缓存瘦身预览

```powershell
# 干跑预览（只读）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs allocator:dry-run

# 如需将运行中被锁定的垂直插件移入中央库，请在手动关闭 Antigravity 后执行：
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" packages/personal-studio/bin/allocator-cli.mjs --apply --force
```

---

## 安全与宿主隔离红线

- **绝不强杀或重启 `Antigravity.exe`**，所有热同步与分配均通过原子文件操作完成。
- **绝不修改宿主 `~/.gemini/config/config.json`**，每次同步与分配前后均校验 SHA-256 一致性，异常自动回滚。
- **绝不触碰宿主私有 SQLite 数据库**（`state.vscdb` / `conversations/*.db`）。
- **零 `innerHTML` 写入**、**零未脱敏凭据落盘**（自动拦截 API Key / Bearer Token / Cookie / PEM 片段）。

---

## 开源致谢与引用项目

本项目遵循对应开源协议，引用或对接了以下优秀 GitHub 开源项目（已同步 Fork 留档于 `B2N06` 名下，详见 [`docs/OPEN_SOURCE_INTEGRATIONS.md`](docs/OPEN_SOURCE_INTEGRATIONS.md)）：

| 上游项目 | 许可证 | 本账号 Fork | 接入角色 |
| :--- | :--- | :--- | :--- |
| [`RMvdesi/obsidian-prism`](https://github.com/RMvdesi/obsidian-prism) | `GPL-3.0-only` | [`B2N06/obsidian-prism`](https://github.com/B2N06/obsidian-prism) | `packages/prism-swiss` 视觉与本地 CDP 遥测微内核上游底座 |
| [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli) | `MIT` | [`B2N06/gflow-cli`](https://github.com/B2N06/gflow-cli) | Google Flow MCP 媒体生成（Veo / Omni / Nano Banana / Audio）与零浏览器 `flow_wire` 积分协议 |
| [`n2ns/antigravity-panel`](https://github.com/n2ns/antigravity-panel) | `Apache-2.0` | [`B2N06/antigravity-panel`](https://github.com/B2N06/antigravity-panel) | `GetUserStatus` / `RetrieveUserQuotaSummary` 配额与 Flow 积分数据模型规范 |
| [`elviscjn-cjn/antigravity-context-viewer`](https://github.com/elviscjn-cjn/antigravity-context-viewer) | `MIT` | [`B2N06/antigravity-context-viewer`](https://github.com/B2N06/antigravity-context-viewer) | 5h / 7d 共享池模型兼容与扩展共存检测 |
| [`yuhuan-dev/antigravity-usage-monitor`](https://github.com/yuhuan-dev/antigravity-usage-monitor) | `GPL-3.0` | [`B2N06/antigravity-usage-monitor`](https://github.com/B2N06/antigravity-usage-monitor) | 可选独立全量 TPS / TTFT / 子代理遥测生态参考 |

---

## 许可证说明

- [`packages/prism-swiss`](packages/prism-swiss)：沿用上游 [`GPL-3.0-only`](packages/prism-swiss/LICENSE) 并完整保留 [`NOTICE`](packages/prism-swiss/NOTICE) 声明。
- [`packages/personal-studio`](packages/personal-studio)：独立个人插件模块（`UNLICENSED`），与 `packages/prism-swiss` 严格物理隔离。
