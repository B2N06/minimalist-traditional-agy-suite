import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

import { REPO_BINDING } from '../src/daemon/constants.mjs';
import { mergeHostPlanFlowCredits } from '../src/daemon/flow-credits-rpc.mjs';
import { STUDIO_ACTIONS, createPersonalStudioBridgeRpc } from '../src/daemon/personal-studio-bridge-rpc.mjs';
import { executeRepoAction } from '../src/daemon/repo-update-coordinator.mjs';
import { RpcDispatcher } from '../src/daemon/rpc-dispatcher.mjs';

const require = createRequire(import.meta.url);
const PKG_ROOT = path.resolve(import.meta.dirname, '..');
const builders = require(path.join(PKG_ROOT, 'src', 'channels', 'builders-ch23-ch24.cjs'));
const studioBar = require(path.join(PKG_ROOT, 'vendor', 'prompt-enhancer', 'swiss-studio-bar.js'));
const enhancerClient = require(path.join(PKG_ROOT, 'vendor', 'prompt-enhancer', 'prompt-enhancer-client.js'));

function makeFakeDom() {
  class El {
    constructor(tag) {
      this.tagName = tag.toUpperCase();
      this.attrs = new Map();
      this.children = [];
      this.parentNode = null;
      this.textContent = '';
      this.value = '';
      this.className = '';
      this.listeners = new Map();
      this.style = { _m: new Map(), setProperty(k, v) { this._m.set(k, v); } };
    }
    get id() { return this.attrs.get('id') || ''; }
    set id(v) { this.attrs.set('id', String(v || '')); }
    get parentElement() { return this.parentNode; }
    get isConnected() { let c = this; while (c) { if (c === root) return true; c = c.parentNode; } return false; }
    setAttribute(k, v) { this.attrs.set(String(k), String(v)); }
    getAttribute(k) { return this.attrs.has(String(k)) ? this.attrs.get(String(k)) : null; }
    hasAttribute(k) { return this.attrs.has(String(k)); }
    removeAttribute(k) { this.attrs.delete(String(k)); }
    appendChild(ch) { ch.parentNode = this; this.children.push(ch); return ch; }
    insertBefore(ch, ref) { ch.parentNode = this; const i = this.children.indexOf(ref); if (i >= 0) this.children.splice(i, 0, ch); else this.children.push(ch); return ch; }
    remove() { if (!this.parentNode) return; const i = this.parentNode.children.indexOf(this); if (i >= 0) this.parentNode.children.splice(i, 1); this.parentNode = null; }
    addEventListener(ev, fn) { if (!this.listeners.has(ev)) this.listeners.set(ev, []); this.listeners.get(ev).push(fn); }
    removeEventListener(ev, fn) { if (!this.listeners.has(ev)) return; this.listeners.set(ev, this.listeners.get(ev).filter((f) => f !== fn)); }
    contains(other) { let c = other; while (c) { if (c === this) return true; c = c.parentNode; } return false; }
    click() { for (const fn of this.listeners.get('click') || []) fn({ preventDefault() {}, stopPropagation() {} }); }
    dispatchEvent() { return true; }
    matches(sel) {
      return String(sel).split(',').some((p) => {
        const s = p.trim();
        if (s === 'textarea') return this.tagName === 'TEXTAREA';
        if (s.startsWith('.')) return (this.className || '').split(/\s+/).includes(s.slice(1));
        const m = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(s);
        return Boolean(m && this.hasAttribute(m[1]) && (m[2] === undefined || this.getAttribute(m[1]) === m[2]));
      });
    }
    closest(sel) { let c = this; while (c) { if (c.matches?.(sel)) return c; c = c.parentNode; } return null; }
    querySelectorAll(sel) {
      const parts = String(sel).split(',').map((s) => s.trim()).filter(Boolean);
      const out = [];
      const walk = (n) => {
        for (const c of n.children) {
          if (parts.some((p) => (p.startsWith('#') ? c.id === p.slice(1) : c.matches(p)))) out.push(c);
          walk(c);
        }
      };
      walk(this);
      return out;
    }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  }
  const root = new El('html');
  root.setAttribute('data-ag-swiss-kinetic', '1');
  root.setAttribute('data-ag-cs-palette', 'xuan-paper');
  const head = new El('head');
  const body = new El('body');
  const portal = new El('div');
  portal.id = 'ag-prism-overlay-portal';
  const box = new El('div');
  box.setAttribute('data-testid', 'agent-input-box');
  const editor = new El('textarea');
  box.appendChild(editor);
  body.appendChild(box);
  body.appendChild(portal);
  root.appendChild(head);
  root.appendChild(body);
  const docListeners = new Map();
  const doc = {
    title: '视频 - Antigravity',
    documentElement: root,
    head,
    body,
    createElement: (t) => new El(t),
    getElementById: (id) => root.querySelector(`#${id}`),
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
    addEventListener(ev, fn) { if (!docListeners.has(ev)) docListeners.set(ev, []); docListeners.get(ev).push(fn); },
    removeEventListener(ev, fn) { if (!docListeners.has(ev)) return; docListeners.set(ev, docListeners.get(ev).filter((f) => f !== fn)); },
    emit(ev, payload) { for (const fn of [...(docListeners.get(ev) || [])]) fn(payload); },
  };
  let copied = '';
  const win = { document: doc, navigator: { clipboard: { writeText: async (t) => { copied = t; } } }, Date };
  return { doc, win, editor, box, portal, body, getCopied: () => copied };
}

