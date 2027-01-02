/* 역사몬 시제품 엔진
   위치 정보: 휴대폰 안에서만 쓰고 저장·전송하지 않는다(이 파일에는 외부로 보내는 요청이 없다). */
(function(){
'use strict';
var R0 = YM.R, KEY = 'ysm-v1', VER = 1;
var STG = ['미발견','만남','이해','공감','동행','계승'];
var PL = {}, PE = {}, AR = {}, MI = {};
YM.PL.forEach(function(p){PL[p.id]=p;});
YM.PE.forEach(function(p){PE[p.id]=p;});
YM.AR.forEach(function(a){AR[a.id]=a;});
YM.MI.forEach(function(m){MI[m.id]=m;});
function byPlace(pl){for(var i=0;i<YM.PE.length;i++)if(YM.PE[i].pl===pl)return YM.PE[i];return null;}

/* ---------- 저장 ---------- */
function fresh(){return {v:VER, mode:null, en:R0.enStart, at:null, V:{}, P:{}, A:{}, M:{}, T:{}, road:{}, end:0, gk:'', log:[]};}
function migrate(s){
  var f = fresh();
  if(!s || typeof s!=='object' || Array.isArray(s)) s=f;
  if(!s.P||typeof s.P!=='object') s.P={}; if(!s.A||typeof s.A!=='object') s.A={};
  for(var k in f) if(!(k in s)) s[k]=f[k];
  YM.PE.forEach(function(p){ s.P[p.id]=pfill(s.P[p.id]); });
  YM.AR.forEach(function(a){ s.A[a.id]=afill(s.A[a.id]); });
  if(typeof s.en!=='number'||isNaN(s.en)) s.en=R0.enStart;
  s.en=Math.max(0,Math.min(R0.enMax,s.en));
  s.v=VER; return s;
}
function pfill(o){o=o||{};var d={st:0,cl:0,x:[],obs:'',note:'',pick:-1,inh:''};for(var k in d)if(!(k in o))o[k]=d[k];return o;}
function afill(o){o=o||{};var d={mk:0,card:0,done:0};for(var k in d)if(!(k in o))o[k]=d[k];return o;}
var S;
try{ S = migrate(JSON.parse(localStorage.getItem(KEY)||'null')); }catch(e){ S = migrate(null); }
function save(){ try{ localStorage.setItem(KEY, JSON.stringify(S)); }catch(e){} }

/* 실행 중에만 쓰는 값(저장 안 함). R.pos = 현재 위치, 기기 메모리에만 있음 */
var R = {pos:null, geo:'off', watch:null, near:null, sel:null, view:'map', fold:false, vb:null, follow:true, lastArr:null, tlOrd:{}, cardSel:{}};

/* ---------- 도우미 ---------- */
function $(id){return document.getElementById(id);}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function tag(g){return '<span class="tag g'+esc(g)+'">'+esc(g)+'</span>';}
function srcLine(src){
  if(!src) return '';
  var out = String(src).split(' · ').map(function(s){
    var i=s.indexOf(':'); if(i<0) return YM.SRC[s]||s;
    var k=s.slice(0,i), t=s.slice(i+1); return (YM.SRC[k]||k)+' 「'+t+'」';
  }).join(' · ');
  return '<div class="src">실제 역사 출처 · '+esc(out)+'</div>';
}
function stars(n){return '★★★'.slice(0,n)+'☆☆☆'.slice(0,3-n);}
function stgBar(st){var h='<div class="stg" aria-label="인연 '+st+'단계">';for(var i=1;i<=5;i++)h+='<i class="'+(i<=st?'on':'')+'"></i>';return h+'</div>';}
function hav(a,b,c,d){var r=6371000,t=Math.PI/180,x=(c-a)*t,y=(d-b)*t,q=Math.sin(x/2)*Math.sin(x/2)+Math.cos(a*t)*Math.cos(c*t)*Math.sin(y/2)*Math.sin(y/2);return 2*r*Math.asin(Math.min(1,Math.sqrt(q)));}
function brg(a,b,c,d){var t=Math.PI/180,y=Math.sin((d-b)*t)*Math.cos(c*t),x=Math.cos(a*t)*Math.sin(c*t)-Math.sin(a*t)*Math.cos(c*t)*Math.cos((d-b)*t);var g=(Math.atan2(y,x)/t+360)%360;return ['북','북동','동','남동','남','남서','서','북서'][Math.round(g/45)%8];}
function km(m){return m<1000?Math.round(m)+'m':(m/1000).toFixed(1)+'km';}
function isNight(){var h=new Date().getHours();return h>=R0.nightFrom||h<R0.nightTo;}
function toast(t){var el=$('toast');el.innerHTML=t;el.hidden=false;clearTimeout(toast.k);toast.k=setTimeout(function(){el.hidden=true;},3800);}
function en(d){S.en=Math.max(0,Math.min(R0.enMax,S.en+d));}
function costTxt(c,gain){return '<span class="cost">⚡'+(c?'−'+c:'0')+' → '+gain+'</span>';}
function lastWarn(c){return (c>0 && S.en-c===0)?' <b style="color:#ffb36b">· 마지막 ⚡예요</b>':'';}
function plName(id){var p=PL[id];return p?p.n:'';}
function pName(id){var p=PE[id], s=S.P[id];return (s&&s.st>0)?p.n:'???';}
function counts(){
  var met=0,ret=0,ev=0;YM.PE.forEach(function(p){if(S.P[p.id].st>0)met++;});
  YM.AR.forEach(function(a){if(S.A[a.id].done)ret++;});YM.MI.forEach(function(m){if(S.M[m.id])ev++;});
  return {met:met,ret:ret,ev:ev};
}
function hashSort(arr,seed){return arr.slice().sort(function(a,b){return hs(a+seed)-hs(b+seed);});}
function hs(t){var h=7;for(var i=0;i<t.length;i++)h=(h*31+t.charCodeAt(i))|0;return h;}
function logv(t){S.log.push(t);if(S.log.length>60)S.log.shift();}

/* ---------- 지금 있는 곳 ---------- */
function atPlace(){
  if(S.mode==='class') return S.at;
  if(S.mode==='field') return (R.near && !isNight())?R.near:null;
  return null;
}
function canAct(pl){return pl==='lab' || atPlace()===pl;}

/* ---------- 목표 ---------- */
function nextGoal(){
  if(!S.mode) return {k:'mode', t:'탐험 방식을 골라요', pl:null};
  var i,p,s;
  for(i=0;i<YM.PE.length;i++){p=YM.PE[i];s=S.P[p.id];
    if(s.st===1) return {k:'u'+p.id, t:p.n+' 이해하기: 도감에서 핵심 고민을 내 말로 적기', pl:null, pe:p.id};
    if(s.st===2) return {k:'e'+p.id, t:p.n+'의 고민 앞에 서 보기(공감): 도감에서 선택하기', pl:null, pe:p.id};
    if(s.st===3) return {k:'l'+p.id, t:p.n+'과 동행: '+plName(p.leg)+'에 가기', pl:p.leg, pe:p.id};
    if(s.st===4) return {k:'i'+p.id, t:p.n+'의 가치 계승: 도감에서 오늘의 나에게 적용하기', pl:null, pe:p.id};
  }
  for(i=0;i<YM.AR.length;i++){var a=YM.AR[i],sa=S.A[a.id],kp=S.P[a.key];
    if(sa.done) continue;
    if(kp.st>=2 && !sa.mk) return {k:'am'+a.id, t:a.n+' 제작 배경 단서: '+plName(a.make.pl)+'에 가기', pl:a.make.pl};
    if(sa.mk && !sa.card) return {k:'ac'+a.id, t:a.n+' 반출 경위 맞추기: 기록실에서 사료 카드 맞추기', pl:'lab'};
    if(sa.card) return {k:'ad'+a.id, t:a.n+' 귀환 스토리 열기: 기록실', pl:'lab'};
  }
  var m3=MI.m3; if(!S.M.m3 && S.P.ygs.st&&S.P.wsc.st&&S.P.ajh.st && !S.V.ph) return {k:'m3', t:'관계 미션 「'+m3.n+'」: 평택호 관광단지에 가기', pl:'ph'};
  var cand=YM.PE.filter(function(p){return S.P[p.id].st===0;});
  if(cand.length){
    var pick=cand[0];
    if(S.mode==='field' && R.pos){var best=1e12;cand.forEach(function(p){var q=PL[p.pl],d=hav(R.pos.lat,R.pos.lng,q.lat,q.lng);if(d<best){best=d;pick=p;}});}
    else { cand.sort(function(a,b){return a.rar-b.rar;}); pick=cand[0]; }
    return {k:'f'+pick.id, t:'??? 의 흔적 찾기: '+plName(pick.pl)+'에 가서 흔적 살피기', pl:pick.pl};
  }
  for(i=0;i<YM.AR.length;i++) if(!S.A[YM.AR[i].id].done) return {k:'ax', t:'남은 유산: 열쇠 인물과 이해 단계 맺기', pl:null};
  return {k:'all', t:'시제품의 모든 목표 달성! 이어서 자유롭게 둘러봐요', pl:null, done:1};
}
function goalCheck(){
  var g=nextGoal();
  if(S.gk && S.gk!==g.k && S.gk!=='mode'){ flashGoal=1; }
  S.gk=g.k; return g;
}
var flashGoal=0;

/* ---------- 행동 ---------- */
var ACT = {
  goClass:function(pl){ if(S.mode!=='class')return; S.at=pl; arrive(pl); R.sel=pl; },
  arriveField:function(pl){ if(S.mode!=='field'||R.near!==pl)return; arrive(pl); R.sel=pl; },
  clue:function(id){ var s=S.P[id],p=PE[id]; if(!canAct(p.pl)||s.st>0||s.cl>=3||S.en<R0.clueCost) return;
    en(-R0.clueCost); s.cl++; logv(p.id+' 단서 '+s.cl); },
  guess:function(id,name){ var s=S.P[id],p=PE[id]; if(!canAct(p.pl)||s.st>0||s.cl<2||S.en<R0.guessCost) return;
    en(-R0.guessCost);
    if(name===p.n){ s.st=1; if(p.road) S.road[p.id]=1; logv(p.id+' 만남'); R.meet=p.id; missions(); }
    else { if(s.x.indexOf(name)<0) s.x.push(name); R.wrong=name; } },
  understand:function(id,txt){ var s=S.P[id]; if(s.st!==1||String(txt).trim().length<R0.minNote) return; s.note=String(txt).trim().slice(0,300); s.st=2; missions(); },
  empath:function(id,i){ var s=S.P[id],p=PE[id]; if(s.st!==2||S.en<R0.dilCost||!p.dil.o[i]) return; en(-R0.dilCost); s.pick=i; s.st=3; missions(); },
  leg:function(id){ var s=S.P[id],p=PE[id]; if(s.st!==3||atPlace()!==p.leg) return; s.st=4; missions(); },
  inherit:function(id,txt){ var s=S.P[id]; if(s.st!==4||String(txt).trim().length<R0.minNote) return; s.inh=String(txt).trim().slice(0,300); s.st=5; en(R0.inhGain); missions(); },
  obs:function(id,txt){ S.P[id].obs=String(txt).slice(0,300); },
  make:function(aid){ var a=AR[aid],sa=S.A[aid]; if(sa.mk||S.P[a.key].st<2||!canAct(a.make.pl)) return; sa.mk=1; },
  card:function(aid,pick){ var a=AR[aid],sa=S.A[aid]; if(!sa.mk||sa.card) return false;
    var ok = pick.now==='now' && pick.how==='how' && pick.ret==='ret';
    if(ok){ sa.card=1; en(R0.cardGain); } return ok; },
  ret:function(aid){ var sa=S.A[aid]; if(!sa.card||sa.done) return; sa.done=1; },
  tl:function(tid,order){ if(S.T[tid]) return false; var t=null;YM.TL.forEach(function(x){if(x.id===tid)t=x;}); if(!t) return false;
    var ok=true; for(var i=1;i<order.length;i++) if(t.ev[order[i]][1]<t.ev[order[i-1]][1]) ok=false;
    if(ok){ S.T[tid]=1; en(R0.tlGain); } return ok; },
  rest:function(){ if(S.en<R0.dilCost) en(R0.restGain); }
};
function arrive(pl){
  if(PL[pl].indoor) return;
  if(!S.V[pl]){ S.V[pl]=1; en(R0.visitGain); toast('📍 '+esc(plName(pl))+' 첫 방문 · ⚡+'+R0.visitGain); }
  missions();
}
function missions(){
  YM.MI.forEach(function(m){ if(S.M[m.id]) return;
    var ok=m.need.every(function(n){return S.P[n[0]].st>=n[1];}) && (!m.pl || S.V[m.pl]);
    if(ok){ S.M[m.id]=1; R.evNew=m.id; }
  });
  if(!S.end && YM.MI.every(function(m){return S.M[m.id];})) R.ending=1;
}
function doAct(name){var a=[].slice.call(arguments,1);var r=ACT[name].apply(null,a);save();render();return r;}

/* ---------- 지도 ---------- */
var LAT0=37.0, K=1000, CS=Math.cos(LAT0*Math.PI/180);
function px(lat,lng){return {x:(lng-126.9)*CS*K, y:(LAT0-lat)*K+400};}
var PTS = YM.PL.filter(function(p){return !p.indoor;});
function fitAll(){var xs=[],ys=[];PTS.forEach(function(p){var q=px(p.lat,p.lng);xs.push(q.x);ys.push(q.y);});
  var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys);
  return {cx:(x0+x1)/2, cy:(y0+y1)/2, w:Math.max(x1-x0,y1-y0)*1.25};}
function focus(){
  var g=nextGoal(), pts=[];
  if(S.mode==='field' && R.pos) pts.push(px(R.pos.lat,R.pos.lng));
  var t=g.pl&&PL[g.pl]&&!PL[g.pl].indoor?PL[g.pl]:(R.sel&&PL[R.sel]&&!PL[R.sel].indoor?PL[R.sel]:null);
  if(t) pts.push(px(t.lat,t.lng));
  if(!pts.length){R.vb=fitAll();return;}
  if(pts.length===1){R.vb={cx:pts[0].x,cy:pts[0].y,w:S.mode==='field'?8:30};return;}
  var dx=Math.abs(pts[0].x-pts[1].x),dy=Math.abs(pts[0].y-pts[1].y);
  R.vb={cx:(pts[0].x+pts[1].x)/2, cy:(pts[0].y+pts[1].y)/2, w:Math.max(8,Math.max(dx,dy)*1.6)};
}
function drawMap(){
  var svg=$('map'); if(!R.vb) focus();
  var box=$('mapbox'), W=box.clientWidth||360, H=box.clientHeight||300, asp=H/W;
  var vb=R.vb, w=vb.w, h=w*asp; if(h<vb.w*0.6){h=vb.w*0.6;}
  var u=w/360; /* 화면 1px당 지도 단위 */
  var g=nextGoal(), here=atPlace();
  var out='<rect x="'+(vb.cx-w)+'" y="'+(vb.cy-h)+'" width="'+(w*2)+'" height="'+(h*2)+'" fill="#1f3b3f"/>';
  /* 격자 5km */
  for(var gx=Math.floor((vb.cx-w)/5)*5;gx<vb.cx+w;gx+=5) out+='<line x1="'+gx+'" y1="'+(vb.cy-h)+'" x2="'+gx+'" y2="'+(vb.cy+h)+'" stroke="#2b4d52" stroke-width="'+u+'"/>';
  for(var gy=Math.floor((vb.cy-h)/5)*5;gy<vb.cy+h;gy+=5) out+='<line x1="'+(vb.cx-w)+'" y1="'+gy+'" x2="'+(vb.cx+w)+'" y2="'+gy+'" stroke="#2b4d52" stroke-width="'+u+'"/>';
  PTS.forEach(function(p){
    var q=px(p.lat,p.lng), pe=byPlace(p.id), met=pe&&S.P[pe.id].st>0, tg=g.pl===p.id, sel=R.sel===p.id;
    var col = met?'#f2c86b':(S.V[p.id]?'#8fd19e':'#cfd8d6');
    if(tg) out+='<circle class="pulse" cx="'+q.x+'" cy="'+q.y+'" r="'+(18*u)+'" fill="none" stroke="#e0653f" stroke-width="'+(4*u)+'"/>';
    out+='<g class="mk" data-pl="'+p.id+'" tabindex="0" role="button" aria-label="'+esc(p.n)+'"><circle cx="'+q.x+'" cy="'+q.y+'" r="'+(22*u)+'" fill="transparent"/><circle cx="'+q.x+'" cy="'+q.y+'" r="'+((sel||here===p.id?11:8)*u)+'" fill="'+col+'" stroke="#0d1616" stroke-width="'+(3*u)+'"/></g>';
    out+='<text x="'+(q.x+p.lx*u)+'" y="'+(q.y+p.ly*u)+'" font-size="'+(14*u)+'" style="stroke-width:'+(4*u)+'px">'+esc(p.n)+'</text>';
  });
  if(S.mode==='field'&&R.pos){var m=px(R.pos.lat,R.pos.lng);
    out+='<circle cx="'+m.x+'" cy="'+m.y+'" r="'+Math.max(6*u,R.pos.acc/1000)+'" fill="#4aa3ff33" stroke="none"/><circle cx="'+m.x+'" cy="'+m.y+'" r="'+(7*u)+'" fill="#4aa3ff" stroke="#fff" stroke-width="'+(3*u)+'"/><text x="'+m.x+'" y="'+(m.y-12*u)+'" font-size="'+(13*u)+'" style="stroke-width:'+(4*u)+'px">나</text>';}
  svg.setAttribute('viewBox',(vb.cx-w/2)+' '+(vb.cy-h/2)+' '+w+' '+h);
  svg.innerHTML=out;
  [].forEach.call(svg.querySelectorAll('.mk'),function(el){
    el.onclick=function(){R.sel=el.getAttribute('data-pl');R.fold=false;render();};
    el.onkeydown=function(e){if(e.key==='Enter')el.onclick();};
  });
}

/* ---------- 장소 패널 ---------- */
function placePanel(){
  var id=R.sel || (nextGoal().pl) || atPlace();
  if(!id || !PL[id]) return '<div class="card"><h3>지도에서 장소를 눌러 보세요</h3><p class="s">노란 점은 인연을 맺은 인물의 장소, 초록 점은 가 본 곳, 빨간 고리는 다음 목표예요.</p></div>';
  if(id==='lab') return '<div class="card"><h3>우리 학교 기록실</h3><p>사료 카드 맞추기와 연표 추리는 아래 「기록실」 탭에서 해요.</p><button type="button" data-nav="lab">기록실 열기</button></div>';
  var p=PL[id], h='', here=atPlace()===id, pe=byPlace(id);
  h+='<div class="card on"><h2>'+esc(p.n)+'</h2><p class="s">'+esc(p.a)+(S.V[id]?' · ✓ 가 본 곳':'')+'</p>';
  if(S.mode==='field'){
    if(R.pos){var d=hav(R.pos.lat,R.pos.lng,p.lat,p.lng);h+='<p>'+(here?'<b class="gd" style="color:var(--ok)">지금 이곳에 있어요</b>':'목표까지 약 '+km(d)+' · '+brg(R.pos.lat,R.pos.lng,p.lat,p.lng)+'쪽')+'</p>';}
    else h+='<p class="s">위치를 기다리는 중이에요.</p>';
    if(!here) h+='<p class="s">가까이 가면 진동과 알림으로 알려 줄게요. 걷는 동안에는 화면을 내려 두세요.</p>';
    h+='<a href="https://map.kakao.com/link/to/'+encodeURIComponent(p.n)+','+p.lat+','+p.lng+'" target="_blank" rel="noopener">길 찾기(카카오맵 새 창)</a>';
  } else if(S.mode==='class'){
    if(!here) h+='<button type="button" class="hot" data-go="'+id+'">교실 탐험으로 이곳에 가기'+costTxt(0,S.V[id]?'이미 가 본 곳':'첫 방문 ⚡+'+R0.visitGain)+'</button>';
    else h+='<p><b style="color:var(--ok)">교실 탐험으로 이곳에 와 있어요</b></p>';
  }
  h+='<p class="s">⚠ 안전: '+esc(p.safe)+'</p>'+srcLine(p.src)+'</div>';
  if(!here){
    if(pe&&S.P[pe.id].st>0) h+='<div class="card ok"><p>이곳에서 만난 인물: <b>'+esc(pe.n)+'</b> · 인연 '+S.P[pe.id].st+'단계</p><button type="button" data-pe="'+pe.id+'">도감에서 보기</button></div>';
    else if(pe) h+='<div class="card"><p>이곳 어딘가에 <b>누군가의 흔적</b>이 있어요. 도착해야 살필 수 있어요.</p><p class="s">발견 난이도 '+stars(pe.rar)+' (거리·탐구 조건 기준이에요. 인물의 가치와 관계없어요)</p></div>';
    return h;
  }
  if(pe) h+=findBlock(pe);
  YM.PE.forEach(function(q){ if(q.leg===id && S.P[q.id].st===3) h+='<div class="card on"><h3>'+esc(q.n)+'과 동행</h3><p>'+esc(q.legT)+'</p><button type="button" class="gold" data-leg="'+q.id+'">동행 기록 남기기'+costTxt(0,'인연 4단계(동행)')+'</button></div>'; });
  YM.AR.forEach(function(a){ if(a.make.pl!==id) return; var sa=S.A[a.id], kp=S.P[a.key];
    if(sa.mk) h+='<div class="card ok"><p>✓ '+esc(a.n)+' 제작 배경 단서를 얻었어요.</p></div>';
    else if(kp.st>=2) h+='<div class="card on"><h3>떠나간 유산의 단서</h3><p>'+esc(a.n)+'과 이어진 흔적이 이곳에 있어요.</p><button type="button" class="gold" data-make="'+a.id+'">제작 배경 단서 얻기'+costTxt(0,'유물 단서 1/3 · 다음은 기록실')+'</button></div>';
    else h+='<div class="card lock"><p>이곳에 떠나간 유산 하나의 흔적이 있어요. 열쇠 인물 <b>'+esc(pName(a.key))+'</b>과 「이해」 단계가 되면 열려요.</p></div>';
  });
  return h;
}
function findBlock(pe){
  var s=S.P[pe.id], h='<div class="card on">';
  if(s.st>0){
    h+='<h3>'+esc(pe.n)+' ('+esc(pe.y)+')</h3>'+stgBar(s.st)+'<p>'+tag('회상')+tag('가상')+'“'+esc(pe.meet)+'”</p>';
    if(R.meet===pe.id) h+='<p style="color:var(--ok)"><b>목표 달성! 인연 1단계 「만남」</b></p>';
    if(pe.road) h+='<p class="s">🔗 「독립운동가의 길」 연결이 열렸어요: <a href="../road/">독립운동가의 길에서 이어 보기</a></p>';
    h+='<button type="button" data-pe="'+pe.id+'">인연 이어 가기(도감)</button></div>';
    return h;
  }
  h+='<h3>누군가의 흔적 ('+s.cl+'/3)</h3><p class="s">발견 난이도 '+stars(pe.rar)+' · 거리·탐구 조건 기준</p>';
  for(var i=0;i<s.cl;i++) h+='<p>'+tag(pe.cl[i].g)+esc(pe.cl[i].t)+'</p>';
  if(s.cl<3) h+='<button type="button" data-clue="'+pe.id+'"'+(S.en<R0.clueCost?' disabled':'')+'>흔적 살피기'+costTxt(R0.clueCost,'단서 +1 (남은 단서 '+(3-s.cl)+')')+lastWarn(R0.clueCost)+'</button>';
  if(s.cl>=1) h+='<p><b>현장 관찰</b> '+esc(pe.obs)+'</p><textarea rows="2" data-obs="'+pe.id+'" placeholder="본 것을 적어 두면 나의 박물관에 남아요">'+esc(s.obs)+'</textarea>';
  if(s.cl>=2){
    var c=hashSort([pe.n].concat(pe.dc),pe.id).filter(function(n){return s.x.indexOf(n)<0;});
    h+='<p><b>추리</b> 단서를 모아 보니, 이 흔적의 주인은 누구일까요?</p><div class="row">';
    c.forEach(function(n){h+='<button type="button" data-guess="'+pe.id+'" data-n="'+esc(n)+'"'+(S.en<R0.guessCost?' disabled':'')+'>'+esc(n)+costTxt(R0.guessCost,'맞으면 만남, 틀리면 후보 하나 지워짐')+'</button>';});
    h+='</div>';
    if(R.wrong && s.x.indexOf(R.wrong)>=0) h+='<p class="s">'+esc(R.wrong)+'의 흔적은 아니었어요. 단서를 다시 읽어 봐요.</p>';
  } else h+='<p class="s">단서가 2개 모이면 추리할 수 있어요.</p>';
  if(S.en<1) h+='<p class="s" style="color:var(--warn)">⚡이 없어요. 새 장소 방문, 기록실의 연표 추리·사료 카드·「기록 정리하기」로 채울 수 있어요.</p>';
  return h+'</div>';
}

/* ---------- 도감 ---------- */
function dexView(){
  var h='<h2>인연 도감</h2><p class="s">인연 5단계: 만남 → 이해 → 공감 → 동행 → 계승. 진화 대신 이해가 깊어져요.</p>';
  if(R.pe) return personView(R.pe);
  h+='<div class="grid2">';
  YM.PE.forEach(function(p){var s=S.P[p.id];
    h+='<button type="button" class="mini'+(s.st?'':' lock')+'" data-pe="'+p.id+'" style="text-align:left"><b>'+(s.st?esc(p.n):'???')+(s.st===5?' ✓':'')+'</b>'+stgBar(s.st)+'<span>'+STG[s.st]+' · '+esc(plName(p.pl))+'</span><span>발견 난이도 '+stars(p.rar)+'</span></button>';});
  h+='</div><h3>인물 관계 미션</h3>';
  YM.MI.forEach(function(m){
    var prog=m.need.map(function(n){return pName(n[0])+' '+(S.P[n[0]].st>=n[1]?'✓':'('+STG[n[1]]+' 필요)');}).join(' · ');
    h+='<div class="card'+(S.M[m.id]?' ok':'')+'"><b>'+(S.M[m.id]?'✓ ':'')+esc(m.n)+'</b><p class="s">'+esc(m.goal)+(m.pl?(S.V[m.pl]?' ✓':''):'')+'</p><p class="s">'+esc(prog)+'</p>'+(S.M[m.id]?'<p>사건 해금: <b>'+esc(m.ev.n)+'</b> ('+esc(m.ev.d)+')</p>':'')+'</div>';});
  h+=relMap();
  return h;
}
function relMap(){
  /* 인물 관계 그림: 미션과 동행으로 이어진 선 */
  var pos={}, n=YM.PE.length, h='<h3>인물 관계도</h3><svg viewBox="0 0 360 300" style="width:100%;max-width:420px;background:#0f1818;border-radius:10px">';
  YM.PE.forEach(function(p,i){var a=i/n*Math.PI*2-Math.PI/2;pos[p.id]={x:180+125*Math.cos(a),y:150+115*Math.sin(a)};});
  var seen={};
  YM.MI.forEach(function(m){for(var i=0;i<m.need.length;i++)for(var j=i+1;j<m.need.length;j++){var a=m.need[i][0],b=m.need[j][0],on=S.P[a].st&&S.P[b].st;
    h+='<line x1="'+pos[a].x+'" y1="'+pos[a].y+'" x2="'+pos[b].x+'" y2="'+pos[b].y+'" stroke="'+(S.M[m.id]?'#f2c86b':(on?'#8fd19e':'#2b4d52'))+'" stroke-width="3"/>';}});
  YM.PE.forEach(function(p){var q=pos[p.id],s=S.P[p.id];
    h+='<circle cx="'+q.x+'" cy="'+q.y+'" r="9" fill="'+(s.st?'#f2c86b':'#4f6e6a')+'"/><text x="'+q.x+'" y="'+(q.y+24)+'" font-size="13" fill="#fff" text-anchor="middle">'+esc(s.st?p.n:'???')+'</text>';});
  return h+'</svg><p class="s">금색 선: 사건이 해금된 인연 · 초록 선: 두 사람을 모두 만남</p>';
}
function personView(id){
  var p=PE[id], s=S.P[id], h='<button type="button" data-pe="">← 도감 목록</button>';
  if(!s.st) return h+'<div class="card"><h2>???</h2><p>'+esc(plName(p.pl))+'에 가서 흔적을 살피면 만날 수 있어요.</p><p class="s">발견 난이도 '+stars(p.rar)+'</p></div>';
  h+='<div class="card on"><h2>'+esc(p.n)+' <small>'+esc(p.y)+' · '+esc(YM.ERA[p.era])+'</small></h2>'+stgBar(s.st)+'<p>인연 '+s.st+'단계 「'+STG[s.st]+'」</p>';
  p.bio.forEach(function(b){h+='<p>'+tag(b.g)+esc(b.t)+'</p>';});
  h+=srcLine(p.src)+'</div>';
  /* 2 이해 */
  if(s.st===1){
    h+='<div class="card on"><h3>다음: 이해</h3><p>이 사람이 가장 오래 붙들었던 고민은 무엇이었을까요? 내 말로 한 줄 적어 보세요('+R0.minNote+'자 이상).</p><textarea rows="3" id="tx-u"></textarea><button type="button" class="gold" data-und="'+id+'">이해 기록하기'+costTxt(0,'인연 2단계, 핵심 고민 공개')+'</button></div>';
  } else h+='<div class="card ok"><h3>✓ 이해 · 핵심 고민</h3><p><b>'+esc(p.wr)+'</b></p><p class="s">내가 적은 말: '+esc(s.note)+'</p></div>';
  /* 3 공감 */
  if(s.st===2){
    h+='<div class="card on"><h3>다음: 공감 — 고민 앞에 서 보기</h3><p>'+esc(p.dil.q)+'</p><p class="s">정답은 하나가 아니에요. 고른 뒤 근거와 결과를 함께 봐요.</p>';
    p.dil.o.forEach(function(o,i){h+='<button type="button" data-emp="'+id+'" data-i="'+i+'"'+(S.en<R0.dilCost?' disabled':'')+'>'+esc(o.t)+'<small>근거: '+esc(o.why)+'</small>'+costTxt(R0.dilCost,'인연 3단계, 결과 공개')+lastWarn(R0.dilCost)+'</button>';});
    if(S.en<R0.dilCost) h+='<p class="s" style="color:var(--warn)">⚡이 '+R0.dilCost+' 필요해요. 기록실에서 채울 수 있어요. <button type="button" data-nav="lab">기록실로</button></p>';
    h+='</div>';
  } else if(s.st>2){
    h+='<div class="card ok"><h3>✓ 공감 · 나의 선택</h3>';
    p.dil.o.forEach(function(o,i){h+='<p>'+(i===s.pick?'👉 ':'')+'<b>'+esc(o.t)+'</b> — '+tag(o.g)+esc(o.res)+(i===p.dil.real?' <small>(실제에 가까운 선택)</small>':'')+'</p>';});
    h+='<p class="s">내가 고른 근거: '+esc(p.dil.o[s.pick]?p.dil.o[s.pick].why:'')+'. 실제와 달라도 괜찮아요. 근거와 결과를 비교해 보는 것이 목표예요.</p></div>';
  }
  /* 4 동행 */
  if(s.st===3){
    var here=atPlace()===p.leg;
    h+='<div class="card on"><h3>다음: 동행</h3><p>'+esc(p.legT)+'</p>'+(here?'<button type="button" class="gold" data-leg="'+id+'">동행 기록 남기기'+costTxt(0,'인연 4단계')+'</button>':'<button type="button" data-sel="'+p.leg+'">지도에서 '+esc(plName(p.leg))+' 보기</button>')+'</div>';
  } else if(s.st>3) h+='<div class="card ok"><p>✓ 동행 · '+esc(plName(p.leg))+'에 함께 갔어요</p></div>';
  /* 5 계승 */
  if(s.st===4){
    h+='<div class="card on"><h3>다음: 계승 — 오늘의 나에게</h3><p>'+esc(p.inh)+'</p><textarea rows="3" id="tx-i"></textarea><button type="button" class="gold" data-inh="'+id+'">계승 기록하기'+costTxt(0,'인연 5단계, ⚡+'+R0.inhGain+', 나의 박물관에 전시')+'</button></div>';
  } else if(s.st===5) h+='<div class="card ok"><h3>✓ 계승</h3><p>'+esc(s.inh)+'</p></div>';
  if(p.road) h+='<div class="card"><p>🔗 「독립운동가의 길」 연결이 열렸어요. <a href="../road/">이어 보기</a></p></div>';
  return h;
}

/* ---------- 기록실 ---------- */
function labView(){
  var h='<h2>우리 학교 기록실</h2><p class="s">어디서나 열 수 있는 실내 탐구실이에요. 떠나간 유산의 경위를 사료 카드로 맞추고, 연표를 추리해요.</p>';
  h+='<h3>떠나간 유산 귀환</h3>';
  YM.AR.forEach(function(a){var sa=S.A[a.id],kp=S.P[a.key];
    var step=sa.done?3:sa.card?2:sa.mk?1:0;
    h+='<div class="card'+(sa.done?' ok':'')+'"><b>'+(sa.done?'✓ ':'')+esc(a.n)+'</b><p class="s">귀환 단계 '+step+'/3 · 열쇠 인물 '+esc(pName(a.key))+(kp.st>=2?' ✓':' (이해 단계 필요)')+' · 제작 단서 '+(sa.mk?'✓':esc(plName(a.make.pl))+'에서')+'</p>';
    if(sa.mk && !sa.card){
      var cards=hashSort(['now','how','ret','x'],a.id), sel=R.cardSel[a.id]||{};
      h+='<p>'+tag(a.kg)+esc(a.make.t)+'</p><p><b>사료 카드 맞추기</b> 세 칸에 맞는 카드를 골라요. 한 장은 흔한 오해예요.</p>';
      [['now','지금 있는 곳'],['how','떠나게 된 경위'],['ret','돌아왔나?']].forEach(function(sl){
        h+='<label class="s">'+sl[1]+'<select data-cs="'+a.id+'" data-slot="'+sl[0]+'"><option value="">고르기</option>';
        cards.forEach(function(c){h+='<option value="'+c+'"'+(sel[sl[0]]===c?' selected':'')+'>'+esc(a.cards[c])+'</option>';});
        h+='</select></label>';});
      h+='<button type="button" class="gold" data-card="'+a.id+'">사료 카드 확인'+costTxt(0,'맞으면 ⚡+'+R0.cardGain+', 귀환 단계 2/3')+'</button>';
      if(R.cardBad===a.id) h+='<p class="s" style="color:var(--warn)">맞지 않는 칸이 있어요. 해외에 있다고 모두 약탈은 아니에요. 경위를 다시 따져 봐요.</p>';
    } else if(sa.card && !sa.done){
      h+='<button type="button" class="hot" data-ret="'+a.id+'">귀환 스토리 열기'+costTxt(0,'귀환 단계 3/3, 나의 박물관에 전시')+'</button>';
    } else if(sa.done){
      h+=artFacts(a);
    } else if(!sa.mk) h+='<p class="s">먼저 열쇠 인물과 「이해」 단계가 되고, 제작 배경 단서를 얻어요.</p>';
    h+='</div>';});
  h+='<h3>연표 추리</h3>';
  YM.TL.forEach(function(t){
    if(S.T[t.id]){h+='<div class="card ok"><b>✓ '+esc(t.n)+'</b>'+t.ev.map(function(e){return '<p class="s">'+e[1]+' '+esc(e[0])+'</p>';}).join('')+'</div>';return;}
    var ord=R.tlOrd[t.id]||(R.tlOrd[t.id]=hashSort([0,1,2,3],t.id+'o'));
    h+='<div class="card"><b>'+esc(t.n)+'</b><p class="s">먼저 일어난 일이 위로 오게 옮겨 보세요.</p>';
    ord.forEach(function(ei,k){h+='<div class="ord"><span>'+esc(t.ev[ei][0])+'</span><button type="button" data-tu="'+t.id+'" data-k="'+k+'" aria-label="위로"'+(k===0?' disabled':'')+'>▲</button><button type="button" data-td="'+t.id+'" data-k="'+k+'" aria-label="아래로"'+(k===3?' disabled':'')+'>▼</button></div>';});
    h+='<button type="button" class="gold" data-tl="'+t.id+'">순서 확인'+costTxt(0,'맞으면 ⚡+'+R0.tlGain)+'</button>'+(R.tlBad===t.id?'<p class="s" style="color:var(--warn)">순서가 조금 달라요. 해를 떠올려 다시 옮겨 봐요.</p>':'')+'</div>';});
  h+='<div class="card"><b>기록 정리하기</b><p class="s">⚡이 '+R0.dilCost+'보다 적을 때만 쓸 수 있어요. 막히지 않게 돕는 칸이에요.</p><button type="button" data-rest="1"'+(S.en>=R0.dilCost?' disabled':'')+'>오늘 기록 정리'+costTxt(0,'⚡+'+R0.restGain)+'</button></div>';
  return h;
}
function artFacts(a){
  return '<p><b>귀환 스토리</b> · 반출 성격: '+esc(a.kind)+'</p><p>'+tag('사실')+'<b>지금 있는 곳</b> '+esc(a.now)+'</p><p>'+tag('사실')+'<b>떠난 경위</b> '+esc(a.how)+'</p><p>'+tag('사실')+'<b>반환 현황</b> '+esc(a.ret)+'</p><p>'+tag('가상')+esc(a.vr)+'</p>'+srcLine(a.src);
}

/* ---------- 나의 박물관 ---------- */
function musView(){
  var f=R.mf||'era', h='<h2>나의 역사박물관</h2><p class="s">만난 인물, 귀환 스토리를 연 유산, 해금한 사건, 나의 계승 문장이 전시돼요.</p><div class="row"><button type="button" data-mf="era"'+(f==='era'?' class="gold"':'')+'>시대별 전시</button><button type="button" data-mf="th"'+(f==='th'?' class="gold"':'')+'>주제별 전시</button></div>';
  var groups = f==='era' ? Object.keys(YM.ERA).map(function(k){return {n:YM.ERA[k], pe:YM.PE.filter(function(p){return p.era==k;}), ar:YM.AR.filter(function(a){return a.era==k;})};})
    : YM.TH.map(function(t){return {n:t, pe:YM.PE.filter(function(p){return p.th.indexOf(t)>=0;}), ar:YM.AR.filter(function(a){return a.th===t;})};});
  var any=0;
  groups.forEach(function(g){
    var pe=g.pe.filter(function(p){return S.P[p.id].st>0;}), ar=g.ar.filter(function(a){return S.A[a.id].done;});
    h+='<div class="card"><h3>'+esc(g.n)+' 전시실 <small>인물 '+pe.length+'/'+g.pe.length+' · 유산 '+ar.length+'/'+g.ar.length+'</small></h3>';
    if(!pe.length&&!ar.length) h+='<p class="s">아직 비어 있어요.</p>';
    pe.forEach(function(p){any=1;var s=S.P[p.id];h+='<div class="mini"><b>'+esc(p.n)+(s.st===5?' ✓':'')+'</b>'+stgBar(s.st)+'<span>'+esc(p.wr)+'</span>'+(s.inh?'<span>나의 계승: '+esc(s.inh)+'</span>':'')+(s.obs?'<span>현장 관찰: '+esc(s.obs)+'</span>':'')+'</div>';});
    ar.forEach(function(a){any=1;h+='<div class="mini"><b>🏺 '+esc(a.n)+' ✓</b><span>'+esc(a.kind)+'</span><span>'+tag('가상')+esc(a.vr)+'</span></div>';});
    h+='</div>';});
  h+='<h3>해금한 사건</h3>';
  YM.MI.forEach(function(m){ if(S.M[m.id]) h+='<div class="card ok"><b>'+esc(m.ev.n)+' ('+esc(m.ev.d)+')</b><p>'+tag(m.ev.g)+esc(m.ev.t)+'</p>'+srcLine(m.ev.src)+'</div>'; else h+='<div class="card lock"><p>관계 미션 「'+esc(m.n)+'」을 마치면 열려요.</p></div>';});
  return h;
}

/* ---------- 도움말 ---------- */
function helpView(){
  var r=R0;
  return '<h2>도움말</h2>'+
  '<div class="card"><h3>핵심 철학: 발견 · 인연 · 계승</h3><p>인물을 잡지 않고 만나서 인연을 맺어요. 떠나간 유산은 가지는 게 아니라 돌아온 길을 밝혀요.</p></div>'+
  '<div class="card"><h3>한 바퀴 흐름</h3><p>① 장소에 도착 → 흔적 살피기(⚡−'+r.clueCost+', 단서 최대 3개) → 단서 2개부터 추리(⚡−'+r.guessCost+', 틀리면 후보 하나가 지워짐) → 만남</p><p>② 이해: 핵심 고민을 내 말로 적기('+r.minNote+'자 이상, ⚡0)</p><p>③ 공감: 고민 앞에서 하나 고르기(⚡−'+r.dilCost+'). 정답은 없고 근거와 결과를 봐요</p><p>④ 동행: 이어진 장소에 가기(⚡0)</p><p>⑤ 계승: 오늘의 나에게 적용해 적기(⚡0)</p></div>'+
  '<div class="card"><h3>⚡ 탐구 에너지</h3><p>처음 '+r.enStart+', 최대 '+r.enMax+'. 새 장소 첫 방문 ⚡+'+r.visitGain+', 연표 추리 성공 ⚡+'+r.tlGain+', 사료 카드 성공 ⚡+'+r.cardGain+', 계승 기록 ⚡+'+r.inhGain+', ⚡이 '+r.dilCost+'보다 적으면 기록실 「기록 정리」 ⚡+'+r.restGain+'.</p></div>'+
  '<div class="card"><h3>떠나간 유산 귀환(3단계)</h3><p>열쇠 인물과 「이해」 단계 → 관련 장소에서 제작 배경 단서 → 기록실에서 사료 카드(지금 있는 곳·떠난 경위·반환 현황) 맞추기 → 귀환 스토리. 해외에 있는 유산이 모두 약탈된 것은 아니에요. 유산마다 경위가 달라요. 게임 속 귀환 전시는 '+tag('가상')+'이에요.</p></div>'+
  '<div class="card"><h3>꼬리표</h3><p>'+tag('사실')+'기록으로 확인된 내용 '+tag('추정')+'구전·의견이 갈리는 내용 '+tag('가상')+'게임 속 상상 '+tag('회상')+'인물이 지난 일을 떠올리는 말(대사는 게임이 지은 말이에요)</p></div>'+
  '<div class="card"><h3>발견 난이도 ★</h3><p>인물의 가치가 아니라 거리와 탐구 조건이에요. ★ 평택 시내, ★★ 평택 바닷가 쪽, ★★★ 수원·아산·안성·천안.</p></div>'+
  '<div class="card"><h3>안전과 위치 정보</h3><p>현장 탐험은 '+r.nightTo+'시~'+r.nightFrom+'시에만 인물이 나타나요. 걷는 동안에는 화면을 내려 두세요. 도착하면 진동과 알림으로 알려 줘요. 차도·사유지·울타리 안에는 들어가지 마세요.</p><p>위치는 이 휴대폰 안에서만 쓰고 저장하거나 어디로 보내지 않아요. 다른 사람은 내 위치를 볼 수 없어요. 「길 찾기」를 누를 때만 카카오맵이 새 창으로 열려요.</p><p>위치 권한을 허용하지 않았거나 이동이 어려우면 「교실 탐험」으로 지도에서 장소를 골라 갈 수 있어요. 진행은 두 방식이 함께 써요.</p></div>'+
  '<div class="card"><h3>저장</h3><p>이 기기의 브라우저에 자동 저장돼요(위치는 저장 안 함). <button type="button" data-reset="1">처음부터 다시(저장 지우기)</button></p></div>';
}

/* ---------- 위치 ---------- */
function startField(){
  stopField();
  if(!navigator.geolocation){R.geo='unsupported';render();return;}
  R.geo='wait';
  R.watch=navigator.geolocation.watchPosition(onPos,onPosErr,{enableHighAccuracy:true,maximumAge:10000,timeout:20000});
}
function stopField(){ if(R.watch!=null&&navigator.geolocation){navigator.geolocation.clearWatch(R.watch);} R.watch=null; R.pos=null; R.near=null; }
function onPos(p){
  R.geo='on';
  R.pos={lat:p.coords.latitude,lng:p.coords.longitude,acc:p.coords.accuracy||50,spd:p.coords.speed||0};
  var best=null,bd=1e12;
  PTS.forEach(function(q){var d=hav(R.pos.lat,R.pos.lng,q.lat,q.lng),lim=q.r+Math.min(R.pos.acc,100);if(d<=lim&&d<bd){bd=d;best=q.id;}});
  var prev=R.near; R.near=best;
  if(best && best!==prev && !isNight()){
    if(navigator.vibrate) try{navigator.vibrate([200,100,200]);}catch(e){}
    toast('📍 '+esc(plName(best))+' 근처에 도착했어요. 안전한 곳에 멈춘 뒤 화면을 보세요.');
    ACT.arriveField(best); save();
  }
  if(R.follow) focus();
  render();
}
function onPosErr(e){ R.geo = e&&e.code===1?'denied':'unavail'; render(); }
function warnLine(){
  if(S.mode!=='field') return '';
  if(R.geo==='denied') return '위치 권한이 꺼져 있어요. 휴대폰 설정에서 허용하거나, 위 「교실」 단추로 교실 탐험을 쓰세요.';
  if(R.geo==='unsupported') return '이 기기에서는 위치를 쓸 수 없어요. 교실 탐험을 써 주세요.';
  if(R.geo==='unavail') return '위치를 찾지 못했어요. 하늘이 보이는 곳에서 잠시 기다리거나 교실 탐험을 써 주세요.';
  if(R.geo==='wait') return '위치를 찾는 중이에요…';
  if(isNight()) return '밤('+R0.nightFrom+'시~'+R0.nightTo+'시)에는 현장에서 인물이 나타나지 않아요. 교실 탐험은 쓸 수 있어요.';
  if(R.pos&&R.pos.spd>1) return '걷는 중이에요. 도착하면 진동으로 알려 줄게요. 화면은 내려 두세요.';
  if(R.pos&&R.pos.acc>200) return '위치가 정확하지 않아요(±'+Math.round(R.pos.acc)+'m). 도착 판정이 늦을 수 있어요.';
  return '';
}

/* ---------- 화면 ---------- */
function render(){
  var c=counts(), g=goalCheck();
  $('res').innerHTML='<span>⚡ <b>'+S.en+'</b>/'+R0.enMax+'</span><span>인연 <b>'+c.met+'</b>/10</span><span>귀환 <b>'+c.ret+'</b>/5</span><span>사건 <b>'+c.ev+'</b>/3</span>';
  $('modeb').textContent=S.mode==='field'?'현장 탐험 · 교실로 바꾸기':S.mode==='class'?'교실 탐험 · 현장으로 바꾸기':'방식 고르기';
  var gb=$('goal'); gb.className=(flashGoal||g.done)?'done':'';
  gb.innerHTML=(flashGoal?'<b>✓ 목표 달성!</b> 다음 ':'')+'<b>목표</b>'+esc(g.t);
  flashGoal=0;
  var w=warnLine(); $('warn').hidden=!w; $('warn').textContent=w;
  var isMap=R.view==='map';
  $('mapbox').hidden=!isMap; $('pwrap').hidden=!isMap; $('view').hidden=isMap;
  [].forEach.call(document.querySelectorAll('#nav button'),function(b){b.className=b.getAttribute('data-v')===R.view?'on':'';});
  if(isMap){ drawMap(); $('panel').hidden=R.fold; $('ptog').textContent=R.fold?'패널 펼치기 ▲':'패널 접기 ▼'; $('panel').innerHTML=placePanel(); }
  else $('view').innerHTML = R.view==='dex'?dexView():R.view==='mus'?musView():R.view==='lab'?labView():helpView();
  if(R.ending){R.ending=0;S.end=1;save();showEnd();}
  else if(R.evNew){var m=MI[R.evNew];R.evNew=0;modal('<h2>관계 미션 완료 · 목표 달성</h2><p>「'+esc(m.n)+'」</p><div class="card ok"><b>사건 해금: '+esc(m.ev.n)+' ('+esc(m.ev.d)+')</b><p>'+tag(m.ev.g)+esc(m.ev.t)+'</p>'+srcLine(m.ev.src)+'</div><button type="button" class="gold" data-close="1">박물관에 전시하고 계속하기</button>');}
  R.meet=null;
}
function showEnd(){
  var c=counts();
  modal('<h2>첫 탐사 완주 · 목표 달성</h2><p>관계 미션 세 개를 모두 마쳤어요. 지금까지 인연 '+c.met+'/10, 귀환 '+c.ret+'/5, 사건 '+c.ev+'/3.</p><p>결말 뒤에도 그대로 이어서 할 수 있어요. 남은 인연 단계와 유산 귀환이 목표 막대에 계속 나와요. 끝낸 것에는 ✓가 붙어 있어요.</p><button type="button" class="gold" data-close="1">이어하기</button><button type="button" data-close="1" data-nav="mus">나의 박물관 보기</button>');
}
function modal(h){$('mbody').innerHTML=h;$('modal').hidden=false;}

function intro(){
  var has=!!S.mode, el=$('intro');
  el.innerHTML='<h1>역사몬</h1><p class="lead">현실에 이미 있지만 잊고 사는 역사를 발견하는 야외 탐사<br><b>발견 · 인연 · 계승</b></p>'+
  '<div class="card"><p>평택과 가까운 장소 15곳에 인물 10명의 흔적이 있어요. 도착하면 단서를 살피고 추리해서 인물을 만나요. 만난 인물과 인연을 5단계로 깊게 하고, 바다 건너 떠나간 유산 5점이 어떻게 떠났고 돌아왔는지(혹은 아직인지) 밝혀요.</p></div>'+
  (has?'<button type="button" class="gold" data-start="cont">이어하기<small>'+(S.mode==='field'?'현장 탐험':'교실 탐험')+'</small></button>':'')+
  '<button type="button" class="hot" data-start="field">현장 탐험 시작<small>휴대폰 위치로 장소에 가면 인물이 나타나요</small></button>'+
  '<button type="button" data-start="class">교실 탐험 시작<small>위치 없이 지도에서 장소를 골라 가요</small></button>'+
  '<div class="card"><p class="s">⚠ 걷는 동안 화면을 보지 마세요. 차도·사유지·위험한 곳에는 가지 마세요. 밤('+R0.nightFrom+'시~'+R0.nightTo+'시)에는 현장에 인물이 나타나지 않아요.</p><p class="s">🔒 위치는 이 휴대폰 안에서만 쓰고 저장하거나 보내지 않아요. 다른 사람에게 보이지 않아요.</p><p class="s">[시제품] 인물의 대사와 게임 속 귀환은 '+tag('가상')+'이고, 사실 설명에는 출처를 붙였어요.</p></div>';
  el.hidden=false;
}
function start(m){
  if(m!=='cont') S.mode=m;
  $('intro').hidden=true;
  if(S.mode==='field') startField(); else stopField();
  R.vb=null; save(); render();
}

/* ---------- 입력 ---------- */
document.addEventListener('click',function(e){
  var b=e.target.closest('button,[data-close]'); if(!b) return;
  var d=b.dataset;
  if(d.start){start(d.start);return;}
  if(d.close){$('modal').hidden=true; if(d.nav){R.view=d.nav;render();} return;}
  if(b.parentNode&&b.parentNode.id==='nav'){R.view=d.v;R.pe=null;render();return;}
  if(d.nav){R.view=d.nav;render();return;}
  if(b.id==='modeb'){ if(!S.mode){intro();return;} S.mode=S.mode==='field'?'class':'field'; if(S.mode==='field'){S.at=null;startField();}else stopField(); R.vb=null; save(); render(); return;}
  if(b.id==='goal'){ var g=nextGoal(); if(g.k==='mode'){intro();return;} if(g.pe&&!g.pl){R.view='dex';R.pe=g.pe;} else if(g.pl==='lab'){R.view='lab';} else if(g.pl){R.view='map';R.sel=g.pl;R.fold=false;R.vb=null;} render(); return;}
  if(b.id==='zin'){R.follow=false;R.vb.w=Math.max(2,R.vb.w/1.6);render();return;}
  if(b.id==='zout'){R.follow=false;R.vb.w=Math.min(200,R.vb.w*1.6);render();return;}
  if(b.id==='zfit'){R.follow=true;R.vb=null;focus();render();return;}
  if(b.id==='ptog'){R.fold=!R.fold;render();return;}
  if(d.go){doAct('goClass',d.go);R.vb=null;focus();render();return;}
  if(d.clue){doAct('clue',d.clue);return;}
  if(d.guess){doAct('guess',d.guess,d.n);return;}
  if(d.pe!==undefined){R.view='dex';R.pe=d.pe||null;render();return;}
  if(d.sel){R.view='map';R.sel=d.sel;R.vb=null;R.fold=false;render();return;}
  if(d.und){var t=$('tx-u').value; if(t.trim().length<R0.minNote){toast(R0.minNote+'자 이상 적어 주세요.');return;} doAct('understand',d.und,t);return;}
  if(d.emp){doAct('empath',d.emp,+d.i);return;}
  if(d.leg){doAct('leg',d.leg);return;}
  if(d.inh){var t2=$('tx-i').value; if(t2.trim().length<R0.minNote){toast(R0.minNote+'자 이상 적어 주세요.');return;} doAct('inherit',d.inh,t2);return;}
  if(d.make){doAct('make',d.make);toast('유물 단서를 얻었어요. 기록실에서 이어 가요.');return;}
  if(d.card){var ok=ACT.card(d.card,R.cardSel[d.card]||{});R.cardBad=ok?null:d.card;save();render();if(ok)toast('사료 카드가 맞았어요 · ⚡+'+R0.cardGain);return;}
  if(d.ret){doAct('ret',d.ret);toast('귀환 스토리를 열었어요 · 나의 박물관에 전시');return;}
  if(d.tu||d.td){var id=d.tu||d.td,k=+d.k,o=R.tlOrd[id],j=d.tu?k-1:k+1;var x=o[k];o[k]=o[j];o[j]=x;render();return;}
  if(d.tl){var ok2=ACT.tl(d.tl,R.tlOrd[d.tl]);R.tlBad=ok2?null:d.tl;save();render();if(ok2)toast('연표 추리 성공 · ⚡+'+R0.tlGain);return;}
  if(d.rest){doAct('rest');return;}
  if(d.mf){R.mf=d.mf;render();return;}
  if(d.reset){ if(confirmReset()){ localStorage.removeItem(KEY); S=migrate(null); stopField(); R.view='map'; intro(); render(); } return;}
});
function confirmReset(){ return window.YM_TEST ? true : window.confirm('저장한 진행을 모두 지울까요?'); }
document.addEventListener('change',function(e){
  var t=e.target, d=t.dataset;
  if(d.obs){ACT.obs(d.obs,t.value);save();}
  if(d.cs){(R.cardSel[d.cs]=R.cardSel[d.cs]||{})[d.slot]=t.value;}
});
window.addEventListener('resize',function(){ if(R.view==='map') drawMap(); });

/* 시험용 손잡이(화면과 같은 함수를 씀) */
window.YM_GAME={S:function(){return S;},R:R,ACT:ACT,doAct:doAct,render:render,nextGoal:nextGoal,onPos:onPos,onPosErr:onPosErr,start:start,counts:counts,hav:hav};
intro(); render();
})();
