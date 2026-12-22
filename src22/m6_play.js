// =====================================================================
// v22 2026/12/23 Claude（ChatGPTと設計）：ホールの図と打つ順の動き、番手の散らばり、1球ごとの動き、練習の遊び3つ、朝の準備、練習の12週
// 決まり：遊びの中の「仮の飛距離」と遊びのスコアは game の中だけに置き、実際の飛距離の記録や番手の実力には混ぜない
// =====================================================================
const near2 = (a, b, t) => a + (b - a) * t;

// ---- ホールの図：左下がティー、右上がグリーン。形の記録がなければ、まっすぐな図 ----
function hfOf(r, h, pos) {
  const S = shHole(r, h); let L = h.dist || 0, o = null, uv = null, F = null, ok = false;
  if (S && (S.t || pos)) { const g = shGreen(r, h, S, null), t0 = pos || S.t, ax = axOf(t0, g.c), far = pos && h.dist && ax.L > h.dist + 120, A = far && S.t ? axOf(S.t, g.c) : ax; uv = A.uv; L = Math.round(A.L); ok = true; F = {}; ['fairway', 'water', 'bunker', 'green', 'tee'].forEach(k => { F[k] = S[k].map(f => f.R.map(uv)); }); F.pin = { u: L, v: 0 }; }
  if (!L) L = [0, 0, 0, 150, 340, 470][h.par] || 340;
  if (!F) F = { fairway: [], water: [], bunker: [], green: [], tee: [], pin: { u: L, v: 0 } };
  return { r, h, L, F, ok };
}
function hfView(G, W, H) {   // 図の向き：対角線にそわせる
  const th = Math.atan2(H * .56, W * .84), len = Math.hypot(H * .56, W * .84), sc = len / Math.max(G.L, 60), x0 = W * .08, y0 = H * .84, c = Math.cos(th), s = Math.sin(th);
  return { W, H, sc, P: (u, v) => [x0 + (u * c + v * s) * sc, y0 - (u * s - v * c) * sc] };
}
function hfSvg(G, V, cls, inner) {
  const pth = R => 'M' + R.map(p => V.P(p.u, p.v).map(x => x.toFixed(1)).join(' ')).join('L') + 'Z', on = R => R.some(p => p.u > -40 && p.u < G.L + 45 && Math.abs(p.v) < 95), all = (k, c) => G.F[k].filter(on).map(R => `<path class="${c}" d="${pth(R)}"/>`).join(''), [px, py] = V.P(G.L, 0);
  let b = '';
  if (!G.ok) { const a = 16, u0 = h3(G) ? G.L - 30 : 45; b = `<path class="fwy" d="${pth([{ u: u0, v: -a }, { u: G.L - 24, v: -a }, { u: G.L - 12, v: 0 }, { u: G.L - 24, v: a }, { u: u0, v: a }])}"/>`; for (let d = 100; d < G.L - 30; d += 100) { const [x1, y1] = V.P(d, -a - 5), [x2, y2] = V.P(d, a + 5); b += `<line class="yl" x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}"/>`; } const R = Math.max(9, 14 * V.sc); b += `<circle class="grn" cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${R.toFixed(1)}"/>`; }
  const [tx, ty] = V.P(0, 0);
  return `<svg class="hf ${cls || ''}" viewBox="0 0 ${V.W} ${V.H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${b}${all('fairway', 'fwy')}${all('tee', 'fwy')}${all('water', 'wat')}${all('green', 'grn')}${all('bunker', 'bun')}<rect class="tee" x="${(tx - 5).toFixed(1)}" y="${(ty - 3).toFixed(1)}" width="10" height="6" rx="1.5"/>${inner || ''}<path class="pin" d="M${px.toFixed(1)} ${py.toFixed(1)}v-19l11 5-11 4.5"/></svg>`;
}
function h3(G) { return (G.h.par || 4) === 3; }
function hfArc(V, a, b, bend) { const [x0, y0] = V.P(a.u, a.v), [x1, y1] = V.P(b.u, b.v), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, k = Math.min(34, L * .22) * (bend || 1); return { d: `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${((x0 + x1) / 2 - dy / L * 0 + 0).toFixed(1)} ${((y0 + y1) / 2 - k).toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`, x0, y0, x1, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 - k }; }
function bez(A, t) { const m = 1 - t; return [m * m * A.x0 + 2 * m * t * A.cx + t * t * A.x1, m * m * A.y0 + 2 * m * t * A.cy + t * t * A.y1]; }

// ---- ホール攻略：キャディの番手で、落ち所が順に伸びる ----
function plShots(r, h, o) { const C = exGet(), L = [{ c: o.club, d: o.next ? o.rem - o.next : o.rem }]; let n = o.next, k = 0; while (n > 12 && k++ < 3) { const q = cdGet({ r, h, rem: n, lie: 'fw', tee: false, pos: null }); if (q.no) break; L.push({ c: q.club, d: q.next ? n - q.next : n }); n = q.next; } return L.map(x => { const cl = C.clubs[x.c]; return Object.assign(x, { lo: cl ? cl.lo : 0, hi: cl ? cl.hi : 0, full: cl && Math.abs(x.d - cl.med) < 12 }); }); }
function plFig(st, o) {
  const { r, h } = st; if (o.no || !st.tee) return ''; const G = hfOf(r, h, null), V = hfView(G, 360, 190), S = plShots(r, h, o); let u = 0, s = '';
  const mid = x => { if (!G.ok || !G.F.fairway.length || x > G.L - 25) return 0; let a = 1e9, b = -1e9; for (let v = -70; v <= 70; v += 3) if (G.F.fairway.some(R => inPoly(R, x, v))) { a = Math.min(a, v); b = Math.max(b, v); } return b > a ? (a + b) / 2 : 0; };
  let a = { u: 0, v: 0 }; S.forEach((x, i) => { const last = i === S.length - 1 && !o.next || u + x.d >= G.L - 14, e = last ? { u: G.L, v: 0 } : { u: Math.min(G.L, u + x.d), v: mid(u + x.d) };
    if (x.full && !last) { const p = [[u + x.lo, -13], [u + x.hi, -13], [u + x.hi, 13], [u + x.lo, 13]].map(([U, v]) => V.P(Math.min(U, G.L + 20), e.v + v).map(z => z.toFixed(1)).join(' ')); s += `<path class="bnd" style="--i:${i}" d="M${p.join('L')}Z"/>`; }
    const A = hfArc(V, a, e), [lx, ly] = bez(A, .5); s += `<path class="tr" style="--i:${i}" pathLength="1" d="${A.d}"/><circle class="ld" style="--i:${i}" cx="${A.x1.toFixed(1)}" cy="${A.y1.toFixed(1)}" r="5"/><text class="cl" style="--i:${i}" x="${lx.toFixed(1)}" y="${(ly - 7).toFixed(1)}" text-anchor="middle">${mvEsc(x.c)}</text>`; a = e; u = e.u; });
  return `<div class="hfw${FX.off ? '' : ' play'}">${hfSvg(G, V, 'plan', s)}${o.alts || ''}<div class="hfn">${G.ok ? `帯は、10打のうち6打が止まる所。${o.alts ? '＋は、上がるまでの目安（計算）の差' : ''}` : 'コースの形の記録がないので、まっすぐな図です'}</div></div>`;
}
const _cdSheet22 = cdSheet;
cdSheet = function (st) { const re = $('ui-ov') && $('ui-ov').classList.contains('show') && $('ui-ov').querySelector('.hfw'); _cdSheet22(st); try { const o0 = cdGet(st), L = (o0.list || []).filter(x => x.n >= 8 && x.med).slice(0, 4), o = Object.assign({}, o0, L.length > 1 ? { alts: `<div class="pls">${L.map(x => `<button class="${x.c === o0.club ? 'on' : ''}" onclick="plAlt('${x.c}')"><b>${mvEsc(x.c)}</b><small>${x.c === o0.club ? 'おすすめ' : x.e - o0.e < .05 ? 'ほぼ同じ' : '＋' + f1(x.e - o0.e) + '打'}</small></button>`).join('')}</div>` } : {}), f = plFig(st, o), t = document.querySelector('#ui-ov .cs-top'); if (f && t) { t.insertAdjacentHTML('afterend', f); if (re) t.nextSibling.classList.remove('play'); } } catch (e) { console.error(e); } };

