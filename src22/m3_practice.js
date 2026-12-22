// =====================================================================
// v21：練習（FIELDNOTEの決まりを引き継ぐ。1球に3つ、扇の5区画、1画面）
// =====================================================================
const PR_DIR = [[-2, '左', '15°〜'], [-1, 'やや左', '5〜15°'], [0, '真ん中', '±5°'], [1, 'やや右', '5〜15°'], [2, '右', '15°〜']];
const PR_SHAPE = [['フック', 'M20 38C27 27 28 15 10 5'], ['ドロー', 'M20 38C24 27 24 16 15 5'], ['ストレート', 'M20 38L20 5'], ['フェード', 'M20 38C16 27 16 16 25 5'], ['スライス', 'M20 38C13 27 12 15 30 5']];
const PR_FACE = ['ヒール', '芯', 'トウ', '上', '下'], PR_HIT = ['芯', '少しズレ', 'ダフリ', 'トップ', 'シャンク'], PR_RES = ['短い', 'ちょうど', '長い'];
const PR_GOAL = { dir0: ['真ん中', b => b.shots.filter(s => s.dir === 0).length], core: ['芯', b => b.shots.filter(s => s.hit === '芯').length], clean: ['芯か少しズレ', b => b.shots.filter(s => s.hit === '芯' || s.hit === '少しズレ').length], just: ['ちょうど', b => b.shots.filter(s => s.res === 'ちょうど').length] };
const PR_TPL = {
  dr_dir: { c: 'DR', th: '右に出さない', g: 'dir0', p: .6 }, dr_hit: { c: 'DR', th: '芯に当てる', g: 'core', p: .5 }, fw: { c: '5W', th: 'ティーショット', g: 'dir0', p: .5 }, ut: { c: 'UT', th: '長い残り', g: 'clean', p: .6 },
  iron: { c: '7I', th: 'ダフリを減らす', g: 'clean', p: .7 }, iron_dir: { c: '8I', th: '方向をそろえる', g: 'dir0', p: .6 }, w30: { c: '56°', th: '30ヤード', y: 30, g: 'just', p: .7 }, w50: { c: '56°', th: '50ヤード', y: 50, g: 'just', p: .6 },
  w70: { c: '56°', th: '70ヤード', y: 70, g: 'just', p: .6 }, w90: { c: '52°', th: '90ヤード', y: 90, g: 'just', p: .5 }, w_hit: { c: '56°', th: '芯に当てる', y: 30, g: 'core', p: .6 } };
const PR_BY = { ob: ['dr_dir', 'fw'], tee: ['dr_hit', 'dr_dir'], long: ['fw', 'ut'], iron: ['iron', 'iron_dir'], wedge: ['w50', 'w70', 'w90'], chip: ['w30', 'w_hit'] };
const PR_WHY = { ob: 'ティーショットのOB', tee: 'ティーショットのミス', long: '150ヤード以上のミス', iron: '110〜150ヤードのミス', wedge: '30〜110ヤードのミス', chip: '30ヤード未満のミス' };
function prKind(c) { const k = clubCls(c); return k; }   // D：DR、W：ウッド、I：UT・アイアン、S：ウェッジ
function prNeed(b) { if (b.game === 'miss3') return ['dir']; return b.kind === 'S' ? ['dir', 'hit', 'res'] : ['dir', 'shape', 'hit']; }
function prClub(c) { const b = (D.settings.clubs || []).filter(x => x !== 'PT'); if (b.includes(c)) return c; const k = clubCls(c); return b.find(x => clubCls(x) === k) || c; }
function prMk(id, n, why) {
  const t = PR_TPL[id], c = prClub(t.c); let th = t.th;
  if (id === 'dr_dir') { const o = exGet().clubs.DR; if (o && o.dir.左 > o.dir.右) th = '左に出さない'; }
  return { club: c, kind: prKind(c), theme: th, tpl: id, n, yd: t.y || 0, g: t.g, p: t.p, why: why || '', shots: [] };
}
function prSuggest(total) {
  const I = issues(), top = I ? I.top.filter(x => PR_BY[x.k]) : [], more = I ? I.all.filter(x => PR_BY[x.k] && !top.includes(x)) : [];
  while (top.length < 2 && more.length) top.push(more.shift());
  const ks = top.map(x => x.k); if (!ks.length) ks.push('ob', 'wedge'); if (ks.length < 2) ks.push(ks[0] === 'wedge' ? 'iron' : 'wedge');
  const w = Math.max(4, Math.round(total * .1)), f = Math.max(6, Math.round(total * .2)), a = Math.round(total * .4), b = total - w - f - a;
  const used = new Set(['w30']), spread = (k, n) => { let L = PR_BY[k].filter(x => !used.has(x)); if (!L.length) L = PR_BY[k]; L = L.slice(0, n >= 18 ? 3 : 2); L.forEach(x => used.add(x)); const q = Math.floor(n / L.length); return L.map((id, i) => prMk(id, i === 0 ? n - q * (L.length - 1) : q, PR_WHY[k])); };
  return [prMk('w30', w, '体をほぐす')].concat(spread(ks[0], a), spread(ks[1], b), [mixBlock(f, '締めの試し')]);
}
function prLast(b, before) { for (let i = PR.sessions.length - 1; i >= 0; i--) { const s = PR.sessions[i]; if (before && s.at >= before) continue; const L = s.blocks.filter(x => x.club === b.club && (x.yd || 0) === (b.yd || 0) && x.shots.length && (x.tpl === b.tpl || x.theme === b.theme)); if (L.length) return { at: s.at, shots: L.flatMap(x => x.shots) }; } return null; }
function prYd(b) { return b.game === 'mix' ? mixSeq(b, Math.max(b.n, b.shots.length + 1))[b.shots.length] : b.yd; }
function prGoalOf(b) { if (b.game === 'mix') return ['mix', 1.2]; if (b.game === 'miss3') return ['in3', .6];   // 保存するのは前の版にもある目標の名前（just、dir0）にして、前の版に戻しても開けるようにする
  if (b.g) return [b.g, b.p]; const t = PR_TPL[b.tpl]; return t ? [t.g, t.p] : b.kind === 'S' ? ['just', .6] : b.kind === 'I' ? ['clean', .7] : ['dir0', .6]; }
