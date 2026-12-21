/* 노트북 ON — 교원용 노트북 지급·반납 관리 · 화면 동작 (3판: 기기 흐름·수령 서명·현장 키오스크)
   데이터는 교육정보부 구글 시트(Apps Script 웹 앱)에 있어요. 관리자 비밀번호는 이 파일에 없어요. */
{
const API=window.LAPTOP_API||"https://script.google.com/macros/s/AKfycbyuZe-POfh3jxaOx4UhwDtleHX5FKKivoHuvNdzPiH0d5H8ROeMVrXLoLlgEmNc0UB_/exec";
const D=window.Docs,esc=D.esc,ITEMS=D.ITEMS;
const $=id=>document.getElementById(id);
const pad2=n=>String(n).padStart(2,"0");
const today=()=>{const d=new Date();return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate())};
const nowStamp=()=>{const d=new Date();return today()+" "+pad2(d.getHours())+":"+pad2(d.getMinutes())};
const schoolYear=v=>{const m=/^(\d{4})-(\d{2})/.exec(v||"");if(!m)return "";return String(+m[2]<3?+m[1]-1:+m[1])};
const norm=s=>String(s||"").replace(/\s+/g,"");
const WD="일월화수목금토";
const ST={out:"미반납",in:"반납",skip:"제외",wait:"반납 승인 대기"};
const V7=()=>S.v>=7;
const AFTER=["지급 중","보관 중","재지급 가능","수리 필요","불용 예정"];
function mk(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function pd(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||"");return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function fmtDay(v){const d=pd(v);return d?(d.getMonth()+1)+"/"+d.getDate()+"("+WD[d.getDay()]+")":""}
function note(t){$("save").textContent=t}
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",DBL={"ㄲ":"ㄱ","ㄸ":"ㄷ","ㅃ":"ㅂ","ㅆ":"ㅅ","ㅉ":"ㅈ"};
const chos=s=>[...String(s||"")].map(ch=>{const c=ch.charCodeAt(0);return c>=0xAC00&&c<=0xD7A3?CHO[Math.floor((c-0xAC00)/588)]:ch}).join("");
function initial(n){const c=String(n||"").trim().charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3){const k=CHO[Math.floor((c-0xAC00)/588)];return DBL[k]||k}return "기타"}
const ls={get(k,d=""){try{return localStorage.getItem(k)??d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};

const S={admin:false,pw:"",v:0,rows:new Map(),ledger:[],issues:[],returns:[],cfg:{from:"2027-01-04",to:"2027-02-22",weekend:false},
  flow:[],codes:[],sessions:[],newcomers:[],sum:null,stage:"",fq:"",logs:new Map(),loaded:false,f:"all",sq:"",dept:"",open:new Set(),calMonth:"",calDay:"",calFold:false,kiosk:false,cho:"",pick:null,view:"return",sel:new Set(),selInit:false,pv:null};

async function api(body){const r=await fetch(API,{method:"POST",body:JSON.stringify(body)});if(!r.ok)throw new Error("http "+r.status);return r.json()}
const adm=b=>api({...b,pw:S.pw});
const ERR={use_reject:"수령 서명이 승인 대기 중이에요. 기기 흐름에서 반려해 주세요.",use_approve:"반납 완료는 ‘반납 승인’ 버튼으로 해 주세요.",bad_time:"시각은 09:30처럼 적어 주세요.",bad_value:"고를 수 없는 값이에요.",bad_date:"날짜를 다시 확인해 주세요.",name_mismatch:"이름이 명단과 달라요. 다시 확인해 주세요.",not_found:"명단에서 찾지 못했어요.",no_sig:"서명을 해 주세요.",checks:"확인 사항을 모두 체크해 주세요.",
  skipped:"반납 대상에서 제외된 선생님이에요. 교육정보부에 문의해 주세요.",not_admin:"관리자 인증이 끝났어요. 다시 들어와 주세요.",teacher_has_active:"이미 지급 중인 기록이 있어요. 먼저 반납을 받아 주세요.",
  device_in_use:"이 노트북은 다른 선생님에게 지급 중이에요.",bad_code:"확인코드가 맞지 않아요. 숫자 6자리를 다시 확인해 주세요.",code_expired:"확인코드 시간(20분)이 지났어요. 교육정보부에서 새 코드를 받아 주세요.",
  code_locked:"확인코드를 여러 번 틀려서 10분 동안 잠겼어요. 교육정보부에 문의해 주세요.",no_assign:"아직 배정된 노트북이 없어요. 교육정보부에 문의해 주세요.",already_signed:"이미 수령 서명을 보냈어요. 교육정보부 최종 승인을 기다려 주세요.",
  not_ready:"아직 지급 가능 단계가 아니에요. 점검을 먼저 해 주세요.",already_assigned:"이 선생님에게는 이미 다른 노트북이 배정돼 있어요.",not_returned_yet:"쓰던 노트북을 아직 반납하지 않았어요.",
  device_not_ready:"이 노트북은 점검이 끝나지 않았어요. 기기 흐름에서 점검부터 해 주세요.",device_assigned:"이 노트북은 다른 선생님에게 배정돼 있어요.",bad_stage:"지금 단계에서는 할 수 없어요. 새로 불러와 주세요.",bad_name:"이름을 두 글자 이상 적어 주세요.",not_received:"‘노트북 받았어요’를 체크해 주세요.",too_many:"확인을 기다리는 등록이 많아요. 교육정보부에 말씀해 주세요.",no_device:"그 선생님이 쓰고 있는 노트북을 찾지 못했어요. 기기 체크로 골라 주세요.",same_person:"같은 선생님이에요. 다른 선생님을 골라 주세요.",bad_mode:"이관 또는 기기 체크를 골라 주세요.",unknown_action:"아직 준비 중이에요. 교육정보부에 말씀해 주세요.",not_assigned:"배정된 선생님이 없어요.",no_laptop:"지급 물품에 노트북을 체크해 주세요.",no_record:"아직 확인증으로 남은 기록이 없어요.",server:"구글 시트에서 오류가 났어요. 잠시 뒤 다시 해 주세요."};
const errMsg=x=>(x&&ERR[x.error])||(x&&x.error==="device_in_use"&&x.detail?`이 노트북은 ${x.detail} 선생님에게 지급 중이에요.`:"")||"저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요.";

/* ---------- 데이터 도우미 ---------- */
const sorted=()=>[...S.rows.values()].sort((a,b)=>(a.no||9999)-(b.no||9999)||String(a.name).localeCompare(String(b.name),"ko"));
const issuesOf=id=>S.issues.filter(x=>x.tid===id);
const returnsOf=id=>S.returns.filter(x=>x.tid===id&&x.state!=="반려");
const allReturnsOf=id=>S.returns.filter(x=>x.tid===id);
const activeIssue=id=>{const a=S.issues.filter(x=>x.tid===id&&x.state==="지급 중");return a[a.length-1]||null};
const ledgerOf=id=>S.ledger.find(x=>x.holder_id===id)||null;
function devOf(r){const a=activeIssue(r.id);if(a)return [a.model,a.asset_no&&"관리번호 "+a.asset_no,a.ip&&"IP "+a.ip].filter(Boolean).join(" · ");return r.device||""}
function splitDevice(device){const s=String(device||"");const m=/IP\s*(\d+)/.exec(s);return {model:s.split("·")[0].trim(),ip:m?m[1]:""}}
function wishOk(v){const d=pd(v);if(!d)return false;if(v<S.cfg.from||v>S.cfg.to)return false;return S.cfg.weekend||(d.getDay()%6!==0)}

/* ---------- 화면 이동 ---------- */
const VIEWS=["home","return","receive","flow","issue","status","print","admin"];
function route(){
  if(location.hash==="#new"){location.replace("#receive");return}
  const v=VIEWS.includes(location.hash.slice(1))?location.hash.slice(1):"home";
  S.view=v;
  for(const x of VIEWS)$("v-"+x).hidden=x!==v;
  for(const a of document.querySelectorAll(".menu a"))a.toggleAttribute("aria-current",a.dataset.v===v),a.dataset.v===v&&a.setAttribute("aria-current","page");
  if(v==="print")renderWho();
  if(v==="home")loadSum();
  if(v==="flow")renderFlow();
  if(v==="return"&&S.homeCert){S.homeCert=false;$("q").focus()}
}
addEventListener("hashchange",route);

/* ---------- 서명 칸 ---------- */
function makePad(canvas,onInk){
  let ctx=null,inked=false,drawing=false,last=null;
  const pt=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  function reset(){const r=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
    ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);ctx.lineWidth=2.6;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#111";inked=false;onInk()}
  canvas.addEventListener("pointerdown",e=>{if(!ctx)return;drawing=true;canvas.setPointerCapture(e.pointerId);last=pt(e);ctx.beginPath();ctx.arc(last[0],last[1],1.2,0,6.3);ctx.fillStyle="#111";ctx.fill()});
  canvas.addEventListener("pointermove",e=>{if(!drawing)return;const p=pt(e);ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();last=p;if(!inked){inked=true;onInk()}});
  const end=()=>{drawing=false};canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
  function data(){const w=360,h=Math.round(360*canvas.height/canvas.width)||120,c=document.createElement("canvas");c.width=w;c.height=h;
    const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(canvas,0,0,w,h);return c.toDataURL("image/png")}
  return {reset,inked:()=>inked,data};
}

/* ---------- 관리자 ---------- */
function setAdmin(on,pw){
  S.admin=on;S.pw=on?pw:"";
  try{on?sessionStorage.setItem("laptopPw",pw):sessionStorage.removeItem("laptopPw")}catch{}
  document.body.classList.toggle("adm",on);
  $("mAdmin").textContent=on?"⚙️ 관리자 모드 (켜짐)":"⚙️ 관리자 모드";
  if(!on){S.rows.clear();S.ledger=[];S.issues=[];S.returns=[];S.flow=[];S.codes=[];S.sessions=[];S.newcomers=[];S.logs.clear();S.loaded=false;S.open.clear();S.sel.clear();S.selInit=false;
    for(const p of ["pList","wPanel","pCsv","pAdd"])$(p).hidden=true;if(S.kiosk)setKiosk(false);relist();$("iForm").hidden=true;}
  else load();
  renderPick();renderSum();nwWarn();
}
$("aForm").onsubmit=async e=>{
  e.preventDefault();const pw=$("aPw").value.trim();if(!pw)return;$("aMsg").textContent="확인하는 중…";
  let x;try{x=await api({action:"login",pw})}catch{$("aMsg").textContent="연결하지 못했어요. 다시 해 주세요.";return}
  if(x&&x.ok){$("aPw").value="";$("aMsg").textContent="";setAdmin(true,pw);note("관리자 모드예요.");}
  else{$("aMsg").textContent=S.v<2?"구글 시트 연결 코드(Apps Script)를 2판으로 바꿔야 해요.":"비밀번호가 맞지 않아요.";$("aPw").select()}
};
$("aOff").onclick=()=>{setAdmin(false);note("관리자 모드를 껐어요.");location.hash="#return"};

let loadSeq=0,pending=0;
async function load(){
  if(!S.admin)return;const my=++loadSeq;
  try{
    const x=await adm({action:"list"});
    if(my!==loadSeq)return;
    if(!x||!x.ok){if(x&&x.error==="not_admin"){setAdmin(false);note("관리자 비밀번호가 바뀌었어요. 다시 들어와 주세요.")}return}
    S.cfg=x.cfg||S.cfg;S.ledger=x.ledger||[];S.issues=x.issues||[];S.returns=x.returns||[];
    S.flow=x.flow||[];S.codes=x.codes||[];S.sessions=x.sessions||[];S.newcomers=x.newcomers||[];if(x.sum)S.sum=x.sum;if(S.stage&&!S.flow.some(f=>f.stage===S.stage))S.stage="";
    const seen=new Set();
    for(const d of x.rows||[]){seen.add(d.id);S.rows.set(d.id,{...d})}
    for(const id of [...S.rows.keys()])if(!seen.has(id))S.rows.delete(id);
    S.loaded=true;if(!S.selInit){S.sel=new Set(sorted().filter(r=>r.status!=="skip").map(r=>r.id));S.selInit=true}
    if(!pending)note(`명단 ${S.rows.size}명 · 지급 기록 ${S.issues.length}건 · 반납 기록 ${S.returns.length}건을 불러왔어요.`);
    renderAll();
  }catch{note("구글 시트에서 불러오지 못했어요. 잠시 뒤 [새로 불러오기]를 눌러 주세요.")}
}
function renderAll(){renderNew();renderFlow();renderSum();relist();renderStats();renderCal();renderKiosk();renderWho();renderAdmInfo();renderPick();if(!$("wPanel").hidden){fillRange();renderWish()}refreshNotice()}
setInterval(()=>{if(S.admin&&!document.hidden&&!document.querySelector("dialog[open]")&&!pending&&S.view!=="issue")load();else if(!S.admin&&S.view==="home"&&!document.hidden)loadSum()},45000);
function renderAdmInfo(){
  const ul=$("admInfo");ul.replaceChildren();
  for(const t of [S.v>=7?"구글 시트 서버 코드: 최신(7판) — 반납 승인, 기록 수정·삭제를 쓸 수 있어요.":"구글 시트 서버 코드: 7판 배포 전 (반납 승인과 기록 수정·삭제를 쓰려면 Code_7판.gs 배포)",`명단 ${S.rows.size}명, 노트북 관리대장 ${S.ledger.length}대, 지급 기록 ${S.issues.length}건, 반납 기록 ${S.returns.length}건`,
    "구글 시트의 ‘노트북대장’ 탭에 물품관리번호와 모델명을 채워 두면 지급 화면에 자동으로 들어가요.","고친 내용은 ‘수정이력’ 탭에 이전 값과 함께 남아요."])ul.append(mk("li",null,t));
}

/* ---------- 📥 반납: 이름 찾기 ---------- */
let findT=0,findSeq=0;
$("q").oninput=()=>{clearTimeout(findT);findT=setTimeout(findNames,S.admin?0:300)};
$("q").onkeydown=e=>{if(e.key!=="Enter")return;const bs=$("sug").querySelectorAll("button");if(bs.length===1){e.preventDefault();bs[0].click()}};
async function findNames(){
  const q=norm($("q").value).toLowerCase(),box=$("sug");
  if(q.length<(S.admin?1:2)){box.replaceChildren();if(q.length===1)box.append(mk("span","hint","두 글자 이상 입력해 주세요."));return}
  let rows;
  if(S.admin){rows=sorted().filter(r=>r.status!=="skip"&&(norm(r.name).includes(q)||chos(norm(r.name)).includes(q)||norm(r.dept).toLowerCase().includes(q))).slice(0,12)}
  else{const my=++findSeq;box.replaceChildren(mk("span","hint","찾는 중…"));
    try{const x=await api({action:"find",q});if(my!==findSeq)return;if(!x.ok){box.replaceChildren(mk("span","hint",S.v<2?"아직 새 시스템 준비 중이에요. 교육정보부에 문의해 주세요.":"찾지 못했어요."));return}
      rows=x.rows||[];if(x.cfg)S.cfg=x.cfg}catch{box.replaceChildren(mk("span","hint","연결하지 못했어요. 인터넷 연결을 확인해 주세요."));return}}
  box.replaceChildren();
  if(!rows.length){box.append(mk("span","hint","찾는 이름이 없어요. 철자를 확인해 주세요."));return}
  for(const r of rows){const b=mk("button");b.type="button";b.append(mk("span",null,r.name),mk("span","sd",r.dept||""));
    b.setAttribute("aria-pressed",String(S.pick?.id===r.id));b.onclick=()=>{S.pick={id:r.id,name:r.name,dept:r.dept,wish:r.wish||""};renderPick();findNames()};box.append(b)}
}
function renderPick(){
  const p=S.pick,box=$("pick");box.hidden=!p;if(!p)return;
  const r=S.admin?S.rows.get(p.id):null;if(r)Object.assign(p,{name:r.name,dept:r.dept,wish:r.wish||""});
  $("pName").textContent=p.name;$("pDept").textContent=p.dept||"";
  $("pState").textContent=r?(r.status==="in"?`반납 완료 ${fmtDay(r.date)}`:r.status==="wait"?`반납 승인 대기 ${fmtDay(r.date)}`:r.status==="skip"?"제외":"미반납"):"";
  const closed=!!(r&&r.status!=="out");$("chap1").hidden=$("chap2").hidden=closed;if(closed)return;
  const rsv=!!(p.wish&&wishOk(p.wish)),range=`${fmtDay(S.cfg.from)} ~ ${fmtDay(S.cfg.to)}${S.cfg.weekend?"":" 평일"}`;
  $("chap1").className="chap"+(rsv?" done":" now");$("chap2").className="chap"+(rsv||S.admin?" now":" lock");
  $("rvState").textContent=rsv?`예약 ${fmtDay(p.wish)}`:"";
  $("rvHelp").textContent=rsv?"다른 날로 바꾸려면 달력에서 다른 날을 누르세요.":p.wish?`예약한 ${fmtDay(p.wish)}은 지금 예약 기간 밖이에요. ${range} 중에서 다시 골라 주세요.`:`노트북을 가져올 날을 골라 주세요. ${range} 중에서 고를 수 있어요.`;
  renderRvCal(p);$("pWishClr").hidden=!p.wish;
  $("rtHelp").textContent=rsv?`예약한 날(${fmtDay(p.wish)})에 노트북과 충전기 등 받은 물품을 챙겨 교육정보부로 오세요. 그 자리에서 반납하기를 눌러 물품 확인·이름 입력·서명을 하면 돼요. 관리자가 확인하고 승인하면 반납이 끝나요.`
    :S.admin?"관리자 모드라 예약 없이도 반납을 받을 수 있어요.":"먼저 ① 반납 예약에서 날짜를 골라 주세요. 예약하면 반납하기가 열려요.";
  $("pReturn").disabled=!rsv&&!S.admin;
}
// 선생님용 예약 달력: 예약 기간이 걸친 달을 모두 보여 주고, 고를 수 있는 날만 눌러져요.
function renderRvCal(p){const box=$("rvCal");box.replaceChildren();const f=pd(S.cfg.from),t=pd(S.cfg.to);if(!f||!t)return;
  for(let m=new Date(f.getFullYear(),f.getMonth(),1);m<=t;m=new Date(m.getFullYear(),m.getMonth()+1,1)){
    const sec=mk("div","rvMonth");sec.append(mk("div","rvMo",`${m.getFullYear()}년 ${m.getMonth()+1}월`));const g=mk("div","grid7 rvGrid");
    "일월화수목금토".split("").forEach((w,i)=>g.append(mk("div","dow"+(i===0?" sun":""),w)));
    for(let i=0;i<m.getDay();i++)g.append(mk("div","rvDay out"));
    const days=new Date(m.getFullYear(),m.getMonth()+1,0).getDate();
    for(let d=1;d<=days;d++){const dt=new Date(m.getFullYear(),m.getMonth(),d),key=ymd(dt),ok=wishOk(key),on=key===p.wish;
      const b=mk("button","rvDay"+(ok?" ok":"")+(on?" on":"")+(dt.getDay()===0?" sun":""),String(d));b.type="button";b.disabled=!ok;
      b.setAttribute("aria-pressed",String(on));b.setAttribute("aria-label",`${m.getMonth()+1}월 ${d}일(${WD[dt.getDay()]})${ok?"":", 예약 안 받는 날"}${on?", 예약한 날":""}`);
      b.onclick=()=>{if(!on)saveWish(key)};g.append(b)}
    sec.append(g);box.append(sec)}}
async function saveWish(v){
  const p=S.pick;if(!p)return;
  if(v&&!wishOk(v)){$("pWishNote").textContent=`${fmtDay(S.cfg.from)} ~ ${fmtDay(S.cfg.to)}${S.cfg.weekend?"":" 평일"} 안에서 골라 주세요.`;return}
  if(!v&&!confirm("반납 예약을 취소할까요?"))return;
  $("pWishNote").textContent="저장하는 중…";
  try{const x=await api({action:"wish",id:p.id,wish:v});if(!x.ok)throw x;p.wish=v;const r=S.rows.get(p.id);if(r)r.wish=v;renderPick();$("pWishNote").textContent=v?"예약이 완료되었습니다: "+fmtDay(v):"반납 예약을 취소했어요.";if(S.admin){paint(p.id);renderCal()}if(v)showRv(p,v)}
  catch(e){$("pWishNote").textContent=errMsg(e)}
}
$("pWishClr").onclick=()=>saveWish("");
function showRv(p,v){const d=pd(v);$("rvName").textContent=`${p.name} 선생님`;$("rvDay").textContent=d?`반납 예약일 ${d.getFullYear()}년 ${d.getMonth()+1}월 ${d.getDate()}일(${WD[d.getDay()]})`:"";
  $("rvMsg").textContent="예약한 날 노트북과 충전기 등 받은 물품을 챙겨 교육정보부로 와 주세요. 그 자리에서 ② 반납하기를 누르면 돼요. 날짜를 바꾸려면 달력에서 다른 날을 누르세요.";
  const g=$("rvDlg");if(!g.open)g.showModal();$("rvClose").focus()}
$("rvClose").onclick=()=>$("rvDlg").close();
$("pReturn").onclick=()=>S.pick&&openReturn(S.pick);
$("pCert").onclick=()=>S.pick&&openCertDlg(S.pick);

/* ---------- 반납 창 ---------- */
const dlg=$("dlg");let cur=null,checkedName="";
const rPad=makePad($("pad"),()=>check());
$("padClear").onclick=()=>rPad.reset();
function cond(){const r=document.querySelector('input[name=cond]:checked');return r?r.value:""}
function openReturn(t){
  cur={...t,info:null,returned:false};checkedName="";
  $("dTitle").textContent=`${t.name} 선생님 노트북 반납`;
  for(const id of ["dName","dIssue","dNote","dErr"])$(id)[id==="dErr"?"textContent":"value"]="";
  $("cWipe").checked=false;$("cLogout").checked=false;for(const r of document.querySelectorAll('input[name=cond]'))r.checked=false;
  $("dRecv").value=ls.get("laptopReceiver");$("dAfter").value="보관 중";
  $("dSteps").hidden=true;$("dDone").hidden=true;$("dOk").hidden=true;
  if(!dlg.open)dlg.showModal();check();$("dName").focus();
}
async function verifyName(){
  const v=$("dName").value.trim();if(!cur||norm(v)!==norm(cur.name)||checkedName===norm(v))return;
  checkedName=norm(v);$("dNameMsg").className="hint";$("dNameMsg").textContent="지급 기록을 불러오는 중…";
  let x;try{x=await api({action:"status",id:cur.id,name:v})}catch{checkedName="";$("dNameMsg").className="no";$("dNameMsg").textContent="연결하지 못했어요. 다시 입력해 주세요.";return}
  if(!x.ok){checkedName="";$("dNameMsg").className="no";$("dNameMsg").textContent=errMsg(x);return}
  $("dNameMsg").className="ok";$("dNameMsg").textContent="이름이 확인됐어요.";
  if(x.skip){$("dDone").hidden=false;$("dDoneMsg").textContent=ERR.skipped;$("dDoneRc").hidden=true;return}
  if(x.pending){cur.returned=true;cur.rec=x.lastReturn;$("dDone").hidden=false;$("dDoneRc").hidden=!x.lastReturn;
    $("dDoneMsg").textContent=`반납 신청이 접수돼 교육정보부 관리자의 반납 승인을 기다리고 있어요.${x.lastReturn?` (${x.lastReturn.return_date} ${x.lastReturn.return_time})`:""}`;check();return}
  if(x.returned){cur.returned=true;cur.rec=x.lastReturn;$("dDone").hidden=false;$("dDoneRc").hidden=!x.lastReturn;
    $("dDoneMsg").textContent=`이미 반납이 끝났어요.${x.lastReturn?` (${x.lastReturn.return_date} ${x.lastReturn.return_time})`:""}`;check();return}
  cur.info=x.issue;
  const i=x.issue;
  $("dIssueInfo").textContent=`최초 지급일: ${i.issue_date?D.krDate(i.issue_date):"기록 없음 (이 시스템 이전 지급)"} · 기기: ${[i.model,i.asset_no&&"관리번호 "+i.asset_no,i.ip&&"IP "+i.ip].filter(Boolean).join(" · ")||"-"}`;
  const tb=$("dItems");tb.replaceChildren();
  for(const it of (i.items&&i.items.length?i.items:["노트북","충전기"])){
    const tr=mk("tr");const cb=mk("input");cb.type="checkbox";cb.checked=true;cb.dataset.item=it;cb.setAttribute("aria-label",it+" 반납");cb.onchange=check;
    const td=mk("td");td.append(cb);tr.append(mk("td",null,it+(it==="기타"&&i.items_etc?` (${i.items_etc})`:"")),mk("td",null,"✓"),td);tb.append(tr);
  }
  $("dSteps").hidden=false;$("dOk").hidden=false;rPad.reset();check();
}
function check(){
  if(!cur)return;
  const v=$("dName").value.trim();
  if(v&&norm(v)!==norm(cur.name)){$("dNameMsg").className="no";$("dNameMsg").textContent="명단의 이름과 달라요. 다시 확인해 주세요.";}
  else if(!v){$("dNameMsg").className="hint";$("dNameMsg").textContent="명단의 이름과 같으면 지급 기록을 불러와요."}
  $("padMsg").textContent=rPad.inked()?"서명했어요.":"손가락이나 마우스로 써 주세요.";
  $("dIssue").hidden=cond()!=="issue";
  const miss=[...document.querySelectorAll("#dItems input")].filter(c=>!c.checked).map(c=>c.dataset.item);
  $("dMiss").hidden=!miss.length;$("dMiss").textContent=miss.length?`누락된 부속품: ${miss.join(", ")} — 반납 확인증과 관리대장에 누락으로 남아요.`:"";
  if($("dSteps").hidden){$("dNeed").textContent=cur.returned?"":"남은 단계: 이름 입력";$("dNeed").className="hint";$("dOk").disabled=true;return}
  const need=[];
  if(!$("cWipe").checked||!$("cLogout").checked)need.push("점검 항목 체크");
  if(!cond())need.push("파손·고장 여부 선택");else if(cond()==="issue"&&!$("dIssue").value.trim())need.push("이상 내용 적기");
  if(!rPad.inked())need.push("서명");
  $("dNeed").textContent=need.length?"남은 단계: "+need.join(", "):"모두 됐어요. ‘반납 확인’을 눌러 주세요.";
  $("dNeed").className=need.length?"hint":"ok";$("dOk").disabled=need.length>0;
}
$("dName").oninput=()=>{check();verifyName()};
for(const el of document.querySelectorAll('#cWipe,#cLogout,input[name=cond]'))el.onchange=check;
$("dIssue").oninput=check;
$("dCancel").onclick=()=>dlg.close();
$("dDoneRc").onclick=()=>{if(cur&&cur.rec){dlg.close();showDone("return",cur.rec,true)}};
$("dForm").onsubmit=async e=>{
  e.preventDefault();check();if(!cur||$("dOk").disabled)return;
  const recv=$("dRecv").value.trim();ls.set("laptopReceiver",recv);
  const c=cond();
  const data={sig:rPad.data(),checks:{wiped:$("cWipe").checked,logout:$("cLogout").checked},
    returned_items:[...document.querySelectorAll("#dItems input")].filter(x=>x.checked).map(x=>x.dataset.item),
    damage:{condition:c,issue:c==="issue"?$("dIssue").value.trim():""},note:$("dNote").value.trim(),receiver:recv,after_status:$("dAfter").value};
  $("dOk").disabled=true;$("dErr").textContent="";pending++;note("저장하는 중…");
  try{const x=await api({action:"return",id:cur.id,name:$("dName").value.trim(),data});
    if(!x.ok)throw x;dlg.close();note(x.pending?`${cur.name} 선생님 노트북 반납 신청을 받았어요. 관리자 반납 승인 뒤 완료돼요.`:`${cur.name} 선생님 노트북이 반납되었습니다.`);
    showDone("return",x.rec,!!x.already);if(S.admin)load();if(S.pick&&S.pick.id===cur.id)renderPick();}
  catch(err){$("dErr").textContent=errMsg(err);$("dOk").disabled=false;note("저장하지 못했어요.")}
  finally{pending--}
};

/* ---------- 내 확인증 다시 보기 ---------- */
const cDlg=$("cDlg");let cTarget=null;
function openCertDlg(t){cTarget=t;$("cWho").textContent=`${t.name} 선생님 (${t.dept||""}) — 본인 확인을 위해 이름을 입력해 주세요.`;$("cName").value="";$("cErr").textContent="";cDlg.showModal();$("cName").focus()}
$("cCancel").onclick=()=>cDlg.close();
$("cForm").onsubmit=async e=>{
  e.preventDefault();if(!cTarget)return;
  const kind=document.querySelector('input[name=ckind]:checked').value;
  $("cErr").textContent="불러오는 중…";
  try{const x=await api({action:"cert",id:cTarget.id,name:$("cName").value.trim(),kind});if(!x.ok)throw x;cDlg.close();
    openPreview({pages:[kind==="issue"?D.certIssue(x.rec,nowStamp()):D.certReturn(x.rec,nowStamp())],orient:"portrait",title:kind==="issue"?"지급 확인증":"반납 확인증",file:`${kind==="issue"?"지급":"반납"}확인증_${x.rec.name}_${x.rec.cert}.pdf`})}
  catch(err){$("cErr").textContent=errMsg(err)}
};

/* ---------- 완료 창 ---------- */
const okDlg=$("okDlg");let done=null;
function certPage(kind,rec){return kind==="issue"?D.certIssue(rec,nowStamp()):D.certReturn(rec,nowStamp())}
function doneDoc(){return {pages:[certPage(done.kind,done.rec)],orient:"portrait",title:done.kind==="issue"?"지급 확인증":"반납 확인증",file:`${done.kind==="issue"?"지급":"반납"}확인증_${done.rec.name}_${done.rec.cert}.pdf`}}
function showDone(kind,rec,already,signed){
  if(!rec)return;done={kind,rec};
  const rw=kind==="return"&&rec.state==="승인 대기";
  $("okTitle").textContent=rw?(already?"이미 반납 신청을 보냈어요.":"반납 신청을 받았어요."):already?"이미 반납된 기록이에요.":signed?"수령 서명을 보냈어요.":kind==="issue"?"지급되었습니다.":"반납되었습니다.";
  $("okName").textContent=`${rec.name} 선생님`;
  $("okSub").textContent=`발급번호 ${rec.cert} · ${kind==="issue"?rec.issue_date:(rec.return_date+" "+(rec.return_time||""))}`;
  $("okNote").textContent=signed?"교육정보부가 최종 승인하면 지급이 확정돼요. 지금 확인증에는 ‘승인 대기’로 표시돼요.":rw?"교육정보부 관리자가 노트북을 확인하고 ‘반납 승인’을 누르면 반납이 완료돼요. 지금 확인증에는 ‘승인 대기’로 표시돼요.":"";setupSms();if(!okDlg.open)okDlg.showModal();$("okPrev").focus();
}
$("okPrev").onclick=()=>{if(done)openPreview(doneDoc())};
$("okPrint").onclick=()=>{if(done)doPrint(doneDoc())};
$("okPdf").onclick=()=>{if(done)doPdf(doneDoc(),$("okNote"))};
$("okClose").onclick=()=>okDlg.close();
const SMS_KEY="laptopSmsTo",SMS_DEFAULT="01051771435";
const smsTo=()=>ls.get(SMS_KEY).replace(/\D/g,"")||SMS_DEFAULT;
function smsBody(){const r=done.rec;return [`[교육정보부] ${r.name} 선생님 노트북 ${done.kind==="issue"?(r.state==="승인 대기"?"수령 서명(승인 대기) 완료":"지급 완료"):(r.state==="승인 대기"?"반납 신청 접수(관리자 승인 대기)":"반납 완료")}`,`발급번호 ${r.cert}`,done.kind==="issue"?r.issue_date:`${r.return_date} ${r.return_time||""}`,r.model?"기기: "+r.model:""].filter(Boolean).join("\n")}
function setupSms(){const to=smsTo();$("smsGo").hidden=false;$("smsSet").hidden=true;$("smsTo").value=to;$("smsLink").href=`sms:${to}?&body=${encodeURIComponent(smsBody())}`;$("smsNote").textContent="휴대폰에서 누르면 문구가 채워진 문자 앱이 열려요. 보내기는 직접 눌러 주세요."}
$("smsEdit").onclick=()=>{$("smsGo").hidden=true;$("smsSet").hidden=false;$("smsTo").focus()};
$("smsSave").onclick=()=>{const n=$("smsTo").value.replace(/\D/g,"");if(n.length<9||n.length>12){$("smsNote").textContent="숫자 9~12자리로 적어 주세요.";return}ls.set(SMS_KEY,n);setupSms();$("smsNote").textContent="번호를 이 기기에 저장했어요."};
$("smsCopy").onclick=async()=>{try{await navigator.clipboard.writeText(smsBody());$("smsNote").textContent="문구를 복사했어요."}catch{$("smsNote").textContent="복사하지 못했어요."}};

/* ---------- 📤 지급 ---------- */
const iPad=makePad($("fPad"),()=>iCheck());
let iCur=null;
$("fPadClr").onclick=()=>iPad.reset();
$("fItems").append(...ITEMS.map(x=>{const l=mk("label","chk");const c=mk("input");c.type="checkbox";c.value=x;c.onchange=iCheck;l.append(c," "+x);return l}));
$("fChecks").append(...D.ISSUE_CK.map(([k,t])=>{const l=mk("label","chk");const c=mk("input");c.type="checkbox";c.dataset.k=k;c.onchange=iCheck;l.append(c," "+t);return l}));
$("iq").oninput=()=>{
  const q=norm($("iq").value).toLowerCase(),box=$("isug");box.replaceChildren();if(!q||!S.admin)return;
  const rows=sorted().filter(r=>r.status!=="skip"&&(norm(r.name).includes(q)||chos(norm(r.name)).includes(q)||norm(r.dept).toLowerCase().includes(q))).slice(0,12);
  if(!rows.length){box.append(mk("span","hint","찾는 이름이 없어요."));return}
  for(const r of rows){const b=mk("button");b.type="button";b.append(mk("span",null,r.name),mk("span","sd",(r.dept||"")+(activeIssue(r.id)?" · 지급 중":"")));b.setAttribute("aria-pressed",String(iCur?.id===r.id));b.onclick=()=>{openIssue(r);$("iq").oninput()};box.append(b)}
};
function openIssue(r){
  iCur=r;const led=ledgerOf(r.id),dv=splitDevice(r.device);
  $("fYear").value=schoolYear(today());$("fName").value=r.name;$("fDept").value=r.dept||"";
  $("fModel").value=led?.model||dv.model||"";$("fAsset").value=led?.asset_no||"";$("fIp").value=led?.ip||dv.ip||"";
  $("fDate").value=today();$("fIssuer").value=ls.get("laptopIssuer");$("fCond").value="양호";$("fNote").value="";$("fEtc").value="";
  for(const c of $("fItems").querySelectorAll("input"))c.checked=c.value==="노트북"||c.value==="충전기";
  for(const c of $("fChecks").querySelectorAll("input"))c.checked=false;
  $("fSignName").value="";$("fErr").textContent="";
  $("iForm").hidden=false;iPad.reset();iCheck();$("iForm").scrollIntoView({block:"start",behavior:"smooth"});
}
function iDupes(){
  if(!iCur)return [];
  const out=[],a=activeIssue(iCur.id);
  if(a)out.push(`${iCur.name} 선생님은 이미 지급 중인 기록이 있어요(${a.cert}). 먼저 반납을 받아야 새로 지급할 수 있어요.`);
  else if(iCur.status==="out"&&ledgerOf(iCur.id))out.push("아직 반납 전이에요. 지금 쓰고 있는 노트북을 지급 기록으로 남기는 경우에만 그대로 진행하세요(확정할 때 한 번 더 물어봐요).");
  const asset=norm($("fAsset").value),ip=norm($("fIp").value).replace(/[^0-9.]/g,"");
  const c=S.issues.find(x=>x.state==="지급 중"&&x.tid!==iCur.id&&((asset&&norm(x.asset_no)===asset)||(ip&&norm(x.ip)===ip)));
  if(c)out.push(`같은 노트북(관리번호/IP)이 ${c.name} 선생님에게 지급 중이에요. 중복 지급은 할 수 없어요.`);
  const l=S.ledger.find(x=>x.status==="지급 중"&&x.holder_id&&x.holder_id!==iCur.id&&((asset&&norm(x.asset_no)===asset)||(!asset&&ip&&norm(x.ip)===ip)));
  if(l&&!c)out.push(`관리대장에는 이 노트북이 ${l.holder} 선생님에게 지급 중으로 적혀 있어요.`);
  return out;
}
function iCheck(){
  if(!iCur)return;
  const dup=iDupes();$("fDupe").hidden=!dup.length;$("fDupe").textContent=dup.join(" ");
  const v=$("fSignName").value.trim(),ok=norm(v)===norm(iCur.name);
  $("fSignMsg").className=v?(ok?"ok":"no"):"hint";$("fSignMsg").textContent=v?(ok?"이름이 확인됐어요.":"명단의 이름과 달라요."):"명단의 이름과 같아야 해요.";
  $("fPadMsg").textContent=iPad.inked()?"서명했어요.":"손가락이나 마우스로 서명해 주세요.";
  const need=[];
  if(!/^\d{4}$/.test($("fYear").value))need.push("학년도");
  if(!$("fModel").value.trim())need.push("모델명");
  if(!$("fDate").value)need.push("지급일");
  if(!$("fItems").querySelector('input[value="노트북"]').checked)need.push("지급 물품에 노트북");
  if([...$("fChecks").querySelectorAll("input")].some(c=>!c.checked))need.push("지급 전 확인 사항 5개");
  if(!ok)need.push("받는 선생님 이름");
  if(!iPad.inked())need.push("서명");
  if(dup.some(t=>t.includes("중복")||t.includes("이미 지급 중")))need.push("중복 해결");
  $("fNeed").textContent=need.length?"남은 단계: "+need.join(", "):"모두 됐어요. ‘지급 확정’을 눌러 주세요.";$("fNeed").className=need.length?"hint":"ok";
  $("fOk").disabled=need.length>0;
}
for(const id of ["fYear","fDept","fModel","fAsset","fIp","fDate","fSignName","fIssuer"])$(id).addEventListener("input",iCheck);
$("fCancel").onclick=()=>{$("iForm").hidden=true;iCur=null};
$("iForm").onsubmit=async e=>{
  e.preventDefault();iCheck();if(!iCur||$("fOk").disabled)return;
  ls.set("laptopIssuer",$("fIssuer").value.trim());
  const ck={};for(const c of $("fChecks").querySelectorAll("input"))ck[c.dataset.k]=c.checked;
  const data={name:$("fSignName").value.trim(),year:$("fYear").value.trim(),dept:$("fDept").value.trim(),model:$("fModel").value.trim(),asset_no:$("fAsset").value.trim(),ip:$("fIp").value.trim(),
    issue_date:$("fDate").value,items:[...$("fItems").querySelectorAll("input:checked")].map(c=>c.value),items_etc:$("fEtc").value.trim(),
    condition:$("fCond").value,note:$("fNote").value.trim(),checks:ck,sig:iPad.data(),issuer:$("fIssuer").value.trim()};
  $("fOk").disabled=true;$("fErr").textContent="";pending++;note("지급 기록을 저장하는 중…");
  try{
    let x=await adm({action:"issue",id:iCur.id,data});
    if(!x.ok&&x.error==="not_returned_yet"){
      if(confirm(`${iCur.name} 선생님은 아직 반납 전이에요.\n지금 쓰고 있는 노트북을 지급 기록으로 남길까요?`))x=await adm({action:"issue",id:iCur.id,data,force:true});
      else{$("fErr").textContent="지급을 멈췄어요. 반납을 먼저 받아 주세요.";$("fOk").disabled=false;return}
    }
    if(!x.ok)throw x;
    note(`${iCur.name} 선생님에게 노트북이 지급되었습니다.`);$("iForm").hidden=true;iCur=null;$("iq").value="";$("isug").replaceChildren();
    showDone("issue",x.rec,false);load();
  }catch(err){$("fErr").textContent=errMsg(err);$("fOk").disabled=false;note("저장하지 못했어요.")}
  finally{pending--}
};

/* ---------- 📊 현황 ---------- */
const els=new Map();
function write(id,patch){
  const r=S.rows.get(id);if(r)Object.assign(r,patch);pending++;note("저장하는 중…");
  const p=adm({action:"update",id,patch}).then(x=>{if(!x.ok)throw x;return x});
  p.then(()=>{note("모두 저장됐어요.")},e=>note(errMsg(e))).finally(()=>{pending--});
  paint(id);renderStats();applyFilter();renderCal();return p;
}
async function showRecords(kind,rids,title){
  note("확인증을 불러오는 중…");
  try{const x=await adm({action:"records",kind,rids,log:true});if(!x.ok)throw x;
    const pages=x.recs.map(r=>certPage(kind,r));note("확인증을 불러왔어요.");
    openPreview({pages,orient:"portrait",title,file:`${kind==="issue"?"지급":"반납"}확인증_${today()}.pdf`})}
  catch(e){note(errMsg(e))}
}
function build(r){
  const li=mk("li","t"),top=mk("div","top"),dot=mk("span","dot");dot.setAttribute("aria-hidden","true");
  const who=mk("div","who"),nm=mk("span","nm"),dp=mk("span","dp");who.append(nm,dp);
  const stt=mk("span","stt"),go=mk("button","go","반납하기");go.type="button";go.onclick=()=>openReturn(S.rows.get(r.id));
  const apv=mk("button","go","반납 승인");apv.type="button";apv.onclick=()=>approveReturn(S.rows.get(r.id));
  const rej=mk("button","small danger","반려");rej.type="button";rej.onclick=()=>rejectReturn(S.rows.get(r.id));
  const nb=mk("button","nb small","비고");nb.type="button";nb.setAttribute("aria-expanded","false");
  top.append(dot,who,stt,go,apv,rej,nb);
  const more=mk("div","more");more.hidden=true;
  const info=mk("dl","info"),hist=mk("div","hist");
  const ed=mk("div","ed"),date=mk("input");date.type="date";date.setAttribute("aria-label","반납일");date.onchange=()=>write(r.id,{date:date.value});
  const memo=mk("input");memo.type="text";memo.placeholder="메모 (예: 마우스 미반납)";memo.setAttribute("aria-label","메모");
  let t;const saveMemo=()=>{clearTimeout(t);if(memo.value!==(S.rows.get(r.id)?.memo||""))write(r.id,{memo:memo.value})};
  memo.oninput=()=>{clearTimeout(t);t=setTimeout(saveMemo,900)};memo.onchange=saveMemo;ed.append(date,memo);
  const wrow=mk("div","wrow"),wl=mk("label",null,"반납 예약일"),wish=mk("input");wish.type="date";wish.id="w_"+r.id;wl.htmlFor=wish.id;
  const wday=mk("span","hint"),wclr=mk("button","small","지우기");wclr.type="button";
  wish.onchange=()=>{const v=wish.value;if(v&&!wishOk(v)){wday.textContent="기간 안에서 골라 주세요.";wish.value=S.rows.get(r.id)?.wish||"";return}write(r.id,{wish:v})};
  wclr.onclick=()=>write(r.id,{wish:""});wrow.append(wl,wish,wday,wclr);
  const ctl=mk("div","ed"),skip=mk("button","small");skip.type="button";
  skip.onclick=()=>{const c=S.rows.get(r.id);if(c)write(r.id,{status:c.status==="skip"?"out":"skip"})};
  const undo=mk("button","small danger","반납 취소");undo.type="button";
  const del=mk("button","small danger","명단에서 삭제");del.type="button";
  const cf=mk("span","confirm"),cfT=mk("span"),yes=mk("button","danger"),no=mk("button",null,"그대로 두기");cf.hidden=true;cf.append(cfT,yes,no);let mode="";
  undo.onclick=()=>{mode="undo";cfT.textContent="반납 상태를 미반납으로 되돌릴까요? (반납 이력과 서명은 그대로 남아요)";yes.textContent="반납 취소";cf.hidden=false;no.focus()};
  del.onclick=()=>{mode="del";cfT.textContent="이 선생님을 명단에서 지울까요? (지급·반납 이력은 남아요)";yes.textContent="삭제";cf.hidden=false;no.focus()};
  no.onclick=()=>{cf.hidden=true};
  yes.onclick=()=>{cf.hidden=true;if(mode==="undo")write(r.id,{status:"out",date:"",time:"",verify:null}).then(load,()=>{});
    else adm({action:"delete",id:r.id}).then(x=>{if(!x.ok)throw x;S.rows.delete(r.id);relist()}).catch(()=>note("지우지 못했어요."))};
  const edit=mk("button","small","정보 수정");edit.type="button";edit.onclick=()=>editRoster(S.rows.get(r.id));
  ctl.append(edit,skip,undo,del,cf);
  more.append(info,hist,wrow,ed,ctl);
  nb.onclick=()=>{const o=more.hidden;more.hidden=!o;nb.setAttribute("aria-expanded",String(o));o?S.open.add(r.id):S.open.delete(r.id)};
  li.append(top,more);
  const o={li,nm,dp,stt,go,apv,rej,edit,nb,more,info,hist,date,memo,wish,wday,wclr,wrow,skip,undo};els.set(r.id,o);return o;
}
function infoRows(dl,pairs){dl.replaceChildren();for(const [k,v] of pairs){if(!v)continue;dl.append(mk("dt",null,k),mk("dd",null,v))}}
function paintHist(o,r){
  const h=o.hist;h.replaceChildren();
  const evs=[...issuesOf(r.id).map(x=>({k:"issue",d:x.issue_date,x})),...allReturnsOf(r.id).map(x=>({k:"return",d:x.return_date,x}))].sort((a,b)=>String(a.d).localeCompare(String(b.d)));
  if(!evs.length){h.append(mk("div","hint","지급·반납 기록이 아직 없어요."));}
  for(const e of evs){
    const row=mk("div","hrow"),x=e.x;
    const rs=e.k==="return"&&(x.state==="승인 대기"||x.state==="반려")?x.state:"";
    row.append(mk("b",null,e.k==="issue"?"지급":"반납"),mk("span",null,`${e.d||"-"} · ${x.cert}${rs?" · "+rs:""}`),
      mk("span","hint",e.k==="issue"?`${(x.items||[]).join(", ")} · ${x.state}`:`${(x.returned_items||[]).join(", ")}${(x.missing||[]).length?" · 누락 "+x.missing.join(", "):""}${x.damage&&x.damage.condition==="issue"?" · 파손/고장":""} · ${x.after_status||""}`));
    const b=mk("button","small","확인증 보기");b.type="button";b.onclick=()=>showRecords(e.k,[x.rid],(e.k==="issue"?"지급":"반납")+" 확인증");row.append(b);
    if(V7()){const be=mk("button","small","수정");be.type="button";be.onclick=()=>editRec(e.k,x);
      const bd=mk("button","small danger","삭제");bd.type="button";bd.onclick=()=>deleteRec(e.k,x);row.append(be,bd)}
    h.append(row);
  }
  const lastKey=(activeIssue(r.id)||returnsOf(r.id).slice(-1)[0]||{}).key||(ledgerOf(r.id)||{}).key;
  const led=S.ledger.find(x=>x.key===lastKey);
  if(led){
    const row=mk("div","hrow"),lab=mk("label",null,"노트북 상태 "),sel=mk("select");
    for(const s of AFTER)sel.add(new Option(s,s));sel.value=led.status||"";sel.setAttribute("aria-label","노트북 상태");
    sel.onchange=()=>{const v=sel.value;pending++;adm({action:"ledger",key:led.key,status:v}).then(x=>{if(!x.ok)throw x;led.status=v;note("노트북 상태를 바꿨어요: "+v)}).catch(e=>note(errMsg(e))).finally(()=>pending--)};
    lab.append(sel);row.append(lab,mk("span","hint",[led.model,led.asset_no&&"관리번호 "+led.asset_no,led.ip&&"IP "+led.ip].filter(Boolean).join(" · ")));
    if(V7()){const be=mk("button","small","노트북 정보 수정");be.type="button";be.onclick=()=>editLedger(led);row.append(be)}
    h.append(row);
  }
}
function paint(id){
  const r=S.rows.get(id),o=els.get(id);if(!r||!o)return;const s=r.status||"out";
  o.li.className="t "+s;o.nm.textContent=r.name||"(이름 없음)";o.dp.textContent=r.dept||"";
  const a=activeIssue(r.id);
  o.stt.textContent=s==="in"?("반납 "+(r.date?r.date.slice(5).replace("-","/"):"")):s==="wait"?("승인 대기 "+(r.date?r.date.slice(5).replace("-","/"):"")):s==="skip"?"제외":(r.wish?"예약 "+fmtDay(r.wish):(a?"지급 중":""));
  o.stt.className="stt"+(s==="out"?" wish":"");o.go.hidden=s!=="out";o.apv.hidden=o.rej.hidden=s!=="wait"||!V7();o.edit.hidden=!V7();
  const v=r.verify&&typeof r.verify==="object"?r.verify:null;
  infoRows(o.info,[["노트북",devOf(r)||"기록 없음"],["추가 기기",r.extra],["대장 메모",r.ledger],["구분",r.role==="교사 외"?"교사 외":""],
    ["반납 확인",v?`이름 입력·서명 · ${r.date||""} ${r.time||""}${v.receiver?" · 인수 "+v.receiver:""}${s==="wait"?" · 관리자 승인 대기":v.approver?" · 승인 "+v.approver:""}`:(s==="in"?"서명 없이 반납 처리됨":"")]]);
  if(!o.more.hidden||S.open.has(id))paintHist(o,r);
  if(document.activeElement!==o.date)o.date.value=r.date||"";if(document.activeElement!==o.memo)o.memo.value=r.memo||"";
  o.wish.min=S.cfg.from;o.wish.max=S.cfg.to;if(document.activeElement!==o.wish)o.wish.value=r.wish||"";
  o.wday.textContent=r.wish?fmtDay(r.wish)+(wishOk(r.wish)?"":" (기간 밖)"):"아직 안 정함";o.wrow.hidden=s!=="out";o.wclr.hidden=!r.wish;
  o.skip.textContent=s==="skip"?"반납 대상으로 되돌리기":"반납 대상에서 제외";o.skip.hidden=s==="in"||s==="wait";o.undo.hidden=s!=="in";
  o.more.hidden=!S.open.has(id);o.nb.setAttribute("aria-expanded",String(S.open.has(id)));
}
$("list").addEventListener("click",e=>{const b=e.target.closest(".nb");if(!b)return;const li=b.closest("li");for(const [id,o] of els)if(o.li===li&&!o.more.hidden)paintHist(o,S.rows.get(id))});
function relist(){
  const ul=$("list");
  sorted().forEach((r,i)=>{const o=els.get(r.id)||build(r);paint(r.id);if(ul.children[i]!==o.li)ul.insertBefore(o.li,ul.children[i]||null)});
  for(const [id,o] of els)if(!S.rows.has(id)){o.li.remove();els.delete(id)}
  depts();applyFilter();
}
function depts(){
  const ds=[...new Set([...S.rows.values()].map(r=>r.dept).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
  for(const sel of [$("dept"),$("prDept")]){
    const keep=sel.value;
    if([...sel.options].slice(1).map(o=>o.value).join("|")!==ds.join("|")){sel.length=1;for(const d of ds)sel.add(new Option(d,d))}
    sel.value=ds.includes(keep)?keep:"";
  }
}
function match(r){
  if(S.f!=="all"&&(r.status||"out")!==S.f)return false;
  if(S.dept&&r.dept!==S.dept)return false;
  if(S.sq){const h=[r.name,r.dept,r.role,devOf(r),r.extra,r.ledger,r.memo].join(" ").toLowerCase(),hc=chos(h);
    if(!S.sq.toLowerCase().split(/\s+/).every(w=>h.includes(w)||hc.includes(w)))return false}
  return true;
}
function applyFilter(){let n=0;for(const [id,o] of els){const v=match(S.rows.get(id));o.li.hidden=!v;if(v)n++}$("count").textContent=S.rows.size?`${n}명`:"";$("empty").hidden=!(S.loaded&&S.rows.size===0)}
function renderStats(){
  let i=0,o=0,k=0,w=0;for(const r of S.rows.values()){const s=r.status||"out";s==="in"?i++:s==="skip"?k++:s==="wait"?w++:o++}
  const tot=i+o+w,L=S.loaded;
  $("fig").firstChild.textContent=L?String(i):"–";$("fig").lastChild.textContent=L?` / ${tot}명 반납`:" / – 반납";
  $("fig2").textContent=L?`지급 중 ${S.issues.filter(x=>x.state==="지급 중").length}건 · 지급 기록 ${S.issues.length}건 · 반납 기록 ${S.returns.length}건`:"";
  $("cOut").textContent=L?o:"–";$("cWait").textContent=L?w:"–";$("tWait").hidden=!w&&S.f!=="wait";renderApvBox(w);$("cIn").textContent=L?i:"–";$("cSkip").textContent=L?k:"–";$("cAll").textContent=L?S.rows.size:"–";
  $("barI").style.width=tot?(i/tot*100)+"%":"0";
}
function setF(f){S.f=f;for(const x of document.querySelectorAll(".tab"))x.setAttribute("aria-pressed",String(x.dataset.f===f));applyFilter();renderStats()}
for(const c of document.querySelectorAll(".tab"))c.onclick=()=>setF(c.dataset.f);
$("sq").oninput=e=>{S.sq=e.target.value.trim();applyFilter()};
$("dept").onchange=e=>{S.dept=e.target.value;applyFilter()};
$("bReload").onclick=()=>{note("불러오는 중…");load()};

/* ---------- 7판: 반납 승인 · 관리자 수정·삭제 ---------- */
const byName=()=>ls.get("laptopIssuer")||"관리자";
const pendRet=id=>S.returns.filter(x=>x.tid===id&&x.state==="승인 대기").slice(-1)[0]||null;
function retBrief(x){if(!x)return "";return [`${x.return_date} ${x.return_time||""}`,(x.returned_items||[]).join(", ")||"반납 물품 없음",(x.missing||[]).length?"누락 "+x.missing.join(", "):"",x.damage&&x.damage.condition==="issue"?"파손·고장: "+(x.damage.issue||"있음"):""].filter(Boolean).join(" · ")}
// 화면 아래에 잠깐 뜨는 알림 (휴대폰에서도 보이게)
let toastT=0;function toast(msg,kind){const t=$("toast");if(!t)return;t.textContent=msg;t.className="toast"+(kind?" "+kind:"");t.hidden=false;clearTimeout(toastT);if(kind!=="busy")toastT=setTimeout(()=>{t.hidden=true},kind==="bad"?8000:4500)}
async function admDo(body,okMsg,busyMsg){pending++;note("저장하는 중…");toast(busyMsg||"구글 시트에 저장하는 중이에요. 잠시만 기다려 주세요…","busy");
  try{const x=await adm(body);if(!x.ok)throw x;note(okMsg);toast("✓ "+okMsg,"ok");return x}
  catch(e){const m=e&&e.error?errMsg(e):"구글 시트에 연결하지 못했어요. 새로 불러온 뒤 결과를 확인해 주세요.";note(m);toast("처리하지 못했어요: "+m,"bad");return null}
  finally{pending--;load()}}
// 승인·반려 버튼: 누르는 동안 막고, 성공하면 그 줄을 바로 바꿔요(새로 불러오기 전에도 결과가 보이게).
function rowBusy(r,on,label){const o=els.get(r.id);if(!o)return;for(const b of [o.apv,o.rej])b.disabled=on;if(on)o.stt.textContent=label;}
function applyLocal(id,patch){const r=S.rows.get(id);if(!r)return;Object.assign(r,patch);paint(id);renderStats();applyFilter();renderCal()}
async function approveReturn(r){if(!r)return;if(r.status!=="wait"){toast(`${r.name} 선생님은 이미 승인 대기가 아니에요. 새로 불러올게요.`,"bad");load();return}const x=pendRet(r.id);
  if(!confirm(`${r.name} 선생님 노트북 반납을 승인할까요?\n${retBrief(x)}\n\n노트북과 부속품을 받은 것을 확인했으면 승인해 주세요. 승인하면 반납 완료가 되고 노트북은 점검 대기로 넘어가요.`))return;
  rowBusy(r,true,"승인하는 중…");
  const res=await admDo({action:"return_approve",id:r.id,approver:byName()},`${r.name} 선생님 반납을 승인했어요.`,`${r.name} 선생님 반납을 승인하는 중이에요…`);
  if(res&&res.done!==0)applyLocal(r.id,{status:"in"});else rowBusy(r,false);
  if(res&&res.errors&&res.errors.length)toast(`승인하지 못했어요: ${errMsg(res.errors[0])} 새로 불러와 확인해 주세요.`,"bad")}
async function rejectReturn(r){if(!r)return;if(r.status!=="wait"){toast(`${r.name} 선생님은 이미 승인 대기가 아니에요. 새로 불러올게요.`,"bad");load();return}
  const why=prompt(`${r.name} 선생님 반납 신청을 반려할까요?\n반려하면 미반납으로 돌아가고 선생님이 다시 반납해야 해요. 반려 사유를 적어 주세요.`,"");if(why===null)return;
  rowBusy(r,true,"반려하는 중…");
  const res=await admDo({action:"return_reject",id:r.id,reason:why,by:byName()},`${r.name} 선생님 반납 신청을 반려했어요.`,`${r.name} 선생님 반납 신청을 반려하는 중이에요…`);
  if(res)applyLocal(r.id,{status:"out",date:"",time:"",verify:null});else rowBusy(r,false)}
function renderApvBox(w){const box=$("apvBox");if(!box)return;box.hidden=!w||!V7()||!S.admin;if(box.hidden)return;
  const ws=sorted().filter(r=>r.status==="wait");
  $("apvTxt").textContent=`반납 승인을 기다리는 선생님 ${ws.length}명: ${ws.slice(0,8).map(r=>r.name).join(", ")}${ws.length>8?" 외":""}`}
$("apvShow").onclick=()=>setF("wait");
$("apvAll").onclick=async()=>{const ws=sorted().filter(r=>r.status==="wait");if(!ws.length)return;
  if(!confirm(`승인 대기 ${ws.length}명의 반납을 한꺼번에 승인할까요?\n${ws.map(r=>r.name).join(", ")}\n\n노트북을 모두 받은 것을 확인했을 때만 눌러 주세요.`))return;
  $("apvAll").disabled=true;
  const x=await admDo({action:"return_approve",ids:ws.map(r=>r.id),approver:byName()},`${ws.length}명 반납을 승인했어요.`,`${ws.length}명 반납을 승인하는 중이에요…`);
  $("apvAll").disabled=false;
  if(x){const bad=new Set((x.errors||[]).map(e=>e.id));for(const r of ws)if(!bad.has(r.id))applyLocal(r.id,{status:"in"});
    const msg=`반납 승인 ${x.done}명${bad.size?` · 승인하지 못함 ${bad.size}명(새로 불러와 확인해 주세요)`:""}`;note(msg);toast((bad.size?"":"✓ ")+msg,bad.size?"bad":"ok")}};

/* 수정·삭제 창 (한 창을 여러 곳에서 써요) */
const eDlg=$("eDlg");let eCur=null;
function eField(f){
  const w=mk("div","eRow"),id="e_"+f.k;
  if(f.type==="items"){const l=mk("div","hint",f.label);w.append(l);const box=mk("div","checks inline");
    for(const it of f.options){const lb=mk("label","chk"),c=mk("input");c.type="checkbox";c.value=it;c.checked=(f.val||[]).includes(it);lb.append(c," "+it);box.append(lb)}
    w.append(box);w.get=()=>[...box.querySelectorAll("input")].filter(c=>c.checked).map(c=>c.value);return w}
  if(f.type==="damage"){const v=f.val||{},lb=mk("label",null,f.label),sel=mk("select");sel.id=id;
    sel.add(new Option("이상 없음","ok"));sel.add(new Option("파손·고장 있음","issue"));sel.value=v.condition==="issue"?"issue":"ok";
    const t=mk("input");t.type="text";t.placeholder="이상 내용";t.value=v.issue||"";t.hidden=sel.value!=="issue";sel.onchange=()=>{t.hidden=sel.value!=="issue"};
    lb.htmlFor=id;w.append(lb,sel,t);w.get=()=>({condition:sel.value,issue:sel.value==="issue"?t.value.trim():""});return w}
  const lb=mk("label",null,f.label);lb.htmlFor=id;let el;
  if(f.type==="select"){el=mk("select");for(const o of f.options)el.add(new Option(o,o));if(f.val&&!f.options.includes(f.val))el.add(new Option(f.val,f.val));el.value=f.val||f.options[0]}
  else{el=mk("input");el.type=f.type||"text";el.value=f.val||"";if(f.ph)el.placeholder=f.ph}
  el.id=id;w.append(lb,el);w.get=()=>el.type==="text"?el.value.trim():el.value;return w}
function openEdit(o){eCur=o;$("eTitle").textContent=o.title;$("eSub").textContent=o.sub||"";$("eWarn").textContent=o.warn||"";$("eWarn").hidden=!o.warn;$("eErr").textContent="";
  const box=$("eFields");box.replaceChildren();o.rows=(o.fields||[]).map(f=>{const w=eField(f);w.f=f;box.append(w);return w});
  $("eOk").textContent=o.ok||"저장";$("eOk").className=o.danger?"danger":"primary";$("eOk").disabled=false;eDlg.showModal()}
$("eCancel").onclick=()=>eDlg.close();
$("eForm").onsubmit=async e=>{e.preventDefault();if(!eCur)return;
  const vals={},changed={};for(const w of eCur.rows){const v=w.get();vals[w.f.k]=v;if(JSON.stringify(v)!==JSON.stringify(w.f.val??(w.f.type==="items"?[]:"")))changed[w.f.k]=v}
  if(!eCur.danger&&!Object.keys(changed).length){eDlg.close();note("바뀐 내용이 없어요.");return}
  $("eOk").disabled=true;$("eErr").textContent="저장하는 중…";pending++;
  try{const x=await adm(eCur.body(changed,vals));if(!x.ok)throw x;eDlg.close();note(eCur.done)}
  catch(err){$("eErr").textContent=errMsg(err);$("eOk").disabled=false}
  finally{pending--;load()}};
const CONDS=["양호","사용감 있음","일부 이상 있음"],RET_AFTER=["보관 중","재지급 가능","수리 필요","불용 예정"];
const devFields=x=>[{k:"model",label:"제조사·모델",val:x.model||""},{k:"asset_no",label:"물품관리번호",val:x.asset_no||""},{k:"ip",label:"IP",val:x.ip||""}];
function editRec(kind,x){
  const isI=kind==="issue";
  const fields=isI?[{k:"issue_date",label:"지급일",type:"date",val:x.issue_date||""},{k:"items",label:"지급 물품",type:"items",options:ITEMS,val:x.items||[]},{k:"items_etc",label:"기타 물품",val:x.items_etc||""},
      {k:"condition",label:"기기 상태",type:"select",options:CONDS,val:x.condition||"양호"},...devFields(x),{k:"issuer",label:"지급 담당자",val:x.issuer||""},{k:"note",label:"특이사항",val:x.note||""}]
    :[{k:"return_date",label:"반납일",type:"date",val:x.return_date||""},{k:"return_time",label:"반납 시각",type:"time",val:x.return_time||""},
      {k:"returned_items",label:"반납 물품 (빠진 것은 누락으로 다시 계산돼요)",type:"items",options:[...new Set([...(x.issued_items||[]),...(x.returned_items||[]),"노트북","충전기"])],val:x.returned_items||[]},
      {k:"damage",label:"파손·고장",type:"damage",val:x.damage||{condition:"ok",issue:""}},{k:"after_status",label:"반납 후 상태",type:"select",options:RET_AFTER,val:x.after_status||"보관 중"},
      ...devFields(x),{k:"receiver",label:"인수 담당자",val:x.receiver||""},{k:"note",label:"메모",val:x.note||""}];
  openEdit({title:`${isI?"지급":"반납"} 기록 수정`,sub:`${x.name} 선생님 · 발급번호 ${x.cert}`,fields,
    warn:"고친 내용은 구글 시트 ‘수정이력’ 탭에 이전 값과 함께 남아요. 서명은 바꿀 수 없어요.",
    body:ch=>({action:"rec_edit",kind,rid:x.rid,patch:ch,by:byName()}),done:`${x.name} 선생님 ${isI?"지급":"반납"} 기록(${x.cert})을 고쳤어요.`})}
function deleteRec(kind,x){
  const isI=kind==="issue",r=S.rows.get(x.tid);
  let warn=`이 ${isI?"지급":"반납"} 기록을 지우면 목록·확인증·관리대장에서 빠져요. 지운 기록은 구글 시트 ‘삭제기록’ 탭으로 옮겨 두니 필요하면 되살릴 수 있어요.`;
  if(isI&&x.state==="지급 중")warn+=" 노트북대장과 기기 흐름은 그대로예요. 필요하면 따로 고쳐 주세요.";
  if(!isI&&x.state==="승인 대기")warn+=" 승인 대기 중인 반납이라, 지우면 이 선생님은 미반납으로 돌아가요.";
  else if(!isI&&r&&r.status==="in")warn+=" 명단의 반납 상태는 그대로예요. 미반납으로 돌리려면 ‘반납 취소’를 눌러 주세요.";
  openEdit({title:`${isI?"지급":"반납"} 기록을 지울까요?`,sub:`${x.name} 선생님 · 발급번호 ${x.cert} · ${isI?x.issue_date:x.return_date}`,warn,danger:true,ok:"삭제",
    fields:[{k:"reason",label:"지우는 까닭 (선택)",ph:"예: 잘못 입력해서 두 번 들어감",val:""}],
    body:(ch,v)=>({action:"rec_delete",kind,rid:x.rid,reason:v.reason,by:byName()}),done:`${x.name} 선생님 ${isI?"지급":"반납"} 기록(${x.cert})을 지웠어요.`})}
function editRoster(r){if(!r)return;
  openEdit({title:"명단 정보 수정",sub:`${r.name} 선생님`,warn:"이미 남은 지급·반납 기록과 확인증의 이름·부서는 바뀌지 않아요. 고친 내용은 ‘수정이력’ 탭에 남아요.",
    fields:[{k:"name",label:"이름",val:r.name||""},{k:"dept",label:"부서",val:r.dept||""},{k:"device",label:"노트북(명단 기록)",val:r.device||""},{k:"extra",label:"추가 기기",val:r.extra||""}],
    body:ch=>({action:"update",id:r.id,patch:ch}),done:`${r.name} 선생님 명단 정보를 고쳤어요.`})}
function editLedger(led){
  openEdit({title:"노트북 정보 수정",sub:led.holder?`지금 사용: ${led.holder} 선생님`:"보관 중인 노트북",warn:"노트북대장과 기기 흐름이 함께 바뀌어요. 이미 남은 지급·반납 기록은 그대로예요.",
    fields:[...devFields(led),{k:"note",label:"대장 메모",val:led.note||""}],
    body:ch=>({action:"ledger",key:led.key,...ch}),done:"노트북 정보를 고쳤어요."})}

/* 미반납 안내 문구 */
const TPL_DEFAULT="[교육정보부] 교원용 노트북 반납 안내\n\n교원용 노트북 반납을 받고 있습니다.\n- 반납처: 교육정보부\n- 기한: ○월 ○일(○)까지\n- 반납 전: 개인 자료 옮기고 지우기, 계정 로그아웃, 충전기·부속품 챙기기\n- 반납할 때 이름 입력과 서명을 받습니다.\n\n아직 반납하지 않은 선생님 ({인원}명)\n{명단}\n\n감사합니다.";
function outLines(){const out=sorted().filter(r=>(r.status||"out")==="out");const by=new Map();for(const r of out){const d=r.dept||"부서 미기재";if(!by.has(d))by.set(d,[]);by.get(d).push(r.name)}
  return {n:out.length,lines:[...by].sort((a,b)=>a[0].localeCompare(b[0],"ko")).map(([d,ns])=>`${d}: ${ns.join(", ")}`)}}
const outText=()=>{const o=outLines();return [`노트북 미반납 ${o.n}명 (${today()} 기준)`,...o.lines].join("\n")};
const noticeText=()=>{const o=outLines();return $("tTpl").value.split("{명단}").join(o.lines.join("\n")).split("{인원}").join(String(o.n))};
function refreshNotice(){if(!$("pList").hidden)$("tList").value=noticeText()}
async function copy(text,ta,noteEl){try{await navigator.clipboard.writeText(text);noteEl.textContent="복사했어요."}catch{ta.hidden=false;ta.value=text;ta.focus();ta.select();noteEl.textContent="선택된 글을 Ctrl+C로 복사해 주세요."}}
$("bList").onclick=()=>{$("tTpl").value=ls.get("laptopNoticeTpl")||TPL_DEFAULT;$("copyNote").textContent="";$("pList").hidden=false;refreshNotice()};
$("tTpl").oninput=()=>{ls.set("laptopNoticeTpl",$("tTpl").value);refreshNotice()};
$("bCopyList").onclick=()=>copy(noticeText(),$("tList"),$("copyNote"));
$("bCopyNames").onclick=()=>copy(outText(),$("tList"),$("copyNote"));
$("bTplReset").onclick=()=>{$("tTpl").value=TPL_DEFAULT;try{localStorage.removeItem("laptopNoticeTpl")}catch{}refreshNotice()};
$("bCloseList").onclick=()=>{$("pList").hidden=true};

/* 반납 희망일 */
function wishGroups(){const by=new Map(),none=[];for(const r of sorted()){if((r.status||"out")!=="out")continue;if(r.wish){if(!by.has(r.wish))by.set(r.wish,[]);by.get(r.wish).push(r)}else none.push(r)}return {days:[...by].sort((a,b)=>a[0].localeCompare(b[0])),none}}
function renderWish(){const {days,none}=wishGroups(),box=$("wList");box.replaceChildren();
  for(const [d,rs] of days){const row=mk("div","wday"),h=mk("div");h.append(mk("b",null,fmtDay(d)),mk("span","wn",rs.length+"명"+(wishOk(d)?"":" · 기간 밖")));row.append(h,mk("div",null,rs.map(r=>r.name).join(", ")));box.append(row)}
  const row=mk("div","wday"),h=mk("div");h.append(mk("b",null,"아직 안 정함"),mk("span","wn",none.length+"명"));row.append(h,mk("div",null,none.map(r=>r.name).join(", ")||"없음"));box.append(row)}
const wishText=()=>{const {days,none}=wishGroups();return [`노트북 반납 예약일 (${today()} 기준, 아직 반납 전인 선생님)`,...days.map(([d,rs])=>`${fmtDay(d)} ${rs.length}명: ${rs.map(r=>r.name).join(", ")}`),`아직 안 정함 ${none.length}명: ${none.map(r=>r.name).join(", ")}`].join("\n")};
function fillRange(){$("wFrom").value=S.cfg.from;$("wTo").value=S.cfg.to;$("wWeekend").checked=!!S.cfg.weekend}
$("bWish").onclick=()=>{$("wPanel").hidden=false;$("wNote").textContent="";fillRange();renderWish()};
$("wClose").onclick=()=>{$("wPanel").hidden=true};
$("wCopy").onclick=()=>copy(wishText(),$("wText"),$("wCopyNote"));
$("wSave").onclick=()=>{const f=$("wFrom").value,t=$("wTo").value;if(!f||!t||f>t){$("wNote").textContent="시작일이 끝나는 날보다 앞서야 해요.";return}
  const cfg={from:f,to:t,weekend:$("wWeekend").checked};
  adm({action:"settings",...cfg}).then(x=>{if(!x.ok)throw x;S.cfg=cfg;for(const id of els.keys())paint(id);renderWish();renderCal();$("wNote").textContent="기간을 저장했어요."}).catch(()=>{$("wNote").textContent="기간을 저장하지 못했어요."})};

/* 달력 */
const ymd=d=>d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
function calDefault(){if(!S.calMonth){const t=today();S.calMonth=(t>=S.cfg.from.slice(0,7)+"-01"&&t<=S.cfg.to)?t.slice(0,7):S.cfg.from.slice(0,7)}
  if(!S.calDay)S.calDay=today().slice(0,7)===S.calMonth?today():S.calMonth+"-"+(S.cfg.from.slice(0,7)===S.calMonth?S.cfg.from.slice(8):"01")}
function dayData(){const wish=new Map(),ret=new Map();
  for(const r of S.rows.values()){if((r.status||"out")==="skip")continue;if(r.wish){if(!wish.has(r.wish))wish.set(r.wish,[]);wish.get(r.wish).push(r)}if((r.status==="in"||r.status==="wait")&&r.date){if(!ret.has(r.date))ret.set(r.date,[]);ret.get(r.date).push(r)}}
  return {wish,ret}}
function renderCal(){
  calDefault();$("calBody").hidden=S.calFold;$("calFold").textContent=S.calFold?"펼치기":"접기";$("calFold").setAttribute("aria-expanded",String(!S.calFold));
  const [y,m]=S.calMonth.split("-").map(Number);$("calMo").textContent=`${y}년 ${m}월`;if(S.calFold)return;
  const {wish,ret}=dayData(),g=$("calGrid");g.replaceChildren();
  "일월화수목금토".split("").forEach((w,i)=>g.append(mk("div","dow"+(i===0?" sun":""),w)));
  const first=new Date(y,m-1,1),days=new Date(y,m,0).getDate(),t=today();
  for(let i=0;i<first.getDay();i++)g.append(mk("div","day out"));
  for(let d=1;d<=days;d++){const dt=new Date(y,m-1,d),key=ymd(dt),w=wish.get(key)||[],rt=ret.get(key)||[];
    const b=mk("button","day"+(dt.getDay()===0?" sun":"")+(wishOk(key)?" range":"")+(key===t?" today":""));b.type="button";
    b.setAttribute("aria-pressed",String(key===S.calDay));b.setAttribute("aria-label",`${m}월 ${d}일, 반납 예약 ${w.length}명, 반납 ${rt.length}명`);
    b.append(mk("span","dn",String(d)));if(w.length)b.append(mk("span","pill pw","예약 "+w.length));if(rt.length)b.append(mk("span","pill pr","반납 "+rt.length));
    b.onclick=()=>{S.calDay=key;renderCal()};g.append(b)}
  renderDay(wish,ret);
}
function nameChip(r){const done=r.status==="in"||r.status==="wait";const b=mk("button","chipN"+(done?" done":""),r.name+(done?" ✓":""));b.type="button";
  b.onclick=()=>{if(done){const x=returnsOf(r.id).slice(-1)[0];if(x)showRecords("return",[x.rid],"반납 확인증")}else openReturn(r)};return b}
function renderDay(wish,ret){const box=$("dayInfo");box.replaceChildren();const key=S.calDay,d=pd(key);if(!d)return;const w=wish.get(key)||[],rt=ret.get(key)||[];
  box.append(mk("h3",null,`${d.getMonth()+1}월 ${d.getDate()}일(${WD[d.getDay()]})`+(wishOk(key)?"":" · 예약 기간 밖")));
  const cols=mk("div","dcol"),c1=mk("div"),c2=mk("div");
  c1.append(mk("h4",null,`반납 예약 ${w.length}명 (✓ 반납 신청·완료)`));const ch1=mk("div","chips");w.forEach(r=>ch1.append(nameChip(r)));if(!w.length)ch1.append(mk("span","hint","없어요."));c1.append(ch1);
  c2.append(mk("h4",null,`이날 반납 ${rt.length}명`));const ch2=mk("div","chips");rt.forEach(r=>ch2.append(nameChip(r)));if(!rt.length)ch2.append(mk("span","hint","없어요."));c2.append(ch2);
  cols.append(c1,c2);box.append(cols)}
function shiftMonth(n){const [y,m]=S.calMonth.split("-").map(Number);const d=new Date(y,m-1+n,1);S.calMonth=d.getFullYear()+"-"+pad2(d.getMonth()+1);S.calDay=S.calMonth+"-01";renderCal()}
$("calPrev").onclick=()=>shiftMonth(-1);$("calNext").onclick=()=>shiftMonth(1);
$("calToday").onclick=()=>{S.calMonth=today().slice(0,7);S.calDay=today();renderCal()};
$("calFold").onclick=()=>{S.calFold=!S.calFold;renderCal()};

/* CSV */
function csv(){
  const q=v=>{v=v==null?"":String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=["번호","이름","구분","부서","노트북","추가 기기","대장 메모","상태","반납 희망일","반납일","반납 시각","최근 지급일","지급 발급번호","반납 발급번호","누락 부속품","파손·고장","인수 담당자","메모"];
  const rows=sorted().map((r,i)=>{const is=issuesOf(r.id).slice(-1)[0],rt=returnsOf(r.id).slice(-1)[0];
    return [i+1,r.name,r.role,r.dept,devOf(r),r.extra,r.ledger,ST[r.status||"out"],r.wish||"",r.date,r.time,is?.issue_date||"",is?.cert||"",rt?.cert||"",(rt?.missing||[]).join(" "),rt?.damage?.condition==="issue"?(rt.damage.issue||"있음"):"",rt?.receiver||"",r.memo]});
  return [head,...rows].map(a=>a.map(q).join(",")).join("\r\n");
}
$("bCsv").onclick=()=>{const text=csv(),name=`노트북지급반납현황_${today()}.csv`;
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+text],{type:"text/csv;charset=utf-8"}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);note("CSV 파일을 저장했어요.")}
  catch{$("tCsv").value=text;$("pCsv").hidden=false}};
$("bCopyCsv").onclick=()=>copy($("tCsv").value,$("tCsv"),$("csvNote"));
$("bCloseCsv").onclick=()=>{$("pCsv").hidden=true};

/* 명단 추가 */
$("bAdd").onclick=()=>{$("pAdd").hidden=false;$("addNote").textContent="";$("tAdd").focus()};
$("bCloseAdd").onclick=()=>{$("pAdd").hidden=true};
$("bDoAdd").onclick=async()=>{
  const rows=$("tAdd").value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>(l.includes("\t")?l.split("\t"):l.split(",")).map(x=>x.trim()))
    .filter(c=>c[0]&&c[0]!=="이름").map(c=>({name:c[0],dept:c[1]||"",device:c[2]||"",memo:c[3]||""}));
  if(!rows.length)return;$("addNote").textContent="추가하는 중…";
  try{const x=await adm({action:"add",rows});if(!x.ok)throw x;$("addNote").textContent=`${x.added}명 추가${x.skipped?`, 이미 있는 ${x.skipped}명은 건너뜀`:""}.`;if(x.added)$("tAdd").value="";load()}
  catch{$("addNote").textContent="추가하지 못했어요."}
};

/* ---------- 접수 화면 (관리자) ---------- */
function renderKiosk(){
  if(!S.kiosk)return;const rows=sorted().filter(r=>(r.status||"out")!=="skip");
  $("kCount").textContent=`반납 ${rows.filter(r=>r.status==="in").length} / ${rows.length}명`;
  const keys=[...new Set(rows.map(r=>initial(r.name)))].sort((a,b)=>a.localeCompare(b,"ko"));if(S.cho&&!keys.includes(S.cho))S.cho="";
  const cho=$("kCho");cho.replaceChildren();
  for(const k of ["",...keys]){const b=mk("button",null,k||"전체");b.type="button";b.setAttribute("aria-pressed",String(S.cho===k));b.onclick=()=>{S.cho=k;renderKiosk()};cho.append(b)}
  const grid=$("kGrid");grid.replaceChildren();
  for(const r of rows){if(S.cho&&initial(r.name)!==S.cho)continue;const done=r.status==="in"||r.status==="wait";
    const b=mk("button","kCard"+(done?" done":""));b.type="button";b.append(mk("span","kn",r.name),mk("span","kd",r.dept||""));if(done)b.append(mk("span","kok",r.status==="wait"?"반납 신청 · 승인 대기":"반납 완료 · 확인증 보기"));
    b.onclick=()=>{if(done){const x=returnsOf(r.id).slice(-1)[0];if(x)showRecords("return",[x.rid],"반납 확인증")}else openReturn(r)};grid.append(b)}
}
function setKiosk(on){S.kiosk=on;$("kiosk").hidden=!on;document.body.style.overflow=on?"hidden":"";if(on){renderKiosk();$("kClose").focus()}}
$("bKiosk").onclick=()=>setKiosk(true);$("kClose").onclick=()=>setKiosk(false);

/* ---------- 🖨️ 출력 ---------- */
const DOCS=[
  ["issueLedger","전체 노트북 지급대장","A4 가로"],["returnLedger","전체 노트북 반납대장","A4 가로"],
  ["notIssued","미지급 교원 명단","A4 가로"],["notReturned","미반납 교원 명단","A4 가로"],
  ["damage","파손 및 고장 기자재 현황","A4 가로"],["history","교원별 지급·반납 이력","A4 가로"],
  ["flowBoard","기기 흐름 현황표 (기기별 단계)","A4 가로"],["assignSheet","배정표 · 수령 안내","A4 가로"],
  ["certIssue","선택한 교원의 지급 확인증","A4 세로 · 한 명당 한 장"],["certReturn","선택한 교원의 반납 확인증","A4 세로 · 한 명당 한 장"]];
$("docTypes").append(...DOCS.map(([k,t,s],i)=>{const l=mk("label");const r=mk("input");r.type="radio";r.name="doc";r.value=k;r.checked=i===0;const sp=mk("span",null,t);sp.append(mk("small",null,s));l.append(r,sp);return l}));
function years(){const ys=new Set([schoolYear(today())]);for(const x of [...S.issues,...S.returns])if(x.year)ys.add(String(x.year));return [...ys].sort().reverse()}
function renderWho(){
  if(!S.admin||!S.loaded)return;
  const ysel=$("prYear"),keep=ysel.value||schoolYear(today()),ys=years();
  ysel.replaceChildren(new Option("전체 학년도",""),...ys.map(y=>new Option(y+"학년도",y)));ysel.value=ys.includes(keep)||keep===""?keep:ys[0];
  const dept=$("prDept").value,box=$("prWho");box.replaceChildren();
  for(const r of sorted()){if(dept&&r.dept!==dept)continue;const l=mk("label"),c=mk("input");c.type="checkbox";c.checked=S.sel.has(r.id);
    c.onchange=()=>{c.checked?S.sel.add(r.id):S.sel.delete(r.id);prCount()};l.append(c,mk("span",null,r.name),mk("span","wd",r.dept||""));box.append(l)}
  prCount();
}
function prCount(){$("prCount").textContent=`${S.sel.size}명 선택됨`}
$("prDept").onchange=renderWho;$("prYear").onchange=renderWho;
$("prAll").onclick=()=>{const d=$("prDept").value;for(const r of S.rows.values())if(!d||r.dept===d)S.sel.add(r.id);renderWho()};
$("prNone").onclick=()=>{const d=$("prDept").value;for(const r of S.rows.values())if(!d||r.dept===d)S.sel.delete(r.id);renderWho()};
$("prDeptSel").onclick=()=>{const d=$("prDept").value;S.sel=new Set([...S.rows.values()].filter(r=>!d||r.dept===d).map(r=>r.id));renderWho()};
const e2=v=>esc(v==null?"":v);
function itemsTxt(a,etc){return (a||[]).map(x=>x==="기타"&&etc?`기타(${etc})`:x).join(", ")}
$("prGo").onclick=async()=>{
  const kind=document.querySelector('input[name=doc]:checked').value,Y=$("prYear").value,yl=Y?Y+"학년도":"전체 학년도";
  const sel=S.sel,now=nowStamp(),okY=x=>!Y||String(x.year)===Y;
  const dsel=$("prDept").value,sub=`${yl}${dsel?" · "+dsel:""} · ${sel.size}명 선택`;
  const R=id=>S.rows.get(id)||{};
  let doc=null;
  if(kind==="issueLedger"){
    const recs=S.issues.filter(x=>okY(x)&&sel.has(x.tid));
    doc={title:"교원용 노트북 지급대장",cols:[{h:"연번",w:10,c:1},{h:"발급번호",w:28,c:1},{h:"학년도",w:14,c:1},{h:"부서",w:26},{h:"성명",w:18,c:1},{h:"제조사·모델",w:36},{h:"물품관리번호",w:28},{h:"IP",w:12,c:1},{h:"지급일",w:22,c:1},{h:"지급 물품",w:33},{h:"기기 상태",w:18,c:1},{h:"담당자",w:16,c:1},{h:"상태",w:14,c:1}],
      rows:recs.map((x,i)=>[i+1,e2(x.cert),e2(x.year),e2(x.dept),e2(x.name),e2(x.model),e2(x.asset_no),e2(x.ip),e2(x.issue_date),e2(itemsTxt(x.items,x.items_etc)),e2(x.condition),e2(x.issuer),e2(x.state)])};
  }else if(kind==="returnLedger"){
    const recs=S.returns.filter(x=>okY(x)&&sel.has(x.tid)&&x.state!=="반려");
    doc={title:"교원용 노트북 반납대장",cols:[{h:"연번",w:10,c:1},{h:"발급번호",w:28,c:1},{h:"부서",w:26},{h:"성명",w:18,c:1},{h:"기기(모델·관리번호·IP)",w:44},{h:"지급일",w:20,c:1},{h:"반납일",w:24,c:1},{h:"반납 물품",w:30},{h:"누락",w:18,c:1},{h:"파손·고장",w:27},{h:"인수 담당자",w:16,c:1},{h:"반납 후 상태",w:14,c:1}],
      rows:recs.map((x,i)=>[i+1,e2(x.cert),e2(x.dept),e2(x.name),e2([x.model,x.asset_no,x.ip&&"IP "+x.ip].filter(Boolean).join(" · ")),e2(x.issue_date||"기록 없음"),e2(`${x.return_date} ${x.return_time||""}`),e2((x.returned_items||[]).join(", ")),e2((x.missing||[]).join(", ")||"없음"),e2(x.damage&&x.damage.condition==="issue"?(x.damage.issue||"있음"):"없음"),e2(x.receiver),e2(x.state==="승인 대기"?"승인 대기":x.after_status)])};
  }else if(kind==="notIssued"){
    const rs=sorted().filter(r=>sel.has(r.id)&&r.status!=="skip"&&(Y?!S.issues.some(x=>x.tid===r.id&&String(x.year)===Y):!activeIssue(r.id)));
    doc={title:"미지급 교원 명단",cols:[{h:"연번",w:12,c:1},{h:"부서",w:40},{h:"성명",w:30,c:1},{h:"구분",w:20,c:1},{h:"현재 기기(관리대장)",w:90},{h:"비고",w:83}],
      rows:rs.map((r,i)=>{const l=ledgerOf(r.id);return [i+1,e2(r.dept),e2(r.name),e2(r.role),e2(l?[l.model,l.asset_no,l.ip&&"IP "+l.ip,l.status].filter(Boolean).join(" · "):(r.device||"-")),e2(r.memo||"")]})};
  }else if(kind==="notReturned"){
    const rs=sorted().filter(r=>sel.has(r.id)&&(r.status||"out")==="out");
    doc={title:"미반납 교원 명단",cols:[{h:"연번",w:12,c:1},{h:"부서",w:40},{h:"성명",w:30,c:1},{h:"기기",w:75},{h:"반납 희망일",w:30,c:1},{h:"메모",w:88}],
      rows:rs.map((r,i)=>[i+1,e2(r.dept),e2(r.name),e2(devOf(r)),e2(r.wish?fmtDay(r.wish):""),e2(r.memo||"")])};
  }else if(kind==="damage"){
    const a=S.returns.filter(x=>okY(x)&&sel.has(x.tid)&&x.state!=="반려"&&((x.damage&&x.damage.condition==="issue")||(x.missing||[]).length))
      .map(x=>["반납 점검",[x.model,x.asset_no,x.ip&&"IP "+x.ip].filter(Boolean).join(" · "),x.name,x.return_date,[x.damage&&x.damage.condition==="issue"?"파손·고장: "+(x.damage.issue||"있음"):"",(x.missing||[]).length?"누락: "+x.missing.join(", "):""].filter(Boolean).join(" / "),x.after_status]);
    const b=S.ledger.filter(l=>["수리 필요","불용 예정"].includes(l.status)&&(!l.holder_id||sel.has(l.holder_id)))
      .map(l=>["관리대장",[l.model,l.asset_no,l.ip&&"IP "+l.ip].filter(Boolean).join(" · "),l.holder||"(보관)",String(l.updated||"").slice(0,10),l.note||"",l.status]);
    doc={title:"파손 및 고장 기자재 현황",cols:[{h:"연번",w:12,c:1},{h:"구분",w:24,c:1},{h:"기기",w:70},{h:"사용자",w:35,c:1},{h:"일자",w:24,c:1},{h:"내용",w:80},{h:"현재 상태",w:30,c:1}],
      rows:[...a,...b].map((r,i)=>[i+1,...r.map(e2)])};
  }else if(kind==="flowBoard"){
    doc=flowDoc(true);
  }else if(kind==="assignSheet"){
    const fs=S.flow.filter(f=>(f.stage==="배정 완료"||f.stage==="승인 대기")&&(!f.assign_id||sel.has(f.assign_id)));
    doc={title:"노트북 배정표 · 수령 안내",cols:[{h:"연번",w:12,c:1},{h:"부서",w:34},{h:"성명",w:26,c:1},{h:"기기(모델·관리번호·IP)",w:70},{h:"기기 고유번호",w:32,c:1},{h:"지급 물품",w:38},{h:"지급(예정)일",w:26,c:1},{h:"단계",w:20,c:1},{h:"수령 서명",w:27,c:1}],
      rows:fs.map((f,i)=>{const p=f.plan||{},r=S.rows.get(f.assign_id)||{};return [i+1,e2(r.dept),e2(f.assign_name),e2(devTxt(f)),e2(f.device_id),e2(itemsTxt(p.items,p.items_etc)),e2(p.issue_date||""),e2(f.stage),f.stage==="승인 대기"?"서명함":""]})};
  }else if(kind==="history"){
    const rows=[];
    for(const r of sorted()){if(!sel.has(r.id))continue;
      const evs=[...issuesOf(r.id).filter(okY).map(x=>({k:"지급",d:x.issue_date,x})),...returnsOf(r.id).filter(okY).map(x=>({k:"반납",d:x.return_date,x}))].sort((a,b)=>String(a.d).localeCompare(String(b.d)));
      if(!evs.length)rows.push([e2(r.name),e2(r.dept),"-","-","-",e2(devOf(r)),"-","기록 없음"]);
      for(const ev of evs){const x=ev.x;rows.push([e2(r.name),e2(r.dept),ev.k,e2(ev.d),e2(x.cert),e2([x.model,x.asset_no,x.ip&&"IP "+x.ip].filter(Boolean).join(" · ")),
        e2(ev.k==="지급"?itemsTxt(x.items,x.items_etc):(x.returned_items||[]).join(", ")),e2(ev.k==="지급"?x.state:[x.after_status,(x.missing||[]).length?"누락 "+x.missing.join(","):"",x.damage&&x.damage.condition==="issue"?"파손·고장":""].filter(Boolean).join(" · "))])}}
    doc={title:"교원별 지급·반납 이력",cols:[{h:"성명",w:24,c:1},{h:"부서",w:30},{h:"구분",w:16,c:1},{h:"일자",w:26,c:1},{h:"발급번호",w:30,c:1},{h:"기기",w:60},{h:"물품",w:45},{h:"상태·비고",w:44}],rows};
  }else{
    const isI=kind==="certIssue",src=isI?S.issues:S.returns;
    const recs=src.filter(x=>okY(x)&&sel.has(x.tid));
    if(!recs.length){$("prNote").textContent="고른 조건에 맞는 확인증이 없어요.";return}
    $("prNote").textContent=`확인증 ${recs.length}장을 불러오는 중…`;
    try{const x=await adm({action:"records",kind:isI?"issue":"return",rids:recs.map(r=>r.rid),log:true});if(!x.ok)throw x;
      const order=new Map(recs.map((r,i)=>[r.rid,i]));x.recs.sort((a,b)=>order.get(a.rid)-order.get(b.rid));
      $("prNote").textContent="";
      output({pages:x.recs.map(r=>isI?D.certIssue(r,now):D.certReturn(r,now)),orient:"portrait",title:isI?"지급 확인증":"반납 확인증",file:`${isI?"지급":"반납"}확인증_${Y||"전체"}_${today()}.pdf`})}
    catch(e){$("prNote").textContent=errMsg(e)}
    return;
  }
  $("prNote").textContent="";
  output({pages:D.ledger({...doc,sub,now}),orient:"landscape",title:doc.title,file:`${doc.title.replace(/\s/g,"")}_${Y||"전체"}_${today()}.pdf`});
};

/* ---------- 미리보기 · 인쇄 · PDF ---------- */
const pvDlg=$("pvDlg");
function openPreview(doc){
  S.pv=doc;$("pvTitle").textContent=doc.title+" 미리보기";$("pvInfo").textContent=`A4 ${doc.orient==="landscape"?"가로":"세로"} · ${doc.pages.length}쪽`;
  const body=$("pvBody");body.innerHTML=doc.pages.join("");
  if(!pvDlg.open)pvDlg.showModal();fitPreview();$("pvPrint").focus();
}
function fitPreview(){const body=$("pvBody");const w=body.clientWidth-32;for(const s of body.querySelectorAll(".sheet")){s.style.zoom="";const sw=s.offsetWidth;s.style.zoom=sw>w?String(w/sw):""}}
addEventListener("resize",()=>{if(pvDlg.open)fitPreview()});
$("pvClose").onclick=()=>pvDlg.close();
$("pvPrint").onclick=()=>S.pv&&doPrint(S.pv);
$("pvPdf").onclick=()=>S.pv&&doPdf(S.pv,$("pvInfo"));
async function settle(root){try{await document.fonts.ready}catch{}await Promise.all([...root.querySelectorAll("img")].map(i=>i.decode?i.decode().catch(()=>{}):null))}
async function doPrint(doc){
  const root=$("printRoot");root.innerHTML=doc.pages.join("");
  $("pageStyle").textContent=`@page{size:A4 ${doc.orient};margin:0}`;
  document.body.classList.add("printing");await settle(root);
  window.print();
}
addEventListener("afterprint",()=>{document.body.classList.remove("printing");$("printRoot").innerHTML=""});
function loadScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
const LIB_H2C="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",LIB_PDF="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js";
async function doPdf(doc,noteEl){
  const say=t=>{if(noteEl)noteEl.textContent=t};
  say("PDF를 만드는 중… (처음에는 몇 초 걸려요)");
  try{await loadScript(LIB_H2C);await loadScript(LIB_PDF)}catch{say("PDF 도구를 불러오지 못했어요. [인쇄]에서 ‘PDF로 저장’을 골라 주세요.");return}
  const land=doc.orient==="landscape",W=land?297:210,H=land?210:297;
  const host=document.createElement("div");host.style.cssText="position:fixed;left:-12000px;top:0;background:#fff";host.innerHTML=doc.pages.join("");document.body.append(host);
  try{
    await settle(host);
    const pdf=new window.jspdf.jsPDF({orientation:land?"landscape":"portrait",unit:"mm",format:"a4",compress:true});
    const sheets=[...host.querySelectorAll(".sheet")];
    for(let i=0;i<sheets.length;i++){
      say(`PDF를 만드는 중… ${i+1} / ${sheets.length}쪽`);
      const c=await window.html2canvas(sheets[i],{scale:2,backgroundColor:"#ffffff",logging:false});
      if(i)pdf.addPage("a4",land?"landscape":"portrait");
      pdf.addImage(c.toDataURL("image/jpeg",0.92),"JPEG",0,0,W,H);
    }
    pdf.save(doc.file||"확인증.pdf");say("PDF 파일을 저장했어요.");
  }catch(e){say("PDF를 만들지 못했어요. [인쇄]에서 ‘PDF로 저장’을 골라 주세요.")}
  finally{host.remove()}
}


/* =================== 3판: 노트북 ON =================== */
const STAGES=["사용 중","점검 대기","지급 가능","수리 필요","불용 예정","배정 완료","승인 대기","지급 완료"];
const devTxt=f=>[f.model,f.asset_no&&"관리번호 "+f.asset_no,f.ip&&"IP "+f.ip].filter(Boolean).join(" · ")||f.device_id;
const hhmm=ms=>{const d=new Date(ms);return pad2(d.getHours())+":"+pad2(d.getMinutes())};
const PMODE="laptopPrintMode";
function output(doc){const m=ls.get(PMODE,"preview");if(m==="print")doPrint(doc);else if(m==="pdf"){openPreview(doc);doPdf(doc,$("pvInfo"))}else openPreview(doc)}
for(const r of document.querySelectorAll('input[name=pmode]')){r.checked=r.value===ls.get(PMODE,"preview");r.onchange=()=>ls.set(PMODE,r.value)}

/* 홈: 집계 숫자만 */
let sumT=0;
async function loadSum(){if(S.v<3)return renderSum();if(Date.now()-sumT<15000&&S.sum)return renderSum();sumT=Date.now();
  try{const x=await api({action:"summary"});if(x.ok){S.sum=x.sum;renderSum()}}catch{}}
function renderSum(){
  const box=$("sumSteps");box.replaceChildren();const m=S.sum;
  if(!m){box.append(mk("li",null,S.v>0&&S.v<3?"구글 시트 연결 코드를 3판으로 바꾸면 보여요.":"불러오는 중…"));$("sumAt").textContent="";return}
  const st=m.stages||{};
  const items=[["반납 완료",m.returned+"/"+m.staff,"go"],["점검 대기",st["점검 대기"],st["점검 대기"]?"hot":""],["지급 가능",st["지급 가능"],"go"],["배정 완료",st["배정 완료"]],["승인 대기",st["승인 대기"],st["승인 대기"]?"hot":""],["지급 완료",st["지급 완료"],"go"],["사용 중",st["사용 중"]],["수리·불용",(st["수리 필요"]||0)+(st["불용 예정"]||0)]];
  if(m.waiting!==undefined)items.splice(1,0,["반납 승인 대기",m.waiting,m.waiting?"hot":""]);
  if(m.newcomers!==undefined)items.unshift(["신규 등록",m.newcomers,m.newcomers?"hot":""]);
  for(const [k,v,c] of items){const li=mk("li",c||""),a=mk("a","stepGo");const [href,stage]=sumTarget(k);a.href=href;a.title=S.admin?`${k} 기기 보기`:"눌러서 이동";
    a.onclick=()=>{S.stage=stage;if(S.admin&&k==="반납 승인 대기")setF("wait");if(location.hash===href)route()};a.append(mk("span",null,k),mk("b",null,String(v??0)));li.append(a);box.append(li)}
  $("sumAt").textContent=`기기 ${m.devices}대 · ${String(m.at||"").slice(5,16).replace("-","/")} 기준`;
}
/* 🙋 새로 오신 선생님: 이름 등록 + 수령 체크 */
const V6MSG=()=>S.admin?"관리자 안내: 구글 시트 서버에 새 코드(Code_6판.gs)를 배포해야 노트북 받기 등록이 저장돼요. 배포하면 이 안내는 사라져요.":"지금은 등록을 저장할 수 없어요. 교육정보부에 말씀해 주시면 바로 기록해 드려요.";
function nwWarn(){const w=$("nwWarn");if(!w)return;const show=S.admin&&S.v>0&&S.v<6;w.hidden=!show;if(show)w.textContent=V6MSG()}
$("nwForm").onsubmit=async e=>{e.preventDefault();const name=$("nwName").value.trim(),dept=$("nwDept").value.trim();$("nwErr").textContent="";
  if(norm(name).length<2){$("nwErr").textContent=ERR.bad_name;$("nwName").focus();return}
  if(!$("nwGot").checked){$("nwErr").textContent=ERR.not_received;return}
  $("nwOk").disabled=true;
  try{
    // 1) 명단에 같은 이름이 있고 교육정보부가 배정해 둔 노트북이 있으면 → 기존 수령 서명 창
    let hit=null,m=null;
    try{const fx=await api({action:"find",q:name});const hs=fx.ok?(fx.rows||[]).filter(r=>norm(r.name)===norm(name)):[];
      if(hs.length===1){hit=hs[0];m=await api({action:"my_assign",id:hit.id,name})}}catch{m=null}
    if(m&&m.ok&&m.assign){if(m.pending){$("nwErr").textContent=ERR.already_signed;return}
      openReceive(hit);$("rName").value=name;await rVerify();$("rNameMsg").textContent="교육정보부가 배정해 둔 노트북이 있어요. 확인하고 서명해 주세요.";return}
    // 2) 아니면 신규 등록 (6판 서버)
    if(S.v>0&&S.v<6){$("nwErr").textContent=V6MSG();return}
    const x=await api({action:"newcomer",name,dept,memo:$("nwMemo").value.trim(),received:true});if(!x.ok)throw x;
    $("nwDoneName").textContent=name;$("nwForm").hidden=true;$("nwDone").hidden=false;sumT=0;if(S.admin)load()}
  catch(e){$("nwErr").textContent=e&&e.error==="unknown_action"||e&&e.error==="not_admin"?V6MSG():e&&e.error?(ERR[e.error]||errMsg(e)):"연결하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."}finally{$("nwOk").disabled=false}};
$("nwAgain").onclick=()=>{for(const id of ["nwName","nwDept","nwMemo"])$(id).value="";$("nwGot").checked=false;$("nwDone").hidden=true;$("nwForm").hidden=false;$("nwName").focus()};
function renderNew(){
  const box=$("nwBox");if(!box)return;const wait=S.newcomers.filter(n=>n.state==="대기"),done=S.newcomers.filter(n=>n.state==="완료");
  box.hidden=!S.admin||(!wait.length&&!done.length);$("nwCount").textContent=`기다리는 ${wait.length}명`+(done.length?` · 연결 끝 ${done.length}명`:"");
  const ul=$("nwList");ul.replaceChildren();
  for(const n of wait){const li=mk("li","nwItem");li.append(mk("b",null,n.name),mk("span","sd",[n.dept,String(n.at).slice(5,16),n.memo&&"메모: "+n.memo].filter(Boolean).join(" · ")));
    const act=mk("div","act");const b1=mk("button","small primary","연결하기");b1.type="button";b1.onclick=()=>openLink(n);
    const b2=mk("button","small danger","취소");b2.type="button";b2.onclick=async()=>{if(!confirm(`${n.name} 선생님 등록을 취소할까요?`))return;const x=await flowAct({action:"newcomer_cancel",nid:n.nid,by:ls.get("laptopIssuer")},"등록을 취소했어요.")};
    act.append(b1,b2);li.append(act);ul.append(li)}
  for(const n of done.slice(-5).reverse()){const li=mk("li","nwItem done");li.append(mk("b",null,n.name+" ✓"),mk("span","sd",`${n.mode==="이관"?"이관":"기기 체크"} · ${n.device||n.device_id}${n.from_name?" · 이전 "+n.from_name:""} · ${String(n.done_at).slice(5,16)}`));ul.append(li)}
}
const nlDlg=$("nlDlg");let nlCur=null,nlFrom=null;
const nlMode=()=>nlDlg.querySelector('input[name=nlMode]:checked').value;
function nlSync(){const t=nlMode()==="transfer";$("nlT").hidden=!t;$("nlC").hidden=t;$("nlOk").disabled=t?!nlFrom:!$("nlDev").value}
for(const r of nlDlg.querySelectorAll('input[name=nlMode]'))r.onchange=nlSync;
$("nlDev").onchange=nlSync;
function openLink(n){nlCur=n;nlFrom=null;$("nlWho").textContent=`${n.name} 선생님 (${n.dept||"부서 미기재"}) · 등록 ${String(n.at).slice(5,16)}${n.memo?" · 메모: "+n.memo:""}`;
  nlDlg.querySelector('input[value=transfer]').checked=true;$("nlQ").value="";$("nlSug").replaceChildren();$("nlFrom").textContent="";$("nlErr").textContent="";$("nlBy").value=ls.get("laptopIssuer");
  const sel=$("nlDev");sel.replaceChildren(new Option("노트북을 골라 주세요",""));
  const free=S.flow.filter(f=>["지급 가능","점검 대기","수리 필요"].includes(f.stage));
  for(const f of free){const rt=S.returns.filter(x=>x.key===(f.ledger_key||f.device_id)).pop();sel.append(new Option(`${devTxt(f)} · ${f.stage}${rt?" · 이전 사용: "+rt.name:""}`,f.device_id))}
  if(!free.length)sel.append(new Option("고를 수 있는 노트북이 없어요 (반납·보관 중인 기기 없음)",""));
  nlSync();nlDlg.showModal();$("nlQ").focus()}
$("nlQ").oninput=()=>{const q=norm($("nlQ").value).toLowerCase(),box=$("nlSug");box.replaceChildren();if(!q)return;
  const rows=sorted().filter(r=>norm(r.name).includes(q)||chos(norm(r.name)).includes(q)||norm(r.dept).toLowerCase().includes(q)).slice(0,10);
  for(const r of rows){const hold=S.flow.find(z=>z.holder_id===r.id&&HOLD(z));const b=mk("button");b.type="button";
    b.append(mk("span",null,r.name),mk("span","sd",[r.dept,hold?devTxt(hold):"쓰는 노트북 없음"].filter(Boolean).join(" · ")));
    b.onclick=()=>{nlFrom=r;$("nlFrom").textContent=`${r.name} 선생님`+(hold?` · ${devTxt(hold)}을(를) 넘겨받아요.`:" — 쓰고 있는 노트북이 기록에 없어요. 기기 체크를 써 주세요.");nlSync()};box.append(b)}};
$("nlCancel").onclick=()=>nlDlg.close();
$("nlForm").onsubmit=async e=>{e.preventDefault();if(!nlCur)return;const by=$("nlBy").value.trim();ls.set("laptopIssuer",by);
  const t=nlMode()==="transfer",body={action:"newcomer_link",nid:nlCur.nid,mode:t?"transfer":"check",by};
  if(t){if(!nlFrom)return;body.from_tid=nlFrom.id}else{body.device_id=$("nlDev").value;if(!body.device_id)return}
  const q=t?`${nlFrom.name} 선생님 노트북을 ${nlCur.name} 선생님에게 이관할까요?\n${nlFrom.name} 선생님은 '이관'으로 반납 처리돼요.`:`고른 노트북을 ${nlCur.name} 선생님에게 지급한 것으로 기록할까요?`;
  if(!confirm(q))return;$("nlOk").disabled=true;$("nlErr").textContent="";pending++;note("저장하는 중…");
  try{const x=await adm(body);if(!x.ok)throw x;nlDlg.close();note(`${nlCur.name} 선생님 지급 기록을 완성했어요.${x.from?" (이전 사용: "+x.from+")":""}`);await load()}
  catch(e2){$("nlErr").textContent=e2&&e2.error?(ERR[e2.error]||errMsg(e2))+(e2.detail?` (${e2.detail})`:""):"저장하지 못했어요."}finally{pending--;nlSync()}};

/* 흐름 숫자를 누르면 그 화면으로: 관리자는 기기 흐름(그 단계만), 일반 화면은 반납·받기 */
function sumTarget(k){const st={"점검 대기":"점검 대기","지급 가능":"지급 가능","배정 완료":"배정 완료","승인 대기":"승인 대기","지급 완료":"지급 완료","사용 중":"사용 중","수리·불용":"수리 필요"}[k]||"";
  if(k==="반납 완료"||k==="반납 승인 대기")return [S.admin?"#status":"#return",""];
  if(k==="신규 등록")return [S.admin?"#flow":"#receive",""];
  if(!S.admin&&(k==="배정 완료"||k==="승인 대기"))return ["#receive",""];
  return ["#flow",st]}
$("hCert").onclick=()=>{S.homeCert=true};
for(const a of document.querySelectorAll(".how a[data-st]"))a.onclick=()=>{S.stage=a.dataset.st;if(location.hash==="#flow")route()};

/* 🎁 노트북 받기: 이름 찾기 */
let rT=0,rSeq=0;
async function findFor(q,box,onPick,big){
  q=norm(q).toLowerCase();box.replaceChildren();
  if(q.length<2){if(q.length===1)box.append(mk("span","hint","두 글자 이상 입력해 주세요."));return}
  const my=++rSeq;box.append(mk("span","hint","찾는 중…"));
  let rows;try{const x=await api({action:"find",q});if(my!==rSeq)return;rows=x.ok?x.rows:[]}catch{box.replaceChildren(mk("span","hint","연결하지 못했어요."));return}
  box.replaceChildren();if(!rows.length){box.append(mk("span","hint","찾는 이름이 없어요."));return}
  for(const r of rows){const b=mk("button",big?"kCard":null);b.type="button";b.append(mk("span",big?"kn":null,r.name),mk("span",big?"kd":"sd",r.dept||""));b.onclick=()=>onPick(r);box.append(b)}
}


/* 수령 서명 창 */
const rDlg=$("rDlg"),rPadS=makePad($("rPad"),()=>rCheck());let rCur=null,rChecked="";
$("rPadClr").onclick=()=>rPadS.reset();
$("rChecks").append(...D.ISSUE_CK.map(([k,t])=>{const l=mk("label","chk");const c=mk("input");c.type="checkbox";c.dataset.k=k;c.onchange=rCheck;l.append(c," "+t);return l}));
function kioskTok(){try{const k=JSON.parse(sessionStorage.getItem("laptopKiosk")||"null");return k&&k.exp>Date.now()?k.token:""}catch{return ""}}
function openReceive(t){
  rCur={...t,assign:null};rChecked="";
  $("rTitle").textContent=`${t.name} 선생님 노트북 받기`;$("rName").value="";$("rCode").value="";$("rErr").textContent="";
  for(const c of $("rChecks").querySelectorAll("input"))c.checked=false;
  $("rSteps").hidden=true;$("rNone").hidden=true;$("rOk").hidden=true;
  $("rCodeBox").hidden=true;$("rSessBox").hidden=true;
  if(!rDlg.open)rDlg.showModal();rCheck();$("rName").focus();
}
async function rVerify(){
  const v=$("rName").value.trim();if(!rCur||norm(v)!==norm(rCur.name)||rChecked===norm(v))return;
  rChecked=norm(v);$("rNameMsg").className="hint";$("rNameMsg").textContent="배정 정보를 불러오는 중…";
  let x;try{x=await api({action:"my_assign",id:rCur.id,name:v})}catch{rChecked="";$("rNameMsg").textContent="연결하지 못했어요.";return}
  if(!x.ok){rChecked="";$("rNameMsg").className="no";$("rNameMsg").textContent=errMsg(x);return}
  $("rNameMsg").className="ok";$("rNameMsg").textContent="이름이 확인됐어요.";
  if(!x.assign||x.pending){$("rNone").hidden=false;$("rNoneMsg").textContent=x.pending?ERR.already_signed:ERR.no_assign;return}
  rCur.assign=x.assign;const a=x.assign;
  infoRows($("rDev"),[["기기",devTxt(a)],["기기 고유번호",a.device_id],["지급 물품",itemsTxt(a.items,a.items_etc)],["기기 상태",a.condition],["지급(예정)일",a.issue_date?D.krDate(a.issue_date):"승인하는 날"],["특이사항",a.note]]);
  $("rSteps").hidden=false;$("rOk").hidden=false;rPadS.reset();rCheck();
}
function rCheck(){
  if(!rCur)return;const v=$("rName").value.trim();
  if(v&&norm(v)!==norm(rCur.name)){$("rNameMsg").className="no";$("rNameMsg").textContent="명단의 이름과 달라요."}
  $("rPadMsg").textContent=rPadS.inked()?"서명했어요.":"손가락이나 마우스로 써 주세요.";
  if($("rSteps").hidden){$("rOk").disabled=true;$("rNeed").textContent="";return}
  const need=[];
  if([...$("rChecks").querySelectorAll("input")].some(c=>!c.checked))need.push("확인 사항 5개");
  if(!rPadS.inked())need.push("서명");
  $("rNeed").textContent=need.length?"남은 단계: "+need.join(", "):"모두 됐어요. ‘수령 서명 보내기’를 눌러 주세요.";$("rNeed").className=need.length?"hint":"ok";$("rOk").disabled=need.length>0;
}
$("rName").oninput=()=>{rCheck();rVerify()};$("rCode").oninput=()=>{$("rCode").value=$("rCode").value.replace(/\D/g,"").slice(0,6);rCheck()};
$("rCancel").onclick=()=>rDlg.close();
$("rForm").onsubmit=async e=>{
  e.preventDefault();rCheck();if(!rCur||$("rOk").disabled)return;
  const ck={};for(const c of $("rChecks").querySelectorAll("input"))ck[c.dataset.k]=c.checked;
  $("rOk").disabled=true;$("rErr").textContent="보내는 중…";
  try{const x=await api({action:"receive",id:rCur.id,name:$("rName").value.trim(),code:$("rCode").value,session:kioskTok(),data:{sig:rPadS.data(),checks:ck}});
    if(!x.ok)throw x;rDlg.close();$("rErr").textContent="";showDone("issue",x.rec,false,true);if(S.admin)load();sumT=0}
  catch(err){$("rErr").textContent=errMsg(err);$("rOk").disabled=false}
};

/* 🔄 기기 흐름 (관리자) */
function stageCount(){const c={};for(const s of STAGES)c[s]=0;for(const f of S.flow)c[f.stage]=(c[f.stage]||0)+1;return c}
function renderFlow(){
  if(!S.admin)return;const c=stageCount(),bar=$("stageBar");bar.replaceChildren();
  for(const s of ["",...STAGES]){const b=mk("button");b.type="button";b.append(s||"전체",mk("b",null,String(s?c[s]:S.flow.length)));b.setAttribute("aria-pressed",String(S.stage===s));b.onclick=()=>{S.stage=s;renderFlow()};bar.append(b)}
  $("mFlowBadge")&&($("mFlowBadge").textContent=c["점검 대기"]+c["승인 대기"]||"");
  const q=S.fq.toLowerCase(),ul=$("flowList");ul.replaceChildren();
  const rank=s=>({"승인 대기":0,"점검 대기":1,"배정 완료":2,"지급 가능":3,"수리 필요":4,"불용 예정":5,"지급 완료":6,"사용 중":7})[s]??9;
  const list=S.flow.filter(f=>(!S.stage||f.stage===S.stage)&&(!q||[f.device_id,devTxt(f),f.holder,f.assign_name,f.note].join(" ").toLowerCase().includes(q)))
    .sort((a,b)=>rank(a.stage)-rank(b.stage)||String(a.ip||a.device_id).localeCompare(String(b.ip||b.device_id),"ko",{numeric:true}));
  $("fCount").textContent=`${list.length}대`;
  for(const f of list.slice(0,300))ul.append(flowCard(f));
  const ss=S.sessions;$("sessInfo").textContent=ss.length?`열린 현장 접수: ${ss.map(x=>`${x.label} (~${hhmm(x.expires)})`).join(", ")}`:"열린 현장 접수가 없어요.";
}
$("fq").oninput=e=>{S.fq=e.target.value.trim();renderFlow()};
$("bFlowReload").onclick=()=>{note("불러오는 중…");load()};
function flowCard(f){
  const li=mk("li","fc");li.dataset.s=f.stage;
  if(f.stage==="배정 완료"){li.classList.add("fcEdit");li.tabIndex=0;li.title="눌러서 배정 수정";
    li.onclick=e=>{if(!e.target.closest("button,a"))openAssign(f,true)};li.onkeydown=e=>{if(e.target===li&&(e.key==="Enter"||e.key===" ")){e.preventDefault();openAssign(f,true)}}}
  const top=mk("div","fcTop");top.append(mk("span","fcDev",devTxt(f)),mk("span","fcId",f.device_id),mk("span","fcSt",f.stage));
  const who=[];
  if(HOLD(f)&&f.holder)who.push("사용자 "+f.holder);
  if(f.assign_name&&["배정 완료","승인 대기"].includes(f.stage))who.push("배정 "+f.assign_name+(f.plan&&f.plan.issue_date?` · ${fmtDay(f.plan.issue_date)} 지급 예정`:""));
  if(f.stage==="점검 대기"&&f.return_date){const rt=S.returns.find(x=>x.rid===f.return_rid);who.push(`반납 ${f.return_date}${rt?` · ${rt.name}`:""}${rt&&(rt.missing||[]).length?" · 누락 "+rt.missing.join(","):""}${rt&&rt.damage&&rt.damage.condition==="issue"?" · 파손/고장: "+(rt.damage.issue||"있음"):""}`)}
  if(f.inspect&&["지급 가능","수리 필요","불용 예정","배정 완료"].includes(f.stage))who.push(`점검 ${String(f.inspect_at||"").slice(5,10)} ${f.inspector||""}${f.inspect.note?" · "+f.inspect.note:""}`);
  if(f.stage==="승인 대기")who.push("수령 서명 "+String(f.sign_at||"").slice(5,16));
  if(f.stage==="배정 완료")who.push("선생님 수령 서명 기다리는 중");
  if(f.note)who.push("메모 "+f.note);
  const act=mk("div","act");const B=(t,fn,cls)=>{const b=mk("button","small"+(cls?" "+cls:""),t);b.type="button";b.onclick=fn;act.append(b)};
  if(["점검 대기","수리 필요"].includes(f.stage))B("점검하기",()=>openInspect(f),"primary");
  if(f.stage==="지급 가능"){B("배정하기",()=>openAssign(f),"primary");B("다시 점검",()=>openInspect(f))}
  if(f.stage==="배정 완료"){B("배정 수정",()=>openAssign(f,true),"primary");B("배정 취소",()=>flowAct({action:"unassign",device_id:f.device_id},"배정을 취소했어요.","배정을 취소할까요?"),"danger")}
  if(f.stage==="승인 대기"){B("수령 서명 보기",()=>showRecords("issue",[f.issue_rid],"지급 확인증 (승인 대기)"));B("최종 승인",()=>approve(f),"primary");B("반려",()=>{const r=prompt("반려 사유를 적어 주세요 (선생님이 다시 서명해야 해요)","");if(r!==null)flowAct({action:"reject",device_id:f.device_id,reason:r},"반려했어요. 선생님이 노트북 받기에서 다시 서명하면 돼요.")},"danger")}
  if(f.stage==="지급 완료"&&f.issue_rid)B("지급 확인증",()=>showRecords("issue",[f.issue_rid],"지급 확인증"));
  B("이력",()=>toggleLog(f,li));
  B("메모",()=>{const v=prompt("이 기기 메모",f.note||"");if(v!==null)flowAct({action:"flow_note",device_id:f.device_id,note:v},"메모를 저장했어요.")});
  li.append(top,mk("div","fcWho",who.join(" · ")||" "),act);
  if(S.logs.has(f.device_id))li.append(logBox(S.logs.get(f.device_id)));
  return li;
}
const HOLD=f=>f.stage==="사용 중"||f.stage==="지급 완료";
function logBox(rows){const d=mk("div","fcLog");for(const r of rows)d.append(mk("div",null,`${String(r.at).slice(5,16)} · ${r.from||"처음"} → ${r.to} · ${r.by||""}${r.detail?" · "+r.detail:""}`));if(!rows.length)d.append(mk("div",null,"이력이 없어요."));return d}
async function toggleLog(f,li){if(S.logs.has(f.device_id)){S.logs.delete(f.device_id);renderFlow();return}
  try{const x=await adm({action:"flowlog",device_id:f.device_id});if(!x.ok)throw x;S.logs.set(f.device_id,x.rows);renderFlow()}catch(e){note(errMsg(e))}}
async function flowAct(body,okMsg,ask){
  if(ask&&!confirm(ask))return null;pending++;note("저장하는 중…");
  try{const x=await adm(body);if(!x.ok)throw x;note(okMsg);await load();return x}catch(e){note(errMsg(e));alert(errMsg(e));return null}finally{pending--}
}
/* 점검 */
const inDlg=$("inDlg");let inCur=null;
function openInspect(f){inCur=f;$("inDev").textContent=`${devTxt(f)} · ${f.device_id} · 지금 단계: ${f.stage}`;for(const c of inDlg.querySelectorAll("input[type=checkbox]"))c.checked=false;
  inDlg.querySelector('input[name=inRes][value=ok]').checked=true;$("inBy").value=ls.get("laptopReceiver");$("inNote").value="";$("inErr").textContent="";inDlg.showModal()}
$("inCancel").onclick=()=>inDlg.close();
$("inForm").onsubmit=async e=>{e.preventDefault();if(!inCur)return;const ck={};for(const c of inDlg.querySelectorAll("input[type=checkbox]"))ck[c.dataset.k]=c.checked;
  const res=inDlg.querySelector('input[name=inRes]:checked').value;
  if(res==="ok"&&Object.values(ck).some(v=>!v)){$("inErr").textContent="지급 가능으로 하려면 점검 항목 4개를 모두 확인해 주세요.";return}
  ls.set("laptopReceiver",$("inBy").value.trim());
  const x=await flowAct({action:"inspect",device_id:inCur.device_id,result:res,checks:ck,inspector:$("inBy").value.trim(),note:$("inNote").value.trim()},"점검을 저장했어요.");if(x)inDlg.close()};
/* 배정 */
const asDlg=$("asDlg");let asCur=null,asWho=null;
$("asItems").append(...ITEMS.map(x=>{const l=mk("label","chk");const c=mk("input");c.type="checkbox";c.value=x;l.append(c," "+x);return l}));
let asEdit=null;
function openAssign(f,edit){asCur=f;asWho=null;asEdit=edit?{tid:f.assign_id,name:f.assign_name,plan:{...(f.plan||{})}}:null;
  $("asTitle").textContent=edit?"배정 수정":"노트북 배정";$("asOk").textContent=edit?"수정 저장":"배정하기";
  $("asDev").textContent=`${devTxt(f)} · ${f.device_id}`+(edit?` · 지금 배정: ${f.assign_name||""} 선생님`:"");$("asQ").value="";$("asSug").replaceChildren();$("asWho").textContent="";$("asErr").textContent="";
  const p=edit?asEdit.plan:{};const its=edit&&Array.isArray(p.items)?p.items:["노트북","충전기"];
  for(const c of $("asItems").querySelectorAll("input"))c.checked=its.includes(c.value);$("asEtc").value=p.items_etc||"";$("asDate").value=p.issue_date||"";$("asIssuer").value=p.issuer||ls.get("laptopIssuer");$("asCond").value=p.condition||"양호";$("asNote").value=p.note||"";
  if(edit){const r=S.rows.get(f.assign_id);asWho=r||{id:f.assign_id,name:f.assign_name,dept:""};$("asWho").textContent=`${asWho.name} 선생님 (${asWho.dept||""}) — 다른 선생님으로 바꾸려면 위에서 찾아 고르세요.`}
  $("asOk").disabled=!edit;asDlg.showModal();$("asQ").focus()}
const busy=id=>S.flow.find(z=>z.assign_id===id&&["배정 완료","승인 대기"].includes(z.stage));
$("asQ").oninput=()=>{const q=norm($("asQ").value).toLowerCase(),box=$("asSug");box.replaceChildren();if(!q)return;
  const rows=sorted().filter(r=>r.status!=="skip"&&(norm(r.name).includes(q)||chos(norm(r.name)).includes(q)||norm(r.dept).toLowerCase().includes(q))).slice(0,10);
  for(const r of rows){const hold=S.flow.find(z=>z.holder_id===r.id&&HOLD(z)),b2=busy(r.id);const b=mk("button");b.type="button";
    b.append(mk("span",null,r.name),mk("span","sd",[r.dept,r.status==="in"?"반납 완료":hold?"쓰던 기기 미반납":"",b2?"이미 배정됨":""].filter(Boolean).join(" · ")));
    b.onclick=()=>{asWho=r;$("asWho").textContent=`${r.name} 선생님 (${r.dept||""})`+(hold?" — 아직 쓰던 노트북을 반납하지 않았어요.":"");$("asOk").disabled=false};box.append(b)}};
$("asCancel").onclick=()=>asDlg.close();
$("asForm").onsubmit=async e=>{e.preventDefault();if(!asCur||!asWho)return;ls.set("laptopIssuer",$("asIssuer").value.trim());
  const plan={items:[...$("asItems").querySelectorAll("input:checked")].map(c=>c.value),items_etc:$("asEtc").value.trim(),issue_date:$("asDate").value,issuer:$("asIssuer").value.trim(),condition:$("asCond").value,note:$("asNote").value.trim()};
  if(asEdit){await saveEdit(plan);return}
  let x=await flowAct({action:"assign",device_id:asCur.device_id,tid:asWho.id,plan},`${asWho.name} 선생님에게 배정했어요.`);
  if(!x&&confirm("쓰던 노트북을 반납하기 전에 새 노트북을 먼저 배정할까요? (교체 지급일 때만)"))x=await flowAct({action:"assign",device_id:asCur.device_id,tid:asWho.id,plan,force:true},`${asWho.name} 선생님에게 배정했어요.`);
  if(x){asDlg.close();note(`${asWho.name} 선생님에게 배정했어요. 선생님이 ‘노트북 받기’에서 이름을 입력하고 서명하면 승인 대기로 올라와요.`)}};
/* 배정 수정: 서버의 '배정 취소'와 '배정'을 차례로 불러요. 새 배정이 안 되면 원래 배정을 되살려요. */
const samePlan=(a,b)=>JSON.stringify([a.items||[],a.items_etc||"",a.issue_date||"",a.issuer||"",a.condition||"",a.note||""])===JSON.stringify([b.items||[],b.items_etc||"",b.issue_date||"",b.issuer||"",b.condition||"",b.note||""]);
async function saveEdit(plan){
  const ed=asEdit,dev=asCur.device_id,who=asWho;
  if(who.id===ed.tid&&samePlan(plan,ed.plan)){asDlg.close();note("바뀐 내용이 없어요.");return}
  const msg=who.id===ed.tid?`${who.name} 선생님 배정 내용을 고칠까요?`:`배정을 ${ed.name} 선생님에서 ${who.name} 선생님으로 바꿀까요?`;
  if(!confirm(msg))return;
  pending++;note("저장하는 중…");$("asOk").disabled=true;$("asErr").textContent="";
  try{
    let x=await adm({action:"unassign",device_id:dev});if(!x.ok)throw x;
    x=await adm({action:"assign",device_id:dev,tid:who.id,plan});
    if(!x.ok&&x.error==="not_returned_yet"&&confirm(`${who.name} 선생님은 아직 쓰던 노트북을 반납하지 않았어요. 그래도 배정할까요? (교체 지급일 때만)`))x=await adm({action:"assign",device_id:dev,tid:who.id,plan,force:true});
    if(!x.ok){const why=errMsg(x);const back=await adm({action:"assign",device_id:dev,tid:ed.tid,plan:ed.plan,force:true}).catch(()=>({ok:false}));
      $("asErr").textContent=why+(back.ok?` 원래 배정(${ed.name} 선생님)은 그대로 두었어요.`:" 원래 배정도 되살리지 못했어요. 기기 흐름에서 이 노트북을 다시 배정해 주세요.");return}
    asDlg.close();note(who.id===ed.tid?`${who.name} 선생님 배정 내용을 고쳤어요.`:`${who.name} 선생님으로 배정을 바꿨어요.`);
  }catch(e){$("asErr").textContent=errMsg(e)}
  finally{pending--;$("asOk").disabled=false;await load()}
}
/* 확인코드 */
const codeDlg=$("codeDlg");let codeTxt="";
async function makeCode(f){
  const x=await flowAct({action:"code",device_id:f.device_id},"확인코드를 만들었어요.");if(!x)return;
  $("codeWho").textContent=`${x.name} 선생님 · ${devTxt(f)}`;$("codeNum").textContent=x.code.replace(/(\d{3})(\d{3})/,"$1 $2");$("codeExp").textContent=`${hhmm(x.expires)}까지 (20분)`;$("codeNote").textContent="";
  codeTxt=`[교육정보부] ${x.name} 선생님 노트북 수령 확인코드: ${x.code}\n${hhmm(x.expires)}까지 한 번만 쓸 수 있어요.\n노트북 ON(${location.origin+location.pathname}#receive)에서 이름을 찾고 코드를 넣은 뒤 서명해 주세요.`;
  $("codeSms").href=`sms:?&body=${encodeURIComponent(codeTxt)}`;codeDlg.showModal();
}
$("codeCopy").onclick=async()=>{try{await navigator.clipboard.writeText(codeTxt);$("codeNote").textContent="복사했어요."}catch{$("codeNote").textContent="복사하지 못했어요. 숫자를 직접 알려 주세요."}};
$("codeClose").onclick=()=>codeDlg.close();
/* 최종 승인 */
async function approve(f){const by=ls.get("laptopIssuer")||"";
  if(!confirm(`${f.assign_name} 선생님 · ${devTxt(f)}\n수령 서명을 확인했고 지급을 최종 승인할까요?`))return;
  const x=await flowAct({action:"approve",device_id:f.device_id,approver:by},`${f.assign_name} 선생님 지급을 최종 승인했어요.`);if(x)showDone("issue",x.rec,false)}
$("bSync").onclick=async()=>{const x=await flowAct({action:"sync"},"반납 기록과 대장을 다시 맞췄어요.");if(x)note(`다시 맞추기: 새 기기 ${x.added}대, 점검 대기로 옮김 ${x.moved}대`)};
$("bSessEnd").onclick=async()=>{const x=await flowAct({action:"session_end_all"},"현장 접수를 모두 끝냈어요.","열린 현장 접수(키오스크)를 모두 끝낼까요?");if(x)note(`현장 접수 ${x.ended}곳을 끝냈어요.`)};
/* CSV · 현황표 */
function flowDoc(all){const fs=S.flow.filter(f=>all||!S.stage||f.stage===S.stage);
  return {title:"노트북 ON 기기 흐름 현황표",cols:[{h:"연번",w:11,c:1},{h:"기기 고유번호",w:30,c:1},{h:"기기(모델·관리번호·IP)",w:62},{h:"단계",w:22,c:1},{h:"사용자/배정",w:28,c:1},{h:"반납일",w:22,c:1},{h:"점검",w:40},{h:"최근 변경",w:30,c:1},{h:"메모",w:32}],
    rows:fs.map((f,i)=>[i+1,e2(f.device_id),e2(devTxt(f)),e2(f.stage),e2(HOLD(f)?f.holder:f.assign_name||""),e2(f.return_date||""),e2(f.inspect?`${f.inspect.result||""} ${String(f.inspect_at||"").slice(0,10)} ${f.inspector||""}`:""),e2(String(f.updated||"").slice(0,16)),e2(f.note||"")])}}
$("bFlowPrint").onclick=()=>{const d=flowDoc();output({pages:D.ledger({...d,sub:S.stage||"전체 단계",now:nowStamp()}),orient:"landscape",title:d.title,file:`기기흐름현황표_${today()}.pdf`})};
$("bFlowCsv").onclick=()=>{const q=v=>{v=v==null?"":String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=["기기 고유번호","모델","관리번호","IP","단계","사용자","배정","반납일","점검일","점검자","점검 결과","수령 서명","최종 승인","승인자","메모"];
  const rows=S.flow.map(f=>[f.device_id,f.model,f.asset_no,f.ip,f.stage,HOLD(f)?f.holder:"",f.assign_name,f.return_date,f.inspect_at,f.inspector,f.inspect&&f.inspect.result,f.sign_at,f.approve_at,f.approver,f.note]);
  const text=[head,...rows].map(a=>a.map(q).join(",")).join("\r\n");
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+text],{type:"text/csv;charset=utf-8"}));a.download=`노트북ON_기기흐름_${today()}.csv`;document.body.append(a);a.click();a.remove();note("기기 흐름 CSV를 저장했어요.")}catch{note("CSV를 저장하지 못했어요.")}};

