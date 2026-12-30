// Added 2026-12-25 (minimalist-traditional-agy-suite): Antigravity 2.43.1 Onyx surface, Settings dialog & Prism Dock Shadow DOM Swiss adapter (__agPrismSwissV243Compat).
// Strict 0 DOM HTML-sink writes / 0 :has() / 0 blur() / 100% ASCII CSS / <= 40 KB.
(function (root, factory) {
  const api = factory(root);
  if (root) root.__agPrismSwissV243Compat = api;
  if (typeof window !== 'undefined' && window && window !== root) window.__agPrismSwissV243Compat = api;
  if (typeof module === 'object' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : typeof window !== 'undefined' ? window : this, function (G) {
  'use strict';

  const STYLE_ID = 'ag-prism-swiss-v243-css';
  const DOCK_STYLE_ID = 'ag-prism-swiss-dock-css';
  const R = 'html[data-ag-cs-style]:not(#_):not(#__):not([data-ag-cs-palette="host"])';
  const DH = ':not([data-dark-tone="host"]):not(#_):not(#__)';
  const ACC_NON_FOLLOW = ':is([data-ag-cs-accent="cobalt"],[data-ag-cs-accent="iris"],[data-ag-cs-accent="amber"],[data-ag-cs-accent="mono"])';

  const V243_CSS = [
    `${R}:not([data-ag-cs-theme="light"])>body{--onyx-selected:#24211E!important;--onyx-key:#24211E!important}`,
    `${R}[data-ag-cs-theme="light"]>body{--onyx-selected:var(--s-surface-sidebar)!important;--onyx-key:var(--s-surface-card)!important}`,
    `${R}${ACC_NON_FOLLOW},${R}${ACC_NON_FOLLOW}>body{--primary:var(--s-accent-line)!important;--ring:var(--s-accent-line)!important;--ag-cs-accent:var(--s-accent-line)!important}`,
    `${R}:not([data-ag-cs-theme="light"])${ACC_NON_FOLLOW},${R}:not([data-ag-cs-theme="light"])${ACC_NON_FOLLOW}>body{--primary-foreground:#141312!important}`,
    `${R} :is(.surface-composer,.surface-composer-card,.agy-floating-composer-pill,.agy-floating-composer-expanded .surface-composer,.agy-card,.agy-callout,.agy-tip-card,.agy-takeover-card,.agy-user-bubble,.agy-teammate-bubble,.agy-sidebar-raised,.agy-sidebar-row[data-selected="true"],.agy-select-trigger,.agy-stop-button,.agy-send-button,.agy-shortcut-keycap,[data-slot="toggle-group"],[data-slot="toggle-group"]>button[data-pressed],.settings-modal-container,[data-select-popup],[role="listbox"]){backdrop-filter:none!important;-webkit-backdrop-filter:none!important;background-image:none!important;box-shadow:none!important}`,
    `${R} :is(.agy-card,.agy-callout,.agy-tip-card,.agy-user-bubble,.agy-sidebar-raised,.agy-sidebar-row[data-selected="true"],.surface-composer-card,[data-select-popup],[role="listbox"]){border:1px solid var(--s-border-hairline)!important}`,
    `${R} .agy-sidebar-row:not([data-selected="true"]),${R} [data-slot="toggle-group"]>button:not([data-pressed]){border:1px solid transparent!important}`,
    `${R}:not([data-ag-cs-corners="soft"]) :is(.agy-dialog,.settings-modal-container,.agy-card,.agy-callout,.agy-tip-card,.agy-takeover-card,.agy-user-bubble,.agy-user-bubble-frame,.agy-teammate-bubble,.surface-composer,.surface-composer-card,.agy-floating-composer-pill,.agy-floating-composer-pill .surface-composer-card,[data-testid^="mode-option-"],[data-select-popup],[role="listbox"]){border-radius:var(--s-radius-card,4px)!important}`,
    `${R}:not([data-ag-cs-corners="soft"]) :is([data-slot="toggle-group"],[data-slot="toggle-group"]>button,.agy-select-trigger,.agy-sidebar-raised,.agy-sidebar-row,[data-testid^="settings-nav-item-"],.agy-shortcut-keycap,[data-testid="settings-search-input"],.settings-modal-container :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea),[data-testid="plugin-nav-items"] button,[data-testid="context-usage-indicator"],[data-testid="voice-start-button"]){border-radius:var(--s-radius-sharp,2px)!important}`,
    `${R} .agy-stop-button{background-color:var(--s-surface-card)!important;border:1px solid var(--s-accent-line)!important;color:var(--s-accent-text)!important}`,
    `${R} [data-testid="input-cancel-button"]::before,${R} [data-testid="input-cancel-button"]::after{display:none!important;content:none!important;animation:none!important}`,
    `${R} .settings-modal-container{background-color:var(--s-surface-canvas)!important;border:1px solid var(--s-border-hairline)!important}`,
    `${R} [data-testid="settings-sidebar"]{background-color:var(--s-surface-sidebar)!important;border-right:1px solid var(--s-border-hairline)!important}`,
    `${R} [data-testid="settings-sidebar"] [data-testid^="settings-nav-item-"]{color:var(--s-text-secondary)!important;border-left:2px solid transparent!important}`,
    `${R} [data-testid="settings-sidebar"] [data-testid^="settings-nav-item-"]:hover{background-color:var(--s-surface-canvas)!important;color:var(--s-text-primary)!important}`,
    `${R} [data-testid="settings-sidebar"] [data-testid^="settings-nav-item-"]:is([data-ag-cs-nav-active="1"],[aria-current="page"],[data-selected="true"],.bg-secondary,.bg-sidebar-secondary){background-color:var(--s-surface-canvas)!important;color:var(--s-text-primary)!important;border-left:2px solid var(--s-accent-line)!important;font-weight:600!important}`,
    `${R} :is([data-slot="toggle-group"],.agy-select-trigger,[data-testid="settings-search-input"],.settings-modal-container :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea)){background-color:var(--s-surface-canvas)!important;border:1px solid var(--s-border-hairline)!important;color:var(--s-text-primary)!important}`,
    `${R} :is([data-select-popup],[role="listbox"]){background-color:var(--s-surface-card)!important;color:var(--s-text-primary)!important}`,
    `${R} [data-select-popup]::before{display:none!important}`,
    `${R} :is(.agy-overlay,[data-select-popup])>[role="listbox"]{border:0!important;background:transparent!important;border-radius:0!important}`,
    `${R} [role="listbox"] [role="option"]:is([data-highlighted],[aria-selected="true"],:hover){background-color:var(--s-surface-sidebar)!important;color:var(--s-text-primary)!important}`,
    `${R} [data-slot="toggle-group"]>button[data-pressed]{background-color:var(--s-surface-card)!important;border:1px solid var(--s-accent-line)!important;color:var(--s-text-primary)!important;box-shadow:none!important}`,
    `${R} .agy-select-trigger:is(:hover,:focus-visible),${R} [data-testid="settings-search-input"]:focus-visible,${R} .settings-modal-container :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea):focus-visible{border-color:var(--s-accent-line)!important}`,
    `${R} [role="switch"]:is([aria-checked="false"],[data-unchecked]){background-color:var(--s-border-hairline)!important;border:1px solid var(--s-text-muted)!important}`,
    `${R} [role="switch"]:is([aria-checked="true"],[data-checked]){background-color:var(--s-accent-line)!important;border:1px solid var(--s-accent-line)!important}`,
    `${R} [role="switch"]:is([aria-checked="false"],[data-unchecked])>:is(span,[data-slot="switch-thumb"]){background-color:var(--s-text-primary)!important;box-shadow:none!important}`,
    `${R} [role="switch"]:is([aria-checked="true"],[data-checked])>:is(span,[data-slot="switch-thumb"]){background-color:var(--s-accent-on-fill)!important;box-shadow:none!important}`,
    `${R} [role="switch"]:disabled{opacity:.48!important;cursor:not-allowed!important}`,
    `${R} :is(.agy-select-trigger,[data-slot="toggle-group"]>button,[role="switch"],[data-testid^="settings-nav-item-"],[data-testid="settings-search-input"],.agy-stop-button,.agy-send-button):focus-visible{outline:2px solid var(--s-accent-line)!important;outline-offset:1px!important}`,
    `${R} .agy-shortcut-keycap{background-color:var(--s-surface-canvas)!important;border:1px solid var(--s-border-hairline)!important;color:var(--s-text-secondary)!important}`,
    `${R} .ag-prism-theme-toast{border-radius:2px!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}`,
    `${R} [data-testid="plugin-nav-items"] button:is([aria-current="page"],[data-selected="true"]){background-color:var(--s-surface-card)!important;border-left:2px solid var(--s-accent-line)!important}`,
  ].join('\n');

  const DOCK_ACC = [
    ['cobalt', '#6B9AB8', '107,154,184', '#35566B', '53,86,107'],
    ['iris', '#9F8EC4', '159,142,196', '#5B4B7A', '91,75,122'],
    ['amber', '#D49B6A', '212,155,106', '#87562B', '135,86,43'],
    ['mono', '#8C857A', '140,133,122', '#5E584F', '94,88,79'],
  ]
    .map(
      ([k, d, dr, l, lr]) =>
        `:host([data-accent="${k}"]${DH}){--accent:${d};--accent-soft:rgba(${dr},.16);--accent-edge:${d};--ink-on-accent:#141312;--prism-blade:${d};--prism-blade-glow:none;--prism-top-sheen:${d};--sheen-opacity:0}` +
        `:host([data-theme="light"][data-accent="${k}"]${DH}){--accent:${l};--accent-soft:rgba(${lr},.12);--accent-edge:${l};--ink-on-accent:#FAF8F3;--prism-blade:${l};--prism-blade-glow:none;--prism-top-sheen:${l};--sheen-opacity:0}`
    )
    .join('');

  const DOCK_CSS =
    `:host(${DH}){--swiss-shell:#141312;--swiss-canvas:#141312;--swiss-stage:#1C1A18;--swiss-notice:#1C1A18;--swiss-seam:#2C2926;--swiss-baseline:#3B3630;--swiss-cursor:#E8E3D9;--sw-surf:#1C1A18;--sw-surf-bd:#2C2926;--sw-trk:#141312;--sw-thmb:var(--accent);--switch-track:#2C2926;--switch-track-on:var(--accent);--switch-thumb:#E8E3D9;--switch-thumb-on:var(--ink-on-accent);--rail-bg:#141312;--dock-bg:#141312;--dock-solid:#141312;--sw-group:#1C1A18;--sw-recessed:#141312;--group-bg:var(--sw-group);--group-hover:#24211E;--recessed:var(--sw-recessed);--recessed-focus:var(--sw-recessed);--ink-primary:#E8E3D9;--ink-secondary:#C8C1B4;--ink-muted:#A39C90;--ink-on-accent:#FAF8F3;--seg-active-bg:var(--accent);--seg-active-ink:var(--ink-on-accent);--seg-active-shadow:none;--accent:#B24C5D;--accent-soft:rgba(178,76,93,.16);--accent-edge:#B24C5D;--prism-blade:var(--accent);--prism-blade-glow:none;--prism-top-sheen:var(--accent);--sheen-opacity:0;--hairline:#2C2926;--hairline-strong:#3B3630;--dock-shadow:none;--dock-blur:none;--radius-group:4px;--radius-control:2px;--radius-pill:2px}` +
    `:host([data-dark-tone="warm"]:not([data-theme="light"])${DH}){--swiss-shell:#161412;--swiss-canvas:#161412;--swiss-stage:#1C1A18;--swiss-notice:#1C1A18;--sw-surf:#1C1A18;--sw-trk:#161412;--rail-bg:#161412;--dock-bg:#161412;--dock-solid:#161412;--sw-group:#1C1A18;--sw-recessed:#161412;--group-bg:var(--sw-group);--group-hover:#24211E;--recessed:var(--sw-recessed)}` +
    `:host([data-theme="light"]${DH}){--swiss-shell:#EFEAE0;--swiss-canvas:#F7F4ED;--swiss-stage:#EFEAE0;--swiss-notice:#EFEAE0;--swiss-seam:#D5CEC0;--swiss-baseline:#C4B9A5;--swiss-cursor:#1E1D1B;--sw-surf:#FAF8F3;--sw-surf-bd:#D5CEC0;--sw-trk:#EFEAE0;--sw-thmb:var(--accent);--switch-track:#D5CEC0;--switch-track-on:var(--accent);--switch-thumb:#FAF8F3;--switch-thumb-on:var(--ink-on-accent);--rail-bg:#EFEAE0;--dock-bg:#F7F4ED;--dock-solid:#F7F4ED;--sw-group:#FAF8F3;--sw-recessed:#EFEAE0;--group-bg:var(--sw-group);--group-hover:#EFEAE0;--recessed:var(--sw-recessed);--recessed-focus:var(--sw-recessed);--ink-primary:#1E1D1B;--ink-secondary:#5E584F;--ink-muted:#5E584F;--ink-on-accent:#FAF8F3;--seg-active-bg:var(--accent);--seg-active-ink:var(--ink-on-accent);--seg-active-shadow:none;--accent:#7A2432;--accent-soft:rgba(122,36,50,.12);--accent-edge:#7A2432;--prism-blade:var(--accent);--prism-blade-glow:none;--prism-top-sheen:var(--accent);--sheen-opacity:0;--hairline:#D5CEC0;--hairline-strong:#C4B9A5;--dock-shadow:none;--dock-blur:none}` +
    `:host([data-theme="light"][data-light-paper="alabaster"]${DH}){--swiss-shell:#E3E9E7;--swiss-canvas:#EEF2F1;--swiss-stage:#E3E9E7;--swiss-notice:#E3E9E7;--swiss-seam:#C5D0CE;--swiss-baseline:#B4C7C2;--swiss-cursor:#1A2024;--sw-surf:#F6F9F8;--sw-surf-bd:#C5D0CE;--sw-trk:#E3E9E7;--switch-track:#C5D0CE;--switch-thumb:#F6F9F8;--rail-bg:#E3E9E7;--dock-bg:#EEF2F1;--dock-solid:#EEF2F1;--sw-group:#F6F9F8;--sw-recessed:#E3E9E7;--group-bg:var(--sw-group);--group-hover:#E3E9E7;--recessed:var(--sw-recessed);--recessed-focus:var(--sw-recessed);--ink-primary:#1A2024;--ink-secondary:#4D595E;--ink-muted:#4D595E;--hairline:#C5D0CE;--hairline-strong:#B4C7C2}` +
    DOCK_ACC +
    `:host(${DH}) :is(.seg-btn.is-active,.prism-seg-btn.is-active,.prism-seg-btn[data-active="1"],.prism-seg-btn[aria-pressed="true"],.dock-seg-btn.is-active,.btn-primary,.dock-btn-primary,.prism-btn-accent,.dock-zoom-val){color:var(--ink-on-accent)!important}` +
    `:host(${DH}) .prism-dock:not(.is-peeking):not(.is-ghosting),:host(${DH}) .prism-dock[data-active-tab="wallpaper"]:not(.is-peeking):not(.is-ghosting){--dock-bg:var(--dock-solid)!important;--group-bg:var(--sw-group)!important;--recessed:var(--sw-recessed)!important;background:var(--dock-solid)!important;border-radius:0!important;border-left:1px solid var(--hairline)!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}` +
    `:host(${DH}) .dock-modal-backdrop{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}` +
    `:host(${DH}) :is(.dock-group,.seg-group,.prism-seg,.dock-segment,.seg-btn,.prism-seg-btn,.dock-seg-btn,.dock-notice-soft,.dock-shortcut-row,.dock-binding-box){border-radius:2px!important;box-shadow:none!important}`;

  const resolveDoc = (d) => d || (typeof document !== 'undefined' ? document : G?.document || null);
  const getDockRoot = (d) => {
    try {
      const h = d?.querySelector?.('[data-testid="ag-prism-dock-host"]');
      return h ? (h.shadowRoot || h) : null;
    } catch {
      return null;
    }
  };
  const removeById = (rootNode, id) => {
    if (!rootNode) return;
    try {
      const el = rootNode.getElementById?.(id) || rootNode.querySelector?.(`#${id}`) || null;
      el?.remove?.();
    } catch {}
  };
  const mountCss = (doc, parent, id, css) => {
    if (!doc || !parent || typeof doc.createElement !== 'function') return false;
    let el = null;
    try {
      el = parent.getElementById?.(id) || parent.querySelector?.(`#${id}`) || null;
    } catch {}
    if (!el) {
      el = doc.createElement('style');
      el.id = id;
      el.setAttribute?.('data-ag-owned', '1');
      el.textContent = css;
      parent.appendChild(el);
    } else if (el.textContent !== css) {
      el.textContent = css;
    }
    return true;
  };

  function sync(docOverride) {
    const doc = resolveDoc(docOverride);
    if (!doc?.documentElement) return false;
    const isHost = doc.documentElement.getAttribute?.('data-ag-cs-palette') === 'host';
    const dockRoot = getDockRoot(doc);
    if (isHost) {
      removeById(doc, STYLE_ID);
      removeById(dockRoot, DOCK_STYLE_ID);
      return false;
    }
    mountCss(doc, doc.head || doc.documentElement, STYLE_ID, V243_CSS);
    if (dockRoot) mountCss(doc, dockRoot, DOCK_STYLE_ID, DOCK_CSS);
    return true;
  }

  function dispose(docOverride) {
    const doc = resolveDoc(docOverride);
    if (!doc) return;
    removeById(doc, STYLE_ID);
    removeById(getDockRoot(doc), DOCK_STYLE_ID);
  }

  return Object.freeze({ STYLE_ID, DOCK_STYLE_ID, V243_CSS, DOCK_CSS, sync, dispose });
});
