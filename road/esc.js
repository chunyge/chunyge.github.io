/* 잠입 판: 골목을 눈에 띄지 않고 지나 목적지에 닿는다.
   차례마다 사람마다 행동력이 있고, 한 칸 움직이면 1이 든다. 붉은 칸은 형사가 보는 곳이라 들어가면 들킨다.
   차례가 끝날 때마다 경보가 1씩 오르고 3·6·9에서 단계가 바뀐다. 숨을 칸(초록 테두리)에 있으면 들키지 않는다.
   자료: window.WAR[id] (esc:1). 맵 글자: # 막힘  . 길  h 숨을 칸  d 닫힌 문(역사 문제로 숨을 칸이 됨)  r 길막이 자리(경보 9에서 막힘)  E 목적지 */
window.ESCAPE=A=>{const{$,dlg,close,show,sfx,save}=A;
const DV=[[1,0],[0,1],[-1,0],[0,-1]],AR=['→','↓','←','↑'],key=(x,y)=>x+','+y,bat=w=>{const c=w.charCodeAt(w.length-1);return c>=0xAC00&&c<=0xD7A3&&(c-0xAC00)%28},ga=w=>w+(bat(w)?'이':'가'),eul=w=>w+(bat(w)?'을':'를');
let L=null,W=null,T=null;
/* 판마다 바꿀 수 있는 낱말. 적지 않으면 김구의 상하이 탈출 낱말을 쓴다 */
const TX0={en:'형사',eE:'피치<br>목사 집',eT:'피치 목사 집',g9:'(가상) 조계 경찰이 길을 막습니다',g9l:'(가상) 조계 경찰이 길목을 막고 한 명이 더 섰습니다',grid:'프랑스 조계 골목 지도',
 lose:'[가상] 골목 어귀에서 호루라기가 울립니다. 영사관 경찰이 김구를 에워쌉니다.',fic:'골목을 빠져나가는 장면은 꾸민 것입니다. 윤봉길 의거 뒤 김구가 피치 목사의 집에 숨은 일은 <b class="fa">(사실)</b>입니다.',go:'골목으로 나선다',
 clo:['중국인 옷 (가상)','고른 사람이 붉은 칸을 한 번 들키지 않고 지남','중국인 옷'],seal:['임시정부 인장 (가상)','중국 쪽 도움: 우두머리와 가장 가까운 형사가 두 차례 자리를 비움','(가상) 중국 쪽 사람이'],
 cash:['현금 (가상)','인력거꾼을 산다: 고른 사람 행동력 +2, 이번 차례 움직이는 동안 들키지 않음','해외 동포의 성금이 있어야 합니다','인력거'],watch:['윤봉길의 시계','형사가 바뀌는 때를 안다: 경보 −1','윤봉길의 시계가 있어야 합니다']};
const css=document.createElement('style');css.textContent=`#esc{overflow:auto;padding:8px 8px 20px;gap:6px}#esc .eh{background:var(--p);border-radius:10px;padding:8px 10px}#esc .eh h2{font-size:17px;margin:0 0 4px}#esc .eh p{margin:2px 0;font-size:14px}
#esc .al{display:flex;gap:2px;margin:4px 0}#esc .al i{flex:1;height:10px;border-radius:2px;background:#3a4664}#esc .al i.on{background:#e58a6b}#esc .al i.s{outline:2px solid var(--gold)}
#esc .eg{display:grid;grid-template-columns:repeat(8,1fr);gap:2px;width:min(100%,430px);margin:0 auto;touch-action:manipulation}
#esc .eg button{aspect-ratio:1;min-height:0;margin:0;padding:0;border-radius:4px;border:1px solid #4b5a7d;background:#55627f;color:#fff;font-size:12px;position:relative;line-height:1.05;display:flex;align-items:center;justify-content:center;flex-direction:column}
#esc .eg .w{background:#1d2436;border-color:#1d2436}#esc .eg .h{background:#3f6b4a;border:2px solid #9be3a4}#esc .eg .d{background:#6b4d2e;border-color:#c9a46a}#esc .eg .E{background:#c9a22a;color:#1a1a1a;font-weight:700}#esc .eg .r{background:#5f5a74;border-style:dashed}
#esc .eg .see{box-shadow:inset 0 0 0 40px rgba(216,71,42,.55)}#esc .eg .rc{outline:2px solid #fbf3e4;outline-offset:-4px}#esc .eg .rk{outline:2px dashed #f5cf72;outline-offset:-4px}
#esc .eg b{font-size:12px}#esc .eg .me{background:#2f6fd8}#esc .eg .me.sel{box-shadow:0 0 0 3px var(--gold) inset}#esc .eg .en{background:#7a1f1f}
#esc .lg{font-size:14px;min-height:20px;color:var(--dim)}#esc .ea{display:grid;grid-template-columns:1fr 1fr;gap:6px}#esc .ea button{margin:0;font-size:14px}#esc .ea .wide{grid-column:1/3}#esc .tag.dlt{background:#7a3a8a}
#esc .us{display:flex;gap:6px;flex-wrap:wrap}#esc .us button{flex:1;margin:0;font-size:13px;padding:6px}#esc .us .on{outline:3px solid var(--gold)}#esc .leg{font-size:13px;color:var(--dim)}`;document.head.appendChild(css);
const sec=()=>{let e=document.getElementById('esc');if(!e){e=document.createElement('section');e.id='esc';e.className='scr';const b=document.getElementById('battle');(b?b.parentNode:document.body).appendChild(e)}return e};
const ch=(x,y)=>x<0||y<0||x>7||y>=L.map.length?'#':W.m[y][x],wall=c=>c=='#'||c=='d',hideC=c=>c=='h'||c=='E';
const enAt=(x,y)=>W.en.find(e=>!e.off&&e.x==x&&e.y==y),usAt=(x,y)=>W.u.find(u=>!u.out&&u.x==x&&u.y==y);
/* 형사가 보는 칸: 바라보는 쪽으로 세 칸, 둘째 칸부터는 양옆 한 칸씩. 막힌 칸과 문은 시야를 가린다 */
function sight(e){const o=[];if(e.off||e.f==null)return o;const[dx,dy]=DV[e.f],px=dy?1:0,py=dx?1:0;for(let i=1;i<=3;i++){const x=e.x+dx*i,y=e.y+dy*i;if(wall(ch(x,y)))break;o.push([x,y]);if(i>=2)for(const s of[1,-1]){const a=x+px*s,b=y+py*s;if(!wall(ch(a,b)))o.push([a,b])}}return o}
const seenSet=()=>{const s=new Set();W.en.forEach(e=>sight(e).forEach(([x,y])=>s.add(key(x,y))));return s};
const watched=(x,y,S)=>(S||seenSet()).has(key(x,y))&&!hideC(ch(x,y));
/* 길 찾기: 붉은 칸을 되도록 피하는 가장 짧은 길 */
function paths(u){const S=seenSet(),best={[key(u.x,u.y)]:{c:0,n:0,p:null}},Q=[[u.x,u.y]];while(Q.length){Q.sort((a,b)=>best[key(...a)].c-best[key(...b)].c);const[x,y]=Q.shift(),cur=best[key(x,y)];if(cur.n>=u.ap)continue;for(const[dx,dy]of DV){const a=x+dx,b=y+dy,k=key(a,b),c=ch(a,b);if(wall(c)||enAt(a,b)||usAt(a,b)&&usAt(a,b)!==u)continue;const red=watched(a,b,S)&&!u.ride?1:0,nc=cur.c+1+red*100;if(!best[k]||best[k].c>nc){best[k]={c:nc,n:cur.n+1,p:[x,y],red:red||cur.red};Q.push([a,b])}}}return best}
const route=(P,x,y)=>{const o=[];let k=key(x,y);while(P[k]&&P[k].p){o.unshift(k.split(',').map(Number));k=key(...P[k].p)}return o};
const ndIt=()=>{const nd=A.nd?A.nd()||[]:[],m=L.ndm||{},b=L.itB||{},q=A.kq&&A.kq(),bag=(q&&q.bag)||[],o={};for(const k in m)o[k]=(nd[m[k]]||0)>0;for(const k in b)o[k]=o[k]||bag.some(x=>x.id==b[k]&&x.u>0);return o},hero=()=>W.u.find(u=>u.hero),stg=a=>a>=9?3:a>=6?2:a>=3?1:0,MAXA=12;
const STG=()=>['조용함',`${ga(T.en)} 한 명 더 나옵니다`,'밀정이 동지의 자리를 흘립니다',T.g9];
function mkEn(nm,path){const p=path.map(c=>[...c]);return{nm,path:p,i:0,dir:1,x:p[0][0],y:p[0][1],f:p.length>1?dirTo(p[0],p[1]):1,off:0,chase:null}}
const dirTo=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1];return Math.abs(dx)>=Math.abs(dy)?(dx>0?0:2):(dy>0?1:3)};
function build(id){L=(window.WAR||{})[id];T=Object.assign({},TX0,L.tx||{});const lv=A.lv(),ap=[5,4,4][lv],it=ndIt();W={id,t:1,al:[0,0,1][lv],m:L.map.map(r=>[...r]),u:L.us.map(([nm,x,y,h])=>({nm,x,y,hero:!!h,ap,mx:ap,dis:0,ride:0,out:0})),en:L.them.map(([nm,p])=>mkEn(nm,p)),sel:0,
 it:{clo:1,seal:1,cash:it.cash?1:0,watch:it.watch?1:0},qn:[3,2,2][lv],lost:0,bait:0,lure:null,lg:'',done:0,st:0,ap};W.en.forEach(e=>face(e));return W}
