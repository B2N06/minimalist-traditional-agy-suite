# Implementation Plan: 极简传统色 agy suite — Phase 1（底座、瑞士传统色视觉与无损交接闭环）

Source spec: `spec/SPEC-v1.md` (Modules: `shortcut-compat-guard`, `swiss-tokens-ui`, `swiss-telemetry-bar`, `handoff-compact-relay`)
Task list target: `tasks/todo.md`

---

## 1. Overview

第一期聚焦套件的日常高频核心底座与体验闭环：在 `D:\GitHub项目维护\极简传统色 agy suite` 建立双包 Monorepo 与零杀进程热同步基座（**Task 1 已验收通过**），随后分两条正交切片补齐宿主韧性护栏——**Task 2a** 扩展快捷方式守护兼容代理启动器 `AntigravityLauncher.exe`、引号感知词法、GB18030 ANSI `.lnk` 无损转码与二进制备份干跑；**Task 2b** 建立自包含传统色兜底变量的 `swiss-safe-fallback.js` 运行时（严格区分 `shell` 与 `conversation` 作用域防 Home 页误触发，打通 `Ch1` 编译与 `REMOVE_EXPRESSION` 卸载全链路）；在此基础上推进 **Task 3~7** 完成三层传统色瑞士网格、纯 GPU 非线性彩色线条动效、三源刻度状态栏及半自动一键 `Handoff -> Lessons -> /compact` 与跨端逃生链。

---

## 2. Architecture Decisions

1. **双包物理隔离、`agy-node` 统一调度与许可证合规**：
   - `packages/prism-swiss` 原位承接 `obsidian-prism` (`v1.0.9-beta.10`, `GPL-3.0-only`)，修改上游文件时按 `NOTICE §1(c)` 标注变更说明与日期；`packages/personal-studio` 独立声明 `"license": "UNLICENSED"`；
   - 鉴于本机无全局 `node`/`npm`，全仓脚本、测试及后续 `hooks.json` / `mcp_config.json` 统一通过 `agy-node` (`process.execPath`) 与 `scripts/task.mjs` 驱动。
2. **快捷方式守护真因修复与二进制可逆快照（Task 2a）**：
   - 实机只读探针已证实：`Desktop\Antigravity (代理).lnk` 的 `TargetPath` 为 `C:\Users\10769\AppData\Local\antigravity-proxy\launcher\AntigravityLauncher.exe`（该 C# 启动器通过 `psi.Arguments = string.Join(" ", args)` 将快捷方式参数原样透传给 `Antigravity.exe`），此前因 `isAntigravityShortcutTarget` 仅精确匹配 `antigravity.exe` 而漏检；
   - `hasRemoteDebuggingPortSwitch` 复用线性引号状态机消除带引号参数误判；`win-lnk.cjs` 对非 ASCII 的 ANSI (`isUnicode === false`) `StringData` 采用 `TextDecoder('gb18030')` 解码，杜绝升格 Unicode 时中文乱码；`shortcut-guard.cjs` 原生支持 `dryRun: true` 与写前 `.lnk` 原始字节快照（`backup-manifest.json`）。
3. **自包含作用域感知选择器安全降级（Task 2b，彻底解耦 Task 3 依赖）**：
   - `src/runtime/swiss-safe-fallback.js` 内置 `SPEC-v1.md §2.2` 已锁定的 12 个核心传统色 Hex 作为 CSS 变量回退默认值（`var(--s-surface-canvas, #F7F4ED)` 等），既可在 Task 3 落地前独立工作，又能在 Task 3 落地后自动消费语义层变量；
   - **防误判铁律**：`host-selectors.cjs` 的 6 个 `critical` 契约中，3 个为 `scope: 'shell'`（`sidebarSplit`、`chatBackdropChain`、`mainContentBody`），3 个为 `scope: 'conversation'`（`modelSelectorTrigger`、`composerEditor`、`conversationView`）。Home 欢迎页与纯设置视图仅校验 `shell` 级契约；仅当处于活跃会话路由（`/c/<uuid>` 或存在 `[data-cascade-id]` 且非 `.agy-home`）并经 `180ms` 水合稳定复核后，才将 `conversation` 级全层失配判为 `BROKEN_CRITICAL`；
   - 全链路接入 `src/compiler/part-preprocess.cjs` (`RUNTIME_PARTS`)、`ui-runtime.js`（增量 `<= 8` 行，严守 `3125` 行棘轮与 `Ch1 < 450,000 B`）及 `src/channels/teardown.cjs` (`REMOVE_EXPRESSION`)，全程 `0` `innerHTML`。
