/* 교원용 노트북 지급·반납 — A4 문서(확인증·관리대장) 만들기
   값은 모두 글자로만 넣어요(esc). 서명은 data:image/png 만 그림으로 넣어요. */
(function(){
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ITEMS=["노트북","충전기","마우스","가방","기타"];
const SCHOOL="평택마이스터고등학교",DEPT="교육정보부";
const ISSUE_CK=[["exterior","노트북 외관 및 작동 상태 확인"],["accessory","충전기 및 부속품 확인"],["software","업무용 프로그램 설치 상태 확인"],["security","개인정보 및 정보보안 준수 안내 확인"],["duty","사용자 관리 책임 및 반납 의무 확인"]];
function krDate(v){const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(v||"");return m?`${+m[1]}년 ${+m[2]}월 ${+m[3]}일`:""}
function sigImg(s){return typeof s==="string"&&/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s)?`<img src="${s}" alt="서명">`:'<span style="color:#555;font-size:9pt">(서명 그림 없음)</span>'}
const box=on=>`<span class="box">${on?"✓":""}</span>`;
const head=()=>`<div class="dOrg"><span>${SCHOOL} ${DEPT}</span><span>노트북 ON · 교원용 노트북 관리</span></div>`;
const foot=(no,now)=>`<div class="foot"><span>${SCHOOL} ${DEPT}</span><span>${no?"발급번호 "+esc(no)+" · ":""}출력 ${esc(now)}</span></div>`;
const arr=v=>Array.isArray(v)?v:[];

function certIssue(r,now){
  const items=arr(r.items),ck=r.checks||{};
  return `<div class="sheet portrait">${head()}
<div class="dTitle">교원용 노트북 지급 확인증</div>${r.state==="승인 대기"?'<div class="dNo" style="font-weight:700">※ 최종 승인 대기 — 교육정보부 승인 후 지급 확정</div>':r.state==="반려"?'<div class="dNo" style="font-weight:700">※ 반려된 수령 서명 — 효력 없음</div>':""}
<div class="dNo">발급번호: ${esc(r.cert)}</div>
<table class="dt"><colgroup><col style="width:32mm"><col></colgroup>
<tr><th>학년도</th><td>${esc(r.year)}학년도</td></tr>
<tr><th>지급 대상자</th><td>${esc(r.name)}<span style="margin-left:8mm">소속: ${esc(r.dept)}</span></td></tr>
<tr><th>지급일</th><td>${esc(krDate(r.issue_date))}</td></tr>
<tr><th>기기 정보</th><td>${esc(r.model||"-")}<br>물품관리번호: ${esc(r.asset_no||"미등록")} · 기기번호·IP: ${esc(r.ip||"-")}</td></tr>
<tr><th>지급 물품</th><td class="itemsLine">${ITEMS.map(x=>`<span>${box(items.includes(x))}${x}${x==="기타"&&r.items_etc?"("+esc(r.items_etc)+")":""}</span>`).join("")}</td></tr>
<tr><th>기기 상태</th><td>${esc(r.condition||"-")}</td></tr>
<tr><th>지급 확인 사항</th><td>${ISSUE_CK.map(([k,t])=>`<div>${box(ck[k])}${t}</div>`).join("")}</td></tr>
<tr><th>특이사항</th><td>${esc(r.note)||"없음"}</td></tr>
</table>
<p class="confirm">위 교원용 노트북 및 부속품을 정상적으로 지급받았음을 확인하며,<br>사용 기간 중 물품 관리 및 정보보안 준수에 유의하겠습니다.</p>
<div class="dDate">${esc(krDate(r.issue_date))}</div>
<div class="signs"><div class="sg"><b>수령자 (전자서명)</b>${esc(r.name)}${sigImg(r.sig)}</div><div class="sg"><b>지급 담당자 (${DEPT})</b>${esc(r.issuer||"")}</div></div>
${foot(r.cert,now)}</div>`;
}

function certReturn(r,now){
  const issued=arr(r.issued_items),got=arr(r.returned_items),miss=arr(r.missing);
  const ck=r.checks||{},dm=r.damage||{};
  const list=[...new Set([...issued,...got])];
  const itemRows=(list.length?list:["노트북"]).map(x=>`<tr><td>${esc(x)}</td><td style="text-align:center">${issued.includes(x)?"지급":"-"}</td><td style="text-align:center">${got.includes(x)?"반납":"<b>누락</b>"}</td></tr>`).join("");
  return `<div class="sheet portrait">${head()}
<div class="dTitle">교원용 노트북 반납 확인증</div>${r.state==="승인 대기"?'<div class="dNo" style="font-weight:700">※ 반납 승인 대기 — 교육정보부 관리자 승인 후 반납 완료</div>':r.state==="반려"?'<div class="dNo" style="font-weight:700">※ 반려된 반납 신청 — 효력 없음</div>':""}
<div class="dNo">발급번호: ${esc(r.cert)}</div>
<table class="dt"><colgroup><col style="width:32mm"><col></colgroup>
<tr><th>학년도</th><td>${esc(r.year)}학년도</td></tr>
<tr><th>반납자</th><td>${esc(r.name)}<span style="margin-left:8mm">소속: ${esc(r.dept)}</span></td></tr>
<tr><th>최초 지급일</th><td>${r.issue_date?esc(krDate(r.issue_date)):"기록 없음 (이 시스템 이전 지급)"}</td></tr>
<tr><th>반납일</th><td>${esc(krDate(r.return_date))} ${esc(r.return_time||"")}</td></tr>
<tr><th>기기 정보</th><td>${esc(r.model||"-")}<br>물품관리번호: ${esc(r.asset_no||"미등록")} · 기기번호·IP: ${esc(r.ip||"-")}</td></tr>
<tr><th>반납 물품 목록</th><td style="padding:1.2mm"><table class="dt" style="font-size:9.5pt"><colgroup><col><col style="width:22mm"><col style="width:22mm"></colgroup><tr><th>물품</th><th>지급</th><th>반납</th></tr>${itemRows}</table></td></tr>
<tr><th>반납 점검 결과</th><td><div>${box(ck.wiped)}개인 자료 정리 및 삭제</div><div>${box(ck.logout)}웹 브라우저·메신저 등 계정 로그아웃</div><div>부속품 누락: ${miss.length?"<b>"+miss.map(esc).join(", ")+"</b>":"없음"}</div></td></tr>
<tr><th>파손 및 고장 여부</th><td>${dm.condition==="issue"?"있음 — "+esc(dm.issue||"내용 미기재"):"이상 없음"}</td></tr>
<tr><th>반납 후 기기 상태</th><td>${esc(r.after_status||"보관 중")}</td></tr>
<tr><th>특이사항</th><td>${esc(r.note)||"없음"}${r.legacy==="Y"?"<br><span style='font-size:9pt'>※ 이전 반납 페이지에서 받은 기록을 옮긴 것이에요.</span>":""}</td></tr>
</table>
<p class="confirm">위 교원용 노트북 및 부속품의 반납 내역과 기기 상태를 확인하였습니다.</p>
<div class="dDate">${esc(krDate(r.return_date))}</div>
<div class="signs"><div class="sg"><b>반납자 (전자서명)</b>${esc(r.name)}${sigImg(r.sig)}</div><div class="sg"><b>인수 담당자 (${DEPT})</b>${esc(r.receiver||"")}</div></div>
${foot(r.cert,now)}</div>`;
}

/* 관리대장: A4 가로, 한 쪽에 ROWS 줄씩 끊고 쪽마다 제목 행을 다시 넣어요 */
const ROWS=13;
function ledger(o){
  const cols=o.cols,rows=o.rows.length?o.rows:null;
  const colg=`<colgroup>${cols.map(c=>`<col style="width:${c.w}mm">`).join("")}</colgroup>`;
  const thead=`<thead><tr>${cols.map(c=>`<th>${esc(c.h)}</th>`).join("")}</tr></thead>`;
  const chunks=[];
  if(!rows)chunks.push(null);else for(let i=0;i<rows.length;i+=ROWS)chunks.push(rows.slice(i,i+ROWS));
  return chunks.map((ch,pi)=>`<div class="sheet landscape">
<div class="lTitle"><h1>${esc(o.title)}</h1><div>${SCHOOL} ${DEPT}<br>${esc(o.sub||"")}</div></div>
<table class="lt">${colg}${thead}<tbody>${ch?ch.map(r=>`<tr>${r.map((v,j)=>`<td${cols[j].c?' class="c"':""}>${v}</td>`).join("")}</tr>`).join(""):`<tr><td colspan="${cols.length}" class="c">해당 자료가 없어요.</td></tr>`}</tbody></table>
<div class="foot"><span>${esc(o.title)} · 모두 ${o.rows.length}건</span><span>${pi+1} / ${chunks.length}쪽 · 출력 ${esc(o.now)}</span></div></div>`);
}

window.Docs={esc,ITEMS,ISSUE_CK,krDate,certIssue,certReturn,ledger};
})();
