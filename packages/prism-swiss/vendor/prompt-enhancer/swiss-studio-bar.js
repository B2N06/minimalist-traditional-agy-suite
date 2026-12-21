// Added 2026-12-16 (prism-swiss): Ch23 Swiss Studio Bar — Project Stamps (P2), Gemini Split & Dual-Column Guide (P3), 4-Media Router (P4).
// Pure DOM (zero HTML-string writes, zero CSS blur or backdrop-filter), auto-mounts only in Swiss mode, cleans up cleanly on teardown.
(function (R, F) {
  const api = F(R), k = '__agPrismSwissStudioBar';
  R && (R[k] = api);
  typeof window < 'u' && (window[k] = api);
  typeof module < 'u' && module.exports && (module.exports = api);
})(typeof globalThis < 'u' ? globalThis : window, function (G) {
  'use strict';
  const BAR_ID = 'ag-prism-swiss-studio-bar', CSS_ID = BAR_ID + '-css', CARD_ID = BAR_ID + '-card';
  const STUDIO_CSS = '.ag-sb,.ag-sb-c{border:1px solid var(--s-border-hairline,#D5CEC0);border-radius:2px;backdrop-filter:none!important;box-shadow:none!important;font:11.5px/1.35 sans-serif;font-variant-numeric:tabular-nums;pointer-events:auto!important}.ag-sb{position:relative;z-index:20;display:flex;flex-wrap:wrap;align-items:center;gap:5px;padding:4px 8px;margin:0 0 6px;background:var(--s-surface-card,#FAF8F3);color:var(--s-text-primary,#1E1D1B);--a-burgundy:#7A2432;--a-zhuqing:#3B5E4B;--a-zheshi:#87562B;--a-huaqing:#35566B}[data-ag-cs-theme="dark"] .ag-sb,[data-ag-cs-theme="dark"] .ag-sb-c{background:var(--s-surface-card,#1C1A18);color:var(--s-text-primary,#E8E3D9);border-color:var(--s-border-hairline,#3A3530);--a-burgundy:#CE6A7B;--a-zhuqing:#78A68C;--a-zheshi:#D49B6A;--a-huaqing:#6B9AB8}.ag-sb-p{position:relative;border:1px solid var(--s-border-hairline,#D5CEC0);background:var(--s-surface-sidebar,#EFEAE0);color:inherit;padding:2px 7px;border-radius:2px;cursor:pointer;font-size:11px;pointer-events:auto!important;transition:transform .2s cubic-bezier(.22,1,.36,1)}[data-ag-cs-theme="dark"] .ag-sb-p,[data-ag-cs-theme="dark"] .ag-sb-col{background:var(--s-surface-sidebar,#25221F);border-color:var(--s-border-hairline,#3A3530)}.ag-sb-p::after{content:"";position:absolute;inset:auto 0 0;height:2px;background:var(--ac,var(--a-burgundy));transform:scaleX(0);transform-origin:0 50%;transition:transform .22s cubic-bezier(.22,1,.36,1)}.ag-sb-p:hover::after,.ag-sb-p:focus-visible::after{transform:scaleX(1)}.ag-sb-sep{width:1px;height:14px;background:var(--s-border-hairline,#D5CEC0);margin:0 2px}.ag-sb-c{position:fixed;right:18px;bottom:148px;z-index:2147483000!important;width:min(560px,92vw);max-height:70vh;overflow:auto;padding:10px 12px;background:var(--s-surface-card,#FAF8F3);color:var(--s-text-primary,#1E1D1B);pointer-events:auto!important}.ag-sb-g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0}.ag-sb-col{border:1px solid var(--s-border-hairline,#D5CEC0);padding:8px;background:var(--s-surface-sidebar,#EFEAE0)}.ag-sb-h{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid var(--a-burgundy,#7A2432);padding-bottom:4px;font-weight:600}.ag-sb-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:flex-end;margin-top:8px}@media(prefers-reduced-motion:reduce){.ag-sb-p,.ag-sb-p::after{transition:none}}';
  const DEF_STAMPS = [
    { id: 'prompt-guide', label: '提示词导读', accent: 'burgundy', prompt: '请优化当前任务提示词，并给出关键背景概念与执行前注意事项。' },
    { id: 'plan-slice', label: '切片规划', accent: 'huaqing', prompt: '请将当前需求拆解为可独立验证的最小垂直切片，并明确验收门禁。' },
    { id: 'code-review', label: '代码复核', accent: 'zhuqing', prompt: '请从正确性、安全性、性能与可维护性四个维度复核当前改动。' },
    { id: 'handoff-now', label: '交接归档', accent: 'zheshi', prompt: '请更新 HANDOFF.md（<=80 行、零密钥）以便跨会话无损续接。' },
  ];
  const MEDIA_BTNS = [
    ['image', '图', 'burgundy'],
    ['video', '视', 'huaqing'],
    ['ppt', 'PPT', 'zheshi'],
    ['music', '乐', 'zhuqing'],
  ];

  const isSwiss = (d, o = {}) => o.studioBarMode === 'swiss' || !!(d?.documentElement?.hasAttribute?.('data-ag-swiss-kinetic') && d.documentElement.getAttribute?.('data-ag-cs-palette') !== 'host');

  function createStudioBarController(opts = {}) {
    const W = opts.win || G, D = opts.doc || W?.document;
    let destroyed = !1, barEl = null, styleEl = null, cardEl = null, cardKey = '', mountedHost = null, cardCleanups = [], stamps = DEF_STAMPS.slice(), lastGuide = null;

    const mk = (tag, cls, text, parent) => {
      const e = D.createElement(tag);
      if (cls) e.className = cls;
      if (text != null) e.textContent = String(text);
      if (parent) parent.appendChild(e);
      return e;
    };
    const own = (e) => { e.setAttribute('data-ag-prism-pe-owned', '1'); return e; };
    const callRepo = (action, data = {}) => {
      const b = opts.repoBridge || W?.__agPrismRepoBridge;
      const p = { action, input: { ...data } };
      return typeof b === 'function' ? Promise.resolve(b(p)) : b?.call ? Promise.resolve(b.call(p)) : Promise.resolve({ ok: !1, reason: 'repo_bridge_unavailable' });
    };
    const clipForRepoJson = (s, maxJsonChars = 2400) => {
      const str = String(s || '');
      try {
        if (JSON.stringify(str).length <= maxJsonChars) return str;
      } catch {
        return str.slice(0, 600);
      }
      let lo = 0, hi = str.length;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (JSON.stringify(str.slice(0, mid)).length <= maxJsonChars) lo = mid;
        else hi = mid - 1;
      }
      return str.slice(0, lo);
    };
    const copyText = async (x) => {
      if (!x) return !1;
      try { if (W?.navigator?.clipboard?.writeText) { await W.navigator.clipboard.writeText(x); return !0; } } catch {}
      try {
        const a = D?.execCommand && D.createElement?.('textarea');
        if (a) { a.value = x; a.readOnly = !0; a.style && (a.style.cssText = 'position:fixed;opacity:0'); (D.body || D.documentElement)?.appendChild?.(a); try { a.select?.(); return Boolean(D.execCommand('copy')); } finally { a.remove?.(); } }
      } catch {}
      return !1;
    };
    const findEditor = () => opts.findEditor?.() || D?.querySelector?.('[data-testid="agent-input-box"] textarea, [data-testid="agent-input-box"] [contenteditable="true"], [data-lexical-editor="true"]');
    const readDraft = () => {
      if (typeof opts.readDraft === 'function') return String(opts.readDraft() || '').trim();
      const ed = findEditor();
      if (!ed) return '';
      return String((ed.tagName === 'TEXTAREA' || ed.tagName === 'INPUT' ? ed.value : ed.textContent) || '').trim();
    };
    const writeDraft = (text) => {
      if (typeof opts.writeDraft === 'function') return opts.writeDraft(text);
      const ed = findEditor();
      if (!ed) return !1;
      if (ed.tagName === 'TEXTAREA' || ed.tagName === 'INPUT') ed.value = text;
      else ed.textContent = text;
      try { ed.dispatchEvent?.(new (W.Event || Event)('input', { bubbles: !0 })); } catch {}
      return !0;
    };
    const bindBtn = (btn, fn) => {
      const stop = (ev) => { ev?.preventDefault?.(); ev?.stopPropagation?.(); };
      btn.addEventListener('pointerdown', stop);
      btn.addEventListener('click', (ev) => { stop(ev); fn(ev); });
      return btn;
    };
    const clearCardListeners = () => { while (cardCleanups.length) { try { cardCleanups.pop()(); } catch {} } };
    const closeCard = () => {
      clearCardListeners();
      try { cardEl?.remove?.(); } catch {}
      cardEl = null;
      cardKey = '';
    };

    const openCard = (title, buildBody, key = '') => {
      closeCard();
      if (destroyed || !D) return null;
      const mountRoot = D.body || D.documentElement;
      if (!mountRoot) return null;
      cardKey = String(key || '');
      cardEl = own(mk('div', 'ag-sb-c', null, mountRoot));
      cardEl.setAttribute('id', CARD_ID);
      cardEl.setAttribute('data-testid', CARD_ID);
      cardEl.setAttribute('role', 'dialog');
      if (cardEl.style) { cardEl.style.pointerEvents = 'auto'; }
      const hdr = mk('div', 'ag-sb-h', null, cardEl);
      mk('span', '', title, hdr);
      const clsBtn = mk('button', 'ag-sb-p', '关闭', hdr);
      clsBtn.type = 'button';
      clsBtn.setAttribute('data-sb-act', 'close-card');
      bindBtn(clsBtn, closeCard);
      buildBody(cardEl);

      if (typeof D.addEventListener === 'function') {
        const onKey = (ev) => {
          if (ev?.key === 'Escape' && cardEl) { ev.preventDefault?.(); ev.stopPropagation?.(); closeCard(); }
        };
        D.addEventListener('keydown', onKey, true);
        cardCleanups.push(() => D.removeEventListener?.('keydown', onKey, true));

        const onOutside = (ev) => {
          if (!cardEl) return;
          const t = ev?.target;
          if (t && (cardEl.contains?.(t) || barEl?.contains?.(t))) return;
          closeCard();
        };
        const armTimer = setTimeout(() => {
          if (destroyed || !cardEl) return;
          D.addEventListener('pointerdown', onOutside, true);
          cardCleanups.push(() => D.removeEventListener?.('pointerdown', onOutside, true));
        }, 0);
        armTimer?.unref?.();
        cardCleanups.push(() => clearTimeout(armTimer));
      }
      return cardEl;
    };

    const showRpcError = (title, res, key) => {
      const reason = String(res?.reason || res?.error || (res?.timeout ? 'rpc_timeout' : 'bridge_offline'));
      openCard(title, (root) => {
        mk('div', 'ag-sb-col', `操作未完成：${reason}（请确认守护进程在线后重试）`, root);
      }, key);
    };

    const runPromptGuide = async (overrideText = '') => {
      if (cardEl && cardKey === 'prompt-guide' && !overrideText) { closeCard(); return { ok: !0, toggledClosed: !0 }; }
      const draft = clipForRepoJson(overrideText || readDraft(), 2400);
      const res = await callRepo('studio.promptGuide', { prompt: draft || '请帮我优化接下来的任务指令', projectName: clipForRepoJson(D?.title || '', 180) });
      if (destroyed) return res;
      if (!res?.ok) { showRpcError('提示词优化与导读 · 异常', res, 'prompt-guide-err'); return res; }
      lastGuide = res;
      openCard(`提示词优化与导读 · ${res.conceptGuide?.domain || ''}`, (root) => {
        const g = mk('div', 'ag-sb-g', null, root);
        const c1 = mk('div', 'ag-sb-col', null, g);
        mk('strong', '', '优化提示词', c1);
        mk('div', '', res.optimizedPrompt, c1);
        const c2 = mk('div', 'ag-sb-col', null, g);
        mk('strong', '', '背景导读与避坑', c2);
        for (const it of res.conceptGuide?.concepts || []) mk('div', '', '• ' + it, c2);
        for (const pf of res.conceptGuide?.pitfalls || []) mk('div', '', '! ' + pf, c2);
        const acts = mk('div', 'ag-sb-acts', null, root);
        const bUse = mk('button', 'ag-sb-p', '替换草稿', acts);
        bUse.type = 'button';
        bUse.setAttribute('data-sb-act', 'apply-guide');
        bindBtn(bUse, () => { writeDraft(res.optimizedPrompt); closeCard(); });
        const bGem = mk('button', 'ag-sb-p', '送 Gemini 分屏', acts);
        bGem.type = 'button';
        bGem.setAttribute('data-sb-act', 'send-gemini');
        bindBtn(bGem, () => { void runGeminiSplit(res.optimizedPrompt); closeCard(); });
      }, 'prompt-guide');
      return res;
    };

    const runGeminiSplit = async (overrideText = '') => {
      const text = clipForRepoJson(overrideText || readDraft(), 2400);
      // Dry-run first to get secret-redacted payload & copy while Antigravity still holds window focus, then spawn Gemini.exe
      const pre = await callRepo('studio.geminiSplit', { draft: text, dryRun: !0 });
      if (destroyed) return { ok: !1, reason: 'destroyed' };
      const copied = await copyText(pre?.payload || '');
      if (destroyed) return { ok: !1, reason: 'destroyed' };
      if (!pre?.ok || pre?.geminiInstalled === !1) {
        const failRes = { ...pre, ok: !1, copied };
        showRpcError('Gemini 分屏 · 未能启动', failRes, 'gemini-split-err');
        return failRes;
      }
      const res = await callRepo('studio.geminiSplit', { draft: text });
      if (!destroyed && !res?.ok) showRpcError('Gemini 分屏 · 未能启动', res, 'gemini-split-err');
      return { ...res, copied };
    };

    const runMediaChooser = async (mediaType) => {
      const key = `media:${mediaType}`;
      if (cardEl && cardKey === key) { closeCard(); return { ok: !0, toggledClosed: !0 }; }
      const res = await callRepo('studio.routeMedia', { mediaType });
      if (destroyed) return res;
      if (!res?.ok) { showRpcError('媒体引擎路由 · 异常', res, key + '-err'); return res; }
      openCard(`${res.label} · 选择生成引擎（每次询问）`, (root) => {
        if (res.noSpend) {
          mk('div', 'ag-sb-col', '已启用 GFLOW_MCP_NO_SPEND 零消耗保护：付费 Flow 积分通道将被门禁拦截。', root);
        }
        const acts = mk('div', 'ag-sb-acts', null, root);
        for (const opt of res.options || []) {
          const b = mk('button', 'ag-sb-p', opt.label, acts);
          b.type = 'button';
          b.setAttribute('data-sb-media-opt', opt.id);
          bindBtn(b, () => {
            const cur = readDraft();
            writeDraft(cur ? `${opt.directive}\n\n${cur}` : opt.directive);
            closeCard();
          });
        }
      }, key);
      return res;
    };

    const renderBar = () => {
      if (destroyed || !D || !isSwiss(D, opts)) return !1;
      const host = opts.hostEl || D.querySelector?.('[data-testid="agent-input-box"],[data-testid="composer-editor"],.surface-composer') || null;
      if (!host) return !1;
      if (!styleEl || !styleEl.isConnected) {
        styleEl = D.getElementById?.(CSS_ID) || null;
        if (!styleEl) {
          styleEl = own(mk('style', '', STUDIO_CSS, D.head || D.body || host));
          styleEl.id = CSS_ID;
        } else if (styleEl.textContent !== STUDIO_CSS) {
          styleEl.textContent = STUDIO_CSS;
        }
      }
      if (barEl && barEl.isConnected) barEl.remove();
      barEl = own(mk('div', 'ag-sb', null, null));
      barEl.id = BAR_ID;
      barEl.setAttribute('data-testid', BAR_ID);
      mountedHost = host;

      for (const s of stamps) {
        const b = mk('button', 'ag-sb-p', s.label, barEl);
        b.type = 'button';
        b.setAttribute('data-sb-stamp', s.id);
        b.style?.setProperty?.('--ac', `var(--a-${s.accent || 'burgundy'})`);
        bindBtn(b, () => writeDraft(s.prompt));
      }
      mk('span', 'ag-sb-sep', null, barEl);
      const bGem = mk('button', 'ag-sb-p', 'Gemini 分屏', barEl);
      bGem.type = 'button';
      bGem.setAttribute('data-sb-act', 'gemini-split');
      bGem.style?.setProperty?.('--ac', 'var(--a-huaqing)');
      bindBtn(bGem, () => void runGeminiSplit());

      const bGuide = mk('button', 'ag-sb-p', '提示词导读', barEl);
      bGuide.type = 'button';
      bGuide.setAttribute('data-sb-act', 'prompt-guide');
      bGuide.style?.setProperty?.('--ac', 'var(--a-burgundy)');
      bindBtn(bGuide, () => void runPromptGuide());

      mk('span', 'ag-sb-sep', null, barEl);
      for (const [mt, lbl, ac] of MEDIA_BTNS) {
        const b = mk('button', 'ag-sb-p', lbl, barEl);
        b.type = 'button';
        b.setAttribute('data-sb-media', mt);
        b.style?.setProperty?.('--ac', `var(--a-${ac})`);
        bindBtn(b, () => void runMediaChooser(mt));
      }

      if (host.parentNode && host !== D.body && typeof host.parentNode.insertBefore === 'function') {
        host.parentNode.insertBefore(barEl, host);
      } else {
        host.appendChild(barEl);
      }
      return !0;
    };

    const syncProjectStamps = async (projectName = '') => {
      const res = await callRepo('studio.projectStamps', { projectName: projectName || D?.title || '' });
      if (!destroyed && res?.ok && Array.isArray(res.stamps) && res.stamps.length) {
        const sig = (arr) => arr.map((s) => `${s?.id || ''}:${s?.label || ''}:${s?.accent || ''}`).join('|');
        const changed = sig(res.stamps) !== sig(stamps);
        stamps = res.stamps;
        if (changed || !barEl || !barEl.isConnected) renderBar();
      }
      return res;
    };

    const destroy = () => {
      destroyed = !0;
      closeCard();
      try { barEl?.remove?.(); styleEl?.remove?.(); } catch {}
      barEl = styleEl = mountedHost = null;
    };

    return {
      mount: renderBar,
      syncProjectStamps,
      runPromptGuide,
      runGeminiSplit,
      runMediaChooser,
      closeCard,
      destroy,
      getDebugState: () => ({ mounted: !!(barEl && barEl.isConnected && (!mountedHost || mountedHost.isConnected !== !1)), cardOpen: !!(cardEl && cardEl.isConnected), stampCount: stamps.length, lastGuide }),
    };
  }

  return Object.freeze({ STUDIO_CSS, isSwiss, createStudioBarController });
});