/* 현장 키오스크 (세션) */
let k2Mode="return",k2Idle=0;
$("bSession").onclick=async()=>{
  const h=prompt("현장 접수(키오스크)를 몇 시간 열까요? (1~10시간)\n열면 이 화면은 관리자 모드가 꺼지고, 선생님들이 확인코드 없이 반납·수령 서명을 할 수 있어요.","4");if(h===null)return;
  const lab=prompt("접수 장소 이름","교육정보부 접수대");if(lab===null)return;
  const x=await flowAct({action:"session_start",hours:+h||4,label:lab},"현장 접수를 열었어요.");if(!x)return;
  try{sessionStorage.setItem("laptopKiosk",JSON.stringify({token:x.token,exp:x.expires}))}catch{}
  setAdmin(false);openK2();
};
function openK2(){const k=kioskTok();if(!k)return;$("kiosk2").hidden=false;document.body.style.overflow="hidden";resetK2();
  try{const e=JSON.parse(sessionStorage.getItem("laptopKiosk")).exp;$("k2Exp").textContent=`${hhmm(e)}까지`}catch{}}
function resetK2(){k2Mode="return";$("k2q").value="";$("k2Grid").replaceChildren();setK2Mode("return");for(const d of document.querySelectorAll("dialog[open]"))d.close();$("k2q").focus()}
function setK2Mode(m){k2Mode=m;for(const b of document.querySelectorAll(".k2Btn"))b.setAttribute("aria-pressed",String(b.dataset.m===m));
  $("k2Hint").textContent=m==="return"?"반납할 선생님 이름을 두 글자 이상 입력하고 이름을 눌러 주세요.":"노트북을 받을 선생님 이름을 입력하고 이름을 눌러 주세요. (이름 입력과 서명만 하면 돼요)";$("k2q").oninput()}
