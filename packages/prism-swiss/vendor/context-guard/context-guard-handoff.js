// Added 2026-12-14 (prism-swiss): Ch24 Swiss 2px burgundy alert, dual-gate Handoff FSM & 5h quota escape relay.
(function (R, F) {
  const a = F(R), k = '__agPrismContextGuardHandoff';
  R && (R[k] = a);
  typeof window < 'u' && (window[k] = a);
  typeof module < 'u' && module.exports && (module.exports = a);
})(typeof globalThis < 'u' ? globalThis : window, function (G) {
  'use strict';
  const N = 'IDLE,ALERT_SHOWN,ARCHIVING_OLD,INJECTING_HANDOFF,WAITING_HANDOFF_WRITE,WAITING_IDLE_SETTLE,DISPATCHING_COMPACT,DONE,ABORTED,ERROR'.split(',');
  const S = Object.freeze(Object.fromEntries(N.map(k => [k, k])));
  const HARD = /^(symlink|path_trav|workspace_|invalid_work)/, K = ',,Working,Working,WaitWrite,WaitIdle,Working,Done,,Error'.split(','), P = [1, 1, .3, .5, .7, .9];
  const HANDOFF_CSS = '@keyframes agHo{from{transform:scaleX(0)}}.ag-ho,.ag-ho-b{border:1px solid var(--s-border-hairline,#D5CEC0);border-radius:2px;backdrop-filter:none!important;box-shadow:none!important;font:12px/1.3 sans-serif}.ag-ho{--d:var(--c-handoff-alert-line,#7A2432);--q:#9A5B25;--b:var(--c-alert-bar,var(--d));--e:var(--s-ease-kinetic,cubic-bezier(.22,1,.36,1));position:fixed;right:18px;bottom:84px;z-index:2147482500;pointer-events:auto!important;display:flex;flex-wrap:wrap;gap:6px;max-width:440px;padding:8px 10px;background:var(--s-surface-card,#FAF8F3);color:var(--s-text-primary,#1E1D1B);font-variant-numeric:tabular-nums}[data-ag-cs-theme="dark"] .ag-ho,html:not([data-ag-cs-theme="light"]) .ag-ho{--d:var(--c-handoff-alert-line,#B24C5D);--q:#D69358}.ag-ho[data-ho-kind="quota"]{--b:linear-gradient(90deg,var(--q),var(--d))}.ag-ho::before{content:"";position:absolute;inset:0 0 auto;height:2px;background:var(--b);transform-origin:0 0;transform:scaleX(var(--p,1));transition:transform .26s var(--e);animation:agHo .28s var(--e)}.ag-ho-s{font-size:11px;color:var(--s-text-secondary,#5E584F)}.ag-ho-b{background:var(--s-surface-sidebar,#EFEAE0);color:inherit;padding:3px 6px;cursor:pointer}.ag-ho-b[data-primary="1"]{background:var(--d);color:var(--s-accent-on-fill,#FAF8F3);border:0}html:is([data-ag-cs-motion="off"],[data-ag-cs-battery-saving="1"]) .ag-ho::before{animation:none;transition:none}@media(prefers-reduced-motion:reduce){.ag-ho::before{animation:none;transition:none}}';
  const ACT = 'data-ag-ho-act', SC = 'session_changed', DE = 'draft_not_empty', SEC = 'secret_detected', MO = 'handoff_only', MC = 'handoff_compact', M15 = 9e5, M3 = 18e4;
  const BT = 'dismiss:Dismiss:0,handoff-only:Only:0,handoff-compact:Compact:0:1,quota-dismiss:Dismiss:1,quota-direct:QuotaDirect:1,quota-escape:Quota:1:1,copy-brief:CopyBrief:2,cancel:cancel:3';
  const cl = n => n < 0 ? 0 : n > 1 ? 1 : n, nf = Number.isFinite, sa = (e, k, v) => e?.setAttribute?.(k, v), sh = () => G.__agPrismContextGuardShield, eo = (x, f) => x?.reason || x?.error || f;
  const isSwiss = (d, o = {}) => { const e = d?.documentElement; return o.handoffMode === 'manual-swiss' || !!(e?.hasAttribute?.('data-ag-swiss-kinetic') && e.getAttribute?.('data-ag-cs-palette') !== 'host'); };
  const bp = x => `Update HANDOFF.md (<=80L, 0 secrets).${x === !0 || x?.saveLessons ? ' Append .agents/rules/lessons.md (saveLessons=true).' : ''}`;

  const exQ = (s, t0 = Date.now()) => {
    if (!s || typeof s !== 'object') return null;
    const gW = g => g?.windows?.['5h'] || g?.fiveHour;
    const nw = (w, g = '') => {
      if (!w || w.available === !1 || w.disabled) return null;
      const r = w.resetAt ?? w.resetTime, m = r == null || r === '' ? NaN : +r === r ? (r > 1e11 ? r : r * 1e3) : Date.parse(r), t = nf(m) ? m : null;
      const n = w.expired || (t != null && t <= t0) ? 1 : +(w.remaining ?? w.remainingFraction);
      return nf(n) ? { remaining: cl(n), resetAt: t, groupId: g } : null;
    };
    const d = nw(s.quota5h || gW(s) || s, s.groupId || s.id || '');
    if (d || !Array.isArray(s.groups)) return d;
    const m = s.speed?.model || s.model || '', k = /argon/i.test(m) ? /argon|wtu/i : /claude|gpt/i.test(m) ? /claude|gpt/i : /gemini|neon|pro|flash/i.test(m) && /gemini/i;
    const p = (k && s.groups.find(g => g && k.test(g.id + g.name + gW(g)?.id))) || s.groups.find(g => nw(gW(g))) || s.groups[0];
    return nw(gW(p), p?.id || p?.name || '');
  };

  function mkQ() {
    const b = []; let u = 0, sr = null;
    const reset = () => (b.length = u = 0, sr = null);
    const snooze = (t, r) => ({ snoozedUntilMs: (u = t + M15), snoozeAtRemaining: (sr = nf(r) ? r : b.at(-1)?.r ?? 1) });
    const push = (raw, t = Date.now()) => {
      const q = exQ(raw, t);
      if (!q) return { triggered: !1, reason: 'invalid' };
      const { remaining: r, resetAt: x, groupId: g } = q, p = b.at(-1);
      p && (r > p.r + .02 || x !== p.t || g !== p.g) && reset();
      b[b.length - +(b.length && t <= b.at(-1).at)] = { at: t, r, t: x, g };
      while (b.length > 1 && (t - b[0].at > M15 || b.length > 64)) b.shift();
      const sp = t - b[0].at, dr = b[0].r - r, ok = b.length > 2 && sp >= M3 && dr + 1e-9 >= .03, rt = ok ? dr * 6e4 / sp : 0, eta = rt ? r / rt : null;
      const o = { triggered: !1, reason: 'eta_safe', remaining: r, resetAt: x, etaMin: null, burnRatePerMin: rt || null };
      if (x != null && x - t <= M15) return (o.reason = 'near_reset', o.suppressed = !0, o);
      if (u && t < u && sr - r + 1e-9 < .05) return (o.reason = 'snoozed', o.snoozed = !0, o);
      u = 0; sr = null;
      if (r <= .05) return (o.triggered = o.emergency = !0, o.reason = 'emergency_low', o.etaMin = eta != null ? Math.min(eta, 14.9) : 0, o);
      return !ok ? (o.reason = b.length < 3 ? 'warmup_samples' : sp < M3 ? 'warmup_span' : 'drop_below_min', o) : (o.etaMin = eta, o.emergency = !1, eta < 15 && (o.triggered = !0, o.reason = 'linear_eta'), o);
    };
    return { push, snooze, reset, getState: () => ({ count: b.length, snoozedUntilMs: u, snoozeAtRemaining: sr, samples: b.slice() }) };
  }

  function create(c = {}) {
    const { win: W = G, doc: D = W?.document, cfg: C = {}, options: o = {}, nowFn: nw = Date.now, readDraft: rd, isStreaming: iS, findConvView: fc } = c, tm = new Set(), qf = mkQ();
    const op = (k, m, d, v = o['handoff' + k]) => v != null && nf(+v) ? Math.max(m, +v) : d;
    const ep = () => +((c.ep || c.getNavEpoch)?.() || 0), ci = v => c.detectCascadeId?.(v, !0) || sn?.cascadeId || 'default-session';
    const pn = v => !!(c.hasPendingApproval?.(null, v) ?? (o.hasPendingApproval?.() || sh()?.hasPendingApprovalHelper?.(D, v || fc?.(!0))));
    let si = 0, wy = '', dd = !1, sL = !!o.defaultSaveLessons, sn = null, cu = null, sq = 0, bx, st, hd, sb, lb, ck, cT, bt, q = { r: 1 };
    const iR = () => si > 1 && si < 7, qp = () => Math.round(cl(q.a?.remaining ?? q.r) * 100), wo = (w, e = {}) => ((w ||= o.workspaceRoot) ? { ...e, workspaceRoot: w } : e);
    const tx = k => { const a = G.__agPrismContextGuardI18n || W?.__agPrismContextGuardI18n; return a?.getCopyText?.(k, a.resolveLocaleIdx?.(C.lang, D, W) ?? 2) || k; };
    const at = (f, m) => { const i = setTimeout(() => (tm.delete(i), dd || f()), m); i?.unref?.(); tm.add(i); };
    const clT = () => (tm.forEach(clearTimeout), tm.clear()), rm = () => { try { bx?.remove?.(); st?.remove?.(); } catch {} bx = st = null; };
    const rt = (i, reason, ok = !1) => ({ ok, state: N[i], reason }), dR = () => rt(si, 'destroyed');
    const rp = (a, d) => { const b = o.repoBridge || W?.__agPrismRepoBridge, k = cu?.c || sn?.cascadeId, p = { ...d, ...(k && { cascadeId: k }), action: 'handoff.' + a }; return typeof b == 'function' ? b(p) : b?.call ? b.call(p) : Promise.resolve(rt(si, 'repo_bridge_unavailable')); };
    const sv = (i, w = '') => (si = i, wy = w, dw()), rs = (i, w = '') => (sq++, cu = null, clT(), sv(i, w)), end = (i, w) => (q.d = null, rs(i, w), rt(i, w));
    const gd = r => { const v = fc?.(!0); return (!dd && cu === r && r.q === sq && ep() === r.ep && !(r.v && (r.v.isConnected === !1 || (v && v !== r.v))) && ci(r.v || v) === r.c) || (cu === r && end(8, SC), !1); };
    const stp = (r, i, to, k, d) => gd(r) && (clT(), sv(i), at(() => cu === r && end(8, to), op(k, 50, d)), 1);
    const cp = async x => {
      if (!x) return 'empty';
      try { const w = W?.navigator?.clipboard; if (w?.writeText) return (await w.writeText(x), 'clipboard'); } catch {}
      try {
        const a = D?.execCommand && D.createElement?.('textarea');
        if (a) { a.value = x; a.readOnly = !0; a.style && (a.style.opacity = 0); (D.body || D.documentElement)?.appendChild?.(a); try { a.select?.(); if (D.execCommand('copy')) return 'execCommand'; } finally { a.remove?.(); } }
      } catch {}
      return 'manual';
    };
    const isCp = m => m[0] == 'c' || m[1] == 'x';
    const goE = async (w = '', dry) => {
      let r;
      try { r = await rp('launchGeminiEscape', wo(w, { quota5hPct: qp(), ...(dry && { dryCheck: !0 }) })); }
      catch (e) { r = { ok: !1, reason: String(e?.message || e) }; }
      if (dry || dd) return dd ? dR() : r;
      const m = await cp(q.f = r?.brief || ''), ok = isCp(m);
      q.c = !!(q.f && !ok); q.m = r?.geminiInstalled === !1 ? 'GeminiMissing' : !r?.ok ? 'Error' : ok ? 'QuotaCopied' : q.c ? 'CopyBriefBtn' : 'Done';
      return (dw(), { ...r, copied: ok, copyMethod: m });
    };
    const escapeToGemini = async ({ direct = !1, workspaceRoot: w = '' } = {}) => {
      if (dd || q.b || iR()) return dd ? dR() : rt(si, iR() ? 'already_running' : 'already_escaping');
      const q0 = q; q0.b = 1; q0.m = 'Working'; dw();
      try {
        const dr = direct || (q0.a?.remaining ?? q0.r) <= .02 ? 1 : (await goE(w, 1))?.handoffFresh;
        if (dd || q !== q0) return dd ? dR() : rt(si, 'dismissed');
        if (dr) return await goE(w);
        q0.d = w; const s = await start(MO, wo(w));
        return s?.ok ? { ok: !0, pendingHandoff: !0, runId: s.runId, state: N[si] } : (q0.d = null, q0.m = '', s);
      } finally { q0.b = 0; dw(); }
    };
    const retryCopy = async () => { const m = await cp(q.f), ok = isCp(m); ok && (q.c = 0, q.m = 'QuotaCopied', dw()); return { ok, method: m }; };
    const dn = r => {
      const qa = q.d != null && r.m === MO ? q.d : null; q.d = null; rs(7, 'completed');
      const s = c.getSess?.(r.c); s && (s.autoSentAtPct = sn?.usedPct ?? (+C.threshold || 80), s.lastAutoSentAtMs = nw());
      qa !== null && void goE(qa).catch(() => {});
      return { ok: !0, state: N[7], mode: r.m, cascadeId: r.c, runId: r.id, lessonsUpdated: !!r.lu, archivePath: r.a || null };
    };
    const on = (e, k, f) => e.addEventListener(k, f);
    const dw = () => {
      const sQ = !!(q.a || q.b || q.c || q.d != null);
      if (dd || !D || (!si && !sQ)) return rm();
      const p = D.body || D.documentElement;
      if (!p) return;
      if (!bx || bx.parentNode !== p) {
        rm();
        const mk = (g, l, pr, v) => { const e = D.createElement(g); l && (e.className = l); v && (e.textContent = v); return pr?.appendChild(e) || e; };
        const ow = e => sh()?.markNoTranslate?.(e) || (sa(e, 'data-ag-prism-cg-owned', '1'), e), ID = 'ag-prism-context-guard-handoff';
        st = D.getElementById?.(ID + '-css') || ow(mk('style', 0, D.head || p, HANDOFF_CSS)); st.id = ID + '-css'; if (st.textContent !== HANDOFF_CSS) st.textContent = HANDOFF_CSS;
        bx = ow(mk('div', 'ag-ho', p)); bx.style && (bx.style.pointerEvents = 'auto');
        hd = mk('strong', 0, bx); sb = mk('span', 'ag-ho-s', bx);
        lb = mk('label', 'ag-ho-s', bx); ck = mk('input', 0, lb); cT = mk('span', 0, lb);
        sa(bx, 'data-testid', ID); sa(bx, 'role', 'status'); ck.type = 'checkbox'; sa(ck, ACT, 'toggle-lessons');
        on(bx, 'pointerdown', e => (e.stopPropagation(), e.target?.tagName == 'BUTTON' && e.preventDefault()));
        on(ck, 'change', () => (sL = !!ck.checked));
        const fns = [dismiss, () => start(MO), () => start(MC), dismissQuota, () => escapeToGemini({ direct: !0 }), escapeToGemini, retryCopy, cancel];
        bt = BT.split(',').map((x, i) => {
          const [a, k, g, pr] = x.split(':'), el = mk('button', 'ag-ho-b', bx);
          el.type = 'button'; sa(el, ACT, a); pr && sa(el, 'data-primary', '1');
          on(el, 'click', e => { e?.preventDefault?.(); e?.stopPropagation?.(); try { const r = fns[i](); r?.catch?.(() => {}); } catch {} });
          return [el, (k == 'cancel' ? k : 'ho' + k) + 'Btn', +g];
        });
      }
      const r0 = iR(), q0 = sQ && (!r0 || q.d != null), eK = si === 8 ? (wy === SEC ? 'SecretWarn' : wy === DE ? 'DraftWarn' : 'Aborted') : K[si];
      const sk = q0 ? (r0 ? K[si] : q.m || (si > 7 ? eK : '')) : eK;
      sa(bx, 'data-ho-kind', q0 ? 'quota' : 'context'); sa(bx, 'data-ho-state', N[si]); bx.style?.setProperty?.('--p', '' + (P[si] ?? 1));
      hd.textContent = q0 ? `${tx('hoQuotaTitle')} · ${qp()}%${q.a?.etaMin > 0 && !q.a.emergency ? ` (~${Math.max(1, Math.round(q.a.etaMin))}m)` : ''}` : `${tx('countdownPrefix')} ${sn?.usedPct ?? 0}%`;
      sb.textContent = sk ? tx('ho' + sk) : ''; lb.hidden = q0; ck.checked = sL; ck.disabled = r0; cT.textContent = tx('hoLessons');
      bt.forEach(([el, k, g]) => { el.textContent = tx(k); el.hidden = r0 ? g < 3 : g === 3 || (g === 2 ? !q.c : g !== +q0); });
    };
    const wI = r => {
      if (!stp(r, 5, 'idle_settle_timeout', 'IdleTimeoutMs', 20000)) return;
      let s0 = 0, m = op('IdlePollMs', 10, 150), n = op('IdleSettleMs', 20, 1500);
      const tk = async () => {
        if (!gd(r)) return;
        if (iS?.(r.v) || pn(r.v)) return (s0 = 0, at(tk, m));
        if ((s0 ||= nw(), nw() - s0 < n)) return at(tk, m);
        clT(); if (!gd(r)) return;
        if (r.m === MO) return dn(r);
        if (rd?.(r.v, !0)) return end(8, DE);
        sv(6);
        const z = await Promise.resolve().then(() => c.triggerSilentCompact?.(r.c, { expectedEpoch: r.ep, expectedCv: r.v })).catch(e => ({ ok: !1, reason: String(e?.message || e) }));
        if (!gd(r)) return;
        z?.ok ? dn(r) : end(9, eo(z, 'compact_failed'));
      };
      at(tk, m);
    };
    const wW = r => {
      if (!stp(r, 4, 'handoff_write_timeout', 'WriteTimeoutMs', 120000)) return;
      const m = op('PollIntervalMs', 10, 600);
      const pl = async () => {
        if (!gd(r)) return;
        const z = await Promise.resolve(rp('pollStatus', wo(r.ws, { runId: r.id, baseline: r.b, expectLessons: r.l, prevObservation: r.o }))).catch(e => ({ ok: !1, reason: String(e?.message || e) }));
        if (!gd(r)) return;
        if (!z?.ok) { const e = eo(z, 'poll_failed'); return HARD.test(e) ? end(9, e) : at(pl, m); }
        z.observation && (r.o = z.observation); r.lu = !!z.lessonsUpdated;
        if (z.secretWarning) return end(8, SEC);
        z.ready && z.stable ? wI(r) : at(pl, m);
      };
      at(pl, m);
    };
    const start = async (mode = MC, so = {}) => {
      if (dd || iR()) return dd ? dR() : rt(si, 'already_running');
      so.saveLessons != null && (sL = !!so.saveLessons);
      const v = sn?.convView || fc?.(!0), cid = sn?.cascadeId || ci(v);
      if (rd?.(v, !0)) return end(8, DE);
      const r = { q: ++sq, id: `ho-${nw()}-${sq}`, c: cid, ep: ep(), v, m: mode === MO ? MO : MC, l: sL, ws: so.workspaceRoot || '' };
      cu = r; clT(); sv(2);
      const a = await Promise.resolve(rp('prepareArchive', wo(r.ws, { runId: r.id }))).catch(e => ({ ok: !1, reason: String(e?.message || e) }));
      if (!gd(r)) return rt(si, wy);
      if (!a?.ok) return end(9, eo(a, 'archive_failed'));
      r.id = a.runId || r.id; r.ws = a.workspaceRoot || r.ws; r.b = a.baseline || null; r.a = a.archivePath || null;
      const k = rd?.(r.v, !0) ? DE : pn(r.v) ? 'pending_approval' : iS?.(r.v) ? 'streaming_busy' : '';
      if (k) return end(8, k);
      sv(3);
      const pr = bp(r.l);
      const j = o.onInjectHandoff
        ? await Promise.resolve().then(() => o.onInjectHandoff({ prompt: pr, runId: r.id, cascadeId: r.c, mode: r.m, saveLessons: r.l })).catch(e => ({ ok: !1, reason: String(e?.message || e) }))
        : (() => {
            const s0 = sh(), w = c.writeComposer?.(pr, { allowEmptyOnly: !0 }, r.v, !0);
            return !w?.ok ? w : (c.clickSendBtn?.(w.editor) ?? s0?.clickSendBtn?.(w.editor, s0?.isClickable)) ? { ok: !0 } : { ok: !1, reason: 'send_failed' };
          })();
      if (!gd(r)) return rt(si, wy);
      if (j?.ok === !1) return j.reason === 'draft-present' ? end(8, DE) : end(9, eo(j, 'inject_failed'));
      return (wW(r), { ok: !0, state: N[si], runId: r.id });
    };
    const onQuotaSample = s => {
      if (dd) return { triggered: !1, reason: 'destroyed' };
      const e = qf.push(s?.quota5h || s, nw());
      if (e.reason === 'invalid') return { triggered: !1, reason: 'no_quota' };
      s && (s.cascadeId || s.convView) && (sn = s);
      q.r = e.remaining;
      e.triggered ? (q.a = e, dw()) : (e.suppressed || e.reason === 'eta_safe') && !q.b && !q.c && q.d == null && (q.a = null, dw());
      return e;
    };
    const onThresholdReached = s => (dd || !s ? N[si] : (sn = s, !si ? sv(1) : si === 1 && dw(), N[si]));
    const cancel = (w = 'user_cancelled') => dd ? dR() : w === 'threshold_cleared' ? (si === 1 && rs(0), { ok: !0, state: N[si] }) : iR() ? end(8, w) : (rs(0), { ok: !0, state: N[0] });
    const dismiss = () => { if (dd) return dR(); const cid = sn?.cascadeId || ci(); rs(0, 'dismissed'); c.snoozeCountdown?.(cid); return { ok: !0, state: N[0], cascadeId: cid }; };
    const dismissQuota = () => { if (dd) return dR(); const z = qf.snooze(nw(), q.a?.remaining ?? q.r); q = { r: q.r }; dw(); return { ok: !0, ...z }; };
    const onScopeChange = () => !dd && (q.d = null, iR() ? end(8, SC) : si && (sn = null, rs(0)));
    const destroy = () => !dd && (dd = !0, sn = null, q = { r: 1 }, qf.reset(), rs(0), rm());
    const getDebugState = () => { const z = qf.getState(); return { state: N[si], reason: wy, destroyed: dd, saveLessons: sL, activeTimers: tm.size, runId: cu?.id || '', cascadeId: cu?.c || sn?.cascadeId || '', alertMounted: !!bx && bx.isConnected !== !1, quotaAlert: q.a || null, quotaBufferSize: z.count, quotaSnoozedUntilMs: z.snoozedUntilMs, copyFallbackVisible: !!q.c, lastBrief: q.f || '' }; };
    return { onThresholdReached, onQuotaSample, escapeToGemini, dismissQuota, retryCopy, start, cancel, dismiss, onScopeChange, getState: () => N[si], getDebugState, destroy };
  }
  return Object.freeze({ STATES: S, HANDOFF_CSS, isSwissHandoffMode: isSwiss, isSwiss, buildHandoffPrompt: bp, extractFiveHourQuota: exQ, createQuotaForecaster: mkQ, createHandoffController: create, create });
});
