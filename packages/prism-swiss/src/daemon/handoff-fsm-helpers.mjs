// Added 2026-12-28 (minimalist-traditional-agy-suite): Secret scanning/redaction, Gemini.exe verification & escape brief helpers for handoff-fsm-rpc.mjs.
import path from 'node:path';

const MAX_BRIEF_CHARS = 6000;

export const SECRET_PATTERNS = Object.freeze([
  ['private_key', /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----/],
  ['bearer', /\bBearer\s+(?!\[REDACTED\])[A-Za-z0-9._~+/=-]{12,}/i],
  ['jwt', /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/],
  ['openai_sk', /\bsk-[A-Za-z0-9_-]{12,}\b/],
  ['github_pat', /\bgh[pousr]_[A-Za-z0-9_]{16,}\b/],
  ['google_key', /\bAIza[0-9A-Za-z_-]{20,}\b/],
  ['aws_akia', /\bAKIA[0-9A-Z]{16}\b/],
  ['api_key_assign', /\bapi_?key["']?\s*[:=]\s*["']?(?!\[REDACTED\])[^\s"',;]{4,}/i],
  ['snlm0e', /\bSNlM0e["']?\s*[:=]\s*["']?(?!\[REDACTED\])[^\s"',;]{8,}/i],
  ['sid_cookie', /\b(?:__Secure-1PSID|SAPISID|HSID|SSID|APISID|SID)\s*=\s*["']?(?!\[REDACTED\])[^\s"',;]{4,}/i],
]);

const REDACT_REPLACEMENTS = Object.freeze([
  [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g, '[REDACTED]'],
  [/-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*$/g, '[REDACTED]'],
  [/(\bBearer\s+)(?!\[REDACTED\])[A-Za-z0-9._~+/=-]{12,}/gi, '$1[REDACTED]'],
  [/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g, '[REDACTED]'],
  [/\bsk-[A-Za-z0-9_-]{12,}\b/g, '[REDACTED]'],
  [/\bgh[pousr]_[A-Za-z0-9_]{16,}\b/g, '[REDACTED]'],
  [/\bAIza[0-9A-Za-z_-]{20,}\b/g, '[REDACTED]'],
  [/\bAKIA[0-9A-Z]{16}\b/g, '[REDACTED]'],
  [/(\bapi_?key["']?\s*[:=]\s*["']?)(?!\[REDACTED\])[^\s"',;]{4,}/gi, '$1[REDACTED]'],
  [/(\bSNlM0e["']?\s*[:=]\s*["']?)(?!\[REDACTED\])[^\s"',;]{8,}/gi, '$1[REDACTED]'],
  [/(\b(?:__Secure-1PSID|SAPISID|HSID|SSID|APISID|SID)\s*=\s*["']?)(?!\[REDACTED\])[^\s"',;]{4,}/gi, '$1[REDACTED]'],
]);

export const isBadPath = (s) => typeof s !== 'string' || !s.trim() || /[\0\r\n]/.test(s) || /^[\\/]{2}/.test(s.trim());
export const hasDotDot = (s) => /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(String(s || ''));

export function scanSecretPatterns(text) {
  const s = String(text || ''), matches = [];
  if (s) for (const [id, re] of SECRET_PATTERNS) if (re.test(s)) matches.push(id);
  return { detected: matches.length > 0, matches };
}

export function redactSecretText(text) {
  let out = String(text || '');
  for (const [re, rep] of REDACT_REPLACEMENTS) out = out.replace(re, rep);
  return out;
}

function resolveDefaultGeminiExePath() {
  const localAppData = process.env.LOCALAPPDATA;
  if (typeof localAppData !== 'string' || !localAppData.trim()) return '';
  return path.join(localAppData.trim(), 'Google', 'Gemini', 'Gemini.exe');
}

export function inspectGeminiExe(fsApi, opts = {}) {
  const rawExe = typeof opts.geminiExePath === 'string' ? opts.geminiExePath.trim() : resolveDefaultGeminiExePath();
  if (!rawExe || isBadPath(rawExe) || hasDotDot(rawExe) || !path.isAbsolute(rawExe)) {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const abs = path.resolve(rawExe);
  if (path.basename(abs).toLowerCase() !== 'gemini.exe') {
    return { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  }
  const { root: pRoot } = path.parse(abs), segs = abs.slice(pRoot.length).split(path.sep).filter(Boolean);
  let cur = pRoot, st = null;
  for (let i = 0; i < segs.length; i++) {
    cur = path.join(cur, segs[i]);
    try { st = fsApi.lstatSync(cur); } catch (e) { return { installed: false, exePath: '', reason: e?.code === 'ENOENT' ? 'gemini_not_installed' : 'gemini_stat_failed' }; }
    if (st.isSymbolicLink() || (i < segs.length - 1 && !st.isDirectory())) return { installed: false, exePath: '', reason: 'gemini_symlink_rejected' };
  }
  if (!st?.isFile()) return { installed: false, exePath: '', reason: 'gemini_not_file' };
  try {
    const real = fsApi.realpathSync(abs);
    const same = process.platform === 'win32' ? real.toLowerCase() === abs.toLowerCase() : real === abs;
    return same && path.basename(real).toLowerCase() === 'gemini.exe'
      ? { installed: true, exePath: real, reason: 'ok' }
      : { installed: false, exePath: '', reason: 'invalid_gemini_exe' };
  } catch {
    return { installed: false, exePath: '', reason: 'gemini_realpath_failed' };
  }
}

export function buildEscapeBrief(root, hSnap, nowAt, rawInput = {}) {
  const wsName = redactSecretText(path.basename(root) || root);
  const rawPct = rawInput?.quota5hPct ?? rawInput?.remainingPct;
  const pctNum = rawPct === null || rawPct === undefined || rawPct === '' ? NaN : Number(rawPct);
  const pctLine = Number.isFinite(pctNum) ? `${Math.max(0, Math.min(100, Math.round(pctNum)))}%` : 'unknown';
  const iso = new Date(nowAt).toISOString();
  if (hSnap.exists && hSnap.text.trim()) {
    const body = redactSecretText(hSnap.text).replace(/\r\n/g, '\n').trim();
    const header = `[Quota Escape Handoff | Workspace: ${wsName} | 5h Remaining: ${pctLine} | Exported: ${iso}]\n\n`;
    const merged = header + body;
    return merged.length > MAX_BRIEF_CHARS ? merged.slice(0, MAX_BRIEF_CHARS) + '\n...[truncated]' : merged;
  }
  return redactSecretText([
    '# Task Handoff (Quota Escape Fallback)',
    `- Workspace: ${wsName}`,
    `- Exported: ${iso}`,
    `- 5h Quota Remaining: ${pctLine}`,
    '- Note: HANDOFF.md was not found; continue directly from the current workspace state.',
  ].join('\n'));
}
