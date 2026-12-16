---
name: flow-media-router
description: >-
  Route image, video, PPT, and music creation between Google Flow (open-source
  ffroliva/gflow-cli MCP) and Antigravity built-in capabilities with default
  ask-every-time selection, credit spend guards, and automatic .meta.json asset
  provenance vault archiving.
---

# Flow Media Router & Asset Provenance Vault

When the user asks to create or edit **images, videos, PPT/presentations, or music**:

## 1. Always Offer Dual-Entry Choice (Unless Explicitly Specified)
Call `personal_studio_route_media` with `mode: "ask"` (default) first so the user chooses between:
- **Image**: Google Flow (`Nano Banana` / `Imagen` via `gflow` MCP) vs Built-in `image-generator`
- **Video**: Google Flow (`Veo 3.1` / `Omni` via `gflow` MCP) vs Built-in `gemini-omni-flash-api`
- **PPT**: Hybrid pipeline (Flow unified visual assets + `slides` / `gslides` Swiss layout) vs Pure built-in `slides` / `gslides`
- **Music**: Google Flow (`gflow audio` / Veo native audio track) vs Built-in Gemini `Lyria` (`gemini-api-cli`)

## 2. Credit & Auth Safety Redlines
- Check current Flow credits first via `personal_studio_quota_overview` (integrating open-source `ffroliva/gflow-cli` + `n2ns/antigravity-panel` schema).
- Respect `--no-spend` / `maxCredits` guards before executing credit-spending video or audio tasks.
- If `gflow` requires Google sign-in or human verification (`headed` Chrome), pause and ask the user to sign in directly — never attempt to bypass CAPTCHA or auth gates.

## 3. Automatic Asset Provenance Archiving (`.meta.json`)
After every generated or exported asset:
1. Call `personal_studio_asset_vault` (`operation: "record"`) to archive the output under `<workspace>/assets/studio-vault/<mediaType>/` with a sibling `.meta.json` containing redacted prompt, engine, model, params, credits spent, Flow `media_id`, and SHA-256.
2. Never store API keys, cookies, or session tokens inside `.meta.json`.
