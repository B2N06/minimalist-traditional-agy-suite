// Added 2026-12-21 (minimalist-traditional-agy-suite): Unit tests for Personal Swiss Settings Suite (Ch9 + Prism Dock slot).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test from 'node:test';

const require = createRequire(import.meta.url);
const ROOT = path.resolve(import.meta.dirname, '..');
const suite = require(path.join(ROOT, 'src', 'runtime', 'swiss-settings-suite.js'));
const cdp = require(path.join(ROOT, 'cdp.js'));

function makeMiniDom() {
  const mkNode = (tag) => {
    const attrs = new Map();
    const listeners = new Map();
    const n = {
      tagName: String(tag).toUpperCase(),
      children: [],
      parentNode: null,
      style: {},
      textContent: '',
      get id() { return attrs.get('id') || ''; },
      set id(v) { attrs.set('id', String(v)); },
      get className() { return attrs.get('class') || ''; },
      set className(v) { attrs.set('class', String(v)); },
      setAttribute(k, v) { attrs.set(k, String(v)); },
      getAttribute(k) { return attrs.has(k) ? attrs.get(k) : null; },
      hasAttribute(k) { return attrs.has(k); },
      removeAttribute(k) { attrs.delete(k); },
      appendChild(c) { c.parentNode = n; n.children.push(c); return c; },
      insertBefore(c, ref) {
        c.parentNode = n;
        const i = n.children.indexOf(ref);
        if (i >= 0) n.children.splice(i, 0, c);
        else n.children.push(c);
        return c;
      },
      replaceChild(next, old) {
        const i = n.children.indexOf(old);
        if (i >= 0) { next.parentNode = n; old.parentNode = null; n.children[i] = next; }
        return old;
      },
      replaceChildren(...cs) { n.children = []; for (const c of cs) n.appendChild(c); },
      remove() {
        if (!n.parentNode) return;
        const i = n.parentNode.children.indexOf(n);
        if (i >= 0) n.parentNode.children.splice(i, 1);
        n.parentNode = null;
      },
      addEventListener(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, []); listeners.get(ev).push(fn); },
      click() { for (const fn of listeners.get('click') || []) fn({ stopPropagation() {} }); },
      closest(sel) {
        let cur = n;
        while (cur) {
          if (sel.startsWith('.') && (cur.className || '').split(/\s+/).includes(sel.slice(1))) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
      querySelectorAll(sel) {
        const out = [];
        const match = (el) => {
          if (sel === 'h3') return el.tagName === 'H3';
          if (sel === 'span') return el.tagName === 'SPAN';
          if (sel === 'svg') return el.tagName === 'SVG';
          if (sel === 'span:not(.ag-cs-tone-dot)') return el.tagName === 'SPAN' && !(el.className || '').split(/\s+/).includes('ag-cs-tone-dot');
          if (sel.startsWith('.')) return (el.className || '').split(/\s+/).includes(sel.slice(1));
          const am = sel.match(/^\[([a-zA-Z0-9_-]+)(?:="([^"]*)")?\]$/);
          if (am) return el.hasAttribute(am[1]) && (am[2] === undefined || el.getAttribute(am[1]) === am[2]);
          const bm = sel.match(/^button\[([a-zA-Z0-9_-]+)="([^"]*)"\]$/);
          if (bm) return el.tagName === 'BUTTON' && el.getAttribute(bm[1]) === bm[2];
          return false;
        };
        const walk = (cur) => {
          for (const c of cur.children || []) {
            if (match(c)) out.push(c);
            walk(c);
          }
        };
        walk(n);
        return out;
      },
      querySelector(sel) { return n.querySelectorAll(sel)[0] || null; },
      closest(cls) {
        let cur = n;
        while (cur) {
          if (cls.startsWith('.') && (cur.className || '').split(/\s+/).includes(cls.slice(1))) return cur;
          cur = cur.parentNode;
        }
        return null;
      },
    };
    return n;
  };

  const head = mkNode('head');
  const body = mkNode('body');
  const doc = {
    head,
    body,
    createElement: (t) => mkNode(t),
    getElementById(id) {
      for (const root of [head, body]) {
        const stack = [root];
        while (stack.length) {
          const cur = stack.pop();
          if (cur.id === id) return cur;
          for (const c of cur.children || []) stack.push(c);
        }
      }
      return null;
    },
    querySelectorAll(sel) {
      const parts = sel.split(',').map((s) => s.trim()).filter(Boolean);
      const out = [];
      for (const p of parts) {
        out.push(...head.querySelectorAll(p), ...body.querySelectorAll(p));
      }
      return out;
    },
    querySelector(sel) { return doc.querySelectorAll(sel)[0] || null; },
  };
  const win = { document: doc, __agPrismDockSlots: [] };
  doc.defaultView = win;
  return { doc, win, head, body, mkNode };
}

test('1. Personal Swiss Settings Suite mounts personal presets, toggles, hides legacy Obsidian preset row & registers Dock slot', () => {
  const { doc, win, body, mkNode } = makeMiniDom();
  const sec = mkNode('section');
  sec.id = 'ag-cs-settings-sec';
  const h3 = mkNode('h3');
  h3.textContent = 'Obsidian Prism';
  const topDeck = mkNode('div');
  topDeck.className = 'ag-cs-settings-topdeck';
  const oldPreset = mkNode('div');
  oldPreset.className = 'ag-cs-preset-row';
  topDeck.appendChild(oldPreset);
  const legacyRow = mkNode('div');
  legacyRow.className = 'py-2';
  const legacyTitle = mkNode('span');
  legacyTitle.setAttribute('data-k', 't');
  legacyTitle.textContent = 'Home Ripple';
  const legacyBtn = mkNode('button');
  legacyBtn.setAttribute('data-ag-cs-key', 'homeRipple');
  legacyRow.appendChild(legacyTitle);
  legacyRow.appendChild(legacyBtn);
  sec.appendChild(h3);
  sec.appendChild(topDeck);
  sec.appendChild(legacyRow);
  body.appendChild(sec);

  const cfg = {
    palette: 'obsidian',
    themeOverride: 'dark',
    lightPreset: 'alabaster',
    telemetryModule: 'on',
    telemetryQuotaMode: 'both',
    contextGuard: 'on',
    compactThreshold: '80',
    promptEnhancer: 'on',
    hostLocalization: 'auto',
  };
  const patches = [];
  const ctx = {
    doc,
    win,
    lang: 'zh-CN',
    effVal: (k) => cfg[k],
    saveSettingsBatch: (p) => { Object.assign(cfg, p); patches.push(p); },
  };

  assert.equal(suite.sync(sec, ctx), true);
  assert.equal(sec.getAttribute('data-ag-swiss-suite'), '1');
  assert.equal(h3.textContent, '极简传统色antigravity一键插件');
  assert.equal(oldPreset.hasAttribute('hidden'), true);
  assert.equal(legacyRow.getAttribute('data-ag-swiss-legacy-row'), '1');
  assert.ok(doc.getElementById(suite.STYLE_ID), 'Swiss settings style must mount');
  assert.ok(win.__agPrismDockSlots.some((s) => s.id === suite.DOCK_SLOT_ID), 'Dock slot must register');

  // Clicking xuanzhi preset applies full personal light Swiss config (crystal = Xuan Paper in swiss-tokens.js)
  const xuanzhiBtn = sec.querySelector('button[data-ag-swiss-preset="xuanzhi"]');
  assert.ok(xuanzhiBtn);
  xuanzhiBtn.click();
  assert.equal(cfg.themeOverride, 'light');
  assert.equal(cfg.lightPreset, 'crystal');
  assert.equal(cfg.homeRipple, false);
  assert.equal(cfg.promptEnhancer, 'on');
  assert.equal(cfg.contextGuard, 'on');
  assert.equal(cfg.telemetryMetrics, 'five,week,flow,context');

  // Clicking songci preset applies Song Celadon (alabaster = Ruyao in swiss-tokens.js)
  const songciBtn = sec.querySelector('button[data-ag-swiss-preset="songci"]');
  assert.ok(songciBtn);
  songciBtn.click();
  assert.equal(cfg.themeOverride, 'light');
  assert.equal(cfg.lightPreset, 'alabaster');

  // Threshold buttons must match schema.cjs enum (75/80/85/90)
  assert.equal(sec.querySelector('button[data-ag-swiss-threshold="70"]'), null);
  const thBtn = sec.querySelector('button[data-ag-swiss-threshold="75"]');
  assert.ok(thBtn);
  thBtn.click();
  assert.equal(cfg.compactThreshold, '75');
  assert.equal(cfg.contextGuard, 'on');
  const th90Btn = sec.querySelector('button[data-ag-swiss-threshold="90"]');
  assert.ok(th90Btn);
  th90Btn.click();
  assert.equal(cfg.compactThreshold, '90');

  // Refresh Flow button must use safe 32-bit reqId (matching | 0 in rpc-dispatcher) via __agPrismMetricsCall
  let lastMetricsPayload = null;
  win.__agPrismMetricsCall = (raw) => {
    lastMetricsPayload = JSON.parse(raw);
    win.__agPrismMetricsResolve?.(lastMetricsPayload.id | 0, { flowCredits: { ok: true, credits: 53, profile: 'default' } });
  };
  const refBtn = sec.querySelector('button[data-ag-swiss-action="refresh-flow"]');
  assert.ok(refBtn);
  refBtn.click();
  assert.ok(lastMetricsPayload && lastMetricsPayload.input?.flowRefresh === true);
  assert.equal(lastMetricsPayload.id | 0, lastMetricsPayload.id, 'Metrics reqId must survive 32-bit | 0 truncation');
  assert.equal(sec.querySelector('[data-ag-swiss-flow-badge="1"]').textContent, 'Flow 53 cr');

  // Switching to host (原生回退) must restore original h3, unhide legacy presets & strip legacy row tags
  const hostBtn = sec.querySelector('button[data-ag-swiss-preset="host"]');
  assert.ok(hostBtn);
  hostBtn.click();
  assert.equal(cfg.palette, 'host');
  assert.equal(suite.sync(sec, ctx), true);
  assert.equal(h3.textContent, 'Obsidian Prism');
  assert.equal(oldPreset.hasAttribute('hidden'), false);
  assert.equal(legacyRow.getAttribute('data-ag-swiss-legacy-row'), null);
  assert.equal(sec.querySelector('.ag-swiss-legacy-chip'), null);

  // Clean dispose removes style, card, attributes, and Dock slot
  suite.dispose(doc, win);
  assert.equal(doc.getElementById(suite.STYLE_ID), null);
  assert.equal(sec.querySelector('[data-ag-swiss-suite-card="1"]'), null);
  assert.equal(oldPreset.hasAttribute('hidden'), false);
  assert.equal(win.__agPrismDockSlots.some((s) => s.id === suite.DOCK_SLOT_ID), false);
});

test('2. Static safety & channel compilation: 0 innerHTML, 0 CJK in non-CJK locales, <= 40 KB & Ch9 settings bundle within budget', () => {
  const srcPath = path.join(ROOT, 'src', 'runtime', 'swiss-settings-suite.js');
  const buf = fs.readFileSync(srcPath);
  const src = buf.toString('utf8');
  assert.ok(buf.length <= 40960, `swiss-settings-suite.js exceeds 40 KB (${buf.length} B)`);
  assert.ok(src.split('\n').length <= 800, 'swiss-settings-suite.js exceeds 800 lines');
  assert.equal(/innerHTML|outerHTML|insertAdjacentHTML/.test(src), false, 'Must contain 0 HTML sink writes');

  const CJK_RE = /[\u3400-\u9FFF\uF900-\uFAFF]/;
  for (const [k, arr] of Object.entries(suite.I18N)) {
    assert.equal(arr.length, 11, `I18N.${k} must cover all 11 locales`);
    for (let i = 2; i < 11; i++) {
      assert.equal(CJK_RE.test(arr[i]), false, `I18N.${k}[${suite.LOCALES[i]}] leaked CJK: ${arr[i]}`);
    }
  }

  const ch32 = cdp.findChannel('swissSuite');
  const ch32Expr = ch32.build({ ...cdp.DEFAULT_CONFIG }, { noDiskCache: true });
  assert.ok(ch32Expr.includes('__agPrismSwissSettingsSuite'), 'Ch32 swissSuite bundle must include swiss-settings-suite');
  assert.ok(Buffer.byteLength(ch32Expr, 'utf8') <= ch32.budgetBytes, `Ch32 swissSuite bundle exceeds budget`);
  const ch9Expr = cdp.findChannel('settings').build({ ...cdp.DEFAULT_CONFIG }, { noDiskCache: true });
  assert.ok(Buffer.byteLength(ch9Expr, 'utf8') <= cdp.findChannel('settings').budgetBytes, 'Ch9 settings bridge must stay within 8 KB budget');
});

test('3. Settings row copy rewrites Obsidian Prism rows to Swiss Traditional Color plugin copy while preserving controls & tone dots, and restores cleanly on host/dispose', () => {
  const { doc, win, body, mkNode } = makeMiniDom();
  const sec = mkNode('section');
  sec.id = 'ag-cs-settings-sec';
  const h3 = mkNode('h3');
  h3.textContent = 'Obsidian Prism';
  const topDeck = mkNode('div');
  topDeck.className = 'ag-cs-settings-topdeck';
  sec.appendChild(h3);
  sec.appendChild(topDeck);

  const mkRow = (key, title, desc, opts = [], withDot = false) => {
    const row = mkNode('div');
    row.setAttribute('data-ag-cs-row', key);
    const t = mkNode('span');
    t.setAttribute('data-k', 't');
    t.textContent = title;
    const d = mkNode('span');
    d.setAttribute('data-k', 'd');
    d.textContent = desc;
    row.appendChild(t);
    row.appendChild(d);
    const btns = {};
    for (const [val, label] of opts) {
      const b = mkNode('button');
      b.setAttribute('data-ag-cs-key', key);
      b.setAttribute('data-ag-cs-val', val);
      if (withDot) {
        const dot = mkNode('span');
        dot.className = 'ag-cs-tone-dot';
        const lb = mkNode('span');
        lb.textContent = label;
        b.appendChild(dot);
        b.appendChild(lb);
      } else {
        b.textContent = label;
      }
      row.appendChild(b);
      btns[val] = b;
    }
    sec.appendChild(row);
    return { row, t, d, btns };
  };

  const rPal = mkRow('palette', '主题配色方案', 'Obsidian 深空或 Alabaster 暖岩', [['host', '跟随当前主题'], ['warm', 'Alabaster 暖岩'], ['obsidian', 'Obsidian 深空']]);
  const rLight = mkRow('lightPreset', '浅色表面质感', '当前处于深色模式', [['crystal', '白昼冷晶'], ['alabaster', '暖白画册']]);
  const rStyle = mkRow('darkAuraStyle', '深色表面材质', '选择极光折射风格', [['prism', '极夜琉纱'], ['neon', '幽邃光晕']]);
  const rTone = mkRow('accentTone', '强调色倾向', '调节按钮高亮', [['follow', '跟随模型'], ['cobalt', '钴蓝'], ['mono', '极简单色']], true);
  const rAmb = mkRow('ambientIntensity', '环境氛围光浓度', '控制极光不透明度', [['0', '关闭 (0%)'], ['70', '柔和 (70%)']]);
  const rAura = mkRow('darkAura', '深色极光浓度', '调节极光亮度', [['subtle', '静谧'], ['balanced', '均衡'], ['vivid', '绚丽']]);
  body.appendChild(sec);

  const cfg = { palette: 'obsidian', themeOverride: 'dark', lightPreset: 'crystal', accentTone: 'iris', ambientIntensity: '70', darkAura: 'balanced', darkAuraStyle: 'prism' };
  const ctx = { doc, win, lang: 'zh-CN', effVal: (k) => cfg[k], saveSettingsBatch: (p) => Object.assign(cfg, p) };

  assert.equal(suite.sync(sec, ctx), true);
  assert.equal(sec.querySelector('[data-ag-swiss-suite-card="1"]').getAttribute('data-sw-ac'), 'iris', 'Settings card must mirror active accentTone');
  assert.ok(doc.getElementById(suite.STYLE_ID).textContent.includes('var(--sw-ac)'), 'Settings card & active buttons must bind to --sw-ac');
  assert.equal(rPal.t.textContent, '套件配色基调');
  assert.equal(rPal.btns.obsidian.textContent, '玄墨宣纸');
  assert.equal(rPal.btns.warm.textContent, '焦茶暖墨');
  assert.equal(rLight.t.textContent, '浅色传统纸瓷质感');
  assert.ok(rLight.d.textContent.includes('当前处于玄墨暗色'));
  assert.equal(rLight.btns.crystal.textContent, '宣纸素白');
  assert.equal(rLight.btns.alabaster.textContent, '宋瓷汝窑');
  assert.equal(rStyle.t.textContent, '瑞士方块阵列风格');
  assert.equal(rStyle.row.getAttribute('data-ag-swiss-legacy-row'), null, 'darkAuraStyle is now live, not dimmed legacy');
  assert.equal(rAmb.t.textContent, '聊天方块背景透明度');
  assert.equal(rAmb.row.getAttribute('data-ag-swiss-legacy-row'), null, 'ambientIntensity is now live, not dimmed legacy');
  assert.equal(rAura.t.textContent, '方块动效活跃度');
  assert.equal(rAura.row.getAttribute('data-ag-swiss-legacy-row'), null, 'darkAura is now live, not dimmed legacy');
  // Tone dot child must survive accentTone label rewrite
  assert.equal(rTone.btns.cobalt.children[0].className, 'ag-cs-tone-dot');
  assert.equal(rTone.btns.cobalt.children[1].textContent, '花青靛');

  // Switching themeOverride to light updates lightPreset description accordingly
  cfg.themeOverride = 'light';
  suite.sync(sec, ctx);
  assert.ok(rLight.d.textContent.includes('宣纸素白与宋瓷汝窑青白'));

  // Switching to host restores every original Obsidian Prism label cleanly
  cfg.palette = 'host';
  suite.sync(sec, ctx);
  assert.equal(rPal.t.textContent, '主题配色方案');
  assert.equal(rPal.btns.obsidian.textContent, 'Obsidian 深空');
  assert.equal(rStyle.t.textContent, '深色表面材质');
  assert.equal(rAmb.t.textContent, '环境氛围光浓度');
  assert.equal(rTone.btns.cobalt.children[1].textContent, '钴蓝');

  suite.dispose(doc, win);
});

test('4. Collapsed Settings header, GitHub Swiss SVG brand mark (logo.svg / brand-mark-svg.js / Dock trigger), and Dock i18n use suite branding', () => {
  // 4a) GitHub Swiss Traditional-Color SVG colors (#F7F4ED paper, #1E1D1B ink, #7A2432 burgundy, #35566B/#3B5E4B/#87562B bars)
  const logoSvg = fs.readFileSync(path.join(ROOT, 'assets', 'logo.svg'), 'utf8');
  const brandMarkJs = fs.readFileSync(path.join(ROOT, 'assets', 'brand-mark-svg.js'), 'utf8');
  const pluginJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'plugin.json'), 'utf8'));
  for (const hex of ['#F7F4ED', '#1E1D1B', '#7A2432', '#35566B', '#3B5E4B', '#87562B']) {
    assert.ok(logoSvg.includes(hex), `logo.svg missing traditional color ${hex}`);
    assert.ok(brandMarkJs.includes(hex), `brand-mark-svg.js missing traditional color ${hex}`);
  }
  assert.equal(logoSvg.includes('#FBBC04'), false, 'logo.svg must not retain legacy prism rainbow icon');
  assert.equal(brandMarkJs.includes('#FBBC04'), false, 'brand-mark-svg.js must not retain legacy prism rainbow icon');
  assert.ok(brandMarkJs.includes('ag-cs-brand-logo-svg'), 'brand-mark-svg.js must retain ag-cs-brand-logo-svg class');
  assert.equal(pluginJson.displayName, '极简传统色antigravity一键插件');

  // 4b) formatSummary rewrites collapsed summary & syncHeader rewrites collapsed h3 + brand mark + About title
  const { doc, win, body, mkNode } = makeMiniDom();
  const sec = mkNode('section');
  sec.id = 'ag-cs-settings-sec';
  const bm = mkNode('span');
  bm.className = 'ag-cs-settings-brand-mark';
  const h3 = mkNode('h3');
  h3.textContent = 'Obsidian Prism · 黑曜棱镜';
  const aboutWrap = mkNode('div');
  aboutWrap.className = 'ag-cs-about-repo-info';
  const aboutSpan = mkNode('span');
  aboutSpan.textContent = 'Obsidian Prism v1.0.9-beta.10';
  aboutWrap.appendChild(aboutSpan);
  sec.appendChild(bm);
  sec.appendChild(h3);
  sec.appendChild(aboutWrap);
  body.appendChild(sec);

  const summaryZh = suite.formatSummary('obsidian', 'alabaster', 'standard', {
    optObsidian: 'Obsidian 深空',
    optLightAlabaster: '暖白画册',
    optMotionStandard: '标准',
  });
  assert.equal(summaryZh, '玄墨宣纸 · 宋瓷汝窑 · 标准');
  assert.equal(suite.syncHeader('obsidian', doc, 'zh-CN'), true);
  assert.equal(sec.getAttribute('data-ag-swiss-suite'), '1');
  assert.equal(h3.textContent, '极简传统色antigravity一键插件');
  assert.equal(aboutSpan.textContent, '极简传统色antigravity一键插件 v1.0.9-beta.10');
  assert.ok(bm.querySelector('[data-swiss-mark="1"]'), 'Collapsed brand mark must mount Swiss vector SVG');

  // Host palette restores original collapsed summary & title
  const summaryHost = suite.formatSummary('host', 'alabaster', 'standard', {
    optHost: '跟随当前主题',
    optLightAlabaster: '暖白画册',
    optMotionStandard: '标准',
  });
  assert.equal(summaryHost, '跟随当前主题 · 暖白画册 · 标准');
  assert.equal(suite.syncHeader('host', doc, 'zh-CN'), true);
  assert.equal(h3.textContent, 'Obsidian Prism · 黑曜棱镜');

  // 4c) Ch32 swiss-brand-runtime stamps GitHub Swiss icon onto Dock trigger & restores cleanly; Dock CJK/Latin i18n use suite branding with 0 CJK in Latin
  const brandRuntime = require(path.join(ROOT, 'src', 'runtime', 'swiss-brand-runtime.js'));
  const trigBtn = mkNode('button');
  trigBtn.setAttribute('data-testid', 'ag-prism-dock-trigger');
  const origSvg = mkNode('svg');
  trigBtn.appendChild(origSvg);
  body.appendChild(trigBtn);
  win.__agPrismSwissSettingsSuite = suite;
  brandRuntime.stampDockIcons(doc, win, true);
  assert.ok(trigBtn.querySelector('[data-ag-swiss-brand-icon="1"]'), 'Dock trigger must receive GitHub Swiss vector icon');
  assert.equal(origSvg.hidden, true, 'Original Dock trigger SVG must be hidden while Swiss icon active');
  brandRuntime.dispose(doc, win);
  assert.equal(trigBtn.querySelector('[data-ag-swiss-brand-icon="1"]'), null, 'Dispose must remove stamped Swiss icon');
  assert.equal(origSvg.hidden, false, 'Dispose must restore original Dock trigger SVG');

  const dockOverrides = require(path.join(ROOT, 'src', 'runtime', 'swiss-dock-overrides.js'));
  const dockCjk = require(path.join(ROOT, 'vendor', 'prism-dock', 'dock-i18n-cjk.js'));
  const dockLatin = require(path.join(ROOT, 'vendor', 'prism-dock', 'dock-i18n-latin.js'));
  const dockSpec = require(path.join(ROOT, 'vendor', 'prism-dock', 'dock-specimen.js'));
  const wpHud = require(path.join(ROOT, 'vendor', 'wallpaper', 'hud-i18n.js'));
  const wpSet = require(path.join(ROOT, 'vendor', 'wallpaper', 'settings-ui-i18n.js'));
  win.__agPrismDockI18n = dockCjk;
  win.__agPrismDockSpecimen = dockSpec;
  win.__agPrismWallpaperHudI18n = wpHud;
  win.__agPrismWallpaperSettingsI18n = wpSet;
  const origDockTitle = dockCjk.packs['zh-CN'].dockTitle;
  const origEnTitle = dockLatin.packs.en.dockTitle;
  dockOverrides.sync(win, true);
  assert.equal(dockCjk.packs['zh-CN'].dockTitle, '极简传统色控制栏');
  assert.equal(dockCjk.packs['zh-CN']['ao.obs'], '玄墨宣纸');
  assert.equal(dockCjk.packs['zh-CN']['ao.alab'], '宋瓷汝窑');
  assert.equal(dockLatin.packs.en.dockTitle, 'Swiss Traditional Dock');
  assert.equal(/[\u3400-\u9FFF]/.test(JSON.stringify(dockLatin.packs.en)), false, 'Latin Dock pack must contain 0 CJK');
  assert.equal(wpHud.HUD_I18N['zh-CN'].studioTip, '打开极简传统色壁纸面板');
  assert.equal(wpSet.WALLPAPER_I18N['zh-CN'].worldBlinds, '宣纸朱砂');
  assert.equal(win.__agPrismDockSpecimen.__agSwissWrapped, true, 'Specimen must be wrapped in Swiss mode');
  dockOverrides.dispose(win);
  assert.equal(dockCjk.packs['zh-CN'].dockTitle, origDockTitle, 'Dispose must restore upstream Dock zh-CN title');
  assert.equal(dockLatin.packs.en.dockTitle, origEnTitle, 'Dispose must restore upstream Dock en title');
  assert.equal(win.__agPrismDockSpecimen, dockSpec, 'Dispose must restore original frozen Specimen object');

  suite.dispose(doc, win);
});

