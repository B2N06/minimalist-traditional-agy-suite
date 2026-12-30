// Added 2026-12-25 (minimalist-traditional-agy-suite): Unit tests for Antigravity 2.43.1 Onyx surface, Settings dialog, Prism Dock, Studio Rail & Daemon drift compatibility.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { computeCoreEsmSignature } from '../src/daemon/update-storage-subsystem.mjs';
import { buildRendererRpcExpression } from '../vendor/pulse-dashboard/sidecars/panel/renderer-rpc-adapter.mjs';
import { normalizeRendererQuotaSummary } from '../vendor/pulse-dashboard/sidecars/panel/renderer-rpc-normalizers.mjs';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const v243 = require(path.join(ROOT, 'src', 'runtime', 'swiss-v243-compat.js'));
const swissTokens = require(path.join(ROOT, 'src', 'runtime', 'swiss-tokens.js'));
const studioBar = require(path.join(ROOT, 'vendor', 'prompt-enhancer', 'swiss-studio-bar.js'));
const hostSelectors = require(path.join(ROOT, 'src', 'compat', 'host-selectors.cjs'));
const cdp = require(path.join(ROOT, 'cdp.js'));

function makeMiniEnv({ shadow = true } = {}) {
  const mk = (tag) => {
    const attrs = new Map();
    const n = {
      tagName: String(tag).toUpperCase(),
      children: [],
      parentNode: null,
      textContent: '',
      shadowRoot: null,
      style: { setProperty() {} },
      get isConnected() { return !!n.parentNode || n.tagName === 'HTML'; },
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      addEventListener() {},
      removeEventListener() {},
      appendChild(c) { c.parentNode = n; n.children.push(c); return c; },
      remove() {
        if (!n.parentNode) return;
        const i = n.parentNode.children.indexOf(n);
        if (i >= 0) n.parentNode.children.splice(i, 1);
        n.parentNode = null;
      },
      getElementById(id) {
        const s = [n];
        while (s.length) {
          const cur = s.pop();
          if (cur.id === id) return cur;
          for (const c of cur.children || []) s.push(c);
        }
        return null;
      },
      querySelector(sel) {
        if (sel.startsWith('#')) return n.getElementById(sel.slice(1));
        const m = sel.match(/^\[data-testid="([^"]+)"\]$/);
        if (m) {
          const s = [n];
          while (s.length) {
            const cur = s.pop();
            if (cur.getAttribute?.('data-testid') === m[1]) return cur;
            for (const c of cur.children || []) s.push(c);
          }
        }
        return null;
      },
    };
    return n;
  };

  const docEl = mk('html');
  docEl.setAttribute('data-ag-cs-style', '1');
  docEl.setAttribute('data-ag-cs-palette', 'obsidian');
  const head = mk('head');
  const body = mk('body');
  const dockHost = mk('div');
  dockHost.setAttribute('data-testid', 'ag-prism-dock-host');
  if (shadow) dockHost.shadowRoot = mk('#shadow-root');
  body.appendChild(dockHost);
  docEl.appendChild(head);
  docEl.appendChild(body);
  const doc = {
    documentElement: docEl,
    head,
    body,
    createElement: mk,
    getElementById: (id) => docEl.getElementById(id),
    querySelector: (sel) => docEl.querySelector(sel),
  };
  return { doc, docEl, head, body, dockHost };
}

test('1. swiss-v243-compat mounts host + Dock Shadow/non-Shadow CSS, yields on palette=host, and disposes cleanly', () => {
  for (const shadow of [true, false]) {
    const { doc, docEl, dockHost } = makeMiniEnv({ shadow });
    const dockContainer = shadow ? dockHost.shadowRoot : dockHost;
    assert.equal(v243.sync(doc), true);
    assert.ok(doc.getElementById(v243.STYLE_ID), 'Must mount #ag-prism-swiss-v243-css in head');
    assert.ok(dockContainer.querySelector(`#${v243.DOCK_STYLE_ID}`), 'Must mount #ag-prism-swiss-dock-css in Dock root');

    docEl.setAttribute('data-ag-cs-palette', 'host');
    assert.equal(v243.sync(doc), false);
    assert.equal(doc.getElementById(v243.STYLE_ID), null);
    assert.equal(dockContainer.querySelector(`#${v243.DOCK_STYLE_ID}`), null);

    docEl.setAttribute('data-ag-cs-palette', 'obsidian');
    assert.equal(v243.sync(doc), true);
    v243.dispose(doc);
    assert.equal(doc.getElementById(v243.STYLE_ID), null);
    assert.equal(dockContainer.querySelector(`#${v243.DOCK_STYLE_ID}`), null);
  }
});