4. **彻底去毛玻璃、纯合成层非线性线条动效与显式交接状态机（Task 3~7）**：
   - 瑞士主题下全局禁用 `backdrop-filter` 与常驻液态物理循环，线条动效仅驱动 `transform` / `opacity` / `stroke-dashoffset`；
   - `Handoff -> /compact` 采用显式有限状态机，必须经用户点击确认并同时满足 `HANDOFF.md` `mtime` 更新与 `!isStreaming` 稳定 `1.5s` 双门禁后才派发 `/compact`。

---

## 3. Dependency Graph & Parallelization

```text
[DONE] Task 1: 双包脚手架与零杀进程热同步基座 (41/41 绿灯验收通过)
         ├──► [DONE] Task 2a: 代理启动器快捷方式保参守护 + GB18030 转码 + 二进制快照干跑 (53/53 绿灯验收通过)
         ├──► [DONE] Task 2b: 作用域感知选择器安全降级运行时 (swiss-safe-fallback 全链路接线, 58/58 绿灯验收通过)
         └──► [DONE] Task 3: 三层传统色瑞士网格 Tokens 编译与独立运行时 swiss-tokens.js 注入 (方案 A，style.css 0-DIFF，63/63 绿灯验收通过)
                └──► [DONE] Task 4: 非线性彩色线条动效引擎（轴线/描边/流式扫线/刻度回弹，swiss-kinetic 7 文件，69/69 绿灯验收通过）
                       └──► [DONE] Task 5: 瑞士网格三源刻度状态栏（上下文 + 5h/周额度 + Flow 无浏览器直读积分，Orbit 2 轮 APPROVE，75/75 + 87/87 绿灯通过）
                              └──► [DONE] Task 6: 半自动 2px 勃艮第红告警条 + 一键 Handoff -> Lessons -> /compact 顺序双门禁状态机（Orbit R4 APPROVE，85/85 + 14/14 全绿）
                                     └──► [DONE] Task 7: SessionStart <80ms protojson 续接横幅 + 5h 额度 <15min 抗噪预测与跨端唤起 Gemini.exe 逃生链（11 文件，5 P1 + 4 P2 审计闭合，101/101 + 14/14 全绿）
```

- **文件级正交可并行性**：
  - `Task 2a` 仅触碰 `src/platform/{shortcut-flags,win-lnk,shortcut-guard}.cjs`、`scripts/task.mjs` 与 `test/shortcut-guard-proxy.test.mjs`；
  - `Task 2b` 仅触碰 `src/runtime/swiss-safe-fallback.js`、`src/compiler/part-preprocess.cjs`、`ui-runtime.js`、`src/channels/teardown.cjs` 与 `test/swiss-safe-fallback.test.mjs`；
  - `Task 3` 采用方案 A 触碰 `assets/design-tokens.json`、`assets/swiss-tokens.css`、`scripts/build-tokens.mjs`、`packages/prism-swiss/src/runtime/swiss-tokens.js`、`part-preprocess.cjs`、`ui-runtime.js`、`teardown.cjs`、`swiss-design-tokens.test.mjs` 与 `scripts/task.mjs` 共 9 文件（`style.css` 与 83 键 `CONFIG_SCHEMA` 0-DIFF 未改，直接复用 `obsidian`/`warm` + `crystal` [宣纸默认] / `alabaster` [宋瓷备选] 槽位）；
  - `Task 4` 严格限定 `assets/swiss-kinetic-lines.css`、`src/runtime/swiss-kinetic.js`、`src/compiler/part-preprocess.cjs`、`ui-runtime.js`、`src/channels/teardown.cjs`、`test/swiss-kinetic-budget.test.mjs` 与 `scripts/task.mjs` 共 7 文件（实测 `Ch1 auto = 444,203 / 450,000 B`，余量 `5,797 B`）；
  - `Task 5` 已验收闭环（10 文件，`Ch13 = 141,627 / 147,456 B`，`pulse-vial-bridge.js = 35,849 / 36,864 B`，`rpc-dispatcher.mjs = 40,930 / 40,960 B`、`capsule-skin.js = 40,912 / 40,960 B` 均冻结）；
  - `Task 6` 已验收闭环（10 文件，Orbit Round 4 `VERDICT: APPROVE`，`85/85` + `14/14` 全绿，`Ch24 = 61,653 / 65,536 B`，`context-guard-client.js = 40,021 / 40,960 B`，`rpc-dispatcher.mjs` & `capsule-skin.js` 保持 `0-DIFF`）；
  - `Task 7` 已验收闭环（11 文件，独立代码与安全审计 5 P1 + 4 P2 全部闭合，`101/101` Phase 1 套件 + `14/14` 上游 `context-guard.test.mjs` + `sync:dry-run` 全绿，`Ch24 = 65,525 / 65,536 B`，`context-guard-client.js = 40,205 / 40,960 B`，冻结文件 0-DIFF）；
  - 各切片文件边界清晰可控，按序推进验收。

