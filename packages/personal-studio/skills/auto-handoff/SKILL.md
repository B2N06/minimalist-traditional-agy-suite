---
name: auto-handoff
description: Generate a structured, secret-free HANDOFF.md checkpoint (and optional lessons.md rules) before running /compact or starting a fresh session.
---

# Auto-Handoff & Optional Lessons Distillation

Follow this protocol whenever triggered by the Swiss Context Guard handoff action or an explicit user handoff request.

## 1. Write `<workspace>/HANDOFF.md` (`<= 80` lines)

Overwrite `<workspace>/HANDOFF.md` (UTF-8 without BOM, LF line endings) using the exact four-section structure below so the next session can resume with zero ambiguity:

```markdown
# Task Handoff

- **Updated:** YYYY-MM-DD HH:mm
- **Branch / Scope:** <short scope or task id>

## Completed
- <Concrete finished items with verified file paths and behavior>

## Key Decisions & Gotchas
- <Non-obvious architectural constraints, frozen files, or pitfalls already discovered>

## Next Steps (Start Here)
1. <Immediate first action with exact file path or command>
2. <Subsequent step>

## Verification
- <Commands already run and exact pass/fail counts, plus commands still pending>
```

Keep `<workspace>/HANDOFF.md` concise (`<= 80` lines, `>= 120` bytes) and factual—do not paste raw logs or large diffs.

## 2. Optional `saveLessons` Distillation (`<workspace>/.agents/rules/lessons.md`)

Only when the prompt explicitly enables `saveLessons` (or asks to update `lessons.md`):
- Inspect `<workspace>/.agents/rules/lessons.md` (create the directory/file if missing, never follow symlinks).
- Append **1 to 3** distilled, reusable pitfall-avoidance rules learned in this session.
- Deduplicate against existing entries; omit one-off debugging chatter.
- Format each new entry as a single bullet with cause + prevention rule.

## 3. Mandatory Zero-Secret Redaction Checklist

Before writing `HANDOFF.md` or `lessons.md`, verify **every line** contains ZERO secrets or sensitive credentials:
- [ ] No private key headers (`-----BEGIN ... PRIVATE KEY-----`)
- [ ] No `Bearer <token>` headers or OAuth access/refresh tokens
- [ ] No JWT strings (`eyJ...`)
- [ ] No provider API keys (`sk-`, `ghp_`, `AIza`, `AKIA`, `api_key=...`)
- [ ] No browser/session cookies (`SID=`, `SNlM0e`, `Cookie:`, `Set-Cookie:`)
- [ ] No passwords, personal emails, or internal auth URLs with embedded credentials

Replace any unavoidable reference with `[REDACTED]` or environment variable names only.
