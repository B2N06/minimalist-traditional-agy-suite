# Spec: 极简传统色 agy suite — V1

- **关联意图文档**：`docs/intent/minimalist-traditional-agy-suite.md`
- **关联能力拓扑**：`spec/capability-map.md`
- **版本**：`V1.0.0`

---

## 0. 前置显式假设（Assumptions Surfaced）

1. **运行环境**：Windows 10/11 (`x64`)，本机已具备 Node.js `>= 22.0.0`（或复用 Antigravity 内置 `agy-node.cmd`）、Python/`uv`（供 `D:\视频\gflow-cli` 运行）及官方桌面端 `C:\Users\10769\AppData\Local\Google\Gemini\Gemini.exe` (`v1.26.0`)。
2. **许可证隔离**：`packages/prism-swiss` 作为 `RMvdesi/obsidian-prism` (`v1.0.9-beta.10`) 的本地派生包，完整保留 `GPL-3.0-only`、`LICENSE`、`NOTICE` 与 `THIRD_PARTY_NOTICES.md`；`packages/personal-studio` 为独立新建的个人插件包，两者仅通过本地环回 HTTP/JSON 文件契约通信，不静态混编源码。
3. **宿主进程安全**：开发与热部署全流程严禁在当前活跃 Agent 回合内 `kill` 或重启 `Antigravity.exe`；前端样式/通道变更通过 CDP 热刷新生效，插件元数据变更通过官方 `RefreshMcpServers` RPC 或下次窗口启动平滑加载。
4. **Google Flow 账号态**：`gflow-cli` 复用用户已在 `D:\视频\gflow-cli` 登录的本地 Profile，读取积分默认走 `GFLOW_CLI_WIRE_READS` 零消耗直连；遇到需人工确认的 `headed` 登录或条款步骤时停下提示用户亲自点击，绝不自动绕过任何验证码挑战。

---

## 1. Objective（建设目标）

打造一套集 **东方传统色瑞士国际主义 UI、非线性彩色线条交互动效、三源额度与半自动无损交接压缩、3 天周期插件零拷贝治理、Gemini 双端协同与提示词背景导读、Google Flow 四类媒体路由与资产溯源** 于一体的个人 Antigravity 工作台套件。

---

## 2. Tech Stack & Design System（技术栈与三层设计系统）

### 2.1 核心技术栈
- **`packages/prism-swiss`**：零运行期外部 `node_modules` 的原生 JavaScript (`.cjs` / `.mjs` / 浏览器 IIFE)、本地 CDP 注入微内核、CSS Custom Properties（三层 Token 架构）。
- **`packages/personal-studio`**：Node.js `>= 22` 原生 ESM MCP Server + MCP App (`@modelcontextprotocol/ext-apps` 单文件内联 HTML 视图供矩阵面板/资产溯源匣使用)、Antigravity `hooks.json` (`SessionStart` / `Stop` / `PreInvocation`)、Markdown `SKILL.md`。
- **外部桥接依赖**：`cua-driver` MCP（控制 `Gemini.exe` 分屏与自动填入/回传）、Playwright/持久化浏览器上下文（复用固定 Gemini 网页单会话）、`D:\视频\gflow-cli` (`v0.117.0` CLI & MCP)。

### 2.2 三层 CSS Design Tokens（`ui-ux-pro-max / design-system` + `taste-skill` 标准）

严禁在业务组件硬编码 Hex 色值或 `backdrop-filter: blur(...)`，统一由 `assets/design-tokens.json` 编译注入三层变量：

