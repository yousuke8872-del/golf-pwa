// =====================================================================
// v21：上がるまでの目安（EX）、番手の実力、コースの形、キャディ、余分な打数と課題
// 設計図の4・5・7。外のAIは呼ばない。すべてiPhoneの中の記録で計算する
// =====================================================================
// 初めの値。上葉さんの103ホールの平均（2026/12/23）。[残りの代表値, 平均打数]
const EX_BIN = [[0, 20], [20, 45], [45, 75], [75, 110], [110, 150], [150, 200], [200, 275], [275, 350], [350, 425], [425, 700]];
const EX_PX = [10, 32, 60, 92, 130, 175, 237, 312, 387, 480], EX_PY = [2.65, 3.18, 3.38, 3.85, 4.21, 4.6, 5.38, 5.82, 5.95, 7.26];
const EX_TX = [130, 330, 390, 500], EX_TY = [4.1, 5.6, 5.9, 7.5];
const EX_LIE = { fw: 0, gs: 0, rough: .4, bunker: .6, tree: .8 }, EX_K = 12;
const CLS = { DR: 'D', '3W': 'W', '4W': 'W', '5W': 'W', '7W': 'W', '9W': 'W' };
function clubCls(c) { if (CLS[c]) return CLS[c]; if (/^(PW|AW|SW|LW|\d\d°)$/.test(c)) return 'S'; return 'I'; }
function clubNorm(c) { const b = D.settings.clubs || []; return c === '3W' && !b.includes('3W') && b.includes('5W') ? '5W' : c; }   // 12/11は5Wがなく3Wで記録した（上葉さん）
function lieOf(land) {
  if (!land) return ''; if (land === 'FW' || land === '花道') return 'fw'; if (/林/.test(land)) return 'tree'; if (land === 'バンカー') return 'bunker';
  if (/ラフ/.test(land)) return 'rough'; if (/^グリーン(手前|奥|右|左)/.test(land)) return 'gs'; return '';
}
// 残りの数字の入れ間違い（ホールの長さより大きい、打った後に増えた）は使わない
function exRem(h, s, p) { const v = +s.remain || 0; if (v <= 0 || (h.dist && v > h.dist + 40) || v > 650) return 0; if (p && +p.remain > 0 && !(p.penalty && p.penalty.strokes) && v > +p.remain + 40) return 0; return v; }
function exNext(h, s, n, p) { if (!n) return 0; const v = exRem(h, n, s), b = exRem(h, s, p); return b && v > b + 40 ? 0 : v; }
const ymd = r => _normDate(r && r.date || '');
var EX = { c: null, reset() { this.c = null; } };
function exInterp(x, X, Y) { if (x <= X[0]) return Y[0]; for (let i = 1; i < X.length; i++) if (x <= X[i]) return Y[i - 1] + (Y[i] - Y[i - 1]) * (x - X[i - 1]) / (X[i] - X[i - 1]); const n = X.length - 1; return Y[n] + (Y[n] - Y[n - 1]) / (X[n] - X[n - 1]) * (x - X[n]) * .7; }
function exGood(h) { const r = h && h.result; if (!r || !r.score) return false; const sh = mvShotsOf(h); return sh.length > 0 && (parseInt(r.on) || 0) === sh.length && sh.length + (parseInt(r.putt) || 0) + sh.reduce((a, s) => a + ((s.penalty && s.penalty.strokes) || 0), 0) === (parseInt(r.score) || 0); }   // 打・罰・パットの合計がスコアと合わないホールは、計算に使わない
function exGet() {
  if (EX.c) return EX.c;
  const bad = cupBadShots(), rec = [], putts = [];
  (D.rounds || []).forEach(r => {
    if (!r || r.ref) return;
    (r.holes || []).forEach(h => {
      if (!exGood(h)) return;
      const sh = mvShotsOf(h), pt = parseInt(h.result.putt) || 0; putts.push(pt);
      let bx = false; sh.forEach(s => { if (bad.has(s)) bx = true; });
      sh.forEach((s, i) => {
        const pen = sh.slice(i).reduce((a, t) => a + ((t.penalty && t.penalty.strokes) || 0), 0), p = i ? sh[i - 1] : null;
        const redo = p && p.penalty && /打ち直し/.test(p.penalty.type || '');
        const tee = i === 0 || (redo && sh.slice(0, i).every(x => x.penalty && /打ち直し/.test(x.penalty.type || '')));
        const lie = tee ? 'tee' : p.penalty && p.penalty.strokes ? (/プレイング/.test(p.penalty.type || '') ? 'fw' : 'rough') : (lieOf(p.land) || 'fw');
        rec.push({ r, h, s, i, tee, lie, club: clubNorm(s.club || ''), rem: bx ? 0 : exRem(h, s, p), nrem: exNext(h, s, sh[i + 1], p), left: sh.length - i + pt + pen, nx: sh[i + 1] || null, on: i === sh.length - 1, pen: (s.penalty && s.penalty.strokes) || 0, bx });
      });
    });
  });
  // 距離ごとの平均を初めの値と混ぜ、距離とともに減らないようにならす
  const X = EX_PX.slice(), Y = [], W = [];
  EX_BIN.forEach(([a, b], k) => { const v = rec.filter(q => !q.tee && q.rem > 0 && q.rem >= a && q.rem < b); const n = v.length, m = n ? v.reduce((t, q) => t + q.left, 0) / n : 0; Y.push((n * m + EX_K * EX_PY[k]) / (n + EX_K)); W.push(n + EX_K); });
  // 件数の少ない距離で「遠くても同じ」にならないよう、1ヤード0.005打の傾きは必ず残す
  const SL = .005, G = Y.map((y, i) => ({ y: y - SL * X[i], w: W[i], n: 1 }));
  for (let i = 0; i < G.length - 1;) { if (G[i].y > G[i + 1].y) { const a = G[i], b = G[i + 1]; G.splice(i, 2, { y: (a.y * a.w + b.y * b.w) / (a.w + b.w), w: a.w + b.w, n: a.n + b.n }); if (i) i--; } else i++; }
  const Z = []; G.forEach(g => { for (let i = 0; i < g.n; i++) Z.push(g.y + SL * X[Z.length]); });
  const base = d => exInterp(Math.max(0, d), X, Z), adj = {};
  ['rough', 'bunker', 'tree'].forEach(l => { const v = rec.filter(q => !q.tee && q.lie === l && q.rem > 0), n = v.length; adj[l] = Math.max(0, (v.reduce((t, q) => t + q.left - base(q.rem), 0) + 20 * EX_LIE[l]) / (n + 20)); });
  const TY = EX_TX.map((x, k) => { const lo = k ? (EX_TX[k - 1] + x) / 2 : 0, hi = k < 3 ? (x + EX_TX[k + 1]) / 2 : 999, v = rec.filter(q => q.i === 0 && q.h.dist >= lo && q.h.dist < hi && q.h.dist > 0); return (v.reduce((t, q) => t + q.left, 0) + EX_K * EX_TY[k]) / (v.length + EX_K); });
  const green = (putts.reduce((a, b) => a + b, 0) + 24) / (putts.length + 12);
  const C = { rec, at: (d, lie) => lie === 'tee' ? exInterp(d, EX_TX, TY) : base(d) + (adj[lie] || 0), green, holes: putts.length, X, Z, adj };
  // 番手ごとの結果
  const clubs = {};
  rec.forEach(q => {
    const c = q.club; if (!c || c === 'PT' || bad.has(q.s)) return;
    const o = clubs[c] = clubs[c] || { n: 0, out: [], dir: { 左: 0, 真ん中: 0, 右: 0 }, tr: 0, trL: 0, trR: 0, on: 0, bad: 0 };
    const t = h1Trouble(q.s), d = effShotDist(q.s);
    if (!t && d <= 0) return;
    o.n++; if (o.dir[q.s.dir] !== undefined) o.dir[q.s.dir]++;
    if (t) { o.tr++; if (q.s.dir === '左') o.trL++; if (q.s.dir === '右') o.trR++; }
    if (q.on) o.on++;
    if (['D', 'E'].includes(q.s.eval)) o.bad++;
    o.out.push({ d, dir: q.s.dir || '真ん中', land: q.s.land || '', t, on: q.on, tee: q.tee, rem: q.rem, q });
  });
  Object.entries(clubs).forEach(([c, o]) => { const v = o.out.filter(x => !x.t && x.d > 0).map(x => x.d).sort((a, b) => a - b), g = o.out.filter(x => !x.t && x.d > 0 && distCountable(x.q.s)).map(x => x.d).sort((a, b) => a - b); const at = (L, p) => L.length ? L[Math.min(L.length - 1, Math.floor(p * L.length))] : 0; o.med = at(v, .5); o.lo = at(v, .2); o.hi = at(v, .8); o.good = at(g, .5) || o.med; o.cls = clubCls(c); });
  C.clubs = clubs;
  return (EX.c = C);
}
// 本人の結果（重み n÷(n＋12)）と、同じ種類の番手のばらつき（距離の比）を混ぜる
function clubMix(c) {
  const C = exGet(), o = C.clubs[c]; if (!o || !o.med) return null;
  const own = o.out.map(x => ({ ...x, w: 1 / (o.n + EX_K) })), pool = [];
  Object.entries(C.clubs).forEach(([k, p]) => { if (k === c || p.cls !== o.cls || !p.med) return; p.out.forEach(x => pool.push({ ...x, d: x.t ? x.d : x.d / p.med * o.med, borrowed: true })); });
  const pw = pool.length ? EX_K / (o.n + EX_K) / pool.length : 0;
  const L = own.concat(pool.map(x => ({ ...x, w: pw }))), s = L.reduce((a, x) => a + x.w, 0);
  L.forEach(x => { x.w /= s; });
  return { o, L };
}

