/* 문이 열리던 날 — 인물마다의 핵심 결단 게임
   그 사람이 실제로 고민한 일 하나를 플레이어가 고민한다. 인물마다 판의 모양이 다르다.
   대본(KDG.인물)
     n 결단 이름, y 때, pos: pre(물건 모으기 앞) | fin(거사 자리), bt: 끝나면 전투로 이어짐
     stats [{k,n,v,max,d:'lo'|'hi',lim,w(위험 설명)}], pr 압박 수치(난이도에 따라 커짐)
     T 기본 명령 수, tl(t) 그 차례의 때, map {w,h,n:[[id,이름,x,y]]}
     acts(st) 이번 차례에 할 수 있는 일 {id,n,d,at,c(보이는 비용),e(숨은 변화),ok,why,r,once}
     ev [{id,when(st),y,t,d,o:[{t,e,r,ok}]}], fail(st) → F 열쇠, F {열쇠:{n,t,h,rec}}, end(st) → {z,n,t,h,ep,fx}
     qz [[물음, 답, [틀린 보기], 해설]], qb(st,크기) 역사 문제 혜택, pw(st) [우리 힘, 막는 힘], ai(st,A) 맡겼을 때 고르는 일
   글에 [가상]이 붙은 것은 게임을 위해 지어낸 사람·사건·결말이다. 선택지에는 사실·가상 표시를 하지 않는다. */