#### Layer 1: Primitive Tokens（中国传统色与基础网格原语）
| Token 变量名 | 色值 / 取值 | 传统色命名与灵感出处 |
| :--- | :--- | :--- |
| `--p-color-xuanzhi-50` | `#F7F4ED` | **宣纸鱼肚白**（日间主画布底色） |
| `--p-color-sujuan-100` | `#EFEAE0` | **素绢 / 熟宣**（日间侧边栏与次级分栏底色） |
| `--p-color-shahui-300` | `#D5CEC0` | **砂色 / 素灰**（日间 `1px` 瑞士网格分割线） |
| `--p-color-songyan-900` | `#1E1D1B` | **松烟墨**（日间主正文高对比墨色，对比度 `> 13:1`） |
| `--p-color-canghui-600` | `#5E584F` | **苍灰 / 淡墨**（日间辅助说明与元数据文字） |
| `--p-color-xuanmo-950` | `#141312` | **玄墨 / 焦茶**（夜间主画布底色） |
| `--p-color-wujin-900` | `#1C1A18` | **乌金 / 栗墨**（夜间卡片与侧栏底色） |
| `--p-color-yuebai-100` | `#E8E3D9` | **月白 / 素灰**（夜间主正文） |
| `--p-color-ruyao-50` | `#EEF2F1` | **宋瓷天青白**（备选冷色预设主画布） |
| `--p-color-daimo-900` | `#1A2024` | **黛墨**（备选冷色预设正文） |
| `--p-color-burgundy-700` | `#7A2432` | **柔和勃艮第红 / 胭脂茜红**（日间主强调文字与动态线条色，宣纸底对比度 `8.99:1`） |
| `--p-color-burgundy-400` | `#B24C5D` | **霁红 / 浅茜红**（夜间动态图形线条色，玄墨底 `3.61:1` 满足 WCAG 1.4.11 非文本 `>= 3:1`） |
| `--p-color-burgundy-300` | `#CE6A7B` | **浅霁红 / 玫瑰茜**（夜间高可读强调文字/徽章色，乌金底对比度 `4.88:1 >= 4.5:1` AA） |
| `--p-color-zhuqing-700` | `#3B5E4B` | **深竹青**（日间素绢底高对比状态文字色，`6.06:1 >= 4.5:1` AA） |
| `--p-color-zhuqing-600` | `#4E725E` | **竹青**（日间健康/充足状态线条色，宣纸底 `4.91:1`） |
| `--p-color-zhuqing-400` | `#78A68C` | **浅竹青**（夜间健康状态文字与刻度色，乌金底 `6.31:1`） |
| `--p-color-zheshi-700` | `#87562B` | **深赭石 / 赭褐**（日间预警状态文字色，素绢底 `5.16:1 >= 4.5:1` AA） |
| `--p-color-zheshi-600` | `#A86F3E` | **赭石 / 秋香**（日间预警图形刻度线条色，宣纸底 `3.82:1 >= 3:1`） |
| `--p-color-zheshi-400` | `#D49B6A` | **浅赭石**（夜间预警文字与刻度色，乌金底 `7.18:1`） |
| `--p-color-huaqing-600` | `#35566B` | **花青 / 霁青**（日间引用链接/导读卡片/Flow 标记色，素绢底 `6.50:1`） |
| `--p-color-huaqing-400` | `#6B9AB8` | **浅花青**（夜间引用链接/导读/Flow 标记色，乌金底 `5.73:1`） |
| `--p-color-yanzhi-700` | `#9E2A2B` | **朱砂胭脂**（日间超限阻断/错误状态色，素绢底 `6.21:1`） |
| `--p-color-yanzhi-400` | `#DC6868` | **浅朱砂**（夜间超限阻断/错误状态色，乌金底 `5.14:1`） |

#### Layer 2: Semantic Tokens（瑞士国际主义网格与非线性动效语义层）
- **表面与网格**：
  - `--s-surface-canvas` / `--s-surface-sidebar` / `--s-surface-card`（100% 不透明哑光纸面，`--s-backdrop-blur: none`）
  - `--s-grid-hairline`: `1px solid var(--p-color-shahui-300)`（瑞士严格 `1px` 分栏轴线，圆角收敛为 `--s-radius-sharp: 2px` / `--s-radius-card: 4px`）
  - `--s-font-tabular`: `'JetBrains Mono', 'Cascadia Code', ui-monospace, monospace` + `font-variant-numeric: tabular-nums`（所有百分比、额度、倒计时、编号强制等宽对齐）
- **非线性彩色线条动效（Non-Linear Kinetic Line Tokens）**：
  - `--s-ease-kinetic`: `cubic-bezier(0.22, 1, 0.36, 1)`（快速起笔、长尾柔和减速的瑞士轴线延伸曲线）
  - `--s-ease-snap`: `cubic-bezier(0.34, 1.28, 0.64, 1)`（刻度指针与印章点击微过冲非线性回弹）
  - `--s-ease-sweep`: `cubic-bezier(0.65, 0, 0.35, 1)`（流式生成时顶部/底部的勃艮第红-花青双色游标扫线）
  - **实现铁律**：所有线条动效仅驱动合成层属性（`transform: scaleX(...)`、`transform: translate3d(...)`、SVG `stroke-dashoffset`、`opacity`），禁止动画期间修改 `width` / `height` / `top` / `left` 引发 Layout Reflow。

