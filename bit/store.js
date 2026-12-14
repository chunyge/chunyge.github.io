/* 「빛이 되다」 저장소 연결 — 로그인 없이 무드등·부스·하트·댓글을 선생님 구글 시트에 저장해요.
   STORE_URL 은 선생님 Apps Script 웹 앱 주소(…/exec)예요. bit/apps-script/Code.gs 를 배포하고 넣어 주세요.
   선생님 모드: 이 페이지 주소 뒤에 ?t=선생님비밀번호 를 붙여 한 번 열면, 그 기기에서는 모든 글을 치울 수 있어요. */
window.STORE_URL = "https://script.google.com/macros/s/AKfycbyzNUCbnSlXKOiR0FYN0R4-EUifg0XPSVOD03N_R7KKT0Df0pJYyYqMdnGMq9FkEudYDQ/exec";

(function () {
  const URL0 = () => window.STORE_URL;
  const LSG = k => { try { return localStorage.getItem(k) } catch (e) { return null } };
  const LSS = (k, v) => { try { localStorage.setItem(k, v) } catch (e) {} };
  const rnd = n => { const a = new Uint8Array(n); (crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => a[i] = Math.random() * 256 | 0); return [...a].map(b => 'abcdefghijklmnopqrstuvwxyz0123456789'[b % 36]).join('') };

  /* 기기 id(모두에게 보임)와 기기 열쇠(이 기기만 앎) */
  let uid = LSG('bit.uid'), key = LSG('bit.key');
  if (!uid) { uid = 'd' + rnd(15); LSS('bit.uid', uid) }
  if (!key) { key = rnd(32); LSS('bit.key', key) }

  /* 선생님 비밀번호: ?t=… 로 한 번 열면 기억 */
  try {
    const sp = new URLSearchParams(location.search), t = sp.get('t');
    if (t !== null) { t ? LSS('bit.admin', t) : localStorage.removeItem('bit.admin'); sp.delete('t'); history.replaceState(null, '', location.pathname + (sp.toString() ? '?' + sp : '') + location.hash) }
  } catch (e) {}
  const adminKey = () => LSG('bit.admin') || '';
  let adminP = null;
  const isAdmin = () => adminP || (adminP = !adminKey() || !URL0() ? Promise.resolve(false)
    : post({ op: 'whoami' }).then(j => !!j.admin).catch(() => false));

  function err(code, msg) { const e = new Error(msg || code); e.code = code; return e }
  async function post(q) {
    q.uid = uid; q.key = key; if (adminKey()) q.admin = adminKey();
    const r = await fetch(URL0(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(q) });
    const j = await r.json();
    if (!j.ok && q.op !== 'whoami') throw err(j.code || 'failed', j.error);
    return j;
  }

  /* 모음마다 하나씩 주기적으로 받아 와서, 바뀐 것만 고쳐 넣어요 */
  const C = {};
  function coll(name) {
    if (C[name]) return C[name];
    const c = C[name] = { map: new Map(), since: 0, subs: new Set(), timer: 0, busy: false, loaded: false };
    c.pull = async function () {
      if (c.busy) return; c.busy = true;
      try {
        const j = await post({ op: 'get', c: name, since: c.since });
        const keep = new Set(j.ids);
        for (const id of [...c.map.keys()]) if (!keep.has(id)) c.map.delete(id);
        for (const d of j.docs) { c.map.set(d.id, { data: d.data, u: d.u }); if (d.u > c.since) c.since = d.u }
        c.loaded = true; c.subs.forEach(s => s.ok());
      } catch (e) { c.subs.forEach(s => s.bad(e)) }
      finally { c.busy = false }
    };
    c.kick = () => { clearTimeout(c.timer); c.pull().finally(c.sched) };
    c.sched = () => { clearTimeout(c.timer); if (c.subs.size) c.timer = setTimeout(c.kick, document.hidden ? 30000 : 8000) };
    return c;
  }
  const snapDoc = (id, v) => ({ id, exists: !!v, data: () => v ? Object.freeze({ ...v.data }) : undefined });

  function query(name, ord, lim) {
    return {
      orderBy: (f, dir) => query(name, [f, dir], lim),
      limit: n => query(name, ord, n),
      onSnapshot(cb, onErr) {
        const c = coll(name), sub = {
          ok() {
            let docs = [...c.map.entries()].map(([id, v]) => snapDoc(id, v));
            if (ord) docs.sort((a, b) => { const x = +(a.data()[ord[0]] || 0), y = +(b.data()[ord[0]] || 0); return ord[1] === 'desc' ? y - x : x - y });
            if (lim) docs = docs.slice(0, lim);
            try { cb({ docs, metadata: { fromCache: false } }) } catch (e) { console.error(e) }
          },
          bad(e) { if (!c.loaded && onErr) onErr(e) }
        };
        c.subs.add(sub); if (c.loaded) sub.ok(); c.kick();
        return () => { c.subs.delete(sub) };
      },
      doc: id => docRef(name, id),
      add: async data => { const j = await post({ op: 'add', c: name, data }); coll(name).kick(); return { id: j.id } }
    };
  }
  function docRef(name, id) {
    return {
      id,
      set: async data => { await post({ op: 'set', c: name, id, data }); coll(name).kick() },
      delete: async () => { await post({ op: 'delete', c: name, id }); coll(name).kick() },
      onSnapshot(cb) {
        const c = coll(name), sub = { ok() { try { cb(snapDoc(id, c.map.get(id))) } catch (e) { console.error(e) } }, bad() {} };
        c.subs.add(sub); if (c.loaded) sub.ok(); c.kick();
        return () => { c.subs.delete(sub) };
      }
    };
  }
  const db = Object.freeze({
    collection: name => query(name),
    doc: path => { const [c, id] = String(path).split('/'); return docRef(c, id) }
  });

  /* 그림 올리기: 무드등 선 그림을 작게 줄여 시트 칸에 들어가게(data:image/png) 만들어요 */
  const assets = Object.freeze({
    async upload(blob) {
      const url = URL.createObjectURL(blob);
      try {
        const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url });
        let side = 300, out = '';
        for (let k = 0; k < 8; k++) {
          const s = Math.min(1, side / Math.max(im.width, im.height)), c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(im.width * s)); c.height = Math.max(1, Math.round(im.height * s));
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          out = c.toDataURL('image/png'); if (out.length < 40000) break; side = Math.round(side * .8);
        }
        if (out.length >= 40000) throw err('quota_exceeded');
        return { id: out };
      } finally { URL.revokeObjectURL(url) }
    }
  });

  const user = Object.freeze({
    id: async () => uid,
    isOwner: () => isAdmin(),
    canEdit: () => isAdmin()
  });

  window.claude = Object.freeze({
    use: async name => {
      if (!URL0()) return null;
      return name === 'db' ? db : name === 'assets' ? assets : name === 'user' ? user : null;
    }
  });
})();
