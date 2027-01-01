/* 🙋 춘쌤 집현전 공용 로그인 — 학번 + 닉네임 (실명은 받지 않아요)
   - 자료실 입구에서 한 번 입장하면 같은 사이트의 하위 활동(타임머신, 역사 돋보기, 3why, 챗봇 활동, 게임 소감)이 그대로 이어받아요.
   - 기기 안 저장 키: localStorage 'chunssam-login' = {id, nick, t}
   - 서버(선생님 구글 시트): window.STORE_URL (store-config.js). 비어 있으면 기기 안에만 저장.
   다른 페이지에서 쓰는 법: <script src="../store-config.js"></script><script src="../login.js"></script>
     const me = ChunLogin.get();            // {id, nick} 또는 null
     ChunLogin.label();                      // "20301 별빛" 또는 ""
     await ChunLogin.call('reflect', {...}); // 서버에 소감 저장 (학번·닉네임은 자동으로 붙어요)
*/
(function () {
  const KEY = "chunssam-login";
  const CONSENT = "수업 기록을 위해 학번·닉네임·소감·플레이 기록만 모아요. 실명은 받지 않아요. 한국사 수업과 수행평가에만 쓰고, 학기가 끝나면 선생님이 모두 지워요.";
  const url = () => ((window.STORE_URL || "") + "").trim();
  function get() {
    try { const o = JSON.parse(localStorage.getItem(KEY) || "null"); return o && o.id && o.nick ? o : null; } catch (e) { return null; }
  }
  function setLocal(id, nick) { try { localStorage.setItem(KEY, JSON.stringify({ id, nick, t: Date.now() })); } catch (e) {} }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) {} }
  function label() { const m = get(); return m ? m.id + " " + m.nick : ""; }
  async function call(action, body) {
    if (!url()) return { ok: false, err: "nostore" };
    const me = get() || {};
    try {
      const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 15000);
      const r = await fetch(url(), { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(Object.assign({ id: me.id, nick: me.nick }, body || {}, { action })), signal: ctl.signal });
      clearTimeout(tm); return await r.json();
    } catch (e) { return { ok: false, err: "net" }; }
  }
  function check(id, nick) {
    if (!/^\d{4,5}$/.test(id)) return "학번은 숫자 4~5자리로 써 주세요. 예) 20301";
    if (nick.length < 2 || nick.length > 10) return "닉네임은 2~10글자로 정해 주세요.";
    if (/[<>"'`=]/.test(nick)) return "닉네임에 기호( < > \" ' ` = )는 쓸 수 없어요.";
    return "";
  }
  async function login(id, nick) {
    id = (id || "").trim(); nick = (nick || "").trim();
    const bad = check(id, nick); if (bad) return { ok: false, msg: bad };
    if (url()) {
      const r = await call("login", { id, nick });
      if (r && r.ok) { setLocal(id, nick); return { ok: true, fresh: !!r.fresh, server: true }; }
      if (r && r.err === "nick") return { ok: false, msg: "이 학번은 다른 닉네임으로 등록돼 있어요. 처음 정한 닉네임을 쓰거나, 잊었으면 선생님께 말씀하세요." };
      if (r && r.err === "net") { setLocal(id, nick); return { ok: true, server: false, msg: "저장소에 연결하지 못해 이 기기에만 저장했어요." }; }
      return { ok: false, msg: "입장하지 못했어요. " + ((r && r.err) || "") };
    }
    setLocal(id, nick); return { ok: true, server: false };
  }
  window.ChunLogin = { KEY, CONSENT, get, label, clear, login, call, hasStore: () => !!url() };

  /* 자료실 입구 화면: <section id="loginBox"></section> 이 있으면 그려요 */
  function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
  function draw() {
    const box = document.getElementById("loginBox"); if (!box) return;
    const me = get();
    if (me) {
      box.innerHTML = `<div class="lg-in"><span>🙋 <b>${esc(me.id)} ${esc(me.nick)}</b> 님으로 입장했어요. 타임머신·역사 돋보기 등에서 다시 입력하지 않아도 돼요.${url() ? "" : " <small>(지금은 이 기기에만 저장돼요)</small>"}</span><button type="button" id="lgOut">나가기</button></div>`;
      box.querySelector("#lgOut").onclick = () => { if (confirm("이 기기에서 나갈까요? 기록은 지워지지 않아요.")) { clear(); draw(); } };
      return;
    }
    box.innerHTML = `<form class="lg-form" autocomplete="off"><b>🙋 학번·닉네임으로 한 번만 입장하세요</b>
      <div class="lg-row"><input id="lgId" inputmode="numeric" maxlength="5" placeholder="학번 예) 20301" aria-label="학번">
      <input id="lgNick" maxlength="10" placeholder="닉네임 예) 별빛" aria-label="닉네임"><button type="submit">입장하기</button></div>
      <p class="lg-consent">📄 ${esc(CONSENT)} 동의하면 '입장하기'를 눌러 주세요.</p><p class="lg-err" role="alert"></p></form>`;
    const f = box.querySelector("form"), err = box.querySelector(".lg-err");
    f.onsubmit = async e => {
      e.preventDefault(); err.textContent = url() ? "선생님 저장소에서 확인하는 중…" : "";
      const r = await login(f.querySelector("#lgId").value, f.querySelector("#lgNick").value);
      if (!r.ok) { err.textContent = r.msg; return; }
      draw(); if (r.msg) alert(r.msg);
    };
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", draw); else draw();
})();