test('1. Personal studio daemon bridge routes studio.* via repo-update-coordinator & enforces Gemini.exe security', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'prism-studio-rpc-'));
  try {
    const fakeExe = path.join(dir, 'Gemini.exe');
    fs.writeFileSync(fakeExe, 'MZ', 'utf8');
    let spawned = 0;
    const rpc = createPersonalStudioBridgeRpc({
      geminiExePath: fakeExe,
      spawn: () => {
        spawned += 1;
        return { on() {}, unref() {} };
      },
    });

    const stamps = await executeRepoAction({}, { action: STUDIO_ACTIONS.PROJECT_STAMPS, projectName: '视频' });
    assert.equal(stamps.ok, true);
    assert.equal(stamps.archetype, 'video-studio');
    assert.equal(stamps.stamps.length, 4);

    const guide = await executeRepoAction({}, { action: STUDIO_ACTIONS.PROMPT_GUIDE, prompt: '优化瑞士网格 CSS，key sk-secret123456789012', projectName: '网站建设' });
    assert.equal(guide.ok, true);
    assert.equal(guide.optimizedPrompt.includes('sk-secret123456789012'), false);
    assert.ok(guide.conceptGuide.concepts.length >= 3);

    const media = await executeRepoAction({}, { action: STUDIO_ACTIONS.ROUTE_MEDIA, mediaType: 'ppt' });
    assert.equal(media.ok, true);
    assert.equal(media.options.length, 2);

    const split = rpc.handleAction({}, { action: STUDIO_ACTIONS.GEMINI_SPLIT, draft: 'hello Gemini' });
    assert.equal(split.ok, true);
    assert.equal(split.launched, true);
    assert.equal(spawned, 1);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('2. Swiss Studio Bar renders stamps, dual-column prompt guide card, Gemini split & 4-media chooser with 0 innerHTML / 0 blur(', async () => {
  const src = fs.readFileSync(path.join(PKG_ROOT, 'vendor', 'prompt-enhancer', 'swiss-studio-bar.js'), 'utf8');
  assert.equal(/innerHTML|:has\(|blur\(/.test(src), false);

  const env = makeFakeDom();
  const ctl = studioBar.createStudioBarController({
    win: env.win,
    doc: env.doc,
    hostEl: env.box,
    findEditor: () => env.editor,
    repoBridge: (req) => executeRepoAction({}, req),
  });

  assert.equal(ctl.mount(), true);
  await ctl.syncProjectStamps('视频');
  assert.equal(ctl.getDebugState().stampCount, 4);

  // Clicking a stamp writes prompt to composer
  const flowStamp = env.doc.querySelector('[data-sb-stamp="flow-board"]');
  assert.ok(flowStamp);
  flowStamp.click();
  assert.ok(env.editor.value.includes('Flow'));

  // Dual-column prompt guide opens card & Apply replaces composer draft
  await ctl.runPromptGuide();
  assert.equal(ctl.getDebugState().cardOpen, true);
  const applyBtn = env.doc.querySelector('[data-sb-act="apply-guide"]');
  assert.ok(applyBtn);
  applyBtn.click();
  assert.ok(env.editor.value.includes('【目标】'));
  assert.equal(ctl.getDebugState().cardOpen, false);

  // 4-Media chooser opens "每次询问" card with pointer-events:auto & writes engine directive, closes on select/close/Escape/outside
  await ctl.runMediaChooser('video');
  const card = env.doc.getElementById('ag-prism-swiss-studio-bar-card');
  assert.ok(card && card.style.pointerEvents === 'auto', 'Overlay card inside pointer-events:none portal must force pointer-events:auto');
  assert.ok(studioBar.STUDIO_CSS.includes('pointer-events:auto!important'), 'STUDIO_CSS must declare pointer-events:auto!important');
  const flowOpt = env.doc.querySelector('[data-sb-media-opt="flow"]');
  assert.ok(flowOpt);
  flowOpt.click();
  assert.ok(env.editor.value.includes('Google Flow'));
  assert.equal(ctl.getDebugState().cardOpen, false, 'Selecting media option must close card');

  // Escape & close button & outside pointerdown all close the open card
  await ctl.runMediaChooser('image');
  assert.equal(ctl.getDebugState().cardOpen, true);
  env.doc.emit('keydown', { key: 'Escape', preventDefault() {}, stopPropagation() {} });
  assert.equal(ctl.getDebugState().cardOpen, false, 'Escape must close studio card');

  await ctl.runMediaChooser('ppt');
  assert.equal(ctl.getDebugState().cardOpen, true);
  await new Promise((r) => setTimeout(r, 15));
  env.doc.emit('pointerdown', { target: env.body });
  assert.equal(ctl.getDebugState().cardOpen, false, 'Outside pointerdown must close studio card');

  ctl.destroy();
  assert.equal(ctl.getDebugState().mounted, false);
});

test('4. Real RpcDispatcher REPO_BINDING preserves studio.* input params & Enhance falls back from provider_profile_not_found to Swiss Prompt Guide', async () => {
  // 4a) Verify real RpcDispatcher#handleBindingCall(REPO_BINDING) delivers studio.routeMedia & studio.promptGuide intact
  let lastReply = null;
  const dispatcher = new RpcDispatcher({
    invokeExecuteRepoAction: (p) => executeRepoAction({}, p),
  });
  const fakeEntry = {
    mainFrameId: 'f1',
    contextFrames: new Map([[1, { frameId: 'f1', isDefault: true }]]),
    session: {
      closed: false,
      send: async (_m, params) => {
        const m = /const r = (\{[\s\S]*?\});/.exec(params?.expression || '');
        if (m) lastReply = JSON.parse(m[1]);
      },
    },
  };
  await dispatcher.handleBindingCall(fakeEntry, {
    name: REPO_BINDING,
    payload: JSON.stringify({ id: 7, action: 'studio.routeMedia', input: { mediaType: 'video' } }),
    executionContextId: 1,
  });
  assert.equal(lastReply?.ok, true, 'RpcDispatcher must preserve input.mediaType for studio.routeMedia');
  assert.equal(lastReply?.options?.length, 2);

  await dispatcher.handleBindingCall(fakeEntry, {
    name: REPO_BINDING,
    payload: JSON.stringify({ id: 8, action: 'studio.promptGuide', input: { prompt: '优化瑞士风格按钮交互', projectName: '创意实验' } }),
    executionContextId: 1,
  });
  assert.equal(lastReply?.ok, true, 'RpcDispatcher must preserve input.prompt for studio.promptGuide');
  assert.ok(lastReply?.optimizedPrompt?.includes('优化瑞士风格按钮交互'));

  // 4b) Clicking Enhance when backend returns provider_profile_not_found seamlessly opens Swiss Prompt Guide card in Swiss mode
  const env = makeFakeDom();
  env.editor.value = '把我的工作台改成极简瑞士传统色';
  env.win.__agPrismSwissStudioBar = studioBar;
  env.win.__agPrismRepoBridge = (req) => executeRepoAction({}, req);
  const rt = enhancerClient.createRuntime({
    win: env.win,
    doc: env.doc,
    config: { enabled: true, promptEnhancer: 'on', lang: 'zh-CN' },
    call: async (act) => (act === 'enhance' ? { ok: false, reason: 'provider_profile_not_found', error: 'provider_profile_not_found' } : { ok: true }),
  });
  const res = await rt.triggerEnhancement();
  assert.equal(res.ok, true, 'Swiss mode must fall back cleanly instead of showing provider_profile_not_found');
  assert.equal(res.fallback, 'swiss-prompt-guide');
  const guideCard = env.doc.getElementById('ag-prism-swiss-studio-bar-card');
  assert.ok(guideCard, 'Swiss prompt guide card must open on provider_profile_not_found fallback');
  const applyBtn = env.doc.querySelector('[data-sb-act="apply-guide"]');
  assert.ok(applyBtn);
  applyBtn.click();
  assert.ok(env.editor.value.includes('【目标】'));
  assert.equal(env.doc.getElementById('ag-prism-swiss-studio-bar-card'), null);
  rt.destroy();
});

test('3. Ch23 compiled bundle stays within 65,536 B across all locales, cleans up with 0 residue & Flow credits merges n2ns/antigravity-panel fallback', () => {
  for (const lang of ['auto', 'zh-CN', 'en', 'tr']) {
    const code = builders.buildPromptEnhancerChannel({ promptEnhancer: 'on', language: lang }, { noCache: true });
    assert.ok(Buffer.byteLength(code, 'utf8') <= 65536, `Ch23 (${lang}) exceeded 65,536 B`);
  }

  const swissBuilders = require(path.join(PKG_ROOT, 'src', 'channels', 'builders-swiss-suite.cjs'));
  const env = makeFakeDom();
  const ch32 = swissBuilders.buildSwissSuiteChannel({ palette: 'obsidian', promptEnhancer: 'on', language: 'en' }, { noCache: true });
  const ch23 = builders.buildPromptEnhancerChannel({ promptEnhancer: 'on', language: 'en' }, { noCache: true });
  const ctx = vm.createContext({ document: env.doc, navigator: { language: 'en' }, location: { pathname: '/' }, setTimeout, clearTimeout, setInterval, clearInterval, console });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  ctx.top = ctx;
  ctx.self = ctx;
  vm.runInContext(ch32, ctx);
  vm.runInContext(ch23, ctx);
  assert.ok(ctx.__agPrismSwissStudioBar, 'Ch32 swissSuite must register __agPrismSwissStudioBar');

  assert.equal(vm.runInContext(builders.PROMPT_ENHANCER_REMOVE_EXPRESSION, ctx).ok, true);
  assert.equal(vm.runInContext(swissBuilders.SWISS_SUITE_REMOVE_EXPRESSION, ctx).ok, true);
  assert.equal(ctx.__agPrismSwissStudioBar, undefined, 'Ch32 teardown must remove __agPrismSwissStudioBar');

  // Open-source n2ns/antigravity-panel planStatus.availableFlowCredits fallback when gflow cookies are unauthenticated
  const merged = mergeHostPlanFlowCredits(
    { ok: false, status: 'unauthenticated', reason: 'no_profile_cookies', credits: null, sku: null, fetchedAt: 1000 },
    { userStatus: { planStatus: { availableFlowCredits: 1600, planInfo: { planName: 'Google AI Ultra' } } } }
  );
  assert.equal(merged.ok, true);
  assert.equal(merged.status, 'ok');
  assert.equal(merged.credits, 1600);
  assert.equal(merged.reason, 'antigravity_panel_plan_fallback');
});

test('5. studio.allocator keeps all 7 CORE_UNIVERSAL_PLUGINS (incl. codex-migrated & orbit) and ignores symlinked plugin dirs', async () => {
  const { handleStudioRepoAction } = await import('../src/daemon/personal-studio-bridge-rpc.mjs');
  const dirs = {
    '/home/.gemini/config/plugins': ['obsidian-prism', 'personal-studio', 'agent-skills', 'browse', 'context7', 'codex-migrated', 'orbit', 'cloudflare', 'symlink-evil'],
    '/home/.gemini/library/plugins': [],
  };
  const fakeFs = {
    lstatSync(p) {
      const norm = String(p).replace(/\\/g, '/');
      if (norm.endsWith('/symlink-evil')) return { isSymbolicLink: () => true, isDirectory: () => true, isFile: () => false, mtimeMs: 0, size: 0 };
      if (norm in dirs || Object.keys(dirs).some((k) => norm.startsWith(k + '/'))) {
        return { isSymbolicLink: () => false, isDirectory: () => true, isFile: () => false, mtimeMs: 0, size: 0 };
      }
      throw new Error('ENOENT');
    },
    readdirSync(p) {
      const norm = String(p).replace(/\\/g, '/');
      return (dirs[norm] || []).map((name) => ({ name, isDirectory: () => true }));
    },
  };
  const res = handleStudioRepoAction(
    {},
    { action: 'studio.allocator', input: {} },
    { fs: fakeFs, homeDir: '/home', pluginsDir: '/home/.gemini/config/plugins', libraryPluginsDir: '/home/.gemini/library/plugins', indexedDbDir: '/nonexistent' }
  );
  assert.equal(res.ok, true);
  assert.equal(res.allocator.plan.summary.keptInGlobalCount, 7, 'All 7 core universal plugins must remain in global');
  assert.equal(res.allocator.plan.summary.moveToLibraryCount, 1, 'Only cloudflare should be planned to move; symlink-evil ignored');
});

test('6. Vertical right utility rail pins send button far right, mirrors live telemetry/Flow & Enhance, supports fold & clean teardown', async () => {
  const env = makeFakeDom();
  const mkN = (tag, parent) => { const n = env.doc.createElement(tag); parent.appendChild(n); return n; };
  // Add composer footer with left controls + right send wrapper
  const footer = mkN('div', env.box);
  footer.className = 'agy-composer-footer';
  mkN('div', footer);
  const sendWrap = mkN('div', footer);
  const sendBtn = mkN('button', sendWrap);
  sendBtn.setAttribute('data-testid', 'send-button');

  let prevBridgeCalled = 0;
  env.win.__agPulseExternalBridge = () => { prevBridgeCalled += 1; };
  let flowRefreshCalls = 0;
  env.win.__agPrismMetricsBridge = {
    getMetrics: async (inp) => {
      if (inp?.flowRefresh) flowRefreshCalls += 1;
      return {
        speed: { context: { usedFraction: 0.42, usedTokens: 42000, maxTokens: 100000, model: 'Gemini 3.1 Pro' }, tps: 55.2 },
        groups: [{ name: 'Pro', windows: { '5h': { remainingFraction: 0.86 }, weekly: { remainingFraction: 0.91 } } }],
        flowCredits: { ok: true, credits: 77, profile: 'default' },
      };
    },
  };
  let enhanceTriggered = 0;
  const ctl = studioBar.createStudioBarController({
    win: env.win,
    doc: env.doc,
    hostEl: env.box,
    findEditor: () => env.editor,
    repoBridge: (req) => executeRepoAction({}, req),
    triggerEnhancement: () => { enhanceTriggered += 1; },
  });

  assert.equal(ctl.mount(), true);
  const rail = env.doc.getElementById('ag-prism-swiss-studio-bar');
  assert.ok(rail && rail.tagName === 'ASIDE' && rail.parentNode === env.body, 'Vertical rail must mount as standalone <aside> in body');
  assert.equal(env.doc.documentElement.getAttribute(studioBar.RAIL_ATTR), '1');
  assert.equal(sendWrap.getAttribute(studioBar.SEND_ATTR), '1', 'Send button wrapper must be tagged for far-right pinning');
  assert.ok(studioBar.STUDIO_CSS.includes('order:99!important') && studioBar.STUDIO_CSS.includes('margin-left:auto!important'));

  // Live telemetry event chains existing __agPulseExternalBridge and paints vertical meters
  env.win.__agPulseExternalBridge({
    event: 'render',
    data: {
      speed: { context: { usedFraction: 0.38, usedTokens: 38000, maxTokens: 100000, model: 'Gemini 3.1 Pro' } },
      groups: [{ name: 'Pro', windows: { '5h': { remainingFraction: 0.82 }, weekly: { remainingFraction: 0.94 } } }],
      flowCredits: { ok: true, credits: 53, profile: 'default' },
    },
  });
  assert.equal(prevBridgeCalled, 1, 'Must chain pre-existing __agPulseExternalBridge');
  assert.equal(env.doc.querySelector('[data-sb-tel="ctx"]').querySelector('.ag-sb-mv').textContent, '38%');
  assert.equal(env.doc.querySelector('[data-sb-tel="five"]').querySelector('.ag-sb-mv').textContent, '82%');
  assert.equal(env.doc.querySelector('[data-sb-tel="week"]').querySelector('.ag-sb-mv').textContent, '94%');
  assert.equal(env.doc.querySelector('[data-sb-tel="flow"]').querySelector('.ag-sb-mv').textContent, '53 cr');

  // Clicking Flow meter triggers live Flow refresh and updates readout
  await ctl.refreshFlowAndQuota();
  assert.equal(flowRefreshCalls, 1);
  assert.equal(env.doc.querySelector('[data-sb-tel="flow"]').querySelector('.ag-sb-mv').textContent, '77 cr');

  // Clicking Context meter opens left-aligned telemetry detail card
  env.doc.querySelector('[data-sb-tel="ctx"]').click();
  assert.equal(ctl.getDebugState().cardOpen, true);
  assert.ok(env.doc.getElementById('ag-prism-swiss-studio-bar-card'));

  // Clicking Enhance button triggers wired prompt enhancer
  env.doc.querySelector('[data-sb-act="enhance"]').click();
  assert.equal(enhanceTriggered, 1);

  // Fold / unfold toggle works cleanly
  env.doc.querySelector('[data-sb-act="toggle-fold"]').click();
  assert.equal(ctl.getDebugState().collapsed, true);
  env.doc.querySelector('[data-sb-act="toggle-fold"]').click();
  assert.equal(ctl.getDebugState().collapsed, false);

  // Clean destroy restores __agPulseExternalBridge & removes rail/send attributes
  ctl.destroy();
  assert.equal(env.doc.documentElement.getAttribute(studioBar.RAIL_ATTR), null);
  assert.equal(sendWrap.getAttribute(studioBar.SEND_ATTR), null);
  env.win.__agPulseExternalBridge({ event: 'render', data: {} });
  assert.equal(prevBridgeCalled, 2, 'Destroy must restore original __agPulseExternalBridge');
});

test('7. Studio Rail ergonomics: fold persistence + Alt+Shift+S, non-destructive stamp append + undo, Asset Vault & 3-day allocator due cycle', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-studio-ergo-'));
  try {
    const vaultDir = path.join(tmp, 'assets', 'studio-vault');
    fs.mkdirSync(vaultDir, { recursive: true });
    fs.writeFileSync(
      path.join(vaultDir, 'shot1.meta.json'),
      JSON.stringify({ id: 'shot1', mediaType: 'image', engine: 'gflow', model: 'nano-banana', credits: 10, prompt: 'Swiss poster with Bearer sk-secret1234567890', createdAt: '2026-12-28T08:00:00Z' }),
      'utf8'
    );
    const stateFile = path.join(tmp, 'state', 'allocator-state.json');
    const pluginsDir = path.join(tmp, 'plugins');
    fs.mkdirSync(path.join(pluginsDir, 'obsidian-prism'), { recursive: true });
    fs.mkdirSync(path.join(pluginsDir, 'extra-vertical-plugin'), { recursive: true });

    const rpc = createPersonalStudioBridgeRpc({
      pluginsDir,
      libraryPluginsDir: path.join(tmp, 'library'),
      indexedDbDir: path.join(tmp, 'idb'),
      allocatorStatePath: stateFile,
      allowedRoots: [tmp],
    });
    const upd = { allowedWorkspaceRoots: [tmp] };

    // 3-day allocatorStatus detects never_checked + moveToLibraryCount=1 -> due & hasActionable
    const st1 = rpc.handleAction(upd, { action: STUDIO_ACTIONS.ALLOCATOR_STATUS });
    assert.equal(st1.ok, true);
    assert.equal(st1.cycle.due, true);
    assert.equal(st1.cycle.reason, 'never_checked');
    assert.equal(st1.cycle.hasActionable, true);

    // Running allocator with recordCheck=true records timestamp and marks cycle fresh
    const al = rpc.handleAction(upd, { action: STUDIO_ACTIONS.ALLOCATOR, dryRun: true, recordCheck: true });
    assert.equal(al.ok, true);
    assert.equal(al.recorded, true);
    assert.equal(al.cycle.due, false);
    assert.equal(al.cycle.reason, 'fresh');

    // Asset Vault scans .meta.json and redacts secrets
    const av = rpc.handleAction(upd, { action: STUDIO_ACTIONS.ASSET_VAULT });
    assert.equal(av.ok, true);
    assert.equal(av.total, 1);
    assert.equal(av.items[0].mediaType, 'image');
    assert.equal(av.items[0].prompt.includes('sk-secret1234567890'), false);

    // Explicit workspaceRoot prioritizes the requested allowed root over earlier roots
    const ws2 = fs.mkdtempSync(path.join(os.tmpdir(), 'agy-studio-ergo2-'));
    try {
      const vault2 = path.join(ws2, 'assets', 'studio-vault');
      fs.mkdirSync(vault2, { recursive: true });
      fs.writeFileSync(path.join(vault2, 'shot2.meta.json'), JSON.stringify({ id: 'shot2', mediaType: 'video', engine: 'gflow', prompt: 'second workspace' }), 'utf8');
      const rpc2 = createPersonalStudioBridgeRpc({ pluginsDir, libraryPluginsDir: path.join(tmp, 'library'), indexedDbDir: path.join(tmp, 'idb'), allocatorStatePath: stateFile, allowedRoots: [tmp, ws2] });
      const av2 = rpc2.handleAction({ allowedWorkspaceRoots: [tmp, ws2] }, { action: STUDIO_ACTIONS.ASSET_VAULT, workspaceRoot: ws2 });
      assert.equal(av2.ok, true);
      assert.equal(av2.items[0].id, 'shot2');
    } finally {
      fs.rmSync(ws2, { recursive: true, force: true });
    }

    // Studio Bar UI: localStorage fold persistence + Alt+Shift+S + non-destructive stamp append & undo
    const env = makeFakeDom();
    const store = new Map();
    const winListeners = new Map();
    env.win.localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) };
    env.win.addEventListener = (ev, fn) => { if (!winListeners.has(ev)) winListeners.set(ev, []); winListeners.get(ev).push(fn); };
    env.win.removeEventListener = (ev, fn) => { if (winListeners.has(ev)) winListeners.set(ev, winListeners.get(ev).filter((f) => f !== fn)); };

    const ctl = studioBar.createStudioBarController({
      doc: env.doc,
      win: env.win,
      findEditor: () => env.editor,
      studioBarMode: 'swiss',
      allocatorCheckDelayMs: 5,
      repoBridge: (req) => rpc.handleAction(upd, req),
    });
    assert.equal(ctl.mount(), true);

    // Non-destructive stamp append preserves existing draft and enables undo restore
    env.editor.value = '现有草稿内容';
    const stampBtn = env.doc.querySelector('[data-sb-stamp]');
    assert.ok(stampBtn);
    stampBtn.click();
    assert.ok(env.editor.value.startsWith('现有草稿内容\n\n'), 'Stamp must append instead of overwriting existing draft');
    assert.equal(ctl.getDebugState().hasStampUndo, true);
    env.doc.querySelector('[data-sb-act="restore"]').click();
    assert.equal(env.editor.value, '现有草稿内容', 'Restore button must undo stamp append');

    // Empty-draft stamp insert also enables one-click undo back to empty
    env.editor.value = '';
    stampBtn.click();
    assert.ok(env.editor.value.length > 0);
    assert.equal(ctl.getDebugState().hasStampUndo, true, 'Empty-draft stamp insert must expose undo');
    env.doc.querySelector('[data-sb-act="restore"]').click();
    assert.equal(env.editor.value, '', 'Undo after empty-draft stamp insert must clear draft');

    // Alt+Shift+S toggles fold, persists to localStorage & runs GPU compositor morph (no horizontal overflow)
    assert.ok(studioBar.STUDIO_CSS.includes('overflow-x:hidden;overflow-y:auto'));
    const barEl = env.doc.getElementById('ag-prism-swiss-studio-bar');
    const foldAnims = [];
    barEl.animate = (kf, opts) => { foldAnims.push({ kf, opts }); return { cancel() {}, finished: Promise.resolve() }; };
    for (const fn of winListeners.get('keydown') || []) fn({ key: 'S', code: 'KeyS', altKey: true, shiftKey: true, ctrlKey: false, metaKey: false, preventDefault() {}, stopPropagation() {} });
    assert.equal(ctl.getDebugState().collapsed, true);
    assert.equal(store.get('ag-prism-swiss-rail-fold'), '1');
    assert.equal(foldAnims.length, 1, 'Folding Studio Rail must run right-anchored GPU compositor WAAPI morph');
    assert.equal(foldAnims[0].kf[0].translate, '-4px 0');

    // Open Asset Vault & Allocator cards cleanly
    await ctl.openAssetVault();
    assert.equal(ctl.getDebugState().cardOpen, true);
    await ctl.openAllocatorCard(1);
    assert.equal(ctl.getDebugState().cardOpen, true);

    ctl.destroy();
    assert.equal((winListeners.get('keydown') || []).length, 0, 'Destroy must remove Alt+Shift+S listener');
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
});
