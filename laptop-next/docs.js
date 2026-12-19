/* 노트북 ON — A4 문서(지급·반납 확인증, 관리대장, QR 스티커) 만들기
   값은 모두 글자로만 넣어요(esc). 서명은 data:image/png 만 그림으로 넣어요. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ITEMS=["노트북","충전기","마우스","가방","기타"];
const ITEM_LABEL={"노트북":"노트북 본체","충전기":"충전기","마우스":"마우스","가방":"노트북 가방","기타":"기타 구성품"};
let SCHOOL="평택마이스터고등학교",DEPT="교육정보부",TXT_I="위 교원용 노트북 및 부속품을 정상적으로 지급받았음을 확인하며, 사용 기간 중 물품 관리 및 정보보안 준수에 유의하겠습니다.",TXT_R="위 교원용 노트북 및 부속품의 반납 내역과 기기 상태를 확인하였습니다.";
const ISSUE_CK=[["exterior","노트북 외관 및 작동 상태 확인"],["accessory","충전기 및 부속품 확인"],["software","업무용 프로그램 설치 상태 확인"],["security","개인정보 및 정보보안 준수 안내 확인"],["duty","사용자 관리 책임 및 반납 의무 확인"]];
function setConf(c){if(!c)return;SCHOOL=c.schoolName||SCHOOL;DEPT=c.department||DEPT;TXT_I=c.certIssueText||TXT_I;TXT_R=c.certReturnText||TXT_R}
function krDate(v){const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||"");return m?`${+m[1]}년 ${+m[2]}월 ${+m[3]}일`:""}
function sigImg(s){return typeof s==="string"&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s)?`<img src="${s}" alt="서명">`:'<span class="nosig">(서명 그림 없음)</span>'}
const box=on=>`<span class="box">${on?"✓":""}</span>`;
const arr=v=>Array.isArray(v)?v:String(v||"").split(",").map(x=>x.trim()).filter(Boolean);
const foot=(no,now)=>`<div class="foot"><span>${esc(SCHOOL)} ${esc(DEPT)}</span><span>${no?"문서번호 "+esc(no)+" · ":""}출력 ${esc(now)}</span></div>`;
const top=(title,no,copy)=>`<div class="dOrg"><span>${esc(SCHOOL)}</span><span>${copy?`<b class="copy">${esc(copy)}</b>`:esc(DEPT)}</span></div><div class="dTitle">${esc(title)}</div><div class="dNo">문서번호: ${esc(no||"-")}</div>`;

/* 지급 확인증: g = 지급대장 기록(또는 2판 지급이력 기록) */
function issueBody(g){
  const legacy=!!g.rid&&!g.issueId;
  const r=legacy?{certNo:g.cert,academicYear:g.year,staffName:g.name,department:g.dept,issuedAt:g.issue_date,managementNumber:"",assetNumber:g.asset_no,model:g.model,serialNumber:"",
    accessories:arr(g.items),condition:g.condition,conditionNote:g.note,signature:g.sig,issuedBy:g.issuer,ip:g.ip}:g;
  const items=arr(r.accessories);
  return {r,html:`<table class="dt"><colgroup><col style="width:30mm"><col><col style="width:26mm"><col></colgroup>
<tr><th>학년도</th><td>${esc(r.academicYear)}학년도</td><th>지급일</th><td>${esc(krDate(String(r.issuedAt||"").slice(0,10)))}</td></tr>
<tr><th>성명</th><td>${esc(r.staffName)}</td><th>소속 부서</th><td>${esc(r.department||"")}</td></tr>
<tr><th>관리번호</th><td class="mn">${esc(r.managementNumber||"미등록")}</td><th>자산번호</th><td>${esc(r.assetNumber||"미등록")}</td></tr>
<tr><th>모델명</th><td>${esc(r.model||"-")}</td><th>제조번호</th><td>${esc(r.serialNumber||"미등록")}</td></tr>
<tr><th>지급 구성품</th><td colspan="3" class="itemsLine">${ITEMS.map(x=>`<span>${box(items.includes(x))}${ITEM_LABEL[x]}</span>`).join("")}</td></tr>
<tr><th>기기 상태</th><td colspan="3">${esc(r.condition||"이상 없음")}${r.ip?` <span class="sub">· IP ${esc(r.ip)}</span>`:""}</td></tr>
<tr><th>특이사항</th><td colspan="3">${esc([r.conditionNote,r.memo&&!/2판 지급 기록/.test(r.memo)?r.memo:""].filter(Boolean).join(" / "))||"없음"}</td></tr>
</table>`};
}
function certIssue(g,now,copy){
  const {r,html}=issueBody(g);
  return `<div class="cert">${top("교직원 노트북 지급 확인증",r.certNo,copy)}${html}
<p class="confirm">${esc(TXT_I)}</p>
<div class="dDate">${esc(krDate(String(r.issuedAt||"").slice(0,10)))}</div>
<div class="signs"><div class="sg"><b>수령인 (전자서명)</b>${esc(r.staffName)}${sigImg(r.signature)}</div><div class="sg"><b>지급 담당자</b>${esc(r.issuedBy||"")}<span class="dept">${esc(SCHOOL)} ${esc(DEPT)}</span></div></div></div>`;
}
/* 반납 확인증: rt = 반납이력 기록 */
function certReturn(rt,now,copy){
  const issued=arr(rt.issued_items),got=arr(rt.returned_items),miss=arr(rt.missing),ck=rt.checks||{},dm=rt.damage||{};
  const list=[...new Set([...issued,...got])];
  return `<div class="cert">${top("교직원 노트북 반납 확인증",rt.cert,copy)}
<table class="dt"><colgroup><col style="width:30mm"><col><col style="width:26mm"><col></colgroup>
<tr><th>학년도</th><td>${esc(rt.year)}학년도</td><th>반납일</th><td>${esc(krDate(rt.return_date))} ${esc(rt.return_time||"")}</td></tr>
<tr><th>성명</th><td>${esc(rt.name)}</td><th>소속 부서</th><td>${esc(rt.dept||"")}</td></tr>
<tr><th>최초 지급일</th><td>${rt.issue_date?esc(krDate(rt.issue_date)):"기록 없음"}</td><th>관리번호</th><td class="mn">${esc(rt.managementNumber||"미등록")}</td></tr>
<tr><th>모델명</th><td>${esc(rt.model||"-")}</td><th>자산번호</th><td>${esc(rt.asset_no||"미등록")}</td></tr>
<tr><th>제조번호</th><td>${esc(rt.serialNumber||"미등록")}</td><th>기존 IP</th><td>${esc(rt.ip||"-")}</td></tr>
<tr><th>반납 구성품</th><td colspan="3" class="itemsLine">${(list.length?list:["노트북"]).map(x=>`<span>${box(got.includes(x))}${ITEM_LABEL[x]||esc(x)}${got.includes(x)?"":" <b>(누락)</b>"}</span>`).join("")}</td></tr>
<tr><th>반납 점검</th><td colspan="3"><span class="itemsLine"><span>${box(ck.wiped)}개인 자료 삭제</span><span>${box(ck.logout)}계정 로그아웃</span></span> 부속품 누락: ${miss.length?"<b>"+miss.map(esc).join(", ")+"</b>":"없음"}</td></tr>
<tr><th>파손·고장</th><td colspan="3">${dm.condition==="issue"?"<b>있음</b> — "+esc(dm.issue||"내용 미기재"):"이상 없음"}</td></tr>
<tr><th>반납 상태</th><td colspan="3">${esc(rt.after_status||"점검 대기")}${rt.note?" / 특이사항: "+esc(rt.note):""}${rt.legacy==="Y"?" <span class='sub'>※ 이전 반납 페이지 기록을 옮긴 것</span>":""}</td></tr>
</table>
<p class="confirm">${esc(TXT_R)}</p>
<div class="dDate">${esc(krDate(rt.return_date))}</div>
<div class="signs"><div class="sg"><b>반납자 (전자서명)</b>${esc(rt.name)}${sigImg(rt.sig)}</div><div class="sg"><b>인수 담당자</b>${esc(rt.receiver||"")}<span class="dept">${esc(SCHOOL)} ${esc(DEPT)}</span></div></div></div>`;
}
/* 쪽 만들기: mode "one" = A4 한 장에 1부, "two" = 학교 보관용 + 교직원 보관용 2부(가운데 절취선) */
function certPages(kind,recs,now,mode){
  const one=(r,copy)=>kind==="return"?certReturn(r,now,copy):certIssue(r,now,copy);
  const no=r=>kind==="return"?r.cert:(r.certNo||r.cert);
  if(mode==="two")return recs.map(r=>`<div class="sheet portrait two"><div class="half">${one(r,"학교 보관용")}</div><div class="cut"><span>✂ 절취선</span></div><div class="half">${one(r,"교직원 보관용")}</div>${foot(no(r),now)}</div>`);
  return recs.map(r=>`<div class="sheet portrait">${one(r)}${foot(no(r),now)}</div>`);
}

