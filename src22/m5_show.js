// =====================================================================
// v22 2026/12/23 Claude（ChatGPTと設計）：動きの土台、4つの約束、記録を引き直した目安、過去の自分、ラウンドの物語、1年のふりかえり
// 決まり：保存と入力を先に済ませ、動きは後から別の層で動かす。動きを止めても、数字と言葉は同じものが出る。
//         記録にないことは出さない（打の記録がないラウンドでは、一打の紙を出さない）
// =====================================================================
var FX = { seen: {}, get off() { return PLAN.fx === 0 || !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } };
function fxMode() { document.body.classList.toggle('nofx', FX.off); }
function fxEase(t) { return 1 - Math.pow(1 - t, 3); }
// ms の間、fn(0〜1) を呼ぶ。止める関数を返す。動きなしのときは、終わりの形をすぐ出す
function fxTween(ms, fn, done, delay) {
  if (FX.off) { fn(1); if (done) done(); return () => {}; }
  let raf = 0, t0 = 0, dead = false; const step = ts => { if (dead) return; if (!t0) t0 = ts + (delay || 0); const t = Math.max(0, Math.min(1, (ts - t0) / ms)); fn(t); if (t < 1) raf = requestAnimationFrame(step); else if (done) done(); };
  raf = requestAnimationFrame(step); return () => { dead = true; cancelAnimationFrame(raf); };
}
function fxNum(v, dec) { return dec ? v.toFixed(dec) : String(Math.round(v)); }
function fxCount(el) { const to = +el.dataset.cu, dec = +el.dataset.dec || 0, from = el.dataset.from !== undefined ? +el.dataset.from : 0; if (!isFinite(to)) return () => {}; return fxTween(+el.dataset.ms || 700, t => { el.textContent = fxNum(from + (to - from) * fxEase(t), dec); }); }
// 画面の中の「data-fx」の付いた部品を、見える所に来たときに1回だけ動かす
function fxRun(root, key) {
  if (!root || FX.off || !window.IntersectionObserver) return; if (key) { if (FX.seen[key]) return; FX.seen[key] = 1; }
  const L = [...root.querySelectorAll('[data-fx]')]; if (!L.length) return;
  const play = e => { if (!e.classList.contains('fx0')) return; e.classList.remove('fx0'); e.classList.add('fx1'); if (e.dataset.cu !== undefined) fxCount(e); e.querySelectorAll('[data-cu]').forEach(fxCount); };
  const io = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { io.unobserve(x.target); play(x.target); } }), { threshold: .12 });
  L.forEach(e => { e.classList.add('fx0'); io.observe(e); }); setTimeout(() => { L.forEach(play); io.disconnect(); }, 5000);   // 何かで見えたことにならなくても、5秒後には必ず出す
}

// ---- 画面の切り替えの動き。記録を入れる画面では動かさない ----
const FX_NO = ['s-h1', 's-cup', 's-add-shot', 's-result', 's-shots', 's-quick', 's-pr-run', 's-cr'];
function fxScreen(id, dir) { if (FX.off || FX_NO.includes(id)) return; const e = $(id); if (!e) return; e.classList.remove('scr-f', 'scr-b', 'scr-t'); void e.offsetWidth; const c = TABS.some(t => t[0] === id) && dir > 0 ? 'scr-t' : dir > 0 ? 'scr-f' : 'scr-b'; e.classList.add(c); setTimeout(() => e.classList.remove(c), 320); }
const _go22 = go, _back22 = back;
go = function (id) { _go22(id); fxScreen(id, 1); };
back = function (id) { _back22(id); fxScreen(id, -1); };

// ---- 下から出す紙：出すときと閉じるときの動き、下へ払って閉じる ----
const _uiSheet22 = uiSheet, _uiClose22 = uiClose;
uiSheet = function (html) {
  const o = $('ui-ov'), was = o && o.classList.contains('show'); _uiSheet22(html); const ov = $('ui-ov'), sh = ov.firstChild;
  if (!was && !FX.off) { ov.classList.add('in'); setTimeout(() => ov.classList.remove('in'), 300); }
  const g = sh.querySelector('.ui-grip'); let y0 = null, dy = 0;
  if (g) { g.addEventListener('pointerdown', e => { y0 = e.clientY; dy = 0; try { g.setPointerCapture(e.pointerId); } catch (x) {} });
    g.addEventListener('pointermove', e => { if (y0 === null) return; dy = Math.max(0, e.clientY - y0); sh.style.transform = `translateY(${dy}px)`; });
    const end = () => { if (y0 === null) return; y0 = null; if (dy > 70) uiClose(); else sh.style.transform = ''; }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end); }
};
uiClose = function () {
  const ov = $('ui-ov'); if (ov && ov.classList.contains('show') && !FX.off && ov.firstChild) { const g = ov.cloneNode(true); g.id = ''; g.querySelectorAll('[id]').forEach(e => e.removeAttribute('id')); g.classList.remove('in'); g.classList.add('out'); g.style.pointerEvents = 'none'; document.body.appendChild(g); setTimeout(() => g.remove(), 190); }
  _uiClose22(); if (stoCard.u) { const u = stoCard.u; stoCard.u = ''; setTimeout(() => URL.revokeObjectURL(u), 1500); }   // 画像の紙を閉じたら手放す
};