// ---- コースの形（読み込んだファイル。iPhoneの中だけ） ----
var SH = { list: [], ready: false };
async function shLoad(force) { if (SH.ready && !force) return; try { SH.list = (await mvIdbAll()).filter(c => c && c.src === 'own'); } catch (e) { SH.list = []; } SH.ready = true; SH.memo = {}; }
function hlab(h) { return String(h.courseLabel || '').replace(/ \(追加\)$/, ''); }
function cidOf(r) { if (r.courseId) return r.courseId; const c = FUKUOKA.find(c => c.name === r.course); return c ? c.id : ''; }
function hk(r, h) { return (cidOf(r) || r.course || '') + '|' + hlab(h) + '|' + (h.origNum || h.num); }
function shHole(r, h) {
  const cid = cidOf(r), c = SH.list.find(x => x.courseId === cid); if (!c) return null;
  const key = hk(r, h); if (SH.memo && SH.memo[key]) return SH.memo[key];
  const F = c.features.filter(f => f.properties.label === hlab(h) && f.properties.hole === (h.origNum || h.num)); if (!F.length) return null;
  const ring = f => f.geometry.coordinates[0].map(p => ({ lng: p[0], lat: p[1] })), cen = R => ({ lat: R.reduce((a, p) => a + p.lat, 0) / R.length, lng: R.reduce((a, p) => a + p.lng, 0) / R.length });
  const o = { green: [], bunker: [], water: [], fairway: [], tee: [] };
  F.forEach(f => { if (!o[f.properties.kind]) return; const R = ring(f); o[f.properties.kind].push({ R, c: cen(R), side: f.properties.side || '', conf: f.properties.conf || '' }); });
  if (!o.green.length) return null;
  o.t = o.tee[0] ? o.tee[0].c : null;
  (SH.memo = SH.memo || {})[key] = o; return o;
}
function xyOf(o, p) { const k = Math.PI / 180 * 6371008.8 / .9144; return { x: (p.lng - o.lng) * k * Math.cos(o.lat * Math.PI / 180), y: (p.lat - o.lat) * k }; }
function axOf(o, g) { const q = xyOf(o, g), L = Math.hypot(q.x, q.y) || 1, sx = q.x / L, sy = q.y / L; return { L, uv: p => { const a = xyOf(o, p); return { u: a.x * sx + a.y * sy, v: a.x * sy - a.y * sx }; } }; }
function inPoly(P, u, v) { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i].v > v) !== (P[j].v > v) && u < (P[j].u - P[i].u) * (v - P[i].v) / (P[j].v - P[i].v) + P[i].u) c = !c; return c; }
function gsKey(r, h) { return ymd(r) + '|' + (r.time || '') + '|' + h.num; }
function shGreen(r, h, S, tee) {
  const w = PLAN.gs && PLAN.gs[gsKey(r, h)], g = w && S.green.find(x => x.side === w); if (g) return g;
  const o = tee || S.t; if (!o || !h.dist) return S.green[0];
  return S.green.reduce((a, b) => Math.abs(toYd(distM(o, b.c)) - h.dist) < Math.abs(toYd(distM(o, a.c)) - h.dist) ? b : a);
}