/* 관리대장: A4 가로, 한 쪽에 ROWS 줄씩 끊고 쪽마다 제목 행을 다시 넣어요 (값은 부르는 쪽에서 esc) */
const ROWS=13;
function ledger(o){
  const cols=o.cols,rows=o.rows.length?o.rows:null;
  const colg=`<colgroup>${cols.map(c=>`<col style="width:${c.w}mm">`).join("")}</colgroup>`;
  const thead=`<thead><tr>${cols.map(c=>`<th>${esc(c.h)}</th>`).join("")}</tr></thead>`;
  const chunks=[];
  if(!rows)chunks.push(null);else for(let i=0;i<rows.length;i+=ROWS)chunks.push(rows.slice(i,i+ROWS));
  return chunks.map((ch,pi)=>`<div class="sheet landscape">
<div class="lTitle"><h1>${esc(o.title)}</h1><div>${esc(SCHOOL)} ${esc(DEPT)}<br>${esc(o.sub||"")}</div></div>
<table class="lt">${colg}${thead}<tbody>${ch?ch.map(r=>`<tr>${r.map((v,j)=>`<td${cols[j].c?' class="c"':""}>${v}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${cols.length}" class="c">해당 자료가 없어요.</td></tr>`}</tbody></table>
<div class="foot"><span>${esc(o.title)} · 모두 ${o.rows.length}건</span><span>${pi+1} / ${chunks.length}쪽 · 출력 ${esc(o.now)}</span></div></div>`);
}

/* 관리번호 QR 스티커: A4 세로 3×8칸 (QR에는 기기 고유번호와 관리번호만 넣어요) */
function qrSvg(text){
  if(!window.qrcode)return `<div class="noqr">QR</div>`;
  const q=window.qrcode(0,"M");q.addData(text);q.make();
  const n=q.getModuleCount();let p="";
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)if(q.isDark(y,x))p+=`M${x} ${y}h1v1h-1z`;
  return `<svg viewBox="-2 -2 ${n+4} ${n+4}" class="qr" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n+4}" height="${n+4}" fill="#fff"/><path d="${p}" fill="#000"/></svg>`;
}
function stickers(devs,now){
  const per=24,pages=[];
  for(let i=0;i<devs.length;i+=per){
    const ch=devs.slice(i,i+per);
    pages.push(`<div class="sheet portrait stick"><div class="sGrid">${ch.map(d=>`<div class="st">${qrSvg("NOTEBOOK-ON|"+d.deviceId+"|"+(d.managementNumber||""))}<div class="stt"><b>${esc(d.managementNumber||"번호 미등록")}</b><span>${esc(d.model||"")}</span><span>${esc(d.assetNumber||"")}</span><small>${esc(SCHOOL)} ${esc(DEPT)}</small></div></div>`).join("")}</div>
<div class="foot"><span>노트북 관리번호 스티커</span><span>${Math.floor(i/per)+1}쪽 · 출력 ${esc(now)}</span></div></div>`);
  }
  return pages.length?pages:[`<div class="sheet portrait"><p>고른 기기가 없어요.</p></div>`];
}

window.Docs={esc,ITEMS,ITEM_LABEL,ISSUE_CK,krDate,setConf,certIssue,certReturn,certPages,ledger,stickers};
})();