function plAlt(c) { const st = CDS, o = cdGet(st), x = (o.list || []).find(q => q.c === c), w = document.querySelector('#ui-ov .hfw'); if (!x || !w) return; const n = Math.max(0, Math.round(o.rem - x.med)), t = document.createElement('div'); t.innerHTML = plFig(st, Object.assign({}, o, { club: c, next: x.near || n < 15 ? 0 : n })); const a = w.querySelector('.pls'); t.firstChild.querySelector('.hf').after(a); a.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.firstChild.textContent === c)); w.replaceWith(t.firstChild); }   // 番手を替えると、落ち所が伸び直す
// ---- 番手の散らばり図 ----
var DSP = { c: '', st: null };
function dspHtml() {
  const C = exGet(), L = Object.entries(C.clubs).filter(([c, o]) => o.n >= 5 && c !== 'PT').sort((a, b) => clubOrder(a[0]) - clubOrder(b[0])); if (!L.length) return '';
  if (!L.some(([c]) => c === DSP.c)) DSP.c = L[0][0];
  return `<div class="sec"><h2>番手の散らばり</h2><button class="tx" onclick="dspGo()">もう一度</button></div><div class="chips" id="dsp-c">${L.map(([c]) => `<button class="${c === DSP.c ? 'on' : ''}" onclick="DSP.c='${c}';dspDraw();dspGo()">${mvEsc(c)}</button>`).join('')}</div><div id="dsp"></div>`;
}
function dspDraw() {
  const box = $('dsp'); if (!box) return; const o = exGet().clubs[DSP.c]; document.querySelectorAll('#dsp-c button').forEach(b => b.classList.toggle('on', b.textContent === DSP.c)); if (!o) { box.innerHTML = ''; return; }
  const W = 360, H = 330, X = [92, 196, 300], bw = 96, P = o.out.filter(x => x.d > 0 && !x.t), top = Math.max(50, Math.ceil((Math.max(...P.map(x => x.d), o.hi) + 5) / 50) * 50), bot = 0, y = d => 300 - (d - bot) / (top - bot) * 258, col = { 左: 0, 真ん中: 1, 右: 2 }, T = o.dir.左 + o.dir.真ん中 + o.dir.右 || 1, step = top > 150 ? 50 : 25;
  const bin = {}; P.forEach(x => { const c = col[x.dir] === undefined ? 1 : col[x.dir], k = c + '|' + Math.round(y(x.d) / 8); const n = bin[k] = (bin[k] || 0) + 1, q = Math.ceil((n - 1) / 2) * ((n - 1) % 2 ? 1 : -1); x._x = X[c] + Math.max(-44, Math.min(44, q * 8.4)); x._y = Math.round(y(x.d) / 8) * 8; });
  const tr = [0, 1, 2].map(c => o.out.filter(x => x.t && (col[x.dir] === undefined ? 1 : col[x.dir]) === c).length);
  let s = ''; for (let d = step; d <= top; d += step) s += `<line x1="40" x2="350" y1="${y(d)}" y2="${y(d)}" class="gr"/><text x="34" y="${y(d) + 4}" class="yd" text-anchor="end">${d}</text>`;
  box.innerHTML = `<svg class="dsp" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mvEsc(DSP.c)}の散らばり。左${o.dir.左}、真ん中${o.dir.真ん中}、右${o.dir.右}。真ん中の値${o.med}ヤード">${X.map((x, i) => `<rect x="${x - bw / 2}" y="28" width="${bw}" height="276" rx="8" class="bn"/><text x="${x}" y="20" text-anchor="middle" class="bh">${['左', '真ん中', '右'][i]} ${Math.round(o.dir[['左', '真ん中', '右'][i]] / T * 100)}%</text>${tr[i] ? `<text x="${x}" y="45" text-anchor="middle" class="ob">OB・池 ${tr[i]}</text>` : ''}`).join('')}${s}<rect x="44" y="${y(o.hi)}" width="304" height="${Math.max(2, y(o.lo) - y(o.hi))}" class="rg"/><line x1="44" x2="348" y1="${y(o.med)}" y2="${y(o.med)}" class="md"/><g id="dsp-p">${P.map(x => `<circle cx="${x._x}" cy="${x._y}" r="3.9" class="${['D', 'E'].includes(x.q.s.eval) ? 'ng' : ''}"/>`).join('')}</g><circle cx="196" cy="318" r="5" class="tee"/></svg><div class="dsp-t"><b>${o.med}<small>Y</small></b><span>真ん中の値（線）。色の帯 ${o.lo}〜${o.hi}Yに、10打のうち6打。${o.n < 10 ? `<br>記録は${o.n}打と少ないので、参考まで。` : `記録は${o.n}打。`}</span></div><div class="ui-mini">白い点は、自分の評価がDかEの打。横の並びは、点が重ならないように並べただけで、角度ではありません。距離のないOBなどは数だけ出しています。</div>`;
}
function dspGo() {
  if (DSP.st) DSP.st(); const g = $('dsp-p'); if (!g || FX.off) return; const L = [...g.children].map((e, i) => ({ e, x: +e.getAttribute('cx'), y: +e.getAttribute('cy') })), n = L.length, D0 = 420, gap = Math.min(70, 1300 / n), all = D0 + gap * (n - 1);
  L.sort((a, b) => b.y - a.y); L.forEach(p => { p.e.style.opacity = 0; });
  DSP.st = fxTween(all, t => { const ms = t * all; L.forEach((p, i) => { const k = Math.max(0, Math.min(1, (ms - i * gap) / D0)); if (k <= 0) return; const e = 1 - Math.pow(1 - k, 2); p.e.style.opacity = 1; p.e.setAttribute('cx', near2(196, p.x, e)); p.e.setAttribute('cy', near2(318, p.y, e)); p.e.setAttribute('r', 3.9 + Math.sin(k * Math.PI) * 2.4); }); });
}

