// =====================================================================
// v21：ホーム・ラウンド・ホール攻略・分析・1ホール1画面のキャディの行・始まりの処理
// =====================================================================
const IC = {
  home: '<path d="M4 11.5 12 5l8 6.5V20h-5.5v-5h-5v5H4z"/>', flag: '<path d="M6 21V4l11 4-11 4.5M3.5 21h7"/>', aim: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.4"/><path d="M12 1.8v4M12 18.2v4M1.8 12h4M18.2 12h4"/>', bar: '<path d="M4 20V12h4v8M10 20V5h4v15M16 20V9h4v11M2.5 20h19"/>',
  play: '<rect x="6.5" y="3" width="11" height="18" rx="2"/><path d="M3 6v12M21 6v12M10.6 9.2v5.6l4.2-2.8z"/>', gear: '<path d="M10.3 3h3.4l.5 2.6 1.9 1.1 2.5-.9 1.7 2.9-2 1.7v2.2l2 1.7-1.7 2.9-2.5-.9-1.9 1.1-.5 2.6h-3.4l-.5-2.6-1.9-1.1-2.5.9-1.7-2.9 2-1.7v-2.2l-2-1.7 1.7-2.9 2.5.9 1.9-1.1z"/><circle cx="12" cy="11.5" r="2.8"/>', go: '<path d="m9 5 7 7-7 7"/>' };
