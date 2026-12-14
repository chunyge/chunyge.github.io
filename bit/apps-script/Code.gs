/**
 * 「평택의 독립운동가, 빛이 되다」 저장소 (구글 앱스 스크립트)
 *
 * 쓰는 법
 * 1. 데이터는 구글 드라이브의 「빛이 되다 저장소」 시트(아래 SHEET_ID)에 쌓여요.
 * 2. 선생님 비밀번호는 코드에 쓰지 않아요. 왼쪽 톱니바퀴 [프로젝트 설정] → [스크립트 속성]에서
 *    속성 이름 ADMIN_KEY, 값은 선생님만 아는 비밀번호로 추가해요. (없으면 선생님 모드가 꺼져 있어요)
 * 3. [배포] → [새 배포] → 유형: 웹 앱
 *      - 다음 사용자로 실행: 나
 *      - 액세스 권한이 있는 사용자: 모든 사용자
 *    → [배포]를 누르고 권한을 허용한 뒤, 나온 웹 앱 주소(…/exec)를 복사해요.
 * 4. 그 주소를 bit/store.js 맨 위 STORE_URL 에 넣어요.
 *
 * 저장 방식: 시트 탭 하나에 모음 하나(lamps, booths, hearts, comments, featured, config).
 *   A열 id · B열 내용(JSON) · C열 고친 시각. 학생 이름 대신 모둠·번호만 들어와요.
 * 학생 기기는 처음 쓸 때 만든 '기기 열쇠'로만 자기 무드등·부스를 고칠 수 있어요.
 * 선생님 비밀번호(ADMIN_KEY)로는 모든 글을 치우고, 전시·패들렛 주소를 바꿀 수 있어요.
 */
const SHEET_ID = '1Ax0ikjRS-YZ_MgcT0qjIbmaio-i-ZQtL_FMtE0bUK9M';   // 「빛이 되다 저장소」 시트

const OWN = ['lamps', 'booths', 'hearts', 'comments'];   // 한 사람당 문서 하나 (문서 id = 기기 id)
const ADM = ['featured', 'config'];                      // 선생님만 쓰기
const ALL = OWN.concat(ADM);
const MAXLEN = 48000;                                    // 시트 칸 하나에 들어갈 만큼

function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (!ALL.includes(p.c)) return out_({ ok: false, error: 'bad collection' });
    const since = Number(p.since) || 0, rows = rows_(p.c);
    return out_({
      ok: true, now: Date.now(),
      ids: rows.map(r => r[0]),
      docs: rows.filter(r => Number(r[2]) > since).map(r => ({ id: r[0], data: JSON.parse(r[1]), u: Number(r[2]) }))
    });
  } catch (err) { return out_({ ok: false, error: String(err) }); }
}

function doPost(e) {
  let q;
  try { q = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'bad json' }); }
  const ak = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY') || '';
  const admin = !!ak && ak.length >= 4 && q.admin === ak;
  if (q.op === 'whoami') return out_({ ok: true, admin: !!admin });
  if (q.op === 'get') return doGet({ parameter: { c: q.c, since: q.since } });   // 읽기도 POST로(브라우저가 GET을 막는 경우 대비)
  if (!ALL.includes(q.c)) return out_({ ok: false, error: 'bad collection' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return out_({ ok: false, error: 'busy', code: 'rate_limited' });
  try {
    let id = String(q.id || '');
    if (ADM.includes(q.c) && !admin) return out_({ ok: false, error: 'not allowed', code: 'not_granted' });
    if (OWN.includes(q.c) && !admin) {
      if (!/^[A-Za-z0-9_-]{8,64}$/.test(id) || id !== String(q.uid) || !keyOk_(id, String(q.key || '')))
        return out_({ ok: false, error: 'not allowed', code: 'not_granted' });
    }
    if (q.op === 'add') id = Utilities.getUuid().replace(/-/g, '').slice(0, 20);
    if (!/^[A-Za-z0-9_/-]{1,64}$/.test(id)) return out_({ ok: false, error: 'bad id' });
    const sh = sheet_(q.c);
    const vals = sh.getLastRow() ? sh.getRange(1, 1, sh.getLastRow(), 1).getValues() : [];
    const at = vals.findIndex(v => String(v[0]) === id);
    if (q.op === 'delete') {
      if (at >= 0) { sh.deleteRow(at + 1); stamp_(q.c); }
      return out_({ ok: true });
    }
    if (q.op !== 'set' && q.op !== 'add') return out_({ ok: false, error: 'bad op' });
    const json = JSON.stringify(q.data || {});
    if (json.length > MAXLEN) return out_({ ok: false, error: 'too big', code: 'quota_exceeded' });
    if (sh.getLastRow() >= 2000 && at < 0) return out_({ ok: false, error: 'full', code: 'quota_exceeded' });
    const row = [id, json, Date.now()];
    if (at >= 0) sh.getRange(at + 1, 1, 1, 3).setValues([row]); else sh.appendRow(row);
    stamp_(q.c);
    return out_({ ok: true, id: id });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally { lock.releaseLock(); }
}

/* ── 도우미 ── */
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function book_() { return SpreadsheetApp.openById(SHEET_ID); }
function sheet_(name) {
  const b = book_();
  let sh = b.getSheetByName(name);
  if (!sh) { sh = b.insertSheet(name); sh.getRange('B:B').setNumberFormat('@'); }
  return sh;
}
function rows_(name) {
  const sh = book_().getSheetByName(name);
  if (!sh || !sh.getLastRow()) return [];
  return sh.getRange(1, 1, sh.getLastRow(), 3).getValues().filter(r => r[0] !== '');
}
/* 지운 것도 다른 기기에 알리려고, 모음마다 마지막으로 바뀐 시각을 남겨요 */
function stamp_(name) { PropertiesService.getScriptProperties().setProperty('u_' + name, String(Date.now())); }
/* 기기 열쇠: 처음 쓴 열쇠를 기억하고, 그다음부터는 같은 열쇠만 받아요 */
function keyOk_(uid, key) {
  if (!/^[A-Za-z0-9_-]{16,80}$/.test(key)) return false;
  const h = Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, 'bit:' + key));
  const props = PropertiesService.getScriptProperties(), k = 'k_' + uid, old = props.getProperty(k);
  if (!old) { props.setProperty(k, h); return true; }
  return old === h;
}
