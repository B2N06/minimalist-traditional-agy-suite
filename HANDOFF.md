# Task Handoff [ACTIVE-CLEAN]

- **Updated**: 2026-12-29
- **Status**: Up to date (v1.1.3 base + Ch32 `swissSuite` + Items 1–8 + Settings UI motion bugfix)
- **Workspace**: `D:\GitHub项目维护\极简传统色 agy suite`
- **Remote**: `https://github.com/B2N06/minimalist-traditional-agy-suite.git` (`main`)

## Completed Milestones
- **Dual-Package Architecture**: `packages/prism-swiss` (GPL-3.0-only, based on `RMvdesi/obsidian-prism v1.1.3` `f4de4e9`) physically isolated from `packages/personal-studio` (UNLICENSED, 0 `node_modules`).
- **Ch32 (`swissSuite`) Isolated Runtime**:
  - 75 three-layer Chinese traditional-color Design Tokens (`assets/design-tokens.json` -> `swiss-tokens.js`), 4 personal presets (玄墨暗色 / 宣纸浅色 / 宋瓷清浅 / 焦茶暖墨) + Host Native fallback replacing Obsidian presets across Settings, Theme Gallery, and built-in wallpapers.
  - `swiss-apple-motion.js` (Apple HIG damped-spring motion across Host UI, Settings, Studio Rail, and Dock Shadow DOM, with independent `snappy`/`smooth`/`bouncy`/`off` feel controls), `swiss-sidebar-folder-motion.js` (with independent toggle), `swiss-chat-bg.js`, `swiss-kinetic.js`, `swiss-v243-compat.js`.
  - **Settings UI Motion Fixes (2026-12-29)**:
    1. Removed cross-slot `translate(dx, dy)` flying-button displacement in `segGlide` (`settings-sidebar`, `[data-slot="toggle-group"]`, `[role="tab"]`) in favor of in-place damped spring scale (`0.982` wide nav rows / `0.96` pills).
    2. Added Tailwind v4 standalone `translate` alongside `transform` on native `[role="switch"]` thumb (`--ap-sn`) so Settings switches slide smoothly instead of teleporting.
    3. Excluded Prism Dock FLIP-managed buttons (`.rail-btn`, `.dock-subtab-btn`, `.seg-btn`, `.prism-seg-btn`, `.dock-seg-btn`, `.prism-fold-summary`) from outer-box CSS/WAAPI `scale` so `dock-specimen.js` `getBoundingClientRect()` FLIP flyers never misalign; switched `.rail-btn` hover/press to icon-only `svg` scale.
    4. Changed `.prism-dock` `width` and `.ws-subparams` `grid-template-rows` easing to non-overshooting `--ap-sm` and `.prism-switch::after` transform to `--ap-sn` to prevent width reflow bounce and track-edge overshoot.
    5. Excluded `.settings-modal-container` from `popIn` `scale`/`translate` to preserve `position: fixed` portals inside Settings and eliminate double-bounce; added `.ag-cs-settings-fold-head` to wide-row `:active` scale.
  - Split `swiss-settings-suite.js` + `swiss-settings-data.js`, split `handoff-fsm-rpc.mjs` + `handoff-fsm-helpers.mjs`, and moved Dock/Wallpaper i18n & Specimen overrides to `swiss-dock-overrides.js`.
- **Telemetry, Handoff & Personal Studio**:
  - 3-source quota (Context + Antigravity 2.43.1 native 5h/weekly + zero-browser `flow_wire` Google Flow credits), semi-auto `2px` burgundy `Handoff -> Lessons -> /compact` FSM, 5h `<15min` Gemini.exe escape relay, and right-hand vertical Swiss Studio Rail (persistent fold + `Alt+Shift+S`, non-destructive stamp append + undo, Asset Vault & 3-day allocator due badge).
  - `personal-studio` MCP server + `SessionStart` `HANDOFF.md` auto-detect hook + 3-day central library zero-copy allocator & orphan IndexedDB cache hygiene + Gemini split/web prompt guide + 4-media Flow/built-in router & `.meta.json` asset vault.
- **Automation, Live Health & CI**:
  - Read-only live CDP health CLI (`scripts/verify-live.mjs` / `scripts/task.mjs verify:live` + `tests/verify-live.test.mjs`).
  - Automated upstream sync (`scripts/upstream-sync.mjs` + `.github/workflows/upstream-sync.yml` every 3 days) and dual-OS CI (`ubuntu-latest` + `windows-latest` in `.github/workflows/ci.yml`).

## Standing Redlines
- Never kill or restart `Antigravity.exe`.
- Never modify host `C:\Users\10769\.gemini\config\config.json` (verify SHA-256 unchanged around `sync:apply`).
- Run Node via `& "$env:APPDATA\Antigravity\bin\agy-node.cmd"`.
- Push to GitHub via local proxy: `git -c http.proxy=http://127.0.0.1:7890 -c https.proxy=http://127.0.0.1:7890 push origin main`.
- Enforce LF-only, 0 BOM, 0 `innerHTML`, 0 `:has()`, 0 `blur()`, Law 2 (`<= 800` lines / `<= 40,960 B`), Law 4 (`Ch32 <= 163,840 B`), and Law 9a (0 CJK in non-CJK locales).

## Key Verification Commands
- Full gates & suites: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs test`
- Upstream parity tests: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" --test packages/prism-swiss/test/dock-legacy-parity.test.mjs packages/prism-swiss/test/host-compat-probe.test.mjs packages/prism-swiss/test/theme-toggle.test.mjs`
- Upstream sync check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs upstream:check`
- Lossless hot-sync: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs sync:apply`
- Live CDP health check: `& "$env:APPDATA\Antigravity\bin\agy-node.cmd" scripts/task.mjs verify:live`