test('2. Antigravity 2.43.1 Onyx >body bindings, switch contrast, Dock specificity, Studio Rail rollback & Ch15 cleanup contracts', () => {
  const v243Path = path.join(ROOT, 'src', 'runtime', 'swiss-v243-compat.js');
  const rawBuf = fs.readFileSync(v243Path);
  assert.equal(rawBuf[0] === 0xef && rawBuf[1] === 0xbb && rawBuf[2] === 0xbf, false, 'Must be UTF-8 without BOM');
  const src = rawBuf.toString('utf8');
  assert.equal(src.includes('\r'), false, 'Must be LF-only');
  assert.ok(rawBuf.length <= 40 * 1024 && src.split('\n').length <= 800, 'Law 2: <= 40 KB and <= 800 lines');
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(src), false, '0 HTML sinks');
  assert.equal(/[^\x00-\x7F]/.test(v243.V243_CSS + v243.DOCK_CSS), false, '100% ASCII CSS');
  assert.equal(/:has\(|\bblur\s*\(/i.test(v243.V243_CSS + v243.DOCK_CSS), false, '0 :has() and 0 blur()');

  // 11 Onyx/sash/focus/home-glow CSS vars must be emitted on >body so style.css:60-78 never shadows them
  const bodyRuleIdx = swissTokens.SWISS_TOKENS_CSS.indexOf('>body{');
  assert.ok(bodyRuleIdx >= 0, 'SWISS_TOKENS_CSS must have >body rule');
  const bodyRuleEnd = swissTokens.SWISS_TOKENS_CSS.indexOf('}', bodyRuleIdx);
  const bodyRule = swissTokens.SWISS_TOKENS_CSS.slice(bodyRuleIdx, bodyRuleEnd + 1);
  for (const v of ['--onyx-frame:', '--onyx-well:', '--onyx-raised:', '--onyx-selected:', '--onyx-key:', '--card-edge:', '--sash-line:', '--sash-glow:', '--home-glow:', '--focus-ring-color:', '--nux-focus-ring:']) {
    assert.ok(bodyRule.includes(v), `>body rule must bind 2.43.1 token ${v}`);
  }
  for (const v of ['--nux-composer-radius:', '--nux-composer-frame-radius:', '--card-radius:']) {
    assert.ok(swissTokens.SWISS_TOKENS_CSS.includes(v), `SWISS_TOKENS_CSS must bind radius token ${v}`);
  }

  // V243_CSS contracts: dual-ID specificity, switch track+thumb contrast, stop-button pseudo cleanup, listbox, focus-visible, accent harmonization
  assert.ok(v243.V243_CSS.includes(':not(#_):not(#__)'), 'V243_CSS must use dual-ID specificity shield');
  assert.ok(v243.V243_CSS.includes('[data-slot="toggle-group"]>button[data-pressed]'));
  assert.ok(v243.V243_CSS.includes('[role="switch"]:is([aria-checked="false"],[data-unchecked])>:is(span,[data-slot="switch-thumb"])'));
  assert.ok(v243.V243_CSS.includes('[data-testid="input-cancel-button"]::before'));
  assert.ok(v243.V243_CSS.includes('[role="listbox"]'));
  assert.ok(v243.V243_CSS.includes(':is(.agy-overlay,[data-select-popup])>[role="listbox"]{border:0!important'));
  assert.ok(v243.V243_CSS.includes(':focus-visible{outline:2px solid var(--s-accent-line)!important'));
  assert.ok(v243.V243_CSS.includes('--primary:var(--s-accent-line)!important'));

  // DOCK_CSS contracts: dual-ID beats (0,4,0) dock-tokens.css in Song Celadon & Warm Dark + zero neon sheen + WCAG AA ink-on-accent
  assert.ok(v243.DOCK_CSS.includes(':not([data-dark-tone="host"]):not(#_):not(#__)'));
  assert.ok(v243.DOCK_CSS.includes('[data-light-paper="alabaster"]'));
  assert.ok(v243.DOCK_CSS.includes('[data-dark-tone="warm"]'));
  assert.ok(v243.DOCK_CSS.includes('--sheen-opacity:0') && v243.DOCK_CSS.includes('--ink-on-accent:#FAF8F3'));
  assert.ok(v243.DOCK_CSS.includes('.prism-dock[data-active-tab="wallpaper"]') && v243.DOCK_CSS.includes('.dock-modal-backdrop'));
  assert.equal(/--group-bg\s*:\s*var\(--group-bg\)|--recessed\s*:\s*var\(--recessed\)/.test(v243.DOCK_CSS), false, 'DOCK_CSS must not have cyclic CSS var self-references');

  // Studio bar contracts: 4-ID shield, local palette=host rollback, rail z-index 48 & popup z-index 49 < modal z-50
  assert.ok(studioBar.STUDIO_CSS.includes(':not(#_):not(#_):not(#_):not(#_)'));
  assert.ok(studioBar.STUDIO_CSS.includes('html[data-ag-cs-palette="host"] :is(#ag-prism-swiss-studio-bar'));
  assert.ok(studioBar.STUDIO_CSS.includes(':not([data-ag-cs-palette="host"])'));
  assert.ok(studioBar.STUDIO_CSS.includes('z-index:48!important') && studioBar.STUDIO_CSS.includes('z-index:49!important'));

  // Channel 32 swissSuite includes swiss-v243-compat, cleans it up, and stays under budget (leaving Ch15 untouched upstream)
  const ch32 = cdp.findChannel('swissSuite');
  assert.ok(ch32 && ch32.files.includes('src/runtime/swiss-v243-compat.js'));
  const expr = ch32.build({ ...cdp.DEFAULT_CONFIG, palette: 'obsidian' }, { noDiskCache: true });
  assert.ok(expr.includes('__agPrismSwissV243Compat'));
  assert.ok(Buffer.byteLength(expr, 'utf8') <= ch32.budgetBytes);
  assert.ok(ch32.teardown.includes('__agPrismSwissV243Compat'));

  // Daemon computeCoreEsmSignature must detect runtime bundle drift so sync:apply refreshes PrismDaemon automatically
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'swiss-v243-drift-'));
  try {
    fs.mkdirSync(path.join(tmpDir, 'src', 'runtime'), { recursive: true });
    fs.writeFileSync(path.join(tmpDir, 'package.json'), '{"version":"1.0.0"}\n');
    const rtFile = path.join(tmpDir, 'src', 'runtime', 'swiss-v243-compat.js');
    fs.writeFileSync(rtFile, '// v1\n');
    const sig1 = computeCoreEsmSignature(tmpDir);
    fs.writeFileSync(rtFile, '// v2 updated bundle\n');
    const sig2 = computeCoreEsmSignature(tmpDir);
    assert.notEqual(sig1, sig2, 'computeCoreEsmSignature must detect src/runtime/*.js updates');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('3. Antigravity 2.43.1 quota pipeline: v1.1.3 native GetUserStatus modelQuotaApi + swiss-studio-bar remaining/resetAt parsing', async () => {
  // 3a) v1.1.3 renderer-rpc-adapter GetUserStatus natively resolves modelQuotaApi queries
  const rpcExpr = buildRendererRpcExpression('GetUserStatus', {});
  assert.ok(rpcExpr.includes('modelQuotaApi'), 'v1.1.3 GetUserStatus renderer-rpc-adapter must include native modelQuotaApi fallback');

  // 3b) swiss-studio-bar paints 5h and weekly remaining fractions from normalized telemetry snapshot (w.remaining + w.resetAt)
  const { doc, docEl, body } = makeMiniEnv();
  docEl.setAttribute('data-ag-swiss-kinetic', '1');
  const hostBox = doc.createElement('div');
  hostBox.setAttribute('data-testid', 'agent-input-box');
  body.appendChild(hostBox);
  const ctl = studioBar.createStudioBarController({
    doc,
    win: { document: doc, navigator: {}, setTimeout, clearTimeout },
    hostEl: hostBox,
    studioBarMode: 'swiss',
  });
  assert.equal(ctl.mount(), true);
  const fut5h = new Date(Date.now() + 3_600_000).toISOString();
  const futWeek = new Date(Date.now() + 3 * 86_400_000).toISOString();
  ctl.paintTelemetry({
    groups: [
      {
        id: 'gemini',
        name: 'Gemini',
        windows: {
          '5h': { available: true, remaining: 0.3612, resetAt: fut5h },
          weekly: { available: true, remaining: 0.8395, resetAt: futWeek },
        },
      },
    ],
    speed: { context: { usedFraction: 0.07, usedTokens: 35840, maxTokens: 512000, model: 'Gemini Neon (High)' } },
  });
  const bar = doc.getElementById('ag-prism-swiss-studio-bar');
  const collectText = (n) => (n.children?.length ? n.children.map(collectText).join('|') : n.textContent || '');
  const txt = collectText(bar);
  assert.ok(txt.includes('5h 额|36%'), `Expected 5h 额 36%, got: ${txt}`);
  assert.ok(txt.includes('周额|84%'), `Expected 周额 84%, got: ${txt}`);

  // Unavailable, disabled, and expired window handling + card refresh keeps card open and preserves speed/context
  ctl.paintTelemetry({
    groups: [
      {
        id: 'gemini',
        windows: {
          '5h': { available: true, remaining: 0.25, expired: true, resetAt: '2020-01-01T00:00:00.000Z' },
          weekly: { available: true, remaining: 0, disabled: true },
        },
      },
    ],
    speed: { conversationId: 'cid-123', context: { usedFraction: 0.07, maxTokens: 512000, model: 'Gemini Neon (High)' } },
  });
  const txt2 = collectText(bar);
  assert.ok(txt2.includes('5h 额|100%') && txt2.includes('周额|—'), `Expected expired->100% and disabled->—, got: ${txt2}`);

  // Open detail card, trigger refresh returning partial snapshot without speed -> card stays open & context 7% preserved
  let gotMetricsInput = null;
  const win2 = {
    document: doc,
    navigator: {},
    setTimeout,
    clearTimeout,
    __agPrismMetricsBridge: {
      getMetrics: async (q) => {
        gotMetricsInput = q;
        return {
          groups: [{ id: 'gemini', windows: { '5h': { available: true, remaining: 0.5 }, weekly: { available: true, remaining: 0.9 } } }],
          flowCredits: { ok: false, status: 'warming', reason: 'warming' },
        };
      },
    },
  };
  const ctl2 = studioBar.createStudioBarController({ doc, win: win2, hostEl: hostBox, studioBarMode: 'swiss' });
  ctl2.mount();
  ctl2.paintTelemetry({
    groups: [{ id: 'gemini', windows: { '5h': { available: true, remaining: 0.3 }, weekly: { available: true, remaining: 0.8 } } }],
    speed: { conversationId: 'cid-keep', context: { usedFraction: 0.42, maxTokens: 512000, model: 'Gemini Neon (High)' } },
  });
  ctl2.openTelemetryCard();
  assert.equal(ctl2.getDebugState().cardOpen, true);
  await ctl2.refreshFlowAndQuota();
  ctl2.openTelemetryCard(true);
  assert.equal(gotMetricsInput?.conversationId, 'cid-keep', 'rFQ must pass conversationId to preserve speed/context');
  assert.equal(ctl2.getDebugState().cardOpen, true, 'Refresh must keep telemetry card open');
  const txt3 = collectText(doc.getElementById('ag-prism-swiss-studio-bar'));
  assert.ok(txt3.includes('上下文|42%') && txt3.includes('5h 额|50%') && txt3.includes('周额|90%') && txt3.includes('Flow|…'), `Unexpected post-refresh rail: ${txt3}`);

  assert.equal(/font:[^;}]+\s+inherit\b/.test(studioBar.STUDIO_CSS), false, 'STUDIO_CSS must not use invalid font shorthand with inherit');

  // Round-2: speed merge preserves context when partial speed arrives without context, and quotaContext switch clears stale groups
  ctl2.paintTelemetry({ speed: { tps: 55 }, quotaContext: 'ctx-A' });
  const txtAfterPartialSpeed = collectText(doc.getElementById('ag-prism-swiss-studio-bar'));
  assert.ok(txtAfterPartialSpeed.includes('上下文|42%'), `Partial speed without context must preserve 42%, got: ${txtAfterPartialSpeed}`);
  ctl2.paintTelemetry({ groups: [], quotaContext: 'ctx-B' });
  const txtAfterCtxSwitch = collectText(doc.getElementById('ag-prism-swiss-studio-bar'));
  assert.ok(txtAfterCtxSwitch.includes('5h 额|—') && txtAfterCtxSwitch.includes('周额|—'), `Switching quotaContext must not leak stale groups: ${txtAfterCtxSwitch}`);

  ctl2.destroy();
  ctl.destroy();
});
