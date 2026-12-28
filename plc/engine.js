/* FX3U 래더 해석기 + 장치 모형. 화면과 무관하게 동작합니다. */
(function (root) {
'use strict';
// "((X0 M1) | /M2)" → {s:[…]} 직렬, {p:[…]} 병렬, {d,t} 접점 (t: 0 a접점, 1 b접점, 2 상승펄스)
function parse(str) {
  const tk = str.match(/[()|]|[/^]?[XYMTC]\d+/g); let i = 0, id = 0;
  function item() {
    const t = tk[i++];
    if (t !== '(') return {d: t.replace(/^[/^]/, ''), t: t[0] === '/' ? 1 : t[0] === '^' ? 2 : 0, id: id++};
    const kids = [item()]; let par = false;
    while (tk[i] !== ')') { if (tk[i] === '|') { par = true; i++; } kids.push(item()); }
    i++; return par ? {p: kids} : {s: kids};
  }
  return item();
}
const leaves = e => e.d !== undefined ? [e] : (e.s || e.p).flatMap(leaves);
const flow = (e, f) => e.d !== undefined ? f(e) : e.s ? e.s.every(k => flow(k, f)) : e.p.some(k => flow(k, f));

class Plc {
  constructor(rungs) { // rungs: [{e, outs:[..]}]
    this.rungs = rungs; this.v = {}; this.acc = {}; this.cnt = {}; this.pe = new Map(); this.pc = {};
  }
  get(d) { return !!this.v[d]; }
  scan(inp, dt) {
    const v = this.v; for (const k in inp) v[k] = inp[k];
    this.rungs.forEach((r, ri) => {
      // 펄스 접점은 매 스캔 상태를 기록해야 하므로 먼저 모두 계산
      const pulse = {};
      for (const c of r.pl || (r.pl = leaves(r.e).filter(c => c.t === 2))) {
        const k = ri + ':' + c.id, now = !!v[c.d]; pulse[c.id] = now && !this.pe.get(k); this.pe.set(k, now);
      }
      const on = flow(r.e, c => !c.d ? false : c.t === 2 ? pulse[c.id] : c.t === 1 ? !v[c.d] : !!v[c.d]);
      r.outs.forEach((o, oi) => {
        const a = o.split(' ');
        if (a[0] === 'RST') { if (on) { v[a[1]] = false; this.acc[a[1]] = 0; this.cnt[a[1]] = 0; } return; }
        const d = a[0], K = a[1] ? +a[1].slice(1) : 0;
        if (d[0] === 'T') {
          if (on) this.acc[d] = (this.acc[d] || 0) + dt; else if (+d.slice(1) < 246) this.acc[d] = 0;
          v[d] = K > 0 && this.acc[d] >= K * 100 - 1;
        } else if (d[0] === 'C') {
          if (on && !this.pc[d]) this.cnt[d] = (this.cnt[d] || 0) + 1;
          this.pc[d] = on; v[d] = K > 0 && (this.cnt[d] || 0) >= K;
        } else v[d] = on;
      });
      r.on = on;
    });
  }
}

const STROKE = 600; // 실린더 한 행정(ms)
class Cyl {
  constructor(name, o) { this.name = name; Object.assign(this, o); this.pos = o.home || 0; this.tgt = this.pos; }
  step(v, dt) {
    if (this.single) this.tgt = v[this.single] ? (this.inv ? 0 : 1) : (this.inv ? 1 : 0);
    else { const f = v[this.fwd], b = v[this.bwd]; if (f && !b) this.tgt = 1; if (b && !f) this.tgt = 0; }
    const s = dt / STROKE; this.pos = this.pos < this.tgt ? Math.min(this.tgt, this.pos + s) : Math.max(this.tgt, this.pos - s);
  }
}
// 시험 B: 실린더 3개. 솔레노이드 종류는 출력 이름표에서 읽습니다.
class PlantB {
  constructor(q) {
    const start = parse(q.r.find(r => r[2][0] === 'M1')[1]), xs = new Set(leaves(start).map(c => c.d));
    this.cyl = [1, 2, 3].map(n => {
      const o = {home: xs.has(['X4', 'X6', 'X10'][n - 1]) ? 1 : 0};
      for (const y of ['Y0', 'Y1', 'Y2', 'Y3', 'Y4']) {
        const l = q.lab[y] || ''; if (!l.startsWith('실린더' + n)) continue;
        if (l.includes('ON=')) { o.single = y; o.inv = l.includes('ON=후진'); }
        else if (l.includes('전진')) o.fwd = y; else o.bwd = y;
      }
      return new Cyl('실린더' + n, o);
    });
  }
  sense() {
    const o = {}; [['X3', 'X4'], ['X5', 'X6'], ['X7', 'X10']].forEach((p, i) => { o[p[0]] = this.cyl[i].pos <= 0; o[p[1]] = this.cyl[i].pos >= 1; }); return o;
  }
  step(v, dt) { this.cyl.forEach(c => c.step(v, dt)); }
}
// 시험 A: 매거진·드릴·컨베이어·재질 센서·상자
const SENSE = 1800, OUTPOS = 2800, ENDPOS = 4500;
class PlantA {
  constructor() {
    this.cyl = [new Cyl('공급실린더', {fwd: 'Y0', bwd: 'Y1'}), new Cyl('가공실린더', {single: 'Y2'}), new Cyl('송출실린더', {single: 'Y3'}), new Cyl('배출실린더', {single: 'Y4'})];
    this.mag = []; this.work = null; this.belt = []; this.out = []; this.store = []; this.spin = false; this.run = false;
  }
  sense() {
    const [a, b, c, d] = this.cyl, at = m => this.belt.some(p => p.m === m && p.x >= SENSE && p.x < SENSE + 300);
    return {X0: a.pos <= 0, X1: a.pos >= 1, X2: b.pos <= 0, X3: b.pos >= 1, X4: c.pos <= 0, X5: c.pos >= 1, X6: d.pos <= 0, X7: d.pos >= 1,
      X10: this.mag.length > 0, X11: this.belt.some(p => p.x < 250), X12: at('n'), X13: at('m')};
  }
  step(v, dt) {
    this.cyl.forEach(c => c.step(v, dt)); this.spin = !!v.Y5; this.run = !!v.Y6;
    const [a, , c, d] = this.cyl, test = v.M1 && !v.M21;
    if (!test) {
      if (a.pos >= 1 && !this.fed) { this.fed = true; if (!this.work && this.mag.length) this.work = this.mag.shift(); }
      if (c.pos >= 1 && this.work) { this.belt.push({m: this.work, x: 0}); this.work = null; }
    }
    if (a.pos <= 0) this.fed = false;
    for (const p of [...this.belt]) {
      const held = d.pos > 0 && p.x >= OUTPOS - 400 && p.x < OUTPOS + 700;
      if (held && d.pos >= 1) { this.out.push(p.m); this.belt.splice(this.belt.indexOf(p), 1); continue; }
      if (this.run && !held) p.x += dt;
      if (p.x >= ENDPOS) { this.store.push(p.m); this.belt.splice(this.belt.indexOf(p), 1); }
    }
  }
}
// 회로 비교: 모든 접점 조합에서 결과가 같으면 같은 회로로 봅니다.
function same(a, b) {
  const key = c => (c.t === 2 ? '^' : '') + c.d, ds = [...new Set([...leaves(a), ...leaves(b)].map(key))];
  if (leaves(b).some(c => !c.d) || ds.length > 16) return false;
  for (let m = 0; m < 1 << ds.length; m++) {
    const on = c => { const x = !!(m >> ds.indexOf(key(c)) & 1); return c.t === 1 ? !x : x; };
    if (flow(a, on) !== flow(b, on)) return false;
  }
  return true;
}
const api = {parse, leaves, flow, Plc, PlantA, PlantB, same, SENSE, OUTPOS, ENDPOS};
if (typeof module !== 'undefined') module.exports = api; else root.Ladder = api;
})(this);