---

## 4. Ordered Task Index & Checkpoints

完整验收细则记录于 `tasks/todo.md`：

### Stage A: Foundation & Host Resilience
- [x] **Task 1**: 初始化双包 Monorepo 脚手架与无损热同步脚本 (`scripts/sync-live.mjs`) — **已验收通过 (41/41 PASS)**
- [x] **Task 2a**: 扩展快捷方式保参守护（兼容 `AntigravityLauncher.exe`、引号感知词法、GB18030 转码与二进制快照干跑） — **已验收通过 (53/53 PASS)**
- [x] **Task 2b**: 落地宿主升级选择器失配安全降级运行时（`swiss-safe-fallback.js` 全链路编译接线与卸载） — **已验收通过 (58/58 PASS)**
- **Checkpoint 1**: 上游 28 项门禁 + `shortcut-guard-proxy` + `swiss-safe-fallback` 单测全绿（58/58 PASS），`shortcut:dry-run` 与 `sync:dry-run` 预览确认无误（待用户确认继续 Stage B 或先同步 Stage A）

### Stage B: Swiss Traditional-Color Visuals & Non-Linear Line Motion
- [x] **Task 3**: 建立三层传统色瑞士网格 Design Tokens 与宣纸/玄墨/宋瓷哑光主题 — **已验收通过 (63/63 PASS，方案 A 零改动 `style.css`)**
- [x] **Task 4**: 实现纯 GPU 非线性彩色线条交互动效引擎并关停冗余光效循环 — **已验收通过 (69/69 PASS + 22/22 上游回归 PASS，`Ch1 auto = 444,203 B`)**
- **Checkpoint 2 [PASSED]**: 静态扫描 `0` 毛玻璃残留、133/133 WCAG 对比度达标、Workbench `/api/prism-inject.js` 与 `0-rAF` 动效预算门禁全绿

### Stage C: Three-Source Telemetry & Lossless Handoff-Compact Loop
- [x] **Task 5**: 重构 `Ch13` 为瑞士网格三源刻度状态栏并接入 `D:\视频\.venv\Scripts\python.exe` 纯 `flow_wire` 零弹窗积分直读缓存 — **已验收通过 (Orbit Round 2 `VERDICT: APPROVE`，`75/75` + `87/87` PASS)**
- [x] **Task 6**: 落地 `2px` 勃艮第红半自动告警条与一键 `Handoff -> Lessons -> /compact` 顺序双门禁状态机 — **已验收通过 (Orbit Round 4 `VERDICT: APPROVE`，`85/85` + `14/14` PASS)**
- [x] **Task 7**: 接入 `SessionStart` `<80ms` `protojson` 未完结交接续接横幅与 5h 额度 `<15min` 抗噪预测 + 唤起 `Gemini.exe` 跨端逃生链 — **已验收通过（独立审计 5 P1 + 4 P2 全闭合，`101/101` + `14/14` PASS）**
- **Checkpoint 3 (Phase 1 Ready for `sync:apply`)**: 全量门禁与双包单测全绿、`sync:dry-run` 确认 29 项精确变更（`prism-swiss` 23 + `personal-studio` 6），待用户确认执行 `sync:apply` 热同步与实机核验后切入 Phase 2

---

## 5. Risks and Mitigations