(()=>{'use strict';
const G=window.KDG={};
const U='https://encykorea.aks.ac.kr/Article/',B=(n,id)=>['한국민족문화대백과 「'+n+'」',U+id];

/* ───────── 흥선대원군: 개혁의 순서 ───────── */
G.hae={n:'개혁의 순서',y:'1864~1870',pos:'pre',bt:1,who:'흥선대원군',
 intro:'1864년, 열두 살 임금의 아버지가 나랏일을 맡았습니다. 고칠 일은 넷입니다. <b>서원 정리, 호포제, 경복궁 중건, 바다 지키기.</b> 무엇부터 하느냐에 따라 양반의 반발과 나라 곳간이 달라집니다. 개혁 도중에 바다 건너 군함이 올지도 모릅니다.',
 goal:'1871년 봄까지 네 개혁을 모두 이루고 자리를 지킨다',
 goalOk:st=>['seo','hop','gb','sea'].every(k=>st.fl[k]),
 stats:[
  {k:'fin',n:'나라 곳간',v:6,max:10,d:'lo',lim:0,w:'0이 되면 개혁이 멈춥니다'},
  {k:'ban',n:'양반 반발',v:2,max:10,d:'hi',lim:9,w:'9가 되면 자리에서 밀려납니다'},
  {k:'min',n:'민심',v:4,max:10,d:'lo',lim:1,w:'1 이하면 고을마다 소요가 일어납니다'},
  {k:'def',n:'바다 지키기',v:2,max:10,d:'lo',lim:1,w:'낮으면 군함이 왔을 때 크게 집니다'},
  {k:'kw',n:'왕실의 위엄',v:2,max:10,d:'lo',lim:-1,w:'높을수록 양반이 함부로 반발하지 못합니다'}],
 pr:['ban'],T:6,tl:t=>(1864+t)+'년',
 map:{w:360,h:260,n:[['un','운현궁',190,118],['gb','경복궁',205,72],['seo','화양동 만동묘',300,170],['gh','강화도',95,108],['py','평양',150,28],['ds','덕산 남연군 묘',178,214]]},
 at:st=>st.at||'un',nx:st=>['seo','hop','gb','sea'].filter(k=>!st.fl[k]).map(k=>({seo:'seo',hop:'un',gb:'gb',sea:'gh'})[k]),
 acts(st){const v=st.v,f=st.fl,A=[];
  if(!f.seo)A.push({id:'seo',n:'서원을 정리한다',d:'세금을 내지 않고 땅과 노비를 거느린 서원 수백 곳',at:'seo',main:1,
   e:st=>({fin:2,min:1,ban:(v.kw>=5?1:3)+(f.hop?2:0)}),
   r:st=>f.hop&&v.kw<5?'호포제로 이미 성난 양반들이 서원마저 빼앗기자 들고일어납니다. “두 번 짓밟는가!” 상소가 하루에 수십 통씩 올라옵니다.':v.kw>=5?'유생들이 대궐 앞에 엎드렸지만, 새로 선 궁궐의 위엄 앞에서 오래 버티지 못합니다. 서원의 땅이 나라 장부로 돌아옵니다.':'“선비의 근본을 허무는가!” 유생 수천이 도성으로 몰려옵니다. 그래도 서원의 땅이 나라 장부로 돌아옵니다.'});
  if(!f.hop)A.push({id:'hop',n:'호포제를 편다',d:'양반 집에도 군포를 매긴다',at:'un',main:1,
   e:st=>({fin:2,min:2,ban:2+(f.seo?1:0)}),r:'양반 집도 노비 이름으로 군포를 냅니다. 농민들은 “이제야 고르다”고 하고, 사랑방에서는 욕설이 나옵니다.'});
  if(!f.gb)A.push({id:'gb',n:'경복궁을 다시 짓는다',d:'임진왜란 때 불탄 뒤 270년 비어 있던 궁궐',at:'gb',main:1,c:{fin:-3},
   e:st=>({kw:3,min:-2,ban:1}),r:'수만 명이 돌을 나르고 나무를 벱니다. 궁궐이 높아질수록 왕실의 위엄이 서지만, 부역에 끌려온 백성의 원성도 높아집니다.'});
  if(!f.sea)A.push({id:'sea',n:'바다를 지킨다',d:'강화도에 포대를 쌓고 서양 배와 통상하지 않는다',at:'gh',main:1,c:{fin:-2},
   e:st=>st.ev.yang?{def:2,ban:-1}:{def:3,ban:-1,min:1},r:st=>st.ev.yang?'프랑스 배가 다녀간 뒤에야 포대를 쌓습니다. 늦었지만 다음에는 대비가 되어 있을 것입니다.':'강화도에 포대가 서고 포수가 모입니다. 서양을 물리치자는 유생들은 이 일만큼은 손뼉을 칩니다. 다만 바다 건너 새 물건과 새 지식도 함께 막힙니다.'});
  A.push({id:'won',n:'원납전을 거둔다',d:'궁궐 짓는 데 보태라며 돈을 걷는다',at:'un',e:{fin:3,min:-1,ban:1},r:'“스스로 바친 돈”이라 했지만 고을마다 원망이 섞여 들어옵니다.'});
  if(!f.dang)A.push({id:'dang',n:'당백전을 찍는다',d:'엽전 백 개 값을 매긴 큰 돈',at:'un',once:1,e:st=>{f.dangT=st.t+1;return{fin:4,min:-2}},r:'곳간이 단숨에 찹니다. 그러나 장터의 쌀값이 오르기 시작합니다.'});
  A.push({id:'rest',n:'유림을 달랜다',d:'원로 선비를 운현궁에 불러 잔치를 연다',at:'un',c:{fin:-1},e:{ban:-2,kw:-1},r:'술잔이 돌고 반발이 잦아듭니다. 그러나 “대원군도 양반 눈치를 본다”는 말이 퍼집니다.'});
  return A},
 post(st){const f=st.fl,o=[];if(f.dangT&&st.t>f.dangT&&!f.dangX){f.dangX=1;st.v.fin=Math.max(0,st.v.fin-2);st.v.min=Math.max(0,st.v.min-1);o.push('당백전으로 쌀값이 몇 배로 뛰었습니다. 곳간 −2, 민심 −1. 당백전은 이듬해 쓰지 못하게 됩니다.')}return o},
 ev:[
  {id:'yang',when:st=>st.t>=2,y:'1866년 가을',t:'프랑스 군함이 강화도에 왔습니다',d:'봄에 천주교 신자들을 처형한 일을 따지며 프랑스 군함이 강화부를 차지했습니다. 문수산성에서는 한성근이 맞섰습니다.',
   o:[{t:'양헌수에게 산포수를 맡겨 정족산성으로 보낸다',ok:st=>st.v.def>=2,why:'바다 지키기 2 이상',e:st=>st.v.def>=4?{def:1,ban:-2,kw:2,fin:-1}:{def:-1,min:-2,ban:1,fin:-1},r:st=>st.v.def>=4?'밤에 강을 건넌 포수들이 정족산성에서 프랑스군을 물리칩니다. 프랑스 배는 외규장각의 책을 싣고 물러납니다.':'포대가 모자라 포수들이 흩어진 채 싸웁니다. 프랑스군이 강화부에 오래 머물다 외규장각의 책을 싣고 떠납니다.',hs:1},
    {t:'한양 길목만 굳게 막는다',e:{min:-1,ban:1},r:'도성은 지켰지만 강화도는 한 달 넘게 적의 손에 있었습니다. “섬을 버렸다”는 원성이 큽니다.'},
    {t:'통상을 조건으로 물러가 달라고 한다',e:{fin:2,ban:3,kw:-1},r:'[가상] 프랑스 함장이 조약을 내밉니다. 곳간에는 은이 들어오지만, 유생들이 “나라를 팔았다”며 상소를 쏟아 냅니다.',hs:1}]},
  {id:'opp',when:st=>st.t>=4,y:'1868년 봄',t:'남연군 묘가 파헤쳐질 뻔했습니다',d:'독일 상인 오페르트가 덕산에 있는 대원군 아버지의 무덤을 파헤치려다 달아났습니다.',
   o:[{t:'서양과는 끝내 통상하지 않는다고 못 박는다',e:{def:1,ban:-1,fin:-1},r:'유생들이 앞다투어 지지합니다. 바닷가 고을마다 낯선 배를 감시하는 사람을 둡니다.',hs:1},
    {t:'일을 키우지 않고 조용히 덮는다',e:{min:-1,kw:-1,fin:1},r:'일은 커지지 않았지만, 아버지 무덤도 못 지킨 집권자라는 말이 돕니다.'}]},
  {id:'riot',when:st=>st.v.min<=1,y:'',t:'고을마다 소요가 일어납니다',d:'[가상] 부역과 세금에 지친 백성이 관아로 몰려듭니다.',
   o:[{t:'수령을 벌하고 세금을 덜어 준다',e:{min:2,fin:-2},r:'고을이 조용해지지만 곳간이 비어 갑니다.'},{t:'군사로 누른다',e:{min:-1,ban:-1,def:-1},r:'소요는 가라앉았지만 바다를 지킬 군사가 고을로 흩어졌습니다.'}]}],
 fail:st=>st.v.ban>=9?'fall':st.v.fin<=0?'stop':null,
 F:{fall:{n:'밀려난 집권자',t:'[가상] 유생들의 상소가 산처럼 쌓이고, 대비와 대신들이 등을 돌립니다. 개혁을 다 끝내기도 전에 대원군은 운현궁 문을 닫습니다. 서원은 다시 문을 열고, 1871년 미국 군함이 왔을 때 조정에는 맞설 사람이 없습니다.',h:'실제로 흥선대원군이 물러난 것은 1873년입니다. 최익현의 상소와 고종의 친정 선언이 계기였습니다. 서원 정리와 호포제에 대한 양반의 반발이 그 밑바탕이었습니다.',rec:'운현궁 문 앞에 붙은 상소문 더미'},
  stop:{n:'멈춘 공사',t:'[가상] 곳간이 바닥났습니다. 궁궐 공사장에서는 일꾼들이 흩어지고, 포대 쌓던 강화도도 손을 놓습니다. 개혁을 하겠다던 약속은 장부의 빈칸으로 남습니다.',h:'실제로는 원납전, 당백전, 도성 문을 지날 때 걷은 돈으로 경복궁을 1868년에 완성했습니다. 그 대가로 물가가 크게 오르고 백성의 원성을 샀습니다.',rec:'반쯤 올라간 궁궐 기둥'}},
 end(st){const f=st.fl,v=st.v,n=['seo','hop','gb','sea'].filter(k=>f[k]).length,fx={t:0,s:0,h:0,u:0};
  if(v.def>=6)fx.h=1;else if(v.def<=2)fx.s=1;if(v.min>=6)fx.t=1;else if(v.min<=2)fx.t=-1;
  const ep=v.ban>=6?'반발이 쌓인 채 1871년을 맞습니다. 2년 뒤 최익현의 상소와 함께 물러나는 실제 역사와 가까운 길입니다.':'[가상] 반발을 다스린 덕에, 1873년 고종이 직접 나라를 다스리게 된 뒤에도 원로로 남아 개혁을 이어 갈 수 있을 것입니다.',
   sea=f.sea?' 서양과의 통상을 막았기에 새 문물을 받아들이는 일은 늦어집니다.':' 바다를 미리 지키지 않아 강화도의 포대는 낡은 그대로입니다.';
  if(n==4)return{z:'w',n:'네 개혁을 모두 이룸',t:'서원은 47곳만 남고, 양반도 군포를 내며, 경복궁이 다시 섰고, 강화도에 포대가 늘어섰습니다. 1871년 봄, 미국 군함이 온다는 소식이 들어옵니다.'+sea,ep,fx};
  if(n==3)return{z:'p',n:'개혁 하나를 남김',t:`${['서원 정리','호포제','경복궁 중건','바다 지키기'][['seo','hop','gb','sea'].findIndex(k=>!f[k])]}를 끝내 못 했습니다. 1871년 봄, 미국 군함이 온다는 소식이 들어옵니다.`+sea,ep,fx:{...fx,s:fx.s+(f.sea?0:1)}};
  return{z:'p',n:'반쯤 한 개혁',t:'시간을 다른 일에 쓰는 사이 개혁의 절반이 미뤄졌습니다. 1871년 봄, 미국 군함이 온다는 소식이 들어옵니다.'+sea,ep,fx:{...fx,t:fx.t-1}}},
 qz:[['흥선대원군이 경복궁을 다시 지을 때 “스스로 바치는 돈”이라며 거둔 것은?','원납전',['당백전','결작','선무군관포'],'원납전은 이름과 달리 사실상 강제로 거둔 기부금이었습니다. 당백전은 이때 새로 찍은 화폐입니다.'],
  ['1871년 흥선대원군이 47곳만 남기고 모두 없앤 것은?','서원',['향교','사찰','성균관'],'서원은 세금과 군역을 피해 가는 곳이 되어 있었습니다. 47곳만 남기고 정리하자 유생들이 크게 반발했습니다.'],
  ['양반 집에도 군포를 매기게 한 흥선대원군의 개혁은?','호포제',['균역법','영정법','대동법'],'호포제는 집집마다 군포를 매겨 양반도 내게 한 제도입니다. 양반들은 노비의 이름으로 냈습니다.'],
  ['병인양요 때 정족산성에서 프랑스군을 물리친 사람은?','양헌수',['어재연','한성근','이경하'],'양헌수는 산포수를 이끌고 밤에 강을 건너 정족산성에서 이겼습니다. 한성근은 문수산성에서 싸웠고, 어재연은 1871년 신미양요 때 광성보에서 전사했습니다.']],
 qb:(st,n)=>{st.v.fin=Math.min(10,st.v.fin+n);return`나라 곳간 +${n}`},
 pw:st=>[st.v.fin+st.v.kw+st.v.min,Math.max(1,st.v.ban*2+['seo','hop','gb','sea'].filter(k=>!st.fl[k]).length*2)],
 ai(st,A){const v=st.v,g=id=>A.find(a=>a.id==id);if(v.fin<=3&&g('won'))return'won';if(v.ban>=6&&g('rest')&&v.fin>=2)return'rest';for(const k of['gb','sea','hop','seo'])if(g(k)&&(!(g(k).c||{}).fin||v.fin+(g(k).c||{}).fin>0))return k;return A[0].id},
 src:[B('이하응','E0046384'),B('서원훼철령','E0076385'),B('병인양요','E0023830')],
 real:'실제 순서: 1865년 경복궁 중건 시작과 만동묘 철폐 → 1866년 병인양요 → 1868년 경복궁 완성 → 1871년 호포제와 서원 47곳만 남기기, 신미양요 뒤 척화비.'};

/* ───────── 엔진 ───────── */
window.KDE=function(X){
 const $=X.$,esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])),S=()=>X.S(),sc=()=>G[S().p];
 const css=document.createElement('style');css.textContent=`
#ez.kd #em{position:relative;background:#22344e}#ez.kd #em svg{width:100%;height:100%;display:block}
.kdn circle{stroke:#141a28;stroke-width:3}.kdn text{font-size:13px;font-weight:700;fill:#fbf3e4;paint-order:stroke;stroke:#10141f;stroke-width:4px;text-anchor:middle}
.kdn.at circle.c{fill:#f5cf72;stroke:#fff}.kdn.nx circle.r{fill:none;stroke:#ffb27a;stroke-width:3;animation:pw 1.4s infinite}
.kdgo{position:absolute;left:8px;right:8px;top:6px;padding:5px 10px;background:#0e1320e6;border-left:5px solid var(--gold);border-radius:6px;font-size:14.5px;line-height:1.35;z-index:1}.kdgo.ok{border-left-color:#9fe0a8;background:#183424ee}
.kdst{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:6px}.kdst>div{background:var(--d);border-radius:6px;padding:5px 8px}.kdst span{display:flex;justify-content:space-between;font-size:14px}.kdst b{font-variant-numeric:tabular-nums}.kdst .dg{outline:2px solid #e8402f}.kdst .bar i.hi{background:#e8402f}
.kda{display:grid;gap:8px}.kda button{text-align:left;display:grid;gap:2px}.kda button b{font-size:16.5px}.kda .cost{justify-self:start;margin:2px 0 0}.kdu{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.kdu button{font-size:14px;padding:4px 6px;min-height:42px}
#ez.kd #ep.mini .kdh{display:none}.kdlog{font-size:14px;color:var(--dim);max-height:150px;overflow:auto;display:grid;gap:3px}.kdlog p{margin:0;border-left:3px solid var(--line);padding-left:7px}
.chl{display:grid;gap:4px;margin:4px 0}.chl span{background:var(--d);border-radius:5px;padding:3px 9px}.chl .up{color:#9fe0a8}.chl .dn{color:#ff9a86}.kdrec{list-style:none;margin:0;padding:0;display:grid;gap:5px}.kdrec li{background:var(--d);border-radius:6px;padding:6px 10px}.kdrec small{display:block;color:var(--gold)}
.kdsp{display:flex;gap:6px}.kdsp button{flex:1}`;document.head.appendChild(css);
 const L=()=>X.lv(),pm=st=>[.7,1,1.35][st.L],qs=st=>[1,1,2][st.L],tx=(x,st)=>typeof x=='function'?x(st):x||'';
 const stat=(s,k)=>s.stats.find(x=>x.k==k);
 const cl=(s,k,v)=>Math.max(0,Math.min(stat(s,k).max,v));
 function init(k){const s=G[k],l=L(),v={},it=[];s.stats.forEach(x=>v[x.k]=x.v);(s.items||[]).forEach(([i,ef,t])=>{if(((S().nd)||[])[i]>0){for(const q in ef)v[q]=cl(s,q,v[q]+ef[q]);it.push(t)}});
  return{k,t:0,N:s.T+[1,0,-1][l],L:l,v,rec:[],used:{},fl:{},qd:[],qn:[3,2,2][l],ev:{},it,lg:[],ch:[]}}
 /* 변화를 적용하고 전→후 목록을 돌려준다. 압박 수치가 오를 때는 난이도만큼 커진다 */
 function apply(st,e,noPm){const s=sc(),o=[];if(!e)return o;for(const k in e){if(!stat(s,k))continue;let d=e[k];if(!noPm&&d>0&&(s.pr||[]).includes(k))d=Math.max(1,Math.round(d*pm(st)));const a=st.v[k],b=cl(s,k,a+d);st.v[k]=b;if(a!=b)o.push([k,a,b])}return o}
 const chH=(o)=>{const s=sc();return o.length?`<div class="chl">${o.map(([k,a,b])=>{const x=stat(s,k),good=x.d=='hi'?b<a:b>a;return`<span class="${good?'up':'dn'}">${x.n} <b>${a} → ${b}</b></span>`}).join('')}</div>`:''};
 const costH=(a,st)=>{const s=sc(),c=a.c||{},p=Object.keys(c).filter(k=>stat(s,k)).map(k=>`${stat(s,k).n} ${c[k]>0?'+':'−'}${Math.abs(c[k])}`),last=st.N-st.t<=1;return`<i class="cost${last?' last':''}">${last?'마지막 명령':'명령 1'}${p.length?' · '+p.join(' · '):''}</i>`};
 const dangerOf=(st)=>{const s=sc();return s.stats.filter(x=>x.lim>=0&&(x.d=='hi'?st.v[x.k]>=x.lim-2:st.v[x.k]<=x.lim+1))};
 function draw(){const s=sc(),st=S().kq,p=X.P();$('#ez').classList.add('kd');
  $('#eh').innerHTML=`<button class="mbar big" id="kdg"><span><small>결단 · ${esc(s.who||p.n)}</small>${esc(s.n)}</span><span class="nb">${esc(s.tl(Math.min(st.t,st.N-1)))} · 남은 명령 <b>${Math.max(0,st.N-st.t)}</b></span></button><button id="kdm">메뉴</button>`;
  $('#kdg').onclick=()=>brief();$('#kdm').onclick=()=>X.tab('menu');
  const M=s.map,at=s.at(st),nx=s.nx?s.nx(st):[],ok=s.goalOk&&s.goalOk(st);
  $('#em').innerHTML=`<div class="kdgo${ok?' ok':''}" id="kdgo"><b>${ok?'목표 달성 ✓':'목표'}</b> ${esc(s.goal)}</div><svg viewBox="0 0 ${M.w} ${M.h}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="결단의 무대: 지금 ${esc((M.n.find(n=>n[0]==at)||[])[1]||'')}">${M.n.map(([id,n,x,y])=>`<g class="kdn${id==at?' at':''}${nx.includes(id)&&id!=at?' nx':''}"><circle class="r" cx="${x}" cy="${y}" r="15"/><circle class="c" cx="${x}" cy="${y}" r="9" fill="#7a8bb0"/><text x="${x}" y="${y+27}">${esc(n)}</text></g>`).join('')}</svg>`;
  const A=s.acts(st).filter(a=>!a.once||!st.used[a.id]),R=pwr(st),can=R>=2&&!st.au;
  $('#ep').innerHTML=`<div class="kdst">${s.stats.map(x=>{const v=st.v[x.k],dg=x.lim>=0&&(x.d=='hi'?v>=x.lim-2:v<=x.lim+1);return`<div class="${dg?'dg':''}" title="${esc(x.w)}"><span>${esc(x.n)}<b>${v}/${x.max}</b></span><div class="bar"><i class="${x.d=='hi'?'hi':''}" style="width:${v/x.max*100}%"></i></div></div>`}).join('')}</div>
  ${dangerOf(st).length?`<p class="rd s">● 위험 ${dangerOf(st).map(x=>x.n+': '+x.w).join(' / ')}</p>`:''}
  <div class="kdh"><p class="s">한 번에 한 가지를 합니다. 무엇이 오르고 내릴지는 하고 나서 알 수 있습니다.</p><div class="kda">${A.map(a=>{const ok=!a.ok||a.ok(st);return`<button data-a="${a.id}" ${ok?'':'disabled'}><b>${esc(a.n)}</b><small>${esc(tx(a.d,st))}${ok?'':' · '+esc(a.why||'')}</small>${costH(a,st)}</button>`}).join('')}</div></div>
  <div class="kdu"><button id="kdq" ${st.qn>0&&qLeft(st)?'':'disabled'}>역사 문제<small>${st.qn>0&&qLeft(st)?st.qn+'번 남음':'다 풀었음'}</small></button><button id="kdau" ${can?'':'disabled'}>맡기기<small>전력 ${R.toFixed(1)}배${can?'':' · 2배부터'}</small></button><button id="kdmi">${$('#ep').classList.contains('mini')?'패널 펴기':'패널 접기'}<small>지도 넓게</small></button></div>
  ${st.lg.length?`<div class="kdlog kdh" aria-live="polite">${st.lg.slice(-6).map(t=>`<p>${t}</p>`).join('')}</div>`:''}`;
  $('#ep').querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>act(b.dataset.a));
  $('#kdq').onclick=()=>quiz();$('#kdau').onclick=()=>autoDlg();$('#kdmi').onclick=()=>{$('#ep').classList.toggle('mini');draw()}}
 const pwr=st=>{const s=sc();if(!s.pw)return 0;const[a,b]=s.pw(st);return a/Math.max(1,b)};
 const qLeft=st=>sc().qz.filter((_,i)=>!st.qd.includes(i)).length;
 const modal=(h)=>new Promise(r=>{X.dlg(h);const b=$('#mbox');b.querySelectorAll('[data-o]').forEach(x=>x.onclick=()=>{X.close();r(x.dataset.o)})});
 function brief(){const s=sc(),st=S().kq;X.dlg(`<div><span class="tag pol">결단</span> <span class="tag alt">${esc(s.y)}</span> <span class="tag">난이도 ${['하','중','상'][st.L]}</span></div><h2>${esc(s.n)}</h2><p>${s.intro}</p><div class="card"><p><b class="gd">목표</b> ${esc(s.goal)}</p>${s.stats.filter(x=>x.lim>=0).map(x=>`<p class="s"><b>${esc(x.n)}</b> ${esc(x.w)}</p>`).join('')}</div>${st.it.length?`<div class="card"><h3>모아 온 것이 힘이 됩니다</h3>${st.it.map(t=>`<p>${esc(t)}</p>`).join('')}</div>`:''}<div class="card"><p class="s">${['하: 명령이 한 번 더 있고 압박이 덜 오릅니다. 실패해도 다시 할 수 있습니다. 역사 문제 3번, 보기 2개.','중: 기본입니다. 실패해도 다시 할 수 있습니다. 역사 문제 2번, 보기 3개.','상: 명령이 한 번 적고 압박이 빨리 오릅니다. 실패하면 그대로 이어집니다. 역사 문제 2번, 보기 4개, 혜택 두 배.'][st.L]}</p></div><button class="hot" data-o="1">시작한다</button>`);$('#mbox [data-o]').onclick=()=>X.close()}
 /* 한 차례 */
 async function act(id,auto){const s=sc(),st=S().kq;if(!st||st.busy)return;const a=s.acts(st).find(x=>x.id==id);if(!a||a.ok&&!a.ok(st))return;st.busy=1;
  const o=[...apply(st,a.c,1)],e=typeof a.e=='function'?a.e(st):a.e;o.push(...apply(st,e));if(a.main)st.fl[a.id]=1;st.used[a.id]=(st.used[a.id]||0)+1;if(a.at)st.at=a.at;
  const y=s.tl(st.t),r=tx(a.r,st);st.rec.push({y,t:a.n,r});st.ch.push(a.n);if(a.main||a.hs)X.hist('결단 · '+y,a.n,r.split(/(?<=다\.)\s/)[0]);st.lg.push(`<b>${esc(y)}</b> ${esc(a.n)}`);st.t++;
  const po=s.post?s.post(st):[];st.busy=0;X.save();X.sfx(o.some(([k,x,b])=>{const q=stat(s,k);return q.d=='hi'?b>x:b<x})?'tap':'go');
  if(!auto)await modal(`<p><small>${esc(y)}</small></p><h2>${esc(a.n)}</h2><p class="res">${r}</p>${chH(o)}${po.map(t=>`<p class="rd">${esc(t)}</p>`).join('')}<button class="hot" data-o="1">계속</button>`);else{st.lg.push(o.map(([k,x,b])=>stat(s,k).n+' '+x+'→'+b).join(', ')||'변화 없음');po.forEach(t=>st.lg.push(t))}
  return after(auto)}
 async function after(auto){const s=sc(),st=S().kq;let f=s.fail(st);if(f)return finish(f,auto);
  for(const ev of s.ev||[]){if(st.ev[ev.id]||!ev.when(st))continue;st.ev[ev.id]=1;X.save();await event(ev,auto);f=s.fail(st);if(f)return finish(f,auto)}
  if(st.t>=st.N||(s.done&&s.done(st)))return finish(null,auto);X.save();if(!auto)draw()}
 async function event(ev,auto){const s=sc(),st=S().kq;let i;const O=ev.o.map((o,j)=>({o,j,ok:!o.ok||o.ok(st)}));
  if(auto){const c=s.aiE?s.aiE(st,ev):O.find(x=>x.ok).j;i=c}else i=+await modal(`<div><span class="tag pol">사건</span>${ev.y?` <span class="tag alt">${esc(ev.y)}</span>`:''}</div><h2>${esc(ev.t)}</h2><p>${tx(ev.d,st)}</p>${O.map(x=>`<button data-o="${x.j}" ${x.ok?'':'disabled'}>${esc(x.o.t)}${x.ok?'':`<small>${esc(x.o.why||'')}</small>`}</button>`).join('')}`);
  const o=ev.o[i],e=typeof o.e=='function'?o.e(st):o.e,ch=apply(st,e),r=tx(o.r,st);st.rec.push({y:ev.y||s.tl(Math.min(st.t,st.N-1)),t:ev.t+': '+o.t,r});if(o.hs||1)X.hist('사건 · '+(ev.y||ev.t),o.t,r.split(/(?<=다\.)\s/)[0]);st.ch.push(o.t);st.lg.push(`<b>${esc(ev.t)}</b> ${esc(o.t)}`);X.save();
  if(!auto)await modal(`<h2>${esc(o.t)}</h2><p class="res">${r}</p>${chH(ch)}<button class="hot" data-o="1">계속</button>`)}
 /* 역사 문제: 맞히면 혜택, 틀리면 해설 뒤 그대로 */
 async function quiz(){const s=sc(),st=S().kq;if(st.qn<1)return;const i=s.qz.findIndex((_,j)=>!st.qd.includes(j));if(i<0)return;const q=s.qz[i],op=[q[1],...q[2].slice(0,st.L+1)].sort(()=>Math.random()-.5);
  const a=await modal(`<div><span class="tag pol">역사 문제</span> <span class="tag">${st.qn}번 남음</span></div><h2>${esc(q[0])}</h2><p class="s">맞히면 혜택이 있습니다. 명령은 줄지 않습니다.</p>${op.map(o=>`<button data-o="${esc(o)}">${esc(o)}</button>`).join('')}`);
  st.qd.push(i);st.qn--;const ok=a==q[1];let g='';if(ok){g=s.qb(st,qs(st))}X.save();X.sfx(ok?'ok':'bad');
  await modal(`<h2>${ok?'맞았습니다':'아쉽습니다'}</h2><p class="gd">${ok?'혜택: '+esc(g):`답은 ‘${esc(q[1])}’입니다. 혜택은 없지만 그대로 이어 갑니다.`}</p><div class="card"><p>${esc(q[3])}</p>${X.srcl(s.src[0])}</div><button class="hot" data-o="1">돌아가기</button>`);draw()}
 /* 맡기기: 전력이 막는 힘의 두 배 이상일 때만. 빠르기를 고르거나 건너뛴다 */
 let auS=null;
 function autoDlg(){const st=S().kq;if(pwr(st)<2)return;X.dlg(`<h2>남은 일을 맡길까요?</h2><p>남은 명령 ${st.N-st.t}번을 측근들이 판단해 진행합니다. 사건이 생기면 그들이 고릅니다. 결과는 직접 할 때보다 나쁠 수도 있습니다.</p><p class="s">전력 ${pwr(st).toFixed(1)}배</p><div class="kdsp"><button data-s="900">1배</button><button data-s="450">2배</button><button data-s="200">4배</button></div><button class="hot" data-s="0">건너뛰기<small>결과로 바로 갑니다</small></button><button data-s="x">직접 한다</button>`);
  $('#mbox').querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{X.close();if(b.dataset.s!='x')runAuto(+b.dataset.s)})}
 async function runAuto(ms){const s=sc(),st=S().kq;st.au=1;X.hist('결단 · '+s.tl(st.t),'남은 일을 측근에게 맡김','');X.save();auS={stop:0};draw();
  const bar=()=>{const p=$('#ep');if(!p)return;let d=p.querySelector('.kdauto');if(!d){d=document.createElement('div');d.className='kdauto card';p.prepend(d)}d.innerHTML=`<p><b class="gd">맡겨 두었습니다</b> ${ms?'':'건너뛰는 중'}</p><div class="kdsp">${[900,450,200].map((x,i)=>`<button data-sp="${x}" class="${x==ms?'on':''}">${i?i*2:1}배</button>`).join('')}<button data-sp="0">건너뛰기</button><button data-sp="x">멈추고 직접</button></div>`;d.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{if(b.dataset.sp=='x')auS.stop=1;else ms=+b.dataset.sp})};
  while(S().kq&&S().kq===st&&!auS.stop){if(ms)await new Promise(r=>setTimeout(r,ms));const A=s.acts(st).filter(a=>(!a.once||!st.used[a.id])&&(!a.ok||a.ok(st)));if(!A.length)break;const id=s.ai?s.ai(st,A):A[0].id;await act(id,1);if(!S().kq)return;draw();bar()}
  if(S().kq){st.au=0;X.save();draw()}}
 /* 끝: 실패는 따로 쓴 결말과 기록으로 남는다 */
 function finish(fk,auto){const s=sc(),Sx=S(),st=Sx.kq;let r;if(fk){const F=s.F[fk];r={z:'x',k:fk,n:F.n,t:F.t,h:F.h,rv:F.rec,fail:1,fx:{}}}else{const e=s.end(st);r={k:e.k||e.z+e.n,...e}}
  r.rec=st.rec;r.ch=st.ch;r.L=st.L;Sx.kd=r;Sx.kq=null;const D=X.D();D.kdE=D.kdE||{};const a=D.kdE[Sx.p]=D.kdE[Sx.p]||[];if(!a.includes(r.n))a.push(r.n);X.hist('결단의 끝',r.n,'');X.save();$('#ez').classList.remove('kd');
  return X.done(r)}
 const recH=(r)=>`<ol class="kdrec">${(r.rec||[]).map(x=>`<li><small>${esc(x.y)}</small><b>${esc(x.t)}</b></li>`).join('')}</ol>`;
 return{
  has:k=>!!G[k],pre:k=>!!(G[k]&&G[k].pos=='pre'),bt:k=>!!(G[k]&&G[k].bt),sc:k=>G[k],
  play(){const Sx=S();if(!Sx.kq||Sx.kq.k!=Sx.p){Sx.kq=init(Sx.p);X.save();X.show('ez');draw();brief();return}X.show('ez');draw()},
  recH,real:k=>G[k].real,src:k=>G[k].src,
  card(r){const s=G[S().p];return`<div class="card"><h3>결단의 기록: ${esc(s.n)}</h3><p><b>${esc(r.n)}</b></p>${recH(r)}${r.rv?`<p class="s">남은 것: ${esc(r.rv)}</p>`:''}${r.ep?`<p>${esc(r.ep)}</p>`:''}<p class="s"><b>실제 역사</b> ${esc(s.real)}</p>${X.srcl(s.src[0])}</div>`},
  help:()=>`<div class="card"><h3>결단</h3><p>인물마다 실제로 고민한 일 하나가 판의 가운데에 있습니다. 흥선대원군은 개혁의 순서를 정합니다. 인물을 바꾸면 고민도 바뀝니다.</p><p><b class="gd">한 번에 한 가지</b> 명령마다 일 하나를 고릅니다. 비용은 미리 보이고, 무엇이 오르고 내릴지는 고른 뒤에 <b>전 → 후</b>로 보입니다. 모든 일에는 얻는 것과 잃는 것이 함께 있습니다.</p><p><b class="gd">위험 기준</b> 수치가 정해진 선을 넘으면 그 자리에서 이야기가 끝나고, 실패한 길만의 결말과 기록이 남습니다.</p><p><b class="gd">역사 문제</b> 명령을 쓰지 않습니다. 맞히면 자원이나 시간을 얻고, 틀리면 해설을 보고 이어 갑니다.</p><p><b class="gd">맡기기</b> 우리 전력이 막는 힘의 두 배 이상일 때만 맡길 수 있습니다. 1배·2배·4배로 지켜보거나 건너뛸 수 있고, 언제든 멈추고 직접 할 수 있습니다.</p></div>`
 }};
})();