function face(e){if(e.path.length<2)return;const n=e.path[e.i+e.dir]?e.i+e.dir:e.i-e.dir;e.f=dirTo([e.x,e.y],e.path[n])}
/* 형사의 차례: 순찰 길을 따라 한 칸, 미끼나 밀정이 있으면 그쪽으로 */
function stepTo(e,tx,ty){const o={[key(e.x,e.y)]:null},Q=[[e.x,e.y]];let hit=null;while(Q.length&&!hit){const[x,y]=Q.shift();for(const[dx,dy]of DV){const a=x+dx,b=y+dy,k=key(a,b);if(k in o||wall(ch(a,b))||enAt(a,b))continue;o[k]=[x,y];if(a==tx&&b==ty){hit=[a,b];break}Q.push([a,b])}}if(!hit)return;let c=hit;while(o[key(...c)]&&!(o[key(...c)][0]==e.x&&o[key(...c)][1]==e.y))c=o[key(...c)];e.f=dirTo([e.x,e.y],c);if(!usAt(...c)){e.x=c[0];e.y=c[1]}}
function enemyTurn(){const ev=[];for(const e of W.en){if(e.off){e.off--;if(!e.off){ev.push(`${ga(e.nm)} 돌아왔습니다`)}continue}
 if(W.lure&&W.lure.n>0){stepTo(e,W.lure.x,W.lure.y);continue}
 if(e.chase){const t=W.u.find(u=>u.nm==e.chase&&!u.out);if(t){stepTo(e,t.x,t.y);continue}e.chase=null}
 if(e.path.length<2)continue;let n=e.i+e.dir;if(!e.path[n]){e.dir*=-1;n=e.i+e.dir}const c=e.path[n];if(usAt(...c)||enAt(...c)){e.f=dirTo([e.x,e.y],c);continue}e.x=c[0];e.y=c[1];e.i=n;face(e)}
 if(W.lure){W.lure.n--;if(W.lure.n<=0)W.lure=null}return ev}