// ---- 練習：1球ごとの動き。扇の縁に、区画ごとの球の数が点で残る ----
const FAN = { cx: 180, cy: 172, R: 160, A: 25.5 };
function fanPt(a, r) { return [FAN.cx + r * Math.sin(a * Math.PI / 180), FAN.cy - r * Math.cos(a * Math.PI / 180) * .92]; }
function fanDots(b) {
  const n = {}; let s = ''; b.shots.forEach((x, i) => { if (typeof x.dir !== 'number') return; const k = n[x.dir] = (n[x.dir] || 0) + 1, row = Math.floor((k - 1) / 8), q = (k - 1) % 8, off = Math.ceil(q / 2) * (q % 2 ? 1 : -1); if (row > 1) return; const [px, py] = fanPt(x.dir * FAN.A + off * 2.9, FAN.R + 7 + row * 8); s += `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.1" class="fd${b.kind === 'S' ? (x.res === 'ちょうど' ? '' : ' o') : x.hit === '芯' ? '' : ' o'}${i === b.shots.length - 1 ? ' nw' : ''}"/>`; }); return s;
}
const BEND = { 'フック': -15, 'ドロー': -7, 'ストレート': 0, 'フェード': 7, 'スライス': 15 };
function prFly(s, kind) {   // 押せない層で動かす。次の球を押せば、途中でも消える
  if (FX.off || typeof s.dir !== 'number') return; const f = $('pr-fan') && $('pr-fan').querySelector('svg'); if (!f) return;
  const a = s.dir * FAN.A, r = s.res === '短い' ? 92 : s.res === '長い' ? 166 : ['ダフリ', 'トップ', 'シャンク'].includes(s.hit) ? 104 : 150, [x0, y0] = [FAN.cx, FAN.cy], [cx, cy] = fanPt(a, r * .62), [x1, y1] = fanPt(a + (BEND[s.shape] || 0) * .8, r), N = 'http://www.w3.org/2000/svg', g = document.createElementNS(N, 'g'); g.setAttribute('class', 'fly');
  g.innerHTML = `<path d="M${x0} ${y0}Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}" pathLength="1"/><circle r="6" cx="${x0}" cy="${y0}"/>`; f.appendChild(g); const p = g.firstChild, c = g.lastChild, L = p.getTotalLength();
  fxTween(430, t => { const e = 1 - Math.pow(1 - t, 2.2), q = p.getPointAtLength(L * e); p.style.strokeDashoffset = 1 - e; c.setAttribute('cx', q.x); c.setAttribute('cy', q.y); c.setAttribute('r', 6 + Math.sin(t * Math.PI) * 4); if (t > .75) g.style.opacity = (1 - t) * 4; }, () => g.remove());
}

// ---- 遊び ----
const MIX_Y = [30, 40, 50, 60, 70, 80, 90];
function mixRate() { const o = {}; MIX_Y.forEach(y => { o[y] = { n: 0, k: 0 }; }); PR.sessions.forEach(s => s.blocks.forEach(b => { if (b.kind === 'S' && b.game !== 'course') b.shots.forEach(x => { const q = o[x.yd || b.yd]; if (q && x.res) { q.n++; if (x.res === 'ちょうど') q.k++; } }); })); return o; }
function mixSeq(b, n) {   // 直前の3球と同じ距離は出さない。これまで合わなかった距離ほど、少し多く出す
  b.seq = b.seq || []; if (b.seq.length >= n) return b.seq; const R = mixRate();
  while (b.seq.length < n) { const used = b.seq.slice(-3), P = MIX_Y.filter(y => !used.includes(y)), w = P.map(y => .5 + 1.5 * (1 - (R[y].k + 1) / (R[y].n + 2))); let u = Math.random() * w.reduce((a, v) => a + v, 0), i = 0; while (i < P.length - 1 && (u -= w[i]) > 0) i++; b.seq.push(P[i]); } return b.seq;
}
function mixGrid() { const R = mixRate(); if (!MIX_Y.some(y => R[y].n >= 3)) return ''; return `<div class="ctit">これまで「ちょうど」だった割合</div><div class="mg">${MIX_Y.map(y => { const q = R[y], p = q.n >= 3 ? Math.round(q.k / q.n * 100) : null; return `<div><i>${p === null ? '' : `<u style="height:${Math.max(4, p)}%"></u>`}</i><b>${p === null ? '−' : p + '<small>%</small>'}</b><small>${y}Y</small></div>`; }).join('')}</div>`; }
function mixRes(b) { return `<div class="mr">${b.shots.map(s => `<span class="${mixPt(s) === 2 ? 'a' : mixPt(s) === 1 ? 'b' : ''}"><b>${s.yd}</b>${s.res}</span>`).join('')}</div>`; }
function mixClub(y) { const b = D.settings.clubs || []; return y >= 80 && b.includes('52°') ? '52°' : prClub('56°'); }
function mixBlock(n, why) { return { club: prClub('56°'), kind: 'S', theme: '毎球ちがう距離', tpl: 'mix', n, yd: 0, g: 'just', p: .6, why: why || '', game: 'mix', shots: [] }; }
const mixPt = s => (s.res === 'ちょうど' ? 1 : 0) + (Math.abs(s.dir) <= 1 ? 1 : 0);
PR_GOAL.mix = ['点', b => b.shots.reduce((a, s) => a + mixPt(s), 0)]; PR_GOAL.in3 = ['真ん中かやや', b => b.shots.filter(s => Math.abs(s.dir) <= 1).length];
const m3Miss = b => b.shots.filter(s => Math.abs(s.dir) > 1).length, m3In = b => b.shots.length - m3Miss(b);
function m3Run(b) { let m = 0, c = 0; b.shots.forEach(s => { if (Math.abs(s.dir) <= 1) { c++; m = Math.max(m, c); } else c = 0; }); return m; }
function gmBest(k, club) { let b = null; PR.sessions.forEach(s => s.blocks.forEach(x => { if (x.game !== k || !x.shots.length) return; if (k === 'mix' && x.shots.length < 10) return; if (k === 'miss3' && (club && x.club !== club || m3Miss(x) < 3)) return; const v = k === 'mix' ? Math.round(PR_GOAL.mix[1](x) / x.shots.length * 10) : m3In(x); if (!b || v > b.v) b = { v, at: s.at }; })); return b; }
function gmTiles() {
  const m = gmBest('mix'), t = gmBest('miss3'), G = PR.sessions.filter(s => s.game && s.game.k === 'course'), g = G[G.length - 1];
  return `<div class="sec"><h2>遊びで試す</h2></div><div class="gm">
  <button onclick="gmMix()"><svg viewBox="0 0 64 44" aria-hidden="true"><path d="M6 38h52"/><path d="M8 38C16 14 24 14 28 38M8 38C22 2 38 2 46 38" class="d"/><circle cx="28" cy="38" r="3"/><circle cx="46" cy="38" r="3"/></svg><b>ちがう距離を10球</b><small>30〜90ヤードから毎球</small><em>${m ? '最高 ' + m.v + '点' : 'まだ'}</em></button>
  <button onclick="gmM3()"><svg viewBox="0 0 64 44" aria-hidden="true"><path d="M32 40 14 8M32 40 50 8" /><path d="M20 20c8-5 16-5 24 0" class="d"/><circle cx="32" cy="15" r="3"/><circle cx="26" cy="24" r="3"/><circle cx="36" cy="26" r="3"/></svg><b>3回外したら終わり</b><small>方向だけ。何球残るか</small><em>${t ? '最高 ' + t.v + '球' : 'まだ'}</em></button>
  <button onclick="crNew()"><svg viewBox="0 0 64 44" aria-hidden="true"><path d="M8 38C20 34 22 22 34 20S50 14 54 8"/><path d="M54 8V-0" /><path d="M54 14V3l8 3.5-8 3.5" class="d"/><circle cx="8" cy="38" r="3"/><circle cx="34" cy="20" r="3"/></svg><b>コースを回る</b><small>打席で3・6・9ホール</small><em>${g ? '前回 ' + sg(g.game.score - g.game.par) : 'まだ'}</em></button></div>`;
}
function gmStart(blocks, extra) {
  if (PR.cur && prCount(PR.cur.s) && !confirm('途中の練習は、ここまでの記録として残して、新しく始めます。よろしいですか？')) return false;
  if (PR.cur && prCount(PR.cur.s)) { if (!prCommit()) return false; }
  const t = new Date().toISOString(); PR.cur = { s: Object.assign({ id: 'p-' + t.replace(/\D/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6), at: t, end: '', src: 'app', memo: '', next: '', blocks }, extra || {}), i: 0 };
  blocks.forEach(b => { if (b.game === 'mix') mixSeq(b, b.n); });
  if (!prDraft()) { PR.cur = null; gToast('始められませんでした。上の知らせを見てください'); return false; }
  PR.sel = {}; PR.hold = false; return true;
}
function gmMix() { const b = gmBest('mix'); uiSheet(`<h3>ちがう距離を10球</h3><div class="pdesc">30〜90ヤードの中から、毎球ちがう距離が出ます。80ヤードからは52°です。</div><div class="pt2"><div><b>1点</b><span>距離が「ちょうど」</span></div><div><b>1点</b><span>方向が真ん中か、やや</span></div></div><div class="ui-mini">20点満点。${b ? `これまでの最高は${b.v}点（${prDay(b.at)}）。` : ''}距離は、自分の目で見て決めます。測った飛距離ではありません。${mixGrid() ? '合わなかった距離ほど、少し多く出ます。' : ''}</div>${mixGrid()}<button class="btn btn-o" onclick="uiClose();if(gmStart([mixBlock(10)]))go('s-pr-run')">始める</button>`); }
function gmM3() { const cl = (D.settings.clubs || []).filter(c => c !== 'PT'); uiSheet(`<h3>3回外したら終わり</h3><div class="pdesc">1球に押すのは方向だけ。真ん中か、やや左右なら残ります。左右の端に3回出たら終わりです。</div><div class="ctit">番手</div><div class="tgrp" id="m3-c">${cl.map((c, i) => `<div class="tp${(cl.includes('DR') ? c === 'DR' : !i) ? ' on' : ''}" data-v="${stEsc(c)}" onclick="pick(this);m3B()">${c}</div>`).join('')}</div><div class="ui-mini" id="m3-b"></div><button class="btn btn-o" onclick="m3Go()">始める</button>`); m3B(); }
function m3B() { const e = $('m3-c').querySelector('.on'), b = e && gmBest('miss3', e.dataset.v); $('m3-b').textContent = b ? `${e.dataset.v}の最高は${b.v}球（${prDay(b.at)}）` : 'この番手では、まだ記録がありません。'; }
function m3Go() { const c = $('m3-c').querySelector('.on').dataset.v; uiClose(); if (gmStart([{ club: c, kind: prKind(c), theme: '3回外したら終わり', tpl: 'miss3', n: 50, yd: 0, g: 'dir0', p: .6, why: '', game: 'miss3', shots: [] }])) go('s-pr-run'); }
function m3End() {
  const b = PR.cur.s.blocks[PR.cur.i], v = m3In(b), B = gmBest('miss3', b.club), up = !B || v > B.v;
  uiSheet(`<h3>3回外しました</h3><div class="big-r"><b>${v}<small>球</small></b><span>残った球<br>続いたのは最大${m3Run(b)}球${B ? `<br>${up ? '最高を更新（これまで' + B.v + '球）' : 'これまでの最高 ' + B.v + '球'}` : ''}</span></div><button class="btn btn-o" onclick="m3Again()">もう一度</button><button class="btn btn-g" style="margin-top:8px" onclick="uiClose();prFinish()">終わって振り返る</button><button class="btn btn-g" style="margin-top:8px" onclick="uiClose();prUndo()">最後の1球を取り消す</button>`);
}
function m3Again() { const c = PR.cur, b = c.s.blocks[c.i], n = JSON.parse(JSON.stringify(Object.assign({}, b, { shots: [] }))); c.s.blocks.splice(c.i + 1, 0, n); c.i++; if (!prDraft()) { c.s.blocks.splice(c.i, 1); c.i--; return; } PR.sel = {}; uiClose(); prRun(); }

