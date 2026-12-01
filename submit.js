/* 📤 선생님께 제출 — 결과 카드를 선생님 구글 시트에 한 줄로 보내요.
   SUBMIT_URL 은 선생님 Apps Script 웹 앱 주소예요. 비워 두면 제출 단추가 숨겨져요. */
window.SUBMIT_URL = "https://script.google.com/macros/s/AKfycbwrqSl-hCqdOIYzJW3UtzlzzEzRbg2OFEZ8UH9bBmv83isaP9JMGxfX2XQYh0oEyO3u/exec";

window.submitButton = function () {
  return window.SUBMIT_URL
    ? `<button class="btn" id="subBtn" style="background:#1565c0" onclick="submitResult()">📤 선생님께 제출</button>`
    : "";
};

window.submitResult = async function () {
  const L = window.LAST || {}, btn = document.getElementById("subBtn");
  const say = m => (typeof toast === "function" ? toast(m) : alert(m));
  if (!window.SUBMIT_URL || !btn) return;
  if (!L.name || L.name === "이름 없음") { say("학번·이름이 있어야 제출할 수 있어요. 처음 화면에서 이름을 써 주세요!"); return; }
  const card = document.getElementById("card");
  const answers = card ? card.innerText.replace(/\n{3,}/g, "\n\n").trim() : "";
  const body = JSON.stringify({ app: L.app, lec: L.lec, name: L.name, grade: L.grade, score: L.score, topic: L.topic, answers });
  const key = "submitted:" + L.app + ":" + L.name + ":" + (L.topic || "") + ":" + answers.length;
  try {
    if (localStorage.getItem(key) && !confirm("같은 내용을 이미 제출했어요. 한 번 더 보낼까요?")) return;
  } catch (e) {}
  btn.disabled = true; btn.textContent = "⏳ 보내는 중…";
  try {
    const res = await fetch(window.SUBMIT_URL, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body });
    const j = await res.json();
    if (!j.ok) throw new Error(j.error || "제출 실패");
    try { localStorage.setItem(key, String(Date.now())); } catch (e) {}
    btn.textContent = "✅ 제출했어요"; btn.style.background = "#2e7d32";
    say("선생님께 제출했어요! 👏");
  } catch (e) {
    btn.disabled = false; btn.textContent = "📤 다시 제출하기";
    say("제출이 안 됐어요. 인터넷을 확인하고 다시 눌러 보세요. 계속 안 되면 카드를 캡처해서 패들렛에 올려 주세요.");
  }
};