/* 들킴: 김구가 들키면 붙잡히고, 동지가 들키면 그 동지가 붙잡혀 경보가 2 오른다 */
function caught(u,why){if(u.dis){u.dis=0;return`${u.nm}: ${T.clo[2]} 덕에 ${why} 그냥 지나갑니다`}if(u.hero){W.done=-1;return`${ga(u.nm)} ${why} 들켰습니다`}u.out=1;W.lost++;W.al=Math.min(MAXA,W.al+2);return`${ga(u.nm)} ${why} 붙잡혔습니다. 경보 +2`}
function checkAll(why){const S=seenSet(),o=[];W.u.forEach(u=>{if(!u.out&&!u.ride&&watched(u.x,u.y,S))o.push(caught(u,why))});return o}
function stage(old){const s0=stg(old),s1=stg(W.al),o=[];for(let s=s0+1;s<=s1;s++){if(s==1&&L.st3){const e=mkEn(...L.st3);if(usAt(e.x,e.y)||enAt(e.x,e.y)){e.x=L.st3[1][1][0];e.y=L.st3[1][1][1]}face(e);W.en.push(e);o.push(`경보 3단계: ${ga(T.en)} 한 명 더 들어섰습니다`)}
 if(s==2){const c=W.u.filter(u=>!u.out&&!u.hero),t=c[0]||hero();let m=null;W.en.forEach(e=>{if(e.off)return;const d=Math.abs(e.x-t.x)+Math.abs(e.y-t.y);if(!m||d<m[0])m=[d,e]});if(m){m[1].chase=t.nm;o.push(`경보 6단계: 밀정이 ${t.nm}의 자리를 흘렸습니다. ${m[1].nm} 한 명이 그쪽으로 다가옵니다`)}}
 if(s==3){W.m.forEach((r,y)=>r.forEach((c,x)=>{if(c=='r'&&!usAt(x,y))r[x]='#'}));if(L.st9){const e=mkEn(...L.st9);if(!usAt(e.x,e.y)&&!enAt(e.x,e.y)){face(e);W.en.push(e)}}o.push('경보 9단계: '+T.g9l)}}return o}
