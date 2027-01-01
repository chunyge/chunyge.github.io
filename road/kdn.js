/* 독립운동가의 길 — 인물별 장면형 결단 (흥선대원군 방식)
   장면마다 그때의 갈림길이 있고, 고른 일로 얻은 물건과 동지가 뒤 장면의 길을 연다.
   조직을 꾸린다(동지·자금·감시): 동지가 붙잡히면 돌아오지 않고, 그 무게가 결말에 남는다.
   잠입 판: 장면 하나는 지도 위에서 직접 움직인다. 차례마다 경보가 오르고, 붉은 칸은 적이 보는 곳이다.
   [가상]·(가상)이 붙은 장면·결말은 게임을 위해 꾸민 것이다 */
(()=>{'use strict';
/* ───────── 잠입 싸움의 바탕 지도 넷 (다른 싸움과 같은 턴제 판). 좌우로 뒤집어 여덟 가지가 된다 ───────── */
const WAR=window.WAR=window.WAR||{};
const LAY={
 A:{map:['####E###','#......#','#.b..b.#','#..##..#','#......#','#b.bb.b#','#......#','#.#..#.#','#......#','###..###'],at:[3,9],g:[[2,1,[0,1,2,-1]],[6,4,[2,3,2,-1]],[1,6,[0,1,0,3]],[5,8,[3,2,3,-1]]]},
 B:{map:['###E####','#..b...#','#.##.#.#','#......#','##.#b#.#','#..b...#','#.#.##.#','#......#','#b...#.#','####.###'],at:[4,9],g:[[5,1,[2,1,2,-1]],[1,3,[0,0,1,-1]],[6,5,[2,3,2,1]],[2,7,[0,3,0,-1]]]},
 C:{map:['#E######','#..#...#','#.b#.#.#','#...b..#','###.##.#','#.....b#','#.#b#..#','#...#..#','#b.....#','######.#'],at:[6,9],g:[[4,1,[2,1,2,-1]],[1,3,[0,1,0,-1]],[5,5,[2,1,2,3]],[2,8,[0,3,0,-1]]]},
 D:{map:['######E#','#..b...#','#.#.##.#','#b.....#','#.##.#.#','#...b..#','#.#.#.##','#.....b#','#..#...#','#.######'],at:[1,9],g:[[2,1,[0,1,0,-1]],[6,3,[2,1,2,-1]],[1,5,[0,1,0,3]],[5,8,[2,3,2,-1]]]}};
const MX=(b,f)=>f?{map:b.map.map(r=>[...r].reverse().join('')),at:[7-b.at[0],b.at[1]],g:b.g.map(([x,y,p])=>[7-x,y,p.map(d=>d<0?d:d==0?2:d==2?0:d)])}:b;
/* 판 하나: lay 바탕 지도, f[0] 좌우 뒤집기. o.us[0]이 이 싸움의 주인공, o.en 경비의 이름, o.th 배경(street·yard·forest·hill·ice·pier), o.army 군인이면 1 */
const BOARD=(id,lay,f,o)=>{const b=MX(LAY[lay],f[0]),w=o.w||{},tx=o.tx||{};
 WAR[id]={n:w.n,fic:1,d:w.d,th:o.th||'street',foe:o.en||'형사',...(o.army?{}:{fw:'police'}),fc:o.army?'#3a3a44':'#2a3550',alone:1,sneak:1,t:w.t,g:(w.g||'').replace('(문)','').replace('들키지 않고 간다','경비의 눈을 피해 간다'),goal:'reach',hp:3,lim:9,par:7,
  map:b.map,at:b.at,us:[],them:b.g.map(([x,y,p])=>['gd',x,y,p]),wt:(tx.eT||'목적지')+'에 닿았다',win:w.win,f:w.f,src:w.src,q:w.q,hero:o.us&&o.us[0]}};
window.ESCB=BOARD;
const G=window.KDG;if(!G)return;

/* ───────── 장면형 결단 공용 ───────── */
const M3=st=>[.7,1,1.35][st.L],
 CS=LO=>(st,o)=>{const r={};for(const k in o){const v=o[k],bad=LO.includes(k)?v<0:v>0;r[k]=bad?Math.sign(v)*Math.max(1,Math.round(Math.abs(v)*M3(st))):v}return r},
 HAS=(st,id)=>(st.bag||[]).some(x=>x.id==id&&x.u>0),
 LVT=['하: 장면마다 잃는 것이 조금 작습니다. 잠입 판의 행동력이 5입니다. 실패해도 다시 할 수 있습니다. 역사 문제 3번, 보기 2개.','중: 기본입니다. 실패해도 다시 할 수 있습니다. 역사 문제 2번, 보기 3개.','상: 장면마다 잃는 것이 커지고 감시가 빨리 오릅니다. 잠입 판은 경보 1에서 시작합니다. 실패하면 그대로 이어집니다. 역사 문제 2번, 보기 4개.'],
 USES=SC=>(st,id)=>{const c=Math.min(st.t,SC.length-1);for(let i=c;i<SC.length;i++){let A=[];try{A=SC[i].a(st)}catch(e){}if(A.some(a=>a.need==id))return i==c?'이번 장면':'장면 '+(i+1)+' '+SC[i].t}return''},
 SCN=(SC,o)=>{const cur=st=>SC[Math.min(st.t,SC.length-1)];return Object.assign({pos:'pre',bt:0,skipC:1,N:()=>SC.length,T:SC.length,lvT:LVT,tl:t=>(SC[t]||SC[SC.length-1]).y,uses:USES(SC),
  ob:st=>{const s=cur(st);return`장면 ${Math.min(st.t,SC.length-1)+1}/${SC.length} ${s.t}. `+(typeof s.ob=='function'?s.ob(st):s.ob)},
  acts:st=>cur(st).a(st).map(a=>{const e0=a.e,th=a.then;return Object.assign({},a,{e:st=>{const e=typeof e0=='function'?e0(st):e0;if(th)th(st);return e}})}),
  at:st=>st.at||SC[0].at,nx:st=>[cur(st).at]},o)},
 AIP=(P,LO,hi)=>(st,A)=>{const v=st.v,g=id=>A.find(a=>a.id==id&&(!a.ok||a.ok(st))&&(!a.need||HAS(st,a.need))&&!(a.bar&&(st.sc||[]).includes(a.bar)));for(const k of P){const a=g(k);if(!a)continue;const c=a.c||{};if(LO.some(q=>c[q]<0&&v[q]+c[q]<=0)||Object.keys(hi).some(q=>c[q]>0&&v[q]+c[q]>=hi[q]))continue;return k}return(A.find(a=>(!a.ok||a.ok(st))&&(!a.need||HAS(st,a.need)))||A[0]).id},
 jo=(w,a,b)=>{const c=String(w).charCodeAt(String(w).length-1);return w+(c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28?a:b)};
const LO=['go','mem','fund'],cs=CS(LO);

/* 잠입 판으로 들어가는 고르기. 판에서 동지를 잃으면 남은 대가 「붙잡힌 동지」가 결말에 남는다 */
const ESX=(id,o)=>({id:o.id||'w_esc',n:o.n,d:o.d+' 턴제로 직접 움직이고, 역사 문제를 맞혀 얻은 물건을 쓴다',at:o.at,war:id,once:1,hs:1,c:o.c||{},
 sc:st=>(st.fr||{}).r=='time'?'lost':null,
 e:st=>{const k=(st.fr||{}).r||'lose';st.fl['wr_'+id]=k;if(k=='lose')st.fl.escX=1;return(o.out||{})[k]||{win:{eye:-2,mem:1},time:{eye:-1},lose:{eye:3}}[k]},
 r:st=>(o.txt||{})[(st.fr||{}).r||'lose']||''});

/* 동지 가운데 밀정, 붙잡혀 간 동지: 조직을 꾸리는 이의 무게 */
const EVS=o=>[
 {id:'spy',when:st=>st.t>=2,y:'',t:'동지 가운데 밀정이 있다',d:`${o.pol}에게 우리 모임의 날짜를 흘린 사람이 있다는 쪽지가 왔습니다. 누구인지는 적혀 있지 않습니다.`,
  o:[{t:'사람마다 다른 날짜를 일러 몰래 시험한다',ok:st=>st.v.mem>=4,why:'동지 4 이상',e:{eye:-2},r:'[가상] 한 날짜에만 경찰이 들이닥칩니다. 밀정을 가려냈습니다.'},
   {t:'연락망을 끊고 처음부터 다시 잇는다',e:{eye:-1,mem:-1},r:'[가상] 밀정은 떨어져 나갔지만, 믿던 동지 하나도 서운해 떠납니다.'},
   {t:'동지를 믿고 그대로 간다',e:{eye:2},r:'[가상] 며칠 뒤 모임 자리에 경찰이 들이닥칩니다. 창문으로 겨우 빠져나왔습니다.'}]},
 {id:'arr',when:st=>st.t>=Math.max(3,(o.N||7)-3),y:'',t:'동지 하나가 붙잡혀 갔다',d:`연락을 맡던 동지가 ${o.pol}에게 붙잡혔습니다. 고문을 견디지 못하면 우리 이름이 나옵니다.`,
  o:[{t:'변호사를 사고 가족을 돌본다',ok:st=>st.v.fund>=2,why:'자금 2 이상',e:{fund:-2},r:'[가상] 변호사가 면회를 다녀옵니다. 동지는 끝내 이름을 대지 않았습니다.'},
   {t:'그 동지가 아는 집과 길을 모두 바꾼다',e:{mem:-1,eye:-1},r:'[가상] 거처를 모두 옮깁니다. 붙잡힌 동지의 자리는 비어 있습니다.'},
   {t:'아무 일 없던 듯 하던 일을 잇는다',e:{eye:2,go:1},r:'[가상] 일은 이어지지만, 그 동지가 아는 집 앞에 낯선 사람이 서성입니다.'}]}];

/* 밀정·붙잡힌 동지 사건을 인물의 운동 갈래에 맞게 바꾼다 (pv.js). 때와 구조는 그대로, 말과 해결 방법은 갈래마다 다르다 */
const EVX=(k,L)=>{const V=window.PV;if(!V)return L;const g=V.g(k),p=V.p(k);return L.map(ev=>{const x=(V.EV[ev.id]||{})[g];if(!x)return ev;
 const t={spy:`${p.org} 안에 밀정이 있다`,arr:`${p.org}의 동지가 붙잡혀 갔다`}[ev.id]||ev.t;
 return {...ev,t,d:x.d,o:x.o.map(q=>({t:q.t,e:q.e,r:q.r,...(q.okm?{ok:st=>st.v.mem>=q.okm,why:'동지 '+q.okm+' 이상'}:{}),...(q.okf?{ok:st=>st.v.fund>=q.okf,why:'자금 '+q.okf+' 이상'}:{})}))}})};
/* 인물 하나를 장면형으로 세운다 */
const ORG=(k,o)=>{const s0=G[k]||{},N=o.S.length,need=o.need||[7,3],FC=Object.assign({},{lost:{n:'붙잡힌 동지',d:'잠입에서 시간을 넘겨 겨우 빠져나왔습니다. 뒤를 막던 동지가 붙잡혔고, 돌아오지 않는 그 이름이 결말에 남습니다(목표를 이뤄도 절반의 성공).',end:e=>e.z=='w'?{z:'p',n:e.n+', 그러나 빈자리',t:e.t+' 잠입 때 붙잡힌 동지는 끝내 돌아오지 못했습니다.'}:{}}},o.SCR||{}),
 dn=st=>(st.sc||[]).some(id=>FC[id]&&FC[id].down),ok=st=>st.v.go>=need[0]&&st.v.mem>=need[1]&&st.v.eye<8;
 G[k]=SCN(o.S,{ver:2,n:o.n,y:o.y,who:o.who||s0.who,
  intro:o.intro+` 장면은 ${N}개입니다. 장면마다 그때의 갈림길이 있고, 고른 일로 얻은 물건과 동지가 다음 장면의 길을 엽니다. <b>동지를 모으고 자금을 대며 일제의 감시를 피해야 합니다.</b> 붙잡힌 동지는 돌아오지 않습니다. ${o.escAt?`<b>${o.escAt}에는 다른 싸움처럼 턴제 잠입이 있습니다.</b> 붉은 줄은 경비가 볼 자리이고, 역사 문제를 맞히면 그 자리에서 쓸 물건을 얻습니다.`:''}`,
  goal:o.goal||`${o.go[0]} ${need[0]} 이상, 동지 ${need[1]} 이상을 지킨다. 감시가 8 이상이면 절반의 성공`,goalOk:st=>ok(st)&&!dn(st)&&!(st.sc||[]).includes('lost'),
  stats:[{k:'go',n:o.go[0],v:o.go[2]||1,max:12,d:'lo',lim:-1,w:o.go[1]},{k:'mem',n:'동지',v:(o.st0||[])[0]||3,max:10,d:'lo',lim:0,w:'함께하는 사람. 0이 되면 조직이 흩어집니다'},
   {k:'fund',n:'자금',v:(o.st0||[])[1]||3,max:10,d:'lo',lim:-1,w:'모자라면 고를 수 없는 길이 생깁니다'},{k:'eye',n:'일제의 감시',v:(o.st0||[])[2]||2,max:10,d:'hi',lim:10,w:'10이 되면 붙잡힙니다. 8 이상이면 목표를 이뤄도 절반의 성공'}],
  pr:['eye'],map:o.map||s0.map,IT:o.IT||{},SCR:FC,qi:o.qi||[],
  qb:(st,n)=>{st.v.eye=Math.max(0,st.v.eye-n);return`일제의 감시 −${n}`},
  pw:st=>[st.v.go+st.v.mem+st.v.fund,st.v.eye*2+6],
  ev:EVX(k,EVS({pol:o.pol||'일본 경찰',N})).concat(o.ev||[]),pol:o.pol||'일본 경찰',
  fail:st=>st.fl.escX?'esc':st.v.eye>=10?'caught':st.v.mem<=0?'broken':null,
  F:{esc:{n:o.F.esc[0],t:o.F.esc[1],h:o.realF,rec:o.F.esc[2]||'떨어뜨린 짐 하나'},caught:{n:'붙잡힌 몸',t:`[가상] ${jo(o.pol||'일본 경찰','이','가')} 들이닥칩니다. ${jo(o.who||s0.who,'은','는')} 끝내 붙잡혀 갑니다.`,h:o.realF,rec:'압수된 서류 한 묶음'},
   broken:{n:'흩어진 동지들',t:`[가상] 서로를 믿지 못하게 된 동지들이 하나둘 떠납니다. ${o.who||s0.who} 곁에 남은 사람이 없습니다.`,h:o.realF,rec:'답장이 오지 않는 편지'}},
  end(st){const v=st.v,E=o.ends,P=ok(st),z=P?'w':v.go>=need[0]-2&&v.mem>0?'p':'x',e=E[z];
   const D=P&&dn(st),dN=(st.sc||[]).filter(id=>FC[id]&&FC[id].down).map(id=>'「'+FC[id].n+'」').join(', ');
   return{z:D?'p':z,n:e[0]+(D?', 그러나 남은 대가':''),t:e[1]+(D?` 다만 남은 대가 ${dN}${/[가-힣]」$/.test(dN)&&(dN.charCodeAt(dN.length-2)-0xAC00)%28?'이':'가'} 끝까지 따라옵니다(절반의 성공).`:''),ep:o.ep||'',fx:{t:v.go>=8?1:v.go<=3?-1:0,s:v.eye<=3?-1:v.eye>=7?1:0,h:v.mem>=6?1:0}}},
  ai:AIP(o.ai||[],LO,{eye:8}),
  qz:o.qz||s0.qz,src:o.src||s0.src||((window.STORY||{})[k]||{}).src||[],real:o.real||s0.real,br:o.br||s0.br,realF:o.realF},o.x||{})};
window.KDN={ORG,ESX,BOARD,CS,cs,HAS,jo};
})();