test('5. Swiss Traditional-Color presets completely replace Obsidian Theme Gallery, Built-in Wallpapers & Factory Defaults', async () => {
  const { doc, win, body, mkNode } = makeMiniDom();
  if (!doc.documentElement) doc.documentElement = mkNode('html');
  doc.createTextNode = (txt) => { const t = mkNode('#text'); t.textContent = String(txt ?? ''); return t; };
  const covers = require(path.join(ROOT, 'vendor', 'prism-dock', 'dock-theme-covers.js'));
  const gallery = require(path.join(ROOT, 'vendor', 'prism-dock', 'dock-theme-gallery.js'));
  win.__agPrismThemeCovers = covers;

  const cfg = {
    themeId: 'classic',
    palette: 'obsidian',
    themeOverride: 'dark',
    lightPreset: 'alabaster',
  };
  const hostEl = mkNode('div');
  body.appendChild(hostEl);
  let patched = null;
  gallery.renderThemeGallery(
    {
      doc,
      win,
      state: { lang: 'zh-CN', config: cfg },
      config: cfg,
      patchConfig: (p) => { patched = p; Object.assign(cfg, p); return Promise.resolve({ ok: true }); },
      refresh: () => {},
    },
    hostEl,
    {}
  );

  const cards = hostEl.querySelectorAll('.pd-theme-card').map((c) => c.getAttribute('data-theme-id'));
  assert.deepEqual(cards, ['xuanmo', 'xuanzhi', 'songci', 'jiaocha', 'host']);
  assert.equal(hostEl.querySelector('[data-theme-id="borealis"]'), null, 'Borealis card must be removed');
  assert.equal(hostEl.querySelector('[data-theme-id="classic"]'), null, 'Classic Obsidian card must be removed');
  assert.equal(hostEl.querySelector('[data-testid="pd-theme-auto-update-card"]'), null, 'Auto-update DLC card must be removed');

  const xuanzhiBtn = hostEl.querySelector('[data-testid="pd-theme-enable-xuanzhi"]');
  assert.ok(xuanzhiBtn, 'Xuan Paper enable button must exist');
  xuanzhiBtn.click();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal(patched?.themeOverride, 'light');
  assert.equal(patched?.lightPreset, 'crystal');
  assert.equal(patched?.homeRipple, false);
  assert.equal(patched?.mascot, 'off');

  // Verify race-free theme switch when setThemeMode + active wallpaper are present
  const wpCalls = [];
  const modeCalls = [];
  let batchNoOverride = null;
  doc.documentElement.setAttribute('data-ag-prism-wallpaper', 'on');
  doc.documentElement.setAttribute('data-ag-wp-live', 'dark');
  const hostEl2 = doc.createElement('div');
  body.appendChild(hostEl2);
  const st2 = { lang: 'zh-CN', config: { ...cfg, palette: 'obsidian', themeOverride: 'dark' }, wallpaper: { enabled: true, config: { enabled: true } } };
  gallery.renderThemeGallery(
    {
      doc,
      win,
      state: st2,
      config: st2.config,
      patchConfig: (p) => { batchNoOverride = p; return Promise.resolve({ ok: true }); },
      setThemeMode: (m) => { modeCalls.push(m); return Promise.resolve({ ok: true, themeOverride: m }); },
      callWallpaper: (act, pay) => { wpCalls.push({ act, pay }); return Promise.resolve({ ok: true }); },
      refresh: () => {},
    },
    hostEl2,
    {}
  );
  const songciEnable = hostEl2.querySelector('[data-testid="pd-theme-enable-songci"]');
  assert.ok(songciEnable);
  songciEnable.click();
  await new Promise((r) => setTimeout(r, 5));
  assert.equal('themeOverride' in (batchNoOverride || {}), false, 'Must not double-patch themeOverride when setThemeMode handles it');
  assert.equal(batchNoOverride?.lightPreset, 'alabaster');
  assert.equal(batchNoOverride?.accentTone, 'cobalt');
  assert.deepEqual(modeCalls, ['light']);
  assert.equal(wpCalls.length, 1);
  assert.equal(wpCalls[0].pay.enabled, false, 'Activating Swiss theme must disable active wallpaper');
  assert.equal(doc.documentElement.getAttribute('data-ag-prism-wallpaper'), null);
  assert.equal(st2.wallpaper.enabled, false, 'ctx.state.wallpaper.enabled must sync to false immediately');
  assert.equal(st2.wallpaper.config.enabled, false, 'ctx.state.wallpaper.config.enabled must sync to false immediately');

  // Same-polarity Dock slot preset switch (xuanmo -> jiaocha) must NOT suppress Dock rerender
  const dockSlotCalls = [];
  win.__agPrismToggleTheme = (m) => ({ ok: true, themeOverride: m });
  const slotHost = mkNode('div');
  body.appendChild(slotHost);
  suite.registerDockSlot(win);
  const slotEntry = win.__agPrismDockSlots.find((s) => s.id === suite.DOCK_SLOT_ID);
  assert.ok(slotEntry);
  slotEntry.render(slotHost, {
    doc,
    win,
    state: { lang: 'zh-CN', config: { ...cfg, palette: 'obsidian', themeOverride: 'dark', promptEnhancer: 'on', contextGuard: 'on' } },
    patchConfig: (p, opt) => { dockSlotCalls.push({ p, opt }); return Promise.resolve({ ok: true }); },
  });
  const jiaochaBtn = slotHost.querySelector('button[data-ag-swiss-preset="jiaocha"]');
  assert.ok(jiaochaBtn);
  jiaochaBtn.click();
  assert.equal(dockSlotCalls.length, 1);
  assert.equal(dockSlotCalls[0].p.palette, 'warm');
  assert.equal(dockSlotCalls[0].opt, undefined, 'Same-polarity preset switch must not suppress Dock rerender');
  delete win.__agPrismToggleTheme;

  const dockOverrides2 = require(path.join(ROOT, 'src', 'runtime', 'swiss-dock-overrides.js'));
  const dockI18nObj = require(path.join(ROOT, 'vendor', 'prism-dock', 'dock-i18n-cjk.js'));
  win.__agPrismDockI18n = dockI18nObj;
  dockOverrides2.sync(win, true);
  const dockCjk = dockI18nObj.packs['zh-CN'];
  assert.equal(dockCjk.wpWorldCaustics, '玄墨勃艮第');
  assert.equal(dockCjk.wpWorldBlinds, '宣纸朱砂');
  assert.equal(dockCjk.wpWorldMica, '宋瓷青釉');
  assert.equal(dockCjk.wpWorldFacets, '松烟赭石');
  assert.equal(dockCjk.wpWorldMeridian, '花青银朱');
  dockOverrides2.dispose(win);

  const schema = require(path.join(ROOT, 'src', 'config', 'schema.cjs'));
  assert.equal(schema.DEFAULT_CONFIG.homeRipple, false);
  assert.equal(schema.DEFAULT_CONFIG.homeGlow, false);
  assert.equal(schema.DEFAULT_CONFIG.mascot, 'off');
  assert.equal(schema.DEFAULT_CONFIG.ambientIntensity, '70');
  assert.equal(schema.DEFAULT_CONFIG.darkAura, 'balanced');
  assert.equal(schema.DEFAULT_CONFIG.promptEnhancer, 'on');
  assert.equal(schema.DEFAULT_CONFIG.contextGuard, 'on');
  assert.equal(schema.DEFAULT_CONFIG.telemetryModule, 'on');
  assert.equal(schema.DEFAULT_CONFIG.telemetryQuotaMode, 'both');
  assert.equal(schema.DEFAULT_CONFIG.themeAutoUpdate, false);
  assert.equal(schema.DEFAULT_CONFIG.showDownloadableContent, false);

  // Round 2 regression: direct dispose() from active Swiss state restores original brand mark & rewritten copy
  const sec2 = mkNode('section');
  sec2.id = 'ag-cs-settings-sec';
  const h3b = mkNode('h3');
  h3b.textContent = 'Obsidian Prism';
  const bm = mkNode('span');
  bm.className = 'ag-cs-settings-brand-mark';
  const origSvg = mkNode('svg');
  bm.appendChild(origSvg);
  sec2.appendChild(bm);
  sec2.appendChild(h3b);
  body.appendChild(sec2);
  suite.sync(sec2, { doc, win, lang: 'zh-CN', effVal: (k) => ({ ...cfg, palette: 'obsidian' }[k]) });
  assert.equal(h3b.textContent, suite.I18N.brand[0]);
  assert.equal(origSvg.hidden, true);
  assert.ok(bm.querySelector('[data-swiss-mark="1"]'));
  suite.dispose(doc, win);
  assert.equal(h3b.textContent, 'Obsidian Prism');
  assert.equal(origSvg.hidden, false);
  assert.equal(bm.querySelector('[data-swiss-mark="1"]'), null);
});