function result(){const h=hero();if(W.done==-1||W.al>=MAXA)return-1;if(h&&ch(h.x,h.y)=='E')return W.lost||W.al>=9?0:1;return null}
/* ── 화면 ── */
const sel=()=>W.u[W.sel]&&!W.u[W.sel].out?W.u[W.sel]:W.u.find(u=>!u.out);
function draw(){const e=sec(),S=seenSet(),u=sel(),P=u&&u.ap>0?paths(u):{},nx=[3,6,9].find(x=>x>W.al)||12;
 e.innerHTML=`<div class="eh"><h2>${L.n} <span class="tag vi">(가상) 장면</span></h2><p><b class="gd">목표</b> ${L.g}${result()==1?' <b class="gd">목표 달성</b>':''}</p>
 <p>차례 ${W.t} · <b>경보 ${W.al}/${MAXA}</b> · 지금: ${STG()[stg(W.al)]}</p><div class="al" aria-hidden="true">${Array.from({length:MAXA},(_,i)=>`<i class="${i<W.al?'on':''} ${[2,5,8,11].includes(i)?'s':''}"></i>`).join('')}</div>
 <p class="s">${W.al>=MAXA-1?'<b class="rd">위험: 경보가 12가 되면 붙잡힙니다.</b> ':''}차례를 마치면 경보 +1. ${nx<12?`경보 ${nx}에서: ${STG()[stg(nx)]}`:'경보 12: 포위되어 붙잡힙니다'}</p></div>
 <div class="us">${W.u.map((q,i)=>`<button data-u="${i}" class="${q===u?'on':''}" ${q.out?'disabled':''}>${q.nm}${q.hero?' ★':''}<br><small>${q.out?(ch(q.x,q.y)=='E'?'피신':'붙잡힘'):`행동력 ${q.ap}/${q.mx}${q.dis?' · '+T.clo[2]:''}${q.ride?' · '+T.cash[3]:''}`}</small></button>`).join('')}</div>
 <div class="eg" role="grid" aria-label="${T.grid}">${W.m.map((r,y)=>r.map((c,x)=>{const q=usAt(x,y),en=enAt(x,y),k=key(x,y),p=P[k],can=u&&p&&p.n>0&&!q&&!en;
  const cls=[{'#':'w',h:'h',d:'d',E:'E',r:'r'}[c]||'',S.has(k)&&!hideC(c)?'see':'',q?'me':'',q&&q===u?'sel':'',en?'en':'',can?(p.red?'rk':'rc'):''].join(' ');
  const lab=en?`${en.nm}<b>${AR[en.f]}</b>`:q?`${q.nm.slice(0,2)}${q.hero?'★':''}`:c=='E'?T.eE:c=='h'?'숨을 곳':c=='d'?'문':c=='r'?'길목':'';
  return`<button data-x="${x}" data-y="${y}" class="${cls}" ${can||q?'':'tabindex="-1"'} aria-label="${x+1}열 ${y+1}줄 ${lab.replace(/<[^>]+>/g,' ')}${S.has(k)&&!hideC(c)?` ${ga(T.en)} 보는 칸`:''}${can?` 움직이기 행동력 ${p.n}`:''}">${lab}</button>`}).join('')).join('')}</div>
 <p class="leg">붉은 칸: ${ga(T.en)} 보는 곳(들어가면 들킴, 화살표는 바라보는 쪽) · 초록 테두리: 숨을 곳 · 흰 테: 안전하게 갈 수 있는 칸 · 노란 점선: 붉은 칸을 지나야 갈 수 있는 칸</p>
 <p class="lg" aria-live="polite">${W.lg||'움직일 사람을 고르고, 갈 칸을 누르세요. 한 칸에 행동력 1이 듭니다.'}</p>
 <div class="ea">
  <button data-i="clo" ${W.it.clo&&u?'':'disabled'}><b>${T.clo[0]}</b><small>${W.it.clo?T.clo[1]+' · 1번':'다 썼습니다'}</small></button>
  <button data-i="seal" ${W.it.seal?'':'disabled'}><b>${T.seal[0]}</b><small>${W.it.seal?T.seal[1]+' · 1번':'다 썼습니다'}</small></button>
  <button data-i="cash" ${W.it.cash&&u?'':'disabled'}><b>${T.cash[0]}</b><small>${W.it.cash?T.cash[1]+' · 1번':T.cash[2]}</small></button>
  <button data-i="watch" ${W.it.watch?'':'disabled'}><b>${T.watch[0]}</b><small>${W.it.watch?T.watch[1]+' · 1번':T.watch[2]}</small></button>
  <button data-i="bait" ${u&&!u.hero&&!W.bait?'':'disabled'}><span class="tag dlt">딜레마</span> <b>동지를 미끼로 보낸다</b><small>얻는 것: ${T.en} 모두 두 차례 그쪽으로 몰림, 경보 −2 · 잃는 것: 고른 동지가 붙잡혀 결말에 남음(절반의 성공)</small></button>
  <button data-i="quiz" ${W.qn>0?'':'disabled'}><b>역사 문제</b><small>${W.qn}번 남음 · 맞히면 경보 −1 또는 닫힌 문 하나가 숨을 곳이 됨</small></button>
  <button class="hot wide" data-i="end"><b>차례를 마친다</b><small>경보 +1(지금 ${W.al} → ${W.al+1})${W.u.some(q=>!q.out&&q.ap>0)?` · 아직 행동력이 남은 사람이 있습니다`:''}</small></button>
 </div>`;
 e.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{W.sel=+b.dataset.u;W.lg='';draw()});
 e.querySelectorAll('.eg [data-x]').forEach(b=>b.onclick=()=>tap(+b.dataset.x,+b.dataset.y));
 e.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>useI(b.dataset.i))}