for(const b of document.querySelectorAll(".k2Btn"))b.onclick=()=>setK2Mode(b.dataset.m);
$("k2q").oninput=()=>{clearTimeout(rT);rT=setTimeout(()=>findFor($("k2q").value,$("k2Grid"),r=>{if(!kioskTok()){closeK2(true);return}k2Mode==="return"?openReturn(r):openReceive(r)},true),250)};
async function closeK2(expired){const t=kioskTok();
  if(!expired&&!confirm("현장 접수를 끝낼까요? 다시 열려면 관리자 모드가 필요해요."))return;
  if(t)try{await api({action:"session_end",token:t})}catch{}
  try{sessionStorage.removeItem("laptopKiosk")}catch{}$("kiosk2").hidden=true;document.body.style.overflow="";location.hash="#home";note(expired?"현장 접수 시간이 끝났어요.":"현장 접수를 끝냈어요.")}
$("k2End").onclick=()=>closeK2(false);
for(const ev of ["pointerdown","keydown"])addEventListener(ev,()=>{k2Idle=Date.now()},true);
setInterval(()=>{if($("kiosk2").hidden)return;if(!kioskTok()){closeK2(true);return}if(k2Idle&&Date.now()-k2Idle>120000){k2Idle=0;resetK2()}},5000);
$("okClose").addEventListener("click",()=>{if(!$("kiosk2").hidden)setTimeout(resetK2,50)});

