/* 독립운동가의 길·문이 열리던 날 공용: 인물의 핵심 결단 판을 돌리는 엔진
   대본은 각 게임의 kd.js(window.KDG)에 있다. 엔진은 대본이 없으면 아무것도 하지 않는다 */
(()=>{'use strict';
const G=window.KDG=window.KDG||{};
/* ───────── 엔진 ───────── */
window.KDE=function(X){
 const $=X.$,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),S=()=>X.S(),sc=()=>G[S().p];
 const css=document.createElement('style');css.textContent=`
#ez.kd #em{position:relative;background:#22344e;display:flex;flex-direction:column}#ez.kd #em svg{width:100%;flex:1;min-height:0;height:auto;display:block}@media (max-width:860px) and (min-height:500px){#ez.kd.show{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior-y:contain}#ez.kd #eh{position:sticky;top:0;z-index:3}#ez.kd #em{flex:0 0 auto;height:clamp(210px,34vh,300px);min-height:0}#ez.kd #ep{flex:0 0 auto;padding-bottom:calc(96px + env(safe-area-inset-bottom,0px))}}#mbox{-webkit-overflow-scrolling:touch;overscroll-behavior:contain}
.kdn circle{stroke:#141a28;stroke-width:3}.kdn text{font-size:13px;font-weight:700;fill:#fbf3e4;paint-order:stroke;stroke:#10141f;stroke-width:4px;text-anchor:middle}
.kdn.at circle.c{fill:#f5cf72;stroke:#fff}.kdn.nx circle.r{fill:none;stroke:#ffb27a;stroke-width:3;animation:pw 1.4s infinite}
.kdgo{position:relative;margin:6px 8px 0;flex:none;padding:5px 10px;background:#0e1320e6;border-left:5px solid var(--gold);border-radius:6px;font-size:14.5px;line-height:1.35;z-index:1}.kdgo.ok{border-left-color:#9fe0a8;background:#183424ee}
.kdst{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.kdst>div{background:var(--d);border-radius:6px;padding:5px 8px}.kdst span{display:flex;justify-content:space-between;font-size:14px}.kdst b{font-variant-numeric:tabular-nums}.kdst .dg{outline:2px solid #e8402f}.kdst .bar i.hi{background:#e8402f}
.kda{display:grid;gap:8px}.kda button{text-align:left;display:grid;gap:2px}.kda button b{font-size:16.5px}.kda .cost{justify-self:start;margin:2px 0 0;white-space:normal;max-width:100%}.kdu{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.kdu button{font-size:14px;padding:4px 6px;min-height:42px}
#ez.kd #ep.mini .kdh{display:none}.kdlog{font-size:14px;color:var(--dim);max-height:150px;overflow:auto;display:grid;gap:3px}.kdlog p{margin:0;border-left:3px solid var(--line);padding-left:7px}
.chl{display:grid;gap:4px;margin:4px 0}.chl span{background:var(--d);border-radius:5px;padding:3px 9px}.chl .up{color:#9fe0a8}.chl .dn{color:#ff9a86}.kdrec{list-style:none;margin:0;padding:0;display:grid;gap:5px}.kdrec li{background:var(--d);border-radius:6px;padding:6px 10px}.kdrec small{display:block;color:var(--gold)}
.kdbag{display:flex;flex-wrap:wrap;gap:5px;align-items:center;font-size:14px}.kdbag span{display:inline-flex;align-items:center;gap:4px;background:var(--d);border-radius:5px;padding:2px 8px 2px 3px}.kdget p{display:flex;gap:10px;align-items:center}.kdget small{display:block}.kdob{border-left:4px solid var(--hot)}.kdsp{display:flex;gap:6px}.kdsp button{flex:1}.kdtm{position:relative;height:34px;background:#0e1320;border-radius:8px;overflow:hidden;border:2px solid var(--line)}.kdtm i{position:absolute;top:0;bottom:0;background:#3f8f5a}.kdtm b{position:absolute;top:-2px;bottom:-2px;width:6px;margin-left:-3px;background:#fff8e2;box-shadow:0 0 6px #fff}`;document.head.appendChild(css);
 const L=()=>X.lv(),pm=st=>[.7,1,1.35][st.L],qs=st=>[1,1,2][st.L],tx=(x,st)=>typeof x=='function'?x(st):x||'';
 const stat=(s,k)=>s.stats.find(x=>x.k==k);
 /* 물건: 선택의 대가이자 증거. 한 번 얻은 것은 다시 주지 않고, 쓰면 줄어든다. 안 쓴 것은 다음 장면으로 간다 */
 const IT=(s,id)=>(s.IT||{})[id],has=(st,id)=>(st.bag||[]).some(x=>x.id==id&&x.u>0),okA=(a,st)=>(!a.ok||a.ok(st))&&(!a.need||has(st,a.need));
 function grant(st,g){const s=sc(),o=[];st.bag=st.bag||[];st.got=st.got||{};for(const id of[].concat(typeof g=='function'?g(st):g||[])){if(!id||st.got[id])continue;const x=IT(s,id);if(!x)continue;st.got[id]=1;st.bag.push({id,n:x.n,d:x.d,k:x.k||'box',u:x.u||1,v:x.v?1:0,how:x.how||''});o.push(x)}return o}
 function spend(st,id){const x=(st.bag||[]).find(q=>q.id==id&&q.u>0);if(!x)return null;x.u--;if(x.u<1)st.bag=st.bag.filter(q=>q!==x);return x}
 const nmI=(s,id)=>(IT(s,id)||{}).n||id;
 const gH=(gi,used)=>`${gi.length?`<div class="card kdget">${gi.map(x=>`<p>${X.ICO?X.ICO(x.k||'box',36):''}<span><b class="gd">얻은 것: ${esc(x.n)}</b>${x.v?' <b class="vi">[가상]</b>':''}<small>${esc(x.how?x.how+'으로 얻음. ':'')}${esc(x.d)}</small></span></p>`).join('')}</div>`:''}${used?`<p class="s">쓴 것: ${esc(used.n)}${used.u>0?` (남은 횟수 ${used.u})`:' (다 썼습니다)'}</p>`:''}`;
 const cl=(s,k,v)=>Math.max(0,Math.min(stat(s,k).max,v));
 function init(k){const s=G[k],l=L(),v={},it=[];s.stats.forEach(x=>v[x.k]=x.v);(s.items||[]).forEach(([i,ef,t])=>{if(((S().nd)||[])[i]>0){for(const q in ef)v[q]=cl(s,q,v[q]+ef[q]);it.push(t)}});
  return{k,t:0,N:s.N?s.N(l):s.T+[1,0,-1][l],L:l,v,rec:[],used:{},fl:{},qd:[],qn:[3,2,2][l],ev:{},it,lg:[],ch:[],bag:[],got:{},nd:[...(S().nd||[])],sd:Math.floor(Math.random()*997)}}
 /* 거사 앞의 결심이 결단의 출발점을 바꾼다 */
 function from(st){const s=sc();if(!s.from||!X.dc)return;const l=(S().log||[]).find(x=>x.id==X.dc());if(l&&l.i>=0){const r=s.from(st,l.i);if(r){apply(st,r[0],1);st.it.push(r[1])}}}
 /* 변화를 적용하고 전→후 목록을 돌려준다. 압박 수치가 오를 때는 난이도만큼 커진다 */
 function apply(st,e,noPm){const s=sc(),o=[];if(!e)return o;for(const k in e){if(!stat(s,k))continue;let d=e[k];if(!noPm&&d>0&&(s.pr||[]).includes(k))d=Math.max(1,Math.round(d*pm(st)));const a=st.v[k],b=cl(s,k,a+d);st.v[k]=b;if(a!=b)o.push([k,a,b])}return o}
 const chH=(o)=>{const s=sc();return o.length?`<div class="chl">${o.map(([k,a,b])=>{const x=stat(s,k),good=x.d=='hi'?b<a:b>a;return`<span class="${good?'up':'dn'}">${x.n} <b>${a} → ${b}</b></span>`}).join('')}</div>`:''};
 const costH=(a,st)=>{const s=sc(),c=a.c||{},p=Object.keys(c).filter(k=>stat(s,k)).map(k=>`${stat(s,k).n} ${c[k]>0?'+':'−'}${Math.abs(c[k])}`).concat(a.need?['쓰는 것: '+nmI(s,a.need)]:[]),last=st.N-st.t<=1;return`<i class="cost${last?' last':''}">${last?'마지막 명령':'명령 1'}${p.length?' · '+p.join(' · '):''}</i>`};
 const dangerOf=(st)=>{const s=sc();return s.stats.filter(x=>x.lim>=0&&(x.d=='hi'?st.v[x.k]>=x.lim-2:st.v[x.k]<=x.lim+1))};
 let lastT=-1;function draw(){const s=sc(),st=S().kq,p=X.P();$('#ez').classList.add('kd');if(st.t!==lastT){lastT=st.t;$('#ez').scrollTop=0}
  $('#eh').innerHTML=`<button class="mbar big" id="kdg"><span><small>결단 · ${esc(s.who||p.n)}</small>${esc(s.n)}</span><span class="nb">${esc(s.tl(Math.min(st.t,st.N-1)))} · 남은 명령 <b>${Math.max(0,st.N-st.t)}</b></span></button><button id="kdm">메뉴</button>`;
  $('#kdg').onclick=()=>brief();$('#kdm').onclick=()=>X.tab('menu');
  const M=s.map,at=s.at(st),nx=s.nx?s.nx(st):[],ok=s.goalOk&&s.goalOk(st);
  $('#em').innerHTML=`<div class="kdgo${ok?' ok':''}" id="kdgo"><b>${ok?'목표 달성 ✓':'목표'}</b> ${esc(s.goal)}</div><svg viewBox="${M.x||0} ${M.y||0} ${M.w} ${M.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="결단의 무대: 지금 ${esc((M.n.find(n=>n[0]==at)||[])[1]||'')}">${M.bg||''}${M.n.map(([id,n,x,y])=>{n=s.lab&&s.lab(st,id)||n;const r=M.r||15;return`<g class="kdn${id==at?' at':''}${nx.includes(id)&&id!=at?' nx':''}"><circle class="r" cx="${x}" cy="${y}" r="${r}"/><circle class="c" cx="${x}" cy="${y}" r="${r*.6}" fill="#7a8bb0"/><text x="${x}" y="${y+r+12}" ${M.fs?`style="font-size:${M.fs}px"`:''}>${esc(n)}</text></g>`}).join('')}</svg>`;
  const A=s.acts(st).filter(a=>!a.once||!st.used[a.id]),R=pwr(st),can=R>=2&&!st.au;
  const ob=s.ob?s.ob(st):'';
  $('#ep').innerHTML=`${ob?`<div class="card kdob"><p><b class="gd">지금 막힌 일</b> ${esc(ob)}</p></div>`:''}<div class="kdst">${s.stats.map(x=>{const v=st.v[x.k],dg=x.lim>=0&&(x.d=='hi'?v>=x.lim-2:v<=x.lim+1);return`<div class="${dg?'dg':''}" title="${esc(x.w)}"><span>${esc(x.n)}<b>${v}/${x.max}</b></span><div class="bar"><i class="${x.d=='hi'?'hi':''}" style="width:${v/x.max*100}%"></i></div></div>`}).join('')}</div>
  ${dangerOf(st).length?`<p class="rd s">● 위험 ${dangerOf(st).map(x=>x.n+': '+x.w).join(' / ')}</p>`:''}
  <div class="kdbag"><b>가진 것</b> ${(st.bag||[]).length?st.bag.map(x=>`<span title="${esc(x.d)}">${X.ICO?X.ICO(x.k,22):''}${esc(x.n)}${x.u>1?' ×'+x.u:''}</span>`).join(''):'<small>아직 없습니다. 무엇을 고르느냐에 따라 얻는 것이 다릅니다</small>'}</div><div class="kdh"><p class="s">한 번에 한 가지를 합니다. 무엇이 오르고 내릴지, 무엇을 얻을지는 하고 나서 알 수 있습니다.</p><div class="kda">${A.map(a=>{const ok=okA(a,st);return`<button data-a="${a.id}" ${ok?'':'disabled'}><b>${a.how?`<span class="tag">${esc(a.how)}</span> `:''}${esc(a.n)}</b><small>${esc(tx(a.d,st))}${ok?'':' · '+esc(a.need&&!has(st,a.need)?nmI(s,a.need)+'이(가) 있어야 합니다':a.why||'')}</small>${costH(a,st)}</button>`}).join('')}</div></div>
  <div class="kdu"><button id="kdq" ${st.qn>0&&qLeft(st)?'':'disabled'}>역사 문제<small>${st.qn>0&&qLeft(st)?st.qn+'번 남음':'다 풀었음'}</small></button><button id="kdau" ${can?'':'disabled'}>맡기기<small>전력 ${R.toFixed(1)}배${can?'':' · 2배부터'}</small></button><button id="kdmi">${$('#ep').classList.contains('mini')?'패널 펴기':'패널 접기'}<small>지도 넓게</small></button></div>
  ${st.lg.length?`<div class="kdlog kdh" aria-live="polite">${st.lg.slice(-6).map(t=>`<p>${t}</p>`).join('')}</div>`:''}`;
  $('#ep').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
  $('#kdq').onclick=()=>quiz();$('#kdau').onclick=()=>autoDlg();$('#kdmi').onclick=()=>{$('#ep').classList.toggle('mini');draw()}}
 const pwr=st=>{const s=sc();if(!s.pw)return 0;const[a,b]=s.pw(st);return a/Math.max(1,b)};
 const qLeft=st=>sc().qz.filter((_,i)=>!st.qd.includes(i)).length;
 const modal=(h)=>new Promise(r=>{X.dlg(h);const b=$('#mbox');b.querySelectorAll('[data-o]').forEach(x=>x.onclick=()=>{X.close();r(x.dataset.o)})});
 function brief(){const s=sc(),st=S().kq;X.dlg(`<div><span class="tag pol">결단</span> <span class="tag alt">${esc(s.y)}</span> <span class="tag">난이도 ${['하','중','상'][st.L]}</span></div><h2>${esc(s.n)}</h2><p>${s.intro}</p><div class="card"><p><b class="gd">목표</b> ${esc(s.goal)}</p>${s.stats.filter(x=>x.lim>=0).map(x=>`<p class="s"><b>${esc(x.n)}</b> ${esc(x.w)}</p>`).join('')}</div>${st.it.length?`<div class="card"><h3>앞에서 한 일이 힘이 됩니다</h3>${st.it.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:''}<div class="card"><p class="s">${s.lvT?s.lvT[st.L]:['하: 명령이 한 번 더 있고 압박이 덜 오릅니다. 실패해도 다시 할 수 있습니다. 역사 문제 3번, 보기 2개.','중: 기본입니다. 실패해도 다시 할 수 있습니다. 역사 문제 2번, 보기 3개.','상: 명령이 한 번 적고 압박이 빨리 오릅니다. 실패하면 그대로 이어집니다. 역사 문제 2번, 보기 4개, 혜택 두 배.'][st.L]}</p></div><button class="hot" data-o="1">시작한다</button>`);$('#mbox [data-o]').onclick=()=>X.close()}
 /* 한 차례 */
 async function act(id,auto){const s=sc(),st=S().kq;if(!st||st.busy)return;const a=s.acts(st).find(x=>x.id==id);if(!a||!okA(a,st))return;st.busy=1;const v0={...st.v};
  const used=a.need&&a.use!==false?spend(st,a.need):null;apply(st,a.c,1);st.fr=null;if(a.fight)st.fr=await battle(a.fight(st),auto);const e=typeof a.e=='function'?a.e(st):a.e;apply(st,e);const gi=grant(st,a.g);if(a.main)st.fl[a.id]=1;st.used[a.id]=(st.used[a.id]||0)+1;if(a.at)st.at=a.at;
  const y=s.tl(st.t),r=tx(a.r,st);st.rec.push({y,t:a.n,r});st.ch.push(a.n);if(a.main||a.hs)X.hist('결단 · '+y,a.n,r.split(/(?<=다\.)\s/)[0]);st.lg.push(`<b>${esc(y)}</b> ${esc(a.n)}`);st.t++;
  const po=s.post?s.post(st):[],o=Object.keys(st.v).filter(k=>st.v[k]!=v0[k]).map(k=>[k,v0[k],st.v[k]]);st.busy=0;X.save();X.sfx(o.some(([k,x,b])=>{const q=stat(s,k);return q.d=='hi'?b>x:b<x})?'tap':'go');
  if(!auto)await modal(`<p><small>${esc(y)}</small></p><h2>${esc(a.n)}</h2><p class="res">${r}</p>${chH(o)}${gH(gi,used)}${po.map(t=>`<p class="rd">${esc(t)}</p>`).join('')}<button class="hot" data-o="1">계속</button>`);else{gi.forEach(x=>st.lg.push('얻은 것: '+esc(x.n)));st.lg.push(o.map(([k,x,b])=>stat(s,k).n+' '+x+'→'+b).join(', ')||'변화 없음');po.forEach(t=>st.lg.push(t))}
  return after(auto)}
 async function after(auto){const s=sc(),st=S().kq;let f=s.fail(st);if(f)return finish(f,auto);
  for(const ev of s.ev||[]){if(st.ev[ev.id]||!ev.when(st))continue;st.ev[ev.id]=1;X.save();await event(ev,auto);f=s.fail(st);if(f)return finish(f,auto)}
  if(s.climax&&st.fl.cx==null&&st.t>=st.N){st.fl.cx=auto?!!s.climaxAuto(st):await climax(st);const y=s.tl(st.N);st.rec.push({y,t:s.climax(st).t+': '+(st.fl.cx?'기회를 잡았다':'기회를 놓쳤다'),r:''});X.hist('결단 · '+y,st.fl.cx?'단 한 번의 기회를 잡았다':'단 한 번의 기회를 놓쳤다','');X.save()}
  if(st.t>=st.N||(s.done&&s.done(st)))return finish(null,auto);X.save();if(!auto)draw()}
 /* 단 한 번의 기회: 밝은 칸에 표시가 들어올 때 누른다. 앞의 선택이 칸의 너비를 정한다 */
 function climax(st){const c=sc().climax(st);return new Promise(res=>{X.dlg(`<div><span class="tag pol">단 한 번의 기회</span> <span class="tag alt">${esc(c.t)}</span></div><h2>${esc(c.t)}</h2><p>${esc(c.d)}</p><p class="s">밝은 칸의 너비 ${Math.round(c.zone[1]-c.zone[0])}%: 앞에서 한 준비가 넓힙니다.</p><div class="kdtm" id="kdtm"><i style="left:${c.zone[0]}%;width:${c.zone[1]-c.zone[0]}%"></i><b id="kdmk" data-p="0"></b></div><button id="kdgo2" class="hot">숨을 고르고 시작한다</button>`);let raf=0,t0=0,on=0;const mk=$('#kdmk'),b=$('#kdgo2');const loop=n=>{if(!t0)t0=n;const q=((n-t0)/1000*c.spd*100)%200,x=q>100?200-q:q;mk.style.left=x+'%';mk.dataset.p=x.toFixed(1);raf=requestAnimationFrame(loop)};b.onclick=()=>{if(!on){on=1;b.textContent=c.btn;raf=requestAnimationFrame(loop);return}cancelAnimationFrame(raf);const x=+mk.dataset.p,hit=x>=c.zone[0]&&x<=c.zone[1];X.sfx(hit?'ok':'bad');X.close();res(hit)}})}
 async function event(ev,auto){const s=sc(),st=S().kq,ey=tx(ev.y,st);let i;const O=ev.o.map((o,j)=>({o,j,ok:okA(o,st)})).sort((a,b)=>((a.j*7+st.sd+ev.id.length)%5)-((b.j*7+st.sd+ev.id.length)%5));
  if(auto){let c=s.aiE?s.aiE(st,ev):-1;if(!O.some(x=>x.j==c&&x.ok))c=O.find(x=>x.ok).j;i=c}else i=+await modal(`<div><span class="tag pol">사건</span>${ey?` <span class="tag alt">${esc(ey)}</span>`:''}</div><h2>${esc(tx(ev.t,st))}</h2><p>${tx(ev.d,st)}</p>${O.map(x=>`<button data-o="${x.j}" ${x.ok?'':'disabled'}>${esc(x.o.t)}${x.o.need?`<small>쓰는 것: ${esc(nmI(s,x.o.need))}</small>`:''}${x.ok?'':`<small>${esc(x.o.need&&!has(st,x.o.need)?nmI(s,x.o.need)+'이(가) 있어야 합니다':x.o.why||'')}</small>`}</button>`).join('')}`);
  const o=ev.o[i],used=o.need&&o.use!==false?spend(st,o.need):null,e=typeof o.e=='function'?o.e(st):o.e,ch=apply(st,e),gi=grant(st,o.g),r=tx(o.r,st);st.rec.push({y:ey||s.tl(Math.min(st.t,st.N-1)),t:ev.t+': '+o.t,r});if(o.hs||1)X.hist('사건 · '+(ey||ev.t),o.t,r.split(/(?<=다\.)\s/)[0]);st.ch.push(o.t);st.lg.push(`<b>${esc(ev.t)}</b> ${esc(o.t)}`);X.save();
  if(!auto)await modal(`<h2>${esc(o.t)}</h2><p class="res">${r}</p>${chH(ch)}${gH(gi,used)}<button class="hot" data-o="1">계속</button>`)}

 /* 턴제 싸움: 문제를 맞히면 공격, 틀리면 해설을 보고 적의 차례. 가방의 물건은 싸움에서도 한 번씩 쓴다 */
 const wt=ms=>new Promise(r=>setTimeout(r,ms)),jo=(w,a,b)=>{const c=w.charCodeAt(w.length-1)-0xac00;return w+(c>=0&&c<11172&&c%28?a:b)};
 function battle(F,auto){const s=sc(),st=S().kq,L=st.L,b={hp:F.hp,max:F.hp,ehp:Math.round(F.ehp*[.8,1,1.15][L]),atk:F.atk||3,t:1,gd:0,gT:0,grd:0,stun:0,qi:0,ms:null};b.emax=b.ehp;
  const Q=F.Q.slice().sort((x,y)=>((x[0].length*7+st.sd)%13)-((y[0].length*7+st.sd)%13)),its=()=>(st.bag||[]).filter(x=>x.u>0&&IT(s,x.id)&&IT(s,x.id).fx),
   mv=()=>{const m=F.moves[(b.t-1+st.sd)%F.moves.length];return{n:m[0],d:Math.max(0,m[1]+[-1,0,1][L])}},
   rat=()=>(b.hp+b.atk*2+its().length*2)/Math.max(1,b.ehp),chk=()=>b.ehp<=0?'win':b.hp<=0?'lose':b.t>F.turns?'time':null,
   foe=()=>{if(b.ehp<=0)return'';if(b.stun){b.stun--;return`${jo(F.foe,'이','가')} 우리 포격에 흔들려 이번 차례를 놓칩니다.`}const m=mv();let d=m.d;if(b.gT>0){d=Math.max(0,d-b.gd);b.gT--}if(b.grd){d=Math.ceil(d/2);b.grd=0}const a=b.hp;b.hp=Math.max(0,b.hp-d);return`${F.foe}의 ${m.n}: 우리 병력 ${a} → ${b.hp}`},
   hit=(d,why)=>{const a=b.ehp;b.ehp=Math.max(0,b.ehp-d);return`${why}: ${F.foe} ${a} → ${b.ehp}`},
   useI=id=>{const x=IT(s,id),y=spend(st,id);const t=x.fx.f(b,hit);return`${jo(x.n,'을','를')} 썼습니다. ${t||x.fx.d}`},
   bars=()=>`<div class="kdst"><div><span>우리 병력<b>${b.hp}/${b.max}</b></span><div class="bar"><i style="width:${b.hp/b.max*100}%"></i></div></div><div class="${b.ehp>0?'dg':''}"><span>${esc(F.foe)}<b>${b.ehp}/${b.emax}</b></span><div class="bar"><i class="hi" style="width:${b.ehp/b.emax*100}%"></i></div></div></div>`,
   head=()=>`<div><span class="tag pol">싸움</span> <span class="tag alt">${esc(F.y)}</span> <span class="tag">${Math.min(b.t,F.turns)}/${F.turns} 차례</span></div><h2>${esc(F.t)}</h2>`,
   aiPick=()=>{const I=its(),f=k=>I.find(x=>IT(s,x.id).fx.k==k);if(b.hp<=b.max/2&&f('heal'))return'i:'+f('heal').id;const h=f('hit')||f('stun');if(h)return'i:'+h.id;if(f('buff')&&b.t<=2)return'i:'+f('buff').id;if(f('guard')&&b.hp<=b.max/2)return'i:'+f('guard').id;return'p'},
   turn=k=>{let m;if(k=='p')m=hit(2,'측근들이 맡아 공격했습니다');else if(k=='g'){b.grd=1;b.hp=Math.min(b.max,b.hp+1);m='몸을 낮추고 진지를 고칩니다. 우리 병력 +1, 이번 차례 받는 피해 절반'}else m=useI(k.slice(2));const f=foe();b.t++;return[m,f].filter(Boolean)};
  if(auto){while(!chk())turn(aiPick());return Promise.resolve(fin0(chk()))}
  function fin0(r){X.hist('싸움 · '+F.y,F.t+': '+{win:'적을 물리쳤다',lose:'우리 병력이 무너졌다',time:'끝까지 버텼다'}[r],'');return{r,hp:b.hp,ehp:b.ehp,emax:b.emax}}
  return new Promise(res=>{
   const done=r=>{X.sfx(r=='lose'?'bad':'ok');X.dlg(`${head()}${bars()}<p class="res">${esc(F.end[r](b))}</p><button class="hot" id="kbx">이어 간다</button>`);$('#kbx').onclick=()=>{X.close();res(fin0(r))}};
   const after=(L1,ex)=>{const r=chk();X.dlg(`${head()}${bars()}<div class="card">${L1.map(t=>`<p>${esc(t)}</p>`).join('')}</div>${ex||''}<button class="hot" id="kbn">${r?'싸움의 끝 보기':'다음 차례'}</button>`);$('#kbn').onclick=()=>r?done(r):view()};
   const q=()=>{const x=Q[b.qi++],op=[x[1],...x[2].slice(0,L+1)].sort(()=>Math.random()-.5);X.dlg(`${head()}${bars()}<p class="s">맞히면 ${F.foe}에게 피해 ${b.atk+(L==2?1:0)}. 틀리면 해설을 보고 적의 차례로 넘어갑니다.</p><h3>${esc(x[0])}</h3>${op.map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}`);
    $('#mbox').querySelectorAll('[data-o]').forEach(e=>e.onclick=()=>{const ok=e.dataset.o==x[1];X.sfx(ok?'ok':'bad');const m=ok?hit(b.atk+(L==2?1:0),'정답! 공격이 들어갑니다'):`아쉽습니다. 답은 ‘${x[1]}’입니다. 공격이 빗나갔습니다.`,f=foe();b.t++;after([m,f].filter(Boolean),`<div class="card"><p class="s">${esc(x[3])}</p></div>`)})};
   const autoGo=async ms=>{b.ms=ms;while(!chk()&&b.ms!=null){const L1=turn(aiPick());if(b.ms){X.dlg(`${head()}${bars()}<div class="card"><p><b class="gd">측근에게 맡겼습니다</b></p>${L1.map(t=>`<p>${esc(t)}</p>`).join('')}</div><div class="kdsp">${[900,450,200].map((v,i)=>`<button data-sp="${v}" class="${v==b.ms?'on':''}">${i?i*2:1}배</button>`).join('')}<button data-sp="0">건너뛰기</button><button data-sp="x">멈추고 직접</button></div>`);$('#mbox').querySelectorAll('[data-sp]').forEach(e=>e.onclick=()=>{if(e.dataset.sp=='x')b.ms=null;else b.ms=+e.dataset.sp});await wt(b.ms||0)}}const r=chk();if(r)return done(r);view()};
   const view=()=>{const I=its(),R=rat(),m=mv(),left=b.qi<Q.length;X.dlg(`${head()}<p>${F.d}</p>${bars()}<div class="card kdob"><p><b class="gd">적의 다음 행동</b> ${esc(b.stun?'우리 포격에 흔들려 쉽니다':m.n+' · 피해 '+m.d)}${b.gT?` <small>(흙벽이 피해 ${b.gd}를 막아 줌, ${b.gT}차례 남음)</small>`:''}</p></div><div class="kda">
    <button data-b="${left?'q':'p'}" class="hot"><b>${left?'역사 문제를 풀어 공격한다':'공격한다'}</b><small>${left?`맞히면 피해 ${b.atk+(L==2?1:0)}, 틀리면 해설을 보고 적의 차례`:'문제를 다 풀었습니다. 피해 2'}</small></button>
    ${I.map(x=>{const f=IT(s,x.id).fx;return`<button data-b="i:${x.id}"><b><span class="tag">물건</span> ${esc(f.n)}</b><small>${esc(jo(x.n,'을','를'))} 씁니다 · ${esc(f.d)}</small><i class="cost">쓰면 사라집니다</i></button>`}).join('')}
    <button data-b="g"><b>몸을 낮춰 지킨다</b><small>이번 차례 받는 피해 절반, 우리 병력 +1</small></button></div>
    <div class="kdu"><button data-b="au" ${R>=2?'':'disabled'}>맡기기<small>전력 ${R.toFixed(1)}배${R>=2?'':' · 2배부터'}</small></button></div>`);
    $('#mbox').querySelectorAll('[data-b]').forEach(e=>e.onclick=()=>{const k=e.dataset.b;if(k=='q')return q();if(k=='au'){X.dlg(`<h2>남은 싸움을 맡길까요?</h2><p>측근들이 물건을 쓰고 공격합니다. 맡기면 문제를 풀지 않으므로 공격은 피해 2에 그칩니다.</p><p class="s">전력 ${rat().toFixed(1)}배</p><div class="kdsp"><button data-s="900">1배</button><button data-s="450">2배</button><button data-s="200">4배</button></div><button class="hot" data-s="0">건너뛰기<small>결과로 바로 갑니다</small></button><button data-s="x">직접 한다</button>`);$('#mbox').querySelectorAll('[data-s]').forEach(z=>z.onclick=()=>z.dataset.s=='x'?view():autoGo(+z.dataset.s));return}
     if(k=='p'){const m=hit(2,'공격'),f=foe();b.t++;return after([m,f].filter(Boolean))}after(turn(k))})};
   X.dlg(`${head()}<p>${F.intro}</p>${bars()}<p class="s">차례마다 하나를 고릅니다. 역사 문제를 맞히면 공격이 들어가고, 가방의 물건은 싸움에서 한 번씩 쓸 수 있습니다. ${F.turns}차례를 버티면 적이 물러갑니다.</p><button class="hot" id="kbs">싸움을 시작한다</button>`);$('#kbs').onclick=()=>view()})}
 /* 역사 문제: 맞히면 혜택, 틀리면 해설 뒤 그대로 */
 async function quiz(){const s=sc(),st=S().kq;if(st.qn<1)return;const i=s.qz.findIndex((_,j)=>!st.qd.includes(j));if(i<0)return;const q=s.qz[i],op=[q[1],...q[2].slice(0,st.L+1)].sort(()=>Math.random()-.5);
  const a=await modal(`<div><span class="tag pol">역사 문제</span> <span class="tag">${st.qn}번 남음</span></div><h2>${esc(q[0])}</h2><p class="s">맞히면 혜택이 있습니다. 명령은 줄지 않습니다.</p>${op.map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}`);
  st.qd.push(i);st.qn--;const ok=a==q[1];let g='';if(ok){g=s.qb(st,qs(st))}X.save();X.sfx(ok?'ok':'bad');
  await modal(`<h2>${ok?'맞았습니다':'아쉽습니다'}</h2><p class="gd">${ok?'혜택: '+esc(g):`답은 ‘${esc(q[1])}’입니다. 혜택은 없지만 그대로 이어 갑니다.`}</p><div class="card"><p>${esc(q[3])}</p>${X.srcl(s.src[0])}</div><p class="s">명령은 그대로입니다. 이제 이 장면에서 할 일을 고르세요.</p><button class="hot" data-o="1">할 일 고르러 가기</button>`);draw();const k=$('#ep .kda');if(k&&k.scrollIntoView)k.scrollIntoView({block:'start'})}
 /* 맡기기: 전력이 막는 힘의 두 배 이상일 때만. 빠르기를 고르거나 건너뛴다 */
 let auS=null;
 function autoDlg(){const st=S().kq;if(pwr(st)<2)return;X.dlg(`<h2>남은 일을 맡길까요?</h2><p>남은 명령 ${st.N-st.t}번을 측근들이 판단해 진행합니다. 사건이 생기면 그들이 고릅니다. 결과는 직접 할 때보다 나쁠 수도 있습니다.</p><p class="s">전력 ${pwr(st).toFixed(1)}배</p><div class="kdsp"><button data-s="900">1배</button><button data-s="450">2배</button><button data-s="200">4배</button></div><button class="hot" data-s="0">건너뛰기<small>결과로 바로 갑니다</small></button><button data-s="x">직접 한다</button>`);
  $('#mbox').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{X.close();if(b.dataset.s!='x')runAuto(+b.dataset.s)})}
 async function runAuto(ms){const s=sc(),st=S().kq;st.au=1;X.hist('결단 · '+s.tl(st.t),'남은 일을 측근에게 맡김','');X.save();auS={stop:0};draw();
  const bar=()=>{const p=$('#ep');if(!p)return;let d=p.querySelector('.kdauto');if(!d){d=document.createElement('div');d.className='kdauto card';p.prepend(d)}d.innerHTML=`<p><b class="gd">맡겨 두었습니다</b> ${ms?'':'건너뛰는 중'}</p><div class="kdsp">${[900,450,200].map((x,i)=>`<button data-sp="${x}" class="${x==ms?'on':''}">${i?i*2:1}배</button>`).join('')}<button data-sp="0">건너뛰기</button><button data-sp="x">멈추고 직접</button></div>`;d.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{if(b.dataset.sp=='x')auS.stop=1;else ms=+b.dataset.sp})};
  while(S().kq&&S().kq===st&&!auS.stop){if(ms)await new Promise(r=>setTimeout(r,ms));const A=s.acts(st).filter(a=>(!a.once||!st.used[a.id])&&okA(a,st));if(!A.length)break;const id=s.ai?s.ai(st,A):A[0].id;await act(id,1);if(!S().kq)return;draw();bar()}
  if(S().kq){st.au=0;X.save();draw()}}
 /* 끝: 실패는 따로 쓴 결말과 기록으로 남는다 */
 function finish(fk,auto){const s=sc(),Sx=S(),st=Sx.kq;let r;if(fk){const F=s.F[fk];r={z:'x',k:fk,n:F.n,t:F.t,h:F.h,rv:F.rec,fail:1,fx:{}}}else{const e=s.end(st);r={k:e.k||e.z+e.n,...e}}
  r.rec=st.rec;r.ch=st.ch;r.L=st.L;r.bag=(st.bag||[]).filter(x=>x.u>0);Sx.kd=r;Sx.kq=null;const D=X.D();D.kdE=D.kdE||{};const a=D.kdE[Sx.p]=D.kdE[Sx.p]||[];if(!a.includes(r.n))a.push(r.n);X.hist('결단의 끝',r.n,'');X.save();$('#ez').classList.remove('kd');
  return X.done(r)}
 const recH=(r)=>`<ol class="kdrec">${(r.rec||[]).map(x=>`<li><small>${esc(x.y)}</small><b>${esc(x.t)}</b></li>`).join('')}</ol>`;
 return{
  has:k=>!!G[k],pre:k=>!!(G[k]&&G[k].pos=='pre'),bt:k=>!!(G[k]&&G[k].bt),sc:k=>G[k],
  play(){const Sx=S();if(!Sx.kq||Sx.kq.k!=Sx.p){Sx.kq=init(Sx.p);from(Sx.kq);X.save();X.show('ez');draw();brief();return}X.show('ez');draw()},
  recH,real:k=>G[k].real,src:k=>G[k].src,
  card(r){const s=G[S().p];return`<div class="card"><h3>결단의 기록: ${esc(s.n)}</h3><p><b>${esc(r.n)}</b></p>${recH(r)}${(r.bag||[]).length?`<p class="s">${s.bt&&!r.fail?'싸움터로 가져가는 것':'남은 물건'}: ${r.bag.map(x=>esc(x.n)+(x.u>1?' ×'+x.u:'')).join(', ')}</p>`:''}${r.rv?`<p class="s">남은 기록: ${esc(r.rv)}</p>`:''}${r.ep?`<p>${esc(r.ep)}</p>`:''}<p class="s"><b>실제 역사</b> ${esc(s.real)}</p>${X.srcl(s.src[0])}</div>`},
  help:()=>`<div class="card"><h3>결단</h3><p>인물마다 실제로 고민한 일 하나가 판의 가운데에 있습니다. 누구는 일의 순서를, 누구는 사흘의 시간을, 누구는 단 한 번의 기회를 고민합니다. 인물을 바꾸면 고민도 바뀝니다.</p><p><b class="gd">한 번에 한 가지</b> 명령마다 일 하나를 고릅니다. 비용은 미리 보이고, 무엇이 오르고 내릴지는 고른 뒤에 <b>전 → 후</b>로 보입니다. 모든 일에는 얻는 것과 잃는 것이 함께 있습니다.</p><p><b class="gd">위험 기준</b> 수치가 정해진 선을 넘으면 그 자리에서 이야기가 끝나고, 실패한 길만의 결말과 기록이 남습니다.</p><p><b class="gd">싸움</b> 외적과 맞서는 장면에서는 차례마다 하나를 고릅니다. 역사 문제를 맞히면 공격이 들어가고, 틀리면 해설을 본 뒤 적의 차례가 됩니다. 앞에서 얻은 물건은 싸움에서 한 번씩 쓸 수 있고, 쓰면 사라집니다.</p><p><b class="gd">역사 문제</b> 명령을 쓰지 않습니다. 맞히면 자원이나 시간을 얻고, 틀리면 해설을 보고 이어 갑니다.</p><p><b class="gd">맡기기</b> 우리 전력이 막는 힘의 두 배 이상일 때만 맡길 수 있습니다. 1배·2배·4배로 지켜보거나 건너뛸 수 있고, 언제든 멈추고 직접 할 수 있습니다.</p></div>`
 }};
})();