| 风险点 | 影响等级 | 缓解与兜底策略 |
| :--- | :--- | :--- |
| Home 欢迎页因尚未挂载对话输入框触发误降级 | High | `swiss-safe-fallback.js` 严格按 `host-selectors.cjs` 的 `scope` 分级：非会话路由仅核验 3 个 `shell` 级关键锚点，会话路由加 `180ms` 水合延迟复核 |
| 新增 `Ch1` 安全降级模块触碰 `ui-runtime.js` 行数棘轮或 `450 KB` 预算 | Medium | `ui-runtime.js` 当前余量 `596` 行、`Ch1` 余量 `19.8 KB`；降级逻辑封装于独立 `swiss-safe-fallback.js`（控制在 `<= 220` 行 / `< 8 KB`），`ui-runtime.js` 仅加 `<= 8` 行挂载/销毁钩子 |
| 代理快捷方式或中文描述 ANSI `.lnk` 改写损坏或不可逆 | Medium | 修复 `win-lnk.cjs` `gb18030` 解码，写前校验回读字节一致性，并在 `shortcut-guard.cjs` 提供 `dryRun` 与原始 `.lnk` 二进制备份快照 |
| `style.css` 行数/分桶/ASCII 门禁与实机已有 `config.json` 预设碰撞 | High | 已按方案 A 落地：零改动 `style.css`（保持 `798` 行 / `183,600 B` 基线）与 `schema.cjs` 83 键，由 `build-tokens.mjs` 生成独立 UMD 运行时 `src/runtime/swiss-tokens.js` 注入 `#ag-prism-swiss-tokens`，既完整映射 `crystal` [宣纸] / `alabaster` [宋瓷] / 玄墨，又保暗色 `Ch1` 编译产物 `0` 浅色泄漏 |
| `Ch1` 剩余体积余量仅 `9,843 B`（`440,157 / 450,000 B`）且需关停霓虹/水波纹循环而不破坏上游 28 项门禁 | High | `swiss-kinetic.js` 严控 `<= 220` 行 / `<= 9,216 B` 原始体积（压缩增量 `<= 4 KB`），全消费 Task 3 变量零主题分支，通过 `ui-runtime.js` 3 处谓词短路关停 `rippleCtl`/`convAuraCtl`/`prismRimCtl` 且零改动其源码，确保 `Performance Fitness` 与 `Ch1 < 450 KB` 全绿 |
| `gflow-cli` 默认 `headless=false` 且实机无全局 `uv` / 开启本地代理 `127.0.0.1:7890`，调用 `gflow credits user` 会弹出有头 Chrome 或挂起 | High | `flow-credits-rpc.mjs` 直接定位 `D:\视频\.venv\Scripts\python.exe` 通过 `stdin` 跑纯无浏览器 `flow_wire` / `httpx` 只读探针（严禁触碰 `FlowApiClient`/`playwright`），无 profile cookie 时 `<300ms` 秒回 `unauthenticated`，加 `300,000 ms` TTL、`5s` 强杀超时与 `0ms` 非阻塞 `getSnapshot()` + `metrics-delta.mjs` 指纹推送 |
| `Ch13` 多文件体积棘轮极紧（`pulse-vial-bridge.js` 余量 `2,150 B`、`inline-fallback.js` 余量 `2,261 B`）且上游单测断言独立挂载默认 `'vial'` | High | 已落地闭环：`ui-runtime.js` 按 `isSwissGlowOff()` 传 `defaultMode: 'bar'`，结合 `html[data-ag-swiss-kinetic]` 实现瑞士会话零水体 Canvas 循环，且 7 套上游遥测单测 `87/87` 100% 兼容 |
| `rpc-dispatcher.mjs`（仅余 `30 B`）与 `context-guard-client.js`（仅余 `1,721 B`）贴近 `Law 2` `40,960 B` 硬上限，且自动交接存在路径穿越、预启动空窗误触发与密钥泄露风险 | High | 经 Orbit 预演锁定：复用既有 `REPO_BINDING` → `repo-update-coordinator.mjs#executeRepoAction` 路由至新建 `handoff-fsm-rpc.mjs`（`0 B` 改 `rpc-dispatcher.mjs`），新建同级 `context-guard-handoff.js`；强制受控工作区 `lstat`/`realpath` 防穿越、`flag:'wx'` 原子归档、四重 `pollStatus` 写入静默、密钥扫描与严格顺序双门禁 |

| `SessionStart` Hook `protojson` 契约失配、5h 耗尽率瞬时尖峰/临近重置误报与 `Gemini.exe` 路径注入/剪贴板失效 | High | 经 Orbit R3/R4 预演锁定：`hooks.json` 使用 `"%APPDATA%\Antigravity\bin\agy-node.cmd"` 相对脚本路径、严格 camelCase `injectSteps[].systemMessage` 与 fail-open `{}`；5h 预测按重置跳升清空、抑制 `resetAt <= 15m`、要求 `>=3` 样本 `>=3m` & `>=3%` 降幅（仅 `<=5%` 应急直通）；`Gemini.exe` 仅允许 `%LOCALAPPDATA%\Google\Gemini\Gemini.exe` + `lstatSync` 脱离启动（0 shell），剪贴板三层降级并支持零额度直通绕过 |

---

## 6. Open Questions

- 当前无未决设计缺口。**Phase 1 全部 8 个切片（Task 1 / 2a / 2b / 3 / 4 / 5 / 6 / 7）均已验收通过（`101/101` 全量门禁 + `14/14` 上游回归 + `sync:dry-run` 全绿）**，已抵达 **Checkpoint 3**，待用户确认执行 `scripts/task.mjs sync:apply` 热同步（或直接进入 Phase 2 规划）。
