# Phase 1 Task Breakdown: 极简传统色 agy suite

> 关联规格：`spec/SPEC-v1.md` ｜ 关联计划：`tasks/plan.md`
> 统一运行器：`& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs <target>`

---

## Task 1: 初始化双包 Monorepo 脚手架与无损热同步基座 [ACCEPTED]

**Description:** 在 `D:\GitHub项目维护\极简传统色 agy suite` 初始化 Git 仓库与工作区结构，将 `obsidian-prism` (`v1.0.9-beta.10`) 干净导入 `packages/prism-swiss`（保留完整 `GPL-3.0` 许可证与上游声明），创建 `packages/personal-studio` 插件骨架，并编写带备份快照与 `config.json` SHA-256 完整性校验的 `scripts/sync-live.mjs`（绝不杀宿主进程）。

**Acceptance criteria:**
- [x] `packages/prism-swiss` 与 `packages/personal-studio/plugin.json` 目录结构齐备，许可证归属完整保留（对齐上游 `6a8919d` / `1.0.9-beta.10`，移除内嵌 `.git` 并填充根仓 Git 索引；`personal-studio` 声明 `"license": "UNLICENSED"`）
- [x] `scripts/sync-live.mjs --dry-run` 输出待同步差异且零宿主进程中断（4 阶段预暂存 + 原子提交/回滚 + 根/悬空 symlink 拦截；`prism-swiss` 405/405 字节级 0-DIFF，7 个运行态路径受保护）
- [x] 41/41 测试全绿（28/28 官方门禁 + 3/3 `personal-studio` + 10/10 `sync-live` 故障注入单测）并通过主控会话独立实跑复核验收

**Verification:**
- [x] Tests pass: `agy-node scripts/task.mjs test` (41/41 PASS)
- [x] Dry-run succeeds: `agy-node scripts/task.mjs sync:dry-run`
- [x] Host integrity: `C:\Users\10769\.gemini\config\config.json` SHA-256 前后一致 (`86309cc46dca0b714d7fd6659c02d9884e5ac290084ac4977aea5ebf494d09ce`)

**Dependencies:** None

**Files touched (actual):**
- `package.json`, `.gitignore`, `.gitattributes`
- `scripts/sync-live.mjs`, `scripts/task.mjs`, `tests/sync-live.test.mjs`
- `packages/personal-studio/plugin.json`, `packages/personal-studio/package.json`, `packages/personal-studio/README.md`, `packages/personal-studio/tests/smoke.test.mjs`
- `packages/prism-swiss/` (`v1.0.9-beta.10` baseline + `test/gates/architecture-fitness.test.mjs` Law 6a fix)

**Estimated scope:** Medium (Completed & Accepted)

---

## Task 2a: 扩展快捷方式保参守护（兼容 `AntigravityLauncher.exe`、引号词法、GB18030 转码与二进制快照干跑） [ACCEPTED]

**Description:** 基于实机 `.lnk` 只读探针结论（`Desktop\Antigravity (代理).lnk` 目标为 `AppData\Local\antigravity-proxy\launcher\AntigravityLauncher.exe`），在 `shortcut-flags.cjs` 中扩展 `isAntigravityShortcutTarget` / `isAntigravityLinuxTarget` 接纳代理启动器 `antigravitylauncher.exe` / `antigravity-launcher(.sh)`（继续排除 `antigravity-tools`、`uninstall`、`crashpad`、`language_server`），并重构 `hasRemoteDebuggingPortSwitch` 复用引号感知线性词法扫描器以防引号内参数误判；在 `win-lnk.cjs` 中将 ANSI (`isUnicode === false`) 非 ASCII `StringData` 解码升级为 `TextDecoder('gb18030')` 防止中文描述在升格 Unicode 时乱码；在 `shortcut-guard.cjs` 与 `scripts/task.mjs` 中新增 `dryRun: true` 只读预览与写前原始 `.lnk` 二进制备份快照（`backup-manifest.json`）能力（顺带清理 `scripts/task.mjs` 中 `test:studio` 冗余 `args`）。所有修改的 `prism-swiss` 文件顶部补充 `NOTICE §1(c)` 修改日期与说明注释，严守 UTF-8 无 BOM 与 LF 换行（`Law 10`）。

**Acceptance criteria:**
- [x] `isAntigravityShortcutTarget` 同时精准匹配 `Antigravity.exe` 与 `AntigravityLauncher.exe`（排除 `antigravity-tools.exe` / `Uninstall Antigravity.exe`）；`hasRemoteDebuggingPortSwitch` / `appendCdpFlagToArguments` / `stripCdpFlagFromArguments` 对带空格与双引号的代理参数（如 `--proxy-server="socks5://127.0.0.1:7890"` 及引号内含 `--remote-debugging-port` 子串的 URL）词法判定 100% 准确且幂等
- [x] `win-lnk.cjs` 对含中文描述/工作目录的 Unicode `.lnk` 与 ANSI (GB18030) `.lnk` 改写参数再剥离后，中文字段零乱码、其余区块字节无损
- [x] `shortcut-guard.cjs` 支持 `{ dryRun: true }`（零磁盘写入返回计划补丁 diff）及 `{ backupDir }`（改写前保存原始 `.lnk` 二进制副本与含 SHA-256 的 `backup-manifest.json`，支持从二进制快照完整还原）；`agy-node scripts/task.mjs shortcut:dry-run` 可在实机只读输出 `Antigravity.lnk` 与 `Antigravity (代理).lnk` 的匹配及参数状态

**Verification:**
- [x] Unit tests pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/shortcut-guard-proxy.test.mjs packages/prism-swiss/test/win-lnk-shell-folders.test.mjs`（必测：① 双快捷方式 `Antigravity.lnk` + `AntigravityLauncher.exe` 共存匹配 ② 带空格/引号代理参数追加与卸载剥离幂等 ③ 引号值内嵌 `--remote-debugging-port` 字面量不误判 ④ 非目标 `.exe` 排除 ⑤ ANSI GB18030 中文 `.lnk` 升格往返零乱码 ⑥ `dryRun` 零写盘与 `backup-manifest.json` 二进制快照还原）
- [x] Official gates pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test` (53/53 PASS: 28/28 official gates + 12/12 `test:shortcut` + 3/3 `test:studio` + 10/10 `test:sync`；另用独立 `node.exe` 复核上游 `cdp-relaunch-helper.test.mjs` 11/11 PASS)
- [x] Live read-only check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs shortcut:dry-run` 确认本机桌面 `Antigravity.lnk`、`Antigravity (代理).lnk` 与开始菜单快捷方式 `3/3 matched: true` 且零写盘（双 `.lnk` 与宿主 `config.json` SHA-256 `1bc3348a46f37793ec4f8719a4e06cb052061997458c27a7b152f1a5bf572f09` 前后 100% 不变）

**Dependencies:** Task 1

**Files touched (actual):**
- `packages/prism-swiss/src/platform/shortcut-flags.cjs`
- `packages/prism-swiss/src/platform/win-lnk.cjs`
- `packages/prism-swiss/src/platform/shortcut-guard.cjs`
- `scripts/task.mjs`
- `packages/prism-swiss/test/shortcut-guard-proxy.test.mjs`

**Estimated scope:** Medium (5 files — Completed & Accepted)

---

## Task 2b: 落地宿主升级选择器失配安全降级运行时（`swiss-safe-fallback.js` 全链路接线与卸载） [ACCEPTED]

**Description:** 新建 UMD 浏览器运行时模块 `packages/prism-swiss/src/runtime/swiss-safe-fallback.js`（挂载全局 `window.__agPrismSwissSafeFallback`，`<= 240` 行 / `< 10 KB`，`0` `innerHTML`，UTF-8 无 BOM + LF）：
1. **单源契约与防误判分级**：内联对齐 `src/compat/host-selectors.cjs` 的 6 条 `tier: 'critical'` 选择器契约并按 `scope` 拆分为 `SHELL_CRITICAL_CONTRACTS`（`sidebarSplit`、`chatBackdropChain`、`mainContentBody`）与 `CONV_CRITICAL_CONTRACTS`（`modelSelectorTrigger`、`composerEditor`、`conversationView`）。Home 欢迎页（`.agy-home` / `[data-testid="home-greeting"]`）或非会话路由仅校验 3 条 `shell` 契约；仅当 URL 命中 `/c/<uuid>`（或 DOM 含 `[data-cascade-id]` 且非 Home 页）并经 `180ms` 水合稳定复核后，才校验 `conversation` 契约，彻底杜绝首页误降级。
2. **自包含传统色安全 CSS 降级与无异常停机**：一旦确认 `BROKEN_CRITICAL`，在 `<html>` 标记 `data-ag-swiss-safe-mode="1"` 与 `data-ag-swiss-safe-reason="<id>"`，通过 `createElement('style')` + `textContent` 注入 `#ag-prism-swiss-safe-css`（使用 `var(--s-surface-canvas, #F7F4ED)` / 夜间 `#141312`、松烟墨 `#1E1D1B` / 月白 `#E8E3D9`、勃艮第红 `#7A2432` / `#B24C5D` 等 `SPEC-v1.md §2.2` 锁定默认值及 `backdrop-filter: none !important` 覆盖语义根节点，不依赖 Task 3 先落地），并在 `try/catch` 中安全休眠易碎视觉浮层（`__agPrismHomeRippleHost`、`__agPrismConvAura`、`__agDualMascotRig`、`__agPrismRimCanvas`、`__agPrismHostEnhancer`）；若后续水合恢复正常则自动解除降级。
3. **编译与卸载全链路闭环**：在 `src/compiler/part-preprocess.cjs` 的 `RUNTIME_PARTS`（`ui-runtime.js` 之前）注册该文件；在 `ui-runtime.js` 增加 `<= 8` 行初始化挂载与 `destroy` 清理钩子（严守 `3125` 行棘轮与 `Ch1 < 450,000 B`）；在 `src/channels/teardown.cjs` 的 `REMOVE_EXPRESSION` 中补齐 `dispose()` 调用、全局符号删除、根属性移除与 `#ag-prism-swiss-safe-css` 节点清理（修改文件均附 `NOTICE §1(c)` 注释）。