function tap(x,y){if(W.over)return;const q=usAt(x,y);if(q){W.sel=W.u.indexOf(q);W.lg='';return draw()}const u=sel();if(!u||u.ap<=0)return;const P=paths(u),p=P[key(x,y)];if(!p||!p.n)return;const r=route(P,x,y),S=seenSet(),o=[];
 for(const[a,b]of r){u.x=a;u.y=b;u.ap--;if(!u.ride&&watched(a,b,S)){o.push(caught(u,'붉은 칸에서'));if(u.out||W.done)break}if(ch(a,b)=='E')break}
 if(!u.hero&&ch(u.x,u.y)=='E'&&!u.out){u.out=2;o.push(`${ga(u.nm)} ${T.eT}에 먼저 닿았습니다`)}sfx(o.length?'bad':'tap');W.lg=o.join(' · ')||`${ga(u.nm)} 움직였습니다. 남은 행동력 ${u.ap}`;finish()}
function useI(k){if(W.over)return;const u=sel();if(k=='end')return endTurn();if(k=='quiz')return quiz();
 if(k=='clo'&&W.it.clo&&u){W.it.clo=0;u.dis=1;W.lg=`${ga(u.nm)} ${T.clo[2]}의 도움을 받습니다. 다음 한 번은 붉은 칸에서도 들키지 않습니다.`}
 if(k=='seal'&&W.it.seal){W.it.seal=0;const h=hero();let m=null;W.en.forEach(e=>{if(e.off)return;const d=Math.abs(e.x-h.x)+Math.abs(e.y-h.y);if(!m||d<m[0])m=[d,e]});if(m){m[1].off=2;W.lg=`${T.seal[2]} ${eul(m[1].nm)} 불러 세웠습니다. 두 차례 동안 자리를 비웁니다.`}}
 if(k=='cash'&&W.it.cash&&u){W.it.cash=0;u.ap+=2;u.ride=1;W.lg=`${ga(u.nm)} ${T.cash[3]}의 도움을 받습니다. 행동력 +2, 이번 차례 움직이는 동안은 들키지 않습니다.`}
 if(k=='watch'&&W.it.watch){W.it.watch=0;W.al=Math.max(0,W.al-1);W.lg=`${T.watch[0]} 덕에 ${T.en}들이 바뀌는 때를 맞췄습니다. 경보 −1`}
 if(k=='bait'&&u&&!u.hero&&!W.bait){W.bait=1;W.lost++;u.out=1;W.lure={x:u.x,y:u.y,n:2};W.al=Math.max(0,W.al-2);W.lg=`${ga(u.nm)} 일부러 큰길로 나가 붙잡혔습니다. ${T.en}들이 두 차례 그쪽으로 몰립니다. 경보 −2`;sfx('bad')}
 sfx('ok');finish()}
