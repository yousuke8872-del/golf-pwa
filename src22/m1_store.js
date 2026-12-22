// =====================================================================
// v21 2026/12/23 Claude（ChatGPTと設計）：保存の守り・自動の控え・まとめたバックアップ
// 設計図「完成版の設計図（ラウンド・練習・キャディを1つに）」の3
// =====================================================================
const K_PR = KEY + '_practice', K_PRD = KEY + '_practice_draft', K_PLAN = KEY + '_plan';
var ST = { bad: null, foreign: false, failing: false, lastRaw: null, prBad: false, planBad: false };
var PR = { sessions: [], cur: null, sel: null };
var PLAN = { v: 1, holes: {}, goal: 95, balls: 60 };

function stEsc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function stParse(raw, ok) { if (raw === null || raw === undefined || raw === '') return { empty: true }; try { const v = JSON.parse(raw); return ok(v) ? { v } : { err: '中身の形が違います' }; } catch (e) { return { err: '保存した文字が途中で切れているか、壊れています' }; } }

// 読み込み。読めないときは、空で上書きしないように保存を止める
loadData = function () {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch (e) { ST.bad = { key: KEY, err: '保存の場所を開けません', raw: null }; return; }
  const r = stParse(raw, v => v && typeof v === 'object' && !Array.isArray(v) && (v.rounds === undefined || Array.isArray(v.rounds)));
  if (r.err) { ST.bad = { key: KEY, err: r.err, raw }; return; }
  if (r.v) {
    if (r.v.rounds) D.rounds = r.v.rounds;
    if (r.v.settings) D.settings = Object.assign(D.settings, r.v.settings);
    if (Array.isArray(r.v.trash)) D.trash = r.v.trash;
  }
  ST.lastRaw = raw;
  try { normalizeScores(); } catch (e) {}
  purgeTrash();
};
// 保存。成功したときだけ true
sv = function () {
  if (ST.bad) { stBar(); return false; }
  if (ST.foreign) { stBar(); return false; }
  normalizeScores();
  const raw = JSON.stringify({ rounds: D.rounds, settings: D.settings, trash: D.trash });
  if (!stPut(KEY, raw)) return false;
  ST.lastRaw = raw;
  return true;
};
function stPut(key, raw) {
  try {
    localStorage.setItem(key, raw);
    if (localStorage.getItem(key) !== raw) throw new Error('書いた内容と読んだ内容が違います');
    if (ST.failing) { ST.failing = false; stBar(); }
    return true;
  } catch (e) { ST.failing = /quota/i.test((e && (e.name + e.message)) || '') ? '保存の空きがありません' : 'iPhoneの保存の場所に書けません'; stBar(); return false; }
}
// いくつかの場所へまとめて書く。全部書けて同じ物が読めたときだけ 'ok'。だめなら全部を元に戻し、戻ったかも確かめる（'back'＝元のまま、'broken'＝戻しきれない）
function stPutAll(pairs, old) {
  const wr = (k, v) => { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, v); };
  const eq = L => L.every(([k, v]) => { try { return localStorage.getItem(k) === (v === undefined ? null : v); } catch (e) { return false; } });
  try { pairs.forEach(([k, v]) => wr(k, v)); if (eq(pairs)) return 'ok'; } catch (e) {}
  // 空きが足りないときのため、先に短くなるものから戻す
  for (let n = 0; n < 2 && !eq(old); n++) { old.slice().sort((a, b) => (a[1] || '').length - (b[1] || '').length).forEach(([k, v]) => { try { wr(k, v); } catch (e) {} }); }
  return eq(old) ? 'back' : 'broken';
}
function stRawAll() { return [KEY, K_PR, K_PRD, K_PLAN].map(k => [k, localStorage.getItem(k)]); }   // 読めなければ例外（呼ぶ側で始めない）
function stGet(k) { try { return localStorage.getItem(k); } catch (e) { ST.bad = ST.bad || { key: k, err: '保存の場所を開けません', raw: null }; return null; } }
function stLoadExtra() {
  const p = stParse(stGet(K_PR), v => v && Array.isArray(v.sessions));
  if (p.err) ST.prBad = p.err; else if (p.v) PR.sessions = p.v.sessions.filter(s => s && Array.isArray(s.blocks)).map(s => { s.blocks = s.blocks.filter(Boolean); s.blocks.forEach(b => { if (!Array.isArray(b.shots)) b.shots = []; }); return s; });
  const d = stParse(stGet(K_PRD), v => v && v.s && Array.isArray(v.s.blocks));
  if (d.v) {
    // 確定した練習の下書きが消し切れずに残っていたら、続きとして出さない
    const f = PR.sessions.find(s => s.id && s.id === d.v.s.id), n = s => s.blocks.reduce((a, b) => a + (b.shots || []).length, 0);
    if (f && n(f) >= n(d.v.s)) { try { localStorage.removeItem(K_PRD); } catch (e) {} } else PR.cur = d.v;
  } else if (d.err) ST.prBad = '途中の練習：' + d.err;
  const g = stParse(stGet(K_PLAN), v => v && typeof v === 'object' && v.holes);
  if (g.v) PLAN = Object.assign(PLAN, g.v); else if (g.err) ST.planBad = g.err;
}
function prSave() { if (ST.prBad || ST.foreign) { stBar(); return false; } return stPut(K_PR, JSON.stringify({ v: 1, sessions: PR.sessions })); }
function prDraft() {
  if (ST.prBad || ST.foreign) { stBar(); return false; }
  if (!PR.cur) { try { localStorage.removeItem(K_PRD); return localStorage.getItem(K_PRD) === null; } catch (e) { return false; } }
  PR.cur.at = new Date().toISOString();
  return stPut(K_PRD, JSON.stringify(PR.cur));
}
function planSave() { if (ST.planBad || ST.foreign) { stBar(); return false; } return stPut(K_PLAN, JSON.stringify(PLAN)); }

