# Open-Source GitHub Integrations & Attribution

本套件严格遵循许可证边界，将 **Google Flow 积分/媒体能力** 与 **Gemini / Antigravity 额度接入** 优先对接经过核验的 GitHub 开源项目：

| 开源仓库 | License | 接入角色与落点 |
| :--- | :--- | :--- |
| [`ffroliva/gflow-cli`](https://github.com/ffroliva/gflow-cli) | `MIT` | 1) 本地 `D:\视频\.venv\Scripts\gflow.exe`（`v0.117.0`）直接挂载至 `packages/personal-studio/mcp_config.json`（`gflow mcp run`）驱动 Veo 3.1/Omni/Nano Banana/Audio 创作；2) `packages/prism-swiss/src/daemon/flow-credits-rpc.mjs` 通过零浏览器 `flow_wire` 只读协议获取实时积分，支持 `--no-spend` / `--max-credits` 防呆门禁 |
| [`n2ns/antigravity-panel`](https://github.com/n2ns/antigravity-panel) | `Apache-2.0` | 采纳其公开 `QUOTA_DATA_MODEL`（`GetUserStatus` + `RetrieveUserQuotaSummary` 5h/weekly 池与 `planStatus.availableFlowCredits` / `availablePromptCredits` 规范），在 `packages/personal-studio/src/quota-bridge/open-source-quota-bridge.mjs` 与 `flow-credits-rpc.mjs#mergeHostPlanFlowCredits` 实现统一额度解析与 Flow 积分订阅兜底 |
| [`elviscjn-cjn/antigravity-context-viewer`](https://github.com/elviscjn-cjn/antigravity-context-viewer) | `MIT` | 兼容其 5h/7d 共享池字段格式，并支持检测本机已安装扩展协同运行 |
| [`RMvdesi/obsidian-prism`](https://github.com/RMvdesi/obsidian-prism) | `GPL-3.0-only` | `packages/prism-swiss` 唯一上游视觉与本地 CDP 遥测微内核底座，完整保留 `LICENSE`、`NOTICE` 与物理隔离边界 |
| [`yuhuan-dev/antigravity-usage-monitor`](https://github.com/yuhuan-dev/antigravity-usage-monitor) | `GPL-3.0` | 登记于 `OPEN_SOURCE_QUOTA_CATALOG` 作为可选独立全量 TPS/TTFT/子代理看板生态参考 |