// ---- 4つの約束（12/23 ChatGPTと決めた。13ラウンドを見て決めた仮の基準） ----
const PM = [['tri', 'トリプル以上', 3, 'ホール', 1], ['pen', '罰打', 2, '打', 1], ['p3', '3パット以上', 2, '回', 1], ['bo', 'ボギーオン', 9, 'ホール', 0]];
function pmOf(r) {
  const H = (r.holes || []).filter(h => h.result && h.result.score), o = { n: H.length, tri: 0, pen: 0, p3: 0, bo: 0 };
  H.forEach(h => { const x = h.result, d = x.score - h.par; if (d >= 3) o.tri++; o.pen += holePenaltyStrokes(h); if ((x.putt || 0) >= 3) o.p3++; if (x.on && x.on <= h.par - 1) o.bo++; });
  o.ok = PM.map(([k, , lim, , up]) => up ? o[k] <= lim : o[k] >= lim); o.kept = o.ok.filter(Boolean).length; const M = H.filter(mmOf); o.un = M.length; o.miss = M.reduce((a, h) => a + Math.max(0, h.result.score - mmOf(h)), 0); o.tmp = o.ok[1] && o.pen + o.miss > 2; o.firm = o.kept - (o.tmp ? 1 : 0); return o;   // 打の記録がスコアより少ないホールがあると、罰打だけは決められない（ほかの3つはスコアとパットとオン数から分かる）
}
const PMT = () => (PLAN.goal || 95) === 95 ? '95切りの4か条' : '大たたきを防ぐ4か条';
function pmRing(v, lim, up, ok, sz, live, tmp) {   // 「まで」は、使った分だけ輪が埋まり、超えたら切れ目が出る。「以上」は、届いた分だけ埋まる
  const R = 20, C = 2 * Math.PI * R, f = up ? (ok ? (live ? Math.min(1, v / lim) : 1) : Math.max(.12, lim / v)) : Math.min(1, v / lim), good = ok || live && !up;   // 途中のラウンドでは、使った分・届いた分だけ埋める
  return `<svg class="ring${tmp ? ' tmp' : good ? ' ok' : ''}" viewBox="0 0 48 48" width="${sz || 48}" height="${sz || 48}" aria-hidden="true"><circle cx="24" cy="24" r="${R}" class="bg"/><circle cx="24" cy="24" r="${R}" class="fg" style="--c:${C.toFixed(1)};--o:${(C * (1 - f)).toFixed(1)}" transform="rotate(-90 24 24)"/><text x="24" y="30.5" text-anchor="middle">${v}${tmp ? '?' : ''}</text></svg>`;
}
function pmHtml(r, o, small) { o = o || pmOf(r); const live = o.n < r.holes.length; return `<div class="pm${small ? ' sm' : ''}" data-fx="ring">${PM.map(([k, n, lim, u, up], i) => `<div style="--i:${i}">${pmRing(o[k], lim, up, o.ok[i], 0, live, i === 1 && o.tmp)}<b>${n}</b><small>${i === 1 && o.tmp ? '仮の数' : lim + u + (up ? 'まで' : '以上')}</small></div>`).join('')}</div>`; }
function pmTable() {   // 守れた数と打数（事実だけ）
  const F = fullRounds(), by = [4, 3, 2, 1, 0].map(k => ({ k, L: F.filter(r => pmOf(r).kept === k).map(r => ({ v: rdScore(r), t: pmOf(r).tmp })) })).filter(x => x.L.length), all = F.map(rdScore); if (F.length < 5) return '';
  const lo = Math.min(...all) - 2, hi = Math.max(...all) + 2, X = v => 3 + (v - lo) / (hi - lo) * 94;
  return `<div class="kt" data-fx="dots">${by.map(({ k, L }, j) => { const Q = L.filter(q => !q.t), U = Q.length ? Q : L, a = U.reduce((x, y) => x + y.v, 0) / U.length; return `<div><span>${k}つ</span><i>${L.map(({ v, t }, i) => `<u style="left:${X(v)}%;--i:${j * 2 + i}" class="${v < (PLAN.goal || 95) ? 'hit' : ''}${t ? ' tmp' : ''}"></u>`).join('')}<s style="left:${X(a)}%"></s></i><b>${f1(a)}</b></div>`; }).join('')}</div><div class="ui-mini">守れた数ごとの打数（点が1ラウンド、線と右の数字が平均${by.some(x => x.L.some(q => q.t)) ? '。白い点は罰打が仮のラウンドで、平均に入れていない' : ''}）。守れたラウンドほど、打数が少ない傾向でした。この${F.length}ラウンドを見て決めた仮の基準なので、これから先のラウンドで確かめます。</div>`;
}