// 画面の上の知らせの帯（保存できない・別の画面で変わった・新しい版）
function stBar() {
  let b = $('st-bar');
  const rows = [];
  if (ST.bad || ST.prBad || ST.planBad) rows.push(['ng', '保存した記録を読めませんでした。元の記録を守るため、保存を止めています。', [['直し方を見る', 'stRescue()']]]);
  if (ST.failing) rows.push(['ng', '保存できませんでした（' + stEsc(ST.failing) + '）。今の画面を閉じずに、書き出してください。', [['書き出す', 'bkExport()']]]);
  if (ST.foreign) rows.push(['ng', '別の画面で記録が変わりました。上書きを防ぐため、この画面の保存を止めています。', [['開き直す', 'location.reload()']]]);
  if (ST.update) rows.push(['up', '新しい版があります。', [['切り替える', 'swApply()'], ['あとで', 'ST.update=false;stBar()']]]);
  if (!rows.length) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('div'); b.id = 'st-bar'; document.body.appendChild(b); }
  b.innerHTML = rows.map(([c, t, bt]) => `<div class="st-row ${c}"><span>${t}</span>${bt.map(([n, f]) => `<button onclick="${f}">${n}</button>`).join('')}</div>`).join('');
}
window.addEventListener('storage', e => {
  if ([KEY, K_PR, K_PRD, K_PLAN].includes(e.key) && e.newValue !== e.oldValue) { ST.foreign = true; stBar(); }
});