function ic(n) { return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`; }
const TABS = [['s-home', 'home', 'ホーム'], ['s-rounds', 'flag', 'ラウンド'], ['s-practice', 'aim', '練習'], ['s-analysis', 'bar', '分析']];
const f1 = x => (Math.round(x * 10) / 10).toFixed(1);
const wd = s => { const m = /^(\d+)\/(\d+)\/(\d+)/.exec(s || ''); return m ? `${+m[2]}/${+m[3]}` : ''; };
function rdName(r) { return String(r.course || 'コース').replace(/ゴルフ(倶楽部|クラブ|コース)|カントリー(倶楽部|クラブ)|カンツリー(倶楽部|クラブ)/g, '').replace(/リゾート/, '').trim() || r.course; }

const _onScreen = onScreen;
onScreen = function (id) {
  _onScreen(id); uiClose();
  const t = TABS.find(x => x[0] === id), bar = $('tabbar'); bar.classList.toggle('show', !!t); document.querySelectorAll('#tabbar button').forEach((b, i) => b.classList.toggle('on', TABS[i][0] === id));
  try {
    if (id === 's-rounds') renderRounds(); if (id === 's-practice') prHome(); if (id === 's-pr-run') prRun(); if (id === 's-cr') { crKill(); crSync(); } if (id === 's-pr-review') prReview();
    if (id === 's-analysis') renderAn(); if (id === 's-plan') plRender(); if (id === 's-settings') setExtra(); if (id === 's-new-round') { $('r-comp').checked = false; $('r-comp-row').style.display = D._backfill ? 'none' : 'flex'; }
  } catch (e) { console.error(e); showErrorBanner(e.message || String(e)); }
};

// ---- ホーム ----
function openRd() { const n = Date.now(); for (let i = D.rounds.length - 1; i >= 0; i--) { const r = D.rounds[i]; if (!r || r.backfill) continue; const t = Date.parse(ymd(r).replace(/\//g, '-')); if (!isNaN(t) && n - t < 2.2 * 864e5 && n - t > -864e5 && r.holes.some(h => !h.result) && (r.holes.some(h => h.result || h.shots.length) || n - t < 1.4 * 864e5)) return i; } return -1; }
function goOnRound(i) { D.ri = i; const r = rnd(), k = r.holes.findIndex(h => !h.result && h.shots.length), j = k >= 0 ? k : r.holes.findIndex(h => !h.result); if (j >= 0 && r.holes.some(h => h.result || h.shots.length)) { D.hi = j; openHole(j); } else go('s-holes'); }
function fullRounds() { return (D.rounds || []).filter(r => r && !r.ref && r.holes.length === 18 && r.holes.every(h => h.result && h.result.score)).sort((a, b) => ymd(a).localeCompare(ymd(b))); }
renderHome = function () {
  const el = $('home'); if (!el) return;
  const oi = openRd(), I = D.rounds.length ? issues() : null, F = fullRounds(), goal = PLAN.goal || 95; let h = '';
  const bs = getBackupStatus();
  if (oi >= 0) { const r = D.rounds[oi], d = r.holes.filter(x => x.result), t = d.reduce((a, x) => a + x.result.score, 0), p = d.reduce((a, x) => a + x.par, 0); h += `<button class="cta" onclick="goOnRound(${oi})">${ic('flag')}<span><b>ラウンドを続ける</b><small>${mvEsc(rdName(r))}　${d.length ? d.length + 'ホール終了' : 'これから'}${d.length ? `　${t - p > 0 ? '＋' : ''}${t - p}` : ''}</small></span>${ic('go')}</button>`; }
  if (PR.cur) h += `<button class="cta${oi >= 0 ? ' sub' : ''}" onclick="prResume()">${ic('aim')}<span><b>練習を続ける</b><small>${prDay(PR.cur.s.at)}　${prCount(PR.cur.s)}球</small></span>${ic('go')}</button>`;
  if (oi < 0) h += `<button class="cta${PR.cur ? ' sub' : ''}" onclick="go('s-new-round')">${ic('flag')}<span><b>ラウンドを始める</b></span>${ic('go')}</button>`;
  if (!PR.cur) h += `<button class="cta sub" onclick="go('s-practice')">${ic('aim')}<span><b>練習を始める</b></span>${ic('go')}</button>`;
  if (!D.rounds.length && !PR.sessions.length) { el.innerHTML = h + `<div class="first"><h2>はじめに</h2><p>「はじめのデータ」を読み込むと、これまでのラウンドと練習、コースの形が入ります。</p><button class="btn btn-p" onclick="$('imp-file').click()">ファイルを読み込む</button></div>`; return; }
  if (I && I.top.length) h += `<div class="sec"><h2>今の課題</h2><span class="sec-n">直近${I.last.length}ラウンド</span></div>` + I.top.map((x, i) => `<div class="iss"><i>${i + 1}</i><button class="iss-m" onclick="issOpen('${x.k}')"><b>${x.n}</b><small>1ラウンドに <strong>${f1(x.v)}打</strong> 余分　${x.up >= .8 ? '増えぎみ' : x.up <= -.8 ? '減りぎみ' : ''}</small></button>${PR_BY[x.k] ? `<button class="iss-p" onclick="PRM=null;go('s-practice')">練習</button>` : ''}</div>`).join('');
  if (F.length) { const L = F.slice(-10), sc = L.map(rdScore), av = F.slice(-5).reduce((a, r) => a + rdScore(r), 0) / Math.min(5, F.length), u = F.filter(r => rdScore(r) < goal).length; h += `<div class="sec"><h2>スコア</h2><span class="sec-n">直近5回の平均 <b>${f1(av)}</b></span></div>${scChart(L, sc, goal)}<div class="sc-n">${goal}を切ったのは${F.length}回のうち<b>${u}回</b>　最少 <b>${Math.min(...F.map(rdScore))}</b></div>`; }
  const lr = D.rounds.map((r, i) => ({ r, i })).filter(x => x.r.holes.some(q => q.result)).sort((a, b) => ymd(b.r).localeCompare(ymd(a.r)))[0], ls = PR.sessions[PR.sessions.length - 1];
  { const L = F[F.length - 1]; if (L) { const P = pmOf(L); h += `<div class="sec"><h2>${PMT()}</h2><span class="sec-n">${wd(ymd(L))}のラウンド</span></div>${pmHtml(L, P, 1)}<div class="sc-n">${P.tmp ? `<b>${P.firm}つ</b>守れました。罰打は、記録が合わないホールがあるので仮です` : P.kept === 4 ? '4つとも守れました' : `4つのうち<b>${P.kept}つ</b>守れました`}</div>`; } }
  { const n = new Date(), m = n.getMonth(), y = m === 11 ? n.getFullYear() : m === 0 ? n.getFullYear() - 1 : 0; if (y && F.filter(r => ymd(r).startsWith(y)).length >= 3) h += `<button class="yrb" onclick="storyYear('${y}')">${contour(y * 7, 9)}<span><small>${y}年</small><b>1年のふりかえり</b></span>${ic('go')}</button>`; }
  h += '<div class="sec"><h2>前回</h2></div>';
  if (lr) h += `<button class="ln" onclick="D.ri=${lr.i};go('s-summary')"><b>${wd(ymd(lr.r))}</b><span>${mvEsc(rdName(lr.r))}</span><em>${rdScore(lr.r)}</em></button><button class="stb" onclick="storyRound(${lr.i})">${ic('play')}<span>このラウンドの物語を見る</span></button>`;
  if (ls) h += `<button class="ln" onclick="prView(${PR.sessions.length - 1})"><b>${prDay(ls.at).replace(/（.*/, '')}</b><span>練習${ls.next ? '　' + mvEsc(ls.next.slice(0, 16)) : ''}</span><em>${prCount(ls)}<small>球</small></em></button>`;
  if (bs && bs.level !== 'ok') h += `<button class="bkn" onclick="bkExport()"><span>${bs.level === 'never' ? 'まだ書き出していません' : bs.days + '日間、書き出していません'}</span><b>バックアップを書き出す</b></button>`;
  el.innerHTML = h; fxRun(el, 'home' + F.length + PR.sessions.length);
};
function scChart(L, sc, goal) {
  const W = 360, H = 150, lo = Math.min(goal - 5, ...sc) - 2, hi = Math.max(goal + 5, ...sc) + 3, x = i => L.length === 1 ? W / 2 : 22 + i * (W - 44) / (L.length - 1), y = v => 24 + (hi - v) / (hi - lo) * (H - 52);
  return `<svg class="chart" data-fx="line" viewBox="0 0 ${W} ${H}" role="img" aria-label="スコアの流れ ${sc.join('、')}"><line x1="0" x2="${W}" y1="${y(goal - .5)}" y2="${y(goal - .5)}" class="gl"/><text x="6" y="${y(goal - .5) + 14}" class="gt">${goal}の線</text><path d="M${sc.map((v, i) => x(i) + ',' + y(v)).join('L')}" class="pl" pathLength="1"/>${sc.map((v, i) => `<g class="pt" style="--i:${i}"><circle cx="${x(i)}" cy="${y(v)}" r="${i === sc.length - 1 ? 5 : 3.5}" class="${v < goal ? 'hit' : ''}"/><text x="${x(i)}" y="${lbY(sc, i, goal) ? y(v) + 17 : y(v) - 9}" class="sv${i === sc.length - 1 ? ' last' : ''}" text-anchor="middle">${v}</text></g><text x="${x(i)}" y="${H - 5}" class="dt" text-anchor="middle">${wd(ymd(L[i]))}</text>`).join('')}</svg>`;
}
function issOpen(k) {
  const I = issues(), x = I && I.all.find(q => q.k === k); if (!x) return;
  uiSheet(`<h3>${x.n}</h3><div class="pdesc">直近${I.last.length}ラウンドで${x.c}回。1ラウンドに${f1(x.v)}打、余分にかかっています。${x.big ? `そのうち0.8打以上の大きなミスは${x.big}回です。` : ''}${x.best !== null ? `<br>よかった2ラウンド（${I.bestR.map(rdScore).join('と')}）では${f1(x.best)}打でした。` : ''}</div>
    <div class="ev">${x.ev.slice().sort((a, b) => b.d.localeCompare(a.d) || b.v - a.v).slice(0, 24).map(e => `<div><small>${wd(e.d)}　${e.h}番</small><span>${mvEsc(e.t)}</span><b>＋${f1(e.v)}</b></div>`).join('')}</div>
    <div class="pdesc">余分な打数は、その距離から上がるまでの、これまでの平均と比べた値です。</div>
    ${k === 'putt' ? '<div class="note"><b>練習</b>打ちっぱなしではできないので、朝の練習グリーンで10歩を5球。1球目の距離だけを見ます。</div>' : `<button class="btn btn-o" onclick="uiClose();PRM=null;go('s-practice')">これを練習する</button>`}<button class="btn btn-g" style="margin-top:8px" onclick="uiClose()">閉じる</button>`);
}

// ---- ラウンド ----
function renderRounds() {
  const oi = openRd(), L = D.rounds.map((r, i) => ({ r, i })).sort((a, b) => ymd(b.r).localeCompare(ymd(a.r)) || b.i - a.i);
  let yr = '';
  $('rounds').innerHTML = (oi >= 0 ? `<button class="cta" onclick="goOnRound(${oi})">${ic('flag')}<span><b>ラウンドを続ける</b><small>${mvEsc(rdName(D.rounds[oi]))}</small></span>${ic('go')}</button>` : '') +
    `<button class="cta${oi >= 0 ? ' sub' : ''}" onclick="go('s-new-round')">${ic('flag')}<span><b>ラウンドを始める</b></span>${ic('go')}</button><button class="cta sub" onclick="go('s-plan')">${ic('aim')}<span><b>ホール攻略を見る</b><small>回る前に、18ホールの番手と狙いを確かめる</small></span>${ic('go')}</button><div class="wub"><span>スタート前の準備</span><button onclick="wuOpen(15)">15分</button><button onclick="wuOpen(30)">30分・打席あり</button></div>
    <div class="sec"><h2>これまでのラウンド</h2><button class="tx" onclick="openBackfillMenu()">後から入れる</button></div>` + (L.length ? L.map(({ r, i }) => {
      const d = r.holes.filter(h => h.result), t = rdScore(r), p = d.reduce((a, h) => a + h.par, 0), y = ymd(r).slice(0, 4), pt = d.reduce((a, h) => a + (h.result.putt || 0), 0); const hd = y !== yr ? `<div class="yr">${yr = y}</div>` : '';
      return hd + `<div class="rl"><button class="rl-m" onclick="loadRound(${i})"><b>${wd(ymd(r))}</b><span>${mvEsc(rdName(r))}${r.ref ? '<i class="tg">参考</i>' : ''}${r.comp ? '<i class="tg">競技</i>' : ''}<small>${d.length < r.holes.length ? d.length + 'ホールまで　' : ''}${d.length ? pt + 'パット' : 'まだ始めていません'}</small></span><em>${t || '−'}<small>${d.length ? (t - p > 0 ? '＋' : '') + (t - p) : ''}</small></em></button><button class="rl-o" aria-label="メニュー" onclick="openRoundMenu(${i})">…</button></div>`;
    }).join('') : '<div class="empty">まだラウンドの記録がありません。</div>');
}
const _startRound = startRound;
startRound = function () { const c = $('r-comp') && $('r-comp').checked && !D._backfill, n = D.rounds.length; if (ST.bad || ST.foreign) { stBar(); gToast('保存を止めているため、始められません'); return; } _startRound(); if (c && D.rounds.length > n) { rnd().comp = true; sv(); } };
const _saveResult = saveResult;
saveResult = function () { const r = rnd(), was = r && r.holes.every(h => h.result); FX.just = D.hi; FX.jr = D.ri; _saveResult(); if (r && !was && r.holes.every(h => h.result)) bkSnap('ラウンドの終わり'); };

// 番手をまとめて直す（ラウンドのメニューから）
const _orm = openRoundMenu;
openRoundMenu = function (ri) { _orm(ri); const m = $('round-menu'); if (!m) return; const s = m.querySelector('.penalty-sheet'), b = document.createElement('button'); b.className = 'btn btn-g menu-btn'; b.textContent = '番手をまとめて直す'; b.onclick = () => { closeRoundMenu(); swapOpen(ri); }; s.insertBefore(b, s.children[4]); };
function swapOpen(ri) {
  const r = D.rounds[ri], n = {}; r.holes.forEach(h => (h.shots || []).forEach(s => { if (s.club) n[s.club] = (n[s.club] || 0) + 1; })); const a = Object.keys(n).sort((x, y) => clubOrder(x) - clubOrder(y));
  if (!a.length) { gToast('番手の記録がないラウンドです'); return; }
  uiSheet(`<h3>番手をまとめて直す</h3><div class="pdesc">${stEsc(ymd(r))}　${stEsc(r.course)}</div><div class="ctit">直す番手</div><div class="tgrp" id="sw-a">${a.map(c => `<div class="tp" data-v="${stEsc(c)}" onclick="pick(this)">${stEsc(c)}（${n[c]}打）</div>`).join('')}</div><div class="ctit">正しい番手</div><div class="tgrp" id="sw-b">${(D.settings.clubs || []).map(c => `<div class="tp" data-v="${stEsc(c)}" onclick="pick(this)">${stEsc(c)}</div>`).join('')}</div><button class="btn btn-p" onclick="swapGo(${ri})">直す</button><button class="btn btn-g" style="margin-top:8px" onclick="uiClose()">やめる</button>`);
}
async function swapGo(ri) { const a = $('sw-a').querySelector('.on'), b = $('sw-b').querySelector('.on'); if (!a || !b || a.dataset.v === b.dataset.v) { gToast('番手を2つ選んでください'); return; } const f = a.dataset.v, t = b.dataset.v; await bkSnap('番手を直す前'); let n = 0; D.rounds[ri].holes.forEach(h => (h.shots || []).forEach(s => { if (s.club === f) { s.club = t; n++; } })); if (sv()) { EX.reset(); uiClose(); gToast(`${f}を${t}に直しました（${n}打）`); } }

// ---- キャディの行と紙 ----
function cdLine(o, tg) { return o.no ? `<div class="cd-m no">${o.no}</div>` : `<div class="cd-m"><b>${mvEsc(o.club)}</b><span>${o.aim}${o.av.length ? `<small>${mvEsc(o.av[0])}に注意</small>` : ''}</span><em>${o.rem}<small>Y</small></em></div>`; }
var _cdK = '';
function cdRow(force) {
  const box = $('h1-cd'), r = rnd(), h = r && hole(); if (!box || !h) return;
  const st = h.result ? null : cdNow(r, h), T = goalSplit(r); let top = '';
  const gh = PLAN.gh ? ghostOf(r) : null;
  if (gh) top = `<button class="cd-t" onclick="ghTog()"><span>前回${gh.tot}の自分 <b>${gh.at[r.holes.indexOf(h)]}</b></span><span>${gh.n ? `ここまで <b>${sg(gh.df)}</b>` : wd(gh.d)}</span></button>`;
  else if (T) { const d = r.holes.reduce((a, x, i) => x.result ? a + x.result.score - T[i] : a, 0), n = r.holes.filter(x => x.result).length; top = `<button class="cd-t" onclick="ghTog()"><span>このホールの目標 <b>${T[r.holes.indexOf(h)]}</b></span>${n ? `<span>ここまでの差 <b>${d > 0 ? '＋' : ''}${d}</b></span>` : ''}</button>`; }
  const o = r.comp ? { no: '競技のラウンドです。番手と狙いは出しません' } : st ? cdGet(st) : null, k = top + (o ? JSON.stringify([o.no, o.club, o.aim, o.rem, o.av]) : '');
  if (!force && k === _cdK) return; _cdK = k;
  box.innerHTML = top + (o ? `<button class="cd-b" onclick="${r.comp ? 'compOff()' : 'cdOpen()'}">${cdLine(o)}${o.no ? '' : ic('go')}</button>` : '');
}
function ghTog() { const r = rnd(), g = ghostOf(r); if (!g) { gToast('同じホールを前に回った記録があると、前回の自分との差も出せます'); return; } PLAN.gh = PLAN.gh ? 0 : 1; planSave(); cdRow(true); }
function compOff() { const r = rnd(), end = r.holes.every(h => h.result); if (!confirm(end ? 'このラウンドの競技の印を外しますか？' : 'まだラウンドの途中です。競技の間に番手や狙いの提案を使うと、規則の違反になることがあります。\n競技ではなくなったときだけ外してください。外しますか？')) return; delete r.comp; sv(); h1Render(); }
function cdOpen() { const r = rnd(), h = hole(); if (r.comp) return; const st = cdNow(r, h); if (st) cdSheet(st); }
var CDS = null;
function cdSheet(st) {
  CDS = st; const { r, h } = st; if (r.comp) return; const o = cdGet(st), H = cdHist(r, h), P = plHole(r, h), F = P.f || [], S = shHole(r, h), par3 = (h.par || 4) === 3;
  const g = S && S.green.length > 1 ? (o.grn || shGreen(r, h, S, null)).side : '';
  let b = o.no ? `<div class="pdesc">${o.no}</div>` : `<div class="cs-top"><b>${mvEsc(o.club)}</b><span>${o.aim}<small>残り${o.rem}Y${o.next ? `　打った後およそ${o.next}Y` : ''}</small></span></div>
    <dl class="cs">${o.av.length ? `<dt>注意</dt><dd>${o.av.map(mvEsc).join('、')}</dd>` : ''}<dt>理由</dt><dd>${mvEsc(o.why)}</dd>${o.alt ? `<dt>別の案</dt><dd>${mvEsc(o.alt.club)}　${o.close ? '候補の差は小さいです' : `上がるまでの目安が${f1(Math.max(.1, o.alt.d))}打多い`}</dd>` : ''}<dt>記録の量</dt><dd>${o.vol}（${o.near ? '近い距離の打 およそ' : ''}${o.n}打${o.near ? '分' : ''}${S ? '、コースの形あり' : ''}）</dd></dl>
    <details><summary>詳しく</summary><table class="ui-tb"><tr><th>番手</th><th>上がるまでの目安</th><th>記録</th></tr>${o.list.map(x => `<tr><td><b>${mvEsc(x.c)}</b></td><td>${f1(x.e)}打</td><td>${x.n}打</td></tr>`).join('')}</table><div class="ui-mini">これまでの${exGet().holes}ホールの記録から計算した目安です。同じホールの打も含むので、細かい差は当てになりません。${o.f4 === -1 ? 'OBのときは、前4と打ち直しをこれまでの割合で見込んでいます（前4は未確認）。' : ''}${o.wet ? '池に入ったときは、ラフとフェアウェイの半々から打つと仮定しています。' : ''}</div></details>`;
  const T = [['右OB', '右OB'], ['左OB', '左OB'], ['右の池', '右の池'], ['左の池', '左の池'], ['手前の池', '手前の池']], f4 = front4(r, h);
  b += `${g ? `<div class="ctit">グリーン</div><div class="tgrp">${S.green.map(x => `<div class="tp${x.side === g ? ' on' : ''}" onclick="cdGs('${x.side}')">${x.side}</div>`).join('')}</div>` : ''}
    <div class="ctit">このホールの印（次からも使います）</div><div class="tgrp">${T.map(([v, n]) => `<div class="tp${F.includes(v) ? ' on' : ''}" onclick="cdFl('${v}')">${n}</div>`).join('')}${par3 ? '' : `<div class="tp${f4 === 1 ? ' on' : ''}" onclick="cdF4()">${f4 === 1 ? '前4あり' : f4 === 0 ? '前4なし' : '前4 未確認'}</div>`}</div>
    <input type="text" id="cs-memo" maxlength="60" placeholder="このホールのメモ" value="${stEsc(P.m || '')}" onchange="cdMemo(this.value)">
    ${H.length ? `<div class="ctit">これまでのこのホール</div>${H.slice(0, 5).map(x => `<div class="hs"><small>${wd(x.d)}</small><b>${x.s}</b><span>${x.p}パット${x.club ? '　' + mvEsc(x.club) : ''}${x.ob.length ? '　' + x.ob.map(mvEsc).join('・') : ''}</span></div>`).join('')}` : ''}
    <button class="btn btn-p" style="margin-top:12px" onclick="uiClose()">閉じる</button>`;
  uiSheet(`<h3>${h.origNum || h.num}番　PAR${h.par}${h.dist ? '　' + h.dist + 'Y' : ''}</h3>` + b);
}
function cdRe() { CD.memo = {}; planSave(); const y = $('ui-ov').firstChild.scrollTop; cdSheet(CDS); $('ui-ov').firstChild.scrollTop = y; const a = document.querySelector('.screen.active'); if (a.id === 's-h1') cdRow(true); if (a.id === 's-plan') plRender(); }
function plSet(f) { const k = hk(CDS.r, CDS.h), p = PLAN.holes[k] = PLAN.holes[k] || {}; f(p); if (!(p.f || []).length) delete p.f; if (!p.m) delete p.m; if (!Object.keys(p).length) delete PLAN.holes[k]; }
function cdFl(v) { plSet(p => { p.f = p.f || []; const i = p.f.indexOf(v); if (i >= 0) p.f.splice(i, 1); else p.f.push(v); }); cdRe(); }
function cdF4() { const n = front4(CDS.r, CDS.h); plSet(p => { p.f4 = n === 1 ? 0 : 1; }); cdRe(); }
function cdMemo(t) { plSet(p => { p.m = t.trim(); }); planSave(); }
function cdGs(s) { PLAN.gs = PLAN.gs || {}; PLAN.gs[gsKey(CDS.r, CDS.h)] = s; const k = Object.keys(PLAN.gs); if (k.length > 60) k.slice(0, k.length - 60).forEach(x => delete PLAN.gs[x]); cdRe(); }
const _h1Render = h1Render;
h1Render = function () { _h1Render(); try { cdRow(true); } catch (e) { console.error(e); } };
setInterval(() => { try { const a = document.querySelector('.screen.active'); if (a && a.id === 's-h1' && !document.hidden && !$('h1-ov').classList.contains('show')) cdRow(false); } catch (e) {} }, 4000);

// ---- ホール攻略 ----
var PLV = { c: '', a: 0, b: 1 };
function plRound(c, a, b) { const H = []; [a, b].forEach(k => { const q = c.courses[k]; if (q) q.holes.forEach(h => H.push({ num: H.length + 1, par: h.par, dist: h.dist, shots: [], result: null, courseLabel: q.name, origNum: h.num })); }); return { course: c.name, courseId: c.id, date: '', time: 'plan', holes: H }; }
function plRender() {
  const used = {}; D.rounds.forEach(r => { const k = cidOf(r); if (k) used[k] = Math.max(used[k] || 0, Date.parse(ymd(r).replace(/\//g, '-')) || 1); });
  const CS = FUKUOKA.filter(c => c.courses && c.courses.length && c.courses[0].holes.length).sort((a, b) => (used[b.id] || 0) - (used[a.id] || 0));
  if (!PLV.c) PLV.c = CS[0].id; const c = CS.find(x => x.id === PLV.c) || CS[0]; if (PLV.a >= c.courses.length) PLV.a = 0; if (PLV.b >= c.courses.length) PLV.b = c.courses.length > 1 ? 1 : -1;
  const op = (s, n) => c.courses.map((q, i) => `<option value="${i}"${i === s ? ' selected' : ''}>${q.name}</option>`).join('') + (n ? `<option value="-1"${s === -1 ? ' selected' : ''}>なし</option>` : '');
  const r = plRound(c, PLV.a, PLV.b), T = goalSplit(r), enough = Object.values(exGet().clubs).some(x => x.n >= 8); PLV.r = r; let lab = '';
  $('plan').innerHTML = `<select onchange="PLV={c:this.value,a:0,b:1};plRender()">${CS.map(x => `<option value="${x.id}"${x.id === c.id ? ' selected' : ''}>${x.name}</option>`).join('')}</select>${c.courses.length > 1 ? `<div class="row2"><select onchange="PLV.a=+this.value;plRender()">${op(PLV.a)}</select><select onchange="PLV.b=+this.value;plRender()">${op(PLV.b, true)}</select></div>` : ''}
    <div class="ui-mini">${T ? `目標は${(PLAN.goal || 95) - 1}打。むずかしいホールに多めに割り振っています。` : ''}${enough ? '' : '記録が増えると、番手が出ます。'}</div>
    ${r.holes.map((h, i) => { const o = cdGet({ r, h, rem: h.dist, lie: 'tee', tee: true, pos: null }), P = plHole(r, h), hd = h.courseLabel !== lab ? `<div class="yr">${mvEsc(lab = h.courseLabel)}</div>` : ''; return hd + `<button class="ph" onclick="plOpen(${i})"><i>${h.origNum}</i><span class="ph-a"><small>PAR${h.par}　${h.dist ? h.dist + 'Y' : '距離なし'}</small>${o.no ? `<em>${h.dist ? '記録不足で番手は未表示' : '距離を入れると番手が出ます'}</em>` : `<b>${plPath(r, h, o)}</b><em>${o.aim}${o.av[0] ? '　' + mvEsc(o.av[0]) + 'に注意' : ''}</em>`}${P.m ? `<em class="mm">${mvEsc(P.m)}</em>` : ''}</span>${T ? `<strong>${T[i]}</strong>` : ''}</button>`; }).join('')}
    <div class="ui-mini">距離はレギュラーティーの登録の値です。番手は本人のこれまでの記録から出した目安で、当日の風や調子は入っていません。</div>`;
}
function plPath(r, h, o) { const L = [o.club]; let n = o.next, k = 0; while (n > 12 && k++ < 3) { const q = cdGet({ r, h, rem: n, lie: 'fw', tee: false, pos: null }); if (q.no) break; L.push(q.club); n = q.next; } return L.map(mvEsc).join(' <u>›</u> '); }
function plOpen(i) { const r = PLV.r, h = r.holes[i]; cdSheet({ r, h, rem: h.dist, lie: 'tee', tee: true, pos: null }); }

// ---- 分析 ----
function renderAn() {
  const el = $('an'), C = exGet(), I = issues(); if (!I) { el.innerHTML = '<div class="empty">1打ごとの記録があるラウンドが入ると、分析が出ます。</div>' + renderHomeStats(); return; }
  const mx = Math.max(1, ...I.all.map(x => Math.max(x.v, x.best || 0))), sg = shortGame(I.last), sa = shortGame(lsRounds()), F0 = fullRounds();
  let h = `<div class="sec"><h2>どこで打数が増えているか</h2><span class="sec-n">直近${I.last.length}ラウンド</span></div><div data-fx="bars">${I.all.map((x, i) => `<button class="ls" style="--i:${i}" onclick="issOpen('${x.k}')"><span>${x.n}</span><i><u style="width:${x.v / mx * 100}%"></u>${x.best !== null ? `<s style="left:${Math.min(99, x.best / mx * 100)}%"></s>` : ''}</i><b>${f1(x.v)}</b></button>`).join('')}</div><div class="ui-mini">1ラウンド当たりの余分な打数。${I.all[0].best !== null ? `縦の線は、よかった2ラウンド（${I.bestR.map(rdScore).join('と')}）のとき。` : ''}</div>`;
  h = oddsHtml() + (F0.length >= 5 ? `<div class="sec"><h2>${PMT()}</h2><span class="sec-n">${wd(ymd(F0[F0.length - 1]))}のラウンド</span></div>${pmHtml(F0[F0.length - 1])}<div class="ui-mini">ボギーオンは、PARより1打多い打数までにグリーンに乗ったホール（PAR4なら3打まで）。</div>${pmTable()}` : '') + h + rangeHtml();
  if (sg) h += `<div class="sec"><h2>110ヤード以内</h2></div><div class="sgx"><b>${sg.avg.toFixed(2)}<small>打</small></b><span>入ってから上がるまで<br>1打で乗せて2パットなら3打<br>全部のラウンドでは${sa.avg.toFixed(2)}打</span></div><div class="ui-mini">直近${I.last.length}ラウンドの${sg.n}ホール。</div>`;
  const cl = Object.entries(C.clubs).filter(([c, o]) => o.n >= 3 && o.med).sort((a, b) => clubOrder(a[0]) - clubOrder(b[0])), mh = Math.max(...cl.map(([, o]) => o.hi), 1);
  h += dspHtml() + `<div class="sec"><h2>番手の実力</h2><span class="sec-n">ミスも含む</span></div>${cl.map(([c, o]) => { const T = o.dir.左 + o.dir.真ん中 + o.dir.右 || 1; return `<div class="cb"><b>${mvEsc(c)}</b><div><i><u style="left:${o.lo / mh * 100}%;width:${Math.max(2, (o.hi - o.lo) / mh * 100)}%"></u><s style="left:${o.med / mh * 100}%"></s></i><small>${o.lo}〜${o.hi}Y　左${Math.round(o.dir.左 / T * 100)} 中${Math.round(o.dir.真ん中 / T * 100)} 右${Math.round(o.dir.右 / T * 100)}%${o.tr ? '　<b>OB・池 ' + o.tr + '</b>' : ''}</small></div><em>${o.med}<small>${o.n}打</small></em></div>`; }).join('')}<div class="ui-mini">帯は10打のうち6打が入る範囲、線は真ん中の値。グリーンを狙った打は、その距離に合わせて打った値も入ります。${(D.rounds || []).some(r => r.holes.some(x => (x.shots || []).some(s => s.club === '3W'))) && clubNorm('3W') === '5W' ? '3Wの記録は5Wとして数えています。' : ''}</div>`;
  h += prVsRd() + renderWedgeCard(C.rec.map(q => q.s)) + `<div class="sec"><h2>ラウンドのまとめ</h2></div>` + renderHomeStats() +
    `<button class="btn btn-p" style="margin-top:14px" onclick="txCopy(aiText())">AIに相談する文をコピー</button><div class="ui-mini">ClaudeやChatGPTに貼ると、記録をもとに相談できます。同伴者の名前と位置は入りません。</div>`;
  el.innerHTML = h; const sc = $('hist-scroll'); if (sc) sc.scrollLeft = sc.scrollWidth;
  dspDraw(); fxRun(el, 'an' + F0.length); const dq = $('dsp'); if (dq && !FX.off && window.IntersectionObserver) { const io = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { io.disconnect(); if (!FX.seen.dsp) { FX.seen.dsp = 1; dspGo(); } } }, { threshold: .35 }); io.observe(dq); }
}
toggleHomeAnalysis = function () { _homeAnalysisOpen = !_homeAnalysisOpen; const a = document.querySelector('.screen.active'); if (a && a.id === 's-analysis') { const b = a.querySelector('.scr'), y = b.scrollTop; renderAn(); b.scrollTop = y; } };
const _spd = setHomePeriodSel; setHomePeriodSel = function () { const r = _spd.apply(this, arguments); const a = document.querySelector('.screen.active'); if (a && a.id === 's-analysis') renderAn(); return r; };
function prVsRd() {
  const A = PR.sessions.flatMap(s => s.blocks.flatMap(b => b.shots.map(x => ({ c: x.club || b.club, k: b.kind, g: b.game, x })))), ng = A.filter(q => q.g).length, S = PLAN.pg === 0 ? A.filter(q => !q.g) : A; if (!A.length) return ''; const C = exGet();
  const pc = (a, b) => b ? Math.round(a / b * 100) + '%' : '−', row = (n, a, an, b, bn) => `<tr><td>${n}</td><td><b>${a}</b><small>${an}球</small></td><td><b>${b}</b><small>${bn}打</small></td></tr>`;
  const dr = S.filter(q => q.c === 'DR'), dz = dr.filter(q => typeof q.x.dir === 'number'), R = C.clubs.DR, RT = R ? R.dir.左 + R.dir.真ん中 + R.dir.右 : 0, ir = S.filter(q => q.k === 'I' && q.x.hit), ri = C.rec.filter(q => clubCls(q.club) === 'I' && (q.s.eval || (q.s.misses || []).length)), we = S.filter(q => q.k === 'S'), wh = we.filter(q => q.x.hit), wr = C.rec.filter(q => clubCls(q.club) === 'S' && q.rem >= 25 && q.rem <= 115), duff = q => (q.s.misses || []).some(m => /ダフリ|トップ|シャンク|チョロ|ザックリ/.test(m));
  return `<div class="sec"><h2>練習とラウンド</h2>${ng ? `<button class="tx" onclick="PLAN.pg=PLAN.pg===0?1:0;planSave();const e=$('an'),y=e.scrollTop;renderAn();e.scrollTop=y">${PLAN.pg === 0 ? '遊びも入れる' : '遊びを除く'}</button>` : '<span class="sec-n">混ぜずに並べる</span>'}</div><table class="ui-tb vs"><tr><th></th><th>練習</th><th>ラウンド</th></tr>${dz.length ? row('DR 真ん中', pc(dz.filter(q => q.x.dir === 0).length, dz.length), dz.length, R ? pc(R.dir.真ん中, RT) : '−', RT) + row('DR 右', pc(dz.filter(q => q.x.dir > 0).length, dz.length), dz.length, R ? pc(R.dir.右, RT) : '−', RT) : ''}${ir.length ? row('アイアンの大ミス', pc(ir.filter(q => /ダフリ|トップ|シャンク/.test(q.x.hit)).length, ir.length), ir.length, pc(ri.filter(duff).length, ri.length), ri.length) : ''}${we.length ? row('ウェッジの大ミス', pc(wh.filter(q => /ダフリ|トップ|シャンク/.test(q.x.hit)).length, wh.length), wh.length, pc(wr.filter(duff).length, wr.length), wr.length) + row('ウェッジ<small class="bl">ちょうど／グリーンに乗った</small>', pc(we.filter(q => q.x.res === 'ちょうど').length, we.filter(q => q.x.res).length), we.filter(q => q.x.res).length, pc(wr.filter(q => q.on).length, wr.length), wr.length) : ''}</table><div class="ui-mini">練習場の「やや右」以上を右と数えています。ラウンドの方向は、左・真ん中・右の3つの記録です。大ミスは、ダフリ・トップ・シャンクなど。</div>`;
}
function aiText() {
  const I = issues(), C = exGet(), F = fullRounds().slice(-8), s = PR.sessions[PR.sessions.length - 1], sg = I && shortGame(I.last);
  return `ゴルフの記録です。結論から短く、次の練習と次のラウンドで何をすればよいか教えてください。記録にない事は推測と書いてください。\n目標：${PLAN.goal || 95}を切る\n\n【スコア】${F.map(r => `${wd(ymd(r))} ${rdScore(r)}`).join('、')}\n` + (I ? `\n【余分な打数（直近${I.last.length}ラウンド、1ラウンド当たり。本人の平均との比べ）】\n${I.all.map(x => `・${x.n} ${f1(x.v)}打（${x.c}回）${x.best !== null ? `、よかった2ラウンドは${f1(x.best)}打` : ''}`).join('\n')}\n` : '') + (sg ? `\n【110ヤード以内】入ってから上がるまで平均${sg.avg.toFixed(2)}打（${sg.n}ホール）\n` : '') + `\n【番手】（真ん中の値、10打のうち6打の範囲、打ち出し左・中・右、OBなど）\n${Object.entries(C.clubs).filter(([, o]) => o.n >= 3).sort((a, b) => clubOrder(a[0]) - clubOrder(b[0])).map(([c, o]) => `・${c} ${o.med}Y（${o.lo}〜${o.hi}）${o.dir.左}・${o.dir.真ん中}・${o.dir.右}　OBなど${o.tr}　${o.n}打`).join('\n')}\n` + (s ? '\n' + prText(s) : '');
}

// ---- 設定 ----
function setExtra() {
  const g = $('set-goal'); if (g) g.innerHTML = [110, 105, 100, 95, 90, 85].map(v => `<div class="tp${(PLAN.goal || 95) === v ? ' on' : ''}" onclick="PLAN.goal=${v};planSave();CD.memo={};setExtra()">${v}</div>`).join('');
  const m = $('set-fx'); if (m) m.innerHTML = [[1, '動かす'], [0, '止める']].map(([v, n]) => `<div class="tp${(PLAN.fx === 0 ? 0 : 1) === v ? ' on' : ''}" onclick="PLAN.fx=${v};planSave();fxMode();setExtra()">${n}</div>`).join('');
  const t = $('set-dev'); if (t && !$('gl-open') && window.glOpen) { const b = document.createElement('button'); b.id = 'gl-open'; b.className = 'btn btn-g'; b.textContent = '位置と地図の試し'; b.onclick = window.glOpen; t.appendChild(b); }
}

// ---- 始まり ----
function appStart() {
  $('tabbar').innerHTML = TABS.map(([id, i, n]) => `<button onclick="go('${id}')">${ic(i)}<span>${n}</span></button>`).join('');
  document.querySelectorAll('.hdr-home').forEach(b => { b.innerHTML = ic('home'); });
  stLoadExtra(); fxMode(); prBind(); crBind(); stBar();
  const rb = $('test-ribbon'); if (rb) rb.remove();
  $('app-version').textContent = `ゴルフ ${APP_VERSION}（試し版）`;
  go('s-home');
  shLoad().then(() => { CD.memo = {}; const a = document.querySelector('.screen.active'); if (a && a.id === 's-h1') cdRow(true); });
  if (ST.bad) stRescue(); else bkList().then(L => { if (!L[0] || Date.now() - L[0].id > 20 * 36e5) bkSnap('自動'); });
  swStart();
}
const _svx = sv; sv = function () { EX.reset(); return _svx(); };
appStart();
