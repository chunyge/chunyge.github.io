/**
 * 춘쌤 집현전 공용 저장소 (학번 + 닉네임 로그인, 게임 소감 누적, 선생님 화면)
 *
 * ▶ 설치 (선생님이 한 번만)
 *  1. 새 구글 시트를 만들고  확장 프로그램 → Apps Script  를 엽니다.
 *  2. 이 파일 내용을 전부 붙여 넣고 저장합니다.
 *  3. 프로젝트 설정(톱니) → 스크립트 속성 → 'TEACHER_KEY' 이름으로 선생님만 아는 비밀번호를 넣습니다.
 *     (비밀번호는 이 코드나 채팅에 적지 마세요.)
 *  4. 배포 → 새 배포 → 유형 '웹 앱' → 실행: 나 / 액세스: 모든 사용자 → 배포.
 *  5. 나온 웹 앱 주소(…/exec)를 사이트의 store-config.js 에 있는 window.STORE_URL 따옴표 안에 넣습니다.
 *
 * ▶ 모으는 것: 학번, 닉네임, 소감, 플레이 기록만. 실명은 받지 않습니다.
 * ▶ 학기 종료 후: 선생님 화면(teacher/)에서 '전체 삭제'를 누르면 두 시트의 기록이 모두 지워집니다.
 */
const SH_STU = '학생', SH_REF = '소감';
const H_STU = ['학번', '닉네임', '처음 입장', '마지막 입장'];
const H_REF = ['시각', '학번', '닉네임', '게임', '인물', '결단1 이유', '결단2 이유', '결단3 이유', '실제 역사와 다른 점', '출처 확인', '플레이 기록'];

function sheet_(name, head) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(name);
  if (!sh) { sh = ss.insertSheet(name); sh.appendRow(head); sh.setFrozenRows(1); }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(v, max) {
  let s = String(v == null ? '' : v).slice(0, max || 500);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;          // 시트 수식 주입 막기
  return s;
}
function findStu_(id) {
  const sh = sheet_(SH_STU, H_STU), v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (String(v[i][0]) === id) return { sh, row: i + 1, nick: String(v[i][1]) };
  return { sh, row: 0, nick: '' };
}
function verify_(b) {
  const id = String(b.id || ''), nick = String(b.nick || '');
  if (!/^\d{4,5}$/.test(id) || nick.length < 2) return null;
  const f = findStu_(id);
  return f.row && f.nick === nick ? { id, nick } : null;
}

function doGet() { return out_({ ok: true, app: 'chunssam-store' }); }

function doPost(e) {
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try {
    const b = JSON.parse(e.postData.contents || '{}'), now = new Date();
    if (b.action === 'login') {
      const id = String(b.id || ''), nick = String(b.nick || '').trim();
      if (!/^\d{4,5}$/.test(id) || nick.length < 2 || nick.length > 10) return out_({ ok: false, err: 'form' });
      const f = findStu_(id);
      if (!f.row) { f.sh.appendRow([clean_(id, 5), clean_(nick, 10), now, now]); return out_({ ok: true, fresh: true }); }
      if (f.nick !== nick) return out_({ ok: false, err: 'nick' });
      f.sh.getRange(f.row, 4).setValue(now); return out_({ ok: true, fresh: false });
    }
    if (b.action === 'reflect') {
      const me = verify_(b); if (!me) return out_({ ok: false, err: 'login' });
      sheet_(SH_REF, H_REF).appendRow([now, me.id, me.nick, clean_(b.game, 40), clean_(b.who, 40),
        clean_(b.why1), clean_(b.why2), clean_(b.why3), clean_(b.diff), clean_(b.source), clean_(b.play, 2000)]);
      return out_({ ok: true });
    }
    if (b.action === 'mine') {
      const me = verify_(b); if (!me) return out_({ ok: false, err: 'login' });
      const v = sheet_(SH_REF, H_REF).getDataRange().getValues().slice(1).filter(r => String(r[1]) === me.id);
      return out_({ ok: true, rows: v.map(r => ({ t: r[0], game: r[3], who: r[4], why1: r[5], why2: r[6], why3: r[7], diff: r[8], source: r[9] })) });
    }
    if (b.action === 'teacher') {
      const key = PropertiesService.getScriptProperties().getProperty('TEACHER_KEY');
      if (!key || String(b.key || '') !== key) return out_({ ok: false, err: 'key' });
      if (b.op === 'list') {
        const v = sheet_(SH_REF, H_REF).getDataRange().getValues();
        const rows = v.slice(1).sort((a, c) => String(a[1]).localeCompare(String(c[1])) || (new Date(a[0]) - new Date(c[0])));
        return out_({ ok: true, head: v[0], rows });
      }
      if (b.op === 'purge' && b.confirm === '전체 삭제') {
        [[SH_STU, H_STU], [SH_REF, H_REF]].forEach(([n, h]) => { const sh = sheet_(n, h); if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1); });
        return out_({ ok: true });
      }
      if (b.op === 'reset' && /^\d{4,5}$/.test(String(b.target || ''))) {   // 닉네임 잊은 학생: 학번 등록만 지움(소감은 남음)
        const f = findStu_(String(b.target)); if (f.row) f.sh.deleteRow(f.row);
        return out_({ ok: true });
      }
      return out_({ ok: false, err: 'op' });
    }
    return out_({ ok: false, err: 'action' });
  } catch (err) {
    return out_({ ok: false, err: String(err) });
  } finally { lock.releaseLock(); }
}