// ---- ホールごとの印（攻略の画面で付ける） ----
function plHole(r, h) { return PLAN.holes[hk(r, h)] || {}; }
// 前4（特設ティー）：1＝あり、0＝なし、-1＝未確認。過去にそのホールで使っていれば「あり」
function front4(r, h) {
  const p = plHole(r, h); if (p.f4 === 1 || p.f4 === 0) return p.f4;
  const k = hk(r, h); return (D.rounds || []).some(x => x && (x.holes || []).some(q => q.shots && q.shots[0] && q.shots[0].penalty && /プレイング4/.test(q.shots[0].penalty.type || '') && hk(x, q) === k)) ? 1 : -1;
}
// ティーショットのOBで、前4を使った割合（未確認のホールの見込みに使う）
function f4Rate() { const C = exGet(); if (C.f4 !== undefined) return C.f4; let a = 0, n = 0; (D.rounds || []).forEach(r => (r && r.holes || []).forEach(h => { const s = h.shots && h.shots[0]; if ((h.par || 4) < 4 || !s || s.land !== 'OB' || !s.penalty) return; n++; if (/プレイング4/.test(s.penalty.type || '')) a++; })); return (C.f4 = (a + 1) / (n + 2)); }

// ---- キャディ ----
var CD = { memo: {} };
function cdHist(r, h) {
  const key = hk(r, h), out = [];
  (D.rounds || []).forEach(x => { if (x === r || !x) return; (x.holes || []).forEach(q => { if (q.result && q.result.score && hk(x, q) === key) { const ob = (q.shots || []).filter(s => h1Trouble(s)).map(s => h1Trouble(s) + (s.dir && s.dir !== '真ん中' ? '（' + s.dir + '）' : '')); out.push({ d: ymd(x), s: q.result.score, p: q.result.putt, ob, club: q.shots && q.shots[0] ? clubNorm(q.shots[0].club) : '' }); } }); });
  return out.sort((a, b) => b.d.localeCompare(a.d));
}
// st：{ r, h, rem, lie, tee, pos }。競技のラウンドでは計算しない
function cdCalc(st) {
  const { r, h } = st;
  if (r && r.comp) return { no: '競技のラウンドでは、番手と狙いを出しません' };
  if (!(st.rem > 0)) return { no: 'ホールの距離か残りが分からないので出せません' };
  const C = exGet(), bag = (D.settings.clubs || []).filter(c => c !== 'PT'), S = shHole(r, h), o0 = st.pos || (st.tee && S && S.t) || null;
  const P = plHole(r, h), fl = P.f || [];
  let rem = st.rem, ax = null, fea = null, haz = [], grn = null;
  if (S && o0) {
    grn = shGreen(r, h, S, null); ax = axOf(o0, grn.c); const far = st.pos && ax.L > (h.dist || 550) + 120;   // コースから離れた所にいるときは、位置を使わない
    if (far && !(st.tee && S.t)) return cdCalc(Object.assign({}, st, { pos: null })); if (far) ax = axOf(S.t, grn.c); if (st.pos && !far && !(st.tee && h.dist)) rem = Math.max(1, Math.round(ax.L));
    const cv = a => a.map(f => f.R.map(ax.uv)); fea = { fw: cv(S.fairway), wa: cv(S.water), bk: cv(S.bunker) };
    [['池', fea.wa], ['バンカー', fea.bk]].forEach(([n, A]) => A.forEach(R => {
      const a = Math.min(...R.map(p => p.u)), b = Math.max(...R.map(p => p.u)), v0 = Math.min(...R.map(p => p.v)), v1 = Math.max(...R.map(p => p.v));
      if (b < 40 || a > Math.min(rem + 25, 270)) return; const near = v0 <= 0 && v1 >= 0 ? 0 : Math.min(Math.abs(v0), Math.abs(v1)); if (near > (n === '池' ? 55 : 35)) return;
      haz.push({ n, a: Math.max(0, Math.round(a)), b: Math.round(b), side: near === 0 ? '正面' : v1 < 0 ? '左' : '右' });
    }));
    haz.sort((x, y) => x.a - y.a);
  }
  const lie0 = st.tee ? 'tee' : (st.lie || 'fw'), par3 = st.tee && (h.par || 4) === 3;
  const f4 = front4(r, h), eF4 = 2 + C.at(Math.max(rem - (C.clubs.DR && C.clubs.DR.med || 200), 60), 'fw'), eRe = 1 + C.at(rem, lie0), pf = f4 === 1 ? 1 : f4 === 0 ? 0 : f4Rate();
  const eOB = () => st.tee && !par3 ? pf * eF4 + (1 - pf) * eRe : eRe;
  const eWA = d => { const x = Math.max(20, rem - (d > 0 ? d : rem * .5) * .9); return 1 + (C.at(x, 'rough') + C.at(x, 'fw')) / 2; };   // 救済した所のライは分からないので、ラフとFWの半々と仮定
  const res = [];
  const near = rem <= 110;
  bag.forEach(c => {
    if (c === 'DR' && (!st.tee || par3)) return;
    if (near && clubCls(c) !== 'S' && !['9I', '8I'].includes(c)) return;
    if (near) {   // 近い距離：残りが近い打ほど重く数える
      const A = C.rec.filter(q => q.club === c && !q.tee && q.rem > 0 && !q.bx); let bw = 15, W = 0, L = [];
      for (; bw <= 25; bw += 10) { L = A.map(q => ({ q, w: Math.exp(-((q.rem - rem) ** 2) / (2 * bw * bw)) })).filter(x => x.w > .05); W = L.reduce((a, x) => a + x.w, 0); if (W >= 4) break; }
      if (W < 2) return;
      let e = 0, on = 0; L = L.filter(({ q }) => q.on || q.nrem || q.pen); W = L.reduce((a, x) => a + x.w, 0); if (W < 2) return; L.forEach(({ q, w }) => { const v = q.on ? C.green : q.pen ? q.pen + (q.nrem ? C.at(q.nrem, 'rough') : C.at(rem, 'rough')) : C.at(q.nrem || 20, lieOf(q.s.land) || 'gs'); e += w * v; if (q.on) on += w; });
      const e2 = (e + 4 * (C.at(rem, lie0) - 1)) / (W + 4);
      res.push({ c, aim: 0, e: 1 + e2, n: Math.round(W), tr: 0, on: on / W, near: true, med: rem });
      return;
    }
    const m = clubMix(c); if (!m || (m.o.n < 3)) return;
    const tgt = par3 || rem <= 195, fit = tgt ? Math.abs(m.o.hi - rem) : 0;   // グリーンを狙える残りでは、しっかり当たったときの距離（上から2割）が合う番手だけを比べる
    if (tgt && (m.o.hi < rem - 25 || m.o.hi > rem + 30) && !(m.o.hi < rem && bag.every(x => !C.clubs[x] || x === 'DR' || C.clubs[x].hi < rem - 25))) return;
    [0, -1, 1].forEach(aim => {
      let e = 0, tr = 0, land = {};
      let th0 = 0;
      if (fea && fea.fw.length && st.tee && !par3) { const u = Math.min(m.o.med, rem - 10); let a = 1e9, b = -1e9; for (let v = -70; v <= 70; v += 3) if (fea.fw.some(R => inPoly(R, u, v))) { a = Math.min(a, v); b = Math.max(b, v); } if (b > a) th0 = Math.atan2((a + b) / 2, u); }
      m.L.forEach(x => {
        if (x.t && x.t !== '池' && x.t !== 'ペナルティエリア') { let w = x.w; if (x.dir === '右' && aim < 0 || x.dir === '左' && aim > 0) w *= .75; if (x.dir === '右' && aim > 0 || x.dir === '左' && aim < 0) w *= 1.25; const sd = x.dir === '右' ? '右OB' : '左OB'; if (fl.length && x.dir !== '真ん中') w *= fl.includes(sd) ? 1.4 : .6; w = Math.min(w, x.w * 1.6); e += w * eOB() + (x.w - w) * C.at(Math.max(10, rem - m.o.med * .8), 'rough'); tr += w; return; }
        if (x.t) { e += x.w * eWA(x.d); tr += x.w * .5; return; }
        const Z = x.dir === '右' ? [8, 14, 20] : x.dir === '左' ? [-8, -14, -20] : [-4, 0, 4];
        Z.forEach(z => {
          const th = (z + aim * 6) * Math.PI / 180 + th0, u = x.d * Math.cos(th), v = x.d * Math.sin(th), L = Math.hypot(rem - u, v); let lie = lieOf(x.land), wet = false;
          if (fea) { wet = fea.wa.some(R => inPoly(R, u, v)); if (fea.bk.some(R => inPoly(R, u, v))) lie = 'bunker'; else if (fea.fw.some(R => inPoly(R, u, v))) lie = 'fw'; else if (lie !== 'tree') lie = L < 30 ? 'gs' : 'rough'; }
          else if (!lie) lie = L < 30 ? 'gs' : x.dir === '真ん中' ? 'fw' : 'rough';
          else if (lie === 'gs' && L >= 30) lie = 'rough';
          e += x.w / 3 * (wet ? eWA(u) : L <= 11 ? C.green + .2 : C.at(L, lie)); if (wet) tr += x.w / 3;
        });
      });
      if (!fea) { const side = aim < 0 ? '左' : aim > 0 ? '右' : ''; const D0 = m.o.dir, T = D0.左 + D0.真ん中 + D0.右 || 1, sk = (D0.右 - D0.左) / T; if (side) { e += .06; if (sk > .15 && aim < 0 && !fl.includes('左OB') && !fl.includes('左の池')) e -= .16; if (sk < -.15 && aim > 0 && !fl.includes('右OB') && !fl.includes('右の池')) e -= .16; } }
      else if (aim) e += .05;
      res.push({ c, aim, e: 1 + e + fit * .01, n: m.o.n, tr, med: m.o.med, o: m.o, tgt });
    });
  });
  const best = {}; res.forEach(x => { if (!best[x.c] || x.e < best[x.c].e) best[x.c] = x; });
  const L = Object.values(best).sort((a, b) => a.e - b.e), ok = L.filter(x => x.n >= (near ? 2 : 8));
  if (!ok.length) return { no: 'この距離の記録が足りないので、番手は出しません', rem, haz, grn, S };
  let t = ok[0], close = false;
  const ri = ok.filter(x => x.e - ok[0].e < .15), rj = ri.filter(x => x.e - ok[0].e < .08); if (ri.length > 1) close = true; if (rj.length > 1 && !ok[0].tgt && !near) { t = rj.reduce((a, b) => b.tr < a.tr - .02 ? b : a); }
  const alt = ok.find(x => x !== t) || null;
  const wet = haz.some(z => z.n === '池') || fl.some(f => /池/.test(f)), vol = t.n >= 20 && (S || near) && !wet && !(st.tee && !par3 && f4 < 0) ? '多い' : t.n >= 8 ? 'ふつう' : '少ない';
  // 避ける所と理由
  const av = []; fl.forEach(f => { if (!/前4/.test(f)) av.push(f); });
  haz.filter(z => z.n === '池' || (z.a < t.med + 25 && z.b > t.med - 35)).slice(0, 3).forEach(z => av.push(`${z.side === '正面' ? '' : z.side + 'の'}${z.n} ${z.a}〜${z.b}Y`));
  let why = '', skew = '';
  if (t.near) why = `残り${rem}Y前後の${t.c}はおよそ${t.n}打分で、グリーンに乗ったのは${Math.round(t.on * 100)}%`;
  else {
    const o = t.o, T = o.dir.左 + o.dir.真ん中 + o.dir.右 || 1, R = Math.round(o.dir.右 / T * 100), Lp = Math.round(o.dir.左 / T * 100);
    skew = R >= Lp + 15 ? '右' : Lp >= R + 15 ? '左' : '';
    why = `${t.c}は${o.n}打。${t.tgt ? `しっかり当たると${o.hi}Y、ミスも含めた真ん中は${o.med}Y` : `真ん中の値${o.med}Y（多くは${o.lo}〜${o.hi}Y）`}` + (skew ? `、${skew}へ出た球が${skew === '右' ? R : Lp}%` : '') + (o.tr ? `、OBなど${o.tr}回` : '');
    if (skew && !av.length) av.push(skew + '側');
  }
  const aim = t.near ? 'グリーンの真ん中' : par3 || (!st.tee && t.med >= rem - 15) ? ['左寄りを狙う', 'グリーンの真ん中', '右寄りを狙う'][t.aim + 1] : ['左寄りを狙う', '真ん中を狙う', '右寄りを狙う'][t.aim + 1];
  return { club: t.c, aim, av, rem, why, alt: alt && { club: alt.c, d: alt.e - t.e, tr: alt.tr, tr0: t.tr }, close, vol, n: t.n, e: t.e, list: L.slice(0, 6), haz, grn, S, next: t.near || t.med >= rem - 15 ? 0 : Math.max(0, Math.round(rem - t.med)), near, f4: st.tee && !par3 ? f4 : null, wet };
}
function cdGet(st) {
  const k = [hk(st.r, st.h), Math.round(st.rem / 3), st.lie, st.tee ? 1 : 0, st.pos ? st.pos.lat.toFixed(4) + st.pos.lng.toFixed(4) : '', (plHole(st.r, st.h).f || []).join(), front4(st.r, st.h), st.r.comp ? 1 : 0, PLAN.gs && PLAN.gs[gsKey(st.r, st.h)] || '', (D.settings.clubs || []).join()].join('|');
  if (CD.src !== EX.c) { CD.memo = {}; } const v = CD.memo[k]; if (v) return v;
  const o = cdCalc(st); CD.src = EX.c; return (CD.memo[k] = o);
}
// 今の打の状態（1ホール1画面）
function cdNow(r, h) {
  let i = h.shots.findIndex(s => s && !s.locked && !h1Trouble(s) && !(s.land)); if (i < 0) i = h.shots.length;
  const L = h.shots[i - 1]; if (L && L.land === 'グリーンオン') return null;
  const s = h.shots[i], pos = s && s.pos || (i > 0 && gpsOn() ? geoBest(8000) : null) || null, p = i ? h.shots[i - 1] : null;
  const redo = i > 0 && h.shots.slice(0, i).every(x => x && x.penalty && /打ち直し/.test(x.penalty.type || '')), tee = i === 0 || redo;
  const lie = tee ? 'tee' : p && p.penalty ? (/プレイング/.test(p.penalty.type || '') ? 'fw' : 'rough') : lieOf(p && p.land) || 'fw';
  return { r, h, i, rem: tee ? h.dist || 0 : h1RemainEst(i) || (p.remain > 0 && p.dist > 0 ? Math.max(1, p.remain - p.dist) : 0), lie, tee, pos: tee ? (s && s.pos || null) : pos ? { lat: pos.lat, lng: pos.lng } : null };
}