function quiz(){const Q=L.q||[],q=Q[(Q.length-W.qn+(W.t))%Q.length];if(!q)return;const lv=A.lv(),op=[q[1],...q[2].slice(0,lv+1)].sort(()=>Math.random()-.5);W.qn--;
 dlg(`<h2>역사 문제</h2><p>${q[0]}</p>${op.map(o=>`<button data-o="${o}">${o}</button>`).join('')}`);document.querySelectorAll('#mbox [data-o]').forEach(b=>b.onclick=()=>{const ok=b.dataset.o==q[1];sfx(ok?'ok':'bad');
  const door=[];W.m.forEach((r,y)=>r.forEach((c,x)=>{if(c=='d')door.push([x,y])}));
  dlg(`<h2>${ok?'맞았습니다':'아쉽습니다'}</h2><p class="s">${ok?'':`답은 ‘${q[1]}’입니다. `}${q[3]}</p>${ok?`<button class="hot" data-r="al">경보를 1 내린다<small>${W.al} → ${Math.max(0,W.al-1)}</small></button><button data-r="door" ${door.length?'':'disabled'}>닫힌 문 하나를 연다<small>${door.length?'문이 숨을 곳이 되어 지나갈 수 있습니다':'열 문이 없습니다'}</small></button>`:'<button class="hot" data-r="x">돌아가기</button>'}`);
  document.querySelectorAll('#mbox [data-r]').forEach(c=>c.onclick=()=>{const r=c.dataset.r;if(r=='al'){W.al=Math.max(0,W.al-1);W.lg='역사 문제를 맞혀 경보를 1 내렸습니다'}if(r=='door'&&door.length){const h=hero(),d=door.sort((a,b)=>Math.abs(a[0]-h.x)+Math.abs(a[1]-h.y)-Math.abs(b[0]-h.x)-Math.abs(b[1]-h.y))[0];W.m[d[1]][d[0]]='h';W.lg=`역사 문제를 맞혀 문 하나(${d[0]+1}열 ${d[1]+1}줄)가 열렸습니다. 숨을 곳이 되었습니다`}close();draw()})})}
function endTurn(){if(W.over)return;const a0=W.al;W.al=Math.min(MAXA,W.al+1);const ev=enemyTurn(),o=[...ev,...stage(a0)];W.u.forEach(u=>{u.ride=0});o.push(...checkAll(T.en+'의 눈에'));W.u.forEach(u=>{u.ap=u.mx});W.t++;W.lg=o.join(' · ')||`${T.en}들이 움직였습니다. 경보 ${W.al}`;sfx(o.some(x=>/들켰|붙잡/.test(x))?'bad':'tap');finish()}
function finish(){save&&save();const r=result();if(r==null)return draw();W.over=1;draw();setTimeout(()=>end(r),RMQ()?0:350)}
const RMQ=()=>window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function end(r){const st={bait:W.bait,lost:W.lost,al:W.al};if(A.kq){const q=A.kq();if(q){q.fl=q.fl||{};q.fl.escB=W.bait?1:0;q.fl.escL=W.lost;q.fl.escA=W.al}}
 const h=r==1?'목표 달성: '+(L.wt||T.eT+'에 닿았다'):r==0?'절반의 성공: 닿았지만 잃은 것이 있다':'붙잡혔다';
 dlg(`<span class="tag alt">${L.d}</span><h2>${h}</h2><p class="res">${r>=0?L.win:T.lose}</p>
 <div class="card"><p>경보 ${st.al}/${MAXA}${st.lost?` · 붙잡힌 동지 ${st.lost}명${st.bait?'(미끼로 보낸 동지 포함)':''}`:' · 잃은 동지 없음'}</p><p class="s">${r==1?'경보가 9에 닿기 전에, 동지를 잃지 않고 닿았습니다.':r==0?(st.lost?'동지를 잃고 닿았습니다. 이 일은 결말에 남습니다.':'경보가 9를 넘긴 뒤에 닿았습니다. 뒤쫓는 눈이 아직 둘레를 살핍니다.'):`경보가 12가 되었거나 ${ga(W.u.find(u=>u.hero).nm)} 붉은 칸에서 들켰습니다.`}</p></div>
 <div class="card cmp"><h3>가상에서 실제로</h3><p><b class="fa">(사실)</b> ${L.f}</p>${L.src?`<p class="s">출처: <a href="${L.src[1]}" target="_blank" rel="noopener">${L.src[0]}</a></p>`:''}</div>
 ${r<0&&A.lv()<2?'<button id="er">다시 해 본다<small>처음 자리에서 다시 시작합니다</small></button>':''}<button class="hot" id="en">결단으로 돌아간다</button>`);
 if($('#er'))$('#er').onclick=()=>{close();start(W.id)};$('#en').onclick=()=>{close();A.res(r);A.run()}}
