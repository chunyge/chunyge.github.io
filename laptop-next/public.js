/* 노트북 ON — 교직원 화면 (반납하기 · 지급받기 · 확인증 · 수리 신청) */
(function(){
const {$,mk,api,errMsg,ERR,norm,fmtDay,pd,ls,ss,rid,note,makePad,openPreview,doPrint,doPdf,kioskDone,kioskMode}=ON;
const D=window.Docs;
function wishOk(v){const c=ON.cfg,d=pd(v);if(!d)return false;if(v<c.from||v>c.to)return false;return c.weekend||(d.getDay()%6!==0)}

/* ---------- 📥 반납 ---------- */
let findT=0,findSeq=0;
$("q").oninput=()=>{clearTimeout(findT);findT=setTimeout(findNames,300)};
$("q").onkeydown=e=>{if(e.key!=="Enter")return;const bs=$("sug").querySelectorAll("button");if(bs.length===1){e.preventDefault();bs[0].click()}};
async function findNames(){
  const q=norm($("q").value).toLowerCase(),box=$("sug");
  if(q.length<2){box.replaceChildren();if(q.length===1)box.append(mk("span","hint","두 글자 이상 입력해 주세요."));return}
  const my=++findSeq;box.replaceChildren(mk("span","hint","찾는 중…"));
  let rows;
  try{const x=await api({action:"find",q});if(my!==findSeq)return;if(!x.ok)throw x;rows=x.rows||[];if(x.cfg)ON.cfg=x.cfg}
  catch{if(my===findSeq)box.replaceChildren(mk("span","hint","연결하지 못했어요. 인터넷 연결을 확인해 주세요."));return}
  box.replaceChildren();
  if(!rows.length){box.append(mk("span","hint","찾는 이름이 없어요. 철자를 확인해 주세요."));return}
  for(const r of rows){const b=mk("button");b.type="button";b.append(mk("span",null,r.name),mk("span","sd",r.dept||""));
    b.setAttribute("aria-pressed",String(ON.pick?.id===r.id));b.onclick=()=>{ON.pick={id:r.id,name:r.name,dept:r.dept,wish:r.wish||""};renderPick();findNames()};box.append(b)}
}
function renderPick(){
  const p=ON.pick,box=$("pick");box.hidden=!p;if(!p)return;
  $("pName").textContent=p.name;$("pDept").textContent=p.dept||"";$("pState").textContent="";
  const w=$("pWish"),c=ON.cfg;w.min=c.from;w.max=c.to;if(document.activeElement!==w)w.value=p.wish||"";
  $("pWishNote").textContent=p.wish?fmtDay(p.wish)+(wishOk(p.wish)?"":" (기간 밖)"):`${fmtDay(c.from)} ~ ${fmtDay(c.to)}${c.weekend?"":" 평일"} 중에서 골라 주세요.`;
  $("pWishClr").hidden=!p.wish;
}
ON.renderPick=renderPick;
async function saveWish(v){
  const p=ON.pick;if(!p)return;const c=ON.cfg;
  if(v&&!wishOk(v)){$("pWishNote").textContent=`${fmtDay(c.from)} ~ ${fmtDay(c.to)}${c.weekend?"":" 평일"} 안에서 골라 주세요.`;$("pWish").value=p.wish||"";return}
  $("pWishNote").textContent="저장하는 중…";
  try{const x=await api({action:"wish",id:p.id,wish:v});if(!x.ok)throw x;p.wish=v;renderPick();$("pWishNote").textContent=v?"희망일을 저장했어요: "+fmtDay(v):"희망일을 지웠어요."}
  catch(e){$("pWishNote").textContent=errMsg(e)}
}
$("pWish").onchange=e=>saveWish(e.target.value);
$("pWishClr").onclick=()=>saveWish("");
$("pReturn").onclick=()=>ON.pick&&openReturn(ON.pick);

const dlg=$("dlg");let cur=null,checkedName="",retReq="";
const rPad=makePad($("pad"),()=>check());
$("padClear").onclick=()=>rPad.reset();
const cond=()=>{const r=document.querySelector('input[name=cond]:checked');return r?r.value:""};
function openReturn(t){
  cur={...t,info:null,returned:false};checkedName="";retReq=rid();
  $("dTitle").textContent=`${t.name} 선생님 노트북 반납`;
  for(const id of ["dName","dIssue","dNote"])$(id).value="";$("dErr").textContent="";
  $("cWipe").checked=false;$("cLogout").checked=false;for(const r of document.querySelectorAll('input[name=cond]'))r.checked=false;
  $("dRecv").value=kioskMode()?"":ls.get("laptopReceiver");
  $("dSteps").hidden=true;$("dDone").hidden=true;$("dOk").hidden=true;
  if(!dlg.open)dlg.showModal();check();$("dName").focus();
}
ON.openReturn=openReturn;
async function verifyName(){
  const v=$("dName").value.trim();if(!cur||norm(v)!==norm(cur.name)||checkedName===norm(v))return;
  checkedName=norm(v);$("dNameMsg").className="hint";$("dNameMsg").textContent="지급 기록을 불러오는 중…";
  let x;try{x=await api({action:"status",id:cur.id,name:v})}catch{checkedName="";$("dNameMsg").className="no";$("dNameMsg").textContent="연결하지 못했어요. 다시 입력해 주세요.";return}
  if(!x.ok){checkedName="";$("dNameMsg").className="no";$("dNameMsg").textContent=errMsg(x);return}
  $("dNameMsg").className="ok";$("dNameMsg").textContent="이름이 확인됐어요.";
  if(x.skip){$("dDone").hidden=false;$("dDoneMsg").textContent=ERR.skipped;return}
  if(x.returned){cur.returned=true;$("dDone").hidden=false;$("dDoneMsg").textContent="이미 반납이 끝났어요. 확인증은 처음 화면의 ‘지급·반납 확인증’에서 확인코드로 볼 수 있어요.";check();return}
  cur.info=x.issue;const i=x.issue;
  $("dIssueInfo").textContent=`최초 지급일: ${i.issue_date?D.krDate(i.issue_date):"기록 없음"} · 기기: ${[i.managementNumber&&"관리번호 "+i.managementNumber,i.model,i.ip&&"IP "+i.ip].filter(Boolean).join(" · ")||"-"}`;
  const tb=$("dItems");tb.replaceChildren();
  for(const it of (i.items&&i.items.length?i.items:["노트북","충전기"])){
    const tr=mk("tr"),cb=mk("input");cb.type="checkbox";cb.checked=true;cb.dataset.item=it;cb.setAttribute("aria-label",it+" 반납");cb.onchange=check;
    const td=mk("td");td.append(cb);tr.append(mk("td",null,D.ITEM_LABEL[it]||it),mk("td",null,"✓"),td);tb.append(tr);
  }
  $("dSteps").hidden=false;$("dOk").hidden=false;rPad.reset();check();
}
function check(){
  if(!cur)return;
  const v=$("dName").value.trim();
  if(v&&norm(v)!==norm(cur.name)){$("dNameMsg").className="no";$("dNameMsg").textContent="명단의 이름과 달라요. 다시 확인해 주세요."}
  else if(!v){$("dNameMsg").className="hint";$("dNameMsg").textContent="명단의 이름과 같으면 지급 기록을 불러와요."}
  $("padMsg").textContent=rPad.inked()?"서명했어요.":"손가락이나 마우스로 써 주세요.";
  $("dIssue").hidden=cond()!=="issue";
  const miss=[...document.querySelectorAll("#dItems input")].filter(c=>!c.checked).map(c=>c.dataset.item);
  $("dMiss").hidden=!miss.length;$("dMiss").textContent=miss.length?`누락된 구성품: ${miss.join(", ")} — 반납 확인증과 관리대장에 누락으로 남아요.`:"";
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
$("dForm").onsubmit=async e=>{
  e.preventDefault();check();if(!cur||$("dOk").disabled)return;
  const recv=$("dRecv").value.trim();if(!kioskMode())ls.set("laptopReceiver",recv);
  const c=cond();
  const data={sig:rPad.data(),checks:{wiped:$("cWipe").checked,logout:$("cLogout").checked},
    returned_items:[...document.querySelectorAll("#dItems input")].filter(x=>x.checked).map(x=>x.dataset.item),
    damage:{condition:c,issue:c==="issue"?$("dIssue").value.trim():""},note:$("dNote").value.trim(),receiver:recv};
  $("dOk").disabled=true;$("dErr").textContent="저장하는 중…";note("저장하는 중…");
  try{const x=await api({action:"return",id:cur.id,name:$("dName").value.trim(),data,requestId:retReq},{retry:2});
    if(!x.ok)throw x;
    if(x.already){$("dErr").textContent="";$("dDone").hidden=false;$("dSteps").hidden=true;$("dOk").hidden=true;$("dDoneMsg").textContent="이미 반납이 끝났어요.";return}
    dlg.close();note(`${cur.name} 선생님 노트북이 반납되었습니다.`);
    showDone("return",x.rec,x.certCode);ON.afterReturn&&ON.afterReturn();
  }catch(err){$("dErr").textContent=errMsg(err);$("dOk").disabled=false;note("저장하지 못했어요.")}
};

/* 완료 창 */
const okDlg=$("okDlg");let done=null;
const certDoc=(kind,rec)=>({kind,recs:[rec],title:kind==="give"?"지급 확인증":"반납 확인증",orient:"portrait",mode:"one",
  remake(mode){return D.certPages(kind==="give"?"issue":"return",this.recs,ON.nowStamp(),mode)},
  file:`${kind==="give"?"지급":"반납"}확인증_${rec.name||rec.staffName}_${rec.cert||rec.certNo}.pdf`});
ON.certDoc=certDoc;
function withPages(doc){doc.pages=doc.remake(doc.mode||"one");return doc}
function showDone(kind,rec,code){
  if(!rec)return;done={kind,rec};
  $("okTitle").textContent=kind==="give"?"지급되었습니다.":"반납되었습니다.";
  $("okName").textContent=`${rec.name||rec.staffName} 선생님`;
  $("okSub").textContent=kind==="give"?`문서번호 ${rec.certNo}`:`문서번호 ${rec.cert} · ${rec.return_date} ${rec.return_time||""} · 노트북은 점검 대기로 넘어가요`;
  $("okCode").hidden=!code;$("okCode").textContent=code?`확인증 확인코드: ${code} — 나중에 확인증을 다시 볼 때 필요해요. 사진으로 남겨 두세요.`:"";
  $("okNote").textContent="";$("okCount").textContent="";setupSms();if(!okDlg.open)okDlg.showModal();$("okPrev").focus();
  kioskDone($("okCount"));
}
ON.showDone=showDone;
$("okPrev").onclick=()=>{if(done)openPreview(certDoc(done.kind,done.rec))};
$("okPrint").onclick=()=>{if(done)doPrint(withPages(certDoc(done.kind,done.rec)))};
$("okPdf").onclick=()=>{if(done)doPdf(withPages(certDoc(done.kind,done.rec)),$("okNote"))};
$("okClose").onclick=()=>{okDlg.close();if(kioskMode())ON.kioskReset()};
const SMS_KEY="laptopSmsTo",SMS_DEFAULT="01051771435";
const smsTo=()=>ls.get(SMS_KEY).replace(/\D/g,"")||SMS_DEFAULT;
function smsBody(){const r=done.rec;return [`[교육정보부] ${r.name||r.staffName} 선생님 노트북 ${done.kind==="give"?"지급":"반납"} 완료`,`문서번호 ${r.cert||r.certNo}`,done.kind==="give"?String(r.issuedAt||"").slice(0,16):`${r.return_date} ${r.return_time||""}`].filter(Boolean).join("\n")}
function setupSms(){const to=smsTo();$("smsBox").hidden=!!kioskMode();$("smsGo").hidden=false;$("smsSet").hidden=true;$("smsTo").value=to;$("smsLink").href=`sms:${to}?&body=${encodeURIComponent(smsBody())}`;$("smsNote").textContent="휴대폰에서 누르면 문구가 채워진 문자 앱이 열려요."}
$("smsEdit").onclick=()=>{$("smsGo").hidden=true;$("smsSet").hidden=false;$("smsTo").focus()};
$("smsSave").onclick=()=>{const n=$("smsTo").value.replace(/\D/g,"");if(n.length<9||n.length>12){$("smsNote").textContent="숫자 9~12자리로 적어 주세요.";return}ls.set(SMS_KEY,n);setupSms();$("smsNote").textContent="번호를 이 기기에 저장했어요."};
$("smsCopy").onclick=async()=>{try{await navigator.clipboard.writeText(smsBody());$("smsNote").textContent="문구를 복사했어요."}catch{$("smsNote").textContent="복사하지 못했어요."}};

/* ---------- 📤 지급받기 ---------- */
const RC={token:"",recvNo:"",assign:null,req:"",timer:0,done:null};
const rcPad=makePad($("rcPad"),()=>rcCheck());
const PANES=["rc1","rcNew","rcWait","rc2","rc3","rc4","rcSigned","rcDone"];
function rcShow(p,step){for(const x of PANES)$(x).hidden=x!==p;for(const s of $("rcSteps").children){const n=+s.dataset.s;s.className=n<step?"done":n===step?"on":""}
  if(p==="rc4")setTimeout(()=>rcPad.reset(),30)}
function rcStop(){clearTimeout(RC.timer);RC.timer=0}
function rcReset(){rcStop();Object.assign(RC,{token:"",recvNo:"",assign:null,req:"",done:null});ss.set("rcTok","");
  for(const id of ["rcName","rcCode","nwSubj","rcCondNote"])$(id).value="";$("rcMatch").checked=false;$("rcAgree").checked=false;
  for(const r of document.querySelectorAll('input[name=rcCond]'))r.checked=false;$("rcItems").replaceChildren();$("rcDev").replaceChildren();$("rcDoneDl").replaceChildren();
  for(const id of ["rc1Err","nwErr","rc4Err","rcNote","rcCount"])$(id).textContent="";$("rcCodeBox").hidden=true;rcShow("rc1",1)}
ON.resetters.push(rcReset,()=>{ON.pick=null;$("q").value="";$("sug").replaceChildren();renderPick();for(const id of ["cName","cCode","pqName","pqMn","pqContact","pqSym"])$(id).value=""});
$("rc1").onsubmit=async e=>{
  e.preventDefault();const name=$("rcName").value.trim(),code=$("rcCode").value.replace(/\D/g,"");
  if(norm(name).length<2){$("rc1Err").textContent=ERR.need_name;return}
  $("rc1Err").textContent="확인하는 중…";
  try{const x=await api({action:"recv_start",name,code},{retry:1});if(!x.ok)throw x;
    if(x.found===false&&!x.token){$("rc1Err").textContent="";$("nwName").value=name;rcShow("rcNew",1);return}
    startSession(x)}
  catch(err){$("rc1Err").textContent=errMsg(err)}
};
$("nwBack").onclick=()=>rcShow("rc1",1);
$("rcNew").onsubmit=async e=>{
  e.preventDefault();$("nwErr").textContent="등록하는 중…";
  try{const x=await api({action:"recv_start",name:$("nwName").value,newStaff:{department:$("nwDept").value,subject:$("nwSubj").value.trim()}});if(!x.ok)throw x;startSession(x)}
  catch(err){$("nwErr").textContent=errMsg(err)}
};
function startSession(x){RC.token=x.token;RC.recvNo=x.recvNo;ss.set("rcTok",x.token);$("rcNo").textContent=x.recvNo;rcShow("rcWait",1);poll()}
async function poll(){
  rcStop();if(!RC.token)return;
  let x;try{x=await api({action:"recv_poll",token:RC.token})}catch{RC.timer=setTimeout(poll,5000);return}
  if(!x.ok){if(x.error==="no_session"){rcReset();$("rc1Err").textContent=ERR.no_session}return}
  if(x.recvNo)$("rcNo").textContent=x.recvNo;
  if(x.state==="expired"){rcReset();$("rc1Err").textContent=ERR.expired;return}
  if(x.state==="waiting"){rcShow("rcWait",1);RC.timer=setTimeout(poll,3000);return}
  if(x.state==="assigned"){if(!RC.assign||$("rcWait").hidden===false){RC.assign=x;RC.req=rid();renderAssign(x);rcShow("rc2",2)}return}
  if(x.state==="signed"){rcShow("rcSigned",4);$("rcSignedMsg").textContent=x.flagged?"이상 신고가 함께 접수됐어요. 담당자가 확인한 뒤 지급을 완료해요.":"교육정보부 담당자가 노트북을 건네며 확인하면 지급이 완료돼요.";RC.timer=setTimeout(poll,3000);return}
  if(x.state==="done"){showRcDone(x.rec,x.certCode);return}
}
function renderAssign(x){
  const d=x.device;$("rcWho").textContent=`${x.name} 선생님께 배정된 노트북입니다.`;
  $("rcMn").textContent=d.managementNumber||"번호 미등록";
  const dl=$("rcDev");dl.replaceChildren();
  for(const [k,v] of [["모델명",d.model],["자산번호",d.assetNumber||"미등록"],["구성품",(d.accessories||[]).map(i=>D.ITEM_LABEL[i]||i).join(", ")],["지급 예정일",D.krDate(d.issueDate)],["수령 장소",d.pickup]])
    if(v)dl.append(mk("dt",null,k),mk("dd",null,v));
  const box=$("rcItems");box.replaceChildren();
  for(const it of d.accessories||[]){const l=mk("label"),c=mk("input");c.type="checkbox";c.value=it;c.onchange=rcCheck;l.append(c," "+(D.ITEM_LABEL[it]||it));box.append(l)}
  $("rcPledge").textContent=ON.conf.pledgeText||"본인은 위 노트북 및 구성품을 수령하였으며, 학교의 정보보안 및 기기 관리 지침을 준수하고 전출·퇴직 또는 반납 요청 시 해당 물품을 반납하겠습니다.";
  rcCheck();
}
function rcCheck(){
  $("rc2Next").disabled=!$("rcMatch").checked;
  const c=(document.querySelector('input[name=rcCond]:checked')||{}).value;
  $("rcCondNote").hidden=c!=="issue";$("rcCondHint").hidden=c!=="issue";
  const allItems=[...$("rcItems").querySelectorAll("input")].every(x=>x.checked);
  $("rc3Next").disabled=!c||(c==="issue"&&!$("rcCondNote").value.trim());
  $("rc3Next").textContent=!allItems&&c==="ok"?"다음 단계 (빠진 구성품은 이상으로 접수돼요)":"다음 단계";
  $("rcPadMsg").textContent=rcPad.inked()?"서명했어요.":"서명해 주세요. 빈 서명은 제출할 수 없어요.";
  $("rcSubmit").disabled=!($("rcAgree").checked&&rcPad.inked());
}
$("rcMatch").onchange=rcCheck;$("rcAgree").onchange=rcCheck;$("rcCondNote").oninput=rcCheck;
for(const r of document.querySelectorAll('input[name=rcCond]'))r.onchange=rcCheck;
$("rc2Next").onclick=()=>rcShow("rc3",3);
$("rc3Back").onclick=()=>rcShow("rc2",2);$("rc3Next").onclick=()=>rcShow("rc4",4);
$("rc4Back").onclick=()=>rcShow("rc3",3);
$("rcPadClr").onclick=()=>rcPad.reset();$("rcPadDel").onclick=()=>rcPad.reset();
$("rcSubmit").onclick=async()=>{
  rcCheck();if($("rcSubmit").disabled)return;
  const c=(document.querySelector('input[name=rcCond]:checked')||{}).value;
  $("rcSubmit").disabled=true;$("rc4Err").textContent="제출하는 중…";
  try{const x=await api({action:"recv_sign",token:RC.token,requestId:RC.req,match:$("rcMatch").checked,agree:$("rcAgree").checked,
      items:[...$("rcItems").querySelectorAll("input:checked")].map(i=>i.value),condition:c,conditionNote:$("rcCondNote").value.trim(),sig:rcPad.data()},{retry:2});
    if(!x.ok)throw x;$("rc4Err").textContent="";poll();}
  catch(err){$("rc4Err").textContent=errMsg(err);$("rcSubmit").disabled=false;if(err&&err.error==="bad_state")poll()}
};
$("rcCancel").onclick=async()=>{try{await api({action:"recv_cancel",token:RC.token})}catch{}rcReset()};
function showRcDone(rec,code){
  rcStop();RC.done=rec;ss.set("rcTok","");rcShow("rcDone",5);
  $("rcDoneWho").textContent=`${rec.staffName} 선생님, 새로운 출발을 응원합니다.`;
  const dl=$("rcDoneDl");dl.replaceChildren();
  for(const [k,v] of [["관리번호",rec.managementNumber||"미등록"],["지급일",D.krDate(String(rec.issuedAt).slice(0,10))],["구성품",(rec.accessories||[]).map(i=>D.ITEM_LABEL[i]||i).join(", ")],["담당 부서",ON.conf.department||"교육정보부"],["문서번호",rec.certNo]])
    dl.append(mk("dt",null,k),mk("dd",null,v||"-"));
  $("rcCodeBox").hidden=!code;$("rcCodeBox").textContent=code?`확인증 확인코드: ${code} — 나중에 확인증을 다시 볼 때 필요해요. 사진으로 남겨 두세요.`:"";
  kioskDone($("rcCount"));
}
$("rcCert").onclick=()=>RC.done&&openPreview(certDoc("give",RC.done));
$("rcPrint").onclick=()=>RC.done&&doPrint(withPages(certDoc("give",RC.done)));
$("rcPdf").onclick=()=>RC.done&&doPdf(withPages(certDoc("give",RC.done)),$("rcNote"));
$("rcHome").onclick=()=>{rcReset();if(kioskMode())ON.kioskReset();else location.hash="#home"};

/* ---------- 확인증 조회 ---------- */
$("cForm").onsubmit=async e=>{
  e.preventDefault();const kind=document.querySelector('input[name=ckind]:checked').value;
  $("cErr").textContent="불러오는 중…";
  try{const x=await api({action:"cert",kind,name:$("cName").value.trim(),code:$("cCode").value});if(!x.ok)throw x;$("cErr").textContent="";
    openPreview(certDoc(kind==="issue"?"give":"return",x.rec))}
  catch(err){$("cErr").textContent=errMsg(err)}
};

/* ---------- 고장 및 수리 신청 ---------- */
$("pForm").onsubmit=async e=>{
  e.preventDefault();$("pqErr").textContent="보내는 중…";
  try{const x=await api({action:"repair_req",name:$("pqName").value.trim(),managementNumber:$("pqMn").value.trim(),symptom:$("pqSym").value.trim(),contact:$("pqContact").value.trim()},{retry:1});
    if(!x.ok)throw x;$("pqErr").className="ok";$("pqErr").textContent=`수리 신청이 접수됐어요. 접수번호 ${x.reqNo}`;for(const id of ["pqMn","pqSym","pqContact"])$(id).value=""}
  catch(err){$("pqErr").className="err";$("pqErr").textContent=errMsg(err)}
};

/* ---------- 화면 이동 때 ---------- */
ON.hooks.push((view)=>{
  if(view==="receive"){
    const auto=ss.get("rcAuto");
    if(auto){ss.set("rcAuto","");try{const a=JSON.parse(auto);rcReset();$("rcName").value=a.name;$("rcCode").value=a.code;$("rc1").requestSubmit()}catch{}}
    else if(!RC.token){const t=ss.get("rcTok");if(t){RC.token=t;rcShow("rcWait",1);poll()}else rcShow("rc1",1)}
    setTimeout(()=>{if(!$("rc1").hidden)$("rcName").focus()},50);
  }else rcStop();
  if(view==="return")setTimeout(()=>$("q").focus(),50);
});

/* ---------- 시작 ---------- */
(async()=>{
  ON.setKioskMode(ss.get("kioskMode"));
  if(document.readyState==="loading")await new Promise(ok=>addEventListener("DOMContentLoaded",ok,{once:true}));
  ON.route();
  try{const x=await api({action:"pubconf"});ON.v=x.v||1;
    if(x.ok&&x.conf){ON.conf=x.conf;ON.cfg=x.cfg||ON.cfg;D.setConf(x.conf);applyConf()}
    else ON.v=1}
  catch{ON.v=-1}
  if(ON.v<3){$("banner").hidden=false;$("banner").textContent=ON.v<0?"구글 시트에 연결하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.":"관리자 안내: 구글 시트 연결 코드(Apps Script)를 3판으로 바꿔야 새 기능이 동작해요."}
  else note("필요한 서비스를 골라 주세요.");
  if(ON.afterBoot)ON.afterBoot();
})();
function applyConf(){
  const c=ON.conf;
  for(const e of document.querySelectorAll(".yR"))e.textContent=c.returnYear;
  for(const e of document.querySelectorAll(".yI"))e.textContent=c.issueYear;
  $("orgLine").textContent=`${c.schoolName} · ${c.department}`;
  const sel=$("nwDept");if(sel.options.length<=1)for(const d of (c.depts||[]))sel.add(new Option(d,d));
}
ON.applyConf=applyConf;
})();