function prRate(b, g) { const n = b.shots.length; return n ? PR_GOAL[g][1](b) / (g === 'mix' ? n * 2 : n) : 0; }

// FIELDNOTE（v3.3まで）のバックアップを読む。元の区画の名前と範囲は raw に残す
function prFromFN(s) {
  if (!s || !s.date || !Array.isArray(s.blocks)) return null;
  const cn = c => ({ 'ドライバー': 'DR', '7番アイアン': '7I', '8番アイアン': '8I' }[c] || String(c).replace(/番アイアン/, 'I')), zn = r => { r = String(r || '').replace(/−/g, '-').replace(/＋/g, ''); const m = r.match(/(-?\d+)°?〜(-?\d+)/); if (!m) return null; const a = +m[1], b = +m[2], z = x => x < -15 ? -2 : x < -5 ? -1 : x <= 5 ? 0 : x <= 15 ? 1 : 2; return z(a + .1) === z(b - .1) ? z((a + b) / 2) : null; };
  const o = { id: 'fn-' + s.date, at: s.date, end: s.date, src: 'fieldnote', memo: s.memo || '', next: s.nextTask || '', blocks: s.blocks.map(b => { const c = cn(b.club), k = prKind(c), y = parseInt(b.targetDistance) || 0; return { club: c, kind: k, theme: b.theme || '', n: +b.target || (b.shots || []).length, yd: k === 'S' ? y : 0, shots: (b.shots || []).map(x => { const q = { t: x.time || s.date, dir: zn(x.directionRange), raw: { d: x.direction || '', r: x.directionRange || '' } }; if (k !== 'S') q.shape = x.curve || ''; const h = x.impact || x.contact || ''; q.hit = h === 'やや薄い' ? '少しズレ' : h === '不明' ? '' : h; if (k === 'S') { q.res = { 近い: 'ちょうど' }[x.subjectiveResult] || x.subjectiveResult || ''; } if (x.carry) q.carry = x.carry; if (x.memo) q.memo = x.memo; return q; }) }; }) };
  return o;
}