function start(id){build(id);sec();show('esc');sec().scrollTop=0;draw()}
function intro(id){L=(window.WAR||{})[id];T=Object.assign({},TX0,L.tx||{});const it=ndIt(),hn=L.us[0][0];
 dlg(`<div><span class="tag alt">${L.d}</span> <span class="tag vi">(가상) 장면</span></div><h2>잠입: ${L.n}</h2><p class="s"><b class="vi">(가상)</b> ${T.fic}</p><p>${L.t}</p>
 <div class="card"><p><b class="gd">목표</b> ${L.g}</p><p><b class="gd">하는 법</b> 사람마다 차례에 행동력 ${[5,4,4][A.lv()]}. 한 칸에 1. <b>붉은 칸</b>은 ${ga(T.en)} 보는 곳이라 들어가면 들킵니다. 숨을 곳에서는 들키지 않습니다.</p><p><b class="gd">경보</b> 차례를 마칠 때마다 +1. 3이면 ${ga(T.en)} 늘고, 6이면 밀정이 동지 자리를 흘리고, 9면 ${T.g9.replace(/니다$/,'니다')}. 12면 붙잡힙니다.</p>
 <p><b class="gd">결과</b> 경보 9 전에 동지를 잃지 않고 닿으면 목표 달성, 동지를 잃거나 경보 9를 넘기면 절반의 성공, ${ga(hn)} 들키면 실패입니다.</p><p><b class="gd">가진 것</b> ${[T.clo[0],T.seal[0],it.cash?T.cash[0]:'',it.watch?T.watch[0]:''].filter(x=>x).join(', ')}</p></div>
 <button class="hot" id="eg">${T.go}</button><button id="es">이야기로 넘긴다<small>절반의 성공으로 남습니다</small></button>`);
 $('#eg').onclick=()=>{close();start(id)};$('#es').onclick=()=>{close();A.res(0);A.run()}}
/* 맡겼을 때나 시험할 때: 김구가 안전한 칸으로만 한 걸음씩 다가간다 */
function sim(id,o={}){build(id);for(let n=0;n<30;n++){const h=hero();let g=null;for(let k=0;k<3&&!g;k++){const P=paths(h);let b=null;for(const kk in P){const p=P[kk];if(!p.n||p.red)continue;const[x,y]=kk.split(',').map(Number),d=ch(x,y)=='E'?-99:(7-x)+y;if(!b||d<b[0])b=[d,x,y]}if(b){tapQ(h,b[1],b[2],P)}g=1}const r0=result();if(r0!=null)return{r:r0,al:W.al,t:W.t};endTurnQ();const r=result();if(r!=null)return{r,al:W.al,t:W.t}}return{r:-1}}
function tapQ(u,x,y,P){const r=route(P,x,y),S=seenSet();for(const[a,b]of r){u.x=a;u.y=b;u.ap--;if(watched(a,b,S)){caught(u,'');break}if(ch(a,b)=='E')break}}
function endTurnQ(){const a0=W.al;W.al=Math.min(MAXA,W.al+1);enemyTurn();stage(a0);checkAll('');W.u.forEach(u=>{u.ap=u.mx;u.ride=0});W.t++}
return{intro,start,sim,get W(){return W},_:{paths,seenSet,tap,useI,endTurn,result,build}}};
