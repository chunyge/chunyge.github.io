/* 노트북 ON — 공통 도구 (연결, 화면 이동, 서명, 미리보기·인쇄·PDF, 키오스크)
   데이터는 교육정보부 구글 시트(Apps Script 웹 앱)에 있어요. 관리자 비밀번호는 이 파일에 없어요. */
(function(){
const API="https://script.google.com/macros/s/AKfycbyuZe-POfh3jxaOx4UhwDtleHX5FKKivoHuvNdzPiH0d5H8ROeMVrXLoLlgEmNc0UB_/exec";
const $=id=>document.getElementById(id);
const pad2=n=>String(n).padStart(2,"0");
const today=()=>{const d=new Date();return d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate())};
const nowStamp=()=>{const d=new Date();return today()+" "+pad2(d.getHours())+":"+pad2(d.getMinutes())};
const schoolYear=v=>{const m=/^(\d{4})-(\d{2})/.exec(v||"");if(!m)return "";return String(+m[2]<3?+m[1]-1:+m[1])};
const norm=s=>String(s||"").replace(/\s+/g,"");
const WD="일월화수목금토";
const CHO="ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ";
const chos=s=>[...String(s||"")].map(ch=>{const c=ch.charCodeAt(0);return c>=0xAC00&&c<=0xD7A3?CHO[Math.floor((c-0xAC00)/588)]:ch}).join("");
function mk(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function pd(v){const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||"");return m?new Date(+m[1],+m[2]-1,+m[3]):null}
function fmtDay(v){const d=pd(v);return d?(d.getMonth()+1)+"/"+d.getDate()+"("+WD[d.getDay()]+")":""}
const ls={get(k,d=""){try{return localStorage.getItem(k)??d}catch{return d}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const ss={get(k,d=""){try{return sessionStorage.getItem(k)??d}catch{return d}},set(k,v){try{v===""?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}}};
const rid=()=>(crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random().toString(16).slice(2));
function note(t){$("save").textContent=t}

/* 서버 요청: 네트워크가 끊기면 같은 요청 번호로 한 번 더 보내요(서버가 중복을 걸러요) */
async function api(body,opt){
  const tries=(opt&&opt.retry)||1;
  let last;
  for(let i=0;i<=tries;i++){
    try{const r=await fetch(API,{method:"POST",body:JSON.stringify(body)});if(!r.ok)throw new Error("http "+r.status);return await r.json()}
    catch(e){last=e;if(i<tries)await new Promise(ok=>setTimeout(ok,900*(i+1)))}
  }
  throw last;
}
const ERR={name_mismatch:"이름이 명단과 달라요. 다시 확인해 주세요.",not_found:"찾지 못했어요.",no_sig:"서명을 해 주세요.",checks:"확인 사항을 모두 체크해 주세요.",
  skipped:"반납 대상에서 제외된 선생님이에요. 교육정보부에 문의해 주세요.",not_admin:"관리자 로그인이 끝났어요. 다시 들어와 주세요.",bad_pw:"비밀번호가 맞지 않아요.",
  device_not_ready:"이 노트북은 아직 지급할 수 있는 상태가 아니에요.",device_assigned:"이 노트북은 이미 다른 선생님에게 배정됐어요.",not_inspected:"점검을 마치지 않은 노트북이에요.",
  return_mismatch:"반납 기록과 기기 번호가 맞지 않아요. 자산대장을 확인해 주세요.",staff_has_device:"이 선생님은 이미 노트북을 배정받았어요. 예외 지급이면 사유를 적어 주세요.",
  no_staff:"교직원 명단에서 찾지 못했어요.",bad_code:"확인코드가 맞지 않거나 시간이 지났어요.",need_code:"확인코드 6자리를 넣어 주세요.",no_record:"이름과 확인코드에 맞는 확인증이 없어요.",
  need_reason:"사유를 적어 주세요.",need_ack:"수령자가 이상을 신고했어요. 확인한 뒤 '이상 확인함'을 체크해 주세요.",bad_state:"지금 상태에서는 할 수 없는 일이에요.",expired:"접수 시간이 지났어요. 처음부터 다시 해 주세요.",
  no_session:"접수 정보가 없어요. 처음부터 다시 해 주세요.",not_assigned:"아직 배정되지 않았어요.",dup_number:"같은 번호를 쓰는 기기가 이미 있어요.",status_by_flow:"이 상태는 점검·배정·지급 절차로만 바꿀 수 있어요.",
  assigned_first:"배정을 먼저 취소해 주세요.",confirm:"확인 숫자가 맞지 않아요.",busy:"다른 작업이 처리 중이에요. 잠시 뒤 다시 해 주세요.",server:"구글 시트에서 오류가 났어요. 잠시 뒤 다시 해 주세요.",
  need_name:"이름을 두 글자 이상 넣어 주세요.",need_fields:"이름과 증상을 적어 주세요."};
const errMsg=x=>{if(x&&x.error&&ERR[x.error])return ERR[x.error]+(x.detail&&/^(device_assigned|staff_has_device|device_not_ready|bad_state)$/.test(x.error)?` (${x.detail})`:"");return "저장하지 못했어요. 인터넷 연결을 확인하고 다시 해 주세요."};

/* 상태 표시: 색 + 아이콘 + 글 */
const BADGE={"사용 중":["info","💻"],"반납 예정":["info","📅"],"반납 완료":["info","📥"],"점검 대기":["amber","🔍"],"지급 가능":["ok","✅"],"배정 완료":["navy","🔗"],"지급 확인 대기":["amber","✍️"],
  "지급 완료":["ok","🎉"],"수리 중":["red","🛠️"],"폐기·보관":["gray","📦"],"지급 제외":["gray","⛔"],"배정 취소":["gray","↩️"],"지급 취소":["red","↩️"],"반납 완료(이력)":["info","📥"],
  "미반납":["red","⏳"],"반납":["info","📥"],"제외":["gray","⛔"],"미배정":["gray","⚪"],"이월(계속 사용)":["info","🔁"],"수리 필요":["red","⚠️"],"확인 필요":["amber","❗"],"접수":["amber","📮"],"처리 중":["info","🛠️"],"완료":["ok","✅"]};
function badge(t){const [c,i]=BADGE[t]||["gray","•"];const s=mk("span","bd "+c);s.textContent=i+" "+t;return s}

/* 화면 이동 */
const VIEWS=["home","return","receive","cert","repair","admin"];
const hooks=[];
function route(){
  const h=location.hash.slice(1)||"home",[v,sub]=h.split("/");
  const view=VIEWS.includes(v)?v:"home";
  if(document.body.classList.contains("kiosk")&&view==="admin"){location.hash="#home";return}
  for(const x of VIEWS)$("v-"+x).hidden=x!==view;
  ON.view=view;ON.sub=sub||"";
  hooks.forEach(f=>f(view,sub||""));
  window.scrollTo({top:0});
}
addEventListener("hashchange",route);

/* 서명 칸 */
function makePad(canvas,onInk){
  let ctx=null,inked=false,drawing=false,last=null,len=0;
  const pt=e=>{const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]};
  function reset(){const r=canvas.getBoundingClientRect(),dpr=window.devicePixelRatio||1;canvas.width=Math.max(1,Math.round(r.width*dpr));canvas.height=Math.max(1,Math.round(r.height*dpr));
    ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);ctx.lineWidth=2.6;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="#111";inked=false;len=0;onInk()}
  canvas.addEventListener("pointerdown",e=>{if(!ctx)return;drawing=true;canvas.setPointerCapture(e.pointerId);last=pt(e);ctx.beginPath();ctx.arc(last[0],last[1],1.2,0,6.3);ctx.fillStyle="#111";ctx.fill()});
  canvas.addEventListener("pointermove",e=>{if(!drawing)return;const p=pt(e);ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();len+=Math.hypot(p[0]-last[0],p[1]-last[1]);last=p;if(!inked&&len>25){inked=true;onInk()}});
  const end=()=>{drawing=false};canvas.addEventListener("pointerup",end);canvas.addEventListener("pointercancel",end);
  function data(){const w=360,h=Math.round(360*canvas.height/canvas.width)||120,c=document.createElement("canvas");c.width=w;c.height=h;
    const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.drawImage(canvas,0,0,w,h);return c.toDataURL("image/png")}
  return {reset,inked:()=>inked,data};
}

/* 미리보기 · 인쇄 · PDF */
const pvDlg=$("pvDlg");
function openPreview(doc){
  ON.pv=doc;ON.pausedKiosk=true;
  $("pvTitle").textContent=doc.title+" 미리보기";
  $("pvMode").hidden=!doc.remake;if(doc.remake)$("pvMode").value=doc.mode||"one";
  renderPv();
  if(!pvDlg.open)pvDlg.showModal();$("pvPrint").focus();
}
function renderPv(){const doc=ON.pv;if(doc.remake){doc.pages=doc.remake($("pvMode").value);doc.mode=$("pvMode").value}
  $("pvInfo").textContent=`A4 ${doc.orient==="landscape"?"가로":"세로"} · ${doc.pages.length}쪽`;$("pvBody").innerHTML=doc.pages.join("");fitPreview()}
$("pvMode").onchange=renderPv;
function fitPreview(){const body=$("pvBody");const w=body.clientWidth-32;for(const s of body.querySelectorAll(".sheet")){s.style.zoom="";const sw=s.offsetWidth;s.style.zoom=sw>w?String(w/sw):""}}
addEventListener("resize",()=>{if(pvDlg.open)fitPreview()});
$("pvClose").onclick=()=>pvDlg.close();
pvDlg.addEventListener("close",()=>{ON.pausedKiosk=false;ON.kioskTouch()});
$("pvPrint").onclick=()=>ON.pv&&doPrint(ON.pv);
$("pvPdf").onclick=()=>ON.pv&&doPdf(ON.pv,$("pvInfo"));
async function settle(root){try{await document.fonts.ready}catch{}await Promise.all([...root.querySelectorAll("img")].map(i=>i.decode?i.decode().catch(()=>{}):null))}
async function doPrint(doc){
  ON.pausedKiosk=true;
  const root=$("printRoot");root.innerHTML=doc.pages.join("");
  $("pageStyle").textContent=`@page{size:A4 ${doc.orient};margin:0}`;
  document.body.classList.add("printing");await settle(root);
  window.print();
}
addEventListener("afterprint",()=>{document.body.classList.remove("printing");$("printRoot").innerHTML="";if(!pvDlg.open){ON.pausedKiosk=false;ON.kioskTouch()}});
function loadScript(src){return new Promise((ok,no)=>{if(document.querySelector(`script[src="${src}"]`))return ok();const s=document.createElement("script");s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
const LIB={h2c:"https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js",pdf:"https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
  qr:"https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js",xlsx:"https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"};
async function doPdf(doc,noteEl){
  const say=t=>{if(noteEl)noteEl.textContent=t};
  ON.pausedKiosk=true;say("PDF를 만드는 중… (처음에는 몇 초 걸려요)");
  try{await loadScript(LIB.h2c);await loadScript(LIB.pdf)}catch{say("PDF 도구를 불러오지 못했어요. [인쇄]에서 ‘PDF로 저장’을 골라 주세요.");return}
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
function download(name,data,type){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

/* 키오스크: 큰 화면, 완료 뒤 자동 초기화, 오래 손대지 않으면 초기화, 나갈 때 재인증 */
const resetters=[];
let idleT=0,doneT=0,cntT=0;
function kioskMode(){return ss.get("kioskMode")}
function kioskTouch(){
  if(!kioskMode())return;clearTimeout(idleT);
  const sec=+(ON.conf.kioskIdleSec||90);
  idleT=setTimeout(()=>{if(ON.pausedKiosk||document.querySelector("dialog[open]#pvDlg")){kioskTouch();return}kioskReset()},sec*1000);
}
function kioskReset(){
  clearTimeout(doneT);clearInterval(cntT);
  for(const d of document.querySelectorAll("dialog[open]"))d.close();
  resetters.forEach(f=>{try{f()}catch{}});
  location.hash="#home";
}
function kioskDone(countEl){
  if(!kioskMode())return;clearTimeout(doneT);clearInterval(cntT);
  let left=+(ON.conf.kioskDoneSec||10);
  const tick=()=>{if(ON.pausedKiosk){countEl.textContent="확인증을 보는 동안에는 기다려요.";return}
    countEl.textContent=`${left}초 뒤 처음 화면으로 돌아가요.`;if(left--<=0){clearInterval(cntT);kioskReset()}};
  tick();cntT=setInterval(tick,1000);
}
function setKioskMode(m){
  ss.set("kioskMode",m||"");document.body.classList.toggle("kiosk",!!m);
  $("kioskMode").textContent=m?{return:"반납 전용 접수",receive:"지급 전용 접수",both:"지급·반납 통합 접수"}[m]:"";
  for(const c of document.querySelectorAll("#homeCards .bigCard")){const k=c.dataset.k;c.hidden=!!m&&!(m==="both"?(k==="return"||k==="receive"):k===m)}
  if(m)kioskTouch();
}
for(const ev of ["pointerdown","keydown"])addEventListener(ev,()=>kioskTouch(),true);
$("kioskExit").onclick=()=>{$("kxPw").value="";$("kxErr").textContent="";$("kxDlg").showModal();$("kxPw").focus()};
$("kxCancel").onclick=()=>$("kxDlg").close();
$("kxForm").onsubmit=async e=>{
  e.preventDefault();$("kxErr").textContent="확인하는 중…";
  try{const x=await api({action:"login",pw:$("kxPw").value.trim()});if(!x.ok)throw x;$("kxDlg").close();setKioskMode("");ON.setAdminTok(x.tok);location.hash="#admin/config"}
  catch(err){$("kxErr").textContent=errMsg(err)}
};

window.ON={API,$,mk,api,errMsg,ERR,today,nowStamp,schoolYear,norm,chos,pd,fmtDay,WD,ls,ss,rid,note,badge,route,hooks,makePad,openPreview,doPrint,doPdf,download,loadScript,LIB,
  resetters,kioskMode,kioskTouch,kioskReset,kioskDone,setKioskMode,conf:{},cfg:{from:"2027-02-01",to:"2027-02-26",weekend:false},v:0,pausedKiosk:false,setAdminTok:()=>{}};
})();