// ---- 練習の入口 ----
var PRM = null;
function prHome() {
  const c = PR.cur, el = $('pr-home'); if (!el) return;
  if (!PRM) PRM = prSuggest(PLAN.balls || 60);
  const nS = PR.sessions.length, tot = PR.sessions.reduce((a, s) => a + prCount(s), 0);
  let h = '';
  if (c) h += `<div class="go-card"><div><b>途中の練習があります</b><span>${prDay(c.s.at)}　${prCount(c.s)}球</span></div><button class="btn btn-o" onclick="prResume()">続ける</button></div>`;
  h += `<div class="sec"><h2>今日のメニュー</h2><div class="seg" id="pr-balls">${[40, 60, 80, 100].map(n => `<button class="${(PLAN.balls || 60) === n ? 'on' : ''}" onclick="prBalls(${n})">${n}球</button>`).join('')}</div></div>`;
  h += `<div class="pr-menu">${PRM.map((b, i) => `<button class="pr-mi" onclick="prEdit(${i})"><i class="pr-cl">${mvEsc(b.club)}</i><span><b>${mvEsc(b.theme)}</b><small>${b.why ? mvEsc(b.why) + '　' : ''}${b.game === 'mix' ? `目標 ${Math.ceil(b.n * 1.2)}点/${b.n * 2}点` : `目標 ${PR_GOAL[prGoalOf(b)[0]][0]} ${Math.ceil(b.n * prGoalOf(b)[1])}/${b.n}`}</small></span><em>${b.n}<small>球</small></em></button>`).join('')}</div>`;
  h += `<div class="row2"><button class="btn btn-g btn-s" onclick="prAdd()">ブロックを足す</button><button class="btn btn-g btn-s" onclick="PRM=null;prHome()">おすすめに戻す</button></div>`;
  if (nS) h += `<button class="btn btn-g btn-s w100" style="margin-top:8px" onclick="prSame()">前回と同じにする</button>`;
  h += `<button class="btn ${c ? 'btn-p' : 'btn-o'}" style="margin-top:14px" onclick="prStart()">このメニューで始める（${PRM.reduce((a, b) => a + b.n, 0)}球）</button>`;
  h += gmTiles() + wkHtml();
  h += `<div class="sec"><h2>これまでの練習</h2><span class="sec-n">${nS}回・${tot}球</span></div>` + (nS ? PR.sessions.slice().reverse().map((s, k) => { const i = nS - 1 - k; return `<button class="ln" onclick="prView(${i})"><b>${prDay(s.at)}</b><span>${s.game ? 'コースを回る　' : s.blocks.length && s.blocks.every(b => b.game) ? '遊び　' : ''}${prCount(s)}球　${[...new Set(s.blocks.filter(b => b.shots.length).map(b => b.club))].map(mvEsc).join('・')}</span></button>`; }).join('') : '<div class="empty">まだ練習の記録がありません。</div>');
  el.innerHTML = h;
}
function prDay(t) { const d = new Date(t); return isNaN(d) ? '' : `${d.getFullYear() === new Date().getFullYear() ? '' : d.getFullYear() + '/'}${d.getMonth() + 1}/${d.getDate()}（${'日月火水木金土'[d.getDay()]}）`; }
function prCount(s) { return s.blocks.reduce((a, b) => a + b.shots.length, 0); }
function prBalls(n) {   // 直したメニューは残して、球数だけを同じ割合で合わせる
  PLAN.balls = n; planSave();
  if (PRM && PRM.ed) { const t = PRM.reduce((a, b) => a + b.n, 0) || 1; PRM.forEach(b => { b.n = Math.max(1, Math.round(b.n * n / t)); }); let d = n - PRM.reduce((a, b) => a + b.n, 0); for (let i = 0; d && i < 200; i++) { const b = PRM[i % PRM.length]; if (d > 0) { b.n++; d--; } else if (b.n > 1) { b.n--; d++; } } }
  else PRM = null;
  prHome();
}
function prSame() { const s = PR.sessions.slice().reverse().find(x => !x.game && !x.blocks.every(b => b.game === 'miss3')); if (!s) { gToast('同じにできる練習がまだありません'); return; } PRM = s.blocks.filter(b => b.game !== 'miss3').map(b => ({ club: prClub(b.club), kind: prKind(prClub(b.club)), theme: b.theme, tpl: b.tpl || '', n: b.n || b.shots.length || 5, yd: b.yd || 0, g: b.g, p: b.p, game: b.game, why: '前回と同じ', shots: [] })); PRM.ed = 1; prHome(); gToast('前回と同じメニューにしました'); }
function prAdd() { PRM.push(prMk('w50', 6, '')); PRM.ed = 1; prEdit(PRM.length - 1); prHome(); }
function prEdit(i) {
  const b = PRM[i]; if (!b) return;
  if (b.game === 'mix') { uiSheet(`<h3>毎球ちがう距離</h3><div class="pdesc">30〜90ヤードの中から、毎球ちがう距離が出ます。</div><div class="ctit">球数</div><div class="step"><button onclick="prStep(-1)">−</button><b id="pe-n">${b.n}</b><button onclick="prStep(1)">＋</button></div><button class="btn btn-p" onclick="PRM.ed=1;PRM[${i}].n=+$('pe-n').textContent;uiClose();prHome()">決める</button><div class="row2" style="margin-top:8px"><button class="btn btn-g btn-s" onclick="prMove(${i})">1つ上へ</button><button class="btn btn-g btn-s" onclick="prDelB(${i})">外す</button></div>`); return; }
  const cl = (D.settings.clubs || []).filter(c => c !== 'PT');
  uiSheet(`<h3>ブロック ${i + 1}</h3><div class="ctit">番手</div><div class="tgrp" id="pe-c">${cl.map(c => `<div class="tp${c === b.club ? ' on' : ''}" data-v="${stEsc(c)}" onclick="pick(this);prEditY(${i})">${c}</div>`).join('')}</div>
    <div class="ctit">球数</div><div class="step"><button onclick="prStep(-1)">−</button><b id="pe-n">${b.n}</b><button onclick="prStep(1)">＋</button></div>
    <div id="pe-yw" style="${clubCls(b.club) === 'S' ? '' : 'display:none'}"><div class="ctit">目標の距離</div><div class="tgrp" id="pe-y">${[20, 30, 40, 50, 60, 70, 80, 90, 100].map(y => `<div class="tp${y === b.yd ? ' on' : ''}" data-v="${y}" onclick="pick(this)">${y}Y</div>`).join('')}</div></div>
    <div class="ctit">テーマ</div><input type="text" id="pe-t" value="${stEsc(b.theme)}" maxlength="20">
    <button class="btn btn-p" onclick="prEditOk(${i})">決める</button>
    <div class="row2" style="margin-top:8px"><button class="btn btn-g btn-s" onclick="prMove(${i})">1つ上へ</button><button class="btn btn-g btn-s" onclick="prDelB(${i})">外す</button></div>`);
}
function prEditY() { const c = $('pe-c').querySelector('.on'); $('pe-yw').style.display = c && clubCls(c.dataset.v) === 'S' ? '' : 'none'; }
function prStep(d) { const e = $('pe-n'); e.textContent = Math.max(1, Math.min(50, (+e.textContent || 0) + d)); }
function prEditOk(i) {
  const b = PRM[i], c = $('pe-c').querySelector('.on').dataset.v, k = clubCls(c), y = $('pe-y').querySelector('.on'), th = $('pe-t').value.trim() || b.theme, chg = c !== b.club || th !== b.theme;
  if (k === 'S' && !y) { gToast('目標の距離を選んでください'); return; }
  PRM.ed = 1;
  b.n = +$('pe-n').textContent; b.yd = k === 'S' ? +y.dataset.v : 0; if (chg && clubCls(b.club) !== k) { b.g = null; } if (chg) b.tpl = ''; b.club = c; b.kind = k; b.theme = k === 'S' && /^\d+ヤード$/.test(th) ? b.yd + 'ヤード' : th; if (!b.g) { const g = prGoalOf({ kind: k }); b.g = g[0]; b.p = g[1]; }
  uiClose(); prHome();
}
function prMove(i) { if (i > 0) { const [b] = PRM.splice(i, 1); PRM.splice(i - 1, 0, b); PRM.ed = 1; } uiClose(); prHome(); }
function prDelB(i) { if (PRM.length < 2) { gToast('ブロックは1つ以上要ります'); return; } PRM.splice(i, 1); PRM.ed = 1; uiClose(); prHome(); }
function prStart() {
  if (PR.cur && prCount(PR.cur.s) && !confirm('途中の練習は、ここまでの記録として残して、新しく始めます。よろしいですか？')) return;
  if (PR.cur && prCount(PR.cur.s)) { if (!prCommit()) return; }
  const t = new Date().toISOString();
  PR.cur = { s: { id: 'p-' + t.replace(/\D/g, '').slice(0, 14) + '-' + Math.random().toString(36).slice(2, 6), at: t, end: '', src: 'app', memo: '', next: '', blocks: JSON.parse(JSON.stringify(PRM)) }, i: 0 };
  PR.cur.s.blocks.forEach(b => { if (b.game === 'mix') mixSeq(b, b.n); });
  if (!prDraft()) { PR.cur = null; gToast('始められませんでした。メニューは残しています。上の知らせを見てください'); return; }
  PR.sel = {}; PR.hold = false; go('s-pr-run');
}
function prResume() { PR.sel = {}; PR.hold = false; if (PR.cur && PR.cur.s.game) { crKill(); CRV.back = false; CRV.sel = {}; go('s-cr'); return; } go('s-pr-run'); }
function prCommit() {
  if (ST.prBad || ST.foreign) { stBar(); return false; }
  const s = Object.assign({}, PR.cur.s, { blocks: PR.cur.s.blocks.filter(b => b.shots.length) }); s.end = s.blocks.reduce((m, b) => b.shots.reduce((q, x) => x.t > q ? x.t : q, m), s.at); if (s.game) crFix(s.game);
  if (s.blocks.length) { const L = PR.sessions.slice(), i = L.findIndex(x => x.id === s.id); if (i >= 0) L[i] = s; else L.push(s); const old = PR.sessions; PR.sessions = L; if (!prSave()) { PR.sessions = old; return false; } }
  PR.cur = null; prDraft(); return true;   // 下書きが消し切れなくても、次に開いたときに同じ印の練習があれば続きとして出さない（stLoadExtra）
}

