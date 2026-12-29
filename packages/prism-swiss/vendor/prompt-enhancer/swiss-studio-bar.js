// Ch23 Swiss Rail
(function(R,F){const a=F(R),k='__agPrismSwissStudioBar';R&&(R[k]=a);typeof window<'u'&&(window[k]=a);typeof module<'u'&&(module.exports=a)})(globalThis,function(G){
'use strict';
const BID='ag-prism-swiss-studio-bar',CID=BID+'-css',DID=BID+'-card',RA='data-ag-swiss-rail',SA='data-ag-swiss-send-wrap',DA='data-sb-act',PA='data-ag-cs-palette',KA='data-ag-swiss-kinetic',DT='data-testid',C='ag-sb-',PG='prompt-guide',GS='gemini-split',TM='telemetry',VT='asset-vault',AL='allocator',FOLD_KEY='ag-prism-swiss-rail-fold';
const IB=`[${DT}="input-box-bottom-toolbar"]`,FS='.agy-composer-footer,'+IB,SS=`[${DT}="send-button"],[${DT}="input-send-button"],[${DT}="input-cancel-button"]`,PS='#ag-prism-pulse-bar,[data-ag-prism-pulse-bar],#ag-pulse-status-bar';
const CSS=(`html[$H] :is(#${BID},#${DID}){display:none!}$R:not(#_):not(#_):not(#_):not(#_) $F>:is($P,.ag-pe-c){display:none!}$R $F{$X;$J!}$R $F>div:nth-child(1){flex:1 1 auto!;min-width:0!}$R:not(#_):not(#__) .agy-composer-footer>div:not(:first-child):not($P):not(.ag-pe-c),$R $F>[${SA}="1"],$R $N .ml-auto{margin-left:auto!;order:99!;flex:0 0 auto!}$R $F :is($S){order:99!}$K,$K-c{position:fixed;top:50%;$Y:translateY(-50%);overflow-x:hidden;overflow-y:auto;--b:$Vs-border-hairline,#D5CEC0);--bg:$Vs-surface-card,#FAF8F3);--sb:$Vs-surface-sidebar,#EFEAE0);--tx:$Vs-text-primary,#1E1D1B);--mu:$Vs-text-muted,#5E584F);--a1:$Vs-accent-line,#7A2432);--a2:$Uok-line,#3B5E4B);--a3:$Uwarn-line,#87562B);--a4:$Uinfo-line,#35566B);--a5:$Udanger-line,#9E2A2B);$B;$M$Vbg);$O$Vtx);backdrop-filter:none!;box-shadow:none!;font:11px/1.35 sans-serif;font-variant-numeric:tabular-nums;$E;box-sizing:border-box}$K{right:12px;z-index:48!;width:112px;max-height:calc(100vh - 96px);$C;gap:6px;$Z:7px 6px;$Wtop:2px solid $Va1)}$K$0{width:30px;$Z:6px 3px;align-items:center}$K$0 $K-body,$K-p[hidden],$K-st[hidden]{display:none!}$K$0 $K-ttl{writing-mode:vertical-rl;letter-spacing:2px}$K$0 $K-top{flex-direction:column;$Wbottom:0;$Z-bottom:0}$K-top,$K-mr,$K-h{$X;$J;gap:4px}$K-top{$Z-bottom:4px;$Wbottom:1px solid $Vb)}$K-ttl,$K-cap{font:700 10px/1.2 sans-serif;letter-spacing:.04em;$O$Vmu)}$K-fold{$B;$M0 0;$Oinherit;width:18px;height:18px;$Z:0;$I;$X;justify-content:center;$E}:is($K-fold,$K-m,$K-p):focus-visible{outline:2px solid $Va1);outline-offset:1px}$K-body,$K-sec{$C;gap:5px}$K-sec{gap:4px;$Z-top:5px;$Wtop:1px solid $Vb)}$K-sec:first-child{$Z-top:0;$Wtop:0}$K-m,$K-p{position:relative;$T;$B;$M$Vsb);$Oinherit;$I;$E}$K-m{$C;gap:2px;$Aleft;$Wleft:2px solid $Vac,$Va1));$Z:3px 5px;font:inherit}$K-mr{$T}$K-mk{$Q10px;opacity:.75}$K-mv{$Q10.5px;$D700}$K-m[data-warn="1"] $K-mv,$K-st[data-tone="warn"],$K-p[data-warn="1"]{$O$Va3)}$K-p[data-warn="1"]{$Wcolor:$Va3)}$K-m[data-warn="2"] $K-mv,$K-st[data-tone="error"]{$O$Va5)}$K-trk{$T;height:3px;$M$Vb);$L}$K-trk>i{display:block;height:100%;width:0%;$M$Va1)}$K-p{$Acenter;$Z:3px 5px;$Q11px;white-space:nowrap;$L;text-overflow:ellipsis}$K-p[data-loading="1"]{$Wcolor:$Va1);opacity:.85}$K-p::after{content:"";position:absolute;inset:auto 0 0;height:2px;$M$Vac,$Va1));$Y:scaleX(0);$Y-origin:0 50%;transition:$Y .22s $Vs-ease-kinetic)}$K-p:is(:hover,:focus-visible)::after{$Y:scaleX(1)}$K-m2,$K-g{$G1fr 1fr;gap:4px}$K-g,$K-dl{margin:8px 0}$K-g{gap:10px}$K-st{$Q9.5px;line-height:1.3;$O$Vmu);word-break:break-word}$K-st[data-tone="ok"]{$O$Va2)}$K-c{right:132px;z-index:49!;width:min(520px,calc(100vw - 150px));max-height:74vh;$Z:10px 12px}$K-col{$B;$Z:8px;$M$Vsb)}$K-vl{$C;gap:6px;margin:8px 0}$K-vi{$B;$Z:6px 8px;$M$Vsb);$C;gap:3px}$K-vm{$X;$J;$Q10px;$O$Vmu)}$K-h{$Wbottom:2px solid $Va1);$Z-bottom:4px;$D600;gap:8px}$K-h $K-p,$K-acts $K-p{width:auto;$Z:2px 9px}$K-acts{display:flex;flex-wrap:wrap;gap:6px;justify-content:end;margin-top:8px}$K-dl{$Gauto 1fr;gap:4px 10px;$Q11.5px}$K-dl dt{opacity:.7}$K-dl dd{margin:0;$Aright;$D600}@media(prefers-reduced-motion:reduce){$K-p::after{transition:none}}`)
.replace(/\$[A-Z0]/g,m=>({$0:'[data-collapsed="1"]',$R:`html[${RA}="1"]:not([${PA}="host"])`,$H:`${PA}="host"`,$J:'justify-content:space-between',$F:`:is(${FS})`,$P:PS,$S:SS,$N:IB,$B:'border:1px solid var(--b);border-radius:2px',$C:'display:flex;flex-direction:column',$E:'pointer-events:auto!',$X:'display:flex!;align-items:center!',$K:'.ag-sb',$V:'var(--',$U:'var(--s-status-',$G:'display:grid;grid-template-columns:',$M:'background:',$O:'color:',$W:'border-',$Z:'padding',$Q:'font-size:',$L:'overflow:hidden',$Y:'transform',$T:'width:100%',$A:'text-align:',$I:'cursor:pointer',$D:'font-weight:'}[m])).replace(/!/g,'!important');
const {max,min,round:R0}=Math,isN=Number.isFinite,sa=(e,k,v)=>e?.setAttribute?.(k,v),ra=(e,k)=>e?.removeAttribute?.(k),fn=v=>typeof v=='function',pR=v=>Promise.resolve(v),sf=f=>{try{return f()}catch{}},stp=ev=>{ev?.preventDefault?.();ev?.stopPropagation?.()},up=e=>!!e?.isConnected;
const AC={burgundy:1,zhuqing:2,zheshi:3,huaqing:4,b:1,z:2,o:3,h:4},acV=k=>`var(--a${AC[k]||1})`;
const DEF=[[PG,'提示词导读','b','优化当前提示词并给避坑。'],['plan-slice','切片规划','h','拆解为最小可验证切片。'],['code-review','代码复核','z','复核正确性、安全与性能。'],['handoff-now','交接归档','o','更新零密钥 HANDOFF.md。']].map(([id,label,accent,prompt])=>({id,label,accent,prompt}));
const MED=[['image','图','b'],['video','视','h'],['ppt','PPT','o'],['music','乐','z']],DR={ok:!1,reason:'destroyed'};
const isSwiss=(d,o={})=>{const e=d?.documentElement;return e?.getAttribute?.(PA)=='host'?!1:o.studioBarMode=='swiss'||!!e?.hasAttribute?.(KA)};
const fTok=n=>n>=1e6?(n/1e6).toFixed(2)+'M':n>=1e3?(n/1e3).toFixed(1)+'k':''+R0(n);
const pTs=t=>{const m=typeof t=='number'?(t>1e11?t:t*1e3):Date.parse(t||'');return isN(m)?m:null};
const qW=w=>{if(!w||w.available===!1||w.disabled)return;const t=w.resetAt||w.resetTime||w.resetsAt||'',m=pTs(t);if(w.expired||(m&&m<=Date.now()))return{r:1,t:''};const v=[w.remaining,w.remainingFraction,isN(w.remainingPercent)?w.remainingPercent/100:null].find(isN);return v!=null?{r:max(0,min(1,v)),t}:0};
const gW=(x,k,a=k)=>qW(x?.windows?.[k]||x?.[a]),f5W=x=>gW(x,'5h','fiveHour');
const fEta=t=>{const m=pTs(t),d=m!=null?m-Date.now():0;if(!isN(d)||d<=0)return'';const h=d/36e5|0;return h>=24?`${h/24|0}d${h%24}h`:h?`${h}h${d%36e5/6e4|0}m`:`${max(1,d/6e4|0)}m`};
const pSnap=(sn,W)=>{
const sp=sn?.speed||{},cx=sp.context||{},mT=cx.maxTokens>0?cx.maxTokens:null,u0=isN(cx.usedTokens)?cx.usedTokens:null,uf=isN(cx.usedFraction)?max(0,min(1,cx.usedFraction)):u0!=null&&mT?min(1,u0/mT):null;
const pct=uf!=null?R0(uf*100):null,model=cx.model||sp.model||'—',gs=Array.isArray(sn?.groups)?sn.groups:[],T=W?.__agPrismTelemetry||G.__agPrismTelemetry,pk=W?.__agCsUsageCore?.chooseQuotaGroup||T?.chooseQuotaGroupFallback||W?.__agPrismCapsuleSkin?.chooseQuotaGroupFallback;
const g=(fn(pk)?pk(gs,model):0)||gs.find(x=>f5W(x)||gW(x,'weekly'))||gs[0],w5=f5W(g),wW=gW(g,'weekly'),fc=sn?.flowCredits||null,ca=sp.cache,hit=[ca?.latestHitRate,ca?.hitRate,sp.cacheHitRate].find(isN);
return{pct,uT:u0!=null?u0:uf!=null&&mT?R0(uf*mT):null,mT,model,f5:w5?R0(w5.r*100):null,e5:w5?fEta(w5.t):'',fW:wW?R0(wW.r*100):null,eW:wW?fEta(wW.t):'',fc,fl:fc?.ok&&isN(fc.credits)&&fc.credits>=0?`${R0(fc.credits)} cr`:fc?.status=='unauthenticated'?'未登':fc?.status=='warming'?'…':'—',tps:isN(sp.tps)&&sp.tps>0?sp.tps.toFixed(1)+' tok/s':'—',ca:hit!=null?(hit*100).toFixed(1)+'%':'—'};
};
function createStudioBarController(O={}){
const W=O.win||G,D=O.doc||W?.document;
const rdFold=()=>O.initialCollapsed!=null?!!O.initialCollapsed:!!sf(()=>W?.localStorage?.getItem?.(FOLD_KEY)==='1');
const wrFold=v=>sf(()=>W?.localStorage?.setItem?.(FOLD_KEY,v?'1':'0'));
let dead=0,fold=rdFold(),bar=0,sty=0,crd=0,cKey='',mH=0,offs=[],stamps=DEF.slice(),lG=0,lS=0,tR=0,eR=0,eS={},wr=0,pBr=0,bFn=0,fBs=0,pMo=0,pvDr=null,alBtn=0,alDue=0,alMeta=null,alChkDone=0,alTmr=0,hkOn=0,ttlEl=0,fbEl=0,fAn=0;
const mk=(t,c,p,x)=>{const e=D.createElement(t);c&&(e.className=c);x!=null&&(e.textContent=''+x);p&&p.appendChild(e);return e},dv=(c,p,x)=>mk('div',c,p,x),spn=(c,p,x)=>mk('span',c,p,x),bt=(c,p,x)=>{const b=mk('button',c,p,x);b.type='button';return b};
const de=()=>D?.documentElement,rtEl=()=>D&&(D.body||de()),qa=(r,s)=>r?.querySelectorAll?.(s)||[],tl=()=>W?.__agPrismTelemetry||G.__agPrismTelemetry,mb=()=>W?.__agPrismMetricsBridge||G.__agPrismMetricsBridge;
const own=e=>(sa(e,'data-ag-swiss-sb-owned','1'),e),setH=(e,h)=>{e.hidden=!!h;h?sa(e,'hidden',''):ra(e,'hidden')};
const rpc=(a,data={})=>{const b=O.repoBridge||W?.__agPrismRepoBridge,p={action:'studio.'+a,input:{...data}};return pR().then(()=>fn(b)?b(p):b?.call?b.call(p):{ok:!1,reason:'repo_bridge_unavailable'}).catch(e=>({ok:!1,reason:''+(e?.message||e)}))};
const clip=(s,m=2400)=>{let x=''+(s||'');try{while(JSON.stringify(x).length>m)x=x.slice(0,max(0,(x.length*.8|0)-1))}catch{return x.slice(0,600)}return x};
const copy=async x=>{if(!x)return!1;try{if(W?.navigator?.clipboard?.writeText){await W.navigator.clipboard.writeText(x);return!0}}catch{}return!!sf(()=>{const a=D?.execCommand&&mk('textarea','',rtEl());if(!a)return;a.value=x;a.select?.();const r=!!D.execCommand('copy');a.remove?.();return r})};
const fEd=()=>O.findEditor?.()||D?.querySelector?.(`[${DT}="agent-input-box"] textarea,[${DT}="agent-input-box"] [contenteditable="true"],[data-lexical-editor="true"]`),isI=e=>e.tagName=='TEXTAREA'||e.tagName=='INPUT';
const rD=()=>{if(fn(O.readDraft))return String(O.readDraft()||'').trim();const e=fEd();return e?String((isI(e)?e.value:e.textContent)||'').trim():''};
const wD=t=>{
  if(fn(O.writeDraft))return O.writeDraft(t);
  const e=fEd();if(!e)return!1;
  if(isI(e)){
    const st=sf(()=>Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e),'value')?.set);
    st?st.call(e,t):e.value=t;
    sf(()=>e.dispatchEvent?.(new(W.Event||Event)('input',{bubbles:!0})));
    return!0;
  }
  sf(()=>{W?.__agPrismStrictInputFocus?.allowReturnFocus?.(400);e.focus?.()});
  const ok=sf(()=>{
    if(!fn(D?.execCommand)||!fn(W?.getSelection))return!1;
    const sel=W.getSelection(),rng=D.createRange?.();
    if(!sel||!rng)return!1;
    rng.selectNodeContents(e);sel.removeAllRanges();sel.addRange(rng);
    return!!D.execCommand('insertText',!1,t);
  });
  if(!ok){e.textContent=t;sf(()=>e.dispatchEvent?.(new(W.Event||Event)('input',{bubbles:!0})))}
  return!0;
};
const onB=(b,f)=>{b.addEventListener('pointerdown',stp);b.addEventListener('click',ev=>{stp(ev);f(ev)});return b};
const mkB=(p,l,k,v,f,ac)=>{const b=bt(C+'p',p,l);k&&sa(b,k,v);ac&&b.style?.setProperty?.('--ac',acV(ac));return onB(b,f)};
const sSW=()=>{!dead&&D&&sf(()=>{for(const ft of qa(D,FS)){let w=ft.querySelector?.(SS);while(w&&w.parentElement!==ft)w=w.parentElement;const t=w&&w!==ft.firstElementChild?w:0;for(const n of qa(ft,`[${SA}]`))n!==t&&ra(n,SA);t&&sa(t,SA,'1')}})};
const gSn=()=>lS||tl()?.getLatestSnapshot?.()||mb()?.getLatestSnapshot?.()||null;
const pT=sn=>{
if(sn&&typeof sn=='object'){const ps=lS?.speed,ns=sn.speed,sp=ns&&ps&&!ns.context&&ps.context?{...ps,...ns,context:ps.context}:ns||ps,cg=sn.quotaContext&&lS?.quotaContext&&sn.quotaContext!=lS.quotaContext;lS=lS?{...lS,...sn,speed:sp,groups:sn.groups?.length||cg?sn.groups:lS.groups,flowCredits:sn.flowCredits??lS.flowCredits}:sn}
const cur=gSn();if(!tR)return;
const p=pSnap(cur,W),wL=v=>v!=null&&v<=10?'2':v!=null&&v<=30?'1':'0',sv=(x,v,w)=>{x.v.textContent=v!=null?v+'%':'—';sa(x.b,'data-warn',w)},[c,f5,fW,fl]=tR;
sv(c,p.pct,p.pct>=85?'2':p.pct>=70?'1':'0');c.f.style&&(c.f.style.width=(p.pct??0)+'%');sv(f5,p.f5,wL(p.f5));sv(fW,p.fW,wL(p.fW));fl.v.textContent=fBs?'刷新…':p.fl;
};
const bBr=()=>{if(wr||!W)return;pBr=fn(W.__agPulseExternalBridge)?W.__agPulseExternalBridge:0;W.__agPulseExternalBridge=bFn=ev=>{pBr&&sf(()=>pBr(ev));!dead&&ev?.data&&pT(ev.data)};wr=1};
const uBr=()=>{if(!wr||!W)return;W.__agPulseExternalBridge===bFn&&(pBr?W.__agPulseExternalBridge=pBr:delete W.__agPulseExternalBridge);wr=pBr=bFn=0};
const rFQ=async()=>{
if(dead||fBs)return{ok:!1,reason:'busy'};fBs=1;pT();
try{const m=mb(),t=tl(),cid=gSn()?.speed?.conversationId,q={flowRefresh:!0,quotaRefresh:!0,force:!0};cid&&(q.conversationId=cid);const res=fn(m?.getMetrics)?await m.getMetrics(q):fn(t?.refresh)?await t.refresh({immediate:!0,...(cid?{cascadeId:cid}:{}),...q}):null;if(!res)return{ok:!1,reason:'telemetry_offline'};!dead&&pT(res);return{ok:!0,data:res}}
catch(e){return{ok:!1,reason:''+(e?.message||e)}}finally{fBs=0;!dead&&pT()}
};
const cC=()=>{while(offs.length)sf(offs.pop());sf(()=>crd?.remove?.());crd=0;cKey=''};
const tC=k=>crd&&cKey==k?(cC(),{ok:!0,toggledClosed:!0}):0;
const oC=(title,build,key='')=>{
cC();const rt=!dead&&rtEl();if(!rt)return null;cKey=''+(key||'');
crd=own(dv(C+'c',rt));crd.id=DID;sa(crd,DT,DID);sa(crd,'role','dialog');sa(crd,'aria-label',title);crd.style&&(crd.style.pointerEvents='auto');
const hdr=dv(C+'h',crd);spn('',hdr,title);mkB(hdr,'关闭',DA,'close-card',cC);build(crd);
if(fn(D.addEventListener)){
const ls=(e,f)=>{D.addEventListener(e,f,!0);offs.push(()=>D.removeEventListener?.(e,f,!0))};
ls('keydown',ev=>{ev?.key=='Escape'&&crd&&(stp(ev),cC())});
const onO=ev=>{const t=ev?.target;crd&&!(t&&(crd.contains?.(t)||bar?.contains?.(t)))&&cC()};
const tm=setTimeout(()=>{!dead&&crd&&ls('pointerdown',onO)},0);tm?.unref?.();offs.push(()=>clearTimeout(tm));
}return crd;
};
const eC=(t,r,k)=>oC(`${t} · 异常`,rt=>dv(C+'col',rt,`异常：${r?.reason||r?.error||(r?.timeout?'rpc_timeout':'bridge_offline')}`),k);
const oTC=keep=>{
if(!keep){const t=tC(TM);if(t)return t}
const p=pSnap(gSn(),W),fQ=(v,e)=>v!=null?`${v}%${e?` · ${e}`:''}`:'—';
oC('额度与 Flow 详情',rt=>{
const dl=mk('dl',C+'dl',rt),rw=(k,v)=>{mk('dt','',dl,k);mk('dd','',dl,v)};
rw('模型',p.model);rw('上下文',p.pct!=null?`${p.pct}%${p.uT!=null&&p.mT!=null?` (${fTok(p.uT)}/${fTok(p.mT)})`:''}`:'—');
rw('5h',fQ(p.f5,p.e5));rw('周',fQ(p.fW,p.eW));
rw('Flow',p.fl+(p.fc?.profile?` (${p.fc.profile})`:'')+(!p.fc?.ok&&p.fc?.reason&&p.fc.reason!='signed_out_shell'?` · ${p.fc.reason}`:''));rw('缓存/速率',`${p.ca} · ${p.tps}`);
mkB(dv(C+'acts',rt),'刷新额度与 Flow',DA,'refresh-telemetry',()=>{void rFQ().then(()=>{!dead&&crd&&cKey==TM&&oTC(1)})});
},TM);return{ok:!0};
};
const rPG=async(ov='')=>{
const t=!ov&&tC(PG);if(t)return t;
const res=await rpc('promptGuide',{prompt:clip(ov||rD())||'优化接下来的任务',projectName:clip(D?.title||'',180)});
if(dead)return res;if(!res?.ok){eC('提示词导读',res,PG+'-err');return res}lG=res;
oC(`提示词导读 · ${res.conceptGuide?.domain||''}`,rt=>{
const g=dv(C+'g',rt),c1=dv(C+'col',g),c2=dv(C+'col',g);
mk('strong','',c1,'优化提示词');dv('',c1,res.optimizedPrompt);mk('strong','',c2,'背景导读与避坑');
for(const it of res.conceptGuide?.concepts||[])dv('',c2,'• '+it);for(const pf of res.conceptGuide?.pitfalls||[])dv('',c2,'! '+pf);
const a=dv(C+'acts',rt);mkB(a,'替换草稿',DA,'apply-guide',()=>{pvDr=rD();wD(res.optimizedPrompt);sES();cC()});mkB(a,'送 Gemini 分屏',DA,'send-gemini',()=>{void rGS(res.optimizedPrompt);cC()});
},PG);return res;
};
const applyStamp=prompt=>{
  const cur=rD();
  if(!cur){pvDr='';wD(prompt);sES();return}
  if(cur.includes(prompt))return;
  pvDr=cur;
  wD(`${cur}\n\n${prompt}`);
  sES();
};
const rAV=async()=>{
  const t=tC(VT);if(t)return t;
  const res=await rpc('assetVault',{});
  if(dead)return res;if(!res?.ok){eC('资产溯源匣',res,VT+'-err');return res}
  oC(`创作资产溯源匣 (${res.total||0})`,rt=>{
    const items=Array.isArray(res.items)?res.items:[];
    if(!items.length){dv(C+'col',rt,'当前工作区 assets/studio-vault/ 暂无 .meta.json 创作记录。');return}
    const ls=dv(C+'vl',rt);
    for(const it of items.slice(0,8)){
      const card=dv(C+'vi',ls),meta=dv(C+'vm',card);
      spn('',meta,`${it.mediaType} · ${it.engine}${it.model?' / '+it.model:''}`);
      spn('',meta,it.credits!=null?`${it.credits} cr`:(it.createdAt||'').slice(0,10));
      dv('',card,it.prompt||it.file);
      if(it.prompt)mkB(dv(C+'acts',card),'复用提示词',DA,'reuse-vault',()=>{applyStamp(it.prompt);cC()},'h');
    }
  },VT);return res;
};
const setAlBadge=(cy,hy)=>{
  alMeta={cy:cy||null,hy:hy||null};
  alDue=!!(cy?.due&&cy?.hasActionable);
  if(!alBtn)return;
  if(alDue){
    sa(alBtn,'data-warn','1');
    const mb=hy?.reclaimableMB||0;
    alBtn.textContent=mb>=1?`巡检·${mb}M`:'待巡检';
    alBtn.title=`距上次巡检已超 ${cy.intervalDays||3} 天（点击查看干跑摘要）`;
  }else{
    ra(alBtn,'data-warn');
    alBtn.textContent='3天巡检';
    alBtn.title='3 天周期插件分配与缓存瘦身干跑';
  }
};
const rAL=async(record=1)=>{
  const t=tC(AL);if(t)return t;
  const res=await rpc('allocator',{dryRun:!0,recordCheck:!!record});
  if(dead)return res;if(!res?.ok){eC('3 天巡检',res,AL+'-err');return res}
  setAlBadge(res.cycle,res.hygiene?.scan);
  oC('3 天周期插件分配与缓存瘦身',rt=>{
    const s=res.allocator?.plan?.summary||{},h=res.hygiene?.scan||{},cy=res.cycle||{};
    const dl=mk('dl',C+'dl',rt),rw=(k,v)=>{mk('dt','',dl,k);mk('dd','',dl,v)};
    rw('核心常驻',`${s.keptInGlobalCount??0} 个`);
    rw('中央插件库',`${s.alreadyInLibraryCount??0} 个`);
    rw('待收纳垂直插件',`${s.moveToLibraryCount??0} 个`);
    rw('孤儿缓存可回收',`${h.reclaimableMB??0} MB (${h.reclaimableCount??0} 项)`);
    rw('巡检周期',cy.lastCheckedAt?`已记录 (${cy.lastCheckedAt.slice(0,16).replace('T',' ')})`:`每 ${cy.intervalDays||3} 天`);
    const pend=res.allocator?.plan?.moveToLibrary;
    if(Array.isArray(pend)&&pend.length)dv(C+'col',rt,`待收纳清单：${pend.slice(0,12).join('、')}${pend.length>12?'…':''}`);
  },AL);return res;
};
const checkAlDue=()=>{
  if(dead||alTmr||alChkDone)return;
  alTmr=setTimeout(()=>{
    alTmr=0;if(dead)return;
    alChkDone=1;
    void rpc('allocatorStatus',{}).then(r=>{if(!dead&&r?.ok)setAlBadge(r.cycle,r.hygiene?.scan)});
  },O.allocatorCheckDelayMs??4000);
  alTmr?.unref?.();
};
const rGS=async(ov='')=>{
const text=clip(ov||rD()),pre=await rpc('geminiSplit',{draft:text,dryRun:!0});
if(dead)return DR;const copied=await copy(pre?.payload||'');if(dead)return DR;
if(!pre?.ok||pre?.geminiInstalled===!1){const fr={...pre,ok:!1,copied};eC('Gemini 分屏',fr,GS+'-err');return fr}
const res=await rpc('geminiSplit',{draft:text});!dead&&!res?.ok&&eC('Gemini 分屏',res,GS+'-err');return{...res,copied};
};
const rMC=async mt=>{
const key=`media:${mt}`,t=tC(key);if(t)return t;
const res=await rpc('routeMedia',{mediaType:mt});if(dead)return res;if(!res?.ok){eC('媒体路由',res,key+'-err');return res}
oC(`${res.label} · 选择引擎`,rt=>{
res.noSpend&&dv(C+'col',rt,'已启用零消耗保护（NO_SPEND）。');
const a=dv(C+'acts',rt);for(const o of res.options||[])mkB(a,o.label,'data-sb-media-opt',o.id,()=>{const c=rD();wD(c?`${o.directive}\n\n${c}`:o.directive);cC()});
},key);return res;
};
const sES=(st={})=>{
eS={...eS,...st};if(!eR)return;
eR.eb.textContent=eS.loading?'优化中…':'优化提示词';sa(eR.eb,'data-loading',eS.loading?'1':'0');setH(eR.rb,!(eS.hasUndo||pvDr!==null));
eR.st.textContent=eS.status||'';setH(eR.st,!eS.status);eS.status&&eS.tone?sa(eR.st,'data-tone',eS.tone):ra(eR.st,'data-tone');
};
const canFAn=()=>{const e=de();if(!e||e.getAttribute?.(PA)=='host'||e.getAttribute?.('data-ag-cs-motion')=='off'||e.getAttribute?.('data-ag-swiss-spring-feel')=='off'||e.getAttribute?.('data-ag-cs-perf-mode')=='performance'||e.getAttribute?.('data-ag-cs-battery-saving')=='1'||e.getAttribute?.('data-ag-swiss-safe-mode')=='1')return!1;return e.getAttribute?.('data-ag-cs-ignore-rm')=='1'||!sf(()=>W?.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)};
const clrFAn=()=>{if(fAn){sf(()=>fAn.cancel());fAn=0}if(bar?.style)sf(()=>bar.style.removeProperty?.('transform-origin'))};
const toggleFold=()=>{
  fold=!fold;wrFold(fold);cC();
  if(up(bar)){
    clrFAn();
    sa(bar,'data-collapsed',fold?'1':'0');
    if(ttlEl)ttlEl.textContent=fold?'工具':'瑞士工具栏';
    if(fbEl){const lb=fold?'展开瑞士工具栏 (Alt+Shift+S)':'收起瑞士工具栏 (Alt+Shift+S)';fbEl.textContent=fold?'‹':'›';fbEl.title=lb;sa(fbEl,'aria-label',lb);sa(fbEl,'aria-expanded',fold?'false':'true')}
    if(canFAn()&&fn(bar.animate)){
      bar.style&&(bar.style.transformOrigin='right center');
      const kf=fold?[{opacity:.82,scale:'1.08 1.04',translate:'-4px 0'},{opacity:1,scale:'1 1',translate:'0 0'}]:[{opacity:.76,scale:'0.88 0.94',translate:'10px 0'},{opacity:1,scale:'1 1',translate:'0 0'}];
      const an=sf(()=>bar.animate(kf,{duration:fold?180:220,easing:'cubic-bezier(0.2,0.9,0.3,1)'}))||0;
      fAn=an;
      const done=()=>{if(fAn===an)fAn=0;if(bar?.style)sf(()=>bar.style.removeProperty?.('transform-origin'))};
      an&&an.finished&&fn(an.finished.then)?an.finished.then(done,done):done();
    }
  }else rB();
};
const isEdTarget=t=>!!(t&&(t.tagName=='INPUT'||t.tagName=='TEXTAREA'||t.tagName=='SELECT'||t.isContentEditable||t.closest?.('[contenteditable="true"]')));
const onHK=ev=>{
  if(dead||!ev||ev.isComposing||ev.keyCode==229||ev.repeat||!ev.altKey||!ev.shiftKey||ev.ctrlKey||ev.metaKey||!isSwiss(D,O)||isEdTarget(ev.target))return;
  if(ev.key==='s'||ev.key==='S'||ev.code==='KeyS'){stp(ev);toggleFold()}
};
const uM=()=>{clrFAn();cC();uBr();pvDr=null;alChkDone=0;if(alTmr){clearTimeout(alTmr);alTmr=0}if(hkOn){sf(()=>W?.removeEventListener?.('keydown',onHK,!0));hkOn=0}sf(()=>{ra(de(),RA);for(const n of qa(D,`[${SA}]`))ra(n,SA);bar?.remove?.()});bar=mH=tR=eR=alBtn=ttlEl=fbEl=0};
const wP=()=>{!pMo&&!dead&&de()&&fn(W?.MutationObserver)&&sf(()=>{pMo=new W.MutationObserver(()=>{dead||(isSwiss(D,O)?!up(bar)&&rB():bar&&uM())});pMo.observe(de(),{attributes:!0,attributeFilter:[PA,KA]})})};
const rB=()=>{
if(dead||!D)return!1;wP();if(!isSwiss(D,O)){bar&&uM();return!1}
const host=O.hostEl||D.querySelector?.(`[${DT}="agent-input-box"],[${DT}="composer-editor"],.surface-composer`)||null;if(!host){bar&&uM();return!1}
if(!up(sty)){sty=D.getElementById?.(CID)||own(mk('style','',D.head||rtEl()||host,CSS));sty.id=CID;sty.textContent!==CSS&&(sty.textContent=CSS)}
up(bar)&&bar.remove();
bar=own(mk('aside','ag-sb',rtEl()||host.parentNode||host));bar.id=BID;sa(bar,DT,BID);sa(bar,'aria-label','瑞士工具栏');sa(bar,'data-collapsed',fold?'1':'0');
mH=host;sa(de(),RA,'1');sSW();bBr();
const top=dv(C+'top',bar),ttl=ttlEl=spn(C+'ttl',top,fold?'工具':'瑞士工具栏');
const fb=fbEl=bt(C+'fold',top,fold?'‹':'›'),fbLbl=fold?'展开瑞士工具栏 (Alt+Shift+S)':'收起瑞士工具栏 (Alt+Shift+S)';fb.title=fbLbl;sa(fb,'aria-label',fbLbl);sa(fb,'aria-expanded',fold?'false':'true');sa(fb,DA,'toggle-fold');onB(fb,toggleFold);
if(!hkOn&&fn(W?.addEventListener)){W.addEventListener('keydown',onHK,!0);hkOn=1}
const body=dv(C+'body',bar),sec=(k,c)=>{const s=dv(C+'sec',body);sa(s,'data-sb-sec',k);spn(C+'cap',s,c);return s};
const sTel=sec(TM,'额度 · FLOW'),mkM=(k,l,ac,f,wb)=>{const b=bt(C+'m',sTel);sa(b,'data-sb-tel',k);b.style?.setProperty?.('--ac',acV(ac));const r=spn(C+'mr',b);spn(C+'mk',r,l);const v=spn(C+'mv',r,'—'),fl=wb?mk('i','',spn(C+'trk',b)):null;onB(b,f);return{b,v,f:fl}},oT=()=>oTC();
tR=[mkM('ctx','上下文','b',oT,1),mkM('five','5h 额','z',oT),mkM('week','周额','z',oT),mkM('flow','Flow','h',()=>void rFQ())];
tR[3].b.title='刷新 Flow';pT();
const sT=sec('tools','优化 · 分屏');
const eb=mkB(sT,'优化提示词',DA,'enhance',()=>{eS.loading&&fn(O.cancelEnhancement)?O.cancelEnhancement():fn(O.triggerEnhancement)?void O.triggerEnhancement():void rPG()},'b');
const rb=mkB(sT,'还原草稿',DA,'restore',()=>{if(pvDr!==null){const p=pvDr;pvDr=null;wD(p);sES();return}fn(O.restoreDraft)&&O.restoreDraft()},'o');
eR={eb,rb,st:dv(C+'st',sT,'')};sES();
mkB(sT,'提示词导读',DA,PG,()=>void rPG(),'b');mkB(sT,'Gemini 分屏',DA,GS,()=>void rGS(),'h');
const uG=dv(C+'m2',sT);
mkB(uG,'溯源匣',DA,VT,()=>void rAV(),'h').title='查看项目创作资产溯源匣';
alBtn=mkB(uG,'3天巡检',DA,AL,()=>void rAL(1),'o');alBtn.title='3 天周期插件分配与缓存瘦身干跑';if(alMeta)setAlBadge(alMeta.cy,alMeta.hy);
checkAlDue();
const mG=dv(C+'m2',sec('media','FLOW 媒体'));for(const[mt,l,ac]of MED)mkB(mG,l,'data-sb-media',mt,()=>void rMC(mt),ac);
const sS=sec('stamps','快捷印章');for(const s of stamps){const b=mkB(sS,s.label,'data-sb-stamp',s.id,()=>applyStamp(s.prompt),s.accent||'b');b.title=s.prompt||s.label}
return!0;
};
const sPS=async(pn='')=>{const res=await rpc('projectStamps',{projectName:pn||D?.title||''});if(!dead&&res?.ok&&res.stamps?.length){const ch=JSON.stringify(res.stamps)!=JSON.stringify(stamps);stamps=res.stamps;(ch||!up(bar))&&rB()}return res};
const ds=()=>{if(dead)return;dead=1;sf(()=>{if(W&&W.__agPrismSwissStudioBarActive===api)delete W.__agPrismSwissStudioBarActive;if(G.__agPrismSwissStudioBarActive===api)delete G.__agPrismSwissStudioBarActive});sf(()=>pMo?.disconnect?.());pMo=0;uM();sf(()=>sty?.remove?.());sty=0};
const api={mount:rB,toggleFold,syncProjectStamps:sPS,syncSendWrap:sSW,syncEnhancerState:sES,paintTelemetry:pT,refreshFlowAndQuota:rFQ,openTelemetryCard:oTC,runPromptGuide:rPG,runGeminiSplit:rGS,runMediaChooser:rMC,openAssetVault:rAV,openAllocatorCard:rAL,closeCard:cC,destroy:ds,getDebugState:()=>({mounted:!!(up(bar)&&(!mH||mH.isConnected!==!1)),destroyed:!!dead,collapsed:!!fold,railActive:de()?.getAttribute?.(RA)=='1',cardOpen:up(crd),stampCount:stamps.length,lastGuide:lG,allocatorDue:!!alDue,hasStampUndo:pvDr!==null})};
sf(()=>{const prev=(W&&W.__agPrismSwissStudioBarActive)||G.__agPrismSwissStudioBarActive;if(prev&&prev!==api&&prev.getDebugState?.()&&!prev._disposing){prev._disposing=1;prev.destroy?.()}if(W)W.__agPrismSwissStudioBarActive=api;G.__agPrismSwissStudioBarActive=api});
return api;
}
return Object.freeze({STUDIO_CSS:CSS,RAIL_ATTR:RA,SEND_ATTR:SA,isSwiss,createStudioBarController});
});