#### Layer 3: Component Tokens（组件级绑定）
- `--c-telemetry-bar-track`、`--c-telemetry-tick-ctx`（勃艮第红）、`--c-telemetry-tick-quota`（竹青/赭石）、`--c-telemetry-tick-flow`（花青）
- `--c-handoff-alert-line`（达阈值时非线性绘制展开的 `2px` 勃艮第红警示顶线）
- `--c-btn-trace-stroke`（悬停与聚焦时沿按钮四边非线性闭合描边的动态线条）
- `--c-stamp-pill-border` / `--c-stamp-pill-active-line`（瑞士印章快捷指令与媒体路由胶囊）

---

## 3. Commands & Runtime Execution Contract（标准可执行命令与运行时启动契约）

> **本机运行时契约**：本机全局 `PATH` 未暴露独立 `node`/`npm`，统一以 Antigravity 内置 Node 运行时 `%APPDATA%\Antigravity\bin\agy-node.cmd`（`v24.22.0`）驱动根目录零依赖调度器 `scripts/task.mjs`。后续 `hooks.json` 与 `mcp_config.json` 启动本地 Node 子进程时，统一显式调用 `agy-node.cmd`（禁止裸写 `"command": "node"` 或未带 `ELECTRON_RUN_AS_NODE=1` 直接拉起 `Antigravity.exe`）。

在 `D:\GitHub项目维护\极简传统色 agy suite` 根目录下统一执行：

```powershell
# 1. 运行全量基线验证（prism-swiss 28 项官方门禁 + personal-studio 单测 + sync-live 单测）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test

# 2. 单独运行 prism-swiss 28 项架构/安全/预算/多语种门禁或快捷方式只读干跑
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test:gates
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs shortcut:dry-run

# 3. 编译三层传统色 Token 并校验无硬编码与无毛玻璃残留（Task 3 落地）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/build-tokens.mjs --validate

# 4. 安全热同步干跑预览 / 原子应用 / 快照回滚（零杀进程、校验 config.json SHA-256 不变）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:dry-run
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:apply
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:rollback

# 5. 干跑预览 3 天周期插件分配矩阵与 IndexedDB 孤儿缓存瘦身清单（Phase 2 落地）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" packages/personal-studio/bin/allocator-cli.mjs --dry-run

# 6. 验证 Flow 积分纯无浏览器电报直读连通性（严禁调用 gflow credits user 触发有头 Chrome）
& "$env:APPDATA\Antigravity\bin\agy-node.cmd" -e "import('./packages/prism-swiss/src/daemon/flow-credits-rpc.mjs').then(async (m) => console.log(JSON.stringify(await m.createFlowCreditsController().refresh({ force: true }))))"
```

---

## 4. Project Structure（Monorepo 目录结构）

```text
D:\GitHub项目维护\极简传统色 agy suite\
├── assets/
│   ├── design-tokens.json          # 三层传统色 + 瑞士网格 + 非线性动效单一真相源
│   └── swiss-kinetic-lines.css     # 编译产物：三层变量与纯 GPU 彩色线条动效库
├── docs/
│   └── intent/
│       └── minimalist-traditional-agy-suite.md  # 已确认的 14 项设计意图文档
├── spec/
│   ├── capability-map.md           # 8 模块 DAG 能力拓扑与四期构建顺序
│   └── SPEC-v1.md                  # 本技术规格说明书
├── tasks/
│   ├── plan.md                     # 第一期实施规划（架构决策、依赖图、风险预案）
│   └── todo.md                     # 第一期垂直切片任务清单与验收检查点
├── scripts/
│   ├── build-tokens.mjs            # Token 编译与零毛玻璃/对比度门禁校验器
│   └── sync-live.mjs               # 双插件无损热同步与回滚脚本（绝不重启宿主）
└── packages/
    ├── prism-swiss/                # [Layer 1] 基于 obsidian-prism v1.0.9-beta.10 定制 (GPL-3.0)
    │   ├── LICENSE & NOTICE        # 完整保留上游 GPL-3.0 与第三方 MIT 归属
    │   ├── plugin.json             # name: "obsidian-prism" (原位升级替换，兼容已有配置)
    │   ├── style.css               # 瑞士纸本主题与传统色覆盖
    │   ├── src/
    │   │   ├── platform/shortcut-guard.cjs  # 扩展支持 Antigravity (代理).lnk 保参守护
    │   │   ├── runtime/swiss-kinetic.js     # 非线性彩色线条交互反馈运行时
    │   │   ├── runtime/swiss-safe-fallback.js # 宿主升级选择器失配安全降级
    │   │   └── daemon/flow-credits-rpc.mjs  # 缓存式调用 gflow credits 供状态栏展示
    │   └── vendor/
    │       ├── pulse-dashboard/    # Ch13 瑞士网格三源刻度条重构
    │       ├── context-guard/      # Ch24 半自动告警条 + 一键 Handoff->Compact 状态机
    │       └── prompt-enhancer/    # Ch23 双栏【优化提示词+背景导读】与 Gemini 键入口
    └── personal-studio/            # [Layer 2] 新建独立个人调度与桥接插件
        ├── plugin.json             # name: "personal-studio"
        ├── mcp_config.json         # 注册 personal-studio MCP Server 与 gflow-cli MCP
        ├── hooks.json              # SessionStart (续接检测) / Stop (交接落盘通知)
        ├── skills/
        │   ├── auto-handoff/SKILL.md       # 支持一键交接归档 + 可选踩坑沉淀至 lessons.md
        │   └── flow-media-router/SKILL.md  # 图/视频/PPT/音乐双入口路由与溯源归档规程
        ├── src/
        │   ├── mcp-server.mjs      # 暴露分配矩阵面板(ui://)、资产溯源匣(ui://)、Gemini 协同工具
        │   ├── allocator/          # 3 天周期 ~/.gemini/library 零拷贝分配与孤儿缓存扫描
        │   ├── gemini-bridge/      # Gemini.exe 分屏投递/回传 + 固定网页会话导读引擎
        │   └── media-vault/        # 生成产物归集与 .meta.json 索引服务
        └── tests/                  # Node 原生测试套件
```