// ---- 練習中（1画面で1球） ----
function prRun() {
  const c = PR.cur; if (!c || c.s.game) { go('s-practice'); return; }
  const b = c.s.blocks[c.i], n = b.shots.length, q = PR.sel = PR.sel || {}, nd = prNeed(b), Y = prYd(b), m3 = b.game === 'miss3', mix = b.game === 'mix', ok = nd.every(k => q[k] !== undefined && q[k] !== '');
  $('pr-ttl').innerHTML = `<b>${mvEsc(mix ? mixClub(Y) : b.club)}</b><span>${mvEsc(b.theme)}</span>`;
  $('pr-cnt').innerHTML = m3 ? `<b>${m3In(b)}</b>球` : `<b>${n}</b>/${b.n}`;
  $('pr-bar').style.width = m3 ? '0' : Math.min(100, n / b.n * 100) + '%';
  const [g, p] = prGoalOf(b), done = PR_GOAL[g][1](b);
  $('pr-sub').innerHTML = m3 ? `<span class="m3">外した数${[0, 1, 2].map(k => `<i class="${k < m3Miss(b) ? 'x' : ''}"></i>`).join('')}</span><span class="r">${(z => z ? 'これまでの最高 ' + z.v + '球' : '初めての記録')(gmBest('miss3', b.club))}</span>` : (Y ? `<b class="yd${mix ? ' mx' : ''}">${Y}<small>ヤード</small></b>` : '') + `<span>目標　${mix ? Math.ceil(b.n * p) + '点' : PR_GOAL[g][0] + ' ' + Math.ceil(b.n * p) + '球'}<br>今　　${done}${mix ? '点' : '球'}</span><span class="r">ブロック ${c.i + 1}/${c.s.blocks.length}</span>`;
  $('pr-fan').innerHTML = prFan(q.dir, fanDots(b));
  let h = '';
  if (nd.includes('shape')) h += `<div class="pl">球筋</div><div class="pc c5">${PR_SHAPE.map(([v, d]) => `<button class="sh${q.shape === v ? ' on' : ''}" onclick="prSel('shape','${v}')"><svg viewBox="0 0 40 42"><path d="${d}"/></svg>${v}</button>`).join('')}</div>`;
  if (nd.includes('hit')) h += `<div class="pl">${b.kind === 'D' || b.kind === 'W' ? '打点' : '当たり'}</div><div class="pc c5">${(b.kind === 'D' || b.kind === 'W' ? PR_FACE : PR_HIT).map(v => `<button class="${q.hit === v ? 'on' : ''}" onclick="prSel('hit','${v}')">${v}</button>`).join('')}</div>`;
  if (nd.includes('res')) h += `<div class="pl">距離</div><div class="pc c3 big">${PR_RES.map(v => `<button class="${q.res === v ? 'on' : ''}" onclick="prSel('res','${v}')">${v}</button>`).join('')}</div>`;
  $('pr-in').innerHTML = m3 ? `<div class="m3-t"><b>${m3In(b)}</b><span>残った球<br>続けて最大${m3Run(b)}球</span></div>` : h;
  const w = k => ({ dir: q.dir === undefined ? '打ち出し' : PR_DIR[q.dir + 2][1], shape: q.shape || '球筋', hit: q.hit || (b.kind === 'D' || b.kind === 'W' ? '打点' : '当たり'), res: q.res || '距離' }[k]);
  const none = nd.every(k => q[k] === undefined || q[k] === ''), ls = none && n ? b.shots[n - 1] : null;
  $('pr-now').innerHTML = ls ? `<em>${n}球目　${[PR_DIR[(ls.dir || 0) + 2][1]].concat(nd.slice(1).map(k => ls[k])).filter(Boolean).map(mvEsc).join('・')}</em>` : nd.map(k => `<span class="${q[k] !== undefined && q[k] !== '' ? 'on' : ''}">${w(k)}</span>`).join('');
  const r = $('pr-rec'); r.disabled = !ok; r.textContent = ok ? '記録' : none && !n && prAuto() ? (nd.length > 1 ? nd.length + 'つ押すと、自動で記録して次の球へ' : '方向を押すと、自動で記録') : 'あと' + nd.filter(k => q[k] === undefined || q[k] === '').length + 'つ';
  $('pr-undo').disabled = !n && !c.s.blocks.slice(0, c.i).some(x => x.shots.length);
  $('pr-mov').classList.toggle('on', !!q.mov); $('pr-memo').classList.toggle('on', !!q.memo);
}
function prFan(sel, ex) {
  const cx = 180, cy = 172, R = 160, r0 = 52, A = 25.5, pt = (a, r) => [cx + r * Math.sin(a * Math.PI / 180), cy - r * Math.cos(a * Math.PI / 180) * .92].map(x => x.toFixed(1)).join(' ');
  return `<svg viewBox="22 6 316 176" role="group" aria-label="打ち出しの方向">${PR_DIR.map(([v, n, d], k) => { const a0 = (k - 2.5) * A, a1 = a0 + A, m = (a0 + a1) / 2, [x, y] = pt(m, 122).split(' '); return `<g class="fz${sel === v ? ' on' : ''}" data-v="${v}" role="button" aria-label="${n}"><path d="M${pt(a0 + .5, r0)}L${pt(a0 + .5, R)}A${R} ${R * .92} 0 0 1 ${pt(a1 - .5, R)}L${pt(a1 - .5, r0)}A${r0} ${r0 * .92} 0 0 0 ${pt(a0 + .5, r0)}Z"/><text x="${x}" y="${+y}">${n}</text><text x="${x}" y="${+y + 13}" class="dg">${d}</text></g>`; }).join('')}<circle cx="${cx}" cy="${cy}" r="7" class="ball"/><text x="${cx}" y="${cy - 16}" style="font-size:12px;text-anchor:middle;fill:#5B6961">打ち出し</text>${ex || ''}</svg>`;
}
function prBind() {
  const f = $('pr-fan'); let P = null;
  f.addEventListener('pointerdown', e => { const z = e.target.closest('.fz'); P = z ? { v: +z.dataset.v, x: e.clientX, y: e.clientY } : null; });
  f.addEventListener('pointermove', e => { if (P && Math.hypot(e.clientX - P.x, e.clientY - P.y) > 10) P = null; });
  f.addEventListener('pointercancel', () => { P = null; });
  f.addEventListener('pointerup', () => { if (P) { const v = P.v; P = null; prSel('dir', v); } });
}
// 3つそろったら自動で記録（設定で止められる）。取り消して直している間は、記録のボタンを押すまで待つ
function prAuto() { return PLAN.auto !== 0; }
function prSel(k, v) {
  if (PR.lock || PR.lock2 || !PR.cur) return; const nd = prNeed(PR.cur.s.blocks[PR.cur.i]), full = () => nd.every(x => PR.sel[x] !== undefined && PR.sel[x] !== ''), was = full();
  if (PR.sel[k] === v) delete PR.sel[k]; else PR.sel[k] = v; prRun();
  if (prAuto() && !PR.hold && !was && full()) { PR.lock2 = true; PR.tm = setTimeout(() => { PR.lock2 = false; if (full() && !PR.hold) prRecord(); }, 160); }
}
function prStop() { clearTimeout(PR.tm); if (PR.lock2) { PR.lock2 = false; PR.hold = true; } }   // 記録の直前に取り消し・中断・ホームへの移動をしたら、自動では記録しない（ボタンは押せる）
function prAutoSet() { PLAN.auto = prAuto() ? 0 : 1; planSave(); prPause(); }
function prRecord() {
  const c = PR.cur; if (!c || PR.lock) return; const b = c.s.blocks[c.i], q = PR.sel, nd = prNeed(b), Y = prYd(b);
  if (!nd.every(k => q[k] !== undefined && q[k] !== '')) return;
  const s = { t: new Date().toISOString() }; nd.forEach(k => { s[k] = q[k]; }); if (Y) s.yd = Y; if (b.game === 'mix' && mixClub(Y) !== b.club) s.club = mixClub(Y); if (q.memo) s.memo = q.memo; if (q.mov) s.mov = 1;
  b.shots.push(s);
  if (!prDraft()) { b.shots.pop(); prRun(); gToast('保存できませんでした。押した内容は残しています'); return; }
  PR.lock = true; setTimeout(() => { PR.lock = false; }, 350);
  PR.hold = false; PR.sel = {}; prRun(); prFly(s, b.kind);   // 保存の後に、動きだけ
  const r = $('pr-cnt'); r.classList.remove('pop'); void r.offsetWidth; r.classList.add('pop');
  if (b.game === 'miss3') { if (m3Miss(b) >= 3) m3End(); return; }
  if (b.shots.length === b.n || (b.shots.length > b.n && (b.shots.length - b.n) % 5 === 0)) prReach();
}
function prReach() {
  const c = PR.cur, b = c.s.blocks[c.i], last = c.i === c.s.blocks.length - 1, [g, p] = prGoalOf(b), v = PR_GOAL[g][1](b), w = Math.ceil(b.shots.length * p), L = prLast(b, c.s.at), lr = L ? Math.round(prRate(L, g) * 100) : null, mx = g === 'mix', bs = mx ? gmBest('mix') : null; if (mx) { mixSeq(b, b.shots.length + 5); prDraft(); }
  uiSheet(`<h3>${b.shots.length === b.n ? '目標の球数に届きました' : 'ここまで' + b.shots.length + '球'}</h3><div class="big-r"><b>${v}<small>/${mx ? b.shots.length * 2 + '点' : b.shots.length + '球'}</small></b><span>${mx ? '毎球ちがう距離' : PR_GOAL[g][0]}　目標${w}${mx ? '点' : '球'}${v >= w ? '　達成' : ''}${mx && b.shots.length >= 10 ? (bs ? (v / b.shots.length * 10 > bs.v ? `<br>10球あたりの最高を更新（これまで${bs.v}点）` : `<br>これまでの最高は、10球あたり${bs.v}点`) : '<br>これが最初の記録') : ''}${!mx && lr !== null ? `<br>前回（${prDay(L.at)}）は${lr}%、今回は${Math.round(prRate(b, g) * 100)}%` : ''}</span></div>
    <button class="btn btn-o" onclick="uiClose();${last ? 'prFinish()' : 'prNext()'}">${last ? '終わって振り返る' : '次へ（' + mvEsc(c.s.blocks[c.i + 1].club + ' ' + c.s.blocks[c.i + 1].theme) + '）'}</button>
    <button class="btn btn-g" style="margin-top:8px" onclick="uiClose()">あと5球打つ</button>`);
}
function prNext() { const c = PR.cur; if (c.i < c.s.blocks.length - 1) { c.i++; PR.sel = {}; prDraft(); prRun(); } }
function prUndo() {
  if (PR.lock2) { prStop(); prRun(); gToast('まだ記録していません。直してから「記録」を押してください'); return; }
  const c = PR.cur; let i = c.i; while (i >= 0 && !c.s.blocks[i].shots.length) i--; if (i < 0) return;
  const b = c.s.blocks[i], s = b.shots.pop(), oi = c.i; c.i = i;
  if (!prDraft()) { b.shots.push(s); c.i = oi; return; }
  PR.sel = {}; prNeed(b).forEach(k => { if (s[k] !== undefined && s[k] !== null) PR.sel[k] = s[k]; }); if (s.memo) PR.sel.memo = s.memo; if (s.mov) PR.sel.mov = 1;
  PR.hold = true; prRun(); gToast('直前の1球を取り消しました。直して記録できます');
}
function prMemo() { prStop(); uiSheet(`<h3>この球のメモ</h3><input type="text" id="pm" maxlength="60" value="${stEsc(PR.sel.memo || '')}" placeholder="例　力んだ"><button class="btn btn-p" onclick="PR.sel.memo=$('pm').value.trim();uiClose();prRun()">決める</button>`); setTimeout(() => $('pm') && $('pm').focus(), 80); }
function prPause() {
  prStop();
  const c = PR.cur, n = prCount(c.s);
  uiSheet(`<h3>${n}球を記録しています</h3><div class="pdesc">ここまでの記録は残っています。閉じても、練習の画面から続けられます。</div>
    <div class="ctit">ブロックを移る</div>${c.s.blocks.map((b, i) => `<button class="ui-line${i === c.i ? ' on' : ''}" onclick="PR.cur.i=${i};PR.sel={};prDraft();uiClose();prRun()"><b>${mvEsc(b.club)}</b><span>${mvEsc(b.theme)}</span><em>${b.game === 'miss3' ? m3In(b) + '球' : b.shots.length + '/' + b.n}</em></button>`).join('')}
    <button class="ui-line" style="margin-top:10px" onclick="prAutoSet()"><b>自動で記録</b><span>3つそろったら、そのまま次の球へ</span><em>${prAuto() ? 'する' : 'しない'}</em></button>
    <button class="btn btn-p" style="margin-top:12px" onclick="uiClose();prFinish()">終わって振り返る</button>
    <button class="btn btn-g" style="margin-top:8px" onclick="uiClose();go('s-practice')">いったん離れる</button>
    <button class="btn btn-g" style="margin-top:8px" onclick="uiClose()">練習に戻る</button>`);
}
function prFinish() { const c = PR.cur; if (!c) return; if (!prCount(c.s)) { if (confirm('まだ1球も記録していません。この練習をやめますか？')) { PR.cur = null; prDraft(); go('s-practice'); } return; } go('s-pr-review'); }
function prRows(s) {
  return s.blocks.filter(b => b.shots.length).map(b => { const [g, p] = prGoalOf(b), v = PR_GOAL[g][1](b), n = b.shots.length, L = prLast(b, s.at), now = Math.round(prRate(b, g) * 100), o = L ? Math.round(prRate(L, g) * 100) : null, ok = v >= Math.ceil(n * p), core = Math.round(prRate(b, 'core') * 100), dc = [-2, -1, 0, 1, 2].map(z => b.shots.filter(x => x.dir === z).length), mx = Math.max(1, ...dc);
    return `<div class="rv"><div class="rv-h"><i class="pr-cl">${mvEsc(b.club)}</i><b>${mvEsc(b.theme)}</b>${b.game === 'miss3' ? `<em>最大${m3Run(b)}球続いた</em>` : b.game === 'course' ? '' : `<em class="${ok ? 'ok' : ''}">${ok ? '達成' : g === 'mix' ? '目標' + Math.ceil(n * p) + '点' : '目標' + Math.round(p * 100) + '%'}</em>`}</div><div class="rv-b"><div class="rv-n"><b>${g === 'mix' ? v : b.game === 'miss3' ? m3In(b) : now}<small>${g === 'mix' ? '点' : b.game === 'miss3' ? '球' : '%'}</small></b><span>${g === 'mix' ? `${n * 2}点満点` : b.game === 'miss3' ? `${n}球のうち残った球` : `${PR_GOAL[g][0]} ${v}/${n}球`}</span></div><div class="dz">${dc.map((x, k) => `<i><u style="height:${Math.round(x / mx * 34)}px" class="${k === 2 ? 'c' : ''}"></u><small>${x}</small></i>`).join('')}</div></div>${g === 'mix' ? mixRes(b) : ''}<div class="rv-f">${b.game && b.game !== 'mix' ? '' : o !== null ? `前回 ${o}%（${prDay(L.at)}）${n >= 8 && L.shots.length >= 8 ? (now >= o + 10 ? '　上向き' : now <= o - 10 ? '　下がった' : '　同じくらい') : '　球数が少ないので参考'}` : '前回の同じ練習はありません'}${g !== 'core' && b.shots.some(x => x.hit) ? '　芯 ' + core + '%' : ''}</div></div>`; }).join('');
}
function prReview() {
  const c = PR.cur, el = $('pr-rv'); if (!c) { go('s-practice'); return; }
  el.innerHTML = `<div class="sum-top"><b>${prCount(c.s)}</b><span>球を記録しました</span></div>${prRows(c.s)}<div class="ctit" style="margin-top:14px">気づいたこと</div><textarea id="rv-m" rows="2" oninput="PR.cur.s.memo=this.value" onchange="prDraft()" placeholder="例　右足に残ると右へ出る">${stEsc(c.s.memo)}</textarea><div class="ctit">次に試すこと</div><textarea id="rv-n" rows="2" oninput="PR.cur.s.next=this.value" onchange="prDraft()">${stEsc(c.s.next)}</textarea>
    <button class="btn btn-o" onclick="prDone()">保存して終わる</button><button class="btn btn-g" style="margin-top:8px" onclick="go('s-pr-run')">練習に戻る</button>`;
}
function prDone() { const s = PR.cur.s; s.memo = $('rv-m').value.trim(); s.next = $('rv-n').value.trim(); if (!prCommit()) return; bkSnap('練習の終わり'); PRM = null; go('s-practice'); gToast('練習を保存しました'); }
function prView(i) {
  const s = PR.sessions[i]; if (!s) return; $('pv-ttl').textContent = prDay(s.at) + 'の練習';
  $('pv').innerHTML = `<div class="sum-top"><b>${prCount(s)}</b><span>球${s.game ? '　コースを回る' : s.src === 'fieldnote' ? '　FIELDNOTEから' : s.src === 'p2' ? '　練習の試しから' : ''}</span></div>${s.game ? `<div class="cr-r"><b>${mvEsc(s.game.name)}</b><span>${mvEsc(s.game.lab)}　${s.game.score}打（PAR${s.game.par}に${sg(s.game.score - s.game.par)}）</span></div>${crCard(s.game)}<div class="ui-mini">飛んだ距離は、遊びの中の仮のものです。</div>` : ''}${prRows(s)}${s.memo ? `<div class="note"><b>気づいたこと</b>${mvEsc(s.memo)}</div>` : ''}${s.next ? `<div class="note"><b>次に試すこと</b>${mvEsc(s.next)}</div>` : ''}<button class="btn btn-g" style="margin-top:14px" onclick="prCopy(${i})">AIに渡す文をコピー</button><button class="btn btn-g del" style="margin-top:8px" onclick="prDel(${i})">この練習を消す</button>`;
  go('s-pr-view');
}
async function prDel(i) { const s = PR.sessions[i]; if (!confirm(`${prDay(s.at)}の練習（${prCount(s)}球）を消します。\n消す前の状態は、自動の控えに残します。よろしいですか？`)) return; if (!(await bkSnap('練習を消す前'))) { gToast('控えを取れなかったので、消しませんでした'); return; } PR.sessions.splice(i, 1); if (!prSave()) { PR.sessions.splice(i, 0, s); return; } go('s-practice'); }
function prText(s) { return `【練習】${prDay(s.at)}　${prCount(s)}球\n` + s.blocks.filter(b => b.shots.length).map(b => { const [g, p] = prGoalOf(b); return `■${b.club} ${b.theme}（${b.shots.length}球${b.game ? `、遊び${g === 'mix' ? `、${PR_GOAL.mix[1](b)}点/${b.shots.length * 2}点` : ''}` : `、目標 ${PR_GOAL[g][0]}${Math.round(p * 100)}%、結果${Math.round(prRate(b, g) * 100)}%`}）\n` + b.shots.map((x, k) => `${k + 1} ${x.dir === null || x.dir === undefined ? '方向不明' : PR_DIR[x.dir + 2][1]}${x.shape ? '・' + x.shape : ''}${x.hit ? '・' + x.hit : ''}${x.yd && b.game ? '・' + x.yd + 'Y' : ''}${x.res ? '・' + x.res : ''}${x.mov ? '・動画あり' : ''}${x.memo ? '（' + x.memo + '）' : ''}`).join('\n'); }).join('\n') + (s.game ? `\n遊び：${s.game.name} ${s.game.lab} ${s.game.score}打（PAR${s.game.par}）。飛んだ距離は遊びの中の仮のもの` : '') + (s.memo ? '\n気づき：' + s.memo : '') + (s.next ? '\n次に：' + s.next : ''); }
function txCopy(t) { const f = () => { uiSheet(`<h3>長押しでコピーしてください</h3><textarea readonly rows="10" id="tx">${stEsc(t)}</textarea><button class="btn btn-p" onclick="uiClose()">閉じる</button>`); setTimeout(() => { const e = $('tx'); if (e) { e.focus(); e.select(); } }, 80); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(() => gToast('コピーしました')).catch(f); else f(); }
function prCopy(i) { txCopy(prText(PR.sessions[i])); }
