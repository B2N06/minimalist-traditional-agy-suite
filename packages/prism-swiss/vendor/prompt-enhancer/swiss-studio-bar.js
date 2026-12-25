// Ch23 Swiss Vertical Right Utility Rail: Telemetry/Flow, Enhance/Guide, Gemini Split, 4-Media Router, Stamps & Far-Right Send Pinning.
(function(R,F){const a=F(R),k='__agPrismSwissStudioBar';R&&(R[k]=a);typeof window<'u'&&(window[k]=a);typeof module<'u'&&module.exports&&(module.exports=a)})(typeof globalThis<'u'?globalThis:window,function(G){
'use strict';
const BID='ag-prism-swiss-studio-bar',CID=BID+'-css',DID=BID+'-card',RAIL_ATTR='data-ag-swiss-rail',SEND_ATTR='data-ag-swiss-send-wrap',DA='data-sb-act';
const FS='.agy-composer-footer,[data-testid="input-box-bottom-toolbar"]',SS='[data-testid="send-button"],[data-testid="input-send-button"],[data-testid="input-cancel-button"]',PS='#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],#ag-pulse-status-bar';
const STUDIO_CSS=(`html[$H] :is(#${BID},#${DID}){display:none!}$R:not(#_):not(#_):not(#_):not(#_) $F>:is($P,.ag-pe-c){display:none!}$R $F{$X;$J!}$R .agy-composer-footer>div:nth-child(1){flex:1 1 auto!;min-width:0!}$R:not(#_):not(#__) .agy-composer-footer>div:not(:first-child):not($P):not(.ag-pe-c),$R $F>[${SEND_ATTR}="1"],$R [data-testid="input-box-bottom-toolbar"] .ml-auto{margin-left:auto!;order:99!;flex:0 0 auto!}$R $F :is($S){order:99!}$K,$K-c{position:fixed;top:50%;transform:translateY(-50%);overflow:auto;--b:$Vs-border-hairline,#D5CEC0);--bg:$Vs-surface-card,#FAF8F3);--sb:$Vs-surface-sidebar,#EFEAE0);--tx:$Vs-text-primary,#1E1D1B);--mu:$Vs-text-muted,#5E584F);--a1:$Vs-accent-line,#7A2432);--a2:$Vs-status-ok-line,#3B5E4B);--a3:$Vs-status-warn-line,#87562B);--a4:$Vs-status-info-line,#35566B);--a5:$Vs-status-danger-line,#9E2A2B);$B;background:$Vbg);color:$Vtx);backdrop-filter:none!;box-shadow:none!;font:11px/1.35 sans-serif;font-variant-numeric:tabular-nums;$E;box-sizing:border-box}$K{right:12px;z-index:48!;width:112px;max-height:calc(100vh - 96px);$C;gap:6px;padding:7px 6px;border-top:2px solid $Va1)}$K[data-collapsed="1"]{width:30px;padding:6px 3px;align-items:center}$K[data-collapsed="1"] $K-body,$K-p[hidden],$K-st[hidden]{display:none!}$K[data-collapsed="1"] $K-ttl{writing-mode:vertical-rl;letter-spacing:2px}$K[data-collapsed="1"] $K-top{flex-direction:column;border-bottom:0;padding-bottom:0}$K-top,$K-mr,$K-h{$X;$J;gap:4px}$K-top{padding-bottom:4px;border-bottom:1px solid $Vb)}$K-ttl,$K-cap{font:700 10px/1.2 inherit;letter-spacing:.04em;color:$Vmu)}$K-fold{$B;background:0 0;color:inherit;width:18px;height:18px;padding:0;cursor:pointer;$X;justify-content:center;$E}:is($K-fold,$K-m):focus-visible{outline:2px solid $Va1);outline-offset:1px}$K-body,$K-sec{$C;gap:5px}$K-sec{gap:4px;padding-top:5px;border-top:1px solid $Vb)}$K-sec:first-child{padding-top:0;border-top:0}$K-m,$K-p{position:relative;width:100%;$B;background:$Vsb);color:inherit;cursor:pointer;$E}$K-m{$C;gap:2px;text-align:left;border-left:2px solid $Vac,$Va1));padding:3px 5px;font:inherit}$K-mr{width:100%}$K-mk{font-size:10px;opacity:.75}$K-mv{font-size:10.5px;font-weight:700}$K-m[data-warn="1"] $K-mv,$K-st[data-tone="warn"]{color:$Va3)}$K-m[data-warn="2"] $K-mv,$K-st[data-tone="error"]{color:$Va5)}$K-trk{width:100%;height:3px;background:$Vb);overflow:hidden}$K-trk>i{display:block;height:100%;width:0%;background:$Va1)}$K-p{text-align:center;padding:3px 5px;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}$K-p[data-loading="1"]{border-color:$Va1);opacity:.85}$K-p::after{content:"";position:absolute;inset:auto 0 0;height:2px;background:$Vac,$Va1));transform:scaleX(0);transform-origin:0 50%;transition:transform .22s $Vs-ease-kinetic)}$K-p:is(:hover,:focus-visible)::after{transform:scaleX(1)}$K-m2,$K-g{$G1fr 1fr;gap:4px}$K-g{gap:10px;margin:8px 0}$K-st{font-size:9.5px;line-height:1.3;color:$Vmu);word-break:break-word}$K-st[data-tone="ok"]{color:$Va2)}$K-c{right:132px;z-index:49!;width:min(520px,calc(100vw - 150px));max-height:74vh;padding:10px 12px}$K-col{border:1px solid $Vb);padding:8px;background:$Vsb)}$K-h{border-bottom:2px solid $Va1);padding-bottom:4px;font-weight:600;gap:8px}$K-h $K-p,$K-acts $K-p{width:auto;padding:2px 9px}$K-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:end;margin-top:8px}$K-dl{$Gauto 1fr;gap:4px 10px;margin:8px 0;font-size:11.5px}$K-dl dt{opacity:.7}$K-dl dd{margin:0;text-align:right;font-weight:600}@media(prefers-reduced-motion:reduce){$K-p::after{transition:none}}`)
.replace(/\$[RFPSBCEXKVGJH]/g,m=>({$R:`html[${RAIL_ATTR}="1"]:not([data-ag-cs-palette="host"])`,$H:'data-ag-cs-palette="host"',$J:'justify-content:space-between',$F:`:is(${FS})`,$P:PS,$S:SS,$B:'border:1px solid var(--b);border-radius:2px',$C:'display:flex;flex-direction:column',$E:'pointer-events:auto!',$X:'display:flex!;align-items:center!',$K:'.ag-sb',$V:'var(--',$G:'display:grid;grid-template-columns:'}[m])).replace(/!/g,'!important');
const {max,min,round}=Math,isN=v=>typeof v==='number'&&Number.isFinite(v),sa=(e,k,v)=>e?.setAttribute?.(k,v),ra=(e,k)=>e?.removeAttribute?.(k),fn=v=>typeof v==='function';
const AC={burgundy:1,zhuqing:2,zheshi:3,huaqing:4},acV=k=>`var(--a${AC[k]||1})`;
const DEF=[['prompt-guide','提示词导读','burgundy','请优化当前任务提示词，并给出关键概念与避坑。'],['plan-slice','切片规划','huaqing','请将需求拆解为最小可验证切片并明确门禁。'],['code-review','代码复核','zhuqing','请从正确性、安全、性能与可维护性复核改动。'],['handoff-now','交接归档','zheshi','请更新零密钥 HANDOFF.md 以便无损续接。']].map(([id,label,accent,prompt])=>({id,label,accent,prompt}));
const MED=[['image','图','burgundy'],['video','视','huaqing'],['ppt','PPT','zheshi'],['music','乐','zhuqing']];
const isSwiss=(d,o={})=>o.studioBarMode==='swiss'||!!(d?.documentElement?.hasAttribute?.('data-ag-swiss-kinetic')&&d.documentElement.getAttribute?.('data-ag-cs-palette')!=='host');
const fTok=n=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'k':String(round(n));
const qW=w=>{const r=isN(w?.remainingFraction)?w.remainingFraction:isN(w?.remainingPercent)?w.remainingPercent/100:null;return r===null?null:{r:max(0,min(1,r)),t:w.resetTime||w.resetsAt||''}};
const fEta=t=>{const d=max(0,(typeof t==='number'?t:Date.parse(t))-Date.now());if(!Number.isFinite(d))return'';const h=d/36e5|0;return h>=24?`${h/24|0}d${h%24}h`:h?`${h}h${d%36e5/6e4|0}m`:`${d/6e4|0}m`};
const pSnap=(sn,W)=>{
const sp=sn?.speed||{},cx=sp.context||{},mT=cx.maxTokens>0?cx.maxTokens:null,u0=isN(cx.usedTokens)?cx.usedTokens:null,uf=isN(cx.usedFraction)?max(0,min(1,cx.usedFraction)):u0!==null&&mT?min(1,u0/mT):null;
const pct=uf!==null?round(uf*100):null,model=cx.model||sp.model||'—',gs=Array.isArray(sn?.groups)?sn.groups:[],pk=W?.__agPrismTelemetry?.chooseQuotaGroupFallback||W?.__agPrismCapsuleSkin?.chooseQuotaGroupFallback;
const g=(fn(pk)?pk(gs,model):null)||gs[0]||null,w5=qW(g?.windows?.['5h']||g?.fiveHour),wW=qW(g?.windows?.weekly||g?.weekly),fc=sn?.flowCredits||null,ca=sp.cache,hit=isN(ca?.latestHitRate)?ca.latestHitRate:isN(ca?.hitRate)?ca.hitRate:isN(sp.cacheHitRate)?sp.cacheHitRate:null;
return{pct,uT:u0!==null?u0:uf!==null&&mT?round(uf*mT):null,mT,model,f5:w5?round(w5.r*100):null,e5:w5?fEta(w5.t):'',fW:wW?round(wW.r*100):null,eW:wW?fEta(wW.t):'',fc,fl:fc?.ok&&isN(fc.credits)?`${fc.credits} cr`:fc?.status==='unauthenticated'?'未登':'—',tps:isN(sp.tps)&&sp.tps>0?sp.tps.toFixed(1)+' tok/s':'—',ca:hit!==null?(hit*100).toFixed(1)+'%':'—'};
};
function createStudioBarController(opts={}){
const W=opts.win||G,D=opts.doc||W?.document;
let dead=0,fold=0,bar=0,sty=0,crd=0,cKey='',mH=0,offs=[],stamps=DEF.slice(),lG=0,lS=0,tR=0,eR=0,eS={loading:0,hasUndo:0,status:'',tone:''},wr=0,pBr=0,bFn=0,fBs=0;
const mk=(t,c,x,p)=>{const e=D.createElement(t);c&&(e.className=c);x!=null&&(e.textContent=String(x));p&&p.appendChild(e);return e};
const own=e=>(sa(e,'data-ag-prism-pe-owned','1'),e),setH=(e,h)=>{e.hidden=!!h;h?sa(e,'hidden',''):ra(e,'hidden')};
const rpc=(action,data={})=>{const b=opts.repoBridge||W?.__agPrismRepoBridge,p={action,input:{...data}};return fn(b)?Promise.resolve(b(p)):b?.call?Promise.resolve(b.call(p)):Promise.resolve({ok:!1,reason:'repo_bridge_unavailable'})};
const clip=(s,m=2400)=>{const str=String(s||'');try{if(JSON.stringify(str).length<=m)return str}catch{return str.slice(0,600)}let l=0,h=str.length;while(l<h){const d=l+h+1>>1;JSON.stringify(str.slice(0,d)).length<=m?l=d:h=d-1}return str.slice(0,l)};
const copy=async x=>{if(!x)return!1;try{if(W?.navigator?.clipboard?.writeText){await W.navigator.clipboard.writeText(x);return!0}}catch{}try{const a=D?.execCommand&&mk('textarea','',0,D.body||D.documentElement);if(a){a.value=x;a.readOnly=!0;a.style&&(a.style.cssText='position:fixed;opacity:0');try{a.select?.();return!!D.execCommand('copy')}finally{a.remove?.()}}}catch{}return!1};
const fEd=()=>opts.findEditor?.()||D?.querySelector?.('[data-testid="agent-input-box"] textarea,[data-testid="agent-input-box"] [contenteditable="true"],[data-lexical-editor="true"]'),isI=e=>e.tagName==='TEXTAREA'||e.tagName==='INPUT';
const rD=()=>{if(fn(opts.readDraft))return String(opts.readDraft()||'').trim();const e=fEd();return e?String((isI(e)?e.value:e.textContent)||'').trim():''};
const wD=t=>{if(fn(opts.writeDraft))return opts.writeDraft(t);const e=fEd();if(!e)return!1;isI(e)?e.value=t:e.textContent=t;try{e.dispatchEvent?.(new(W.Event||Event)('input',{bubbles:!0}))}catch{}return!0};
const onB=(b,f)=>{const s=ev=>{ev?.preventDefault?.();ev?.stopPropagation?.()};b.addEventListener('pointerdown',s);b.addEventListener('click',ev=>{s(ev);f(ev)});return b};
const mkB=(p,l,k,v,f,ac)=>{const b=mk('button','ag-sb-p',l,p);b.type='button';k&&sa(b,k,v);ac&&b.style?.setProperty?.('--ac',acV(ac));return onB(b,f)};
const sSW=()=>{if(dead||!D?.querySelectorAll)return;try{for(const ft of D.querySelectorAll(FS)||[]){let w=ft.querySelector?.(SS);while(w&&w.parentElement!==ft)w=w.parentElement;w&&sa(w,SEND_ATTR,'1')}}catch{}};
const pT=sn=>{
sn&&typeof sn==='object'&&(lS=sn);const cur=lS||W?.__agPrismTelemetry?.getLatestSnapshot?.()||W?.__agPrismMetricsBridge?.getLatestSnapshot?.()||null;if(!tR)return;
const p=pSnap(cur,W),wL=v=>v!==null&&v<=10?'2':v!==null&&v<=30?'1':'0',[c,f5,fW,fl]=tR;
c.v.textContent=p.pct!==null?p.pct+'%':'—';c.f.style&&(c.f.style.width=(p.pct??0)+'%');sa(c.b,'data-warn',p.pct>=85?'2':p.pct>=70?'1':'0');
f5.v.textContent=p.f5!==null?p.f5+'%':'—';sa(f5.b,'data-warn',wL(p.f5));fW.v.textContent=p.fW!==null?p.fW+'%':'—';sa(fW.b,'data-warn',wL(p.fW));fl.v.textContent=fBs?'刷新…':p.fl;
};
const bBr=()=>{if(wr||!W)return;pBr=fn(W.__agPulseExternalBridge)?W.__agPulseExternalBridge:0;W.__agPulseExternalBridge=bFn=ev=>{if(pBr){try{pBr(ev)}catch{}}!dead&&ev?.data&&pT(ev.data)};wr=1};
const uBr=()=>{if(!wr||!W)return;W.__agPulseExternalBridge===bFn&&(pBr?W.__agPulseExternalBridge=pBr:delete W.__agPulseExternalBridge);wr=pBr=bFn=0};
const rFQ=async()=>{
if(dead||fBs)return{ok:!1,reason:'busy'};fBs=1;pT();
try{const mb=W?.__agPrismMetricsBridge||G.__agPrismMetricsBridge,tl=W?.__agPrismTelemetry||G.__agPrismTelemetry,q={flowRefresh:!0,quotaRefresh:!0,force:!0},res=fn(mb?.getMetrics)?await mb.getMetrics(q):fn(tl?.refresh)?await tl.refresh({immediate:!0,...q}):null;if(!res)return{ok:!1,reason:'telemetry_offline'};!dead&&pT(res);return{ok:!0,data:res}}
catch(e){return{ok:!1,reason:String(e?.message||e)}}finally{fBs=0;!dead&&pT()}
};
const cC=()=>{while(offs.length){try{offs.pop()()}catch{}}try{crd?.remove?.()}catch{}crd=0;cKey=''};
const oC=(title,build,key='')=>{
cC();const rt=!dead&&D&&(D.body||D.documentElement);if(!rt)return null;cKey=String(key||'');
crd=own(mk('div','ag-sb-c',null,rt));sa(crd,'id',DID);sa(crd,'data-testid',DID);sa(crd,'role','dialog');crd.style&&(crd.style.pointerEvents='auto');
const hdr=mk('div','ag-sb-h',null,crd);mk('span','',title,hdr);mkB(hdr,'关闭',DA,'close-card',cC);build(crd);
if(fn(D.addEventListener)){
const ls=(e,f)=>{D.addEventListener(e,f,!0);offs.push(()=>D.removeEventListener?.(e,f,!0))};
ls('keydown',ev=>{ev?.key==='Escape'&&crd&&(ev.preventDefault?.(),ev.stopPropagation?.(),cC())});
const onO=ev=>{const t=ev?.target;crd&&!(t&&(crd.contains?.(t)||bar?.contains?.(t)))&&cC()};
const tm=setTimeout(()=>{!dead&&crd&&ls('pointerdown',onO)},0);tm?.unref?.();offs.push(()=>clearTimeout(tm));
}return crd;
};
const errC=(t,r,k)=>oC(t,rt=>mk('div','ag-sb-col',`操作未完成：${String(r?.reason||r?.error||(r?.timeout?'rpc_timeout':'bridge_offline'))}`,rt),k);
const oTC=()=>{
if(crd&&cKey==='telemetry'){cC();return{ok:!0,toggledClosed:!0}}
const p=pSnap(lS||W?.__agPrismTelemetry?.getLatestSnapshot?.()||null,W);
oC('额度与 Flow 详情',rt=>{
const dl=mk('dl','ag-sb-dl',null,rt),rw=(k,v)=>{mk('dt','',k,dl);mk('dd','',v,dl)};
rw('模型',p.model);rw('上下文',p.pct!==null?`${p.pct}%${p.uT!==null&&p.mT!==null?` (${fTok(p.uT)}/${fTok(p.mT)})`:''}`:'—');
rw('5h',p.f5!==null?`${p.f5}%${p.e5?` · ${p.e5}`:''}`:'—');rw('周',p.fW!==null?`${p.fW}%${p.eW?` · ${p.eW}`:''}`:'—');
rw('Flow',p.fl+(p.fc?.profile?` (${p.fc.profile})`:''));rw('缓存/速率',`${p.ca} · ${p.tps}`);
mkB(mk('div','ag-sb-acts',null,rt),'刷新额度与 Flow',DA,'refresh-telemetry',()=>{void rFQ().then(()=>{crd&&cKey==='telemetry'&&oTC()})});
},'telemetry');return{ok:!0};
};
const rPG=async(ov='')=>{
if(crd&&cKey==='prompt-guide'&&!ov){cC();return{ok:!0,toggledClosed:!0}}
const res=await rpc('studio.promptGuide',{prompt:clip(ov||rD())||'请帮我优化接下来的任务指令',projectName:clip(D?.title||'',180)});
if(dead)return res;if(!res?.ok){errC('提示词导读 · 异常',res,'prompt-guide-err');return res}lG=res;
oC(`提示词优化与导读 · ${res.conceptGuide?.domain||''}`,rt=>{
const g=mk('div','ag-sb-g',null,rt),c1=mk('div','ag-sb-col',null,g),c2=mk('div','ag-sb-col',null,g);
mk('strong','','优化提示词',c1);mk('div','',res.optimizedPrompt,c1);mk('strong','','背景导读与避坑',c2);
for(const it of res.conceptGuide?.concepts||[])mk('div','','• '+it,c2);for(const pf of res.conceptGuide?.pitfalls||[])mk('div','','! '+pf,c2);
const a=mk('div','ag-sb-acts',null,rt);mkB(a,'替换草稿',DA,'apply-guide',()=>{wD(res.optimizedPrompt);cC()});mkB(a,'送 Gemini 分屏',DA,'send-gemini',()=>{void rGS(res.optimizedPrompt);cC()});
},'prompt-guide');return res;
};
const rGS=async(ov='')=>{
const text=clip(ov||rD()),pre=await rpc('studio.geminiSplit',{draft:text,dryRun:!0});
if(dead)return{ok:!1,reason:'destroyed'};const copied=await copy(pre?.payload||'');if(dead)return{ok:!1,reason:'destroyed'};
if(!pre?.ok||pre?.geminiInstalled===!1){const fr={...pre,ok:!1,copied};errC('Gemini 分屏 · 异常',fr,'gemini-split-err');return fr}
const res=await rpc('studio.geminiSplit',{draft:text});!dead&&!res?.ok&&errC('Gemini 分屏 · 异常',res,'gemini-split-err');return{...res,copied};
};
const rMC=async mt=>{
const key=`media:${mt}`;if(crd&&cKey===key){cC();return{ok:!0,toggledClosed:!0}}
const res=await rpc('studio.routeMedia',{mediaType:mt});if(dead)return res;if(!res?.ok){errC('媒体路由 · 异常',res,key+'-err');return res}
oC(`${res.label} · 选择生成引擎`,rt=>{
res.noSpend&&mk('div','ag-sb-col','已启用 GFLOW_MCP_NO_SPEND 零消耗保护。',rt);
const a=mk('div','ag-sb-acts',null,rt);for(const o of res.options||[])mkB(a,o.label,'data-sb-media-opt',o.id,()=>{const c=rD();wD(c?`${o.directive}\n\n${c}`:o.directive);cC()});
},key);return res;
};
const sES=(st={})=>{
eS={...eS,...st};if(!eR)return;
eR.eb.textContent=eS.loading?'优化中…':'优化提示词';sa(eR.eb,'data-loading',eS.loading?'1':'0');setH(eR.rb,!eS.hasUndo);
eR.st.textContent=eS.status||'';setH(eR.st,!eS.status);eS.status&&eS.tone?sa(eR.st,'data-tone',eS.tone):ra(eR.st,'data-tone');
};
const rB=()=>{
if(dead||!D||!isSwiss(D,opts))return!1;
const host=opts.hostEl||D.querySelector?.('[data-testid="agent-input-box"],[data-testid="composer-editor"],.surface-composer')||null;if(!host)return!1;
if(!sty||!sty.isConnected){sty=D.getElementById?.(CID)||null;if(!sty){sty=own(mk('style','',STUDIO_CSS,D.head||D.body||host));sty.id=CID}else if(sty.textContent!==STUDIO_CSS)sty.textContent=STUDIO_CSS}
bar?.isConnected&&bar.remove();
bar=own(mk('aside','ag-sb',null,D.body||D.documentElement||host.parentNode||host));bar.id=BID;sa(bar,'data-testid',BID);sa(bar,'data-collapsed',fold?'1':'0');
mH=host;sa(D.documentElement,RAIL_ATTR,'1');sSW();bBr();
const top=mk('div','ag-sb-top',null,bar);mk('span','ag-sb-ttl',fold?'工具':'瑞士工具栏',top);
const fb=mk('button','ag-sb-fold',fold?'‹':'›',top);fb.type='button';fb.title=fold?'展开':'收起';sa(fb,DA,'toggle-fold');onB(fb,()=>{fold=!fold;rB()});
const body=mk('div','ag-sb-body',null,bar),sec=(k,c)=>{const s=mk('div','ag-sb-sec',null,body);sa(s,'data-sb-sec',k);mk('span','ag-sb-cap',c,s);return s};
const sTel=sec('telemetry','额度 · FLOW'),mkM=(k,l,ac,f,wb)=>{const b=mk('button','ag-sb-m',null,sTel);b.type='button';sa(b,'data-sb-tel',k);b.style?.setProperty?.('--ac',acV(ac));const r=mk('span','ag-sb-mr',null,b);mk('span','ag-sb-mk',l,r);const v=mk('span','ag-sb-mv','—',r),fl=wb?mk('i','',null,mk('span','ag-sb-trk',null,b)):null;onB(b,f);return{b,v,f:fl}};
tR=[mkM('ctx','上下文','burgundy',oTC,1),mkM('five','5h 额','zhuqing',oTC),mkM('week','周额','zhuqing',oTC),mkM('flow','Flow','huaqing',()=>void rFQ())];
tR[3].b.title='点击刷新 Flow 积分';pT();
const sT=sec('tools','优化 · 分屏');
const eb=mkB(sT,'优化提示词',DA,'enhance',()=>{eS.loading&&fn(opts.cancelEnhancement)?opts.cancelEnhancement():fn(opts.triggerEnhancement)?void opts.triggerEnhancement():void rPG()},'burgundy');
const rb=mkB(sT,'还原草稿',DA,'restore',()=>{fn(opts.restoreDraft)&&opts.restoreDraft()},'zheshi');
eR={eb,rb,st:mk('div','ag-sb-st','',sT)};sES();
mkB(sT,'提示词导读',DA,'prompt-guide',()=>void rPG(),'burgundy');mkB(sT,'Gemini 分屏',DA,'gemini-split',()=>void rGS(),'huaqing');
const mG=mk('div','ag-sb-m2',null,sec('media','FLOW 媒体'));for(const[mt,l,ac]of MED)mkB(mG,l,'data-sb-media',mt,()=>void rMC(mt),ac);
const sS=sec('stamps','快捷印章');for(const s of stamps){const b=mkB(sS,s.label,'data-sb-stamp',s.id,()=>wD(s.prompt),s.accent||'burgundy');b.title=s.prompt||s.label}
return!0;
};
const sPS=async(pn='')=>{const res=await rpc('studio.projectStamps',{projectName:pn||D?.title||''});if(!dead&&res?.ok&&res.stamps?.length){const sg=a=>a.map(s=>`${s?.id}:${s?.label}:${s?.accent}`).join('|'),ch=sg(res.stamps)!==sg(stamps);stamps=res.stamps;(ch||!bar?.isConnected)&&rB()}return res};
const ds=()=>{dead=1;cC();uBr();try{ra(D?.documentElement,RAIL_ATTR);D?.querySelectorAll?.(`[${SEND_ATTR}]`)?.forEach?.(n=>ra(n,SEND_ATTR));bar?.remove?.();sty?.remove?.()}catch{}bar=sty=mH=tR=eR=0};
return{mount:rB,syncProjectStamps:sPS,syncSendWrap:sSW,syncEnhancerState:sES,paintTelemetry:pT,refreshFlowAndQuota:rFQ,openTelemetryCard:oTC,runPromptGuide:rPG,runGeminiSplit:rGS,runMediaChooser:rMC,closeCard:cC,destroy:ds,getDebugState:()=>({mounted:!!(bar&&bar.isConnected&&(!mH||mH.isConnected!==!1)),collapsed:!!fold,railActive:D?.documentElement?.getAttribute?.(RAIL_ATTR)==='1',cardOpen:!!(crd&&crd.isConnected),stampCount:stamps.length,lastGuide:lG})};
}
return Object.freeze({STUDIO_CSS,RAIL_ATTR,SEND_ATTR,isSwiss,createStudioBarController});
});