test('6. Allocator status badge fans out pending RPC to rebuilt card & dispose cleans doc.defaultView', async () => {
  const { doc, win, body, mkNode } = makeMiniDom();
  let resolveRpc = null;
  let calls = 0;
  win.__agPrismRepoBridge = (req) => {
    if (req.action === 'studio.allocatorStatus') {
      calls += 1;
      return new Promise((r) => { resolveRpc = r; });
    }
    return Promise.resolve({ ok: false });
  };

  const makeSec = () => {
    const sec = mkNode('section');
    sec.id = 'ag-cs-settings-sec';
    const topDeck = mkNode('div');
    topDeck.className = 'ag-cs-settings-topdeck';
    sec.appendChild(topDeck);
    return sec;
  };
  const sec = makeSec();
  body.appendChild(sec);

  suite.sync(sec, { doc, win, lang: 'zh-CN', effVal: (k) => ({ palette: 'obsidian', compactThreshold: '80' }[k]) });
  // Rebuild card while studio.allocatorStatus RPC is still pending
  suite.sync(sec, { doc, win, lang: 'zh-CN', effVal: (k) => ({ palette: 'obsidian', compactThreshold: '85' }[k]) });
  assert.equal(calls, 1, 'Pending allocatorStatus RPC must be deduplicated');

  const liveBadge = sec.querySelector('[data-ag-swiss-alloc-badge="1"]');
  assert.ok(liveBadge);
  liveBadge.isConnected = true;
  resolveRpc({ ok: true, cycle: { due: true, hasActionable: true }, hygiene: { scan: { reclaimableMB: 12.5 } } });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(liveBadge.getAttribute('data-warn'), '1', 'Rebuilt live badge must receive pending RPC completion');
  assert.ok(liveBadge.textContent.includes('12.5 MB'));

  // dispose(doc) without explicit win cleans doc.defaultView cache
  suite.dispose(doc);
});