// ---- 記録を引き直した目安（予測ではない） ----
function rgOf(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
var OD = { k: '', v: null };
function oddsGet() {
  const F = fullRounds().filter(r => r.holes.reduce((a, h) => a + h.par, 0) >= 70); if (F.length < 10) return null;
  const goal = PLAN.goal || 95, key = goal + '|' + F.map(r => ymd(r) + (r.time || '') + ':' + r.holes.map(h => [h.par, h.result.score, h.result.putt || 0].join('.')).join()).join('|'); if (OD.k === key) return OD.v;
  const n = F.length, W = F.map((_, i) => Math.pow(.5, (n - 1 - i) / 5)), P = { 3: [], 4: [], 5: [] }, B = F.map(() => ({ 3: [], 4: [], 5: [] }));
  F.forEach((r, i) => r.holes.forEach(h => { const p = Math.max(3, Math.min(5, h.par)), x = { d: h.result.score - h.par, t: Math.max(0, (h.result.putt || 0) - 2), w: W[i] }; P[p].push(x); B[i][p].push(x); }));
  const cum = L => { let s = 0; const c = L.map(x => s += x.w !== undefined ? x.w : x); return u => { const v = u * s; let a = 0, b = c.length - 1; while (a < b) { const m = a + b >> 1; if (c[m] < v) a = m + 1; else b = m; } return a; }; };
  const cw = cum(W), cp = { 3: cum(P[3]), 4: cum(P[4]), 5: cum(P[5]) }, pars = F[n - 1].holes.map(h => Math.max(3, Math.min(5, h.par))), base = F[n - 1].holes.reduce((a, h) => a + h.par, 0), N = 6000; if (pars.some(p => !P[p].length)) return (OD = { k: key, v: null }).v;   // 前回のコースのPARの並びで引き直す
  const S = [['いまのまま', x => x.d], ['3パットを全部2パットに', x => x.d - x.t], ['トリプル以上を+2で止める', x => Math.min(x.d, 2)], ['その両方', x => Math.min(x.d - x.t, 2)]];
  const rg = rgOf(20261223), hit = S.map(() => 0);
  for (let i = 0; i < N; i++) { const b = B[cw(rg())], t = S.map(() => base); for (const p of pars) { const x = rg() < .5 && b[p].length ? b[p][Math.floor(rg() * b[p].length)] : P[p][cp[p](rg())]; for (let k = 0; k < S.length; k++) t[k] += S[k][1](x); } for (let k = 0; k < S.length; k++) if (t[k] < goal) hit[k]++; }
  const v = { n, goal, base, real: F.filter(r => rdScore(r) < goal).length, L: S.map(([t], k) => ({ t, p: hit[k] / N, c: Math.round(hit[k] / N * 10) })) }; OD = { k: key, v }; return v;
}
function oddsHtml() {
  const o = oddsGet(); if (!o) return '';
  return `<div class="sec"><h2>何を減らすと効くか</h2></div><div class="od" data-fx="dots">${o.L.map((x, j) => `<div><span>${x.t}</span><i>${Array.from({ length: 10 }, (_, k) => `<u class="${k < x.c ? 'on' : ''}" style="--i:${j * 3 + k}"></u>`).join('')}</i><b>${x.p < .05 ? 'ほとんどない' : `10回に${x.c}回`}</b></div>`).join('')}</div><div class="ui-mini">これまでの${o.n}ラウンドのホールを、くじのように引き直して、PAR${o.base}の18ホールを作り直した目安です。これから先の予測ではありません。最近のラウンドほど多く引いています。実際に${o.goal}を切ったのは${o.n}回のうち${o.real}回です。</div>`;
}
function rangeHtml() { const F = fullRounds().slice(-10).map(rdScore).sort((a, b) => a - b); if (F.length < 6) return ''; const m = L => L.reduce((a, b) => a + b, 0) / L.length, g = m(F.slice(0, 3)), b = m(F.slice(-3)); return `<div class="gb"><div><small>良い日</small><b>${f1(g)}</b></div><i></i><div><small>悪い日</small><b>${f1(b)}</b></div></div><div class="ui-mini">直近${F.length}ラウンドの、良い方の3回と悪い方の3回の平均。差は${f1(b - g)}打です。</div>`; }

// ---- 過去の自分：同じホールを前に回ったときとの差 ----
function ghostOf(r) {
  if (!r || !r.holes.length) return null; const K = r.holes.map(h => hk(r, h)), d0 = ymd(r) + (r.time || ''); let b = null;
  const far = x => { let n = 0; const m = {}; x.holes.forEach(h => { m[hk(x, h)] = h.dist || 0; }); r.holes.forEach((h, i) => { const q = m[K[i]]; if (q && h.dist && Math.abs(q - h.dist) > 25) n++; }); return n > 3; };   // 25ヤードより違うホールが4つ以上あれば、ティーが違うとみて比べない（ティーとグリーンは記録に残っていない）
  (D.rounds || []).forEach(x => { if (!x || x === r || x.ref) return; const dx = ymd(x) + (x.time || ''); if (dx >= d0) return; const m = {}; x.holes.forEach(h => { if (h.result && h.result.score) m[hk(x, h)] = h.result.score; }); if (K.every(k => m[k]) && (!b || dx > b.dx) && !far(x)) b = { dx, r: x, m, d: ymd(x), tot: K.reduce((a, k) => a + m[k], 0) }; });
  if (!b) return null; let df = 0, n = 0; r.holes.forEach((h, i) => { if (h.result && h.result.score) { df += h.result.score - b.m[K[i]]; n++; } }); b.df = df; b.n = n; b.at = K.map(k => b.m[k]); return b;
}
const sg = v => (v > 0 ? '＋' : v < 0 ? '−' : '±') + Math.abs(v);

// ---- 物語の仕組み：紙を1枚ずつめくる。左右の端を押す、横に払う、下に払って閉じる ----
var STO = null;
function stoTm(ms, fn) { if (FX.off) { fn(); return; } const id = STO.id; STO.tm.push(setTimeout(() => { if (STO && STO.id === id) fn(); }, ms)); }
function stoTw(ms, fn, done, delay) { STO.tw.push(fxTween(ms, fn, done, delay)); }
function stoOpen(C, name) {
  C = C.filter(Boolean); if (!C.length) return; stoClose(true);
  const e = document.createElement('div'); e.id = 'sto'; e.setAttribute('role', 'dialog'); e.setAttribute('aria-label', name || '物語');
  e.innerHTML = `<div class="sto-in"><div class="sto-bar">${C.map(() => '<i><u></u></i>').join('')}</div><button class="sto-x" onclick="stoClose()">閉じる</button><div class="sto-c" id="sto-c"></div><div class="sto-nv"><button onclick="stoGo(-1)" id="sto-p">前へ</button><span id="sto-n"></span><button onclick="stoGo(1)" id="sto-q">次へ</button></div></div>`;
  document.body.appendChild(e); STO = { C, i: 0, el: e, tm: [], tw: [], id: 1 };
  const box = $('sto-c'); let P = null;
  box.addEventListener('pointerdown', x => { P = x.target.closest('button,a,summary') ? null : { x: x.clientX, y: x.clientY }; });
  box.addEventListener('pointerup', x => { if (!P || !STO) return; const dx = x.clientX - P.x, dy = x.clientY - P.y; P = null; if (dy > 90 && Math.abs(dx) < 60) return stoClose(); if (Math.abs(dx) > 40 && Math.abs(dy) < 80) return stoGo(dx < 0 ? 1 : -1); if (Math.hypot(dx, dy) < 12) { const r = box.getBoundingClientRect(); stoGo(x.clientX - r.left < r.width * .3 ? -1 : 1); } });
  box.addEventListener('pointercancel', () => { P = null; }); stoShow(1);
}
function stoStop() { if (!STO) return; STO.tm.forEach(clearTimeout); STO.tw.forEach(f => f()); STO.tm = []; STO.tw = []; STO.id++; }
function stoShow(dir) {
  stoStop(); const s = STO, c = s.C[s.i], b = $('sto-c'); s.el.className = 'c-' + (c.bg || 'deep');
  s.el.querySelectorAll('.sto-bar i').forEach((e, k) => { e.className = k < s.i ? 'done' : k === s.i ? 'now' : ''; });
  b.innerHTML = `<div class="sto-p${FX.off ? '' : dir > 0 ? ' f' : ' b'}">${c.h}</div>`; $('sto-p').disabled = !s.i; $('sto-q').style.visibility = s.i === s.C.length - 1 ? 'hidden' : ''; $('sto-n').textContent = `${s.i + 1} / ${s.C.length}`;
  if (c.go) c.go(b.firstChild); b.querySelectorAll('[data-cu]').forEach(e => STO.tw.push(fxCount(e)));
}
function stoGo(d) { if (!STO) return; const n = STO.i + d; if (n < 0 || n >= STO.C.length) return; STO.i = n; stoShow(d); }
function stoClose(now) { if (!STO) return; stoStop(); const e = STO.el; STO = null; if (now || FX.off) { e.remove(); return; } e.id = 'sto-old'; e.querySelectorAll('[id]').forEach(x => x.removeAttribute('id')); e.classList.add('bye'); setTimeout(() => e.remove(), 200); }
document.addEventListener('keydown', e => { if (!STO) return; if (e.key === 'ArrowRight') stoGo(1); if (e.key === 'ArrowLeft') stoGo(-1); if (e.key === 'Escape') stoClose(); });
// グリーンの等高線。日付から形を決めるので、同じラウンドはいつも同じ形
function contour(seed, n) {
  const rg = rgOf(seed), a = [rg() * 6.28, rg() * 6.28, rg() * 6.28], k = [.16 + rg() * .1, .08 + rg() * .06, .04 + rg() * .04], cx = 150 + rg() * 60, cy = 250 + rg() * 60; let s = '';
  for (let j = 1; j <= (n || 11); j++) { let d = ''; const R = j * 34; for (let i = 0; i < 48; i++) { const t = i / 48 * 6.2832, r = R * (1 + k[0] * Math.sin(2 * t + a[0] + j * .09) + k[1] * Math.sin(3 * t + a[1] - j * .12) + k[2] * Math.sin(5 * t + a[2])); d += (i ? 'L' : 'M') + (cx + r * Math.cos(t)).toFixed(1) + ' ' + (cy + r * Math.sin(t) * 1.15).toFixed(1); } s += `<path d="${d}Z" pathLength="1" style="--i:${j}"/>`; }
  return `<svg class="ctr" viewBox="0 0 390 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${s}</svg>`;
}
const hseed = s => { let h = 7; for (const c of String(s)) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; return h; };

// ---- 流れの線（目標との差。上ほど良い） ----
function flowSvg(r, big) {
  const T = goalSplit(r), H = r.holes; if (!T || !H.every(h => h.result && h.result.score)) return null;
  const d = [0]; H.forEach((h, i) => d.push(d[i] + h.result.score - T[i])); const lo = Math.min(...d), hi = Math.max(...d), W = 360, Hh = big ? 290 : 160, pt = big ? 44 : 34, pb = big ? 34 : 26, sp = Math.max(4, hi - lo), x = i => 20 + i * (W - 40) / 18, y = v => pt + (hi - v) / sp * (Hh - pt - pb);
  const pts = d.map((v, i) => [x(i), y(v)]), jm = (() => { let m = 1; for (let i = 2; i <= 18; i++) if (d[i] - d[i - 1] > d[m] - d[m - 1]) m = i; return m; })(), pk = d.lastIndexOf(hi), Q = pts.map(p => p.map(v => v.toFixed(1)).join()).join(' '), lb = (i, v) => { const X = Math.max(20, Math.min(W - 20, x(i))); return `<g class="pt pk" style="--i:9"><rect x="${X - 17}" y="${y(v) - 34}" width="34" height="22" rx="6"/><text x="${X}" y="${y(v) - 18}" text-anchor="middle">${sg(v)}</text><circle cx="${x(i)}" cy="${y(v)}" r="4.5"/></g>`; };
  return { d, T, x, y, pts, W, H: Hh, jump: jm, jv: d[jm] - d[jm - 1], pk, hi, end: d[18],
    svg: `<svg class="flow${big ? ' big' : ''}" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="目標との差の流れ。最後は${sg(d[18])}"><line x1="${x(9)}" x2="${x(9)}" y1="12" y2="${Hh - pb + 8}" class="hf"/><polygon class="ar" points="${x(0)},${y(0)} ${Q} ${x(18)},${y(0)}"/><line x1="0" x2="${W}" y1="${y(0)}" y2="${y(0)}" class="z"/><text x="4" y="${y(0) + 15}" class="zt">目標の線</text><path class="ln" d="M${Q.replace(/ /g, 'L')}" pathLength="1"/>${[1, 3, 6, 9, 12, 15, 18].map(i => `<text x="${x(i)}" y="${Hh - 8}" class="hn" text-anchor="middle">${H[i - 1].num}</text>`).join('')}${hi >= 2 ? lb(pk, hi) : ''}<circle class="bl" cx="${x(18)}" cy="${y(d[18])}" r="${big ? 7 : 5.5}"/></svg>` };
}
function flowText(f, r) {   // 打の数の事実だけを短く言う
  const n = i => r.holes[i - 1].num + '番';
  if (f.hi >= 3 && f.pk < 18 && f.hi - f.end >= 2) return [`${n(f.pk)}を終えて、目標より${f.hi}打多かった。`, `残りの${18 - f.pk}ホールで${f.hi - f.end}打、取り戻した。`];
  if (f.jv >= 3 && f.end > 0) return [`いちばん動いたのは${n(f.jump)}。`, `ここで目標より${f.jv}打多くなった。ほかの17ホールは、合わせて${sg(f.end - f.jv)}。`];
  if (f.end <= 0) return [f.hi <= 2 ? '大きく離れずに、目標の線に沿って回った。' : '一度は離れたが、最後は戻した。', `最後は目標に${f.end === 0 ? 'ちょうど' : Math.abs(f.end) + '打少なく'}。`];
  return ['少しずつ離れていった。', `最後は目標より${f.end}打多い。`];
}

// ---- ラウンドの物語 ----
function rsAvg(r) { const F = fullRounds().filter(x => x !== r && ymd(x) < ymd(r)).slice(-8); if (F.length < 3) return null; const m = f => F.reduce((a, x) => a + f(x), 0) / F.length; return { n: F.length, putt: m(x => x.holes.reduce((a, h) => a + (h.result.putt || 0), 0)), pen: m(x => pmOf(x).pen), tri: m(x => pmOf(x).tri), p3: m(x => pmOf(x).p3), bo: m(x => pmOf(x).bo), par: m(x => x.holes.filter(h => h.result.score <= h.par).length), p1: m(x => x.holes.filter(h => (h.result.putt || 0) <= 1).length) }; }
function rsBest(r) {   // いちばん良かった一打：本人の平均より、上がるまでの目安が多く減った打
  const C = exGet(); let b = null; C.rec.filter(q => q.r === r && !q.bx && !q.pen).forEach(q => { const rm = q.i === 0 ? (q.rem || q.h.dist) : q.rem; if (!rm || rm < 15) return; const e0 = C.at(rm, q.lie), e1 = q.on ? C.green : q.nrem ? C.at(q.nrem, lieOf(q.s.land) || 'fw') : null; if (e1 === null) return; const g = e0 - 1 - e1; if (q.nrem && q.nrem > rm) return; if (!b || g > b.g) b = { g, q, rm }; });
  return b && b.g >= .3 ? b : null;
}
function rsBestHole(r) { return r.holes.slice().sort((a, b) => (a.result.score - a.par) - (b.result.score - b.par) || (a.result.putt || 0) - (b.result.putt || 0) || (b.dist || 0) - (a.dist || 0))[0]; }
const SCN = d => d <= -2 ? 'イーグル' : d === -1 ? 'バーディー' : d === 0 ? 'パー' : d === 1 ? 'ボギー' : d === 2 ? 'ダブルボギー' : d === 3 ? 'トリプルボギー' : '＋' + d;
function mmOf(h) { const r = h.result, n = mvShotsOf(h).length; if (!r || !r.score || !n) return 0; const t = n + holePenaltyStrokes(h) + (r.putt || 0); return t !== r.score ? t : 0; }   // 合わないときだけ、記録の合計を返す
function shotLines(h) { return mvShotsOf(h).map((s, i) => { const t = h1Trouble(s), m = (s.misses || []).filter(x => x !== 'クリーン')[0]; return `<li style="--i:${i}"><em>${h1Num(h, h.shots.indexOf(s))}打目</em><b>${mvEsc(s.club || '')}</b><span>${[s.remain ? '残り' + s.remain + 'Y' : '', s.dir && s.dir !== '真ん中' ? s.dir + 'へ' : '', m ? mvEsc(m) : '', t ? `<strong>${t}</strong>` : mvEsc(s.land || '')].filter(Boolean).join('　')}${s.penalty && s.penalty.type ? `<small>${mvEsc(s.penalty.type)}</small>` : ''}</span></li>`; }).join(''); }
function storyRound(ri) {
  const r = D.rounds[ri]; if (!r) return; const H = r.holes.filter(h => h.result && h.result.score), full = H.length === r.holes.length && H.length === 18, tot = rdScore(r), goal = PLAN.goal || 95; if (H.length < 6) { gToast('6ホール以上の記録があると見られます'); return; }
  const F = fullRounds(), before = F.filter(x => x !== r && ymd(x) < ymd(r)).map(rdScore), last = F[F.length - 1] === r, A = rsAvg(r), P = pmOf(r), C = [], nm = mvEsc(rdName(r)), dt = ymd(r), pr = H.reduce((a, h) => a + h.par, 0);
  // 1 表紙
  let line = '';
  if (full) { if (tot < goal && before.length && !before.some(v => v < goal)) line = `記録の中で、初めて${goal}を切った`; else if (before.length >= 2 && tot < Math.min(...before)) line = `ここまでの記録で、いちばん少ない打数`; else if (tot < goal) line = `${goal}を切った`; else if (before.length && tot < before[before.length - 1]) line = `前のラウンドより${before[before.length - 1] - tot}打少ない`; else line = tot - goal < 10 ? `目標まで、あと${tot - goal + 1}打` : `18ホール、${r.holes.reduce((a, h) => a + (h.result.putt || 0), 0)}パット`; } else line = `${H.length}ホールの記録`;
  C.push({ bg: 'deep', h: contour(hseed(dt + r.course)) + `<div class="cv"><small>${nm}</small><b data-cu="${tot}" data-from="${pr}" data-ms="1300">${tot}</b><p>${line}</p><em>${dt}</em></div>` });
  // 2 流れ
  const f = full ? flowSvg(r, true) : null;
  if (f) { const t = flowText(f, r); C.push({ bg: 'paper', h: `<h2>18ホールの流れ</h2><div class="fw">${f.svg}</div><p class="lead">${t[0]}</p><p>${t[1]}</p><div class="ui-mini">線は、${goal - 1}打を18ホールに割り振った目標との差。上ほど、目標より多く打っている。</div>`, go: el => { const L = el.querySelector('.ln'), b = el.querySelector('.bl'), ar = el.querySelector('.ar'), k0 = el.querySelector('.pk'); if (FX.off) return; if (k0) { k0.style.opacity = 0; stoTm(400 + 1900 * (.15 + .7 * f.pk / 18), () => { k0.style.opacity = 1; }); } ar.style.opacity = 0; L.style.strokeDasharray = 1; stoTw(1900, t => { const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; const len = f.pts.slice(1).map((p, i) => Math.hypot(p[0] - f.pts[i][0], p[1] - f.pts[i][1])), S = len.reduce((a, v) => a + v, 0); let g = e * S, i = 0; while (i < len.length - 1 && g > len[i]) g -= len[i++]; const k = len[i] ? Math.min(1, g / len[i]) : 1, p = f.pts[i], q = f.pts[i + 1]; L.style.strokeDashoffset = 1 - e; b.setAttribute('cx', p[0] + (q[0] - p[0]) * k); b.setAttribute('cy', p[1] + (q[1] - p[1]) * k); ar.style.opacity = Math.max(0, e - .6) * .3; }, null, 250); } }); }
  // 3 よかったこと（前の8ラウンドまでの平均より良いものだけ）
  const pt = H.reduce((a, h) => a + (h.result.putt || 0), 0), pa = H.filter(h => h.result.score <= h.par).length, p1 = H.filter(h => (h.result.putt || 0) <= 1).length, G = [];
  if (A && full) { const add = (n, v, u, a, up, w) => { const df = up ? v - a : a - v; if (df >= w) G.push({ n, v, u, a, s: df / w }); }; add('パット', pt, '', A.putt, 0, 1); if (!P.tmp) add('罰打', P.pen, '打', A.pen, 0, 1); add('トリプル以上', P.tri, 'ホール', A.tri, 0, 1); add('3パット以上', P.p3, '回', A.p3, 0, 1); add('ボギーオン', P.bo, 'ホール', A.bo, 1, 1); add('パー以下', pa, 'ホール', A.par, 1, 1); add('1パット以下', p1, 'ホール', A.p1, 1, 1.5); }
  G.sort((a, b) => b.s - a.s); const bh = rsBestHole({ holes: H }), bd = bh.result.score - bh.par;
  C.push({ bg: 'green', h: `<h2>よかったこと</h2>${G.length ? `<ul class="gd">${G.slice(0, 3).map((g, i) => `<li style="--i:${i}"><b data-cu="${g.v}" data-from="${Math.round(g.a)}">${g.v}</b><span>${g.n}<small>いつもは${f1(g.a)}</small></span></li>`).join('')}</ul>` : ''}<p class="lead">${bh.origNum || bh.num}番は${SCN(bd)}。</p><p>PAR${bh.par}${bh.dist ? '　' + bh.dist + 'Y' : ''}を、${bh.result.score}打（${bh.result.on || '−'}オン${bh.result.putt || 0}パット）。</p>${G.length ? `<div class="ui-mini">「いつも」は、このラウンドの前の${A.n}ラウンドの平均。</div>` : ''}` });
  // 4 一打（1打ごとの記録があるラウンドだけ）
  const b = rsBest(r);
  if (b) { const q = b.q, to = q.on ? 'グリーンに乗った' : q.nrem ? `残り${q.nrem}Yまで運んだ` : mvEsc(q.s.land || ''); C.push({ bg: 'deep', h: `<h2>この日の一打</h2><div class="bs">${shotFig(r, q)}</div><div class="bs-t"><b>${mvEsc(q.club)}</b><span>${q.h.origNum || q.h.num}番の${h1Num(q.h, q.h.shots.indexOf(q.s))}打目<small>残り${b.rm}Yから</small></span></div><p class="lead">${to}。</p><p>上がるまでの目安が、いちばん縮んだ打。およそ${f1(b.g)}打ぶん。</p><div class="ui-mini">目安は、その距離から上がるまでの、これまでの自分の平均。</div>`, go: el => shotFigGo(el) }); }
  // 5 崩れたホール
  const wh = H.slice().sort((a, c) => (c.result.score - c.par) - (a.result.score - a.par))[0], wd0 = wh.result.score - wh.par;
  if (wd0 >= 3) { const sh = mvShotsOf(wh).length > 0; C.push({ bg: 'paper', h: `<h2>打数が増えたホール</h2><div class="wh"><b>${wh.origNum || wh.num}番</b><span>PAR${wh.par}${wh.dist ? '　' + wh.dist + 'Y' : ''}</span><em>${wh.result.score}</em></div>${sh ? `<ol class="sl">${shotLines(wh)}<li style="--i:${mvShotsOf(wh).length}"><em></em><b>${wh.result.putt || 0}</b><span>パット</span></li></ol>${mmOf(wh) ? `<div class="ui-mini">打・罰打・パットの合計は${mmOf(wh)}で、スコアの${wh.result.score}と合いません。入れていない打か罰打があります。</div>` : ''}` : `<ol class="sl"><li style="--i:0"><em></em><b>${wh.result.on || '−'}</b><span>打でグリーンへ</span></li><li style="--i:1"><em></em><b>${wh.result.putt || 0}</b><span>パット</span></li>${holePenaltyStrokes(wh) ? `<li style="--i:2"><em></em><b>${holePenaltyStrokes(wh)}</b><span>罰打</span></li>` : ''}</ol>`}<p class="lead">ここを＋2で止めていたら、${tot - (wd0 - 2)}。</p>` }); }
  // 6 約束
  if (full) { const L = P.tmp ? [] : F.filter(x => x !== r).filter(x => { const q = pmOf(x); return !q.tmp && q.kept === P.kept; }).map(rdScore); C.push({ bg: 'deep', h: `<h2>${PMT()}</h2>${pmHtml(r, P)}<p class="lead">${P.tmp ? `${P.firm}つは守れた。罰打の1つは、まだ仮。` : P.kept === 4 ? '4つとも守れた。' : P.kept === 0 ? '4つとも、あと少し届かなかった。' : `4つのうち${P.kept}つ守れた。`}</p>${P.kept < 4 ? `<p>${PM.filter((_, i) => !P.ok[i]).slice(0, 2).map(([k, n, lim, u, up]) => `${n}は${P[k]}${u}（${lim}${u}${up ? 'まで' : '以上'}）`).join('、')}。</p>` : ''}${P.tmp ? `<div class="ui-mini">打の記録がスコアと合わないホールが${P.un}つ（${P.miss}打ぶん）あります。ラウンド結果の画面から直すと、決まります。</div>` : ''}${L.length ? `<div class="ui-mini">ほかに${P.kept}つ守れたラウンド：${L.join('、')}</div>` : ''}` }); }
  // 7 余分な打数
  const good = r.holes.filter(exGood).length;
  if (!r.ref && good >= 9) { const me = lsSum([r]), ot = lsRounds().filter(x => x !== r && ymd(x) < ymd(r)).slice(-5), av = ot.length >= 2 ? lsSum(ot) : null, L = LS_CAT.map(([k, n]) => ({ k, n, v: me[k].v, a: av ? av[k].v : null })).sort((x, y) => y.v - x.v).slice(0, 5), mx = Math.max(1, ...L.map(x => Math.max(x.v, x.a || 0))); C.push({ bg: 'paper', h: `<h2>余分にかかった打数</h2><div class="xb">${L.map((x, i) => `<div style="--i:${i}"><span>${x.n}</span><b data-cu="${x.v.toFixed(1)}" data-dec="1">${f1(x.v)}</b><i><u style="width:${x.v / mx * 100}%"></u>${x.a !== null ? `<s style="left:${Math.min(99, x.a / mx * 100)}%"></s>` : ''}</i></div>`).join('')}</div><div class="ui-mini">その距離から上がるまでの、いつもの平均との比べ。${av ? `縦の線は、前の${ot.length}ラウンドの平均。` : ''}</div>` }); }
  // 8 次の1つ
  const I = issues(), x = last && I && I.top[0];
  if (x) C.push({ bg: 'go', h: `<h2>次にすること</h2><div class="nx"><b>${x.n.replace(/のミス$/, '')}</b><p>直近${I.last.length}ラウンドで、いちばん打数を使っている所。1ラウンドにおよそ${f1(x.v)}打。</p>${x.k === 'putt' ? '<p>打ちっぱなしではできない。朝の練習グリーンで、10歩を5球。1球目の距離だけを見る。</p>' : ''}</div>${PR_BY[x.k] ? `<button class="btn btn-w" onclick="stoClose();PRM=null;go('s-practice')">練習のメニューを見る</button>` : ''}<button class="btn btn-l" onclick="stoCard(${ri})">1枚の画像にする</button><button class="btn btn-l" onclick="stoClose()">閉じる</button>` });
  else C.push({ bg: 'go', h: `<div class="cv sm"><small>${nm}　${dt}</small><b>${tot}</b><p>${line}</p></div><button class="btn btn-w" onclick="stoCard(${ri})">1枚の画像にする</button><button class="btn btn-l" onclick="stoClose()">閉じる</button>` });
  stoOpen(C, 'ラウンドの物語');
}
// 一打の図：ティーからグリーンへの横の図（コースの形があれば重ねる）
function shotFig(r, q) {
  const S = shHole(r, q.h), a = q.s.pos, n = q.nx && q.nx.pos, W = 340, H = 150, cup = q.h.cup;
  if (S && a) { const g = shGreen(r, q.h, S, null), ax = axOf(a, g.c), e = n ? ax.uv(n) : q.on && cup && cupOk(q.h, r) ? ax.uv(cup) : q.on ? { u: ax.L, v: 0 } : null; if (e) { const M = Math.max(ax.L, e.u, 60), sc = Math.min((W - 40) / M, 1.6), X = u => 20 + u * sc, Y = v => H / 2 + v * sc, pg = (A, c) => A.map(f => { const p = f.R.map(ax.uv); if (!p.some(t => t.u > -20 && t.u < M + 30)) return ''; return `<path class="${c}" d="M${p.map(t => X(t.u).toFixed(1) + ' ' + Y(t.v).toFixed(1)).join('L')}Z"/>`; }).join('');
    return `<svg class="sf map" viewBox="0 0 ${W} ${H}">${pg(S.fairway, 'fwy')}${pg(S.water, 'wat')}${pg(S.bunker, 'bun')}${pg(S.green, 'grn')}${sfPath(X(0), Y(0), X(e.u), Y(e.v), q.s.shape)}</svg>`; } }
  const d = effShotDist(q.s) || q.rem || 150; return `<svg class="sf" viewBox="0 0 ${W} ${H}"><line x1="20" x2="320" y1="118" y2="118" class="gd0"/><text x="20" y="140" class="sft">0</text><text x="${q.on ? 318 : 318}" y="140" class="sft" text-anchor="end">${d}Y</text>${q.on ? '<path d="M318 118V84l14 6-14 6" class="flg"/>' : ''}${sfPath(20, 118, 318, 118, '', 1)}</svg>`;
}
function cupOk(h, r) { try { return !cupBadInfo(h, r); } catch (e) { return false; } }
function sfPath(x0, y0, x1, y1, shape, arc) { const k = arc ? -.32 : (MV_SHAPE_K[shape] || 0) * -.9, dx = x1 - x0, dy = y1 - y0, mx = (x0 + x1) / 2 - dy * k, my = (y0 + y1) / 2 + dx * k; return `<path class="tr" pathLength="1" d="M${x0.toFixed(1)} ${y0.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}"/><circle class="st0" cx="${x0.toFixed(1)}" cy="${y0.toFixed(1)}" r="4"/><circle class="bl" cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="6"/>`; }
function shotFigGo(el) { const p = el.querySelector('.tr'), b = el.querySelector('.bl'); if (!p || FX.off) return; const L = p.getTotalLength(); p.style.strokeDasharray = 1; stoTw(1300, t => { const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, q = p.getPointAtLength(L * e); p.style.strokeDashoffset = 1 - e; b.setAttribute('cx', q.x); b.setAttribute('cy', q.y); }, null, 350); }

const lbY = (L, i, goal) => L[i] >= goal + 6 && i > 0 && i < L.length - 1 && L[i - 1] > L[i] && L[i + 1] > L[i];   // 谷の点は、数字を下に置く（線と重ねない）
// ---- 1年のふりかえり ----
function storyYear(y) {
  const R = (D.rounds || []).filter(r => r && !r.ref && ymd(r).startsWith(y) && r.holes.some(h => h.result)).sort((a, b) => ymd(a).localeCompare(ymd(b))), F = fullRounds().filter(r => ymd(r).startsWith(y)), C = []; if (F.length < 3) { gToast('1年のふりかえりは、18ホールの記録が3回以上あると見られます'); return; }
  const H = R.flatMap(r => r.holes.filter(h => h.result && h.result.score).map(h => ({ r, h }))), cs = new Set(R.map(r => r.course)).size, sc = F.map(rdScore), goal = PLAN.goal || 95, bi = sc.indexOf(Math.min(...sc)), P = PR.sessions.filter(s => String(s.at).startsWith(y)), balls = P.reduce((a, s) => a + prCount(s), 0), sh = H.reduce((a, x) => a + (x.h.result.score || 0), 0);
  C.push({ bg: 'deep', h: contour(+y * 7) + `<div class="cv yr1"><small>${y}年</small><b data-cu="${R.length}" data-ms="1000">${R.length}</b><p>ラウンド</p><em>${cs}コース　${H.length}ホール　${sh.toLocaleString()}打${balls ? `<br>練習 ${P.length}回　${balls}球` : ''}</em></div>` });
  { const W = 360, Hh = 280, lo = Math.min(goal - 3, ...sc) - 3, hi = Math.max(...sc) + 4, x = i => 20 + i * (W - 40) / (sc.length - 1), yy = v => 24 + (hi - v) / (hi - lo) * (Hh - 60), hit = sc.map((v, i) => v < goal ? i : -1).filter(i => i >= 0);
    C.push({ bg: 'paper', h: `<h2>スコアの流れ</h2><svg class="chart yr" viewBox="0 0 ${W} ${Hh}"><line x1="0" x2="${W}" y1="${yy(goal - .5)}" y2="${yy(goal - .5)}" class="gl"/><text x="6" y="${yy(goal - .5) + 15}" class="gt">${goal}の線</text><path d="M${sc.map((v, i) => x(i) + ',' + yy(v)).join('L')}" class="pl" pathLength="1"/>${sc.map((v, i) => `<g class="pt" style="--i:${i}"><circle cx="${x(i)}" cy="${yy(v)}" r="${i === bi ? 7 : 4}" class="${v < goal ? 'hit' : ''}"/><text x="${x(i)}" y="${lbY(sc, i, goal) ? yy(v) + 20 : yy(v) - 11}" class="sv${i === bi ? ' last' : ''}" text-anchor="middle">${v}</text><text x="${x(i)}" y="${Hh - 6}" class="dt" text-anchor="middle">${+ymd(F[i]).slice(5, 7)}月</text></g>`).join('')}</svg><p class="lead">${hit.length ? `${wd(ymd(F[hit[0]]))}、${mvEsc(rdName(F[hit[0]]))}で${sc[hit[0]]}。` : `いちばん少なかったのは${sc[bi]}。`}</p><p>${hit.length ? `${goal}を切ったのは${sc.length}回のうち${hit.length}回${hit.length === 1 && hit[0] === sc.length - 1 ? '。その1回が、この年の最後のラウンドだった' : ''}。` : `${goal}まで、あと${sc[bi] - goal + 1}打。`}</p>` }); }
  if (F.length >= 6) { const m = L => L.reduce((a, b) => a + b, 0) / L.length, a = m(sc.slice(0, 3)), b = m(sc.slice(-3)), t0 = m(F.slice(0, 3).map(r => pmOf(r).tri)), t1 = m(F.slice(-3).map(r => pmOf(r).tri)), better = b < a; C.push({ bg: 'green', h: `<h2>${better ? '変わったこと' : '年の初めと終わり'}</h2><div class="ab"><div><small>初めの3回</small><b>${f1(a)}</b></div><svg viewBox="0 0 60 24" aria-hidden="true"><path d="M2 12h52M44 3l11 9-11 9"/></svg><div><small>最後の3回</small><b data-cu="${b.toFixed(1)}" data-dec="1" data-from="${a.toFixed(1)}" data-ms="1300">${f1(b)}</b></div></div><p class="lead">${better ? `平均で${f1(a - b)}打、少なくなった。` : `平均は${f1(Math.abs(b - a))}打の差。`}</p>${t1 < t0 - .5 ? `<p>トリプルボギー以上のホールは、1ラウンドに${f1(t0)}から${f1(t1)}へ。</p>` : ''}${pmOf(F[F.length - 1]).kept === 4 ? `<p>最後の${(() => { let n = 0; for (let i = F.length - 1; i >= 0 && pmOf(F[i]).kept === 4; i--) n++; return n; })()}ラウンドは、4か条を全部守れた${F.slice(-3).some(r => pmOf(r).tmp) ? '（罰打が仮のラウンドを含む）' : ''}。</p>` : ''}` }); }
  { const par = H.filter(x => x.h.result.score === x.h.par).length, bir = H.filter(x => x.h.result.score < x.h.par), p1 = H.filter(x => x.h.result.putt === 1).length, B = bir[0]; C.push({ bg: 'deep', h: `<h2>うまくいったホール</h2><ul class="gd"><li style="--i:0"><b data-cu="${par}">${par}</b><span>パー</span></li>${bir.length ? `<li style="--i:1"><b data-cu="${bir.length}">${bir.length}</b><span>バーディー${bir.length > 1 ? '以上' : ''}<small>${wd(ymd(B.r))}　${mvEsc(rdName(B.r))} ${B.h.origNum || B.h.num}番</small></span></li>` : ''}<li style="--i:2"><b data-cu="${p1}">${p1}</b><span>1パット</span></li></ul>` }); }
  { const S = exGet().rec.filter(q => ymd(q.r).startsWith(y) && !q.bx), dr = S.filter(q => q.club === 'DR' && !q.pen && distCountable(q.s)).map(q => ({ d: effShotDist(q.s), q })).filter(x => x.d > 0 && x.d < 330).sort((a, b) => b.d - a.d)[0], n = {}; S.forEach(q => { if (q.club) n[q.club] = (n[q.club] || 0) + 1; }); const top = Object.entries(n).filter(([c]) => c !== 'PT').sort((a, b) => b[1] - a[1]).slice(0, 5); if (S.length >= 40) C.push({ bg: 'paper', h: `<h2>よく使った番手</h2><div class="xb">${top.map(([c, k], i) => `<div style="--i:${i}"><span><strong>${mvEsc(c)}</strong></span><b data-cu="${k}">${k}</b><i><u style="width:${k / top[0][1] * 100}%"></u></i></div>`).join('')}</div>${dr ? `<p class="lead">いちばん飛んだDRは${dr.d}Y。</p><p>${wd(ymd(dr.q.r))}　${mvEsc(rdName(dr.q.r))} ${dr.q.h.origNum || dr.q.h.num}番${dr.q.s.distSrc === 'gps' ? '（位置で測った値）' : '（入力した値）'}。</p>` : ''}<div class="ui-mini">1打ごとの記録がある${new Set(S.map(q => q.r)).size}ラウンドから。</div>` }); }
  { const o = oddsGet(); C.push({ bg: 'go', h: `<h2>${+y + 1}年へ</h2><div class="nx"><b>${goal}切りを、当たり前に。</b><p>${o ? `これまでの記録を引き直した目安では、いまのままで${o.goal}を切るのは10回に${Math.max(1, o.L[0].c)}回ほど。トリプル以上を＋2で止めると${o.L[2].c}回、3パットもなくせば${o.L[3].c}回になる。` : `いちばん少ない${sc[bi]}を、何度も出せるように。`}</p></div><button class="btn btn-w" onclick="stoClose();go('s-analysis')">分析を見る</button><button class="btn btn-l" onclick="stoClose()">閉じる</button>` }); }
  stoOpen(C, y + '年のふりかえり');
}

// ---- 1枚の画像（このiPhoneの中で作る。送るかどうかは本人が決める） ----
async function stoCard(ri) {
  const r = D.rounds[ri], W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), P = pmOf(r), tot = rdScore(r), ft = (s, w) => `${w || 700} ${s}px 'Barlow Semi Condensed','IBM Plex Sans JP',-apple-system,'Hiragino Sans',sans-serif`; c.width = W; c.height = H;
  x.fillStyle = '#0D2B20'; x.fillRect(0, 0, W, H); const rg = rgOf(hseed(ymd(r) + r.course)), a = [rg() * 6.28, rg() * 6.28, rg() * 6.28]; x.strokeStyle = 'rgba(143,205,175,.28)'; x.lineWidth = 2.5;
  for (let j = 1; j < 16; j++) { x.beginPath(); for (let i = 0; i <= 90; i++) { const t = i / 90 * 6.2832, R = j * 74 * (1 + .2 * Math.sin(2 * t + a[0] + j * .09) + .1 * Math.sin(3 * t + a[1] - j * .12) + .05 * Math.sin(5 * t + a[2])); x[i ? 'lineTo' : 'moveTo'](W * .62 + R * Math.cos(t), H * .36 + R * Math.sin(t)); } x.stroke(); }
  x.fillStyle = '#fff'; x.font = ft(54, 600); x.fillText(rdName(r), 80, 140); x.fillStyle = '#9FCDB6'; x.font = ft(42, 500); x.fillText(ymd(r), 80, 200); x.fillStyle = '#fff'; x.font = ft(430); x.fillText(String(tot), 66, 610);
  const f = flowSvg(r, true); if (f) { const X = v => 80 + (v - 16) / (f.W - 32) * (W - 160), Y = v => 700 + v / f.H * 330; x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 3; x.setLineDash([12, 10]); x.beginPath(); x.moveTo(80, Y(f.y(0))); x.lineTo(W - 80, Y(f.y(0))); x.stroke(); x.setLineDash([]); x.strokeStyle = '#8FE0B8'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); f.pts.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1]))); x.stroke(); const e = f.pts[18]; x.fillStyle = '#F08A62'; x.beginPath(); x.arc(X(e[0]), Y(e[1]), 16, 0, 7); x.fill(); x.fillStyle = '#9FCDB6'; x.font = ft(32, 500); x.fillText('目標の線', 80, Y(f.y(0)) - 14); }
  const it = [['パット', r.holes.reduce((s, h) => s + (h.result ? h.result.putt || 0 : 0), 0)], ['罰打', P.pen + (P.tmp ? '?' : '')], ['3パット以上', P.p3], ['トリプル以上', P.tri]]; it.forEach(([n, v], i) => { const X = 80 + i * 240; x.fillStyle = '#fff'; x.font = ft(92); x.fillText(String(v), X, 1200); x.fillStyle = '#9FCDB6'; x.font = ft(32, 500); x.fillText(n, X, 1250); });
  const blob = await new Promise(k => c.toBlob(k, 'image/png')), name = `golf-${ymd(r).replace(/\//g, '')}-${tot}.png`; if (!blob) { gToast('画像を作れませんでした'); return; }
  const u = URL.createObjectURL(blob), file = window.File ? new File([blob], name, { type: 'image/png' }) : null, can = file && navigator.canShare && navigator.canShare({ files: [file] }); STO && (STO.img = file);
  uiSheet(`<h3>1枚の画像</h3><img src="${u}" alt="${tot}のラウンドのまとめ" style="width:100%;border-radius:12px;display:block"><div class="pdesc" style="margin-top:8px">長押しで写真に保存できます。同伴者の名前と位置は入っていません。</div>${can ? '<button class="btn btn-p" id="img-sh">保存・送る</button>' : ''}<button class="btn btn-g" style="margin-top:8px" onclick="uiClose()">閉じる</button>`); stoCard.u = u;
  if (can) $('img-sh').onclick = () => navigator.share({ files: [file] }).catch(e => { if (!e || e.name !== 'AbortError') gToast('送れませんでした。画像を長押しして保存してください'); });
}