// ---- 打席でコースを回る ----
// 仮の飛距離：芯＝しっかり当たったときの値、少しズレ＝真ん中の値、ダフリ・トップ＝短い方の値（本人のその番手の記録）。
const CRV = { v: null, st: null, sel: {} };
function crClub(c) { const o = exGet().clubs[c]; if (!o || !o.med) return { hi: 120, md: 100, lo: 60, n: 0 }; if (o && o.med && clubCls(c) === 'S') { const v = o.out.filter(x => !x.t && x.d > 0).map(x => x.d).sort((a, b) => a - b), t = v[Math.min(v.length - 1, Math.floor(v.length * .96))]; return { hi: t, md: t * .85, lo: t * .5, n: o.n }; }   // ウェッジは寄せの短い打が多いので、いちばん届いた辺りを上限にして、残りに合わせて打つ
  return { hi: Math.max(o.good, o.med), md: o.med, lo: o.lo, n: o.n }; }
function crBag() { return (D.settings.clubs || []).filter(c => c !== 'PT' && crClub(c).n >= 5); }
function crNew() {
  const used = {}; D.rounds.forEach(r => { const k = cidOf(r); if (k) used[k] = Math.max(used[k] || 0, Date.parse(ymd(r).replace(/\//g, '-')) || 1); });
  const CS = FUKUOKA.filter(c => c.courses && c.courses.length && c.courses[0].holes.some(h => h.dist)).sort((a, b) => (SH.list.some(x => x.courseId === b.id) - SH.list.some(x => x.courseId === a.id)) || (used[b.id] || 0) - (used[a.id] || 0)).slice(0, 12);
  if (crBag().length < 3) { uiSheet('<h3>打席でコースを回る</h3><div class="pdesc">番手ごとの記録が、まだ足りません。1打ごとに記録したラウンドが増えると遊べます。</div><button class="btn btn-p" onclick="uiClose()">閉じる</button>'); return; }
  CRV.c = CRV.c && CS.some(c => c.id === CRV.c) ? CRV.c : CS[0].id; const c = CS.find(x => x.id === CRV.c); CRV.k = Math.min(CRV.k || 0, c.courses.length - 1); CRV.n = CRV.n || 3; CRV.f = CRV.f || 0;
  uiSheet(`<h3>打席でコースを回る</h3><div class="ctit">コース</div><select onchange="CRV.c=this.value;CRV.k=0;CRV.f=0;crNew()">${CS.map(x => `<option value="${x.id}"${x.id === c.id ? ' selected' : ''}>${x.name}${SH.list.some(s => s.courseId === x.id) ? '（図あり）' : ''}</option>`).join('')}</select>
  ${c.courses.length > 1 ? `<div class="tgrp">${c.courses.map((q, i) => `<div class="tp${i === CRV.k ? ' on' : ''}" onclick="CRV.k=${i};crNew()">${q.name}</div>`).join('')}</div>` : ''}
  <div class="ctit">ホール</div><div class="tgrp">${[[3, 0, '1〜3番'], [3, 3, '4〜6番'], [3, 6, '7〜9番'], [6, 0, '前の6ホール'], [9, 0, '9ホール']].map(([n, f, t]) => `<div class="tp${CRV.n === n && CRV.f === f ? ' on' : ''}" onclick="CRV.n=${n};CRV.f=${f};crNew()">${t}</div>`).join('')}</div>
  <div class="ui-mini">3ホールで、およそ9〜12球。<br>飛んだ距離は、当たりに合わせて、これまでの自分の番手の記録から決める「仮の飛距離」です。飛距離の記録には入りません。押した方向と当たりは、練習の記録に入ります。<br>グリーンに乗ったら2パット、30ヤード以内なら3打で上がり、と決めています。池やOBも、遊びのための簡単な決まりです。</div><button class="btn btn-o" onclick="crStart()">始める</button>`);
}
function crStart() {
  const c = FUKUOKA.find(x => x.id === CRV.c), q = c.courses[CRV.k], H = q.holes.slice(CRV.f, CRV.f + CRV.n).filter(h => h.dist); if (!H.length) { gToast('このコースは、ホールの距離がまだありません'); return; } uiClose();
  if (gmStart([], { game: { k: 'course', cid: c.id, name: c.name, lab: q.name, par: H.reduce((a, h) => a + h.par, 0), score: 0, done: 0, holes: H.map(h => ({ num: h.num, par: h.par, dist: h.dist, shots: [], score: 0 })) } })) go('s-cr');
}
function crRd() { const g = PR.cur.s.game; return { course: g.name, courseId: g.cid, date: '', time: 'game', holes: g.holes.map((h, i) => ({ num: i + 1, origNum: h.num, courseLabel: g.lab, par: h.par, dist: h.dist, shots: [], result: null })) }; }
function crState() {   // 今のホールの、球の位置と打数を、押した内容から計算し直す
  const g = PR.cur.s.game, i = g.done, x = g.holes[i]; if (!x) return null; const R = CRV.R && CRV.Rid === PR.cur.s.id ? CRV.R : (CRV.Rid = PR.cur.s.id, CRV.R = crRd()), h = R.holes[i], G = hfOf(R, h, null); let p = { u: 0, v: 0 }, n = 0, lie = 'tee', end = null; if (x.shots.length) { const L = x.shots[x.shots.length - 1]; p = { u: L.to[0], v: L.to[1] }; lie = L.lie; end = L.end || null; n = x.shots.reduce((a, s) => a + 1 + (s.pen || 0), 0); }
  const rem = Math.max(0, Math.round(Math.hypot(G.L - p.u, p.v))); return { g, i, x, R, h, G, p, n, lie, end, rem };
}
function crPick(s) {   // すすめる番手。キャディと同じ計算。仮の遊びなので競技の決まりには関わらない
  const bag = crBag(); if (CRV.sel.club && bag.includes(CRV.sel.club)) return CRV.sel.club; const o = cdGet({ r: s.R, h: s.h, rem: s.rem, lie: s.lie === 'tee' ? 'tee' : s.lie, tee: s.lie === 'tee', pos: null }); if (!o.no && bag.includes(o.club)) return o.club;
  if (!bag.length) return prClub('7I'); return bag.map(c => ({ c, k: crClub(c) })).filter(x => x.c !== 'DR' || s.lie === 'tee').sort((a, b) => Math.abs(a.k.hi - s.rem) - Math.abs(b.k.hi - s.rem))[0].c;
}
const CR_HIT = ['芯', '少しズレ', 'ダフリ', 'トップ'];
function crRun() {
  if (!PR.cur || !PR.cur.s.game) { go('s-practice'); return; } const s = crState(); if (!s) { crEnd(); return; }
  const c = crPick(s), S = clubCls(c) === 'S', k = crClub(c), q = CRV.sel, sc = s.g.score, pr = s.g.holes.slice(0, s.g.done).reduce((a, h) => a + h.par, 0); CRV.club = c;
  $('cr-ttl').innerHTML = `<b>${s.x.num}番</b><span>PAR${s.x.par}　${s.x.dist}Y</span>`; $('cr-sc').innerHTML = `<small>${s.g.done ? 'ここまで' : `${s.g.holes.length}ホール`}</small><b>${s.g.done ? sg(sc - pr) : ''}</b>`;
  $('cr-inf').innerHTML = `<div><small>残り</small><b>${s.rem}<i>Y</i></b></div><button onclick="crClubs()"><b>${mvEsc(c)}</b><small>${S ? '残りに合わせて打つ' : `芯で${k.hi}Y　${k.n}打から`}</small></button>`;
  $('cr-fan').innerHTML = prFan(q.dir); $('cr-in').innerHTML = `<div class="pc c4">${S ? PR_RES.map(v => `<button class="${q.res === v ? 'on' : ''}" onclick="crSel('res','${v}')">${v}</button>`).join('') : CR_HIT.map(v => `<button class="${q.hit === v ? 'on' : ''}" onclick="crSel('hit','${v}')">${v}</button>`).join('')}</div>`; $('cr-in').firstChild.className = 'pc ' + (S ? 'c3' : 'c4');
  const mb = $('cr-map'), V = CRV.V = hfView(s.G, Math.max(280, mb.clientWidth), Math.max(130, mb.clientHeight));   // 下の枠が決まってから、残りの高さに図を合わせる
  let tr = ''; let a = { u: 0, v: 0 }; s.x.shots.forEach(z => { const b = { u: z.to[0], v: z.to[1] }, A = hfArc(V, a, b); tr += `<path class="tr" d="${A.d}"/><circle class="ld" cx="${A.x1.toFixed(1)}" cy="${A.y1.toFixed(1)}" r="4"/>`; a = b; }); const [bx, by] = V.P(s.p.u, s.p.v);
  $('cr-map').innerHTML = hfSvg(s.G, V, 'game', tr + `<circle class="bl" id="cr-ball" cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="7"/>`) + `<div class="cr-n">${s.n + 1}打目${s.lie === 'bunker' ? '　バンカー' : s.lie === 'rough' ? '　ラフ' : s.lie === 'tree' ? '　林' : ''}</div>${s.G.ok ? '' : '<div class="cr-z">まっすぐな図（形の記録なし）</div>'}`;
  if (s.end) { $('cr-in').innerHTML = '<button class="btn btn-o" onclick="crNext()">' + (s.i === s.g.holes.length - 1 ? '結果を見る' : '次のホールへ') + '</button>'; $('cr-inf').querySelector('button').disabled = true; }
  $('cr-un').disabled = !s.x.shots.length && !s.g.done;
}
function crClubs() { const s = crState(), bag = crBag().filter(c => c !== 'DR' || s.lie === 'tee'); uiSheet(`<h3>番手を選ぶ</h3><div class="tgrp">${bag.map(c => { const k = crClub(c); return `<div class="tp${c === CRV.club ? ' on' : ''}" onclick="CRV.sel={club:'${c}',dir:CRV.sel.dir};uiClose();crRun()">${mvEsc(c)}　${k.hi}Y${clubCls(c) === 'S' ? 'まで' : ''}</div>`; }).join('')}</div><div class="ui-mini">残り${s.rem}Y。数字は、しっかり当たったときの、これまでの真ん中の値。ウェッジは、これまでに届いた所まで。</div>`); }
function crSel(k, v) {
  if (CRV.busy || !PR.cur) return; if ((crState() || {}).end) { crSync(); return; } const q = CRV.sel; if (q[k] === v) delete q[k]; else q[k] = v; const S = clubCls(CRV.club) === 'S', ok = q.dir !== undefined && (S ? q.res : q.hit); crRun(); if (ok) crShot();
}
function crLie(G, u, v, zone) {
  const F = G.F, on = A => A.some(R => inPoly(R, u, v)); if (G.ok) { if (on(F.green)) return 'green'; if (on(F.water)) return 'water'; if (on(F.bunker)) return 'bunker'; if (on(F.fairway)) return 'fw'; return Math.abs(zone) === 2 ? 'tree' : 'rough'; }
  if (Math.hypot(G.L - u, v) <= 11) return 'green'; return Math.abs(zone) === 0 ? 'fw' : Math.abs(zone) === 1 ? 'rough' : 'tree';
}
function crShot() {
  const s = crState(), q = CRV.sel, c = CRV.club, k = crClub(c), S = clubCls(c) === 'S'; if (!s || s.end) return; let d;
  if (S) { const want = Math.min(s.rem, k.hi); d = want * (q.res === '短い' ? .78 : q.res === '長い' ? 1.2 : 1); } else { const w = q.hit === '芯' ? k.hi : q.hit === '少しズレ' ? k.md : Math.min(k.lo, k.md * .7), f = s.rem < k.hi ? s.rem / k.hi : 1; d = w * f; if (s.lie === 'tree') d = Math.min(d, 90); else if (s.lie === 'bunker') d *= .8; else if (s.lie === 'rough') d *= .93; }
  // 狙い：ティーショットは落ち所のフェアウェイの真ん中、ほかはピン
  let aim = Math.atan2(-s.p.v, s.G.L - s.p.u); if (s.G.ok && s.G.F.fairway.length && d < s.rem - 40) { let a = 1e9, b = -1e9; const U = s.p.u + Math.min(d, s.rem); for (let v = -80; v <= 80; v += 3) if (s.G.F.fairway.some(R => inPoly(R, U, v))) { a = Math.min(a, v); b = Math.max(b, v); } if (b > a) aim = Math.atan2((a + b) / 2 - s.p.v, U - s.p.u); }
  const deg = [-15, -7.5, 0, 7.5, 15][q.dir + 2] * (s.rem < 110 ? .75 : 1), th = aim + deg * Math.PI / 180, to = { u: s.p.u + d * Math.cos(th), v: s.p.v + d * Math.sin(th) }, P = PLAN.holes[hk(s.R, s.h)] || {}, fl = P.f || []; let lie = crLie(s.G, to.u, to.v, q.dir), pen = 0, end = '', msg = '';
  const z = { c, dir: q.dir, d: Math.round(d) }; if (S) z.res = q.res; else z.hit = q.hit;
  if (s.lie === 'tee' && s.x.par > 3 && (q.dir === 2 && fl.includes('右OB') || q.dir === -2 && fl.includes('左OB'))) { const f4 = front4(s.R, s.h) !== 0, m = crClub('DR') || k; if (f4) { pen = 2; to.u = Math.min(m.md, s.G.L - 60); to.v = 0; lie = 'fw'; msg = 'OB。前4から'; } else { pen = 1; to.u = 0; to.v = 0; lie = 'tee'; msg = 'OB。打ち直し'; } z.ob = 1; }
  else if (lie === 'water') { pen = 1; const b = Math.max(0, d - 18); to.u = s.p.u + b * Math.cos(th); to.v = s.p.v + b * Math.sin(th); lie = 'rough'; msg = '池。1打罰'; }
  const rem = Math.hypot(s.G.L - to.u, to.v); if (lie === 'green') { end = 'on'; msg = 'グリーンに乗った。2パット'; } else if (!pen && rem <= 30) { end = 'near'; msg = `残り${Math.round(rem)}Y。3打で上がり`; } else if (s.n + 1 + pen >= s.x.par * 3) { end = 'max'; msg = '打数が多いので、ここまで'; }
  Object.assign(z, { from: [Math.round(s.p.u), Math.round(s.p.v)], to: [Math.round(to.u), Math.round(to.v)], lie: lie === 'green' ? 'fw' : lie }); if (pen) z.pen = pen; if (end) z.end = end; z.t = new Date().toISOString();
  s.x.shots.push(z); const B = PR.cur.s.blocks; let b = B.find(x => x.club === c); const nb = !b; if (nb) { b = { club: c, kind: prKind(c), theme: 'コースを回る', tpl: 'course', n: 0, yd: 0, g: S ? 'just' : 'clean', p: S ? .5 : .6, why: '', game: 'course', shots: [] }; B.push(b); }
  const rec = { t: z.t, dir: q.dir }; if (S) { rec.res = q.res; rec.yd = s.rem; } else rec.hit = q.hit; b.shots.push(rec); b.n = b.shots.length;
  if (end) { s.x.score = s.n + 1 + pen + (end === 'on' ? 2 : end === 'near' ? 3 : 2); s.g.score += s.x.score; }
  if (!prDraft()) { s.x.shots.pop(); b.shots.pop(); if (nb) B.pop(); if (end) { s.g.score -= s.x.score; s.x.score = 0; } CRV.sel = { club: q.club }; crRun(); gToast('保存できませんでした。もう一度押してください'); return; }
  // 記録は済んでいる。ここからは動きだけ
  crKill(); CRV.busy = true; CRV.sel = {}; const A = hfArc(CRV.V, s.p, { u: s.p.u + d * Math.cos(th), v: s.p.v + d * Math.sin(th) }), ball = $('cr-ball'), id = PR.cur.s.id;
  const fin = () => { CRV.busy = false; if (!PR.cur || PR.cur.s.id !== id || !document.querySelector('#s-cr.active')) return; crRun(); if (msg && !end) crMsg(msg); if (end) crHole(s, msg); };
  if (!ball || FX.off) { fin(); return; } const svg = ball.parentNode, p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', A.d); p.setAttribute('pathLength', '1'); p.setAttribute('class', 'tr fly'); svg.insertBefore(p, ball);
  CRV.st = fxTween(Math.max(420, Math.min(850, d * 3.4)), t => { const e = 1 - Math.pow(1 - t, 1.7), [x, y] = bez(A, e); ball.setAttribute('cx', x); ball.setAttribute('cy', y); ball.setAttribute('r', 7 + Math.sin(t * Math.PI) * 5); p.style.strokeDashoffset = 1 - e; }, fin);
}
function crKill() { if (CRV.st) CRV.st(); CRV.st = null; const w = CRV.busy; CRV.busy = false; return w; }   // 動きを途中で止める。記録は済んでいるので、描き直すだけでよい
document.addEventListener('visibilitychange', () => { if (!document.querySelector('#s-cr.active') || !PR.cur) return; if (document.hidden) { CRV.back = crKill(); } else if (CRV.back) { CRV.back = false; crSync(); } });
function crMsg(t) { const m = $('cr-map'), e = document.createElement('div'); e.className = 'cr-m'; e.textContent = t; m.appendChild(e); }
function crPast(num) { const g = PR.cur.s.game, R = crRd(), i = g.holes.findIndex(h => h.num === num), H = cdHist(R, R.holes[i]); return H; }
function crHole(s, msg) {
  const x = s.x, d = x.score - x.par, H = crPast(x.num), last = s.i === s.g.holes.length - 1;
  uiSheet(`<h3>${x.num}番　${SCN(d)}</h3><div class="big-r"><b>${x.score}<small>打</small></b><span>${msg}${H.length ? `<br>本物のこのホールは ${H.slice(0, 4).map(h => h.s).join('、')}` : ''}</span></div><button class="btn btn-o" onclick="crNext()">${last ? '結果を見る' : '次のホールへ'}</button><button class="btn btn-g" style="margin-top:8px" onclick="uiClose();crUndo()">最後の1球を取り消す</button>`);
}
function crNext() { const g = PR.cur && PR.cur.s.game; if (!g) return; const x = g.holes[g.done]; if (x && x.score) { g.done++; if (!prDraft()) { g.done--; return; } } uiClose(); CRV.sel = {}; crRun(); }
function crUndo() {
  if (CRV.busy || !PR.cur || !PR.cur.s.game) return; const g = PR.cur.s.game, bk = JSON.stringify(PR.cur); if (g.done >= g.holes.length || !g.holes[g.done].shots.length) { if (!g.done) return; g.done--; } const x = g.holes[g.done], z = x.shots.pop(); if (!z) return; if (x.score) { g.score -= x.score; x.score = 0; }
  const b = PR.cur.s.blocks.find(q => q.club === z.c); if (b) { b.shots.pop(); b.n = b.shots.length; if (!b.n) PR.cur.s.blocks.splice(PR.cur.s.blocks.indexOf(b), 1); }
  if (!prDraft()) { PR.cur = JSON.parse(bk); return; } CRV.sel = { club: z.c }; crRun(); gToast('直前の1球を取り消しました');
}
const CR_END = { on: 'グリーンに乗った。2パット', near: '30Y以内。3打で上がり', max: '打数が多いので、ここまで' };
function crSync() { if (!PR.cur || !PR.cur.s.game) return; crRun(); const s = PR.cur && crState(); if (s && s.end) crHole(s, CR_END[s.end]); }   // 開き直したとき・裏から戻ったとき・紙を閉じたとき
function crPause() { if (!PR.cur) return; if (crKill()) crRun(); const n = prCount(PR.cur.s); uiSheet(`<h3>${n}球を記録しています</h3><div class="pdesc">ここまでの記録は残っています。閉じても、練習の画面から続けられます。</div><button class="btn btn-p" onclick="uiClose();crStop()">ここで終わる</button><button class="btn btn-g" style="margin-top:8px" onclick="uiClose();go('s-practice')">いったん離れる</button><button class="btn btn-g" style="margin-top:8px" onclick="uiClose();crSync()">続ける</button>`); }
function crStop() { if (!PR.cur || !PR.cur.s.game) return; if (!prCount(PR.cur.s)) { PR.cur = null; prDraft(); go('s-practice'); return; } crEnd(); }
function crFix(g) { const F = g.holes.filter(h => h.score); g.par = F.reduce((a, h) => a + h.par, 0); g.score = F.reduce((a, h) => a + h.score, 0); g.fin = F.length === g.holes.length ? 1 : 0; }   // 途中で終えても、終わったホールだけで数える
function crCard(g) { return `<div class="crc">${g.holes.map((h, i) => `<div style="--i:${i}"><small>${h.num}</small><i>${h.par}</i><b class="${h.score && h.score <= h.par ? 'ok' : ''}">${h.score || '−'}</b></div>`).join('')}</div>`; }
function crEnd() {
  if (!PR.cur || !PR.cur.s.game) return;   // 2回呼ばれても、保存は1回だけ（1回目で PR.cur が空になる。保存に失敗したときは残るので、もう一度できる）
  const s = PR.cur.s, g = s.game, D0 = g.holes.filter(h => h.score), par = D0.reduce((a, h) => a + h.par, 0); if (!D0.length) { if (!prCommit()) return; go('s-practice'); gToast('練習を保存しました'); return; }
  crFix(g); const R = crRd(), real = D0.map(h => { const H = cdHist(R, R.holes[g.holes.indexOf(h)]); return H.length ? H[0].s : 0; }), okR = real.every(Boolean) ? real.reduce((a, b) => a + b, 0) : 0; if (!prCommit()) return; bkSnap('練習の終わり'); PRM = null;
  go('s-practice'); uiSheet(`<h3>${mvEsc(g.lab)}　${D0.length}ホール</h3><div class="big-r"><b data-cu="${g.score}">${g.score}<small>打</small></b><span>遊びのスコア　PAR${par}に${sg(g.score - par)}${okR ? `<br>本物の前回は、同じホールで${okR}打` : ''}</span></div>${crCard(g)}<div class="ui-mini">遊びのスコアと仮の飛距離は、ラウンドの記録にも番手の実力にも入りません。押した${prCount(s)}球の方向と当たりは、練習の記録に入りました。</div><button class="btn btn-p" onclick="uiClose()">閉じる</button>`); $('ui-ov').querySelectorAll('[data-cu]').forEach(e => { const m = e.querySelector('small'); fxTween(700, t => { e.firstChild.nodeValue = Math.round(g.score * fxEase(t)); }); });
}
function crBind() { const f = $('cr-fan'); let P = null; f.addEventListener('pointerdown', e => { const z = e.target.closest('.fz'); P = z ? { v: +z.dataset.v, x: e.clientX, y: e.clientY } : null; }); f.addEventListener('pointermove', e => { if (P && Math.hypot(e.clientX - P.x, e.clientY - P.y) > 10) P = null; }); f.addEventListener('pointercancel', () => { P = null; }); f.addEventListener('pointerup', () => { if (P) { const v = P.v; P = null; crSel('dir', v); } }); }

// ---- 練習の12週（週ごと。毎日の連続は数えない） ----
function wkHtml() {
  const mon = t => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getTime(); }, now = mon(Date.now()), W = Array.from({ length: 12 }, (_, i) => { const d = new Date(now); d.setDate(d.getDate() - (11 - i) * 7); return { t: d.getTime(), b: 0, r: 0 }; }), at = t => W.find(w => w.t === mon(t));
  PR.sessions.forEach(s => { const w = at(Date.parse(s.at)); if (w) w.b += prCount(s); }); (D.rounds || []).forEach(r => { if (!r || !r.holes.some(h => h.result)) return; const t = Date.parse(ymd(r).replace(/\//g, '-') + 'T12:00:00'), w = !isNaN(t) && at(t); if (w) w.r++; }); if (!W.some(w => w.b || w.r)) return '';
  const mx = Math.max(100, ...W.map(w => w.b)), act = W.filter(w => w.b || w.r).length; let pm = -1;
  return `<div class="sec"><h2>この12週</h2><span class="sec-n">ゴルフをした週 <b>${act}</b></span></div><div class="wk" data-fx="bars">${W.map((w, i) => { const d = new Date(w.t), m = d.getMonth(), lb = m !== pm ? (pm = m, m + 1 + '月') : ''; return `<div style="--i:${i}"${i === 11 ? ' class="now"' : ''}><span>${w.r ? '<svg viewBox="0 0 24 24" class="ic">' + IC.flag + '</svg>' : ''}</span><i>${w.b ? `<u style="height:${Math.max(6, w.b / mx * 100)}%"></u>` : ''}</i><small>${lb}</small></div>`; }).join('')}</div><div class="ui-mini">棒は練習の球数、旗はラウンド。</div>`;
}

// ---- 朝の準備 ----
function wuOpen(min) {
  const oi = openRd(), r = oi >= 0 ? D.rounds[oi] : null; let c1 = 'DR'; try { if (r && !r.comp) { const h = r.holes[0], o = cdGet({ r, h, rem: h.dist, lie: 'tee', tee: true, pos: null }); if (!o.no) c1 = o.club; } } catch (e) {}
  const S = min === 30 ? [[4, '体をほぐす', '肩、腰、股関節。クラブを2本持って、ゆっくり10回'], [5, prClub('56°') + '　30ヤード', '8球。当たりだけを見る'], [5, prClub('7I'), '6球。ダフらないこと。飛距離は見ない'], [5, c1, '5球。最後の1球は、1番ホールのつもりで'], [6, 'パター　10歩', '5球。1球目の距離だけを見る'], [3, 'パター　3歩', '続けて5球入るまで'], [2, '今日の4か条', '']] : [[4, '体をほぐす', '肩、腰、股関節。ゆっくり素振り10回'], [6, 'パター　10歩', '5球。1球目の距離だけを見る。今日のグリーンの速さを覚える'], [3, 'パター　3歩', '続けて5球入るまで'], [2, '今日の4か条', '']];
  let end = 0, left = 0, tm = null, cur = -1; const clr = () => { clearInterval(tm); tm = null; };
  stoOpen(S.map(([m, t, x], i) => ({ bg: i === S.length - 1 ? 'go' : 'deep', h: `<h2>スタート前の準備　${min}分</h2><div class="wu"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" class="bg"/><path d="M100 12a88 88 0 0 1 0 176a88 88 0 0 1 0-176" class="fg" id="wu-c" pathLength="1"/><text x="100" y="116" text-anchor="middle" id="wu-t">${m}:00</text></svg></div><p class="lead">${mvEsc(t)}</p>${x ? `<p>${mvEsc(x)}</p>` : `<ul class="pmx">${PM.map(([, n, l, u, up]) => `<li>${n}は${l}${u}${up ? 'まで' : '以上'}</li>`).join('')}</ul>`}<button class="btn btn-w" id="wu-b">始める</button>`,
    go: el => { clr(); cur = i; left = m * 60; const show = () => { const e = $('wu-t'); if (!e || !STO || STO.i !== i) { clr(); return; } const v = Math.max(0, Math.ceil(left)); e.textContent = Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); $('wu-c').style.strokeDashoffset = 1 - left / (m * 60); }; $('wu-b').onclick = () => { if (left <= 0) { stoGo(1); return; } if (tm) { clr(); left = Math.max(0, (end - Date.now()) / 1000); $('wu-b').textContent = '続ける'; show(); return; } end = Date.now() + left * 1000; $('wu-b').textContent = '止める'; tm = setInterval(() => { left = (end - Date.now()) / 1000; if (left <= 0) { left = 0; clr(); show(); const b = $('wu-b'); if (b) b.textContent = i < S.length - 1 ? '次へ' : '終わり'; if (b && i === S.length - 1) b.onclick = () => stoClose(); return; } show(); }, 250); }; } })), 'スタート前の準備');
}

// ---- ラウンド結果の1枚目を作り直す（中身の計算は今までと同じ） ----
const _rsum22 = renderSummary;
renderSummary = function () {
  _rsum22(); const r = rnd(); if (!r) return; const box = $('t-overview'), H = r.holes, dn = H.filter(h => h.result), tot = rdScore(r), par = dn.reduce((a, h) => a + h.par, 0), pt = dn.reduce((a, h) => a + (h.result.putt || 0), 0), T = { bunker: 0, ob: 0, pen: 0 }; H.forEach(h => { const t = holeTally(h); T.bunker += t.bunker; T.ob += t.ob; T.pen += t.pen; });
  const mm = r.holes.map((h, i) => ({ h, i })).filter(x => mmOf(x.h)), memo = box.querySelector('.round-memo-box'), f = flowSvg(r, false), P = pmOf(r), g = ghostOf(r), row = L => { const s = L.reduce((a, h) => a + (h.result ? h.result.score : 0), 0); return `<div class="sr"><div class="hd"><small></small>${L.map(h => `<small>${h.num}</small>`).join('')}<small>計</small></div><div class="pa"><small>PAR</small>${L.map(h => `<i>${h.par}</i>`).join('')}<i>${L.reduce((a, h) => a + h.par, 0)}</i></div><div class="sc"><small>打</small>${L.map(h => { const x = h.result, d = x ? x.score - h.par : null; return `<b class="${d === null ? '' : d < 0 ? 'u' : d === 0 ? 'p' : d === 1 ? 'b1' : d === 2 ? 'b2' : 'b3'}">${x ? x.score : '−'}</b>`; }).join('')}<strong>${s || '−'}</strong></div><div class="pu"><small>パット</small>${L.map(h => `<i>${h.result ? h.result.putt || 0 : ''}</i>`).join('')}<i>${L.reduce((a, h) => a + (h.result ? h.result.putt || 0 : 0), 0)}</i></div></div>`; }, parts = []; for (let i = 0; i < H.length; i += 9) parts.push(H.slice(i, i + 9));
  const n = document.createElement('div'); n.className = 'so'; n.innerHTML = `<div class="so-h"><div class="so-t"><small>${mvEsc(ymd(r))}${r.weather ? '　' + mvEsc(r.weather) : ''}${r.players && r.players.length ? '　' + r.players.map(mvEsc).join('・') : ''}</small><h2>${mvEsc(r.course)}</h2>${r.half ? `<small>${mvEsc(r.half)}</small>` : ''}</div><div class="so-n"><b>${tot || '−'}</b><span>${dn.length ? sg(tot - par) : ''}<small>${pt}パット</small></span></div></div>
    ${dn.length >= 6 ? `<button class="stb wide" onclick="storyRound(D.ri)">${ic('play')}<span>ラウンドの物語を見る</span></button>` : ''}
    ${f ? `<div class="sec"><h2>流れ</h2><span class="sec-n">目標${(PLAN.goal || 95) - 1}との差　最後は<b>${sg(f.end)}</b></span></div><div class="fwb" data-fx="line">${f.svg}</div>` : ''}
    ${dn.length === H.length && H.length === 18 ? `<div class="sec"><h2>${PMT()}</h2><span class="sec-n"><b>${P.firm}つ</b>守れた${P.tmp ? '　罰打は仮' : ''}</span></div>${pmHtml(r, P)}<div class="ui-mini">ボギーオンは、PARより1打多い打数までにグリーンに乗ったホール。</div>` : ''}
    <div class="sec"><h2>スコア</h2>${g && g.n === H.length ? `<span class="sec-n">前回${g.tot}の自分より<b>${sg(g.df)}</b></span>` : ''}</div>${parts.map(row).join('')}
    ${mm.length ? `<div class="mmx"><b>記録が合わないホール</b>${mm.map(({ h, i }) => `<button onclick="openHole(${i})"><span>${h.num}番　打・罰打・パットの合計 ${mmOf(h)}、スコア ${h.result.score}</span>${ic('go')}</button>`).join('')}<small>入れていない打か罰打（OBなど）があります。直すと、分析に入ります。</small></div>` : ''}
    <div class="lg"><span><b class="u">4</b>バーディー</span><span><b class="p">4</b>パー</span><span><b class="b1">5</b>ボギー</span><span><b class="b2">6</b>ダブル</span><span><b class="b3">7</b>それ以上</span></div>
    <div class="ty"><div><b>${T.ob}</b><small>OB</small></div><div><b>${T.pen}</b><small>池・ペナルティ</small></div><div><b>${T.bunker}</b><small>バンカー</small></div></div>`;
  box.innerHTML = ''; box.appendChild(n); if (memo) n.appendChild(memo); const e = document.createElement('button'); e.className = 'btn btn-g'; e.style.marginTop = '12px'; e.textContent = 'ラウンド情報の編集'; e.onclick = () => openRoundEdit('s-summary'); n.appendChild(e); fxRun(n, 'sum' + ymd(r) + (r.time || '') + tot);
};
const _rhol22 = renderHoles;
renderHoles = function () {
  _rhol22(); if (FX.just !== undefined && D.ri === FX.jr) { const e = $('holes-list').querySelectorAll('.lrow')[FX.just]; if (e && !FX.off) { e.classList.add('just'); setTimeout(() => e.classList.remove('just'), 1600); } FX.just = undefined; }   // 今終えたホールの行を、少しの間だけ光らせる
  const r = rnd(), s = $('holes-summary'); if (!r || !s) return; const dn = r.holes.filter(h => h.result); if (!dn.length) return; const P = pmOf(r), g = ghostOf(r), end = dn.length === r.holes.length, e = document.createElement('div'); e.className = 'hlx';
  e.innerHTML = `${g ? `<div class="gh"><span>前回${g.tot}の自分より<small>${mvEsc(g.d)}　ティーの違いは記録なし</small></span><b>${sg(g.df)}</b></div>` : ''}${r.holes.length === 18 ? pmHtml(r, P, 1) : ''}${end && dn.length >= 6 ? `<button class="stb wide" onclick="storyRound(D.ri)">${ic('play')}<span>ラウンドの物語を見る</span></button>` : ''}`; s.appendChild(e);
};