---

## 5. Code Style & Boundary Contracts（代码风格与契约示例）

### 5.1 CSS 非线性彩色线条动效契约（零毛玻璃、纯 GPU 合成）
```css
/* 瑞士网格卡片与悬停非线性勃艮第红轴线追随（0 backdrop-filter, 0 layout thrashing） */
.swiss-grid-card {
  position: relative;
  background-color: var(--s-surface-card);
  color: var(--s-text-primary);
  border: var(--s-grid-hairline);
  border-radius: var(--s-radius-sharp);
  box-shadow: none;
}

.swiss-grid-card::after {
  content: "";
  position: absolute;
  inset: -1px -1px auto -1px;
  height: 2px;
  background-color: var(--c-accent-line, var(--p-color-burgundy-700));
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 280ms var(--s-ease-kinetic);
  will-change: transform;
  pointer-events: none;
}

.swiss-grid-card:is(:hover, :focus-within)::after {
  transform: scaleX(1);
}
```

### 5.2 L1 外部边界一次性校验契约（真实符号对齐：`shortcut-flags.cjs` & `swiss-safe-fallback.js`）
```javascript
// 1) shortcut-flags.cjs：精准接纳官方主程序 Antigravity.exe 与透传参数的代理启动器 AntigravityLauncher.exe，严格排除卸载器/工具进程
function isAntigravityShortcutTarget(targetPath) {
  const cleaned = String(targetPath || '').trim().replace(/^["']+|["']+$/g, '');
  if (!cleaned) return false;
  const norm = cleaned.replace(/\\/g, '/').toLowerCase();
  if (norm.includes('antigravity-tools') || norm.includes('antigravity_tools') || norm.includes('uninstall')) {
    return false;
  }
  const base = (norm.split('/').pop() || '').trim();
  return base === 'antigravity.exe' || base === 'antigravitylauncher.exe';
}

// 2) swiss-safe-fallback.js：作用域感知选择器降级判定（Home 页仅校验 shell critical，会话路由才追加校验 conversation critical，0 innerHTML）
// Global UMD: window.__agPrismSwissSafeFallback | Style ID: #ag-prism-swiss-safe-css | Root Attr: data-ag-swiss-safe-mode="1"
```

---

## 6. Testing Strategy（测试与验真策略）

1. **Token 与视觉静态门禁（`scripts/build-tokens.mjs --validate`）**：
   - 断言瑞士主题模式下 `backdrop-filter` / `-webkit-backdrop-filter` 有效引用数为 `0`；
   - 自动计算日间宣纸底（`#F7F4ED`）与松烟墨（`#1E1D1B`）、勃艮第红（`#7A2432`）及夜间玄墨底（`#141312`）与月白字（`#E8E3D9`）的 WCAG 2.2 对比度，正文 `>= 10:1`、强调文本与刻度 `>= 4.5:1`。
