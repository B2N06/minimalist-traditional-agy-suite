# Task Handoff [ACTIVE-CLEAN]

- **Updated**: 2026-12-29
- **Status**: Up to date (v1.1.3 base + Ch32 `swissSuite` + Items 1–8 completed & 2-round audited)
- **Workspace**: `D:\GitHub项目维护\极简传统色 agy suite`
- **Remote**: `https://github.com/B2N06/minimalist-traditional-agy-suite.git` (`main`)

## Completed Milestones
- **Dual-Package Architecture**: `packages/prism-swiss` (GPL-3.0-only, based on `RMvdesi/obsidian-prism v1.1.3` `f4de4e9`) physically isolated from `packages/personal-studio` (UNLICENSED, 0 `node_modules`).
- **Ch32 (`swissSuite`) Isolated Runtime**:
  - 75 three-layer Chinese traditional-color Design Tokens (`assets/design-tokens.json` -> `swiss-tokens.js`), 4 personal presets (玄墨暗色 / 宣纸浅色 / 宋瓷清浅 / 焦茶暖墨) + Host Native fallback replacing Obsidian presets across Settings, Theme Gallery, and built-in wallpapers.
  - `swiss-apple-motion.js` (Apple HIG damped-spring non-linear motion across Host UI, Settings, Studio Rail, and Dock Shadow DOM, with independent `snappy`/`smooth`/`bouncy`/`off` feel controls), `swiss-sidebar-folder-motion.js` (with independent on/off toggle), `swiss-chat-bg.js`, `swiss-kinetic.js`, `swiss-v243-compat.js`.
  - Split `swiss-settings-suite.js` + `swiss-settings-data.js`, split `handoff-fsm-rpc.mjs` + `handoff-fsm-helpers.mjs`, and moved Dock/Wallpaper i18n & Specimen overrides to `swiss-dock-overrides.js` (restoring 7 upstream files to pure v1.1.3 and expanding `Ch1` / `prismDock` / Law 2 headroom).
- **Telemetry, Handoff & Personal Studio**:
  - 3-source quota (Context + Antigravity 2.43.1 native 5h/weekly + zero-browser `flow_wire` Google Flow credits), semi-auto `2px` burgundy `Handoff -> Lessons -> /compact` FSM, 5h `<15min` Gemini.exe escape relay, and right-hand vertical Swiss Studio Rail (persistent fold + `Alt+Shift+S`, non-destructive stamp append + undo, Asset Vault & 3-day allocator due badge).
  - `personal-studio` MCP server + `SessionStart` `HANDOFF.md` auto-detect hook + 3-day central library zero-copy allocator & orphan IndexedDB cache hygiene + Gemini split/web prompt guide + 4-media Flow/built-in router & `.meta.json` asset vault.
- **Automation, Live Health & CI**:
  - Read-only live CDP health CLI (`scripts/verify-live.mjs` / `scripts/task.mjs verify:live` + `tests/verify-live.test.mjs`).
  - Automated upstream sync (`scripts/upstream-sync.mjs` + `.github/workflows/upstream-sync.yml` every 3 days) and dual-OS CI (`ubuntu-latest` + `windows-latest` in `.github/workflows/ci.yml`).

## Standing Redlines
- Never kill or restart `Antigravity.exe`.
- Never modify host `C:\Users\10769\.gemini\config\config.json` (always verify SHA-256 unchanged around `sync:apply`).
- Run Node via `& "$env:APPDATA\Antigravity\bin\agy-node.cmd"`.
- Enforce LF-only, 0 BOM, 0 `innerHTML`, Law 2 (`<= 800` lines / `<= 40,960 B`), and Law 9a (0 CJK in non-CJK locales).

## Key Verification Commands
- Full gates & suites: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test`
- Upstream parity tests: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/dock-legacy-parity.test.mjs packages/prism-swiss/test/host-compat-probe.test.mjs packages/prism-swiss/test/theme-toggle.test.mjs`
- Upstream sync check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs upstream:check`
- Lossless hot-sync: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:apply`
- Live CDP health check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs verify:live`