// ---- 目標のスコアの割り振り ----
function goalSplit(r) {
  const hs = r.holes || [], par = hs.reduce((a, h) => a + (h.par || 4), 0), C = exGet(); if (hs.length !== 18) return null;
  const over = (PLAN.goal || 95) - 1 - par, a = hs.map(() => Math.floor(over / 18)); let rest = over - a[0] * 18;
  const df = hs.map((h, i) => ({ i, x: (h.dist ? C.at(h.dist, 'tee') : (h.par || 4) + 1.4) - (h.par || 4) })).sort((p, q) => q.x - p.x);
  for (let k = 0; k < rest; k++) a[df[k].i]++;
  return hs.map((h, i) => (h.par || 4) + a[i]);
}

// ---- 余分な打数 ----
const LS_CAT = [['ob', 'ティーショットのOB・紛失・池'], ['tee', 'ティーショットのミス'], ['long', '150ヤード以上のミス'], ['iron', '110〜150ヤードのミス'], ['wedge', '30〜110ヤードのミス'], ['chip', '30ヤード未満のミス'], ['putt', '3パット以上']];
function lsRound(r) {
  const C = exGet(), o = { n: 0, c: {}, ev: [] }; LS_CAT.forEach(([k]) => { o.c[k] = { v: 0, n: 0, big: 0 }; });
  const add = (k, v, e) => { o.c[k].v += v; o.c[k].n++; if (v >= .8) o.c[k].big++; o.ev.push(Object.assign({ k, v }, e)); };
  C.rec.filter(q => q.r === r).forEach(q => {
    if (q.i === 0) o.n++;
    if (q.i === 0) { const p = parseInt(q.h.result.putt) || 0; if (p >= 3) add('putt', p - 2, { h: q.h.num, t: p + 'パット' }); }
    if (q.bx) return;
    const b = q.tee ? (q.i === 0 ? q.h.dist : q.rem) : q.rem; if (!b) return;
    const e0 = C.at(b, q.lie), e1 = q.on ? C.green : q.nrem ? C.at(q.nrem, q.pen ? (/プレイング/.test(q.s.penalty.type || '') ? 'fw' : /打ち直し/.test(q.s.penalty.type || '') ? q.lie : 'rough') : lieOf(q.s.land) || 'fw') : null;
    const t = h1Trouble(q.s); if (e1 === null && !t) return;
    let v = e1 === null ? q.pen + 1 : 1 + q.pen + e1 - e0; if (v < .3 && !(t && q.tee)) return; v = Math.max(v, 0);
    const k = q.tee && (q.h.par || 4) >= 4 ? (t ? 'ob' : 'tee') : t && q.tee ? 'ob' : b >= 150 ? 'long' : b >= 110 ? 'iron' : b >= 30 ? 'wedge' : 'chip';
    add(k, v, { h: q.h.num, t: `${q.club || '番手なし'}${q.s.dir && q.s.dir !== '真ん中' ? '・' + q.s.dir : ''}${t ? '・' + t : q.s.misses && q.s.misses[0] && q.s.misses[0] !== 'クリーン' ? '・' + q.s.misses[0] : ''}（残り${b}Y）` });
  });
  return o;
}
function lsRounds() { return (D.rounds || []).filter(r => r && !r.ref && (r.holes || []).filter(exGood).length >= 9).sort((a, b) => ymd(a).localeCompare(ymd(b))); }
function rdScore(r) { return (r.holes || []).reduce((a, h) => a + (h.result && h.result.score || 0), 0); }
function lsSum(L) { const o = {}; LS_CAT.forEach(([k]) => { o[k] = { v: 0, n: 0, big: 0, ev: [] }; }); L.forEach(r => { const x = lsRound(r), f = 18 / Math.max(9, x.n); LS_CAT.forEach(([k]) => { o[k].v += x.c[k].v * f / L.length; o[k].n += x.c[k].n; o[k].big += x.c[k].big; }); x.ev.forEach(e => o[e.k].ev.push(Object.assign({ d: ymd(r) }, e))); }); return o; }
function issues() {
  const L = lsRounds(), last = L.slice(-5); if (!last.length) return null;
  const now = lsSum(last), full = L.filter(r => (r.holes || []).length === 18 && r.holes.every(h => h.result)), best = full.slice().sort((a, b) => rdScore(a) - rdScore(b)).slice(0, 2), bs = best.length === 2 && L.length >= 4 ? lsSum(best) : null;
  const old = L.slice(0, -2), rc = L.slice(-2), o1 = old.length >= 2 ? lsSum(old) : null, r1 = lsSum(rc);
  const A = LS_CAT.map(([k, n]) => ({ k, n, v: now[k].v, c: now[k].n, big: now[k].big, ev: now[k].ev, best: bs ? bs[k].v : null, up: o1 ? r1[k].v - o1[k].v : 0, rounds: last.length })).sort((a, b) => b.v - a.v);
  return { all: A, top: A.filter(x => x.v >= .3 && x.c >= 2).slice(0, 2), last, bestR: best };
}
function shortGame(L) {   // 110ヤード以内に入ってから上がるまで
  const C = exGet(), S = new Set(L); let n = 0, t = 0; const seen = new Set();
  C.rec.forEach(q => { if (!S.has(q.r) || q.tee || !q.rem || q.rem > 110 || seen.has(q.h)) return; seen.add(q.h); n++; t += q.left; });
  return n ? { n, avg: t / n } : null;
}