2. **`prism-swiss` 继承门禁（`npm run test:gates`）**：
   - 保持上游零外部依赖、L0->L4 单向依赖、模块 `< 800` 行、`Ch1 < 450 KB`、9 语种零漏译及安全红线全部通过，并新增 `shortcut-guard-proxy.test.mjs` 与 `handoff-compact-fsm.test.mjs`。
3. **`personal-studio` 单元与干跑集成测试**：
   - 使用临时沙箱目录模拟 `~/.gemini/config/projects/` 与 27 个插件，验证 3 天调度器生成的 `.agents/plugins.json` 准确无误且全局 `config.json` SHA-256 零变动；
   - 验证 `IndexedDB` 孤儿目录识别器**绝不误删**当前活跃端口或非临时端口目录。

---

## 7. Boundaries（三层行为边界）

- **Always（必须始终执行）**：
  - 所有颜色、圆角、缓动曲线必须走 `design-tokens.json` 派生的三层 CSS 变量；
  - 修改快捷方式、迁移插件目录或清理孤儿缓存前，必须先写入可逆快照清单（`backup-manifest.json`）以支持一键无损回滚；
  - 每次提交或热同步前运行门禁测试并校验 `~/.gemini/config/config.json` 的 SHA-256 未被篡改。
- **Ask First（必须先征求用户确认）**：
  - 推送代码到远端 GitHub 仓库、首次执行真实移动 `~/.gemini/config/plugins/` 下现有 25+ 个插件至 `~/.gemini/library/`、或物理删除 `IndexedDB` 孤儿缓存前，先展示干跑 diff 清单；
  - 引入任何新的第三方 npm 或 Python 依赖包前。
- **Never（绝对禁止）**：
  - 严禁触碰宿主 `app.asar`、`state.vscdb` 或运行中的 `conversation_summaries.db`；
  - 严禁在当前会话内通过终端命令终止或重启 `Antigravity.exe`；
  - 严禁在未经用户点击“交接并压缩”按钮的情况下自动向输入框抢发 `/compact`；
  - 严禁把 API Key、Cookie 或凭据写入 `HANDOFF.md`、`lessons.md` 或 `.meta.json`。

---

## 8. Success Criteria（V1 量化验收指标）

- [ ] **视觉与动效**：日/夜双模式切换呈现纯正哑光宣纸/玄墨瑞士网格，`0` 毛玻璃残留；悬停、点击、流式输出与告警展开均呈现 `>= 60/120fps` 丝滑非线性彩色线条动效。
- [ ] **韧性与快捷方式**：`Antigravity.lnk` 与 `Antigravity (代理).lnk` 均补齐 `--remote-debugging-port=0` 且原有代理参数 100% 原样保留；模拟选择器失效时自动降级纯 CSS 模式零报错。
- [ ] **三源状态栏与交接闭环**：状态栏同屏准确渲染 512K 上下文、5h/周额度及 `gflow` 积分；超阈值弹出勃艮第红线条条，点击“交接并压缩”一次完成旧版归档、`HANDOFF.md` 落盘（含可选 `lessons.md` 沉淀）与 `/compact` 自动派发；新开会话自动识别未完结 `HANDOFF.md` 弹出续接条；5h 额度 `<15min` 告警支持一键打包唤起 `Gemini.exe`。
- [ ] **插件治理与瘦身**：主会话 `<skills>` 彻底消除 `excluded due to context budget limits` 截断提示；5 个业务项目通过 `.agents/plugins.json` 按需共享挂载垂直插件且 `git status` 干净；孤儿 `IndexedDB` 端口目录可一键识别回收。
- [ ] **Gemini 与 Flow 创作闭环**：`Gemini.exe` 分屏自动填入与回传闭环可用；固定 Gemini 网页单会话稳定输出【优化提示词 + 背景导读】双栏卡片；图/视频/PPT/音乐创作具备双入口选择并自动归档至项目资产溯源匣。

---

## 9. Out of Scope (Deferred to V2)

- **跨设备云端同步配置与资产库**：V1 聚焦本机单设备零延迟体验，跨机同步留待 V2 按需评估私有 Git 同步。
- **移动端伴侣或远程 Web 控制台**：不在本机桌面工作流核心路径内。
- **自动多账号无感热切换登录态**：涉及宿主受保护鉴权存储边界，V1 采用安全的“额度预警 -> 一键生成 `HANDOFF.md` + 唤起 `Gemini.exe` / 提示人工切号续接”方案。
