// Added 2026-12-13 (minimalist-traditional-agy-suite): scope-aware critical selector fallback runtime (__agPrismSwissSafeFallback).
(function(r,f){const a=f(r),k='__agPrismSwissSafeFallback';r&&(r[k]=a);typeof window<'u'&&window!==r&&(window[k]=a);typeof module=='object'&&module.exports&&(module.exports=a)})(globalThis,function(G){
'use strict';
const SAFE_MODE_ATTR='data-ag-swiss-safe-mode',SAFE_REASON_ATTR='data-ag-swiss-safe-reason',SAFE_STYLE_ID='ag-prism-swiss-safe-css',DEFAULT_HYDRATE_DELAY_MS=180;
const HS='.agy-home, [data-testid="home-greeting"]',CS='[data-cascade-id]',CR=/(?:^|\/)c\/[^/?#]+/i;
const OV=['__agPrismHomeRippleHost','__agPrismConvAura','__agDualMascotRig','__agPrismRimCanvas','__agPrismHostEnhancer'];
const mk=(id,scope,primary,fallback,structural)=>Object.freeze({id,tier:'critical',scope,primary,fallback,structural});
const SHELL_CRITICAL_CONTRACTS=Object.freeze([
  mk('sidebarSplit','shell','[data-testid="sidebar-split"]','[data-testid="conversation-list-sidebar"], .agy-shell [data-testid="sidebar-sash"]','.agy-shell aside, .agy-shell nav'),
  mk('chatBackdropChain','shell','.agy-shell, [data-testid="chat-backdrop-root"]','body.theme-standalone, body.monaco-workbench','.agy-layout-vars'),
  mk('mainContentBody','shell','[data-testid="main-content-body"], [data-testid="pane-titlebar-toolbar"]','.agy-shell main, .agy-home, .agy-shell .surface-glass','.agy-shell > div'),
]);
const CONV_CRITICAL_CONTRACTS=Object.freeze([
  mk('modelSelectorTrigger','conversation','[data-testid="model-selector-trigger"]','button[aria-haspopup="listbox"][aria-label*="model" i], .agy-model-trigger','.agy-composer-footer button[aria-expanded], [data-testid="composer-footer"] button[aria-expanded]'),
  mk('composerEditor','conversation','[data-testid="agent-input-box"], [data-testid="composer-editor"]','.agy-composer [contenteditable="true"], .ProseMirror[contenteditable="true"]','div[role="textbox"][contenteditable="true"]'),
  mk('conversationView','conversation','[data-testid="conversation-view"], [data-cascade-id]','.agy-conversation, [data-testid="chat-panel"]','main [data-testid*="conversation"]'),
]);
const CRITICAL_CONTRACTS=Object.freeze([...SHELL_CRITICAL_CONTRACTS,...CONV_CRITICAL_CONTRACTS]);
const S='html[data-ag-swiss-safe-mode="1"]',V='--ag-swiss-safe-';
const SAFE_FALLBACK_CSS=(
  '$S{$Vcanvas:var(--s-surface-canvas,#F7F4ED);$Vsidebar:var(--s-surface-sidebar,#EFEAE0);$Vborder:var(--p-color-shahui-300,#D5CEC0);$Vink:var(--s-text-primary,#1E1D1B);$Vmuted:var(--p-color-canghui-600,#5E584F);$Vaccent:var(--c-accent-line,#7A2432)}' +
  '$S[data-theme="dark"],$S[data-ag-cs-theme="dark"],$S.dark{$Vcanvas:var(--s-surface-canvas,#141312);$Vsidebar:var(--s-surface-sidebar,#1C1A18);$Vborder:var(--p-color-moxian-800,#2C2926);$Vink:var(--s-text-primary,#E8E3D9);$Vmuted:var(--p-color-suhui-400,#A39C90);$Vaccent:var(--c-accent-line,#B24C5D)}' +
  '$S,$S body{background-color:var($Vcanvas)!;color:var($Vink)!}$S body{border-top:2px solid var($Vaccent)}$S .agy-shell,$S main,$S aside{background-color:var($Vsidebar);border-color:var($Vborder)}$S *{backdrop-filter:none!;-webkit-backdrop-filter:none!}$S .ag-cs-ripple-layer,$S .ag-cs-ripple-host,$S .ag-cs-conv-aura-host,$S .ag-cs-prism-rim-cv,$S .ag-cs-crab,$S .ag-cs-dual-stage,$S .ag-v2-mascot-stage{display:none!}'
).replace(/\$S/g,S).replace(/\$V/g,V).replace(/!/g,'!important');
const A=new WeakMap(),fn=v=>typeof v=='function',sf=f=>{try{return f()}catch{}};
const rD=(d,w)=>d?.documentElement?d:w?.document||(typeof document<'u'?document:G?.document||null);
const rW=(w,d)=>w&&(w.location||fn(w.setTimeout)||w.document)?w:d?.defaultView||(typeof window<'u'?window:G||null);
const hm=(d,s)=>!!(d&&s&&(sf(()=>d.querySelector?.(s))||sf(()=>d.querySelectorAll?.(s))?.length>0));
const isHomeView=d=>hm(d,HS);
const isConversationView=(d,w)=>{if(!d||isHomeView(d))return!1;const l=w?.location||(typeof location<'u'?location:0);return!!(l&&CR.test(`${l.pathname||''} ${l.hash||''}`))||hm(d,CS)};
const fB=(d,l)=>l.filter(c=>!hm(d,c.primary)&&!hm(d,c.fallback)&&!hm(d,c.structural)).map(c=>c.id);
const evaluateCriticalSelectors=(d,w)=>{if(!d)return{status:'OK',convView:!1,shellBroken:[],convBroken:[],brokenIds:[],reason:''};const sb=fB(d,SHELL_CRITICAL_CONTRACTS),cv=isConversationView(d,w),cb=cv?fB(d,CONV_CRITICAL_CONTRACTS):[],bi=sb.concat(cb);return{status:bi.length?'BROKEN_CRITICAL':'OK',convView:cv,shellBroken:sb,convBroken:cb,brokenIds:bi,reason:bi[0]||''}};
const slp=w=>{for(const k of OV){const m=(w&&w[k])||(G&&G[k]);if(m&&typeof m=='object')for(const n of['sleep','pause','park','unmount','teardown','dispose','destroy'])if(fn(m[n])){sf(()=>m[n]());break}}};
const fS=d=>d&&(sf(()=>d.getElementById?.(SAFE_STYLE_ID))||sf(()=>d.querySelector?.('#'+SAFE_STYLE_ID)))||null;
const sA=(d,r)=>{const e=d?.documentElement;e&&sf(()=>r?(e.setAttribute?.(SAFE_MODE_ATTR,'1'),e.setAttribute?.(SAFE_REASON_ATTR,r)):(e.removeAttribute?.(SAFE_MODE_ATTR),e.removeAttribute?.(SAFE_REASON_ATTR)))};
function mountSwissSafeFallback(o){
  o=o&&typeof o=='object'?o:{};const d=rD(o.doc,o.win),w=rW(o.win,d);
  A&&d&&sf(()=>A.get(d)?.destroy?.());
  const dl=Math.max(0,Number.isFinite(+o.hydrateDelayMs)?+o.hydrateDelayMs:DEFAULT_HYDRATE_DELAY_MS),sT=fn(o.setTimeout)?o.setTimeout:w?.setTimeout?w.setTimeout.bind(w):setTimeout,cT=fn(o.clearTimeout)?o.clearTimeout:w?.clearTimeout?w.clearTimeout.bind(w):clearTimeout;
  const onD=fn(o.onDegrade)?o.onDegrade:0,onR=fn(o.onRecover)?o.onRecover:0;
  let dead=!1,deg=!1,rs='',cv=!1,bi=[],tid=0;
  const clr=()=>{tid&&(sf(()=>cT(tid)),tid=0)},st=()=>({degraded:deg,reason:rs,pendingHydrate:!!tid,convView:cv,brokenIds:bi.slice(),destroyed:dead});
  const ap=nr=>{const first=!deg;deg=!0;rs=nr;sA(d,nr);let n=fS(d);if(!n&&d?.createElement&&(n=d.createElement('style'))){n.id=SAFE_STYLE_ID;sf(()=>n.setAttribute?.('id',SAFE_STYLE_ID));sf(()=>(d.head||d.documentElement)?.appendChild?.(n))}n&&n.textContent!==SAFE_FALLBACK_CSS&&(n.textContent=SAFE_FALLBACK_CSS);first&&(slp(w),onD&&sf(()=>onD(st())))};
  const cl=nt=>{const was=deg;clr();deg=!1;rs='';sA(d,'');sf(()=>fS(d)?.remove?.());was&&nt&&onR&&sf(()=>onR(st()))};
  const rec=ft=>{if(dead)return st();const e=evaluateCriticalSelectors(d,w);cv=e.convView;bi=e.brokenIds;if(e.shellBroken.length)clr(),ap(e.shellBroken[0]);else if(e.convView&&e.convBroken.length)(ft||deg||!dl)?(clr(),ap(e.convBroken[0])):!tid&&(tid=sf(()=>sT(()=>{tid=0;rec(!0)},dl))||0);else cl(!0);return st()};
  const sc=()=>{!dead&&!tid&&(tid=sf(()=>sT(()=>{tid=0;rec(!0)},dl))||0);return st()},ds=()=>{if(dead)return;dead=!0;cl(!1);A&&d&&A.get(d)===c&&A.delete(d)};
  const c={checkNow:()=>rec(!1),scheduleCheck:sc,getState:st,destroy:ds,dispose:ds};
  A&&d&&A.set(d,c);o.deferInitial?sc():rec(!1);return c;
}
const dispose=(d,w)=>{d=rD(d,w);A&&d&&(sf(()=>A.get(d)?.destroy?.()),A.delete(d));sA(d,'');sf(()=>fS(d)?.remove?.())};
return{SAFE_MODE_ATTR,SAFE_REASON_ATTR,SAFE_STYLE_ID,DEFAULT_HYDRATE_DELAY_MS,SHELL_CRITICAL_CONTRACTS,CONV_CRITICAL_CONTRACTS,CRITICAL_CONTRACTS,SAFE_FALLBACK_CSS,isHomeView,isConversationView,evaluateCriticalSelectors,mountSwissSafeFallback,dispose};
});