**Acceptance criteria:**
- [x] `swiss-safe-fallback.js` 的 6 条关键选择器与 `src/compat/host-selectors.cjs` 单测动态比对 100% 一致；在模拟 Home 页（无输入框/对话流但 `shell` 锚点齐全）下 `degraded === false` 零误触
- [x] 在模拟 `shell` 关键锚点全层失配（或会话路由下 `conversation` 关键锚点水合后仍全层失配）时，自动挂载 `html[data-ag-swiss-safe-mode="1"]` 与 `#ag-prism-swiss-safe-css` 传统色安全样式、安全停用易碎浮层且零未捕获异常；DOM 锚点恢复或执行 `REMOVE_EXPRESSION` 卸载后 100% 干净还原
- [x] 全仓 28 项官方门禁（含 `Law 1` 分层、`Law 2` 行数棘轮、`Law 4` `Ch1 < 450,000 B`、`Law 6b` `0 innerHTML`、`Law 10` LF 编码、`Performance Fitness 6c` 打包同步覆盖）全部通过

**Verification:**
- [x] Unit tests pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/swiss-safe-fallback.test.mjs`（必测：① 与 `host-selectors.cjs` 单源一致性断言 ② Home 页仅 `shell` 存在时不误降级 ③ `shell` 失配触发日/夜传统色 CSS 降级与浮层安全停机 ④ 会话路由 `180ms` 水合防抖与恢复自动退回正常态 ⑤ `REMOVE_EXPRESSION` 卸载零残留）
- [x] Full suite & gates pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test` (58/58 PASS: 28/28 official gates + 12/12 `test:shortcut` + 5/5 `test:fallback` + 3/3 `test:studio` + 10/10 `test:sync`；`Ch1 auto = 435,612 / 450,000 B`，`ui-runtime.js = 2,537 / 3,125` lines)
- [x] Packaging & sync dry-run check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:dry-run` 确认 `src/runtime/swiss-safe-fallback.js` 已自动纳入受管同步清单（406 受管文件）且 `config.json` SHA-256 (`1bc3348a46f37793ec4f8719a4e06cb052061997458c27a7b152f1a5bf572f09`) 不变

**Dependencies:** Task 1

**Files touched (actual):**
- `packages/prism-swiss/src/runtime/swiss-safe-fallback.js`
- `packages/prism-swiss/src/compiler/part-preprocess.cjs`
- `packages/prism-swiss/ui-runtime.js`
- `packages/prism-swiss/src/channels/teardown.cjs`
- `packages/prism-swiss/test/swiss-safe-fallback.test.mjs`
- `scripts/task.mjs`

**Estimated scope:** Medium (6 files — Completed & Accepted)

---

## Checkpoint 1: Foundation & Host Resilience
- [x] `agy-node scripts/task.mjs test` 全绿（58/58 PASS：28 项官方门禁 + `shortcut-guard-proxy` + `swiss-safe-fallback` + `personal-studio` + `sync-live` 全部通过）
- [x] `agy-node scripts/task.mjs shortcut:dry-run`（`3/3 matched: true`，0 写盘）与 `agy-node scripts/task.mjs sync:dry-run` 只读预览输出核验无误，`config.json` SHA-256 (`1bc3348a46f37793ec4f8719a4e06cb052061997458c27a7b152f1a5bf572f09`) 零变动
- [x] 人工确认干跑 diff 后决定保持 dry-run 直接推进 Stage B（待 Phase 1 闭环后统一热同步）

---

## Task 3: 建立三层传统色瑞士网格 Design Tokens 与宣纸/玄墨/宋瓷哑光主题 [ACCEPTED]

**Description:** 依据 `design-system` 与 `taste-design` 规范，经主控批准采用 **方案 A（独立运行时样式模块注入，零改动 `style.css` 基线与 `Performance Fitness 8c` 180 KB 门禁阈值）**：新建单一真相源 `assets/design-tokens.json` 与零依赖编译器 `scripts/build-tokens.mjs`（支持 `--write` 与 `--validate`），编译输出纯 ASCII 离线参考表 `assets/swiss-tokens.css` 与 UMD 运行时模块 `packages/prism-swiss/src/runtime/swiss-tokens.js`（挂载 `<style id="ag-prism-swiss-tokens">`，`0 innerHTML`，全量规则加 `:not(#_)` `[1,x,1]` 特异性防线压过 Chromium `document.adoptedStyleSheets`，并接入 `part-preprocess.cjs`、`ui-runtime.js` 与 `teardown.cjs` 全链路卸载）：
1. **零跨语言 Schema 破坏映射（兼容实机已有 `config.json` 与 C#/Swift/Dock 83 键契约）**：不改动 `schema.cjs` / `config.example.json` 的 83 键结构与枚举默认值，亦零改动 `packages/prism-swiss/style.css` 原有 `798` 行基线（`darkChatActiveBytes = 183,600 / 184,320 B`、`201,468 B` 原样无损），在非 `host` 主题（`html[data-ag-cs-style]:not(#_):not([data-ag-cs-palette="host"])`）上完成三套传统色预设映射与 `swiss-safe-fallback.js` 6 个变量 100% 对齐：
   - **默认夜间（`:not([data-ag-cs-theme="light"])`）→ 玄墨夜卷**：玄墨主画布 `#141312`、乌金侧栏/卡片 `#1C1A18`、墨线 `1px` 网格线 `#2C2926`、月白主正文 `#E8E3D9`（`14.51:1` / `13.57:1`）、浅霁红文字强调 `#CE6A7B`（`4.93:1` AA）/ 霁红线条强调 `#B24C5D`（`3.61:1` / `3.37:1` WCAG 1.4.11）；`palette="warm"` 微调暖焦茶基底 `#161412`；
   - **默认日间（`[data-ag-cs-theme="light"]:not([data-ag-cs-light-preset="alabaster"])`，直接命中实机当前 `lightPreset="crystal"`）→ 宣纸典籍系**：宣纸鱼肚白 `#F7F4ED`、素绢侧栏 `#EFEAE0`、熟宣卡片 `#FAF8F3`、砂色 `1px` 分割线 `#D5CEC0`、松烟墨正文 `#1E1D1B`（`15.33:1` / `14.05:1`）、苍灰辅助字 `#5E584F`（`6.41:1` / `5.87:1`）、柔和勃艮第红主强调 `#7A2432`（`8.99:1` / `8.24:1`）；
   - **备选一键切换日间预设（`[data-ag-cs-theme="light"][data-ag-cs-light-preset="alabaster"]`）→ 宋瓷月白**：宋瓷天青白 `#EEF2F1`、影青素绢侧栏 `#E3E9E7`、汝白卡片 `#F6F9F8`、青灰 `1px` 分割线 `#C5D0CE`、黛墨正文 `#1A2024`（`14.58:1` / `13.38:1`）、苍青灰辅助字 `#4D595E`（`6.40:1` / `5.88:1`）、柔和勃艮第红 `#7A2432`（`8.75:1` / `8.03:1`）。
2. **彻底去毛玻璃、瑞士 `1px` 网格线与等宽数字排版**：在 `:not(#_):not([data-ag-cs-palette="host"])` 下对全部显式列举浮层/菜单/弹窗/玻璃卡片/底栏胶囊（含 `::before`/`::after`，`0` 通用 `*` 选择器、`0 blur(`）强制覆写 `backdrop-filter: none !important; -webkit-backdrop-filter: none !important;`，将浮层变量收口为 100% 不透明哑光语义表面并关闭高光阴影，在 `:not([data-ag-cs-corners="soft"])` 下收敛 `2px`/`4px` 圆角与 `1px` 分栏线，并对代码/表格/计数器/状态栏启用 `font-variant-numeric: tabular-nums !important`；仅在 `:is(:not([data-ag-cs-accent]),[data-ag-cs-accent="follow"])` 下绑定勃艮第红主强调，完整保留 `cobalt|iris|amber|mono` 显式强调色选择。
3. **全链路合规与预算守门**：
   - `swiss-tokens.js` 经受保护字面量拆解池化后由 `Ch1` Deflate+Base91 压缩打包，全 10 语种最大 `Ch1 = 440,157 / 450,000 B`（为 Task 4 保留 `9,843 B` 压缩余量），且暗色 `obsidian` 编译产物 `0` 处泄漏 `[data-ag-cs-theme="light"]`；
   - `style.css` 保持 `798` 行原样零改动（`darkChatActiveBytes = 183,600 / 184,320 B`），所有新增/修改文件 100% UTF-8 无 BOM + LF 换行、0 `innerHTML` 并附 `NOTICE §1(c)` 日期声明。

**Acceptance criteria:**
- [x] `agy-node scripts/build-tokens.mjs --validate` 校验通过：75 个三层 Token 引用闭环无悬空、编译幂等（重跑 `0` diff）、瑞士主题下激活态 `backdrop-filter` 为 `none` 且 `0 blur(`、133 组 WCAG 2.1 对比度全过（三套预设主正文 `13.38:1 ~ 15.87:1 >= 10:1`、全部语义/强调/状态文字 `4.93:1 ~ 9.33:1 >= 4.5:1`、全部线条 `3.37:1 ~ 9.33:1 >= 3.0:1`）
- [x] 默认日间（`lightPreset="crystal"`）映射宣纸典籍、默认夜间映射玄墨夜卷（`warm` 微调 `#161412`）、切换 `lightPreset="alabaster"` 映射宋瓷月白；全规则带 `:not(#_)` `[1,x,1]` 特异性防线压过 `adoptedStyleSheets`；保留 `palette="host"` 透传与显式 `cobalt|iris|amber|mono` 强调色不受污染
- [x] 全量门禁 `test:gates`（28/28）及既有样式/Schema 契约单测（`style-fixes.test.mjs`、`light-mode-surface-craft.test.mjs`、`channel-registry-and-schema.test.mjs`、`host-perf-accelerator.test.mjs`、`b10-6-cards-scroll-prism.test.mjs`、`css-compositor-zero-has.test.mjs`）100% 通过

**Verification:**
- [x] Token compiler & validator pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/build-tokens.mjs --validate` (`tokens=75 | wcag=133/pass | style.css=799 lines darkActive=183600/184320 B | Ch1 max=440157/450000 B | fallbackVars=6/6`)
- [x] Unit & upstream style regression tests pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/swiss-design-tokens.test.mjs packages/prism-swiss/test/style-fixes.test.mjs packages/prism-swiss/test/light-mode-surface-craft.test.mjs packages/prism-swiss/test/channel-registry-and-schema.test.mjs packages/prism-swiss/test/host-perf-accelerator.test.mjs packages/prism-swiss/test/b10-6-cards-scroll-prism.test.mjs packages/prism-swiss/test/css-compositor-zero-has.test.mjs`
- [x] Full Phase 1 suite & gates pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test` (63/63 PASS: 28/28 `test:gates` + `tokens:validate` PASS + 5/5 `test:tokens` + 12/12 `test:shortcut` + 5/5 `test:fallback` + 3/3 `test:studio` + 10/10 `test:sync`)
- [x] Dry-run & host integrity check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:dry-run` 确认 `src/runtime/swiss-tokens.js` 已自动纳入受管清单（407 受管文件，`style.css` 0-DIFF），宿主 `config.json` SHA-256 (`1bc3348a46f37793ec4f8719a4e06cb052061997458c27a7b152f1a5bf572f09`) 前后 100% 一致

**Dependencies:** Task 1, Task 2b (对齐 `swiss-safe-fallback.js` 6 个语义/原语/组件变量名)

**Files touched (actual - Solution A):**
- `assets/design-tokens.json`
- `assets/swiss-tokens.css`
- `scripts/build-tokens.mjs`
- `packages/prism-swiss/src/runtime/swiss-tokens.js`
- `packages/prism-swiss/src/compiler/part-preprocess.cjs`
- `packages/prism-swiss/ui-runtime.js`
- `packages/prism-swiss/src/channels/teardown.cjs`
- `packages/prism-swiss/test/swiss-design-tokens.test.mjs`
- `scripts/task.mjs`

**Estimated scope:** Medium (9 files — `style.css` 0-DIFF untouched baseline)

**Acceptance verdict:** PASS (0 Blocker / 0 Major; 63/63 Phase 1 套件 + 51/51 上游样式/Schema 回归 + `tokens:validate` + `sync:dry-run` 独立复跑全绿，`style.css` 0-DIFF，`config.json` SHA-256 零变动)

---

## Task 4: 实现纯 GPU 非线性彩色线条交互动效引擎并关停冗余光效循环 [ACCEPTED]

**Description:** 严格遵循 **方案 A 独立运行时架构**（保持 `packages/prism-swiss/style.css` 0-DIFF 基线 `798` 行与 `schema.cjs` 83 键零改动，且 `Ch1` 剩余压缩预算仅 `9,843 B`，当前 `440,157 / 450,000 B`）：新建纯 ASCII 离线参考样式表 `assets/swiss-kinetic-lines.css` 与紧凑型 UMD 运行时 `packages/prism-swiss/src/runtime/swiss-kinetic.js`（全局符号 `window.__agPrismSwissKinetic`，`<style id="ag-prism-swiss-kinetic">`，根节点属性 `data-ag-swiss-kinetic`，严格 `<= 220` 行 / `<= 9,216 B` 原始体积、`0 innerHTML`、`0` 空闲 `rAF`、`0 setInterval`），通过 `part-preprocess.cjs`、`ui-runtime.js` 与 `teardown.cjs` 完成全链路接线，用非线性彩色线条交互替代原版霓虹极光与水波纹循环：
1. **四大纯合成层非线性彩色线条交互（100% 消费 Task 3 `swiss-tokens.js` 变量，0 硬编码主题分支、`0` 字面量 `[data-ag-cs-theme="light"]`）**：
   - **面板/卡片网格轴线延伸**：对 `.swiss-grid-card`、`.surface-glass`、`.surface-composer-card`、`.agy-overlay`、`[data-testid="step-plan"]`、`[data-testid="changed-files-card-header"]`、`[data-testid="conversation-navigator-group-card"]`、`.ag-cs-quota-card` 以 `::after` 绘制 `2px` 顶轴线（`var(--c-accent-line, #7A2432)`），悬停/聚焦或挂载展开时仅驱动 `transform: scaleX(0) -> scaleX(1)`（`transform-origin: left center`），缓动 `var(--s-ease-kinetic, cubic-bezier(0.22, 1, 0.36, 1))`；
   - **按钮/输入框勃艮第红描边追随**：对 `[data-testid="agent-input-box"]`、`.surface-composer-card`、`[data-testid="model-selector-trigger"]`、`[data-testid="permissions-selector-trigger"]`、`[data-testid="input-send-button"]`、`[data-testid="send-button"]`、`.swiss-trace-btn`、`[data-swiss-trace]` 以 `::before` 伪元素驱动 `transform: scaleX(...)` + `opacity` 描边追随（`var(--c-btn-trace-stroke, var(--c-accent-line, #7A2432))`，缓动 `var(--s-ease-kinetic)`），严禁动画 `width`/`height`/`border-width`；
   - **流式输出双色游标扫线**：仅在 `html[data-ag-cs-style]:not(#_):not([data-ag-cs-palette="host"])[data-ag-swiss-kinetic="1"][data-ag-cs-stream-active="1"]:not([data-ag-cs-win-blur="1"]):not([data-ag-cs-doc-hidden="1"])` 激活态下，对 `[data-testid="conversation-view"]::before` 与 `.surface-composer-card::before` 绘制 `2px` 勃艮第红-花青双色扫线（`var(--c-accent-line)` + `var(--s-status-info-line)`），仅驱动 `transform: translate3d(...) scaleX(...)` 与 `opacity`（缓动 `var(--s-ease-sweep, cubic-bezier(0.65, 0, 0.35, 1))`）；流式结束、窗口失焦或标签页隐藏立即停帧，全程 `0` JS `rAF`；
   - **刻度/印章微过冲回弹与 SVG 描边钩子**：对 `.swiss-stamp-pill`、`.swiss-tick`、`[data-swiss-snap]`、`[data-testid="conversation-row-sidebar"]`、`[data-testid="thinking-collapsible-trigger"]`、`.ag-cs-code-fold-btn`、`.ag-cs-nav-outline-badge` 提供悬停/按压 `transform: translate3d(0, -1px, 0) scale(...)` 微过冲回弹（缓动 `var(--s-ease-snap, cubic-bezier(0.34, 1.28, 0.64, 1))`），并为 `.swiss-line-svg :is(path,line,rect)` 提供纯 `stroke-dashoffset` / `opacity` 过渡规则。
2. **零副作用关停冗余霓虹极光与水波纹循环（不改动 `conv-aura.js` / `home-ripple-host.js` / `prism-rim-canvas.js` 源码，确保上游 28 项门禁 100% 兼容）**：
   - 非 `host` 传统色主题下（`palette !== 'host'`），`swiss-kinetic.js` 暴露 `isSuppressingLegacyGlow() === true` 并触发 `onSuppress()` 卸载回调，同时在 `SWISS_KINETIC_CSS` 中对 `.ag-cs-ripple-layer` / `.ag-cs-ripple-host` / `.ag-cs-conv-aura-host` / `.ag-cs-conv-glow` / `.ag-cs-prism-rim-cv` / `.ag-cs-brand-glow` 施加 `display: none !important; opacity: 0 !important; pointer-events: none !important`；
   - `ui-runtime.js` 仅增 `<= 8` 行紧凑接线：新增 `isSwissGlowOff = () => Boolean(swissKineticCtl?.isSuppressingLegacyGlow?.())` 与 `syncSwissKinetic`，在 `rippleCtl`（`isAllowed`/`isGlowAllowed`/`isConvAllowed`）、`convAuraCtl`（`isHomeRippleEnabled`）与 `prismRimCtl`（`getAmbientIntensity: () => (isSwissGlowOff() ? 0 : getAmbientFloat())`）三处现有谓词短路拦截，从源头杜绝 WebGL / 2D Canvas 挂载与后台 `rAF`；切换至 `palette="host"` 时立即退让并恢复宿主透传。
3. **自动礼让护栏与零残留卸载**：
   - 当 `data-ag-cs-motion="off"`、`prefers-reduced-motion: reduce`（且未设 `data-ag-cs-ignore-rm="1"`）或 `data-ag-swiss-safe-mode="1"` 生效时，设置 `data-ag-swiss-kinetic="reduced"` 并关闭所有过渡/关键帧动画（同时保持瑞士主题下冗余霓虹光效关闭）；
   - 全规则统一使用 `:not(#_):not([data-ag-cs-palette="host"])` `[1,x,1]` 特异性防线，`0 :has(`、`0 blur(`、`0` 重排属性动画；`teardown.cjs` `REMOVE_EXPRESSION` 完整清理 `__agPrismSwissKinetic`、`#ag-prism-swiss-kinetic` 与 `data-ag-swiss-kinetic`。

**Acceptance criteria:**
- [x] `assets/swiss-kinetic-lines.css` 与 `SWISS_KINETIC_CSS` 100% 纯 ASCII、UTF-8 无 BOM + LF、压缩态内容等价，含 `:not(#_)` 特异性防线、`0 :has(`、`0 blur(`、`0` 字面量 `[data-ag-cs-theme="light"]`、`0` 重排几何属性动画（`width`/`height`/`top`/`left`/`right`/`bottom`/`margin`/`padding`/`border-width`）
- [x] 四大线条动效完整消费 `--s-ease-kinetic` / `--s-ease-snap` / `--s-ease-sweep` 与 `--c-accent-line` / `--c-btn-trace-stroke` / `--s-status-info-line`；空闲态 `requestAnimationFrame` 与 `setInterval` 调用计数严格为 `0`（`getDebugState().activeRafCount === 0`）
- [x] 非 `host` 主题下 `Ch1` 挂载后 `hasRipple === false`、`hasConvAura === false`、`data-ag-swiss-kinetic="1"`；切换 `motion="off"` / `prefers-reduced-motion` / `safe-mode="1"` 降为 `"reduced"`；切换 `palette="host"` 自动退让；`REMOVE_EXPRESSION` 卸载零残留
- [x] `swiss-kinetic.js` 严格 `<= 220` 行 / `<= 9,216 B` / `0 innerHTML` + `NOTICE §1(c)`；`style.css` 保持 0-DIFF（`798` 行）；全 10 语种 `Ch1 < 450,000 B` 且 `tokens:validate` 与 `test:gates` (28/28) 100% 通过

**Verification:**
- [x] Unit & budget tests pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/swiss-kinetic-budget.test.mjs`（6 组必测：CSS 纯合成层静态审计 + 0-rAF 空闲休眠 + 状态切换/流式/礼让/host 退让 + Ch1 集成与冗余光效关停及 `< 450,000 B` 预算 + `REMOVE_EXPRESSION` 零残留 + 卫生/体积/0-DIFF 守门）
- [x] Token & dark-leak validation pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/build-tokens.mjs --validate`
- [x] Full Phase 1 suite & gates pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test`（含新增 `test:kinetic` 任务与 `test:gates` 28/28）
- [x] Dry-run & host integrity check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs shortcut:dry-run` 与 `sync:dry-run` 确认 `src/runtime/swiss-kinetic.js` 自动纳入受管清单、`style.css` 0-DIFF、宿主 `config.json` SHA-256 (`1bc3348a46f37793ec4f8719a4e06cb052061997458c27a7b152f1a5bf572f09`) 零变动；另用只读脚本验证 Workbench `/api/prism-inject.js` 编译链路正常包含 `__agPrismSwissKinetic`

**Dependencies:** Task 3 (`assets/design-tokens.json` & `swiss-tokens.js` 已交付全部 `--s-ease-*` / `--c-*` / `--s-*` 变量)

**Files touched (actual - 7 files, zero drift to Task 5 / 6 / 7):**
- `assets/swiss-kinetic-lines.css` (144 lines, pure ASCII, 0 reflow properties)
- `packages/prism-swiss/src/runtime/swiss-kinetic.js` (39 lines, 9,075 / 9,216 B, 0 `innerHTML`, 0 `rAF`, 0 `setInterval`)
- `packages/prism-swiss/src/compiler/part-preprocess.cjs`
- `packages/prism-swiss/ui-runtime.js` (2,549 / 3,125 lines, 157,120 / 163,840 B)
- `packages/prism-swiss/src/channels/teardown.cjs`
- `packages/prism-swiss/test/swiss-kinetic-budget.test.mjs` (626 lines, 6 test groups)
- `scripts/task.mjs`

**Estimated scope:** Medium (7 files — `style.css` & `schema.cjs` 0-DIFF untouched, Completed & Accepted)

**Acceptance verdict:** PASS (`0 Critical / 0 Required`; 主控独立实跑 `69/69` Phase 1 套件 + `22/22` 上游样式/性能回归全绿，`Ch1 auto = 444,203 / 450,000 B`，`sync:dry-run` 408 受管文件且 `style.css` / `schema.cjs` 0-DIFF，宿主 `config.json` SHA-256 `1bc3348a46f37793ec4f8719a4e06cb052061997458c27a7b152f1a5bf572f09` 零变动)

---

## Checkpoint 2: Swiss Visual & Kinetic Motion
- [x] Token 零毛玻璃门禁、对比度门禁（133/133 WCAG pairs）与 `Ch1` 体积门禁（`444,203 / 450,000 B`）全绿
- [x] 宣纸/玄墨/宋瓷三套传统色预设与非线性彩色线条交互动效（含 Workbench `/api/prism-inject.js` 编译链路与冗余光效短路关停）验收通过

---

## Task 5: 重构 `Ch13` 为瑞士网格三源刻度状态栏并接入 Flow 积分直读 [ACCEPTED]

**Description:** 基于实机一手环境核查结论（`D:\视频\.venv\Scripts\python.exe` 为 `gflow-cli` 运行环境；`gflow` 默认 `settings.headless = false`、当前 `profiles = []` 且系统开启本地代理 `http://127.0.0.1:7890`，直接调用 `gflow credits user` 会在未登录或代理状态下回退 `FlowApiClient` 弹出有头 Chrome 窗口），构建 **100% 零浏览器/零弹窗** 的守护进程 Flow 积分缓存模块，并将 `Ch13` (`telemetry`) 在瑞士传统色主题下重构为 **512K 上下文 + 5h/周额度 + Google Flow 积分** 三源瑞士网格刻度状态栏（严守 `pulse-vial-bridge.js < 36,864 B`、`capsule-skin.js <= 40,960 B`、`inline-fallback.js <= 59,912 B`、`Ch13 <= 147,456 B` 及上游既有遥测单测 100% 零回归）：
1. **零弹窗守护进程直读缓存（`packages/prism-swiss/src/daemon/flow-credits-rpc.mjs`）**：
   - `.mjs` 扩展名严守 `Law 1` (`src/daemon/`) 与零第三方 npm 依赖（仅用 `node:child_process`、`node:fs`、`node:path`）；子进程调用采用 `spawn(pythonPath, ['-'], { windowsHide: true })` 通过 `stdin` 喂入只读 Python 脚本（避免 `-e`/`--eval` 触碰 `Law 7c` AV 红线），支持 `opts.runner` 注入以便离线确定性单测；
   - 运行时路径解析优先级：`opts.pythonPath` / `process.env.GFLOW_PYTHON_PATH` -> `D:\视频\.venv\Scripts\python.exe` -> `D:\视频\gflow-cli\.venv\Scripts\python.exe` -> 系统 `python.exe`（挂载 `D:\视频\gflow-cli\src`）；路径缺失时零子进程直接返回缓存态 `{ ok: false, status: 'missing', reason: 'gflow_not_found', credits: null, sku: null, profile: null, authenticated: false, fetchedAt }`；
   - **严禁导入或实例化 `FlowApiClient` / `playwright`**：Python 只读探针先检查 `profile_store.list_profiles()` 与默认 profile 的 `cookies_present`，无 Cookie 时 `< 300ms` 直接返回 `{ ok: false, status: 'unauthenticated', reason: 'no_profile_cookies', profile, authenticated: false, credits: null, sku: null }`；有 Cookie 时优先调用 `await flow_wire.read_credits(profile_dir, settings=settings)`；若因本机系统代理触发 `WireFallbackReason.PROXY_CONFIGURED`，则在同脚本内使用只读 `httpx.AsyncClient(follow_redirects=False, trust_env=True, proxy=settings.browser_proxy or None, timeout=httpx.Timeout(4.0, connect=2.2), cookies=CookieJar(policy=DefaultCookiePolicy(allowed_domains=[])))` 走 `flow_wire.shell_tokens` + `flow_wire.build_rpc_request("nzlxg", ...)` + `CreditsInfo.from_nzlxg(...)` 完成纯电报直读（不落盘任何 Set-Cookie、不跟随重定向、绝不输出 Cookie / `at` Token / 邮箱等敏感字段）；
   - **5 分钟 (`300,000 ms`) TTL 缓存 + 单飞去重 + `5,000 ms` 硬超时强杀 + `0ms` 非阻塞快照读取**：提供同步 `getSnapshot({ allowBackgroundRefresh = true })`（首次冷态立即返回 `{ ok: false, status: 'warming', credits: null, ... }` 并后台异步触发单飞 `refresh()`，绝不阻塞 `METRICS_BINDING` 的高频上下文/TPS 轮询）与异步 `await refresh({ force })`（供 `input.flowRefresh === true` 与单测调用）。
2. **复用 `METRICS_BINDING` 零新增 CDP 绑定与增量指纹联动（`rpc-dispatcher.mjs` + `metrics-delta.mjs`）**：
   - `handleMetricsBinding` 在 `result` 上附加 `flowCredits`（`parsed?.input?.flowRefresh === true` 时 `await refresh({ force: true })`，常规轮询走 `0ms` `getSnapshot({ allowBackgroundRefresh: result?.connection !== 'disabled' })`），无需改动 `session-registry.mjs`；
   - `computeMetricsSnapshotSig` 将 `fc: snap.flowCredits ? [snap.flowCredits.status ?? '', snap.flowCredits.credits ?? null, snap.flowCredits.sku ?? '', snap.flowCredits.reason ?? ''] : null` 纳入 SHA-256 核心指纹，确保后台 `warming -> ok / unauthenticated / unavailable` 完成后下一次增量轮询自动打破 `{ unchanged: true }` 推送至前端。
3. **瑞士网格三源刻度状态栏与零常驻水体 Canvas 默认态（`capsule-skin.js` + `inline-fallback.js` + `pulse-vial-bridge.js` + `ui-runtime.js`）**：
   - **零回归默认模式切换**：`ui-runtime.js` `ensurePulseBridge` 传入 `defaultMode: isSwissGlowOff() ? 'bar' : 'vial'`，同时 `pulse-vial-bridge.js` 在无 `localStorage['agCs.pulseVialMode.v1']` 显式覆写且 `html[data-ag-swiss-kinetic]` 激活（且 `palette !== 'host'`）时默认 `J = 'bar'`（`vialMounted === false`、`0` 水体 Canvas 挂载与 `rAF` 循环）；而在未挂载 `Ch1` 的独立单测沙箱（如 `pulse-vial-bridge.test.mjs`）及 `palette="host"` 下保持原有 `'vial'` 默认行为 100% 零回归；
   - **三源同屏与哑光瑞士网格视觉**：`capsule-skin.js#syncHostSkin` 在非 `host` 瑞士主题下同步 `:host([data-pv-swiss="1"])`，于 Shadow DOM 内全面覆写为 `100%` 不透明宣纸（`#FAF8F3`/`#D5CEC0`/`#1E1D1B`）、宋瓷（`#F6F9F8`/`#C5D0CE`/`#1A2024`）、玄墨（`#1C1A18`/`#2C2926`/`#E8E3D9`）哑光卡片与芯片（`backdrop-filter: none !important`、`box-shadow: none !important`、`1px` 细线边框、`2px/4px` 克制圆角、`tabular-nums` 等宽数字），并将 `#context-ring` 在瑞士模式下渲染为 `1px` 边框勃艮第红水平刻度条；
   - **三源传统色刻度芯片与悬浮详情**：在 `createFallbackDom` / `paintFallbackDom` / `inline-fallback.js` 新增第三源芯片 `button.chip[data-card="flow"]`（含 `#flow-credits` 与花青刻度标）及 `#context-card` 明细行 `<dd id="context-flow-credits">`，完整补齐 `FB_ROWS` 9 语种词条（非 CJK 语种 `0` 中文字符）；三源分别消费勃艮第红（`--c-telemetry-tick-ctx`：`#7A2432` / `#B24C5D` & `#CE6A7B`）、竹青/赭石/朱砂（`--c-telemetry-tick-quota`：`#3A6B4C` / `#73A886`，低额预警 `#9A5B25`/`#D69358` 与 `#9E2A2B`/`#E06C6D`）与花青（`--c-telemetry-tick-flow`：`#2B547E` / `#759EC9`）；当 `flowCredits` 未登录/代理受限/超时时优雅显示静态 `Flow —` 与详情卡片静态状态文案（绝不弹窗）；在非瑞士模式且快照未携带 `flowCredits` 字段时保持 `flC.hidden = true` 以兼容全部既有遥测单测。

**Acceptance criteria:**
- [x] 瑞士传统色主题（`palette !== 'host'`）下挂载 `Ch1 + Ch13` 后，状态栏与详情卡片默认以瑞士网格刻度条渲染（`mode === 'bar'`、`vialMounted === false`、`0` 常驻水体 Canvas `rAF` 循环、`:host([data-pv-swiss="1"])` 生效、`0` `backdrop-filter` / `blur(`）；独立调用 `mountPulseVialBridge` 的上游既有单测 100% 保持通过
- [x] 状态栏 `.bar` 与 `#context-card` 同屏以 `tabular-nums` + 勃艮第红/竹青/赭石/花青细线刻度准确呈现 **512K 上下文占比、5h/周额度及 Flow 剩余积分**；未登录、无 profile、代理隔离或 `5s` 超时场景下 `0` 浏览器启动、`0` 弹窗，优雅降级为静态 `Flow —` 及对应静态状态提示
- [x] `flow-credits-rpc.mjs` 具备 `300,000 ms` (5 分钟) `ok` TTL 缓存、短负缓存（`30s` 错误 / `60s` 缺失防投毒）、`reset()` `epoch` 竞态防线、单飞去重、`5,000 ms` 超时强杀（同步销毁子进程 stdio）与 `0ms` 非阻塞 `getSnapshot()`，且输出不含任何 Cookie、`at` Token 或邮箱；`metrics-delta.mjs` 指纹包含 `flowCredits` 状态变化
- [x] 严格满足全部体积与架构门禁：`pulse-vial-bridge.js = 35,849 / 36,864 B`、`capsule-skin.js = 40,912 / 40,960 B`、`inline-fallback.js = 58,120 / 59,912 B`、`rpc-dispatcher.mjs = 40,930 / 40,960 B`、`Ch13 = 141,627 / 147,456 B`、`Ch1 = 444,236 / 450,000 B`、`0 innerHTML`、UTF-8 无 BOM + LF、`NOTICE §1(c)` 声明齐全，`style.css` 与 `schema.cjs` 保持 0-DIFF

**Verification:**
- [x] Unit & Swiss Ch13 integration tests pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/flow-credits-rpc.test.mjs`（6/6 PASS，含 Orbit R1 闭环回归测试）
- [x] Upstream telemetry regression suite pass: 7 套上游遥测套件（`pulse-vial-bridge`、`w5-telemetry-switch`、`telemetry-*`、`vial-core`）**87/87 PASS**
- [x] Full Phase 1 suite & gates pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test`（**75/75 PASS**：28/28 官方门禁 + `tokens:validate` + `5` tokens + `6` kinetic + `6` telemetry + `12` shortcut + `5` fallback + `3` studio + `10` sync）
- [x] Live zero-browser probe, Orbit dual-engine audit & dry-run check: 本机实跑 `refresh({ force: true })` `1,053 ms` 返回 `unauthenticated (no_profile_cookies)`（`0` Chrome 启动）；**Orbit（Gemini Web `Neon 高`）两轮闭环审查 `VERDICT: APPROVE`（`P0=0 / P1=0 / P2=0`）**；`sync:dry-run` 纳管 409 文件，宿主 `config.json` SHA-256 前后一致

**Dependencies:** Task 4

**Files touched (actual - 10 files, zero drift to Task 6 / 7):**
- `packages/prism-swiss/src/daemon/flow-credits-rpc.mjs` (new, 17,237 B)
- `packages/prism-swiss/src/daemon/rpc-dispatcher.mjs` (40,930 / 40,960 B — frozen for Task 6)
- `packages/prism-swiss/src/daemon/metrics-delta.mjs` (6,571 B)
- `packages/prism-swiss/vendor/pulse-dashboard/capsule-skin.js` (40,912 / 40,960 B — frozen for Task 6)
- `packages/prism-swiss/vendor/pulse-dashboard/inline-fallback.js` (58,120 / 59,912 B)
- `packages/prism-swiss/vendor/pulse-dashboard/telemetry-speed-card.js` (13,001 B — Orbit P1-1 `"flow"` in `METRIC_KEYS`)
- `packages/prism-swiss/pulse-vial-bridge.js` (35,849 / 36,864 B)
- `packages/prism-swiss/ui-runtime.js` (157,187 / 163,840 B)
- `packages/prism-swiss/test/flow-credits-rpc.test.mjs` (new, 6 test groups)
- `scripts/task.mjs`

**Estimated scope:** Medium (10 files — `style.css` & `schema.cjs` 0-DIFF untouched, Completed & Accepted)

**Acceptance verdict:** PASS（Orbit Round 2 `VERDICT: APPROVE` `P0=0/P1=0/P2=0` + 主控独立实跑 `75/75` Phase 1 套件 + `87/87` 上游遥测套件全绿）

---

## Task 6 [ACCEPTED]: 落地半自动告警条与一键 `Handoff -> Lessons -> /compact` 串联状态机

**Description:** 基于 **Orbit（Gemini Web `Neon 高`）预演排雷结论**与实测体积红线（`rpc-dispatcher.mjs` 仅余 `30 B`、`context-guard-client.js` 仅余 `1,721 B`、`Ch24` 压缩余量 `7,960 B`），采用 **零改动 `rpc-dispatcher.mjs` + 独立守护模块 + 独立同级 Ch24 模块** 架构落地半自动交接压缩闭环（`0` 新增 CDP 绑定、`0` 回归上游 `context-guard.test.mjs`、`style.css` & `schema.cjs` 0-DIFF）：
1. **交接与踩坑沉淀技能（`packages/personal-studio/skills/auto-handoff/SKILL.md`）**：
   - 定义一键交接规程：更新 `<workspace>/HANDOFF.md`（结构化 `# Task Handoff` + `## Completed` / `## Key Decisions & Gotchas` / `## Next Steps (Start Here)` / `## Verification`，控制在 `<= 80` 行），当携带 `saveLessons` 标记时将本轮可复用避坑规则精炼追加至 `<workspace>/.agents/rules/lessons.md`；强制零密钥脱敏检查清单（绝不落盘 API Key / Cookie / Token / JWT / 私有凭据）。
2. **守护进程工作区归档与双门禁校验模块（`packages/prism-swiss/src/daemon/handoff-fsm-rpc.mjs` + `repo-update-coordinator.mjs` 路由，**0 B 改动 `rpc-dispatcher.mjs`**）**：
   - `.mjs` 扩展名严守 `Law 1`（0 第三方 npm 依赖，`284` 行 / `14,815 B`），在 `repo-update-coordinator.mjs#executeRepoAction` 新增路由接管既有 `REPO_BINDING`（`__agPrismRepoBridge`）下发的两个命名空间动作：
     - `action: 'handoff.prepareArchive'`：受控工作区允许列表校验、逐级 `fs.lstatSync`（拒绝 symlink）+ `realpathSync` 边界防穿越、`flag: 'wx'` 同秒碰撞递增（`-01`/`-02`）原子归档旧 `HANDOFF.md` 至 `.agents/handoffs/`；
     - `action: 'handoff.pollStatus'`：四重防误判门禁（`mtimeMs >= baseline.mtimeMs` 同刻写入兼容 + `sha256 !== baseline.sha256` + `size >= 120 B` 含 `# ` / `## ` 结构 + 连续两次 `>= 500 ms` 写入静默期一致）+ 仅扫描变更文件的密钥正则阻断（精准匹配 `SNlM0e` 赋值/JSON 形式且忽略 `[REDACTED]` 与文档提及）。
3. **瑞士 `2px` 勃艮第红半自动告警条与显式 FSM（`vendor/context-guard/context-guard-handoff.js` + `channel-specs.cjs` / `builders-ch23-ch24.cjs` / `context-guard-i18n.js` / `context-guard-client.js` 微挂钩）**：
   - 瑞士主题下达阈值仅呈现 `2px` 勃艮第红线条告警条（含 `[data-ag-cs-theme="dark"]` 暗色兜底），零自动抢发；支持“交接并压缩”、“仅交接”、“沉淀踩坑 (`lessons.md`)”开关、“稍后 / 忽略”与运行中“取消”；
   - 严格顺序双门禁状态机（先 `WAITING_HANDOFF_WRITE` 再 `WAITING_IDLE_SETTLE`，含空草稿守卫、SPA `cascadeId` 切换调用 `onScopeChange()`、降回阈值或 `threshold='off'` 自动清理 `ALERT_SHOWN`），非瑞士模式下上游 `context-guard.test.mjs` **14/14 零回归**。

**Acceptance criteria:**
- [x] 瑞士主题下上下文达阈值仅渲染 `2px` 勃艮第红线条告警条，不点击按钮永不写入输入框或发送任何指令；“稍后 / 忽略”、降回阈值与切会话安全关闭当前提醒；非瑞士模式下上游 `context-guard.test.mjs` 14/14 全绿
- [x] 点击“交接并压缩”后依次完成：① 受控工作区 `flag: 'wx'` 碰撞安全归档旧 `HANDOFF.md` 至 `.agents/handoffs/`（拦截路径穿越与 symlink）② 空草稿守卫注入交接指令（支持可选 `lessons.md` 开关）③ 顺序双门禁（`mtimeMs` + `sha256` + 结构校验 + `>=500ms` 写入静默期 + 零密钥泄露，随后 `!isStreaming` 连续稳定 `1.5s`）④ 安全派发 `/compact`；点击“仅交接”在交接落盘后结束不发 `/compact`
- [x] 输入框非空、切换会话 `cascadeId`/`navEpoch`、检测到密钥告警、点击“取消”或超时均能立即中止状态机并清理全部定时器，零残留
- [x] 全量门禁与体积红线通过：`rpc-dispatcher.mjs = 40,930 / 40,960 B`（`0 B` 增量）、`capsule-skin.js = 40,912 / 40,960 B`（`0 B` 增量）、`context-guard-client.js = 40,021 / 40,960 B`、`context-guard-handoff.js = 12,269 / 12,288 B`、`Ch24 = 61,653 / 65,536 B`、`0 innerHTML`、9 语种非 CJK `0` 汉字、`Law 1~13` 全绿，`style.css` & `schema.cjs` 0-DIFF

**Verification:**
- [x] Unit & FSM tests pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/handoff-compact-fsm.test.mjs`（**10/10 PASS**，含 Orbit R3 闭环回归测试 `#10`）
- [x] Upstream Context Guard regression pass: `packages/prism-swiss` 目录下 `test/context-guard.test.mjs` **14/14 PASS**
- [x] Full Phase 1 suite & gates pass: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test`（**85/85 PASS**：28/28 官方门禁 + `tokens:validate` + 5 tokens + 6 kinetic + 6 telemetry + 10 handoff + 12 shortcut + 5 fallback + 3 studio + 10 sync）
- [x] Orbit dual-engine audit & host integrity check: **Orbit（Gemini Web `Neon 高`）Round 3→4 闭环复审 `VERDICT: APPROVE`（`P0=0 / P1=0 / P2=0`，`TASK_7_READY: YES`）**；宿主 `config.json` SHA-256 零变动（`4284aec7873380b79cd765a735a36374fe46f8db4ed7cefcda873ffe36b8b6cc`）

**Dependencies:** Task 5

**Files touched (actual - 10 files, 0 B delta on `rpc-dispatcher.mjs` & `capsule-skin.js`):**
- `packages/personal-studio/skills/auto-handoff/SKILL.md` (new, 2,384 B)
- `packages/prism-swiss/src/daemon/handoff-fsm-rpc.mjs` (new, 14,815 B)
- `packages/prism-swiss/src/daemon/repo-update-coordinator.mjs` (30,940 B)
- `packages/prism-swiss/vendor/context-guard/context-guard-handoff.js` (new, 12,269 B)
- `packages/prism-swiss/vendor/context-guard/context-guard-client.js` (40,021 B)
- `packages/prism-swiss/vendor/context-guard/context-guard-i18n.js` (7,420 B)
- `packages/prism-swiss/src/channels/channel-specs.cjs`
- `packages/prism-swiss/src/channels/builders-ch23-ch24.cjs`
- `packages/prism-swiss/test/handoff-compact-fsm.test.mjs` (new, 10 test groups)
- `scripts/task.mjs`

**Estimated scope:** Medium-Large (10 files — Completed & Accepted)

**Acceptance verdict:** PASS（Orbit Round 4 `VERDICT: APPROVE` `P0=0/P1=0/P2=0` + 主控独立实跑 `85/85` Phase 1 套件 + `14/14` 上游 Context Guard 套件全绿）

---

## Task 7 [ACCEPTED]: 接入新会话 `HANDOFF.md` 自动续接横幅与 5h 额度 `<15min` 跨端逃生链

**Description:** 基于 **Orbit（Gemini Web `Neon 高`）Round 3/4 预演排雷结论**与实机一手核验（官方 `hooks.md` `SessionStart` `protojson` 契约、本机 `C:\Users\10769\AppData\Local\Google\Gemini\Gemini.exe` 真实路径、`context-guard-client.js` 仅余 `939 B`、`Ch24` 压缩余量 `3,883 B`），采用 **0 B 改动冻结文件（`rpc-dispatcher.mjs` / `capsule-skin.js` / `style.css` / `schema.cjs`）** 的双包垂直切片完成 Phase 1 最终闭环，并经独立代码与安全审计子代理闭合全部 `5 P1 + 4 P2` 硬化项：
1. **官方 `SessionStart` 交接检测钩子（`packages/personal-studio/hooks.json` + `packages/personal-studio/src/hooks/session-handoff-detect.mjs`）**：
   - `hooks.json` 严格遵循 Antigravity 官方 `hooks.md` 规范，通过 `"\"%APPDATA%\\Antigravity\\bin\\agy-node.cmd\" src/hooks/session-handoff-detect.mjs"` 调用；
   - `session-handoff-detect.mjs` 零第三方依赖，`250 ms` stdin EOF 保护，拒绝混合斜杠 UNC（`/^[\\/]{2}/`）与相对路径、逐级 `lstatSync` 拒绝符号链接、`O_NOFOLLOW` + `fstatSync` 防 TOCTOU + `16 KB` 上限读、支持中英文标题/目标/下一步摘要提取、完整脱敏凭据（含 JSON `"api_key":` 与截断 PEM 私钥），严格输出 camelCase `protojson` `injectSteps[].systemMessage`（未命中/异常 fail-open `{}`，退出码 `0`，核心逻辑 `< 80 ms`）。
2. **守护侧跨端逃生动作与 `lessons.md` 同刻补齐（`packages/prism-swiss/src/daemon/handoff-fsm-rpc.mjs` + `repo-update-coordinator.mjs`，**0 B 改动 `rpc-dispatcher.mjs`**）**：
   - `lessons.md` 变更判定放宽为 NTFS 同刻兼容（`lSnap.mtimeMs >= lBaseMt && lSnap.sha256 !== lBaseSha`），且在 `!hSnap.exists` 早退路径亦执行 `lessons.md` 密钥扫描；
   - 新增 `handoff.launchGeminiEscape`：仅从 `%LOCALAPPDATA%\Google\Gemini\Gemini.exe` 解析（测试仅走构造函数 `opts.geminiExePath` DI，绝不读 `rawInput` 路径），**全祖先链逐级 `lstatSync` 拒绝任意目录/文件符号链接** + `realpathSync` 校验后以 `spawn(exe, [], { detached: true, stdio: 'ignore', windowsHide: false }).unref()` 启动（`0` shell / `0` PowerShell / `0` Law 7c）；修正 `null`/`""` 额度避免误转 `0%`，补齐 JSON `"api_key":` / 全 Cookie 组 / 截断 PEM 脱敏。
3. **5h 额度线性耗尽预测引擎与赭石/勃艮第红跨端逃生条（`context-guard-handoff.js` + `context-guard-client.js` 微挂钩 + `context-guard-i18n.js`）**：
   - `context-guard-client.js` 增量仅 `+184 B`（`40,205 / 40,960 B`），透传 `snap.quota5h` 并在 `evaluateNow` 驱动 `onQuotaSample`（即使 `compactThreshold === 'off'` 亦生效）；
   - `context-guard-handoff.js` 内置抗噪预测（重置跳升/`resetAt`/跨模型组 `groupId` 清空、`resetAt <= 15m` 临近重置静默、IEEE-754 `+1e-9` 精确 `3%`/`5%` 边界、应急 `<=5%` 直通、`15m`/下个 `5%` 休眠）、赭石/勃艮第红 `2px` 双色顶线、三层剪贴板降级、零额度防死锁直通、中止保留逃生条、失败清空过期 `lastBrief` 与 `dryCheck` 期间忽略防竞态；`context-guard-i18n.js` 采用紧凑打包表补齐 9 语种逃生文案（非 CJK `0` 汉字），严守 `Ch24 = 65,525 / 65,536 B`。

**Acceptance criteria:**
- [x] `packages/personal-studio/hooks.json` 配置 `SessionStart` 通过 `"\"%APPDATA%\\Antigravity\\bin\\agy-node.cmd\" src/hooks/session-handoff-detect.mjs"` 在 Windows `cmd /c` 实测冷启动通过，脚本逻辑 `< 80 ms`；命中 `<= 72h` 且 `>= 60 B` 未完结 `HANDOFF.md` 输出严格合法 camelCase `protojson`（脱敏且兼容中英文摘要），未命中/超期/symlink/UNC/异常 stdin 输出严格 `{}` 且退出码 `0`
- [x] 5h 额度耗尽预测准确屏蔽重置跳升、跨组切换、`resetAt <= 15m` 临近重置误报与 `< 3 min` / `< 3%` 瞬时尖峰（含 IEEE-754 边界修复）；预测 `< 15 min` 或应急 `remaining <= 5%` 时呈现 `2px` 赭石/勃艮第红双色逃生条（即使 `compactThreshold === 'off'` 亦生效），忽略后静默 `15 min` 或下个 `5%` 降幅
- [x] `handoff.launchGeminiEscape` 严格限定 `%LOCALAPPDATA%\Google\Gemini\Gemini.exe` 白名单与全祖先链 `lstatSync` 非符号链接校验（零 `shell`/PowerShell/`rawInput` 路径注入），支持 `handoffFresh || remaining <= 0.02` 直通逃生、过期交接先 `handoff_only` 再逃生、次按钮直接唤起、剪贴板 API + `execCommand` + 手动复制按钮三层兜底、中止保留逃生条与 `dryCheck` 忽略防竞态
- [x] 全部体积与安全门禁全绿：`rpc-dispatcher.mjs`（`40,930 B`）/ `capsule-skin.js`（`40,912 B`）/ `style.css`（`201,468 B`）/ `schema.cjs`（`26,954 B`）**0-DIFF 零字节改动**，`context-guard-client.js = 40,205 / 40,960 B`、`Ch24 = 65,525 / 65,536 B`、`0 innerHTML`、`0 Law 7c` AV 红线、9 语种非 CJK `0` 汉字、上游 `context-guard.test.mjs` **14/14 零回归**、`scripts/task.mjs test` 全量通过、`sync:dry-run` 纳入 `hooks.json` 与 `src/hooks/session-handoff-detect.mjs` 且宿主 `config.json` SHA-256 前后一致

**Verification:**
- [x] Hook contract & Windows `cmd /c` smoke test pass: `scripts/task.mjs test:hook`（**5/5 PASS**，含实机 `cmd /c` `%APPDATA%` 展开与审计硬化测试 `#5`）
- [x] Quota forecaster & Gemini escape tests pass: `scripts/task.mjs test:escape`（**6/6 PASS**，含审计硬化测试 `#6`）
- [x] Upstream & Task 6 regression pass: `test/context-guard.test.mjs`（**14/14 PASS**）与 `test/handoff-compact-fsm.test.mjs`（**10/10 PASS**，含 `lessons.md` 同刻写入验证）
- [x] Full Phase 1 suite & dry-run check: `scripts/task.mjs test`（**101/101 执行全绿 / 96 项独立用例**：28/28 官方门禁 + `tokens:validate` + 5 tokens + 6 kinetic + 6 telemetry + 10 handoff + 6 escape + 5 hook + 12 shortcut + 5 fallback + 8 studio + 10 sync）+ `scripts/task.mjs sync:dry-run`（`prism-swiss` 23 差异 + `personal-studio` 6 新增，保持 `dry-run` 未动宿主）

**Dependencies:** Task 6 (`[ACCEPTED]`)

**Files touched (actual - 11 files, 0 B delta on frozen files):**
- `packages/personal-studio/hooks.json` (new, 235 B)
- `packages/personal-studio/src/hooks/session-handoff-detect.mjs` (new, 9,469 B)
- `packages/personal-studio/tests/session-handoff-hook.test.mjs` (new, 5 test groups)
- `packages/prism-swiss/src/daemon/handoff-fsm-rpc.mjs` (21,129 / 24,576 B)
- `packages/prism-swiss/src/daemon/repo-update-coordinator.mjs` (31,037 B)
- `packages/prism-swiss/vendor/context-guard/context-guard-handoff.js` (17,814 / 20,480 B)
- `packages/prism-swiss/vendor/context-guard/context-guard-client.js` (40,205 / 40,960 B, +184 B)
- `packages/prism-swiss/vendor/context-guard/context-guard-i18n.js` (6,546 B)
- `packages/prism-swiss/test/handoff-compact-fsm.test.mjs` (10 test groups)
- `packages/prism-swiss/test/quota-escape-relay.test.mjs` (new, 6 test groups)
- `scripts/task.mjs`

**Estimated scope:** Medium-Large (11 files — Phase 1 final vertical slice, Completed & Accepted)

**Acceptance verdict:** PASS（独立代码与安全审计 5 P1 + 4 P2 全部闭合并补齐回归测试 + 全量 `101/101` Phase 1 套件 + `14/14` 上游 Context Guard 套件 + `sync:dry-run` 全绿）

---

## Checkpoint 3: Phase 1 Complete [PASSED]
- [x] `agy-node scripts/task.mjs test` 全量门禁与双包单元测试全部通过
- [x] 执行 `agy-node scripts/task.mjs sync:apply` 完成无损热同步，`config.json` SHA-256 零篡改（快照 `.backups/20261216-185715-655`）
- [x] 实机验收已安装 `obsidian-prism` 守护自动热注入、`personal-studio` `SessionStart` 钩子实机冒烟及快捷方式 `shortcut:dry-run` 3/3 匹配通过

---

## Phase 2 [ACCEPTED]: 3 天周期插件零拷贝分配、孤儿缓存瘦身与项目瑞士印章
- [x] `packages/personal-studio/src/allocator/project-classifier.mjs`：解析 `~/.gemini/config/projects/*.json`（拦截 UNC/远程 `file://host`），分类 5 大项目画像并支持用户锁定覆盖
- [x] `packages/personal-studio/src/allocator/library-allocator.mjs`：保留 7 个核心插件在全局、按 3 天周期将垂直插件零拷贝归入 `~/.gemini/library/plugins/` 并生成官方 `.agents/plugins.json`（保留用户已有顶层字段与 entries、全祖先链/悬空符号链接拦截、写前快照与一键回滚、`config.json` SHA-256 校验）
- [x] `packages/personal-studio/src/allocator/cache-hygiene.mjs`：扫描 `IndexedDB` 环回孤儿目录（实机检出 80 个、可安全回收 73 个 / 8.7 MB，保护活跃端口与 24h 内活跃目录，隔离区可逆还原）
- [x] `packages/personal-studio/src/stamps/project-stamps.mjs` & `packages/personal-studio/ui/allocator-matrix.html` & `bin/allocator-cli.mjs`：项目自适应 4 枚传统色瑞士印章、瑞士分配矩阵 MCP App (`ui://`) 与零依赖 CLI

## Phase 3 [ACCEPTED]: GitHub 开源额度统一接入、Gemini.exe 分屏桥与固定单会话导读
- [x] `packages/personal-studio/src/quota-bridge/open-source-quota-bridge.mjs` & `docs/OPEN_SOURCE_INTEGRATIONS.md`：直接对接验证过的 GitHub 开源生态（`ffroliva/gflow-cli` MIT、`n2ns/antigravity-panel` Apache-2.0 `GetUserStatus`/`RetrieveUserQuotaSummary` & `availableFlowCredits` 规范、`elviscjn-cjn/antigravity-context-viewer` MIT、`RMvdesi/obsidian-prism` GPL-3.0、`yuhuan-dev/antigravity-usage-monitor` GPL-3.0）
- [x] `packages/personal-studio/src/gemini-bridge/desktop-bridge.mjs`：`%LOCALAPPDATA%\Google\Gemini\Gemini.exe` 全祖先链符号链接校验、半自动 `cua-driver` 左右分屏投递计划与回传历史脱敏记录
- [x] `packages/personal-studio/src/gemini-bridge/web-prompt-guide.mjs`：严格 `https://gemini.google.com/` 固定单会话复用、脱敏输出【优化提示词 + 背景概念导读】双栏瑞士卡片

## Phase 4 [ACCEPTED]: Google Flow 四类媒体路由、.meta.json 资产溯源匣、双 MCP 挂载与 Ch23 瑞士协同条
- [x] `packages/personal-studio/src/media-vault/media-router.mjs` & `skills/flow-media-router/SKILL.md`：图片/视频/PPT/音乐四类媒体默认“每次询问”双入口路由 + `gflow` `--no-spend`/`maxCredits` 积分防呆门禁
- [x] `packages/personal-studio/src/media-vault/asset-vault.mjs` & `ui/asset-vault.html`：受控工作区 `.meta.json` 资产溯源匣（白名单 ID、递归参数脱敏、SHA-256、无 Shell 拼接 `argv`、一键复用/超分/图生视频）与瑞士网格 MCP App
- [x] `packages/personal-studio/src/mcp-server.mjs` & `bin/run-mcp.cmd` & `mcp_config.json`：零依赖 JSON-RPC 2.0 stdio MCP Server（8 工具 + 2 `ui://` 资源）并列挂载 `personal-studio` 与开源 `ffroliva/gflow-cli` (`gflow mcp run`)
- [x] `packages/prism-swiss/vendor/prompt-enhancer/swiss-studio-bar.js` & `src/daemon/personal-studio-bridge-rpc.mjs`：`Ch23` 瑞士协同条（`Ch23 = 54,868 / 65,536 B`，上游 `Ch23/Ch24` 27/27 零回归，冻结文件 0-DIFF）
- [x] **V1 最终审计与全量热同步**：独立代码与安全审计子代理闭合 `3 P0 + 8 P1 + 8 P2` 后签收 **`VERDICT: APPROVE`（`P0=0/P1=0/P2=0`）**；全量套件 `114/114 PASS` + 上游 `27/27 PASS`；已完成终版 `sync:apply`（快照 `.backups/20261216-192240-026`）并通过实机已安装 MCP / Hook 冒烟验收