// 自動の控え（IndexedDB）。12世代
const BK_DB = KEY + '_bak', BK_MAX = 12;
function bkDb() { return new Promise((res, rej) => { try { const q = indexedDB.open(BK_DB, 1); q.onupgradeneeded = () => { q.result.createObjectStore('snap', { keyPath: 'id' }); }; q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); } catch (e) { rej(e); } }); }
async function bkList() { try { const db = await bkDb(); return await new Promise((res, rej) => { const q = db.transaction('snap').objectStore('snap').getAll(); q.onsuccess = () => res((q.result || []).sort((a, b) => b.id - a.id)); q.onerror = () => rej(q.error); }); } catch (e) { return []; } }
async function bkSnap(why) {
  const o = { id: Date.now(), why, main: localStorage.getItem(KEY), pr: localStorage.getItem(K_PR), prd: localStorage.getItem(K_PRD), plan: localStorage.getItem(K_PLAN) };
  if (!o.main && !o.pr && !o.prd && !o.plan) return false;
  try {
    const L = await bkList();
    if (L[0] && L[0].main === o.main && L[0].pr === o.pr && L[0].plan === o.plan && L[0].prd === o.prd) return true;
    if (L[0] && o.id <= L[0].id) o.id = L[0].id + 1;
    const db = await bkDb();
    await new Promise((res, rej) => { const tx = db.transaction('snap', 'readwrite'), s = tx.objectStore('snap'); s.put(o); L.slice(BK_MAX - 1).forEach(x => s.delete(x.id)); tx.oncomplete = res; tx.onerror = () => rej(tx.error); });
    return true;
  } catch (e) { return false; }
}
function bkCount(o) { const n = { r: 0, p: 0 }; try { n.r = (JSON.parse(o.main || '{}').rounds || []).length; } catch (e) { n.r = -1; } try { n.p = (JSON.parse(o.pr || '{}').sessions || []).length; } catch (e) { n.p = -1; } return n; }
async function stRescue() {
  const L = await bkList();
  uiSheet(`<h3>記録を守っています</h3><div class="pdesc">${ST.bad ? stEsc(ST.bad.err) : ST.prBad ? '練習の記録：' + stEsc(ST.prBad) : ST.planBad ? '攻略の印：' + stEsc(ST.planBad) : '今は異常はありません。'}<br>元の記録は消していません。先に書き出してから、控えに戻してください。</div>
    <button class="btn btn-p" onclick="stRawOut()">元の記録をそのまま書き出す</button>
    <div class="ctit" style="margin:16px 0 6px">自動の控えに戻す</div>
    ${L.length ? L.map(o => { const n = bkCount(o); return `<button class="ui-line" onclick="bkBack(${o.id})"><b>${new Date(o.id).toLocaleString('ja-JP', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</b><span>${stEsc(o.why)}　ラウンド${n.r < 0 ? '？' : n.r}・練習${n.p < 0 ? '？' : n.p}</span></button>`; }).join('') : '<div class="pdesc">控えはまだありません。</div>'}
    <button class="btn btn-g" style="margin-top:12px" onclick="uiClose()">閉じる</button>`);
}
function stRawOut() {
  const o = { format: 'golf-raw-rescue', at: new Date().toISOString(), version: APP_VERSION, raw: {} };
  [KEY, K_PR, K_PRD, K_PLAN].forEach(k => { try { o.raw[k] = localStorage.getItem(k); } catch (e) {} });
  if (dlText('golf-rescue-' + tsName() + '.json', JSON.stringify(o))) ST.rawOut = true;
}
async function bkBack(id) {
  const o = (await bkList()).find(x => x.id === id); if (!o) return;
  const n = bkCount(o);
  const sick = stParse(o.main, v => v && typeof v === 'object').err || stParse(o.pr, v => v && Array.isArray(v.sessions)).err || stParse(o.prd, v => v && v.s && Array.isArray(v.s.blocks)).err || stParse(o.plan, v => v && v.holes).err;
  if (n.r < 0 || n.p < 0 || sick) { gToast('この控えも読めません。別の控えを選んでください'); return; }
  if (ST.bad && !ST.rawOut) { gToast('先に「元の記録をそのまま書き出す」を押してください'); return; }
  if (!confirm(`${new Date(o.id).toLocaleString('ja-JP')} の控えに戻します。\nラウンド${n.r}件・練習${n.p}件になります。\n今の状態も控えに残します。よろしいですか？`)) return;
  if (!ST.bad && !(await bkSnap('控えに戻す前'))) { if (!confirm('今の状態の控えを取れませんでした。それでも戻しますか？')) return; }
  let old; try { old = stRawAll(); } catch (e) { alert('今の記録を読めないので、戻すのを止めました。'); return; }
  const was = ST.foreign; ST.foreign = true;   // 開き直すまでの間に、今の画面の古い記録で上書きしない
  const z = stPutAll([[KEY, o.main], [K_PR, o.pr], [K_PRD, o.prd], [K_PLAN, o.plan]], old);
  if (z === 'ok') { location.reload(); return; }
  if (z === 'back') { ST.foreign = was; alert('戻せませんでした。元の状態のままです。'); return; }
  stBroken(old);
}

// 書き出し（1つのファイルに全部）
function tsName() { const n = new Date(), p = x => String(x).padStart(2, '0'); return `${n.getFullYear()}${p(n.getMonth() + 1)}${p(n.getDate())}-${p(n.getHours())}${p(n.getMinutes())}`; }
function dlText(name, txt) {
  try { const u = URL.createObjectURL(new Blob([txt], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = name; a.style.display = 'none'; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(u); }, 60000); return true; }
  catch (e) { alert('書き出せませんでした：' + e.message); return false; }
}
async function bkPack() {
  let geo = [];
  try { geo = (await mvIdbAll()).filter(c => c && c.src === 'own'); } catch (e) {}
  return { version: APP_VERSION, appName: 'golf-pwa', schema: 2, exportDate: new Date().toISOString(), rounds: D.rounds || [], settings: D.settings || {}, trash: D.trash || [], practice: { v: 1, sessions: PR.sessions }, practiceDraft: PR.cur, plan: PLAN, courseShapes: geo };
}
async function bkExport() {
  if (ST.bad) { stRescue(); return; }
  const o = await bkPack();
  if (!dlText('golf-backup-' + tsName() + '.json', JSON.stringify(o))) return;
  try { localStorage.setItem(BACKUP_KEY, new Date().toISOString()); } catch (e) {}
  try { updateLastExportInfo(); } catch (e) {}
  uiSheet(`<h3>書き出しました</h3><div class="pdesc">ラウンド ${o.rounds.length}件、練習 ${o.practice.sessions.length}件、コースの形 ${o.courseShapes.length}件。<br>出てきた画面で「"ファイル"に保存」を選ぶと、このiPhoneの外にも控えを置けます。</div><button class="btn btn-p" onclick="uiClose()">閉じる</button>`);
}
exportData = function () { bkExport(); };

// 読み込み（足す／全部入れ替える）
var IMP = null;
function rdKey(r) { return [_normDate(r.date || ''), r.time || '', r.course || '', r.half || ''].join('|'); }
function rdSame(a, b) { if (_normDate(a.date) !== _normDate(b.date) || (a.course || '') !== (b.course || '')) return false; if ((a.half || '') && (b.half || '') && a.half !== b.half) return false; return !a.time || !b.time || a.time === b.time; }
function prKey(s) { return s.id || (s.at + '|' + s.blocks.reduce((n, b) => n + b.shots.length, 0)); }
function impRead(text) {
  let j; try { j = JSON.parse(String(text || '').trim()); } catch (e) { throw new Error('ファイルの中身を読めません（JSONの形ではありません）'); }
  if (j && j.format === 'golf-raw-rescue') throw new Error('これは壊れた記録の控えです。Claudeに渡して直してから読み込んでください');
  const o = { rounds: [], sessions: [], plan: null, shapes: [], settings: null, trash: null, draft: null, at: '', name: '' };
  if (j && j.format === 'fieldnote-golf-practice-backup' || (Array.isArray(j) && j[0] && Array.isArray(j[0].blocks))) {
    const L = Array.isArray(j) ? j : j.sessions; if (!Array.isArray(L)) throw new Error('練習の記録が見つかりません');
    o.name = 'FIELDNOTEのバックアップ'; o.at = j.exportedAt || ''; o.sessions = L.map(prFromFN).filter(Boolean); return o;
  }
  const rl = Array.isArray(j) ? j : Array.isArray(j.rounds) ? j.rounds : Array.isArray(j.holes) ? [j] : [];
  rl.forEach(r => { const n = normalizeRound(r); if (!n) throw new Error('ホールの記録がないラウンドが入っています'); o.rounds.push(n); });
  if (j.practice && Array.isArray(j.practice.sessions)) o.sessions = j.practice.sessions.filter(s => s && s.at && Array.isArray(s.blocks) && s.blocks.every(b => b && Array.isArray(b.shots)));
  if (j.plan && j.plan.holes) o.plan = j.plan;
  if (Array.isArray(j.courseShapes)) o.shapes = j.courseShapes.filter(c => c && c.id && c.b && Array.isArray(c.features));
  if (j.settings) o.settings = j.settings; if (Array.isArray(j.trash)) o.trash = j.trash; if (j.practiceDraft && j.practiceDraft.s) o.draft = j.practiceDraft;
  o.at = j.exportDate || ''; o.name = j.packName || 'バックアップ'; o.pack = !!j.packName;
  if (!o.rounds.length && !o.sessions.length && !o.shapes.length && !o.plan) throw new Error('ラウンドも練習も入っていません');
  return o;
}
processImport = function (text) {
  if (ST.bad || ST.foreign) { stBar(); gToast('保存を止めているため、読み込めません'); return; }
  let o; try { o = impRead(text); } catch (e) { alert('読み込めませんでした。\n' + e.message); return; }
  IMP = o;
  const nr = o.rounds.filter(r => !D.rounds.some(x => rdSame(x, r))), ns = o.sessions.filter(s => !PR.sessions.some(x => prKey(x) === prKey(s)));
  const seen = new Set(); o.newR = nr.filter(r => { const k = rdKey(r); if (seen.has(k)) return false; seen.add(k); return true; });
  const s2 = new Set(); o.newS = ns.filter(s => { const k = prKey(s); if (s2.has(k)) return false; s2.add(k); return true; });
  const line = (n, a, b) => `<tr><td>${n}</td><td>${a}</td><td><b>${b}</b></td></tr>`;
  uiSheet(`<h3>${stEsc(o.name)}</h3><div class="pdesc">${o.at ? '書き出した日時　' + stEsc(new Date(o.at).toLocaleString('ja-JP')) + '<br>' : ''}今ある記録は変えずに、ないものだけを足します。</div>
    <table class="ui-tb"><tr><th></th><th>ファイル</th><th>足すもの</th></tr>${line('ラウンド', o.rounds.length + '件', o.newR.length + '件')}${line('練習', o.sessions.length + '件', o.newS.length + '件')}${line('コースの形', o.shapes.length + '件', o.shapes.length + '件')}</table>
    ${o.newR.length ? `<div class="ui-mini">${o.newR.map(r => { const d = r.holes.filter(h => h.result), t = d.reduce((a, h) => a + h.result.score, 0); return `${stEsc(r.date)}　${stEsc(r.course)}　${t || '−'}`; }).join('<br>')}</div>` : ''}
    <button class="btn btn-p" onclick="impGo(false)">足す</button>
    ${o.settings && o.rounds.length && !o.pack ? '<button class="btn btn-g" style="margin-top:8px" onclick="impGo(true)">今の記録を全部このファイルに入れ替える</button>' : ''}
    <button class="btn btn-g" style="margin-top:8px" onclick="uiClose()">やめる</button>`);
};
function stBroken(old) {   // 元にも戻しきれないとき。画面を閉じる前に、変える前の記録を書き出してもらう
  ST.foreign = true; const o = { format: 'golf-raw-rescue', at: new Date().toISOString(), version: APP_VERSION, raw: {} }; old.forEach(([k, v]) => { o.raw[k] = v; }); ST.oldRaw = JSON.stringify(o);
  uiSheet(`<h3>記録を元に戻しきれませんでした</h3><div class="pdesc">iPhoneの保存の空きが足りない可能性があります。この画面を閉じる前に、変える前の記録を書き出してください。そのファイルをClaudeに渡せば直せます。</div><button class="btn btn-p" onclick="dlText('golf-rescue-'+tsName()+'.json',ST.oldRaw)">変える前の記録を書き出す</button><button class="btn btn-g" style="margin-top:8px" onclick="stRescue()">自動の控えを見る</button>`);
}
async function impGo(all) {
  const o = IMP; if (!o || IMP.busy) return;
  if (all && !confirm(`今のラウンド${D.rounds.length}件・練習${PR.sessions.length}件を、ファイルのラウンド${o.rounds.length}件・練習${o.sessions.length}件に入れ替えます。\n今の状態は自動の控えに残します。よろしいですか？`)) return;
  o.busy = true;   // 続けて2回押しても、1回だけ足す
  const snap = await bkSnap(all ? '入れ替えの前' : '読み込みの前');
  if (all && !snap && (D.rounds.length || D.trash.length || PR.sessions.length || PR.cur || Object.keys(PLAN.holes || {}).length)) { o.busy = false; alert('今の状態の控えを取れなかったので、入れ替えを止めました。先に書き出してください。'); return; }
  if (ST.bad || ST.foreign || ST.prBad || ST.planBad) { o.busy = false; stBar(); uiClose(); gToast('保存を止めているため、読み込めません'); return; }
  let old; try { old = stRawAll(); } catch (e) { o.busy = false; alert('今の記録を読めないので、読み込みを止めました。'); return; }
  const keep = { r: D.rounds, s: D.settings, t: D.trash, p: PR.sessions, c: PR.cur, g: PLAN };
  let z = 'back';
  try {
    if (all) { D.rounds = o.rounds.slice(); if (o.settings) D.settings = Object.assign({}, D.settings, o.settings); if (o.trash) D.trash = o.trash; PR.sessions = o.sessions.slice(); if (o.plan) PLAN = Object.assign({ v: 1, holes: {}, goal: 95, balls: 60 }, o.plan); if (o.draft) PR.cur = o.draft; }
    else {
      D.rounds = D.rounds.slice(); o.newR.forEach(r => insertRoundByDate(r)); PR.sessions = PR.sessions.concat(o.newS);
      if (o.plan) PLAN = Object.assign({}, PLAN, { holes: Object.assign({}, o.plan.holes, PLAN.holes) });
      if (o.settings && !keep.r.length && Array.isArray(o.settings.clubs)) D.settings = Object.assign({}, D.settings, { clubs: o.settings.clubs });
    }
    PR.sessions = PR.sessions.slice().sort((a, b) => String(a.at).localeCompare(String(b.at)));
    purgeTrash(); D.ri = -1; D.hi = 0; D.editing = null;
    normalizeScores();
    const main = JSON.stringify({ rounds: D.rounds, settings: D.settings, trash: D.trash });
    z = stPutAll([[KEY, main], [K_PR, JSON.stringify({ v: 1, sessions: PR.sessions })], [K_PRD, PR.cur ? JSON.stringify(PR.cur) : null], [K_PLAN, JSON.stringify(PLAN)]], old);
    if (z === 'ok') ST.lastRaw = main;
  } catch (e) { console.error(e); }
  if (z !== 'ok') {
    D.rounds = keep.r; D.settings = keep.s; D.trash = keep.t; PR.sessions = keep.p; PR.cur = keep.c; PLAN = keep.g;
IMP = null; if (z === 'broken') { stBroken(old); return; }
    uiClose(); alert('読み込めなかったので、元の状態に戻しました。'); return;
  }
  let sh = 0; for (const c of o.shapes) { try { await mvIdbPut(c); sh++; } catch (e) {} }
  await shLoad(true); EX.reset(); IMP = null;
  uiSheet(`<h3>読み込みました</h3><div class="pdesc">ラウンド ${D.rounds.length}件、練習 ${PR.sessions.length}件になりました。${o.shapes.length ? (sh === o.shapes.length ? '<br>コースの形も入りました。' : '<br>コースの形は' + o.shapes.length + '件のうち' + sh + '件だけ入りました。もう一度読み込むと、足りない分が入ります。') : ''}</div><button class="btn btn-p" onclick="uiClose();back('s-home')">ホームへ</button>`);
}
processAppendImport = function (text) { _closeOverlay('append-overlay'); processImport(text); return false; };

// 下から出す紙
function uiSheet(html) {
  let ov = $('ui-ov'); if (!ov) { ov = document.createElement('div'); ov.id = 'ui-ov'; ov.className = 'penalty-overlay'; document.body.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov) uiClose(); }); }
  ov.innerHTML = `<div class="penalty-sheet ui-sheet"><i class="ui-grip"></i>${html}</div>`; ov.classList.add('show');
}
function uiClose() { const ov = $('ui-ov'); if (ov) { ov.classList.remove('show'); ov.innerHTML = ''; } }

// 新しい版（Service Worker）
function swApply() {   // 切り替えが済んだ知らせを待ってから開き直す。来なければ開き直さず、もう一度押してもらう
  const c = navigator.serviceWorker && navigator.serviceWorker.controller; if (!c) { location.reload(); return; }
  ST.swGo = true; c.postMessage('use-new'); setTimeout(() => gToast('切り替えを確かめられませんでした。もう一度「切り替える」を押してください'), 8000);
}
function swStart() {
  if (!('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  navigator.serviceWorker.addEventListener('message', e => { if (e.data && e.data.type === 'new-version') { ST.update = true; stBar(); } if (e.data && e.data.type === 'switched' && ST.swGo) location.reload(); });
  let last = 0; const ask = () => { const c = navigator.serviceWorker.controller; if (c && Date.now() - last > 6e5) { last = Date.now(); c.postMessage('check'); } };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ask(); });
  navigator.serviceWorker.register('./sw.js', { scope: './' }).then(r => { ST.reg = r; return navigator.serviceWorker.ready; }).then(() => ask()).catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
}
