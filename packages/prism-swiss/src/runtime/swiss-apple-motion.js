// Added 2026-12-27 (minimalist-traditional-agy-suite): Universal Apple HIG / SwiftUI spring non-linear motion engine (__agPrismSwissAppleMotion).
// Pure CSS individual `scale`/`translate` + event-driven WAAPI springs across Host UI, Settings, Studio Rail & Prism Dock Shadow DOM.
// Strict 0 DOM HTML-sink writes, 0 :has(), 0 blur(), 0 idle polling loops, 100% ASCII, <= 40 KB.
(function(R,F){const a=F(R),k='__agPrismSwissAppleMotion';if(R)R[k]=a;if(typeof window<'u'&&window!==R)window[k]=a;if(typeof module=='object'&&module.exports)module.exports=a;})(typeof globalThis<'u'?globalThis:typeof window<'u'?window:this,function(G){
'use strict';
const STYLE_ID='ag-prism-swiss-apple-motion-css',DOCK_STYLE_ID='ag-prism-swiss-apple-dock-css',DT='data-testid',DH_SEL=`[${DT}="ag-prism-dock-host"]`;
const SPRING_SNAPPY='linear(0,0.145,0.432,0.715,0.918,1.018,1.024,1.011,1.002,0.999,1)';
const SPRING_BOUNCY='linear(0,0.174,0.514,0.842,1.042,1.072,1.036,1.004,0.994,0.998,1)';
const SPRING_SMOOTH='linear(0,0.118,0.352,0.602,0.794,0.912,0.971,0.994,1.001,1)';
const F_SN='cubic-bezier(0.22,1,0.36,1)',F_BN='cubic-bezier(0.34,1.48,0.64,1)',F_SM='cubic-bezier(0.2,0.9,0.3,1)';
const xp=(s,m)=>s.replace(/\$[A-Za-z0-9]/g,k=>m[k]??k).replace(/\$[A-Za-z0-9]/g,k=>m[k]??k).replace(/!/g,'!important');
const A='data-ag-cs-',SF='data-ag-swiss-spring-feel',DSF='data-swiss-spring-feel',R0=`html[${A}style]:not(#_):not([${A}palette="host"])`;
const M0=`${R0}:not([${A}motion="off"]):not([${SF}="off"]):not([${A}perf-mode="performance"]):not([${A}battery-saving="1"]):not([data-ag-swiss-safe-mode="1"])`;
const RM=`${R0}:not([${A}ignore-rm="1"])`,ND=':not(:disabled):not([aria-disabled="true"]):not([data-disabled]):not(.is-disabled)';
const BTN='button,[role="button"],a[href],summary,[role="tab"],[role="menuitem"],[role="option"],.agy-select-trigger';
const ROW=`.agy-sidebar-row,[${DT}="conversation-row-sidebar"],[${DT}="project-header"],[${DT}="plugins-nav-collapse-button"],[${DT}^="settings-nav-item-"],[${DT}="plugin-nav-items"] button,.ag-cs-settings-fold-head,[role="menuitem"],[role="option"]`;
const CTA=`.agy-send-button,.agy-stop-button,[${DT}="send-button"],[${DT}="input-send-button"],[${DT}="input-cancel-button"],[${DT}="new-conversation-button"],.ag-ho-b[data-primary="1"],.sw-btn[data-active="1"]`;
const INP='input:not([type="checkbox"]):not([type="radio"]):not([type="range"]),textarea,select,.surface-composer-card';
const CHK='input[type="checkbox"],input[type="radio"],[role="checkbox"],[role="radio"]';
const SB='.ag-sb-m,.ag-sb-p,.ag-sb-fold',LF='.sw-btn,.ag-ho-b',CRD='.agy-card,.agy-tip-card,.agy-callout,'+SB+','+LF;
const SW='[role="switch"]',SW_TH=SW+'>:is(span,[data-slot="switch-thumb"])',RG='input[type="range"]',CHV=':is([aria-expanded],summary,.agy-select-trigger) svg';
const TR='scale $s $n,translate $m $n,$g $f $e,$d $f $e,color $f $e,opacity $f $e';
const CM={$1:F_SN,$2:F_BN,$3:F_SM,$4:SPRING_SNAPPY,$5:SPRING_BOUNCY,$6:SPRING_SMOOTH,$N:ND,$t:'transition:',$g:'background-color',$d:'border-color',$o:'transform',$p:'var(--ap-p)',$f:'var(--ap-f)',$m:'var(--ap-m)',$s:'var(--ap-s)',$n:'var(--ap-sn)',$b:'var(--ap-bn)',$e:'var(--ap-sm)',$T:TR};
const HOST_CSS=xp(
  `$R{--ap-sn:$1;--ap-bn:$2;--ap-sm:$3;--ap-p:92ms;--ap-f:170ms;--ap-m:240ms;--ap-s:340ms}@supports (animation-timing-function:linear(0,1)){$R{--ap-sn:$4;--ap-bn:$5;--ap-sm:$6}}$R:is([${A}motion="subtle"],[${SF}="smooth"]){--ap-sn:$3;--ap-bn:$3;--ap-p:78ms;--ap-f:135ms;--ap-m:195ms;--ap-s:235ms}@supports (animation-timing-function:linear(0,1)){$R:is([${A}motion="subtle"],[${SF}="smooth"]){--ap-sn:$6;--ap-bn:$6}}$R[${SF}="bouncy"]:not([${A}motion="subtle"]){--ap-sn:$2;--ap-bn:$2;--ap-p:86ms;--ap-s:380ms}@supports (animation-timing-function:linear(0,1)){$R[${SF}="bouncy"]:not([${A}motion="subtle"]){--ap-sn:$5;--ap-bn:$5}}`+
  `$M :is($B,$A){$t$T}$M :is($B)$N:active{scale:0.962;transition-duration:$p;transition-timing-function:$e}$M :is(.agy-select-trigger,[role="combobox"],[aria-haspopup="listbox"],[aria-haspopup="menu"])$N:active{scale:0.985;transition-duration:$p;transition-timing-function:$e}$R :is(.agy-overlay.animate-slideIn,[data-select-popup]){animation:none!}`+
  `$M :is(.ag-prism-dock-trigger,.swiss-stamp-pill,.swiss-tick,[data-swiss-snap],[${DT}="conversation-row-sidebar"],[${DT}="thinking-collapsible-trigger"],.ag-cs-code-fold-btn,.ag-cs-nav-outline-badge)$N:active{transform:none!}$M :is($W)$N:active{scale:0.986}$M :is($C)$N:hover{translate:0 -1px;scale:1.025}$M :is($C)$N:active{scale:0.93}`+
  `$M :is($U)$N:hover{translate:0 -1px}$M :is($U,$J)$N:active{scale:0.96}`+
  `$M $V{$tscale $s $n,$g $m $e,$d $m $e!}$M $V$N:active{scale:0.95}$M $S{$t$o $s $n,translate $s $n,$g $f $e!}`+
  `$M :is($K){$tscale $s $b,$g $f $e,$d $f $e}$M :is($K)$N:active{scale:0.88}$M :is($I){$t$d $m $e,$g $m $e,outline-color $f $e}`+
  `$M $G::-webkit-slider-thumb{$tscale $s $b,$g $f $e}$M $G:hover::-webkit-slider-thumb{scale:1.16}$M $G:active::-webkit-slider-thumb{scale:1.24}`+
  `$M $X{$t$o $m $n}$M .ag-sb{$t$d $f $e}$M .ag-sb-trk>i{$twidth 360ms $e}`+
  `$R:is([${A}motion="off"],[${SF}="off"],[${A}perf-mode="performance"],[${A}battery-saving="1"],[data-ag-swiss-safe-mode="1"]) :is($B,$A,$V,$S,$K,$I,$X,.ag-sb,.ag-sb-trk>i),$R:is([${A}motion="off"],[${SF}="off"],[${A}perf-mode="performance"],[${A}battery-saving="1"],[data-ag-swiss-safe-mode="1"]) $G::-webkit-slider-thumb{$tnone!}`+
  `@media (prefers-reduced-motion:reduce){$Z :is($B,$A,$V,$S,$K,$I,$X,.ag-sb,.ag-sb-trk>i),$Z $G::-webkit-slider-thumb{$tnone!}$Z :is($B,$W,$C,$A,$V,$K):is(:hover,:active){scale:none!;translate:none!}$Z $G:is(:hover,:active)::-webkit-slider-thumb{scale:none!}}`,
  {...CM,$R:R0,$M:M0,$Z:RM,$B:BTN,$W:ROW,$C:CTA,$I:INP,$K:CHK,$A:CRD,$V:SW,$S:SW_TH,$U:LF,$J:SB,$G:RG,$X:CHV}
);
const DH=':not([data-dark-tone="host"])',DM=`:host(${DH}:not([data-motion="off"]):not([${DSF}="off"]))`;
const DB='button:not(.rail-btn):not(.dock-subtab-btn):not(.seg-btn):not(.prism-seg-btn):not(.dock-seg-btn),[role="button"]:not(.pd-theme-card):not(.rail-btn):not(.dock-subtab-btn):not(.seg-btn):not(.prism-seg-btn):not(.dock-seg-btn),[role="tab"]:not(.rail-btn):not(.dock-subtab-btn),summary:not(.prism-fold-summary),.head-btn,.modified-pill,.btn-primary,.btn-subtle,.btn-ghost,.btn-danger-quiet,.dock-btn,.dock-btn-primary,.dock-btn-danger,.dock-btn-quiet,.prism-btn-accent,.prism-btn-ghost,.dock-toast-btn,.dock-zoom-btn,.dock-reset-btn,.prism-metric-pill,.dock-order-btn';
const DC='.wp-card,.pd-theme-card,.theme-card,.dock-theme-card,.prism-mascot-card,.dock-search-card,.dock-mod-card';
const DS='.prism-switch,.dock-switch',DI='.head-btn,.dock-reset-btn,.dock-zoom-btn',DR='.prism-slider,.prism-range';
const DF='.rail-btn,.dock-subtab-btn,.seg-btn,.prism-seg-btn,.dock-seg-btn,.prism-fold-summary';
const DL='.btn-subtle,.dock-btn,.btn-primary,.dock-btn-primary,.prism-btn-accent,.prism-btn-ghost,.btn-danger-quiet,.dock-btn-danger,.seg-btn,.prism-seg-btn,.dock-seg-btn,.head-btn';
const DOCK_CSS=xp(
  ':host($H){--ap-sn:$1;--ap-bn:$2;--ap-sm:$3;--ap-p:90ms;--ap-f:165ms;--ap-m:240ms;--ap-s:340ms}@supports (animation-timing-function:linear(0,1)){:host($H){--ap-sn:$4;--ap-bn:$5;--ap-sm:$6;--sw-esp:$4;--sw-esm:$6}}:host($H:is([data-motion="subtle"],['+DSF+'="smooth"])){--ap-sn:$3;--ap-bn:$3;--sw-esp:$3;--sw-esm:$3;--ap-p:78ms;--ap-f:130ms;--ap-m:185ms;--ap-s:225ms}@supports (animation-timing-function:linear(0,1)){:host($H:is([data-motion="subtle"],['+DSF+'="smooth"])){--ap-sn:$6;--ap-bn:$6;--sw-esp:$6;--sw-esm:$6}}:host($H['+DSF+'="bouncy"]:not([data-motion="subtle"])){--ap-sn:$2;--ap-bn:$2;--ap-p:84ms;--ap-s:380ms}@supports (animation-timing-function:linear(0,1)){:host($H['+DSF+'="bouncy"]:not([data-motion="subtle"])){--ap-sn:$5;--ap-bn:$5;--sw-esp:$5;--sw-esm:$6}}'+
  '$D .prism-dock:not(.is-resizing){$t$o 210ms $e,translate 240ms $e,opacity 180ms $e,background 180ms $e,width 210ms $e!}@starting-style{:host([data-dock-layout="overlay"]$H:not([data-motion="off"]):not(['+DSF+'="off"])) .prism-dock.is-open{opacity:0;translate:24px 0}}$D :is($B){$t$T}$D :is($B)$N:active{scale:0.958;transition-duration:$p;transition-timing-function:$e}$D :is($Y)$N:active{transform:none!}$D .rail-btn svg{$tscale $s $b}$D .rail-btn$N:hover svg{scale:1.07}$D .rail-btn$N:active svg{scale:0.90;transition-duration:$p;transition-timing-function:$e}'+
  '$D :is($Q)$N:hover{scale:1.06}$D :is($Q)$N:active{scale:0.91}$D .dock-reset-btn{$t$o $f $n,$T}$D :is($C){$tscale $s $n,translate $m $n,$g $f $e,$d $f $e,box-shadow $f $e!}$D :is(.wp-card,.pd-theme-card):hover{transform:none!}$D :is($C):not(.is-unsupported):hover{translate:0 -2px;scale:1.008}$D :is($C):not(.is-unsupported):active{scale:0.98}'+
  '$D :is($W){$tscale $s $n,$g $m $e,box-shadow $m $e!}$D :is($W)$N:active{scale:0.94}$D :is($W)::after{$t$o $s $n,width $f $n,$g $f $e!}$D :is($W)$N:active::after{width:17px}$D :is($W):is([aria-checked="true"],.is-on)$N:active::after{transform:translate3d(13px,0,0)}'+
  '$D :is(.prism-fold-chevron,.wp-path-fold-chevron){$t$o $m $n,color $f $e!}$D .ws-subparams{$tgrid-template-rows 260ms $e,opacity 200ms $e!}'+
  '$D .swiss-dial-needle{$theight $m $n,scale $m $n!}$D .swiss-dial-ticks{$topacity $m $e!}$D :is($L)::-webkit-slider-thumb{$tscale $s $b!}$D :is($L):hover::-webkit-slider-thumb{transform:none!;scale:1.18}$D :is($L):active::-webkit-slider-thumb{transform:none!;scale:1.26}'+
  ':host($H:is([data-motion="off"],['+DSF+'="off"])) :is(.prism-dock,$B,$C,.rail-btn svg,.prism-switch,.dock-switch,.ws-subparams,.swiss-dial-needle,.swiss-dial-ticks,.prism-fold-chevron,.wp-path-fold-chevron),:host($H:is([data-motion="off"],['+DSF+'="off"])) .prism-switch::after,:host($H:is([data-motion="off"],['+DSF+'="off"])) .dock-switch::after,:host($H:is([data-motion="off"],['+DSF+'="off"])) .prism-slider::-webkit-slider-thumb,:host($H:is([data-motion="off"],['+DSF+'="off"])) .prism-range::-webkit-slider-thumb{$tnone!}:host($H:is([data-motion="off"],['+DSF+'="off"])) :is($B,$C,.rail-btn svg):is(:hover,:active){scale:none!;translate:none!}',
  {...CM,$H:DH,$D:DM,$B:DB,$C:DC,$W:DS,$Q:DI,$L:DR,$Y:DL}
);
const INT_SEL=`${BTN},${DC}`;
const SKP_SEL=`input:not([type="checkbox"]):not([type="radio"]),textarea,select,[contenteditable],[data-sash-handle],[data-ag-swiss-no-spring="1"],.ag-swiss-folder-ghost,.dock-resize-handle,.is-unsupported,.agy-select-trigger,[role="combobox"],[aria-haspopup="listbox"],[aria-haspopup="menu"],${DF}`;
const POP_SEL=`[role="menu"],[role="listbox"],[role="dialog"]:not(.settings-modal-container),[role="tooltip"],[${DT}="model-selector-panel"],[${DT}="permissions-menu"],[${DT}="context-menu-popup"],[${DT}="context-menu-submenu-popup"],[${DT}="slash-command-menu"],[${DT}="fastpick"],.agy-dialog,.agy-toast,.toast-root,.ag-sb-c,.ag-ho,.dock-modal,.dock-toast`;
const DLG_SEL='[role="dialog"]:not(.settings-modal-container),.agy-dialog,.dock-modal';
const SEG_P=`[data-slot="toggle-group"],[role="tablist"]:not(.dock-rail):not(.dock-subtabs),[${DT}="settings-sidebar"]`;
const SEG_ITEM=`[role="tab"],[data-slot="toggle-group"]>button,[${DT}^="settings-nav-item-"]`;
const SEG_A='[data-pressed],[aria-selected="true"],[aria-current="page"],[data-ag-cs-nav-active="1"],[data-selected="true"]';
const AW=[A+'palette',A+'motion',SF,A+'perf-mode',A+'battery-saving','data-ag-swiss-safe-mode',A+'ignore-rm'];
const PTAGS=new Set(['DIV','ASIDE','SECTION','UL','DIALOG','NAV']);

const ACT=new WeakMap(),sf=f=>{try{return f()}catch{}},fn=v=>typeof v=='function';
const rDoc=(d,w)=>d?.documentElement?d:w?.document||(typeof document<'u'?document:G?.document||null);
const ga=(e,k)=>e?.getAttribute?.(k)||'',rc=e=>e&&fn(e.getBoundingClientRect)?sf(()=>e.getBoundingClientRect()):null;
const dis=e=>!e||!!(e.disabled||ga(e,'aria-disabled')=='true'||e.hasAttribute?.('data-disabled')||e.classList?.contains?.('is-disabled')||e.closest?.('[inert],[aria-disabled="true"],.is-disabled'));
const wa=(el,fr,op,fb=F_SN)=>{if(!el||!fn(el.animate))return null;try{return el.animate(fr,op)}catch{if(op&&typeof op.easing=='string'&&op.easing.startsWith('linear(')){try{return el.animate(fr,{...op,easing:fb})}catch{}}return null}};
const hitOf=raw=>{const e=raw?.nodeType==3?raw.parentElement:raw;if(!e||e.isContentEditable||!fn(e.closest)||e.closest(SKP_SEL)||e.closest(`${SW},${DS},${CHK}`))return null;const h=e.closest(INT_SEL);return h&&!dis(h)&&!h.closest?.(SKP_SEL)?h:null};
const scOf=e=>{const r=rc(e);if(!r||r.width<=0||r.height<=0)return .96;if(r.width>540&&r.height>220)return 0;const m=Math.max(r.width,r.height);return m<=44?.91:m<=180?.955:.982};
const putCss=(d,p,id,css)=>{if(!d||!p||!fn(d.createElement))return null;let s=sf(()=>p.getElementById?.(id)||p.querySelector?.('#'+id))||null;if(!s){s=d.createElement('style');s.id=id;s.setAttribute?.('data-ag-owned','1');s.textContent=css;p.appendChild(s)}else if(s.textContent!==css)s.textContent=css;return s};
const rmCss=(r,id)=>r&&sf(()=>(r.getElementById?.(id)||r.querySelector?.('#'+id))?.remove?.());

function mountSwissAppleMotion(opts={}){
  const doc=rDoc(opts.doc,opts.win),win=opts.win||doc?.defaultView||G;
  if(!doc?.documentElement||!win)return null;
  sf(()=>ACT.get(doc)?.destroy?.());
  let dead=0,dHost=null,dRt=null,dMo=null,bMo=null,hMo=null,mql=null,prs=null,dcl=0,sc=0,pc=0,dc=0,gc=0,lk='';
  const byEl=new WeakMap(),aSet=new Set(),seenPop=new WeakSet(),seenEv=new WeakSet();
  const once=ev=>!ev||(seenEv.has(ev)?0:(seenEv.add(ev),1));
  const feelOf=()=>{const f=ga(doc.documentElement,SF);return f=='off'||f=='smooth'||f=='bouncy'?f:'snappy'};
  const modeOf=()=>{const h=doc.documentElement;if(!h||ga(h,A+'palette')=='host'||ga(h,'data-ag-swiss-safe-mode')=='1'||ga(h,A+'battery-saving')=='1'||ga(h,A+'perf-mode')=='performance')return'off';const f=feelOf();if(f=='off')return'off';const m=ga(h,A+'motion')||'standard';if(m=='off')return'off';if(ga(h,A+'ignore-rm')!='1'&&((fn(win.__agPrismReducedMotion)&&sf(()=>win.__agPrismReducedMotion(doc,win)))||sf(()=>win.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)))return'off';if(m=='subtle'||f=='smooth')return'subtle';return f=='bouncy'?'bouncy':'full'};
  const trk=(el,a)=>{if(!a)return null;const pv=byEl.get(el);if(pv&&pv!==a){sf(()=>pv.cancel());aSet.delete(pv)}byEl.set(el,a);aSet.add(a);const cl=()=>{aSet.delete(a);if(byEl.get(el)===a)byEl.delete(el)};a.finished&&fn(a.finished.then)?a.finished.then(cl,cl):cl();return a};
  const cancel=()=>{for(const a of [...aSet])sf(()=>a.cancel());aSet.clear();prs=null};
  const run=(el,fr,d,e,fb)=>trk(el,wa(el,fr,{duration:d,easing:e},fb));
  const spring=(el,s,k='rebound')=>{const m=!dead&&el?.isConnected?modeOf():'off';if(m=='off')return;const sb=m=='subtle',bn=m=='bouncy';if(run(el,[{scale:''+(bn?Math.max(.84,s-.02):s)},{scale:'1'}],sb?185:(bn?370:320),sb?SPRING_SMOOTH:SPRING_BOUNCY,sb?F_SM:F_BN)){sc++;lk=k}};
  const togPop=el=>{const m=!dead&&el?.isConnected?modeOf():'off';if(m=='off')return;const sb=m=='subtle',bn=m=='bouncy',isSw=ga(el,'role')=='switch'||el.classList?.contains?.('prism-switch')||el.classList?.contains?.('dock-switch');if(run(el,[{scale:isSw?(bn?'0.91':'0.94'):(bn?'0.80':'0.84')},{scale:'1'}],sb?(isSw?190:175):(bn?(isSw?390:350):(isSw?340:300)),sb?SPRING_SMOOTH:SPRING_BOUNCY,F_BN)){sc++;lk=isSw?'switch':'check'}};
  const peerOf=btn=>{const p=btn.closest?.(SEG_P);return p&&btn.matches?.(SEG_ITEM)?[...(p.querySelectorAll?.(SEG_A)||[])].find(x=>x!==btn&&x.closest?.(SEG_P)===p&&x.matches?.(SEG_ITEM))||null:null};
  const segGlide=btn=>{const pv=peerOf(btn);if(!pv||btn.closest?.(DF))return;const isNav=ga(btn,DT).startsWith('settings-nav-item-');Promise.resolve().then(()=>Promise.resolve().then(()=>{const m=!dead&&btn.isConnected?modeOf():'off';if(m=='off')return;const sb=m=='subtle',bn=m=='bouncy',sc0=isNav?(bn?'0.975':'0.982'):(bn?'0.94':'0.96');if(run(btn,[{scale:sc0},{scale:'1'}],sb?175:(bn?320:260),sb?SPRING_SMOOTH:(bn?SPRING_BOUNCY:SPRING_SNAPPY),bn?F_BN:F_SN)){gc++;lk='segment'}}))};
  const popIn=n=>{if(dead||!n||n.nodeType!=1||seenPop.has(n)||n.classList?.contains?.('is-hidden')||n.classList?.contains?.('dock-modal-backdrop')||n.hidden||ga(n,'aria-hidden')=='true'||n.closest?.('.animate-slideIn,[data-select-popup],[data-starting-style],[data-ending-style],[data-base-ui-portal]'))return false;const m=modeOf();if(m=='off')return false;const r=rc(n),vw=win.innerWidth||1280,vh=win.innerHeight||800;if(r&&(r.width<=0||r.height<=0||(r.width>=vw*.94&&r.height>=vh*.94)))return false;seenPop.add(n);const sb=m=='subtle',bn=m=='bouncy',sbC=!!n.classList?.contains?.('ag-sb-c'),dlg=!sbC&&!!n.matches?.(DLG_SEL);if(run(n,[{opacity:0,scale:sbC||dlg?'0.96':'0.94',translate:sbC?'12px 0':(dlg?'0 10px':'0 6px')},{opacity:1,scale:'1',translate:'0 0'}],sb?165:(sbC?220:(dlg?320:(bn?300:260))),sbC||dlg||sb?SPRING_SMOOTH:(bn?SPRING_BOUNCY:SPRING_SNAPPY),sbC||dlg?F_SM:(bn?F_BN:F_SN))){pc++;lk=sbC?'popover':(dlg?'dialog':'popover');return true}return false};
  const discIn=d=>{const m=!dead&&d?.open&&d.children&&!d.classList?.contains?.('swiss-drawer')?modeOf():'off';if(m=='off')return;const sb=m=='subtle',bn=m=='bouncy';let c=0;for(const ch of d.children){if(!ch||ch.tagName=='SUMMARY')continue;if(run(ch,[{opacity:0,translate:'0 -8px',scale:'0.985 0.94'},{opacity:1,translate:'0 0',scale:'1 1'}],sb?175:(bn?320:280),sb?SPRING_SMOOTH:(bn?SPRING_BOUNCY:SPRING_SNAPPY),bn?F_BN:F_SN)&&++c>=4)break}if(c>0){dc++;lk='disclosure'}};

  const onPD=ev=>{if(dead||doc.hidden||!ev||ev.button>0||modeOf()=='off')return;const h=hitOf(ev.target);if(!h||peerOf(h)||!once(ev))return;const s=scOf(h);prs=s?{el:h,s,x:ev.clientX||0,y:ev.clientY||0,t:Date.now()}:null};
  const onPU=ev=>{if(ev&&ev.button>0)return;const p=prs;prs=null;if(!p||dead||doc.hidden||Date.now()-p.t>2000||Math.abs((ev?.clientX||0)-p.x)>18||Math.abs((ev?.clientY||0)-p.y)>18)return;spring(p.el,p.s,'pointer-spring')};
  const onPC=()=>{prs=null};
  const onKD=ev=>{if(dead||doc.hidden||!ev||ev.repeat||ev.isComposing||ev.keyCode==229||ev.altKey||ev.ctrlKey||ev.metaKey||(ev.key!='Enter'&&ev.key!=' '&&ev.code!='Space')||modeOf()=='off')return;const h=hitOf(ev.target);if(!h||peerOf(h)||(h.tagName=='A'&&(ev.key==' '||ev.code=='Space'))||!once(ev))return;const s=scOf(h);if(s)spring(h,s,'key-spring')};
  const onCK=ev=>{if(dead||doc.hidden||!ev||ev.defaultPrevented||ev.button>0||modeOf()=='off')return;const raw=ev.target?.nodeType==3?ev.target.parentElement:ev.target;if(!raw?.closest)return;const sw=raw.closest(`${SW},${DS},${CHK}`);if(sw&&!dis(sw)){if(once(ev))togPop(sw);return}const sg=raw.closest(SEG_ITEM);if(sg&&!dis(sg)&&once(ev))segGlide(sg)};
  const onTG=ev=>{if(!dead&&!doc.hidden&&ev?.target?.tagName=='DETAILS'&&ev.target.open&&once(ev))discIn(ev.target)};
  const scan=muts=>{if(dead||doc.hidden)return;const m=modeOf(),needD=!(dHost?.isConnected&&dRt);let nPop=0,sawD=0;if(dHost&&!dHost.isConnected)unhookDock();for(const mu of muts){if(mu.target?.closest?.(`[${DT}="autoscroll-viewport"]`))continue;for(const n of mu.addedNodes||[]){if(!n||n.nodeType!=1||(!PTAGS.has(n.tagName)&&!n.hasAttribute?.('role')&&!n.hasAttribute?.(DT)))continue;if(needD&&!sawD&&(n.matches?.(DH_SEL)||(n.childElementCount>0&&n.querySelector?.(DH_SEL))))sawD=1;if(m=='off'||nPop>=4||n.classList?.contains?.('settings-modal-container'))continue;if(n.matches?.(POP_SEL)){if(popIn(n))nPop++}else if(n.childElementCount>0&&n.querySelector){const s=n.querySelector(POP_SEL);if(s&&popIn(s))nPop++}}}if(sawD)hookDock()};

  const EVS=[['pointerdown',onPD],['pointerup',onPU],['pointercancel',onPC],['click',onCK],['keydown',onKD]];
  const bind=(t,on)=>{const m=on?'addEventListener':'removeEventListener';for(const[k,f]of EVS)sf(()=>t?.[m]?.(k,f,true))};
  const unhookDock=()=>{if(dHost)sf(()=>dHost.removeAttribute?.(DSF));if(dRt){if(dRt!==dHost){bind(dRt,0);sf(()=>dRt.removeEventListener?.('toggle',onTG,true))}rmCss(dRt,DOCK_STYLE_ID)}sf(()=>dMo?.disconnect?.());dMo=dRt=dHost=null};
  const hookDock=()=>{if(dead||ga(doc.documentElement,A+'palette')=='host'){unhookDock();return false}const h=sf(()=>doc.querySelector?.(DH_SEL)),sr=h?(h.shadowRoot||h):null;if(!sr){if(dRt)unhookDock();return false}if(dRt&&dRt!==sr)unhookDock();sf(()=>h.setAttribute?.(DSF,feelOf()));modeOf()=='off'?rmCss(sr,DOCK_STYLE_ID):putCss(doc,sr,DOCK_STYLE_ID,DOCK_CSS);if(dRt===sr){dHost=h;return true}dHost=h;dRt=sr;if(sr!==h){bind(sr,1);sf(()=>sr.addEventListener?.('toggle',onTG,true));if(win.MutationObserver)sf(()=>{dMo=new win.MutationObserver(scan);dMo.observe(sr,{childList:true,subtree:true})})}return true};
  const onDCL=()=>{dcl=0;if(!dead)sync()};
  const ensureBodyMo=()=>{if(bMo||!win.MutationObserver)return;if(doc.body)sf(()=>{bMo=new win.MutationObserver(scan);bMo.observe(doc.body,{childList:true,subtree:true})});else if(!dcl&&fn(doc.addEventListener)){dcl=1;doc.addEventListener('DOMContentLoaded',onDCL,{once:true})}};
  const sync=()=>{if(dead)return false;ensureBodyMo();if(ga(doc.documentElement,A+'palette')=='host'){sf(()=>doc.documentElement.removeAttribute?.('data-no-press-spring'));cancel();rmCss(doc,STYLE_ID);unhookDock();return false}sf(()=>doc.documentElement.setAttribute?.('data-no-press-spring','1'));putCss(doc,doc.head||doc.documentElement,STYLE_ID,HOST_CSS);hookDock();if(modeOf()=='off')cancel();return true};
  const onVB=ev=>{if(dead||(ev?.type=='blur'&&ev.target&&ev.target!==win))return;cancel();if(!doc.hidden&&!(dHost?.isConnected&&dRt))sync()},onRM=()=>{if(!dead)sync()};

  bind(win,1);doc.addEventListener?.('toggle',onTG,true);doc.addEventListener?.('visibilitychange',onVB,true);win.addEventListener?.('blur',onVB,false);
  if(win.MutationObserver){ensureBodyMo();sf(()=>{hMo=new win.MutationObserver(()=>sync());hMo.observe(doc.documentElement,{attributes:true,attributeFilter:AW})})}
  sf(()=>{mql=win.matchMedia?.('(prefers-reduced-motion: reduce)');mql?.addEventListener?.('change',onRM)});
  sync();

  const destroy=()=>{if(dead)return;dead=1;sf(()=>doc.documentElement.removeAttribute?.('data-no-press-spring'));cancel();rmCss(doc,STYLE_ID);unhookDock();if(dcl){sf(()=>doc.removeEventListener?.('DOMContentLoaded',onDCL));dcl=0}sf(()=>bMo?.disconnect?.());sf(()=>hMo?.disconnect?.());bMo=hMo=null;sf(()=>mql?.removeEventListener?.('change',onRM));mql=null;bind(win,0);sf(()=>doc.removeEventListener?.('toggle',onTG,true));sf(()=>doc.removeEventListener?.('visibilitychange',onVB,true));sf(()=>win.removeEventListener?.('blur',onVB,false));if(ACT.get(doc)===ctl)ACT.delete(doc)};
  const ctl={styleId:STYLE_ID,dockStyleId:DOCK_STYLE_ID,sync,cancel,destroy,dispose:destroy,getDebugState:()=>({destroyed:!!dead,feel:feelOf(),mode:modeOf(),styleMounted:!!sf(()=>doc.getElementById?.(STYLE_ID)),dockStyleMounted:!!(dRt&&sf(()=>dRt.getElementById?.(DOCK_STYLE_ID)||dRt.querySelector?.('#'+DOCK_STYLE_ID))),dockHooked:!!dRt,activeAnimations:aSet.size,springCount:sc,popoverCount:pc,disclosureCount:dc,segmentCount:gc,lastKind:lk})};
  ACT.set(doc,ctl);return ctl;
}
const dispose=(d,w)=>{const doc=rDoc(d,w),c=doc&&ACT.get(doc);if(c){c.destroy();return}if(doc){sf(()=>doc.documentElement?.removeAttribute?.('data-no-press-spring'));rmCss(doc,STYLE_ID);const h=sf(()=>doc.querySelector?.(DH_SEL));if(h)rmCss(h.shadowRoot||h,DOCK_STYLE_ID)}};
return Object.freeze({STYLE_ID,DOCK_STYLE_ID,SPRING_SNAPPY,SPRING_BOUNCY,SPRING_SMOOTH,HOST_CSS,DOCK_CSS,mountSwissAppleMotion,dispose});
});