/* ---------- 시작 ---------- */
(async()=>{
  route();
  try{const x=await api({action:"ping"});S.v=x&&x.v||1}catch{S.v=-1}
  if(S.v<3){$("banner").hidden=false;$("banner").textContent=S.v<0?"구글 시트에 연결하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.":"관리자 안내: 구글 시트 연결 코드(Apps Script)를 3판으로 바꿔야 노트북 받기·기기 흐름이 동작해요.";
    if(S.v>0){$("banner").classList.add("admOnly");document.body.classList.add("v2");if(["","#","#home","#receive","#flow"].includes(location.hash))location.replace("#return")}}
  nwWarn();
  if(S.v>=3)loadSum();
  if(kioskTok()){try{const x=await api({action:"session_check",token:kioskTok()});if(x.live){openK2();return}}catch{}try{sessionStorage.removeItem("laptopKiosk")}catch{}}
  let pw="";try{pw=sessionStorage.getItem("laptopPw")||""}catch{}
  if(pw&&S.v>=2){try{const x=await api({action:"login",pw});if(x.ok){setAdmin(true,pw);return}}catch{}}
  if(S.v>=2)note("반납, 노트북 받기, 내 확인증 중에서 골라 주세요.");
  try{if(S.v>=2){const x=await api({action:"cfg"});if(x.ok)S.cfg=x.cfg}}catch{}
})();
}
