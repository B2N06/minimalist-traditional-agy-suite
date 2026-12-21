// Swiss solid-color kinetic squares chat background + dynamic theme accent sync (__agPrismSwissChatBg).
(function(R,F){const a=F(R),k='__agPrismSwissChatBg';R&&(R[k]=a);typeof module<'u'&&module.exports&&(module.exports=a)})(typeof globalThis<'u'?globalThis:this,function(G){
'use strict';
const SID='ag-swiss-bg-css',CLS='ag-swiss-bg',SA='data-ag-sbg',DC='data-ag-cs-',{abs,max,min,sin,hypot,floor}=Math;
const AT='theme|light-preset|accent|ambient|dark-aura|dark-aura-style|perf-mode'.split('|').map(k=>DC+k);
const CSS=`[${SA}="1"]{position:relative!important}.${CLS}{position:absolute;inset:0;z-index:0;pointer-events:none;overflow:hidden}.${CLS} canvas{width:100%;height:100%}`;
const ACT=new WeakMap(),sf=f=>{try{return f()}catch{}},rD=(d,w)=>d?.documentElement?d:w?.document||G?.document||0;
const sa=(e,k,v)=>e?.setAttribute?.(k,v),hs=(c,r)=>abs(sin(c*127+r*311)*43758)%1;
const P='2B2825,3B3630,312B25,423A31,D8D0C0,C4B9A5,C9D8D4,B4C7C2,B24C5D,6B9AB8,D49B6A,78A68C,7A2432,35566B,87562B,3B5E4B,9F8EC4,5B4B7A,8C857A,5E584F'.split(',').map(x=>'#'+x);
const TN={cobalt:[9,13],iris:[16,17],amber:[10,14],mono:[18,19]};
const rd=(d,w)=>{
const e=d.documentElement,g=(k,f)=>e?.getAttribute?.(f?k:DC+k)||'',pl=g('palette')||'obsidian',dk=g('theme')!='light',a0=g('ambient');
const sw=pl!='host'&&g('data-ag-swiss-safe-mode',1)!='1',m=a0===''?.7:max(0,min(1,+a0||0)),o=!sw||m<=0;
const a=P.slice(dk?8:12,dk?12:16),tn=TN[g('accent')],ac=sw&&tn?P[tn[dk?0:1]]:0,dn=g('dark-aura')||'balanced',y=g('dark-aura-style')||'prism';
ac&&(a[0]=ac);
const i=dk?(pl=='warm'?2:0):(g('light-preset')=='alabaster'?6:4),vd=dn=='vivid',sb=dn=='subtle';
const r=!o&&(g('motion')=='off'||(g('ignore-rm')!='1'&&!!sf(()=>w.matchMedia('(prefers-reduced-motion: reduce)').matches)));
return{o,ac,r,b:g('win-blur')=='1'||g('doc-hidden')=='1'||!!d.hidden,dk,m,aM:m*(dk?1:.8),p:g('perf-mode')=='performance',y,rc:y=='neon',d:dn,dK:vd?1.3:sb?.7:1,th:vd?.34:sb?.18:.26,n:[P[i],P[i+1]],a};
};
function mount(o){
const d=rD(o?.doc,o?.win),w=o?.win||d?.defaultView||G,de=d?.documentElement;
if(!d||!de)return null;
sf(()=>ACT.get(d).destroy());
let k,h,v,x,s,ro,am,ub,rf,rT,lT=0,W=0,H=0,dp=1,px=-9e3,py=-9e3,sx=-9e3,sy=-9e3,ht=0,lM=0,rc,rcT=0,st=rd(d,w);
const nw=()=>w?.performance?.now?.()??Date.now(),rAF=f=>w?.requestAnimationFrame?.(f)||0,mk=t=>d.createElement(t);
const cR=()=>{rf&&sf(()=>w.cancelAnimationFrame(rf));rf=0},rmS=()=>sf(()=>d.getElementById(SID).remove());
const det=()=>{cR();rT&&(clearTimeout(rT),rT=0);sf(()=>{ro?.disconnect?.();s?.removeAttribute?.(SA);h?.remove?.()});s=h=v=x=rc=W=H=ht=0;px=py=sx=sy=-9e3};
const drw=t=>{
if(!x||!W||!H)return;
x.setTransform?.(dp,0,0,dp,0,0);x.clearRect?.(0,0,W,H);
const S=54,cs=(W/S|0)+2,rs=(H/S|0)+2,ox=(W-cs*S)>>1,oy=(H-rs*S)>>1,{aM,rc:rc0,dK,th,n,a}=st,tH=!st.r&&px>-1e3?(t-lM<700?1:.58):0,a0=a[0];
ht+=(tH-ht)*(tH>ht?.22:.08);ht<.004&&(ht=0);px>-1e3&&(sx=sx<-1e3?px:sx+(px-sx)*.25,sy=sy<-1e3?py:sy+(py-sy)*.25);
const hC=sx>-1e3?floor((sx-ox)/S):-99,hR=sy>-1e3?floor((sy-oy)/S):-99,sc0=st.r?12:t*.001;
for(let r=0;r<rs;r++)for(let c=0;c<cs;c++){
const x0=ox+c*S,y0=oy+r*S,h1=hs(c,r),h2=hs(c+31,r+17),cA=abs((x0+27)/W-.5)<.28?.66:1,wv=.5+.5*sin(sc0*(.4+h1*.5)+h2*6+c*.3-r*.2),on=h1<th;
let al=on?(.03+.06*wv*dK)*aM*cA:0,sc=on?.8+.14*wv:.7,cl=n[h2>.5|0],sk=0;
on&&(rc0?h2>.36:h2>.82)&&(cl=a[rc0?h2*4&3:0],al*=rc0?1.25:1.2);
if(ht>.01){
const dc=abs(c-hC),dr=abs(r-hR),ds=hypot(x0+27-sx,y0+27-sy)/140;
if(ds<1){const u=1-ds,f=u*u*ht,mn=!dc&&!dr,hA=(mn?.24:.17)*f*aM*max(.8,cA);hA>al&&(al=hA,cl=mn?a0:a[(c+r+rc0)&3]);sc=max(sc,.85+.15*f);mn&&f>.35&&(sk=f*.4*aM)}
else if((!dc&&dr<4)||(!dr&&dc<4)){const ax=(1-max(dc,dr)/4)*ht*.09*aM;ax>al&&(al=ax,cl=a0,sc=max(sc,.8))}
}
if(al<.008)continue;
const q=max(4,50*sc),pd=(S-q)*.5;
x.globalAlpha=min(.26,al);x.fillStyle=cl;x.fillRect(x0+pd,y0+pd,q,q);
sk>.01&&(x.globalAlpha=min(.42,sk),x.strokeStyle=a0,x.lineWidth=1,x.strokeRect(x0+pd+.5,y0+pd+.5,q-1,q-1));
}
x.globalAlpha=1;
};
const tk=()=>{rf=0;if(k||st.o||st.b||st.r||!s?.isConnected)return;const t=nw();t-lT>=(t-lM<700?(st.p?33:20):(st.p?100:62))&&(lT=t,drw(t));rf=rAF(tk)};
const ens=()=>{
st=rd(d,w);if(k)return;
const cs=(st.o?'':CSS)+(st.ac?`html[data-ag-cs-style]:not(#_):not([data-ag-cs-palette="host"]){--s-accent-line:${st.ac}!important;--s-accent-text:${st.ac}!important}`:'');
cs?Object.assign(d.getElementById?.(SID)||(d.head||de).appendChild(mk('style')),{id:SID,textContent:cs}):rmS();
if(st.o)return det();
const cv=sf(()=>d.querySelector('[data-testid="conversation-view"]')),tg=cv&&cv.isConnected!==!1&&(cv.parentElement||cv);
if(!tg)return det();
if(s!==tg||!h?.isConnected){
det();s=tg;sa(s,SA,'1');h=mk('div');h.className=CLS;sa(h,'aria-hidden','true');v=mk('canvas');h.appendChild(v);s.insertBefore(h,s.firstChild);x=sf(()=>v.getContext('2d'));x?.fillRect||(x=0);
sf(()=>{ro=new w.ResizeObserver(()=>{k||(clearTimeout(rT),rT=setTimeout(()=>{rT=0;onV()},120),rT?.unref?.())});ro.observe(s)});
}
if(st.b)return cR();
const w0=s.clientWidth|0,h0=s.clientHeight|0;if(w0<24||h0<24)return;
const nd=st.p?1:min(2,+w?.devicePixelRatio||1);
(w0!==W||h0!==H||nd!==dp)&&(W=w0,H=h0,dp=nd,v.width=W*dp+.5|0,v.height=H*dp+.5|0,rc=0);
drw(nw());st.r?cR():!rf&&(lT=0,rf=rAF(tk));
};
const onM=e=>{if(k||st.o||st.r||st.b||!h)return;const t=nw();(!rc||t-rcT>350)&&(rc=sf(()=>h.getBoundingClientRect())||0,rcT=t);if(!rc?.width)return;const a=e.clientX-rc.left,b=e.clientY-rc.top;a>=0&&b>=0&&a<=rc.width&&b<=rc.height?(px=a,py=b,lM=t,rf||(rf=rAF(tk))):px>-1e3&&(px=py=-9e3)};
const onL=()=>{px=py=-9e3},onV=()=>!k&&(rc=0,ens()),ps={passive:1},bus=w?.__agPrismDomBus||G.__agPrismDomBus;
const bd=on=>{const m=(on?'add':'remove')+'EventListener';sf(()=>{w[m]('pointermove',onM,ps);de[m]('pointerleave',onL,ps);d[m]('visibilitychange',onV)})};
bd(1);sf(()=>{am=new w.MutationObserver(onV);am.observe(de,{attributes:1,attributeFilter:AT})});
bus?.subscribe&&(ub=bus.subscribe('sbg',onV,{doc:d,win:w,priority:'low',throttleMs:240,ignoreEditor:1}));
const destroy=()=>{if(k)return;k=1;det();rmS();bd(0);sf(()=>{ub?.();am?.disconnect?.()});ACT.delete(d)};
const ctl={sync:ens,getDebugState:()=>({mounted:!!h?.isConnected,activeRaf:+!!rf,off:st.o,reduced:st.r,theme:st.dk?'dark':'light',style:st.y,density:st.d,ambient:st.m,hot:(ht*100+.5|0)/100,destroyed:!!k}),destroy,dispose:destroy};
ACT.set(d,ctl);ens();return ctl;
}
const dispose=(d,w)=>{d=rD(d,w);const c=d&&ACT.get(d);c?c.destroy():d&&sf(()=>{d.getElementById(SID)?.remove();d.querySelectorAll('.'+CLS).forEach(n=>n.remove())})};
const sync=(d,w,on)=>{d=rD(d,w);if(!d)return null;if(!on)return dispose(d,w),null;const c=ACT.get(d);return c?(c.sync(),c):mount({doc:d,win:w})};
return{STYLE_ID:SID,HOST_CLASS:CLS,mountSwissChatBg:mount,sync,dispose};
});
