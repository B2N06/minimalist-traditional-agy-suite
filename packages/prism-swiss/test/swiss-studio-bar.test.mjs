import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';

import { mergeHostPlanFlowCredits } from '../src/daemon/flow-credits-rpc.mjs';
import { STUDIO_ACTIONS, createPersonalStudioBridgeRpc } from '../src/daemon/personal-studio-bridge-rpc.mjs';
import { executeRepoAction } from '../src/daemon/repo-update-coordinator.mjs';

const require = createRequire(import.meta.url);
const PKG_ROOT = path.resolve(import.meta.dirname, '..');
const builders = require(path.join(PKG_ROOT, 'src', 'channels', 'builders-ch23-ch24.cjs'));
const studioBar = require(path.join(PKG_ROOT, 'vendor', 'prompt-enhancer', 'swiss-studio-bar.js'));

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
    get isConnected() { let c = this; while (c) { if (c === root) return true; c = c.parentNode; } return false; }
    setAttribute(k, v) { this.attrs.set(String(k), String(v)); }
    getAttribute(k) { return this.attrs.has(String(k)) ? this.attrs.get(String(k)) : null; }
    hasAttribute(k) { return this.attrs.has(String(k)); }
    appendChild(ch) { ch.parentNode = this; this.children.push(ch); return ch; }
    insertBefore(ch, ref) { ch.parentNode = this; const i = this.children.indexOf(ref); if (i >= 0) this.children.splice(i, 0, ch); else this.children.push(ch); return ch; }
    remove() { if (!this.parentNode) return; const i = this.parentNode.children.indexOf(this); if (i >= 0) this.parentNode.children.splice(i, 1); this.parentNode = null; }
    addEventListener(ev, fn) { if (!this.listeners.has(ev)) this.listeners.set(ev, []); this.listeners.get(ev).push(fn); }
    click() { for (const fn of this.listeners.get('click') || []) fn({ preventDefault() {}, stopPropagation() {} }); }
    dispatchEvent() { return true; }
    querySelectorAll(sel) {
      const out = [];
      const walk = (n) => {
        for (const c of n.children) {
          if (sel.startsWith('#') && c.id === sel.slice(1)) out.push(c);
          else if (sel.startsWith('[')) {
            const m = /^\[([^=\]]+)(?:="([^"]*)")?\]$/.exec(sel);
            if (m && c.hasAttribute(m[1]) && (m[2] === undefined || c.getAttribute(m[1]) === m[2])) out.push(c);
          }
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
  const box = new El('div');
  box.setAttribute('data-testid', 'agent-input-box');
  const editor = new El('textarea');
  box.appendChild(editor);
  body.appendChild(box);
  root.appendChild(head);
  root.appendChild(body);
  const doc = {
    title: '视频 - Antigravity',
    documentElement: root,
    head,
    body,
    createElement: (t) => new El(t),
    getElementById: (id) => root.querySelector(`#${id}`),
    querySelector: (s) => root.querySelector(s),
    querySelectorAll: (s) => root.querySelectorAll(s),
  };
  let copied = '';
  const win = { document: doc, navigator: { clipboard: { writeText: async (t) => { copied = t; } } } };
  return { doc, win, editor, box, getCopied: () => copied };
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

  // 4-Media chooser opens "每次询问" card & writes engine directive
  await ctl.runMediaChooser('video');
  const flowOpt = env.doc.querySelector('[data-sb-media-opt="flow"]');
  assert.ok(flowOpt);
  flowOpt.click();
  assert.ok(env.editor.value.includes('Google Flow'));

  ctl.destroy();
  assert.equal(ctl.getDebugState().mounted, false);
});

test('3. Ch23 compiled bundle stays within 65,536 B across all locales, cleans up with 0 residue & Flow credits merges n2ns/antigravity-panel fallback', () => {
  for (const lang of ['auto', 'zh-CN', 'en', 'tr']) {
    const code = builders.buildPromptEnhancerChannel({ promptEnhancer: 'on', language: lang }, { noCache: true });
    assert.ok(Buffer.byteLength(code, 'utf8') <= 65536, `Ch23 (${lang}) exceeded 65,536 B`);
  }

  const env = makeFakeDom();
  const ch23 = builders.buildPromptEnhancerChannel({ promptEnhancer: 'on', language: 'en' }, { noCache: true });
  const ctx = vm.createContext({ document: env.doc, navigator: { language: 'en' }, location: { pathname: '/' }, setTimeout, clearTimeout, setInterval, clearInterval, console });
  ctx.globalThis = ctx;
  ctx.window = ctx;
  ctx.top = ctx;
  ctx.self = ctx;
  vm.runInContext(ch23, ctx);
  assert.ok(ctx.__agPrismSwissStudioBar, 'Ch23 must register __agPrismSwissStudioBar');

  const rm = vm.runInContext(builders.PROMPT_ENHANCER_REMOVE_EXPRESSION, ctx);
  assert.equal(rm.ok, true);
  assert.equal(ctx.__agPrismSwissStudioBar, undefined, 'Ch23 teardown must remove __agPrismSwissStudioBar');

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
