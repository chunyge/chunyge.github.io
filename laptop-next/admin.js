/* 노트북 ON — 교육정보부 관리자 화면 */
(function(){
const {$,mk,api,errMsg,norm,chos,fmtDay,pd,ls,ss,rid,note,badge,openPreview,doPdf,download,loadScript,LIB,today,nowStamp,WD}=ON;
const D=window.Docs,esc=D.esc;
const A={tok:"",loaded:false,rows:new Map(),devices:[],staff:[],gives:[],returns:[],checks:[],recv:[],repairs:[],issues:[],log:[],conf:{},
  f:"all",sq:"",dept:"",open:new Set(),calMonth:"",calDay:"",calFold:false,kiosk:false,cho:"",selStaff:"",selDev:"",statF:"",sel:new Set(),selInit:false,ckSel:new Set(),devOpen:""};
const adm=(b,o)=>api({...b,tok:A.tok,operator:$("aOp").value.trim()||ls.get("laptopIssuer")||A.conf.issuerDefault||""},o);
const conf=()=>A.conf.issueYear?A.conf:ON.conf;
const iY=()=>String(conf().issueYear||"2027"),rY=()=>String(conf().returnYear||"2026");

/* ---------- 로그인 ---------- */
function setAdminTok(tok){
  A.tok=tok||"";ss.set("admTok",A.tok);document.body.classList.toggle("adm",!!A.tok);
  if(!A.tok){A.loaded=false;A.rows.clear();for(const k of ["devices","staff","gives","returns","checks","recv","repairs","issues","log"])A[k]=[];A.selInit=false;A.known=new Set();A.sel=new Set();return}
  load();
}
ON.setAdminTok=setAdminTok;
$("aForm").onsubmit=async e=>{
  e.preventDefault();const pw=$("aPw").value.trim();if(!pw)return;$("aMsg").textContent="확인하는 중…";
  try{const x=await api({action:"login",pw});if(!x.ok)throw x;$("aPw").value="";$("aMsg").textContent="";setAdminTok(x.tok);note("관리자 모드예요.")}
  catch(err){$("aMsg").textContent=ON.v<3?"구글 시트 연결 코드(Apps Script)를 3판으로 바꿔야 해요.":errMsg(err);$("aPw").select()}
};
$("aOff").onclick=async()=>{try{await api({action:"logout",tok:A.tok})}catch{}setAdminTok("");note("로그아웃했어요.");location.hash="#home"};
$("aReload").onclick=()=>{note("불러오는 중…");load()};
ON.afterBoot=()=>{const t=ss.get("admTok");if(t&&!ON.kioskMode()&&ON.v>=3){A.tok=t;document.body.classList.add("adm");load()}};

let loadSeq=0,pending=0;
async function load(){
  if(!A.tok)return;const my=++loadSeq;
  try{
    const x=await adm({action:"list"});
    if(my!==loadSeq)return;
    if(!x.ok){if(x.error==="not_admin"){setAdminTok("");note("관리자 로그인이 끝났어요. 다시 들어와 주세요.")}return}
    A.conf=x.conf||{};ON.conf={...ON.conf,...A.conf};ON.cfg=x.cfg||ON.cfg;D.setConf(A.conf);ON.applyConf&&ON.applyConf();
    for(const k of ["devices","staff","gives","returns","checks","recv","repairs","issues","log"])A[k]=x[k]||[];
    const seen=new Set();for(const d of x.rows||[]){seen.add(d.id);A.rows.set(d.id,{...d})}for(const id of [...A.rows.keys()])if(!seen.has(id))A.rows.delete(id);
    A.loaded=true;
    A.known=A.known||new Set();for(const p of people())if(!A.known.has(p.key)){A.known.add(p.key);A.sel.add(p.key)}A.selInit=true;
    if(!pending)note(`기기 ${A.devices.length}대 · ${iY()}학년도 교직원 ${staffOf(iY()).length}명 · ${rY()}학년도 반납 명단 ${A.rows.size}명을 불러왔어요.`);
    renderAll();
  }catch{note("구글 시트에서 불러오지 못했어요. 잠시 뒤 [새로 불러오기]를 눌러 주세요.")}
}
function renderAll(){renderSub();$("repCnt").textContent=A.repairs.filter(r=>r.status!=="완료").length||""}
let tick=0;setInterval(()=>{tick++;if(!(A.tok&&ON.view==="admin"&&!document.hidden&&!document.querySelector("dialog[open]")&&!pending&&!document.activeElement?.matches("input,textarea,select")))return;if(A.view==="issue"||tick%3===0)load()},10000);

/* ---------- 데이터 도우미 ---------- */
const staffOf=y=>A.staff.filter(s=>String(s.academicYear)===String(y));
const devById=id=>A.devices.find(d=>d.deviceId===id);
const retById=id=>A.returns.find(r=>r.rid===id);
const activeGive=sid=>A.gives.filter(g=>g.staffId===sid&&String(g.academicYear)===iY()&&["배정 완료","지급 확인 대기","지급 완료"].includes(g.issueStatus)).slice(-1)[0]||null;
const lastCheck=id=>A.checks.filter(k=>k.deviceId===id).slice(-1)[0]||null;
const mnOf=d=>d.managementNumber?d.managementNumber+"번":"번호 미등록";
const devText=d=>[d.managementNumber&&"관리번호 "+d.managementNumber,d.model,d.ip&&"IP "+d.ip].filter(Boolean).join(" · ");
function staffState(s){const g=activeGive(s.staffId);if(g)return g.issueStatus;if(/이월/.test(s.issueStatus||""))return "이월(계속 사용)";return "미배정"}
function prevOf(d){const r=d.lastReturnId?retById(d.lastReturnId):null;return r?{name:r.name,dept:r.dept,date:r.return_date,rec:r}:null}

/* ---------- 관리자 화면 이동 ---------- */
const SUBS=["issue","inspect","status","assets","print","repairs","config"];
ON.hooks.push((view,sub)=>{
  if(view!=="admin")return;
  const s=SUBS.includes(sub)?sub:"issue";A.view=s;
  for(const x of SUBS)$("sv-"+x).hidden=x!==s;
  for(const a of document.querySelectorAll(".subnav a")){if(a.dataset.sv===s)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")}
  if(A.loaded)renderSub();
});
function renderSub(){
  if(!A.loaded)return;
  const s=A.view||"issue";
  if(s==="issue")renderIssue();if(s==="inspect")renderInspect();if(s==="status"){relist();renderStats();renderCal();renderKiosk();if(!$("pWish").hidden){fillRange();renderWish()}refreshNotice()}
  if(s==="assets")renderAssets();if(s==="print")renderWho();if(s==="repairs")renderRepairs();if(s==="config")renderConfig();
}

/* ========== 노트북 지급 관리 ========== */
function renderIssue(){
  const dv=A.devices,st=s=>dv.filter(d=>d.deviceStatus===s).length;
  const rs=[...A.rows.values()];
  const notGiven=staffOf(iY()).filter(s=>["미배정"].includes(staffState(s))&&s.staffStatus!=="지급 제외").length;
  const cards=[["all","전체 관리 기기",dv.length],["ret","반납 완료",rs.filter(r=>r.status==="in").length],["out","미반납",rs.filter(r=>(r.status||"out")==="out").length],
    ["점검 대기","점검 대기",st("점검 대기")+st("반납 완료")],["지급 가능","지급 가능",st("지급 가능")],["배정 완료","배정 완료",st("배정 완료")+st("지급 확인 대기")],
    ["지급 완료","지급 완료",st("지급 완료")],["수리 중","수리 중",st("수리 중")],["notgiven","미지급 교직원",notGiven]];
  const box=$("stats");box.replaceChildren();
  for(const [k,t,n] of cards){const b=mk("button","stat");b.type="button";b.setAttribute("aria-pressed",String(A.statF===k));b.append(mk("b",null,String(n)),mk("span",null,t));
    b.onclick=()=>{if(k==="ret"||k==="out"){A.f=k==="ret"?"in":"out";location.hash="#admin/status";return}
      A.statF=A.statF===k?"":k;if(k!=="notgiven"&&k!=="all")$("rAll").checked=true;if(k==="all")$("rAll").checked=true;renderIssue()};box.append(b)}
  // 현장 접수 대기
  const wl=$("waitList");wl.replaceChildren();const waits=A.recv.filter(v=>["대기","연결"].includes(v.status));
  $("waitCnt").textContent=waits.length?waits.length+"건":"없음";
  for(const v of waits){
    const row=mk("div","rowI"),l=mk("div"),r=mk("div","act");
    const s=v.staffId?A.staff.find(x=>x.staffId===v.staffId&&String(x.academicYear)===iY()):null;
    l.append(mk("div","t1",`접수 ${v.recvNo} · ${v.name}`),mk("div","t2",`${String(v.createdAt).slice(11,16)} · ${v.newStaff==="Y"?"사전 명단에 없음(신규 등록 요청) · "+(v.department||"부서 미정")+" · "+(v.subject||"교과 미정"):s?`${s.department||""} ${s.subject||""} · `+staffState(s):(v.memo||"명단 확인 필요")}${v.status==="연결"?" · 배정 연결됨":""}`));
    if(v.newStaff==="Y"){const b=mk("button","small primary","신규 교직원 등록 확인");b.type="button";b.onclick=()=>linkRecv(v,"");r.append(b)}
    else if(!v.staffId){for(const c of staffOf(iY()).filter(x=>norm(x.name)===norm(v.name))){const b=mk("button","small",`${c.name} · ${c.department||"부서 미정"} 맞음`);b.type="button";b.onclick=()=>linkRecv(v,c.staffId);r.append(b)}}
    if(s&&v.status!=="연결"){const g=activeGive(s.staffId);
      if(g&&g.issueStatus==="배정 완료"){const b=mk("button","small primary","이 접수에 배정 연결");b.type="button";b.onclick=()=>linkRecv(v,s.staffId);r.append(b)}
      else{const b=mk("button","small primary","기기 고르기");b.type="button";b.onclick=()=>{A.selStaff=s.staffId;A.recvFor=v.recvId;renderIssue();$("rq").focus()};r.append(b)}}
    row.append(l,r);wl.append(row);
  }
  if(!waits.length)wl.append(mk("span","mini","지금 기다리는 선생님이 없어요. 신규 교직원이 ‘노트북 지급받기’에서 이름을 넣으면 여기에 바로 나타나요."));
  // 지급 확인 대기
  const al=$("apprList");al.replaceChildren();const appr=A.gives.filter(g=>g.issueStatus==="지급 확인 대기");
  $("apprCnt").textContent=appr.length?appr.length+"건":"없음";
  for(const g of appr){
    const row=mk("div","rowI"),l=mk("div"),r=mk("div","act");
    l.append(mk("div","t1",`${g.staffName} · ${g.managementNumber?g.managementNumber+"번":g.model}`),mk("div","t2",`${g.department||""} · 서명 ${String(g.signedAt).slice(5,16)} · 수령 상태 ${g.condition}${g.conditionNote?" — "+g.conditionNote:""}`));
    if(g.condition==="이상 있음")l.append(badge("확인 필요"));
    const ok=mk("button","small btnOk","지급 확정");ok.type="button";ok.onclick=()=>approve(g);
    const sv=mk("button","small","서명·확인증 보기");sv.type="button";sv.onclick=()=>showGive([g.issueId],"지급 확인증(승인 전)");
    const no=mk("button","small btnWarn","배정 취소");no.type="button";no.onclick=()=>unassign(g);
    r.append(ok,sv,no);row.append(l,r);al.append(row);
  }
  if(!appr.length)al.append(mk("span","mini","수령 서명을 마치고 승인을 기다리는 기록이 없어요."));
  renderLeft();renderRight();renderLink();
}
async function linkRecv(v,sid){
  pending++;try{const x=await adm({action:"link_recv",recvId:v.recvId,staffId:sid});if(!x.ok)throw x;note(x.linked?"접수와 배정을 연결했어요. 선생님 화면에 기기가 나타나요.":"접수를 확인했어요. 이제 기기를 골라 배정해 주세요.");
    A.selStaff=x.staffId;A.recvFor=v.recvId;await load()}catch(e){note(errMsg(e))}finally{pending--}
}
function renderLeft(){
  const q=norm($("lq").value).toLowerCase(),box=$("lList");box.replaceChildren();
  let list=staffOf(iY()).sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
  if(A.statF==="notgiven")list=list.filter(s=>staffState(s)==="미배정");
  if(q)list=list.filter(s=>[s.name,s.department,s.subject].join(" ").toLowerCase().includes(q)||chos(s.name).includes(q));
  $("lCnt").textContent=`${list.length}명`;
  for(const s of list){
    const b=mk("button","rowI");b.type="button";b.setAttribute("aria-pressed",String(A.selStaff===s.staffId));
    const g=activeGive(s.staffId),l=mk("div");
    l.append(mk("div","t1",s.name),mk("div","t2",[s.department||"부서 미정",s.subject||"교과 미정",s.staffStatus].filter(Boolean).join(" · ")+(g?` · ${g.managementNumber?g.managementNumber+"번":g.model}`:"")));
    const r=mk("div");r.append(badge(staffState(s)));b.append(l,r);
    b.onclick=()=>{A.selStaff=A.selStaff===s.staffId?"":s.staffId;A.recvFor=A.recv.find(v=>v.staffId===s.staffId&&v.status==="대기")?.recvId||"";renderIssue()};
    box.append(b);
  }
  if(!list.length)box.append(mk("span","mini",staffOf(iY()).length?"검색에 맞는 교직원이 없어요.":`${iY()}학년도 교직원이 아직 없어요. ‘기기·교직원’에서 명단을 붙여 넣거나, 현장 접수에서 신규 등록을 확인해 주세요.`));
}
function renderRight(){
  const q=norm($("rq").value).toLowerCase(),box=$("rList");box.replaceChildren();
  const all=$("rAll").checked;
  let list=A.devices.filter(d=>{
    if(A.statF&&!["all","notgiven","ret","out"].includes(A.statF))return A.statF==="점검 대기"?["점검 대기","반납 완료"].includes(d.deviceStatus):A.statF==="배정 완료"?["배정 완료","지급 확인 대기"].includes(d.deviceStatus):d.deviceStatus===A.statF;
    return all||d.deviceStatus==="지급 가능"});
  if(q)list=list.filter(d=>{const p=prevOf(d);const ip=String(d.ip||"");return [d.managementNumber,d.assetNumber,d.model,d.serialNumber,p?.name,p?.dept,d.currentStaffName].join(" ").toLowerCase().includes(q)||(p&&chos(p.name).includes(q))||(/^\d+$/.test(q)&&(ip===q||ip.endsWith("."+q)||ip.endsWith(q)))});
  list.sort((a,b)=>String(a.managementNumber||"zz").localeCompare(String(b.managementNumber||"zz"),"ko",{numeric:true}));
  $("rCnt").textContent=`${list.length}대`;
  for(const d of list){
    const p=prevOf(d),k=lastCheck(d.deviceId),ok=d.deviceStatus==="지급 가능";
    const b=mk("button","rowI");b.type="button";b.setAttribute("aria-pressed",String(A.selDev===d.deviceId));
    const l=mk("div");
    l.append(mk("div","t1",`${mnOf(d)} · ${d.model||"모델 미등록"}`),
      mk("div","t2",`${p?`기존 반납자 ${p.name}(${p.dept||""}) · 반납 ${p.date}`:d.currentStaffName?`사용자 ${d.currentStaffName}`:"반납 기록 없음"} · 기존 IP ${d.ip||"-"} · 구성품 ${String(d.accessories||"").replace(/,/g,", ")}`),
      mk("div","t2",`점검: ${k?k.inspectionStatus+" "+String(k.checkedAt).slice(5,10):"안 함"}${d.condition?" · 상태 "+d.condition:""}${d.needsReview==="Y"?" · 관리자 확인 필요":""}`));
    const r=mk("div");r.append(badge(d.deviceStatus));if(!ok)r.append(mk("div","t2","지급 불가"));
    b.append(l,r);b.onclick=()=>{A.selDev=A.selDev===d.deviceId?"":d.deviceId;renderIssue()};box.append(b);
  }
  if(!list.length)box.append(mk("span","mini",all?"검색에 맞는 기기가 없어요.":"지급 가능한 노트북이 없어요. ‘반납 기기 점검’에서 점검을 마치면 여기에 올라와요."));
}
function renderLink(){
  const s=A.staff.find(x=>x.staffId===A.selStaff&&String(x.academicYear)===iY()),d=devById(A.selDev),g=s?activeGive(s.staffId):null;
  $("linkBox").hidden=!(s||d);if(!s&&!d)return;
  const dd=d||(g?devById(g.deviceId):null),p=dd?prevOf(dd):null;
  $("lkFrom").textContent=dd?`${p?p.name+" / ":""}${mnOf(dd)} 노트북${p?"":" (반납 기록 없음)"}`:"오른쪽에서 반납 노트북을 골라 주세요";
  $("lkTo").textContent=s?`${s.name} / ${dd?mnOf(dd)+" 노트북":"기기 선택 전"}`:"왼쪽에서 교직원을 골라 주세요";
  if(g&&!d)$("lkTo").textContent+=` (현재 ${g.issueStatus})`;
  if(dd&&document.activeElement!==$("aAcc"))$("aAcc").value=String(dd.accessories||conf().defaultAccessories||"노트북,충전기");
  $("aIp").placeholder=dd?`기존 IP ${dd.ip||"없음"} 유지`:"";
  if(!$("aOp").value)$("aOp").value=ls.get("laptopIssuer")||conf().issuerDefault||"";
  $("bAssign").disabled=!(s&&d&&d.deviceStatus==="지급 가능");$("bNow").disabled=!(s&&((d&&d.deviceStatus==="지급 가능")||(g&&g.issueStatus==="배정 완료")));
  $("bUnassign").disabled=!(g&&["배정 완료","지급 확인 대기"].includes(g.issueStatus));
  $("aErr").textContent=g&&d&&g.deviceId!==d.deviceId&&!$("aExc").checked?`${s.name} 선생님은 이미 ${g.managementNumber||g.model} 기기가 ${g.issueStatus} 상태예요. 다른 기기로 바꾸려면 먼저 배정 취소, 두 번째 기기면 예외 지급을 체크해 주세요.`:"";
}
$("lq").oninput=renderLeft;$("rq").oninput=renderRight;$("rAll").onchange=renderRight;$("aExc").onchange=renderLink;
async function doAssign(){
  const s=A.selStaff,d=A.selDev;if(!s||!d)return null;
  ls.set("laptopIssuer",$("aOp").value.trim());
  $("aErr").textContent="배정하는 중…";pending++;
  try{const x=await adm({action:"assign",staffId:s,deviceId:d,requestId:rid(),ip:$("aIp").value.trim(),accessories:$("aAcc").value.split(/[,/]/).map(v=>v.trim()).filter(Boolean),
      memo:$("aMemo").value.trim(),recvId:A.recvFor||"",exception:$("aExc").checked,reason:$("aExcWhy").value.trim()},{retry:1});
    if(!x.ok)throw x;$("aErr").textContent="";note(`${x.give.staffName} 선생님에게 ${x.give.managementNumber||x.give.model}번 노트북을 배정했어요.`);
    A.selDev="";$("aMemo").value="";$("aIp").value="";$("aExc").checked=false;$("aExcWhy").value="";await load();return x.give}
  catch(e){$("aErr").textContent=errMsg(e);return null}finally{pending--}
}
$("bAssign").onclick=doAssign;
$("bOther").onclick=()=>{A.selDev="";renderIssue();$("rq").focus()};
$("bNow").onclick=async()=>{
  let g=A.selStaff?activeGive(A.selStaff):null;
  if(!g||g.issueStatus!=="배정 완료"){g=await doAssign();if(!g)return}
  try{const x=await adm({action:"code",issueId:g.issueId});if(!x.ok)throw x;
    ss.set("rcAuto",JSON.stringify({name:g.staffName,code:x.code}));note("받는 선생님이 이 화면에서 기기 확인과 서명을 하면, 관리자 화면 ‘지급 확인 대기’에서 확정해 주세요.");location.hash="#receive"}
  catch(e){$("aErr").textContent=errMsg(e)}
};
$("bUnassign").onclick=()=>{const g=A.selStaff?activeGive(A.selStaff):null;if(g)unassign(g)};
async function unassign(g){
  const why=prompt(`${g.staffName} 선생님의 ${g.managementNumber||g.model} 배정을 취소할까요? 사유를 적어 주세요.`);if(why===null)return;
  if(!why.trim()){note("사유를 적어야 배정을 취소할 수 있어요.");return}
  pending++;try{const x=await adm({action:"unassign",issueId:g.issueId,reason:why.trim()});if(!x.ok)throw x;note("배정을 취소했어요. 노트북은 다시 지급 가능으로 돌아갔어요.");await load()}catch(e){note(errMsg(e))}finally{pending--}
}
async function approve(g){
  let ack=false,ackNote="";
  if(g.condition==="이상 있음"){ackNote=prompt(`${g.staffName} 선생님이 이상을 신고했어요: ${g.conditionNote}\n확인한 내용을 적고 확정하면 지급이 완료돼요.`);if(ackNote===null)return;ack=true}
  else if(!confirm(`${g.staffName} 선생님에게 ${g.managementNumber||g.model}번 노트북을 실제로 건넸나요? 지급을 확정할까요?`))return;
  pending++;note("지급을 확정하는 중…");
  try{const x=await adm({action:"approve",issueId:g.issueId,ackIssue:ack,ackNote},{retry:2});if(!x.ok)throw x;
    note(`${x.give.staffName} 선생님 지급이 완료되었어요. 문서번호 ${x.give.certNo}`);await load();
    if(x.certCode)alert(`확인증 확인코드: ${x.certCode}\n받는 선생님께 알려 주세요. (나중에 본인 확인증을 볼 때 필요해요)`);
    ON.showDone("give",x.give,null);}
  catch(e){note(errMsg(e))}finally{pending--}
}
async function showGive(ids,title){
  note("확인증을 불러오는 중…");
  try{const x=await adm({action:"records",kind:"give",ids,log:true});if(!x.ok)throw x;note("");
    openPreview({title,orient:"portrait",mode:"one",recs:x.recs,remake(m){return D.certPages("issue",this.recs,nowStamp(),m)},file:`지급확인증_${today()}.pdf`})}
  catch(e){note(errMsg(e))}
}
$("bAutoAssign").onclick=async()=>{
  const st=staffOf(iY()).filter(s=>staffState(s)==="미배정"&&s.staffStatus!=="지급 제외").sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
  const dv=A.devices.filter(d=>d.deviceStatus==="지급 가능").sort((a,b)=>String(a.managementNumber||"zz").localeCompare(String(b.managementNumber||"zz"),"ko",{numeric:true}));
  const n=Math.min(st.length,dv.length);
  if(!n){$("autoNote").textContent="배정할 교직원이나 지급 가능한 노트북이 없어요.";return}
  if(!confirm(`미배정 교직원 ${st.length}명에게 지급 가능 노트북 ${dv.length}대를 이름 순·관리번호 순으로 ${n}건 배정할까요?\n(배정은 나중에 취소할 수 있어요)`))return;
  pending++;let ok=0,fail=0;
  for(let i=0;i<n;i++){$("autoNote").textContent=`배정 중… ${i+1}/${n}`;
    try{const x=await adm({action:"assign",staffId:st[i].staffId,deviceId:dv[i].deviceId,requestId:rid()},{retry:1});x.ok?ok++:fail++}catch{fail++}}
  pending--;$("autoNote").textContent=`${ok}건 배정${fail?`, ${fail}건 실패`:""}.`;load();
};
$("bNotice2").onclick=()=>{
  const by=new Map();for(const s of staffOf(iY())){const st=staffState(s);if(["지급 완료","이월(계속 사용)"].includes(st))continue;const d=s.department||"부서 미정";if(!by.has(d))by.set(d,[]);by.get(d).push(s.name)}
  const n=[...by.values()].reduce((a,b)=>a+b.length,0);
  const t=[`[${conf().department||"교육정보부"}] ${iY()}학년도 교직원 노트북 수령 안내`,"",`아직 노트북을 받지 않으신 선생님 (${n}명)`,...[...by].map(([d,ns])=>`${d}: ${ns.join(", ")}`),"",`수령 장소: ${conf().pickupPlace||"교육정보부"}`,"‘노트북 ON’에서 ‘노트북 지급받기’를 누르고 이름을 넣어 주세요.","감사합니다."].join("\n");
  const ta=$("tNotice2");ta.hidden=false;ta.value=t;ta.select();navigator.clipboard?.writeText(t).then(()=>{$("autoNote").textContent="안내 문구를 복사했어요."},()=>{});
};

/* ========== 반납 기기 점검 ========== */
const CK=[["physical","노트북 실물 확인"],["dataErased","개인 자료 삭제 및 초기화 확인"],["logout","계정 로그아웃 확인"],["normalOperation","정상 작동 확인"],["charger","충전기 확인"],["accessoriesChecked","구성품 확인"],["notesChecked","특이사항 확인"]];
if(!$("ckList").children.length)$("ckList").append(...CK.map(([k,t])=>{const l=mk("label","chk"),c=mk("input");c.type="checkbox";c.dataset.k=k;l.append(c," "+t);return l}));
function renderInspect(){
  const list=A.devices.filter(d=>["점검 대기","반납 완료","수리 중"].includes(d.deviceStatus)).sort((a,b)=>String(b.updatedAt).localeCompare(String(a.updatedAt)));
  const t=$("ckTable");t.replaceChildren();
  const h=mk("tr");for(const x of ["고르기","관리번호","모델","기존 사용자","반납일","반납 때 상태","마지막 점검","상태"])h.append(mk("th",null,x));t.append(h);
  for(const d of list){
    const p=prevOf(d),r=p?.rec,k=lastCheck(d.deviceId),tr=mk("tr");
    const c=mk("input");c.type="checkbox";c.checked=A.ckSel.has(d.deviceId);c.setAttribute("aria-label",(d.managementNumber||d.model)+" 고르기");c.onchange=()=>{c.checked?A.ckSel.add(d.deviceId):A.ckSel.delete(d.deviceId);$("ckNote").textContent=`${A.ckSel.size}대 골랐어요.`};
    const td0=mk("td");td0.append(c);
    const flags=[r?.damage?.condition==="issue"?"파손·고장: "+(r.damage.issue||"있음"):"",(r?.missing||[]).length?"누락: "+r.missing.join(","):"",d.needsReview==="Y"?"관리자 확인 필요":"",r?.note||""].filter(Boolean).join(" / ")||"이상 없음";
    const tdS=mk("td");tdS.append(badge(d.deviceStatus));if(d.condition==="수리 필요")tdS.append(" ",badge("수리 필요"));
    tr.append(td0,mk("td",null,d.managementNumber||"미등록"),mk("td",null,d.model||""),mk("td",null,p?`${p.name} (${p.dept||""})`:"-"),mk("td",null,p?.date||"-"),mk("td",null,flags),mk("td",null,k?`${k.inspectionStatus} · ${String(k.checkedAt).slice(0,10)} · ${k.checkedBy}`:"-"),tdS);
    t.append(tr);
  }
  if(!list.length){const tr=mk("tr"),td=mk("td",null,"점검할 노트북이 없어요.");td.colSpan=8;tr.append(td);t.append(tr)}
  if(!$("ckBy").value)$("ckBy").value=ls.get("laptopIssuer")||conf().issuerDefault||"";
  for(const id of [...A.ckSel])if(!list.some(d=>d.deviceId===id))A.ckSel.delete(id);
}
$("ckAll").onclick=()=>{for(const d of A.devices.filter(d=>["점검 대기","반납 완료","수리 중"].includes(d.deviceStatus)))A.ckSel.add(d.deviceId);renderInspect();$("ckNote").textContent=`${A.ckSel.size}대 골랐어요.`};
$("bInspect").onclick=async()=>{
  if(!A.ckSel.size){$("ckNote").textContent="점검할 기기를 골라 주세요.";return}
  const checks={};for(const c of $("ckList").querySelectorAll("input"))checks[c.dataset.k]=c.checked;
  const result=$("ckResult").value;
  if(result==="지급 가능"&&!Object.values(checks).every(Boolean)){$("ckNote").textContent="지급 가능으로 넘기려면 점검 항목 7개를 모두 체크해 주세요.";return}
  pending++;$("ckNote").textContent="저장하는 중…";
  try{const x=await api({action:"inspect",tok:A.tok,operator:$("ckBy").value.trim(),deviceIds:[...A.ckSel],checks,result,memo:$("ckMemo").value.trim()},{retry:1});if(!x.ok)throw x;
    $("ckNote").textContent=`${x.done.length}대 점검 완료 → ${result}${x.skipped.length?`, ${x.skipped.length}대는 상태가 맞지 않아 건너뜀`:""}.`;A.ckSel.clear();
    for(const c of $("ckList").querySelectorAll("input"))c.checked=false;$("ckMemo").value="";await load()}
  catch(e){$("ckNote").textContent=errMsg(e)}finally{pending--}
};

/* ========== 반납 현황 (기존 기능 그대로) ========== */
const ST={out:"미반납",in:"반납",skip:"제외"};
const els=new Map();
const sorted=()=>[...A.rows.values()].sort((a,b)=>(a.no||9999)-(b.no||9999)||String(a.name).localeCompare(String(b.name),"ko"));
const returnsOf=id=>A.returns.filter(x=>x.tid===id);
const heldDev=r=>A.devices.find(d=>d.currentStaffId===(r.staffId||r.id)&&["사용 중","반납 예정","지급 완료"].includes(d.deviceStatus));
function devOf(r){const d=heldDev(r);if(d)return devText(d);const lr=returnsOf(r.id).slice(-1)[0];const dd=lr&&lr.device_id?devById(lr.device_id):null;return dd?devText(dd):(r.device||"")}
function wishOk(v){const d=pd(v),c=ON.cfg;if(!d)return false;if(v<c.from||v>c.to)return false;return c.weekend||(d.getDay()%6!==0)}
function write(id,patch){
  const r=A.rows.get(id);if(r)Object.assign(r,patch);pending++;note("저장하는 중…");
  const p=adm({action:"update",id,patch}).then(x=>{if(!x.ok)throw x;return x});
  p.then(()=>note("모두 저장됐어요."),e=>note(errMsg(e))).finally(()=>{pending--});
  paint(id);renderStats();applyFilter();renderCal();return p;
}
async function showReturns(rids,title){
  note("확인증을 불러오는 중…");
  try{const x=await adm({action:"records",kind:"return",ids:rids,log:true});if(!x.ok)throw x;note("");
    openPreview({title,orient:"portrait",mode:"one",recs:x.recs,remake(m){return D.certPages("return",this.recs,nowStamp(),m)},file:`반납확인증_${today()}.pdf`})}
  catch(e){note(errMsg(e))}
}
function build(r){
  const li=mk("li","t"),top=mk("div","top"),dot=mk("span","dot");dot.setAttribute("aria-hidden","true");
  const who=mk("div","who"),nm=mk("span","nm"),dp=mk("span","dp");who.append(nm,dp);
  const stt=mk("span","stt"),go=mk("button","go","반납하기");go.type="button";go.onclick=()=>ON.openReturn(A.rows.get(r.id));
  const nb=mk("button","nb small","비고");nb.type="button";nb.setAttribute("aria-expanded","false");
  top.append(dot,who,stt,go,nb);
  const more=mk("div","more");more.hidden=true;
  const info=mk("dl","info"),hist=mk("div","hist");
  const ed=mk("div","ed"),date=mk("input");date.type="date";date.setAttribute("aria-label","반납일");date.onchange=()=>write(r.id,{date:date.value});
  const memo=mk("input");memo.type="text";memo.placeholder="메모 (예: 마우스 미반납)";memo.setAttribute("aria-label","메모");
  let t;const saveMemo=()=>{clearTimeout(t);if(memo.value!==(A.rows.get(r.id)?.memo||""))write(r.id,{memo:memo.value})};
  memo.oninput=()=>{clearTimeout(t);t=setTimeout(saveMemo,900)};memo.onchange=saveMemo;ed.append(date,memo);
  const wrow=mk("div","wrow"),wl=mk("label",null,"반납 희망일"),wish=mk("input");wish.type="date";wish.id="w_"+r.id;wl.htmlFor=wish.id;
  const wday=mk("span","hint"),wclr=mk("button","small","지우기");wclr.type="button";
  wish.onchange=()=>{const v=wish.value;if(v&&!wishOk(v)){wday.textContent="기간 안에서 골라 주세요.";wish.value=A.rows.get(r.id)?.wish||"";return}write(r.id,{wish:v})};
  wclr.onclick=()=>write(r.id,{wish:""});wrow.append(wl,wish,wday,wclr);
  const ctl=mk("div","ed"),skip=mk("button","small");skip.type="button";
  skip.onclick=()=>{const c=A.rows.get(r.id);if(c)write(r.id,{status:c.status==="skip"?"out":"skip"})};
  const undo=mk("button","small danger","반납 취소");undo.type="button";
  const del=mk("button","small danger","명단에서 삭제");del.type="button";
  const cf=mk("span","confirm"),cfT=mk("span"),yes=mk("button","danger"),no=mk("button",null,"그대로 두기");cf.hidden=true;cf.append(cfT,yes,no);let mode="";
  undo.onclick=()=>{mode="undo";cfT.textContent="반납 상태를 미반납으로 되돌릴까요? (반납 이력과 서명은 그대로 남아요)";yes.textContent="반납 취소";cf.hidden=false;no.focus()};
  del.onclick=()=>{mode="del";cfT.textContent="이 선생님을 명단에서 지울까요? (지급·반납 이력은 남아요)";yes.textContent="삭제";cf.hidden=false;no.focus()};
  no.onclick=()=>{cf.hidden=true};
  yes.onclick=()=>{cf.hidden=true;if(mode==="undo")write(r.id,{status:"out",date:"",time:"",verify:null}).then(load,()=>{});
    else adm({action:"delete",id:r.id}).then(x=>{if(!x.ok)throw x;A.rows.delete(r.id);relist()}).catch(()=>note("지우지 못했어요."))};
  ctl.append(skip,undo,del,cf);
  more.append(info,hist,wrow,ed,ctl);
  nb.onclick=()=>{const o=more.hidden;more.hidden=!o;nb.setAttribute("aria-expanded",String(o));o?A.open.add(r.id):A.open.delete(r.id);if(o)paintHist(els.get(r.id),A.rows.get(r.id))};
  li.append(top,more);
  const o={li,nm,dp,stt,go,nb,more,info,hist,date,memo,wish,wday,wclr,wrow,skip,undo};els.set(r.id,o);return o;
}
function infoRows(dl,pairs){dl.replaceChildren();for(const [k,v] of pairs){if(!v)continue;dl.append(mk("dt",null,k),mk("dd",null,v))}}
function paintHist(o,r){
  const h=o.hist;h.replaceChildren();const sid=r.staffId||r.id;
  const evs=[...A.gives.filter(x=>x.staffId===sid).map(x=>({k:"give",d:String(x.issuedAt||x.assignedAt).slice(0,10),x})),...A.issues.filter(x=>x.tid===r.id).map(x=>({k:"issue",d:x.issue_date,x})),...returnsOf(r.id).map(x=>({k:"return",d:x.return_date,x}))]
    .sort((a,b)=>String(a.d).localeCompare(String(b.d)));
  if(!evs.length)h.append(mk("div","hint","지급·반납 기록이 아직 없어요."));
  for(const e of evs){
    const row=mk("div","hrow"),x=e.x;
    if(e.k==="return"){row.append(mk("b",null,"반납"),mk("span",null,`${e.d} · ${x.cert}`),mk("span","hint",`${(x.returned_items||[]).join(", ")}${(x.missing||[]).length?" · 누락 "+x.missing.join(", "):""}${x.damage&&x.damage.condition==="issue"?" · 파손/고장":""}`));
      const b=mk("button","small","확인증 보기");b.type="button";b.onclick=()=>showReturns([x.rid],"반납 확인증");row.append(b)}
    else if(e.k==="give"){row.append(mk("b",null,"지급"),mk("span",null,`${e.d} · ${x.certNo||"-"}`),badge(x.issueStatus));
      if(x.issueStatus==="지급 완료"){const b=mk("button","small","확인증 보기");b.type="button";b.onclick=()=>showGive([x.issueId],"지급 확인증");row.append(b)}}
    else row.append(mk("b",null,"지급(2판)"),mk("span",null,`${e.d} · ${x.cert}`));
    h.append(row);
  }
}
function paint(id){
  const r=A.rows.get(id),o=els.get(id);if(!r||!o)return;const s=r.status||"out";
  o.li.className="t "+s;o.nm.textContent=r.name||"(이름 없음)";o.dp.textContent=r.dept||"";
  o.stt.textContent=s==="in"?("반납 "+(r.date?r.date.slice(5).replace("-","/"):"")):s==="skip"?"제외":(r.wish?"희망 "+fmtDay(r.wish):"");
  o.stt.className="stt"+(s==="out"?" wish":"");o.go.hidden=s!=="out";
  const v=r.verify&&typeof r.verify==="object"?r.verify:null;
  infoRows(o.info,[["노트북",devOf(r)||"기록 없음"],["추가 기기",r.extra],["대장 메모",r.ledger],["구분",r.role==="교사 외"?"교사 외":""],
    ["반납 확인",v?`이름 입력·서명 · ${r.date||""} ${r.time||""}${v.receiver?" · 인수 "+v.receiver:""}`:(s==="in"?"서명 없이 반납 처리됨":"")]]);
  if(!o.more.hidden)paintHist(o,r);
  if(document.activeElement!==o.date)o.date.value=r.date||"";if(document.activeElement!==o.memo)o.memo.value=r.memo||"";
  o.wish.min=ON.cfg.from;o.wish.max=ON.cfg.to;if(document.activeElement!==o.wish)o.wish.value=r.wish||"";
  o.wday.textContent=r.wish?fmtDay(r.wish)+(wishOk(r.wish)?"":" (기간 밖)"):"아직 안 정함";o.wrow.hidden=s!=="out";o.wclr.hidden=!r.wish;
  o.skip.textContent=s==="skip"?"반납 대상으로 되돌리기":"반납 대상에서 제외";o.skip.hidden=s==="in";o.undo.hidden=s!=="in";
  o.more.hidden=!A.open.has(id);o.nb.setAttribute("aria-expanded",String(A.open.has(id)));
}
function relist(){
  const ul=$("list");
  sorted().forEach((r,i)=>{const o=els.get(r.id)||build(r);paint(r.id);if(ul.children[i]!==o.li)ul.insertBefore(o.li,ul.children[i]||null)});
  for(const [id,o] of els)if(!A.rows.has(id)){o.li.remove();els.delete(id)}
  depts();for(const x of document.querySelectorAll(".tab"))x.setAttribute("aria-pressed",String(x.dataset.f===A.f));applyFilter();
}
function depts(){
  const ds=[...new Set([...A.rows.values()].map(r=>r.dept).concat(A.staff.map(s=>s.department)).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"ko"));
  for(const sel of [$("dept"),$("prDept")]){const keep=sel.value;
    if([...sel.options].slice(1).map(o=>o.value).join("|")!==ds.join("|")){sel.length=1;for(const d of ds)sel.add(new Option(d,d))}sel.value=ds.includes(keep)?keep:""}
}
function match(r){
  if(A.f!=="all"&&(r.status||"out")!==A.f)return false;if(A.dept&&r.dept!==A.dept)return false;
  if(A.sq){const h=[r.name,r.dept,r.role,devOf(r),r.extra,r.ledger,r.memo].join(" ").toLowerCase(),hc=chos(h);if(!A.sq.toLowerCase().split(/\s+/).every(w=>h.includes(w)||hc.includes(w)))return false}
  return true;
}
function applyFilter(){let n=0;for(const [id,o] of els){const v=match(A.rows.get(id));o.li.hidden=!v;if(v)n++}$("count").textContent=A.rows.size?`${rY()}학년도 반납 명단 ${n}명`:"";$("empty").hidden=!(A.loaded&&A.rows.size===0)}
function renderStats(){
  let i=0,o=0,k=0;for(const r of A.rows.values()){const s=r.status||"out";s==="in"?i++:s==="skip"?k++:o++}
  const tot=i+o;
  $("fig").firstChild.textContent=String(i);$("fig").lastChild.textContent=` / ${tot}명 반납`;
  $("fig2").textContent=`${rY()}학년도 · 점검 대기 ${A.devices.filter(d=>d.deviceStatus==="점검 대기").length}대 · 지급 가능 ${A.devices.filter(d=>d.deviceStatus==="지급 가능").length}대`;
  $("cOut").textContent=o;$("cIn").textContent=i;$("cSkip").textContent=k;$("cAll").textContent=A.rows.size;$("barI").style.width=tot?(i/tot*100)+"%":"0";
}
for(const c of document.querySelectorAll(".tab"))c.onclick=()=>{A.f=c.dataset.f;for(const x of document.querySelectorAll(".tab"))x.setAttribute("aria-pressed",String(x===c));applyFilter()};
$("sq").oninput=e=>{A.sq=e.target.value.trim();applyFilter()};
$("dept").onchange=e=>{A.dept=e.target.value;applyFilter()};
ON.afterReturn=()=>{if(A.tok)load()};

const TPL_DEFAULT="[교육정보부] 교직원 노트북 반납 안내\n\n교직원 노트북 반납을 받고 있습니다.\n- 반납처: 교육정보부\n- 기한: ○월 ○일(○)까지\n- 반납 전: 개인 자료 옮기고 지우기, 계정 로그아웃, 충전기·구성품 챙기기\n- ‘노트북 ON’ → ‘노트북 반납하기’에서 이름 입력과 서명을 해 주세요.\n\n아직 반납하지 않은 선생님 ({인원}명)\n{명단}\n\n감사합니다.";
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
function wishGroups(){const by=new Map(),none=[];for(const r of sorted()){if((r.status||"out")!=="out")continue;if(r.wish){if(!by.has(r.wish))by.set(r.wish,[]);by.get(r.wish).push(r)}else none.push(r)}return {days:[...by].sort((a,b)=>a[0].localeCompare(b[0])),none}}
function renderWish(){const {days,none}=wishGroups(),box=$("wList");box.replaceChildren();
  for(const [d,rs] of days){const row=mk("div","wday"),h=mk("div");h.append(mk("b",null,fmtDay(d)),mk("span","wn",rs.length+"명"+(wishOk(d)?"":" · 기간 밖")));row.append(h,mk("div",null,rs.map(r=>r.name).join(", ")));box.append(row)}
  const row=mk("div","wday"),h=mk("div");h.append(mk("b",null,"아직 안 정함"),mk("span","wn",none.length+"명"));row.append(h,mk("div",null,none.map(r=>r.name).join(", ")||"없음"));box.append(row)}
const wishText=()=>{const {days,none}=wishGroups();return [`노트북 반납 희망일 (${today()} 기준)`,...days.map(([d,rs])=>`${fmtDay(d)} ${rs.length}명: ${rs.map(r=>r.name).join(", ")}`),`아직 안 정함 ${none.length}명: ${none.map(r=>r.name).join(", ")}`].join("\n")};
function fillRange(){$("wFrom").value=ON.cfg.from;$("wTo").value=ON.cfg.to;$("wWeekend").checked=!!ON.cfg.weekend}
$("bWish").onclick=()=>{$("pWish").hidden=false;$("wNote").textContent="";fillRange();renderWish()};
$("wClose").onclick=()=>{$("pWish").hidden=true};
$("wCopy").onclick=()=>copy(wishText(),$("wText"),$("wCopyNote"));
$("wSave").onclick=()=>{const f=$("wFrom").value,t=$("wTo").value;if(!f||!t||f>t){$("wNote").textContent="시작일이 끝나는 날보다 앞서야 해요.";return}
  const cfg={from:f,to:t,weekend:$("wWeekend").checked};
  adm({action:"settings",...cfg}).then(x=>{if(!x.ok)throw x;ON.cfg=cfg;for(const id of els.keys())paint(id);renderWish();renderCal();$("wNote").textContent="기간을 저장했어요."}).catch(()=>{$("wNote").textContent="기간을 저장하지 못했어요."})};
const pad2=n=>String(n).padStart(2,"0"),ymd=d=>d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
function calDefault(){const c=ON.cfg;if(!A.calMonth){const t=today();A.calMonth=(t>=c.from.slice(0,7)+"-01"&&t<=c.to)?t.slice(0,7):c.from.slice(0,7)}
  if(!A.calDay)A.calDay=today().slice(0,7)===A.calMonth?today():A.calMonth+"-"+(c.from.slice(0,7)===A.calMonth?c.from.slice(8):"01")}
function dayData(){const wish=new Map(),ret=new Map();
  for(const r of A.rows.values()){if((r.status||"out")==="skip")continue;if(r.wish){if(!wish.has(r.wish))wish.set(r.wish,[]);wish.get(r.wish).push(r)}if(r.status==="in"&&r.date){if(!ret.has(r.date))ret.set(r.date,[]);ret.get(r.date).push(r)}}
  return {wish,ret}}
function renderCal(){
  calDefault();$("calBody").hidden=A.calFold;$("calFold").textContent=A.calFold?"펼치기":"접기";$("calFold").setAttribute("aria-expanded",String(!A.calFold));
  const [y,m]=A.calMonth.split("-").map(Number);$("calMo").textContent=`${y}년 ${m}월`;if(A.calFold)return;
  const {wish,ret}=dayData(),g=$("calGrid");g.replaceChildren();
  "일월화수목금토".split("").forEach((w,i)=>g.append(mk("div","dow"+(i===0?" sun":""),w)));
  const first=new Date(y,m-1,1),days=new Date(y,m,0).getDate(),t=today();
  for(let i=0;i<first.getDay();i++)g.append(mk("div","day out"));
  for(let d=1;d<=days;d++){const dt=new Date(y,m-1,d),key=ymd(dt),w=wish.get(key)||[],rt=ret.get(key)||[];
    const b=mk("button","day"+(dt.getDay()===0?" sun":"")+(wishOk(key)?" range":"")+(key===t?" today":""));b.type="button";
    b.setAttribute("aria-pressed",String(key===A.calDay));b.setAttribute("aria-label",`${m}월 ${d}일, 희망 ${w.length}명, 반납 ${rt.length}명`);
    b.append(mk("span","dn",String(d)));if(w.length)b.append(mk("span","pill pw","희망 "+w.length));if(rt.length)b.append(mk("span","pill pr","반납 "+rt.length));
    b.onclick=()=>{A.calDay=key;renderCal()};g.append(b)}
  const box=$("dayInfo");box.replaceChildren();const dd=pd(A.calDay);if(!dd)return;const w=wish.get(A.calDay)||[],rt=ret.get(A.calDay)||[];
  box.append(mk("h3",null,`${dd.getMonth()+1}월 ${dd.getDate()}일(${WD[dd.getDay()]})`+(wishOk(A.calDay)?"":" · 희망일 기간 밖")));
  const cols=mk("div","dcol"),c1=mk("div"),c2=mk("div");
  const chip=r=>{const done=r.status==="in",b=mk("button","chipN"+(done?" done":""),r.name+(done?" ✓":""));b.type="button";b.onclick=()=>{if(done){const x=returnsOf(r.id).slice(-1)[0];if(x)showReturns([x.rid],"반납 확인증")}else ON.openReturn(r)};return b};
  c1.append(mk("h4",null,`반납 희망 ${w.length}명`));const ch1=mk("div","chips");w.forEach(r=>ch1.append(chip(r)));if(!w.length)ch1.append(mk("span","hint","없어요."));c1.append(ch1);
  c2.append(mk("h4",null,`이날 반납 ${rt.length}명`));const ch2=mk("div","chips");rt.forEach(r=>ch2.append(chip(r)));if(!rt.length)ch2.append(mk("span","hint","없어요."));c2.append(ch2);
  cols.append(c1,c2);box.append(cols);
}
function shiftMonth(n){const [y,m]=A.calMonth.split("-").map(Number);const d=new Date(y,m-1+n,1);A.calMonth=d.getFullYear()+"-"+pad2(d.getMonth()+1);A.calDay=A.calMonth+"-01";renderCal()}
$("calPrev").onclick=()=>shiftMonth(-1);$("calNext").onclick=()=>shiftMonth(1);
$("calToday").onclick=()=>{A.calMonth=today().slice(0,7);A.calDay=today();renderCal()};
$("calFold").onclick=()=>{A.calFold=!A.calFold;renderCal()};
function csv(){
  const q=v=>{v=v==null?"":String(v);return /[",\n]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v};
  const head=["번호","이름","구분","부서","노트북","추가 기기","대장 메모","상태","반납 희망일","반납일","반납 시각","반납 문서번호","누락 구성품","파손·고장","인수 담당자","메모"];
  const rows=sorted().map((r,i)=>{const rt=returnsOf(r.id).slice(-1)[0];
    return [i+1,r.name,r.role,r.dept,devOf(r),r.extra,r.ledger,ST[r.status||"out"],r.wish||"",r.date,r.time,rt?.cert||"",(rt?.missing||[]).join(" "),rt?.damage?.condition==="issue"?(rt.damage.issue||"있음"):"",rt?.receiver||"",r.memo]});
  return [head,...rows].map(a=>a.map(q).join(",")).join("\r\n");
}
$("bCsv").onclick=()=>{try{download(`노트북반납현황_${rY()}_${today()}.csv`,"\ufeff"+csv(),"text/csv;charset=utf-8");note("CSV 파일을 저장했어요.")}catch{$("tCsv").value=csv();$("pCsv").hidden=false}};
$("bCopyCsv").onclick=()=>copy($("tCsv").value,$("tCsv"),$("csvNote"));$("bCloseCsv").onclick=()=>{$("pCsv").hidden=true};
$("bAdd").onclick=()=>{$("pAdd").hidden=false;$("addNote").textContent="";$("tAdd").focus()};$("bCloseAdd").onclick=()=>{$("pAdd").hidden=true};
$("bDoAdd").onclick=async()=>{
  const rows=$("tAdd").value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>(l.includes("\t")?l.split("\t"):l.split(",")).map(x=>x.trim())).filter(c=>c[0]&&c[0]!=="이름").map(c=>({name:c[0],dept:c[1]||"",device:c[2]||"",memo:c[3]||""}));
  if(!rows.length)return;$("addNote").textContent="추가하는 중…";
  try{const x=await adm({action:"add",rows});if(!x.ok)throw x;$("addNote").textContent=`${x.added}명 추가${x.skipped?`, 이미 있는 ${x.skipped}명은 건너뜀`:""}.`;if(x.added)$("tAdd").value="";load()}catch{$("addNote").textContent="추가하지 못했어요."}
};
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ",DBL={"ㄲ":"ㄱ","ㄸ":"ㄷ","ㅃ":"ㅂ","ㅆ":"ㅅ","ㅉ":"ㅈ"};
function initial(n){const c=String(n||"").trim().charCodeAt(0);if(c>=0xAC00&&c<=0xD7A3){const k=CHO[Math.floor((c-0xAC00)/588)];return DBL[k]||k}return "기타"}
function renderKiosk(){
  if(!A.kiosk)return;const rows=sorted().filter(r=>(r.status||"out")!=="skip");
  $("kCount").textContent=`반납 ${rows.filter(r=>r.status==="in").length} / ${rows.length}명`;
  const keys=[...new Set(rows.map(r=>initial(r.name)))].sort((a,b)=>a.localeCompare(b,"ko"));if(A.cho&&!keys.includes(A.cho))A.cho="";
  const cho=$("kCho");cho.replaceChildren();
  for(const k of ["",...keys]){const b=mk("button",null,k||"전체");b.type="button";b.setAttribute("aria-pressed",String(A.cho===k));b.onclick=()=>{A.cho=k;renderKiosk()};cho.append(b)}
  const grid=$("kGrid");grid.replaceChildren();
  for(const r of rows){if(A.cho&&initial(r.name)!==A.cho)continue;const done=r.status==="in";
    const b=mk("button","kCard"+(done?" done":""));b.type="button";b.append(mk("span","kn",r.name),mk("span","kd",r.dept||""));if(done)b.append(mk("span","kok","반납 완료 · 확인증 보기"));
    b.onclick=()=>{if(done){const x=returnsOf(r.id).slice(-1)[0];if(x)showReturns([x.rid],"반납 확인증")}else ON.openReturn(r)};grid.append(b)}
}
function setOldKiosk(on){A.kiosk=on;$("kiosk").hidden=!on;document.body.style.overflow=on?"hidden":"";if(on){renderKiosk();$("kClose").focus()}}
$("bKiosk").onclick=()=>setOldKiosk(true);$("kClose").onclick=()=>setOldKiosk(false);

/* ========== 기기·교직원 ========== */
const DEV_ST=["사용 중","반납 예정","반납 완료","점검 대기","지급 가능","배정 완료","지급 확인 대기","지급 완료","수리 중","폐기·보관","지급 제외"];
if($("dSt").options.length<=1)for(const s of DEV_ST)$("dSt").add(new Option(s,s));
function visibleDevices(){
  const q=norm($("dq").value).toLowerCase(),st=$("dSt").value,rev=$("dRev").checked;
  return A.devices.filter(d=>(!st||d.deviceStatus===st)&&(!rev||d.needsReview==="Y")&&(!q||[d.managementNumber,d.assetNumber,d.model,d.serialNumber,d.currentStaffName,d.ip,prevOf(d)?.name].join(" ").toLowerCase().includes(q)))
    .sort((a,b)=>String(a.managementNumber||"zz").localeCompare(String(b.managementNumber||"zz"),"ko",{numeric:true}));
}
function renderAssets(){
  const list=visibleDevices(),t=$("dTable");t.replaceChildren();$("dCnt").textContent=`보이는 기기 ${list.length}대 / 전체 ${A.devices.length}대 · 관리자 확인 필요 ${A.devices.filter(d=>d.needsReview==="Y").length}대`;
  const h=mk("tr");for(const x of ["관리번호","자산번호","모델","제조번호","IP","현재 사용자","기존 반납자","구성품","상태",""])h.append(mk("th",null,x));t.append(h);
  for(const d of list){const tr=mk("tr"),tdS=mk("td"),p=prevOf(d);tdS.append(badge(d.deviceStatus));if(d.needsReview==="Y")tdS.append(" ",badge("확인 필요"));
    const b=mk("button","small","자세히");b.type="button";b.onclick=()=>{A.devOpen=d.deviceId;renderDevDetail()};const tdB=mk("td");tdB.append(b);
    tr.append(mk("td",null,d.managementNumber||"-"),mk("td",null,d.assetNumber||"-"),mk("td",null,d.model||"-"),mk("td",null,d.serialNumber||"-"),mk("td",null,d.ip||"-"),mk("td",null,d.currentStaffName||"-"),mk("td",null,p?p.name:"-"),mk("td",null,String(d.accessories||"").replace(/,/g,", ")),tdS,tdB);t.append(tr)}
  renderDevDetail();renderStaffTable();renderCarry();
}
$("dq").oninput=renderAssets;$("dSt").onchange=renderAssets;$("dRev").onchange=renderAssets;
function renderDevDetail(){
  const box=$("dDetail"),d=devById(A.devOpen);box.hidden=!d;if(!d)return;box.replaceChildren();
  box.append(mk("h3",null,`${mnOf(d)} · ${d.model||""}`));
  const g=mk("div","grid2"),f={};
  for(const [k,t] of [["managementNumber","관리번호"],["assetNumber","자산번호"],["model","모델명"],["serialNumber","제조번호"],["ip","IP"],["accessories","구성품(쉼표로)"],["note","메모"]]){const l=mk("label",null,t),i=mk("input");i.type="text";i.value=d[k]||"";f[k]=i;l.append(i);g.append(l)}
  const rv=mk("label","mini"),rc=mk("input");rc.type="checkbox";rc.checked=d.needsReview==="Y";rv.append(rc," 관리자 확인 필요");
  const stl=mk("label",null,"상태 바꾸기(사유 필수)"),ss2=mk("select");ss2.add(new Option("그대로 ("+d.deviceStatus+")",""));for(const s of ["사용 중","반납 예정","반납 완료","점검 대기","수리 중","폐기·보관","지급 제외"])ss2.add(new Option(s,s));stl.append(ss2);
  const wl=mk("label",null,"사유"),why=mk("input");why.type="text";wl.append(why);g.append(stl,wl);
  const save=mk("button","primary small","저장");save.type="button";const msg=mk("span","mini");
  save.onclick=async()=>{const patch={};for(const k in f)patch[k]=f[k].value;patch.needsReview=rc.checked?"Y":"";msg.textContent="저장하는 중…";
    try{const x=await adm({action:"device_update",deviceId:d.deviceId,patch,status:ss2.value,reason:why.value.trim()});if(!x.ok)throw x;msg.textContent="저장했어요.";load()}catch(e){msg.textContent=errMsg(e)}};
  const qr=mk("button","small","이 기기 QR 스티커");qr.type="button";qr.onclick=()=>printStickers([d]);
  const close=mk("button","small","닫기");close.type="button";close.onclick=()=>{A.devOpen="";renderDevDetail()};
  const act=mk("div","act");act.append(save,qr,close,msg);
  box.append(g,rv,act,mk("h3",null,"사용 이력"));
  const tl=mk("div","tl");
  const ev=[...A.log.filter(l=>l.deviceId===d.deviceId).map(l=>({t:l.timestamp,s:`${l.action} · ${l.previousStatus||"-"} → ${l.newStatus||"-"} · ${l.operator||""}${l.reason?" · "+l.reason:""}`}))].sort((a,b)=>String(b.t).localeCompare(String(a.t)));
  for(const e of ev){const x=mk("div");x.append(mk("b",null,String(e.t).slice(0,16)),e.s);tl.append(x)}
  if(!ev.length)tl.append(mk("div","mini","기록이 없어요."));box.append(tl);box.scrollIntoView({block:"nearest"});
}
$("bQr").onclick=()=>printStickers(visibleDevices());
async function printStickers(devs){try{await loadScript(LIB.qr)}catch{}openPreview({title:"관리번호 QR 스티커",orient:"portrait",pages:D.stickers(devs,nowStamp()),file:`QR스티커_${today()}.pdf`})}
$("bDevAdd").onclick=async()=>{
  const rows=$("tDevAdd").value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>(l.includes("\t")?l.split("\t"):l.split(",")).map(x=>x.trim()))
    .map(c=>({managementNumber:c[0]||"",assetNumber:c[1]||"",model:c[2]||"",serialNumber:c[3]||"",ip:c[4]||"",accessories:(c[5]||conf().defaultAccessories||"노트북,충전기").split(/[\/,]/).map(x=>x.trim()).filter(Boolean)}));
  if(!rows.length)return;$("devAddNote").textContent="등록하는 중…";
  try{const x=await adm({action:"device_add",rows});if(!x.ok)throw x;$("devAddNote").textContent=`${x.added}대 등록(점검 대기)${x.skipped.length?`, 겹치는 번호 ${x.skipped.join(", ")} 건너뜀`:""}.`;if(x.added)$("tDevAdd").value="";load()}
  catch(e){$("devAddNote").textContent=errMsg(e)}
};
function renderStaffTable(){
  const ys=[...new Set([iY(),rY(),...A.staff.map(s=>String(s.academicYear))])].sort().reverse(),sel=$("sYear"),keep=sel.value||iY();
  sel.replaceChildren(...ys.map(y=>new Option(y+"학년도",y)));sel.value=ys.includes(keep)?keep:iY();
  const list=staffOf(sel.value).sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko")),t=$("sTable");t.replaceChildren();$("sCnt").textContent=`${list.length}명`;
  const h=mk("tr");for(const x of ["성명","부서","담당 교과","구분","지급 상태",""])h.append(mk("th",null,x));t.append(h);
  for(const s of list){const tr=mk("tr"),td=mk("td"),b=mk("button","small","고치기");b.type="button";
    b.onclick=async()=>{const dept=prompt("부서",s.department||"");if(dept===null)return;const subj=prompt("담당 교과",s.subject||"");if(subj===null)return;const stt=prompt("구분 (신규/전입/재직/계속 사용/지급 제외)",s.staffStatus||"");if(stt===null)return;
      try{const x=await adm({action:"staff_update",staffId:s.staffId,year:s.academicYear,patch:{department:dept,subject:subj,staffStatus:stt}});if(!x.ok)throw x;load()}catch(e){note(errMsg(e))}};
    td.append(b);const tdS=mk("td");tdS.append(badge(String(s.academicYear)===iY()?staffState(s):(s.issueStatus||"미배정")));
    tr.append(mk("td",null,s.name),mk("td",null,s.department||"미정"),mk("td",null,s.subject||"미정"),mk("td",null,s.staffStatus||""),tdS,td);t.append(tr)}
}
$("sYear").onchange=renderStaffTable;
$("bStaffAdd").onclick=async()=>{
  const rows=$("tStaff").value.split(/\r?\n/).map(l=>l.trim()).filter(Boolean).map(l=>(l.includes("\t")?l.split("\t"):l.split(",")).map(x=>x.trim())).filter(c=>c[0]&&!/^(성명|이름)$/.test(c[0]))
    .map(c=>({name:c[0],department:c[1]||"",subject:c[2]||"",staffStatus:c[3]||"신규"}));
  if(!rows.length)return;$("staffNote").textContent="등록하는 중…";
  try{const x=await adm({action:"staff_add",rows,year:$("sYear").value||iY()});if(!x.ok)throw x;$("staffNote").textContent=`${x.added}명 등록${x.skipped?`, 이미 있는 ${x.skipped}명 건너뜀`:""}.`;if(x.added)$("tStaff").value="";load()}
  catch(e){$("staffNote").textContent=errMsg(e)}
};
const coSel=new Set();
function renderCarry(){
  const q=norm($("coq").value),box=$("coList");box.replaceChildren();
  const list=sorted().filter(r=>(r.status||"out")==="out"&&(!q||norm(r.name).includes(q)||chos(r.name).includes(q)));
  for(const r of list){const l=mk("label"),c=mk("input");c.type="checkbox";c.checked=coSel.has(r.id);c.onchange=()=>{c.checked?coSel.add(r.id):coSel.delete(r.id)};l.append(c,mk("span",null,r.name),mk("span","wd",r.dept||""));box.append(l)}
  if(!list.length)box.append(mk("span","mini","이월할 수 있는 미반납 교직원이 없어요."));
}
$("coq").oninput=renderCarry;
$("bCarry").onclick=async()=>{
  if(!coSel.size){$("coNote").textContent="선생님을 골라 주세요.";return}
  if(!confirm(`${coSel.size}명을 반납 없이 ${iY()}학년도로 이월할까요? (반납 명단에서는 ‘제외’로 바뀌고 기록이 남아요)`))return;
  try{const x=await adm({action:"carryover",ids:[...coSel]});if(!x.ok)throw x;$("coNote").textContent=`${x.carried}명 이월했어요.`;coSel.clear();load()}catch(e){$("coNote").textContent=errMsg(e)}
};

/* ========== 확인증 · 관리대장 출력 ========== */
const DOCS=[
  ["giveSel","선택한 교직원 지급 확인증","A4 세로 · 1부 또는 2부"],["retSel","선택한 교직원 반납 확인증","A4 세로 · 1부 또는 2부"],
  ["giveAll","전체 지급 확인증 일괄","고른 학년도 전체"],["retAll","전체 반납 확인증 일괄","고른 학년도 전체"],
  ["giveLedger","노트북 지급대장","A4 가로"],["returnLedger","노트북 반납대장","A4 가로"],["checkLedger","반납 기기 점검대장","A4 가로"],
  ["notIssued","미지급 교직원 명단","A4 가로"],["notReturned","미반납 교직원 명단","A4 가로"],["damage","파손 및 고장 기자재 현황","A4 가로"],
  ["history","교직원별 지급·반납 이력","A4 가로"],["assetLedger","노트북 자산대장","A4 가로"]];
if(!$("docTypes").children.length)$("docTypes").append(...DOCS.map(([k,t,s],i)=>{const l=mk("label"),r=mk("input");r.type="radio";r.name="doc";r.value=k;r.checked=i===0;const sp=mk("span",null,t);sp.append(mk("small",null,s));l.append(r,sp);return l}));
function people(){
  const m=new Map();
  for(const r of A.rows.values()){const k=r.staffId||r.id;m.set(k,{key:k,ids:new Set([r.id,k]),name:r.name,dept:r.dept})}
  for(const s of A.staff){const p=m.get(s.staffId);if(p){p.dept=p.dept||s.department}else m.set(s.staffId,{key:s.staffId,ids:new Set([s.staffId]),name:s.name,dept:s.department})}
  return [...m.values()].sort((a,b)=>String(a.name).localeCompare(String(b.name),"ko"));
}
const tidKey=tid=>{const r=A.rows.get(tid);return r?(r.staffId||r.id):tid};
function years(){const ys=new Set([iY(),rY()]);for(const x of [...A.gives,...A.returns])if(x.year||x.academicYear)ys.add(String(x.year||x.academicYear));return [...ys].sort().reverse()}
function renderWho(){
  const ysel=$("prYear"),keep=ysel.value,ys=years();
  ysel.replaceChildren(new Option("전체 학년도",""),...ys.map(y=>new Option(y+"학년도",y)));ysel.value=keep===""||ys.includes(keep)?keep:"";
  depts();const dept=$("prDept").value,box=$("prWho");box.replaceChildren();
  for(const p of people()){if(dept&&p.dept!==dept)continue;const l=mk("label"),c=mk("input");c.type="checkbox";c.checked=A.sel.has(p.key);
    c.onchange=()=>{c.checked?A.sel.add(p.key):A.sel.delete(p.key);$("prCount").textContent=`${A.sel.size}명 선택됨`};l.append(c,mk("span",null,p.name),mk("span","wd",p.dept||""));box.append(l)}
  $("prCount").textContent=`${A.sel.size}명 선택됨`;
}
$("prDept").onchange=renderWho;$("prYear").onchange=renderWho;
$("prAll").onclick=()=>{const d=$("prDept").value;for(const p of people())if(!d||p.dept===d)A.sel.add(p.key);renderWho()};
$("prNone").onclick=()=>{const d=$("prDept").value;for(const p of people())if(!d||p.dept===d)A.sel.delete(p.key);renderWho()};
$("prDeptSel").onclick=()=>{const d=$("prDept").value;A.sel=new Set(people().filter(p=>!d||p.dept===d).map(p=>p.key));renderWho()};
const e2=v=>esc(v==null?"":v);
$("prGo").onclick=async()=>{
  const kind=document.querySelector('input[name=doc]:checked').value,Y=$("prYear").value,yl=Y?Y+"학년도":"전체 학년도",mode=document.querySelector('input[name=prMode]:checked').value;
  const sel=A.sel,now=nowStamp(),okY=x=>!Y||String(x.year||x.academicYear)===Y,dsel=$("prDept").value,sub=`${yl}${dsel?" · "+dsel:""} · ${sel.size}명 선택`;
  const certs=async(k,ids,title)=>{
    if(!ids.length){$("prNote").textContent="고른 조건에 맞는 확인증이 없어요.";return}
    $("prNote").textContent=`확인증 ${ids.length}장을 불러오는 중…`;
    try{const x=await adm({action:"records",kind:k,ids,log:true});if(!x.ok)throw x;$("prNote").textContent="";
      const order=new Map(ids.map((r,i)=>[r,i]));x.recs.sort((a,b)=>order.get(a.issueId||a.rid)-order.get(b.issueId||b.rid));
      openPreview({title,orient:"portrait",mode,recs:x.recs,remake(m){return D.certPages(k==="give"?"issue":"return",this.recs,nowStamp(),m)},file:`${title.replace(/\s/g,"")}_${Y||"전체"}_${today()}.pdf`})}
    catch(e){$("prNote").textContent=errMsg(e)}};
  if(kind==="giveSel"||kind==="giveAll")return certs("give",A.gives.filter(g=>g.issueStatus==="지급 완료"&&okY(g)&&(kind==="giveAll"||sel.has(g.staffId))).map(g=>g.issueId),"지급 확인증");
  if(kind==="retSel"||kind==="retAll")return certs("return",A.returns.filter(r=>okY(r)&&(kind==="retAll"||sel.has(tidKey(r.tid)))).map(r=>r.rid),"반납 확인증");
  let doc;const devT=x=>[x.managementNumber&&x.managementNumber+"번",x.model,x.assetNumber||x.asset_no,x.ip&&"IP "+x.ip].filter(Boolean).join(" · ");
  if(kind==="giveLedger"){const recs=A.gives.filter(g=>okY(g)&&sel.has(g.staffId)&&!["배정 취소"].includes(g.issueStatus));
    doc={title:"교직원 노트북 지급대장",cols:[{h:"연번",w:10,c:1},{h:"문서번호",w:28,c:1},{h:"학년도",w:14,c:1},{h:"부서",w:26},{h:"성명",w:18,c:1},{h:"관리번호",w:16,c:1},{h:"모델",w:32},{h:"자산번호",w:28},{h:"제조번호",w:24},{h:"지급일",w:20,c:1},{h:"구성품",w:27},{h:"담당자",w:16,c:1},{h:"상태",w:16,c:1}],
      rows:recs.map((g,i)=>[i+1,e2(g.certNo||"-"),e2(g.academicYear),e2(g.department),e2(g.staffName),e2(g.managementNumber),e2(g.model),e2(g.assetNumber),e2(g.serialNumber),e2(String(g.issuedAt||"").slice(0,10)||"-"),e2((g.accessories||[]).join(", ")),e2(g.issuedBy),e2(g.issueStatus)])}}
  else if(kind==="returnLedger"){const recs=A.returns.filter(r=>okY(r)&&sel.has(tidKey(r.tid)));
    doc={title:"교직원 노트북 반납대장",cols:[{h:"연번",w:10,c:1},{h:"문서번호",w:28,c:1},{h:"부서",w:26},{h:"성명",w:18,c:1},{h:"기기",w:50},{h:"지급일",w:20,c:1},{h:"반납일",w:24,c:1},{h:"반납 구성품",w:28},{h:"누락",w:18,c:1},{h:"파손·고장",w:27},{h:"인수 담당자",w:16,c:1},{h:"현재 기기 상태",w:10,c:1}],
      rows:recs.map((r,i)=>{const d=r.device_id?devById(r.device_id):null;return [i+1,e2(r.cert),e2(r.dept),e2(r.name),e2(d?devT(d):[r.model,r.asset_no,r.ip&&"IP "+r.ip].filter(Boolean).join(" · ")),e2(r.issue_date||"기록 없음"),e2(`${r.return_date} ${r.return_time||""}`),e2((r.returned_items||[]).join(", ")),e2((r.missing||[]).join(", ")||"없음"),e2(r.damage&&r.damage.condition==="issue"?(r.damage.issue||"있음"):"없음"),e2(r.receiver),e2(d?d.deviceStatus:"")]})}}
  else if(kind==="checkLedger"){const recs=A.checks.filter(k=>!Y||String(k.checkedAt).slice(0,4)>=Y);const yn=v=>v===true||v==="true"||v==="TRUE"?"○":"×";
    doc={title:"반납 기기 점검대장",cols:[{h:"연번",w:10,c:1},{h:"점검일",w:26,c:1},{h:"기기",w:55},{h:"기존 반납자",w:22,c:1},{h:"실물",w:11,c:1},{h:"자료삭제",w:13,c:1},{h:"로그아웃",w:13,c:1},{h:"작동",w:11,c:1},{h:"충전기",w:12,c:1},{h:"구성품",w:12,c:1},{h:"특이사항",w:12,c:1},{h:"결과",w:20,c:1},{h:"점검자",w:16,c:1},{h:"메모",w:42}],
      rows:recs.map((k,i)=>{const d=devById(k.deviceId)||{},p=k.returnId?retById(k.returnId):null;return [i+1,e2(String(k.checkedAt).slice(0,16)),e2(devT(d)),e2(p?p.name:"-"),yn(k.physical),yn(k.dataErased),yn(k.logout),yn(k.normalOperation),yn(k.charger),yn(k.accessoriesChecked),yn(k.notesChecked),e2(k.result||k.inspectionStatus),e2(k.checkedBy),e2(k.memo)]})}}
  else if(kind==="notIssued"){const rs=staffOf(Y||iY()).filter(s=>sel.has(s.staffId)&&staffState(s)!=="지급 완료"&&!/이월/.test(staffState(s)));
    doc={title:"미지급 교직원 명단",cols:[{h:"연번",w:12,c:1},{h:"부서",w:45},{h:"성명",w:30,c:1},{h:"담당 교과",w:35},{h:"구분",w:25,c:1},{h:"상태",w:35,c:1},{h:"배정 기기",w:93}],
      rows:rs.map((s,i)=>{const g=activeGive(s.staffId);return [i+1,e2(s.department||"미정"),e2(s.name),e2(s.subject||"미정"),e2(s.staffStatus),e2(staffState(s)),e2(g?devT(g):"-")]})}}
  else if(kind==="notReturned"){const rs=sorted().filter(r=>sel.has(r.staffId||r.id)&&(r.status||"out")==="out");
    doc={title:"미반납 교직원 명단",cols:[{h:"연번",w:12,c:1},{h:"부서",w:40},{h:"성명",w:30,c:1},{h:"기기",w:75},{h:"반납 희망일",w:30,c:1},{h:"메모",w:88}],rows:rs.map((r,i)=>[i+1,e2(r.dept),e2(r.name),e2(devOf(r)),e2(r.wish?fmtDay(r.wish):""),e2(r.memo||"")])}}
  else if(kind==="damage"){
    const a=A.returns.filter(x=>okY(x)&&sel.has(tidKey(x.tid))&&((x.damage&&x.damage.condition==="issue")||(x.missing||[]).length)).map(x=>{const d=x.device_id?devById(x.device_id):null;return ["반납 점검",d?devT(d):[x.model,x.ip].join(" "),x.name,x.return_date,[x.damage&&x.damage.condition==="issue"?"파손·고장: "+(x.damage.issue||"있음"):"",(x.missing||[]).length?"누락: "+x.missing.join(", "):""].filter(Boolean).join(" / "),d?d.deviceStatus:""]});
    const b=A.devices.filter(d=>d.deviceStatus==="수리 중"||d.condition==="수리 필요").map(d=>["자산대장",devT(d),d.currentStaffName||(prevOf(d)?.name||"(보관)"),String(d.updatedAt).slice(0,10),d.condition||"",d.deviceStatus]);
    const c=A.repairs.filter(r=>r.status!=="완료").map(r=>["수리 신청",r.managementNumber||"-",r.name,String(r.createdAt).slice(0,10),r.symptom,r.status]);
    doc={title:"파손 및 고장 기자재 현황",cols:[{h:"연번",w:12,c:1},{h:"구분",w:24,c:1},{h:"기기",w:70},{h:"사용자",w:35,c:1},{h:"일자",w:24,c:1},{h:"내용",w:80},{h:"현재 상태",w:30,c:1}],rows:[...a,...b,...c].map((r,i)=>[i+1,...r.map(e2)])}}
  else if(kind==="history"){const rows=[];
    for(const p of people()){if(!sel.has(p.key))continue;
      const evs=[...A.gives.filter(g=>g.staffId===p.key&&okY(g)).map(g=>({k:"지급",d:String(g.issuedAt||g.assignedAt).slice(0,10),no:g.certNo,dv:devT(g),it:(g.accessories||[]).join(", "),st:g.issueStatus})),
        ...A.returns.filter(r=>p.ids.has(r.tid)&&okY(r)).map(r=>({k:"반납",d:r.return_date,no:r.cert,dv:[r.model,r.ip&&"IP "+r.ip].filter(Boolean).join(" · "),it:(r.returned_items||[]).join(", "),st:[(r.missing||[]).length?"누락 "+r.missing.join(","):"",r.damage&&r.damage.condition==="issue"?"파손·고장":""].filter(Boolean).join(" · ")||"정상"}))].sort((a,b)=>String(a.d).localeCompare(String(b.d)));
      if(!evs.length)rows.push([e2(p.name),e2(p.dept),"-","-","-","-","-","기록 없음"]);
      for(const e of evs)rows.push([e2(p.name),e2(p.dept),e.k,e2(e.d),e2(e.no||"-"),e2(e.dv),e2(e.it),e2(e.st)])}
    doc={title:"교직원별 지급·반납 이력",cols:[{h:"성명",w:24,c:1},{h:"부서",w:30},{h:"구분",w:16,c:1},{h:"일자",w:26,c:1},{h:"문서번호",w:30,c:1},{h:"기기",w:60},{h:"구성품",w:45},{h:"상태·비고",w:44}],rows}}
  else if(kind==="assetLedger"){const recs=visibleDevices();
    doc={title:"노트북 자산대장",cols:[{h:"연번",w:10,c:1},{h:"관리번호",w:18,c:1},{h:"자산번호",w:30},{h:"모델",w:40},{h:"제조번호",w:30},{h:"IP",w:14,c:1},{h:"현재 사용자",w:24,c:1},{h:"상태",w:24,c:1},{h:"구성품",w:35},{h:"갱신",w:26,c:1},{h:"메모",w:24}],
      rows:recs.map((d,i)=>[i+1,e2(d.managementNumber),e2(d.assetNumber),e2(d.model),e2(d.serialNumber),e2(d.ip),e2(d.currentStaffName),e2(d.deviceStatus),e2(String(d.accessories||"").replace(/,/g,", ")),e2(String(d.updatedAt).slice(0,10)),e2(d.note)])}}
  $("prNote").textContent="";
  openPreview({pages:D.ledger({...doc,sub,now}),orient:"landscape",title:doc.title,file:`${doc.title.replace(/\s/g,"")}_${Y||"전체"}_${today()}.pdf`});
};
$("prXlsx").onclick=async()=>{
  $("prNote").textContent="엑셀 파일을 만드는 중…";
  try{await loadScript(LIB.xlsx)}catch{$("prNote").textContent="엑셀 도구를 불러오지 못했어요.";return}
  const X=window.XLSX,wb=X.utils.book_new();
  const add=(name,rows)=>X.utils.book_append_sheet(wb,X.utils.json_to_sheet(rows.length?rows:[{"내용":"자료 없음"}]),name);
  add("지급현황",A.gives.map(g=>({문서번호:g.certNo,학년도:g.academicYear,성명:g.staffName,부서:g.department,관리번호:g.managementNumber,자산번호:g.assetNumber,모델:g.model,제조번호:g.serialNumber,IP:g.ip,배정일:g.assignedAt,지급일:g.issuedAt,구성품:(g.accessories||[]).join(","),수령상태:g.condition,특이사항:g.conditionNote,담당자:g.issuedBy,상태:g.issueStatus,취소사유:g.cancelReason})));
  add("반납현황",A.returns.map(r=>({문서번호:r.cert,학년도:r.year,성명:r.name,부서:r.dept,모델:r.model,IP:r.ip,반납일:r.return_date,시각:r.return_time,반납구성품:(r.returned_items||[]).join(","),누락:(r.missing||[]).join(","),파손고장:r.damage&&r.damage.condition==="issue"?(r.damage.issue||"있음"):"",인수담당자:r.receiver,특이사항:r.note})));
  add("점검현황",A.checks.map(k=>{const d=devById(k.deviceId)||{};return {점검일:k.checkedAt,관리번호:d.managementNumber,모델:d.model,실물:k.physical,자료삭제:k.dataErased,로그아웃:k.logout,작동:k.normalOperation,충전기:k.charger,구성품:k.accessoriesChecked,특이사항:k.notesChecked,결과:k.result,점검자:k.checkedBy,메모:k.memo}}));
  add("자산대장",A.devices.map(d=>({관리번호:d.managementNumber,자산번호:d.assetNumber,모델:d.model,제조번호:d.serialNumber,IP:d.ip,현재사용자:d.currentStaffName,상태:d.deviceStatus,기기상태:d.condition,구성품:d.accessories,확인필요:d.needsReview,메모:d.note,갱신:d.updatedAt})));
  X.writeFile(wb,`노트북ON_현황_${today()}.xlsx`);$("prNote").textContent="엑셀 파일을 저장했어요.";
};

/* ========== 수리 신청 ========== */
function renderRepairs(){
  const t=$("pTable");t.replaceChildren();const h=mk("tr");for(const x of ["접수","이름","관리번호","증상","연락","상태","처리"])h.append(mk("th",null,x));t.append(h);
  const list=[...A.repairs].sort((a,b)=>String(b.createdAt).localeCompare(String(a.createdAt)));
  for(const r of list){const tr=mk("tr"),tdS=mk("td");tdS.append(badge(r.status||"접수"));
    const td=mk("td"),sel=mk("select");for(const s of ["접수","처리 중","완료"])sel.add(new Option(s,s));sel.value=r.status||"접수";
    const memo=mk("input");memo.type="text";memo.placeholder="처리 메모";memo.value=r.memo||"";
    const dv=A.devices.find(d=>r.managementNumber&&norm(d.managementNumber)===norm(r.managementNumber));
    const tr2=mk("label","mini"),cb=mk("input");cb.type="checkbox";tr2.append(cb,dv?` ${dv.managementNumber}번을 수리 중으로`:" (관리번호와 맞는 기기 없음)");cb.disabled=!dv;
    const b=mk("button","small primary","저장");b.type="button";
    b.onclick=async()=>{try{const x=await adm({action:"repair_update",reqId:r.reqId,status:sel.value,memo:memo.value,deviceId:dv?.deviceId||"",toRepair:cb.checked});if(!x.ok)throw x;note("수리 신청을 저장했어요.");load()}catch(e){note(errMsg(e))}};
    td.append(sel," ",memo," ",tr2," ",b);
    tr.append(mk("td",null,String(r.createdAt).slice(0,16)),mk("td",null,r.name),mk("td",null,r.managementNumber||"-"),mk("td",null,r.symptom),mk("td",null,r.contact||"-"),tdS,td);t.append(tr)}
  if(!list.length){const tr=mk("tr"),td=mk("td",null,"수리 신청이 없어요.");td.colSpan=7;tr.append(td);t.append(tr)}
}

/* ========== 환경설정 ========== */
const CF=[["schoolName","학교명"],["department","담당 부서"],["issueFrom","지급 기간 시작"],["issueTo","지급 기간 끝"],["pickupPlace","수령 장소"],["issuerDefault","지급 담당자 기본값"],
  ["defaultAccessories","기본 구성품(쉼표로)"],["kioskDoneSec","키오스크 완료 후 초기화(초)"],["kioskIdleSec","키오스크 무입력 초기화(초)"],["pledgeText","수령 확인 문구"],["certIssueText","지급 확인증 문구"],["certReturnText","반납 확인증 문구"]];
function renderConfig(){
  const g=$("cfGrid");if(!g.children.length)for(const [k,t] of CF){const l=mk("label",null,t),i=mk(/Text$/.test(k)?"textarea":"input");if(i.tagName==="INPUT")i.type="text";i.id="cf_"+k;l.append(i);g.append(l)}
  for(const [k] of CF){const i=$("cf_"+k);if(document.activeElement!==i)i.value=conf()[k]||""}
  $("ysInfo").textContent=`지금은 반납 ${rY()}학년도 / 지급 ${iY()}학년도예요. 전환하면 반납 ${iY()}학년도 / 지급 ${+iY()+1}학년도가 되고, ${iY()}학년도에 노트북을 받은 선생님들이 다음 반납 대상으로 자동 연결돼요. 기존 기록은 그대로 남아요.`;
}
$("cfForm").onsubmit=async e=>{e.preventDefault();const patch={};for(const [k] of CF)patch[k]=$("cf_"+k).value.trim();$("cfNote").textContent="저장하는 중…";
  try{const x=await adm({action:"config",patch});if(!x.ok)throw x;$("cfNote").textContent="설정을 저장했어요.";load()}catch(err){$("cfNote").textContent=errMsg(err)}};
$("bYear").onclick=async()=>{
  const want=String(+iY()+1);if($("ysConfirm").value.trim()!==want){$("ysNote").textContent=`확인을 위해 ${want}을(를) 입력해 주세요.`;return}
  if(!confirm(`${iY()}학년도 → 반납 학년도, ${want}학년도 → 지급 학년도로 전환할까요?`))return;
  try{const x=await adm({action:"year_switch",confirm:want});if(!x.ok)throw x;$("ysNote").textContent=`전환했어요. 반납 ${x.returnYear}학년도 대상 ${x.added}명을 연결했어요.`;$("ysConfirm").value="";await load()}catch(e){$("ysNote").textContent=errMsg(e)}
};
$("bInteg").onclick=async()=>{
  $("integOut").textContent="점검하는 중…";
  try{const x=await adm({action:"integrity"});if(!x.ok)throw x;const out=$("integOut");out.replaceChildren();
    if(!x.problems.length){out.append(mk("div","okBox","지급대장과 자산대장이 서로 맞아요. 부분 저장된 기록이 없어요."));return}
    out.append(mk("div","warnBox",`맞지 않는 기록 ${x.problems.length}건`));for(const p of x.problems)out.append(mk("div",null,`${(devById(p.deviceId)||{}).managementNumber||p.deviceId}: 지금 ${p.now} → ${p.want} (${p.why})`));
    const b=mk("button","primary small","자산대장을 지급대장에 맞춰 복구");b.type="button";b.onclick=async()=>{const y=await adm({action:"integrity",fix:true});out.textContent=y.ok?`${y.problems.length}건 복구했어요. 변경이력에 남았어요.`:errMsg(y);load()};out.append(b)}
  catch(e){$("integOut").textContent=errMsg(e)}
};
async function backup(){
  note("백업 자료를 만드는 중…");
  try{const x=await adm({action:"backup"});if(!x.ok)throw x;download(`노트북ON_백업_${x.at.replace(/[: ]/g,"-")}.json`,JSON.stringify(x,null,1),"application/json");note("백업 파일을 저장했어요. 서명이 들어 있으니 안전한 곳에 보관해 주세요.")}
  catch(e){note(errMsg(e))}
}
$("bBackup").onclick=backup;
$("fRestore").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;let data;try{data=JSON.parse(await f.text())}catch{$("integOut").textContent="백업 파일을 읽지 못했어요.";return}
  if(!confirm("백업 파일 내용을 ‘복구_날짜_탭이름’ 새 탭으로 시트에 넣을까요? 지금 쓰는 탭은 바꾸지 않아요."))return;
  try{const x=await adm({action:"restore",sheets:data.sheets||data});if(!x.ok)throw x;$("integOut").textContent=`복구본 탭 ${x.made.length}개를 만들었어요: ${x.made.join(", ")}. 필요한 값만 원래 탭으로 옮겨 주세요.`}catch(err){$("integOut").textContent=errMsg(err)}
  e.target.value="";
};
for(const b of document.querySelectorAll("[data-km]"))b.onclick=async()=>{
  const m=b.dataset.km;if(!confirm(`${b.textContent}로 바꿀까요? 관리자 로그인은 풀리고, 나올 때 비밀번호를 다시 넣어야 해요.`))return;
  try{await api({action:"logout",tok:A.tok})}catch{}setAdminTok("");ON.setKioskMode(m);location.hash="#home";
};
})();
