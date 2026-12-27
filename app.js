// ゲーム本体。記録と設定は、この端末のlocalStorageだけに保存する。
'use strict';
{
const $ = s => document.querySelector(s);
const app = $('#app');
const rnd = n => Math.random() * n | 0;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const same = (a, b) => a.h === b.h && a.m === b.m;
const wrapH = h => ((h - 1 + 1200) % 12) + 1;

// ---------- 生活のできごと（min は 0時からの分） ----------
const EV = [
  { id: 'wake', n: 'おきる', def: 420 }, { id: 'morning', n: 'あさごはん', def: 450 }, { id: 'go', n: 'でかける', def: 510 },
  { id: 'snack', n: 'おやつ', def: 900 }, { id: 'dinner', n: 'ばんごはん', def: 1080 }, { id: 'bath', n: 'おふろ', def: 1140 }, { id: 'sleep', n: 'ねる', def: 1230 },
];
const LV = ['ちょうど', 'はん', '5ふん', '1ぷん'];
const SKILL = { 0: 'ちょうど（○じ）', 1: 'はん（30分）', 2: '5分きざみ', 3: '1分きざみ', order: '1日の順番', ato: '残り時間' };

// ---------- 保存 ----------
const KEY = 'tokei-game-1';
const newKid = (sp, lv) => ({ sp, lv, good: 0, days: {}, skill: {}, err: { hour: 0, min: 0, swap: 0 }, miss: [], missEv: [], seen: {}, stk: {} });
const fresh = () => ({ cur: 0, voice: true, times: Object.fromEntries(EV.map(e => [e.id, e.def])), kids: [newKid('usagi', 1), newKid('hiyoko', 0)] });
let S = fresh();
try {
  const d = JSON.parse(localStorage.getItem(KEY));
  if (d) { S = { ...S, ...d, times: { ...S.times, ...d.times }, kids: S.kids.map((k, i) => ({ ...k, ...(d.kids && d.kids[i]) })) }; }
} catch (e) { /* こわれた記録は使わない */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 保存できなくても遊べる */ } };
const kid = () => S.kids[S.cur];

// ---------- 時刻 ----------
const face = min => ({ h: wrapH(Math.floor(min / 60)), m: min % 60 });
const need = t => t.m === 0 ? 0 : t.m === 30 ? 1 : t.m % 5 === 0 ? 2 : 3;
const partOf = min => { const h = Math.floor(min / 60) % 24; return h < 4 ? 'よる' : h < 11 ? 'あさ' : h < 16 ? 'ひる' : h < 18 ? 'ゆうがた' : 'よる'; };
const dayKey = min => min < 240 ? min + 1440 : min; // 夜中の0〜4時は「その日の終わり」とみなす
const HK = ['', 'いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ'];
const MU = ['', 'いっぷん', 'にふん', 'さんぷん', 'よんぷん', 'ごふん', 'ろっぷん', 'ななふん', 'はっぷん', 'きゅうふん'];
const TEN = ['', 'じゅう', 'にじゅう', 'さんじゅう', 'よんじゅう', 'ごじゅう', 'ろくじゅう'];
const minY = m => m % 10 ? TEN[m / 10 | 0] + MU[m % 10] : TEN[m / 10].replace(/う$/, 'っぷん');
const minT = m => m + ([2, 5, 7, 9].includes(m % 10) ? 'ふん' : 'ぷん');
const isHan = t => t.m === 30 && kid().lv <= 1;
const txt = t => `${t.h}じ` + (t.m === 0 ? '' : isHan(t) ? 'はん' : ' ' + minT(t.m));
const yomi = t => HK[t.h] + (t.m === 0 ? '' : isHan(t) ? 'はん' : ' ' + minY(t.m));
const HOUR = ['', 'いち', 'に', 'さん', 'よ', 'ご'];
const durT = d => (d >= 60 ? `${d / 60 | 0}じかん` : '') + (d % 60 ? (d > 60 ? ' ' : '') + minT(d % 60) : '');
const durY = d => (d >= 60 ? HOUR[d / 60 | 0] + 'じかん ' : '') + (d % 60 ? minY(d % 60) : '');
const digi = t => `${t.h}:${String(t.m).padStart(2, '0')}`;

// ---------- 音 ----------
let ac = null, keep = null;
function say(t) {
  if (!S.voice || !('speechSynthesis' in window)) return;
  try {
    const vs = speechSynthesis.getVoices(), v = vs.find(v => /^ja/i.test(v.lang) && v.localService);
    speechSynthesis.cancel();
    if (vs.length && !v) return; // 端末の中に日本語の声がないときは、通信する声を使わず読まない
    const u = keep = new SpeechSynthesisUtterance(t);
    u.lang = 'ja-JP'; u.rate = .88; u.pitch = 1.15; if (v) u.voice = v;
    speechSynthesis.speak(u);
  } catch (e) { /* 読み上げなしで続ける */ }
}
function tone(fs, type = 'triangle') {
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume();
    fs.forEach((f, i) => {
      const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09;
      o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.18, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .35);
      o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .4);
    });
  } catch (e) { /* 音なしで続ける */ }
}

// 画面をかえたら、前の画面の予約（つぎの問題へ、など）は必ず取り消す
let timers = [], tick = 0;
const later = (f, ms) => timers.push(setTimeout(f, ms));
function show(html, cls = '') {
  timers.forEach(clearTimeout); timers = []; clearInterval(tick);
  app.className = cls; app.innerHTML = html; window.scrollTo(0, 0);
}
const quiet = () => { try { speechSynthesis.cancel(); } catch (e) { /* なし */ } };

// ---------- 絵の小物 ----------
const I_EAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z" fill="currentColor"/><path d="M16.500 9q2 3 0 6M19 6.500q4 5.500 0 11"/></svg>`;
const I_GEAR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/></svg>`;
const partSvg = p => `<div class="part"><svg viewBox="0 0 40 40" aria-hidden="true">${p === 'よる' ? '<circle cx="20" cy="20" r="18" fill="#26386f"/><path d="M23 8a12 12 0 1 0 8 19a13 13 0 0 1 -8 -19" fill="#ffe27a"/>' : `<circle cx="20" cy="20" r="18" fill="${p === 'ゆうがた' ? '#ff9a5c' : '#dff5ff'}"/><circle cx="20" cy="${p === 'ゆうがた' ? 25 : 20}" r="9" fill="${p === 'ゆうがた' ? '#ff5a3c' : '#ffb52e'}"/>`}</svg>${p}</div>`;
const starRow = (got, n) => `<div class="stars" role="img" aria-label="${n}もんちゅう ${got}もん せいかい">${[...Array(n)].map((_, i) => `<i class="${i < got ? 'on' : ''}"></i>`).join('')}</div>`;

// ---------- はじめの画面 ----------
function nowInfo() {
  const d = new Date(), min = d.getHours() * 60 + d.getMinutes(), t = face(min);
  const list = EV.map(e => ({ e, d: (S.times[e.id] - min + 1440) % 1440 })).sort((a, b) => a.d - b.d);
  const just = list.find(x => x.d === 0 || x.d >= 1430), nx = list[0];
  let a, y;
  if (just) { a = y = `${just.e.n} じかんだよ`; if (/ごはん|おやつ|おふろ/.test(just.e.n)) a = y = `${just.e.n}の じかんだよ`; }
  else if (nx.d < 60) { a = `あと ${minT(nx.d)}で ${nx.e.n}`; y = `あと ${minY(nx.d)}で ${nx.e.n}`; }
  else { const u = face(S.times[nx.e.id]); a = `つぎは ${txt(u)}に ${nx.e.n}`; y = `つぎは ${yomi(u)}に ${nx.e.n}`; }
  return { t, a, say: `いまは ${yomi(t)}。${y}` };
}
function home() {
  const k = kid(), sc = id => sceneSvg(id, k.sp);
  const tile = (g, name, pic, c = '') => `<button class="tile ${c}" data-g="${g}"><span class="pic">${pic}</span>${name}</button>`;
  show(`<div class="row"><h1>とけい<br>よみゲーム</h1><span class="sp"></span>
    ${S.kids.map((x, i) => `<button class="kid" data-k="${i}" aria-pressed="${i === S.cur}" aria-label="${SP[x.sp].n}">${animalSvg(x.sp)}</button>`).join('')}
    <button class="gear" id="gear" aria-label="おうちの方へ">${I_GEAR}</button></div>
  <div class="now" id="now"></div>
  <h2>むずかしさ</h2><div class="chips">${LV.map((n, i) => `<button data-l="${i}" aria-pressed="${i === k.lv}">${n}</button>`).join('')}</div>
  <h2>まいにちの じかん</h2><div class="tiles">
    ${tile('when', 'おきる じかんは<br>どれ？', sc('wake'), 'y')}${tile('what', 'いま なんの<br>じかん？', sc('bath'), 'y')}
    ${tile('order', '1にちの<br>じゅんばん', sc('morning') + sc('sleep'), 'y')}${tile('ato', 'あと<br>なんぷん？', clockSvg({ h: 8, m: 10 }, { arc: { from: 10, to: 30 } }), 'y')}</div>
  <h2>とけいの れんしゅう</h2><div class="tiles">
    ${tile('read', 'じこくを<br>えらぶ', clockSvg({ h: 3, m: 0 }))}${tile('set', 'はりを<br>あわせる', clockSvg({ h: 10, m: 10 }, { knob: true }))}
    ${tile('digi', 'デジタルと<br>あわせる', `<svg viewBox="0 0 110 60" aria-hidden="true"><rect width="110" height="60" rx="12" fill="${INK}"/><text x="55" y="32" font-size="36" font-weight="700" font-family="Menlo,Consolas,monospace" fill="#8dffb0" text-anchor="middle" dominant-baseline="central">7:30</text></svg>`)}
    <button class="tile" id="book"><span class="pic">${stickerSvg(STICKERS[S.cur ? 12 : 0])}</span>シールちょう<br>${Object.keys(k.stk).length} / ${STICKERS.length}</button></div>`, 'home');
  const paint = () => { const n = nowInfo(); $('#now').innerHTML = `${clockSvg(n.t, { labels: true })}<button class="side" style="background:none" id="tell" aria-label="いまの じこくを きく"><span class="bubble">いまは<b>${txt(n.t)}</b>${n.a}</span>${guideSvg()}</button>`; $('#tell').onclick = () => say(nowInfo().say); };
  let shown = -1;
  const upd = () => { const m = new Date().getMinutes(); if (m !== shown) { shown = m; paint(); } };
  upd(); tick = setInterval(upd, 2000);
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { S.cur = +b.dataset.k; save(); home(); });
  app.querySelectorAll('[data-l]').forEach(b => b.onclick = () => { setLv(+b.dataset.l); app.querySelectorAll('[data-l]').forEach(x => x.setAttribute('aria-pressed', x === b)); paint(); });
  app.querySelectorAll('[data-g]').forEach(b => b.onclick = () => start(b.dataset.g));
  $('#book').onclick = book; $('#gear').onclick = gate;
}
function setLv(l) { const k = kid(); if (k.lv !== l) { k.lv = l; k.good = 0; save(); } }

// ---------- もんだいを つくる ----------
let lastT = null, lastEv = null;
// まちがえた時刻は、およそ3回に1回えらばれる
function pickT() {
  const { lv, miss } = kid(), old = miss.filter(t => need(t) <= lv && !(lastT && same(t, lastT)));
  if (old.length && Math.random() < .35) return lastT = { ...old[rnd(old.length)] };
  let t;
  do {
    const r = Math.random();
    t = { h: 1 + rnd(12), m: lv === 0 ? 0 : lv === 1 ? (r < .6 ? 30 : 0) : lv === 2 ? rnd(12) * 5 : (r < .85 ? 1 + rnd(59) : rnd(12) * 5) };
  } while (lastT && same(t, lastT));
  return lastT = t;
}
function pickEv(all) {
  const k = kid(); let p = all ? EV : EV.filter(e => need(face(S.times[e.id])) <= k.lv);
  if (p.length < 3) p = EV;
  p = p.filter(e => e.id !== lastEv); p = p.concat(p.filter(e => k.missEv.includes(e.id)));
  const e = p[rnd(p.length)]; lastEv = e.id; return e;
}
const nOpt = () => kid().lv === 0 ? 3 : 4;
function nearT(t, fine) {
  const lv = Math.max(kid().lv, need(t)), c = [t], cand = [];
  if (lv === 0) { cand.push(...shuffle([1, -1, 2, -2, 6, 3]).map(d => ({ h: wrapH(t.h + d), m: 0 }))); }
  else {
    cand.push({ h: wrapH(t.h + 1), m: t.m }, { h: wrapH(t.h - 1), m: t.m });
    if (lv === 1) cand.push({ h: t.h, m: t.m ? 0 : 30 }, { h: wrapH(t.h + 1), m: t.m ? 0 : 30 }, { h: 6, m: t.m });
    else {
      if (t.m % 5 === 0) cand.push({ h: t.m / 5 || 12, m: (t.h % 12) * 5 });
      cand.push({ h: t.h, m: (t.m + 5) % 60 }, { h: t.h, m: (t.m + 50) % 60 }, { h: t.h, m: (t.m + 30) % 60 });
      if (lv === 3 && fine) cand.push({ h: t.h, m: (t.m + 1) % 60 }, { h: t.h, m: (t.m + 59) % 60 });
    }
    shuffle(cand);
  }
  for (const x of cand) { if (c.length >= nOpt()) break; if (!c.some(y => same(x, y))) c.push(x); }
  return shuffle(c);
}
const tOpts = (t, html, fine) => nearT(t, fine).map(v => ({ v, ok: same(v, t), html: html(v), label: txt(v) }));
const lab = t => need(t) >= 2 || kid().lv >= 2;
const mini = v => clockSvg(v);

const GAMES = {
  read: {
    n: 5, q() {
      const t = pickT(), w = kid().lv >= 2 ? 'なんじ なんぷん かな？' : 'なんじ かな？';
      return { t, text: w, say: w, stage: clockSvg(t, { labels: lab(t) }), opts: tOpts(t, txt, true), ans: txt(t), ansSay: yomi(t) };
    }
  },
  set: { n: 5, q() { const t = pickT(); return { t, set: true, text: `${txt(t)}に あわせてね`, say: `${yomi(t)}に あわせてね`, ans: txt(t), ansSay: yomi(t) }; } },
  digi: {
    n: 5, q(i) {
      const t = pickT(), base = { t, ans: txt(t), ansSay: yomi(t) };
      return i % 2 ? { ...base, text: 'おなじ じこくの すうじは？', say: 'おなじ じこくの すうじは どれ？', stage: clockSvg(t, { labels: lab(t) }), opts: tOpts(t, digi, true) }
        : { ...base, text: 'おなじ とけいは どれ？', say: 'おなじ とけいは どれ？', stage: `<div class="digi">${digi(t)}</div>`, opts: tOpts(t, mini) };
    }
  },
  when: {
    n: 5, q(i) {
      const e = pickEv(), t = face(S.times[e.id]), k = kid(), set = i % 2 === 1, w = `${e.n} じかんは ${set ? 'なんじ？' : 'どれ？'}`.replace(/(ごはん|おやつ|おふろ) じかん/, '$1の じかん');
      const first = !k.seen[e.id]; k.seen[e.id] = 1;
      const a = `${e.n}のは ${txt(t)}`.replace(/(ごはん|おやつ|おふろ)のは/, '$1は'), as = `${e.n}のは ${yomi(t)}`.replace(/(ごはん|おやつ|おふろ)のは/, '$1は');
      return { t, ev: e.id, set, text: w, say: w + (set ? ' はりを うごかしてね' : ''), stage: sceneSvg(e.id, k.sp), opts: set ? null : tOpts(t, mini), hint: a, hintSay: as + 'だよ', showHint: first, ans: a, ansSay: as };
    }
  },
  what: {
    n: 5, q() {
      const e = pickEv(), min = S.times[e.id], t = face(min), p = partOf(min);
      const others = shuffle(EV.filter(x => x !== e && !(same(face(S.times[x.id]), t) && partOf(S.times[x.id]) === p))).slice(0, nOpt() - 1);
      return {
        t, ev: e.id, text: 'いま なんの じかん？', say: `${p}だよ。いま なんの じかん？`, stage: clockSvg(t, { labels: lab(t) }) + partSvg(p), sc: true,
        opts: shuffle([e, ...others]).map(x => ({ ok: x === e, html: sceneSvg(x.id, kid().sp) + x.n, label: x.n })), hint: `${p}の ${txt(t)}`, hintSay: `${p}の ${yomi(t)}だよ`, ans: `${txt(t)}は ${e.n}`, ansSay: `${yomi(t)}は ${e.n}`
      };
    }
  },
  order: {
    n: 3, q() {
      const seen = new Set(), l = shuffle([...EV]).filter(e => !seen.has(S.times[e.id]) && seen.add(S.times[e.id])).slice(0, nOpt());
      return { order: l, key: 'order', sc: true, text: 'はやい じゅんに タッチ！', say: 'あさから はやい じゅんに タッチしてね' };
    }
  },
  ato: {
    n: 5, q() {
      const e = pickEv(kid().lv >= 1), lv = kid().lv, end = S.times[e.id];
      const set = [[60, 120, 180, 240], [30, 60, 90, 120], [5, 10, 15, 20, 25, 30, 40], []][lv], d = lv === 3 ? 2 + rnd(29) : set[rnd(set.length)];
      const now = face((end - d + 1440) % 1440), to = face(end);
      const c = [d], pool = lv === 3 ? shuffle([d + 1, d - 1, d + 5, d + 10, d > 6 ? d - 5 : d + 3]) : shuffle(set.filter(x => x !== d));
      for (const x of pool) if (c.length < nOpt() && x > 0 && !c.includes(x)) c.push(x);
      const w = lv === 0 ? 'あと なんじかん？' : lv === 1 ? 'あと どれくらい？' : 'あと なんぷん？', nm = `${e.n}まで`;
      const cap = (a, b) => `<div class="cap">${a}${b}</div>`;
      const pair = arc => `<div class="pair">${cap('', 'いま')}${clockSvg(now, { labels: lv >= 1, arc })}${txt(now)}</div><div class="pair">${cap(sceneSvg(e.id, kid().sp), e.n)}${clockSvg(to, { labels: lv >= 1 })}${txt(to)}</div>`;
      return {
        key: 'ato', ev: e.id, text: `${nm} ${w}`, say: `いま ${yomi(now)}。${nm} ${w}`, stage: pair(null), hintStage: pair(d <= 60 ? { from: now.m, to: to.m } : null),
        opts: c.sort((a, b) => a - b).map(x => ({ ok: x === d, html: durT(x), label: durT(x) })), hint: lv === 0 ? 'みじかい はりは いくつ すすむ？' : d <= 60 ? 'きいろい ところを かぞえよう' : 'みじかい はりも みてね', ans: `あと ${durT(d)}`, ansSay: `あと ${durY(d)}`
      };
    }
  },
};

// ---------- あそぶ ----------
let gid, qi, got, Q, miss, locked, cur;
function start(id) { gid = id; qi = 0; got = 0; lastT = lastEv = null; next(); }
const top = () => `<div class="row"><button class="pill" id="back">◀ もどる</button><span class="sp"></span>${Q.hint && !Q.showHint ? '<button class="pill" id="hb">ヒント</button>' : ''}${starRow(got, GAMES[gid].n)}</div>`;
function next() {
  if (qi >= GAMES[gid].n) return finish();
  Q = GAMES[gid].q(qi); qi++; miss = 0; locked = false;
  const L = Q.t ? Math.max(kid().lv, need(Q.t)) : 0;
  let body = '';
  if (Q.set) {
    cur = { h: wrapH(Q.t.h + 2 + rnd(9)), m: 0 };
    const c = clockSvg(cur, { labels: lab(Q.t), knob: true, cls: Q.stage ? 'mid' : 'big', id: 'hand' });
    body = `${Q.stage ? `<div class="stage small">${Q.stage}</div>` : ''}<div class="hint" id="hint"></div><div class="stage">${c}</div><div class="msg" id="msg" role="status"></div><div class="row chk">${L === 3 ? '<button class="pill" id="mi" aria-label="1ぷん もどす">−1</button>' : ''}<button class="go" id="chk">これで いい？</button>${L === 3 ? '<button class="pill" id="pl" aria-label="1ぷん すすめる">＋1</button>' : ''}</div>`;
  } else {
    const o = Q.order ? Q.order.map(e => ({ html: sceneSvg(e.id, kid().sp) + `<span>${e.n}</span>`, label: e.n })) : Q.opts;
    body = `${Q.stage ? `<div class="stage ${Q.sc ? 'less' : ''}" id="stage">${Q.stage}</div>` : ''}<div class="hint" id="hint"></div>
      <div class="opts ${o.length === 3 && !(Q.sc && Q.order) ? 'n3' : ''}">${o.map((x, i) => `<button class="opt ${Q.sc ? 'sc' : ''}" data-i="${i}" aria-label="${x.label}">${x.html}</button>`).join('')}</div><div class="msg" id="msg" role="status"></div>`;
  }
  const canHint = Q.hint && !Q.showHint;
  show(`${top()}<div class="q"><button class="ear" id="rep" aria-label="もういちど きく">${I_EAR}</button><span>${Q.text}</span></div>${body}`, 'game');
  const speak = () => say(Q.say + (Q.showHint ? '。' + (Q.hintSay || Q.hint) : ''));
  if (Q.showHint) $('#hint').textContent = Q.hint;
  speak(); save();
  $('#rep').onclick = speak;
  $('#back').onclick = () => { quiet(); home(); };
  if (canHint) $('#hb').onclick = () => { hint(); say(Q.hintSay || Q.hint); };
  if (Q.set) { bindHands(L); $('#chk').onclick = checkSet; }
  else if (Q.order) bindOrder();
  else app.querySelectorAll('.opt').forEach(b => b.onclick = () => choose(b));
}
function hint() { if (!Q.hint) return; $('#hint').textContent = Q.hint; if (Q.hintStage) $('#stage').innerHTML = Q.hintStage; const b = $('#hb'); if (b) b.remove(); }
const note = s => { $('#msg').textContent = s; };

function countErr(v) {
  if (!Q.t || !v) return;
  const e = kid().err, t = Q.t;
  if (t.m % 5 === 0 && v.h === (t.m / 5 || 12) && v.m === (t.h % 12) * 5) e.swap++;
  else { if (v.m !== t.m) e.min++; if (v.h !== t.h) e.hour++; }
}
function wrong(v, m, s) { miss++; tone([330, 247], 'sine'); countErr(v); note(m); say(s || m); }
function choose(b) {
  if (locked) return;
  const o = Q.opts[+b.dataset.i];
  if (o.ok) { b.classList.add('ok'); return right(); }
  b.classList.add('ng'); b.disabled = true;
  if (miss >= 1) {
    wrong(o.v, `こたえは ${Q.ans}`, `こたえは ${Q.ansSay}`); hint();
    app.querySelectorAll('.opt')[Q.opts.findIndex(x => x.ok)].classList.add('ok'); done(); later(next, 3400);
  } else { wrong(o.v, 'おしい！ もういちど'); hint(); }
}
const PRAISE = ['せいかい！', 'すごい！', 'ばっちり！', 'よく できました！'];
function right() {
  if (miss === 0) got++;
  done(); $('.stars').outerHTML = starRow(got, GAMES[gid].n);
  const w = PRAISE[rnd(PRAISE.length)];
  $('#msg').innerHTML = `<span class="pop">${w}</span>`; tone([523, 659, 784, 1047]);
  later(() => say(`${w} ${Q.ansSay || ''}`), 250); later(next, 2600);
}
// 1問ぶんの記録
function done() {
  locked = true;
  const k = kid(), ok = miss === 0 ? 1 : 0, d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const add = (o, key) => { const x = o[key] = o[key] || { n: 0, ok: 0 }; x.n++; x.ok += ok; };
  add(k.days, day); add(k.skill, Q.key || need(Q.t));
  Object.keys(k.days).sort().slice(0, -60).forEach(x => delete k.days[x]);
  if (Q.ev) { k.missEv = k.missEv.filter(x => x !== Q.ev); if (!ok) k.missEv.push(Q.ev); }
  else if (Q.t) { k.miss = k.miss.filter(x => !same(x, Q.t)); if (!ok) k.miss = [...k.miss, Q.t].slice(-10); }
  save();
}

// じゅんばん
function bindOrder() {
  const want = [...Q.order].sort((a, b) => dayKey(S.times[a.id]) - dayKey(S.times[b.id])), bs = [...app.querySelectorAll('.opt')];
  let at = 0, m = 0;
  bs.forEach((b, i) => b.onclick = () => {
    if (locked || b.classList.contains('ok')) return;
    const e = Q.order[i];
    if (e === want[at]) {
      at++; m = 0; b.classList.remove('glow'); b.classList.add('ok');
      b.insertAdjacentHTML('beforeend', `<span class="no">${at}</span>`); b.querySelector('span').textContent = `${e.n} ${txt(face(S.times[e.id]))}`;
      if (at === want.length) return right();
      note(''); tone([659, 784]); say(e.n);
    } else {
      m++; wrong(null, at ? 'おしい！ その つぎは？' : 'おしい！ いちばん はやいのは？');
      if (m >= 2) bs[Q.order.indexOf(want[at])].classList.add('glow');
    }
  });
}

// はりを うごかす。L=0 は短い針だけ。1〜3 は長い針を30分・5分・1分きざみ、短い針もつまめる
function bindHands(L) {
  const svg = $('#hand'), step = [60, 30, 5, 1][L]; let drag = null;
  const draw = () => { svg.querySelector('.hH').setAttribute('transform', `rotate(${hourDeg(cur)} 100 100)`); svg.querySelector('.hM').setAttribute('transform', `rotate(${cur.m * 6} 100 100)`); };
  const pos = e => { const r = svg.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 200 - 100, (e.clientY - r.top) / r.height * 200 - 100]; };
  const tip = (deg, r) => [r * Math.sin(deg * Math.PI / 180), -r * Math.cos(deg * Math.PI / 180)];
  const setMin = nm => { const d = ((nm - cur.m + 90) % 60) - 30, a = cur.m + d; cur = { h: wrapH(cur.h + (a >= 60 ? 1 : a < 0 ? -1 : 0)), m: nm }; };
  const move = e => {
    const [x, y] = pos(e); if (Math.hypot(x, y) < 12) return;
    const a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, old = cur;
    if (drag === 'H') cur = { h: wrapH(Math.round((a - cur.m / 2) / 30)), m: cur.m };
    else setMin(Math.round(a / 6 / step) * step % 60);
    if (!same(old, cur)) { draw(); tone([880], 'sine'); note(''); }
  };
  svg.onpointerdown = e => {
    if (locked) return; e.preventDefault();
    const p = pos(e), dist = q => Math.hypot(p[0] - q[0], p[1] - q[1]);
    drag = L === 0 || dist(tip(hourDeg(cur), 45)) < dist(tip(cur.m * 6, 74)) ? 'H' : 'M';
    try { svg.setPointerCapture(e.pointerId); } catch (x) { /* なくても動く */ }
    if (L === 0) move(e);
  };
  svg.onpointermove = e => { if (drag && !locked) move(e); };
  svg.onpointerup = svg.onpointercancel = () => { drag = null; };
  if (L === 3) { $('#mi').onclick = () => { if (!locked) { setMin((cur.m + 59) % 60); draw(); } }; $('#pl').onclick = () => { if (!locked) { setMin((cur.m + 1) % 60); draw(); } }; }
  Q.reveal = () => { cur = Q.t; draw(); };
}
function checkSet() {
  if (locked) return;
  if (same(cur, Q.t)) return right();
  if (miss >= 2) { wrong(cur, `こたえは ${Q.ans}`, `こたえは こうだよ。${Q.ansSay}`); Q.reveal(); done(); return later(next, 3400); }
  wrong(cur, cur.m !== Q.t.m ? 'ながい はりの ばしょを みてね' : 'みじかい はりは どの すうじ かな？'); hint();
}

// ---------- おわり ----------
function finish() {
  const n = GAMES[gid].n, k = kid(), all = got === n, w = all ? 'ぜんぶ できた！' : got >= n * .6 ? 'よく できました！' : 'がんばったね！';
  const rest = STICKERS.filter(s => !k.stk[s.id]), pool = rest.length ? rest : STICKERS, st = pool[rnd(pool.length)];
  k.stk[st.id] = (k.stk[st.id] || 0) + 1;
  if (gid !== 'order') k.good = got >= 4 ? k.good + 1 : 0;
  const up = k.good >= 2 && k.lv < 3; save();
  show(`<div class="end">${guideSvg('happy')}<div class="big pop">${w}</div>${starRow(got, n)}
    <div class="new pop">${stickerSvg(st)}</div><p>${SP[st.sp].n}の シールを もらったよ！</p>
    ${up ? `<button class="go" id="up" style="margin-bottom:12px">つぎは「${LV[k.lv + 1]}」に いってみよう！</button>` : ''}
    <button class="go" id="again" ${up ? 'style="background:var(--ink);box-shadow:none"' : ''}>もういちど</button>
    <div class="row mid"><button class="pill" id="bk">シールちょう</button><button class="pill" id="hm">はじめの がめん</button></div></div>`);
  tone([523, 659, 784, 1047, 1319]); later(() => say(`${w} ${SP[st.sp].n}の シールを もらったよ`), 350);
  $('#again').onclick = () => start(gid); $('#bk').onclick = book; $('#hm').onclick = home;
  if (up) $('#up').onclick = () => { setLv(k.lv + 1); start(gid); };
}
function book() {
  const k = kid();
  show(`<div class="row"><button class="pill" id="back">◀ もどる</button><h1>シールちょう</h1></div>
    <div class="book">${STICKERS.map(s => k.stk[s.id] ? `<button data-s="${s.sp}" aria-label="${SP[s.sp].n}">${stickerSvg(s)}${k.stk[s.id] > 1 ? `<em>×${k.stk[s.id]}</em>` : ''}</button>` : '<div class="none"></div>').join('')}</div>
    <div class="msg" id="msg">あそぶと 1まい もらえるよ</div>`);
  $('#back').onclick = home;
  app.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { note(SP[b.dataset.s].n); say(SP[b.dataset.s].n); tone([784], 'sine'); });
}

// ---------- 保護者の画面 ----------
function gate() {
  const d = $('#gate'), a = 6 + rnd(4), b = 6 + rnd(4);
  $('#gateQ').textContent = `${a} × ${b} の答えを入れてください`; $('#gateA').value = ''; $('#gateE').textContent = '';
  $('#gateNo').onclick = () => d.close();
  $('#gateOk').onclick = e => {
    e.preventDefault();
    const v = $('#gateA').value.trim().replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248));
    if (+v === a * b && v) { d.close(); parent(); } else $('#gateE').textContent = '答えが違います';
  };
  d.showModal();
}
function report(k) {
  const days = Object.entries(k.days).sort().reverse().slice(0, 7), sk = Object.entries(SKILL).filter(([i]) => k.skill[i]);
  if (!days.length) return '<p>まだ記録がありません。遊ぶとここに出ます。</p>';
  const pct = x => Math.round(x.ok / x.n * 100), rows = sk.map(([i, name]) => ({ name, ...k.skill[i] }));
  const w = rows.filter(x => x.n >= 5 && pct(x) < 70).sort((a, b) => pct(a) - pct(b))[0], e = k.err, em = Math.max(e.hour, e.min, e.swap);
  const en = em < 3 ? '' : em === e.swap ? '長い針と短い針の取り違え' : em === e.min ? '長い針（分）の読み違い' : '短い針（時）の読み違い';
  const weak = [w && `苦手なのは「${w.name}」（正解率${pct(w)}%）`, en && `多い間違いは${en}（${em}回）`].filter(Boolean);
  return `<p class="weak">${weak.length ? weak.join('。<br>') + '。' : rows.some(x => x.n >= 5) ? '今のところ、目立つ苦手はありません。' : '苦手の判定には、もう少し記録が必要です（1項目5問から）。'}</p>
    <table><thead><tr><th>内容</th><th>問題数</th><th>正解</th><th>正解率</th></tr></thead><tbody>${rows.map(x => `<tr><td>${x.name}</td><td>${x.n}</td><td>${x.ok}</td><td>${pct(x)}%</td></tr>`).join('')}</tbody></table>
    <table><thead><tr><th>遊んだ日（新しい順）</th><th>問題数</th><th>正解</th></tr></thead><tbody>${days.map(([d, x]) => `<tr><td>${+d.slice(5, 7)}月${+d.slice(8)}日</td><td>${x.n}</td><td>${x.ok}</td></tr>`).join('')}</tbody></table>`;
}
function parent() {
  const hhmm = m => `${String(m / 60 | 0).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  show(`<div class="row"><button class="pill" id="back">◀ 戻る</button><h1>おうちの方へ</h1></div>
    <section class="panel"><h2>おうちの時刻</h2><p>平日の時刻を入れてください。問題と「いまの じこく」の案内に使います。</p>
      ${EV.map(e => `<label><span>${e.n}</span><input type="time" id="t-${e.id}" value="${hhmm(S.times[e.id])}" required></label>`).join('')}</section>
    ${S.kids.map((k, i) => `<section class="panel"><div class="row"><span class="kid" style="opacity:1">${animalSvg(k.sp)}</span><h2 style="margin:0">${SP[k.sp].n}の記録</h2></div>${report(k)}
      <div class="row" style="margin-top:12px;flex-wrap:wrap">${Object.keys(k.days).length ? `<button class="pill" data-r="${i}">成績を消す</button>` : ''}${Object.keys(k.stk).length ? `<button class="pill" data-c="${i}">シールを消す</button>` : ''}</div></section>`).join('')}
    <section class="panel"><h2>音声</h2><label><span>問題を読み上げる</span><input type="checkbox" id="vo" ${S.voice ? 'checked' : ''}></label><p>音が出ないときは、iPhoneの消音モードと音量を確認してください。</p></section>
    <section class="panel"><h2>記録の保存場所</h2><p>時刻の設定と記録は、このiPhoneの中だけに保存します。外部には送りません。ホーム画面のアイコンを削除すると、記録も消えることがあります。</p></section>`, 'parent');
  $('#back').onclick = home;
  EV.forEach(e => $('#t-' + e.id).onchange = x => { const m = /^(\d\d):(\d\d)/.exec(x.target.value); if (m) { S.times[e.id] = +m[1] * 60 + +m[2]; S.kids.forEach(k => delete k.seen[e.id]); save(); } else x.target.value = hhmm(S.times[e.id]); });
  $('#vo').onchange = e => { S.voice = e.target.checked; save(); };
  app.querySelectorAll('[data-r]').forEach(b => b.onclick = () => {
    const i = +b.dataset.r, k = S.kids[i];
    if (!confirm(`${SP[k.sp].n}の成績を消します。元に戻せません。シールとおうちの時刻は残ります。よろしいですか？`)) return;
    S.kids[i] = { ...newKid(k.sp, k.lv), stk: k.stk, seen: k.seen }; save(); parent();
  });
  app.querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
    const k = S.kids[+b.dataset.c];
    if (!confirm(`${SP[k.sp].n}のシール（${Object.keys(k.stk).length}種類）を全部消します。元に戻せません。成績とおうちの時刻は残ります。よろしいですか？`)) return;
    k.stk = {}; save(); parent();
  });
}

home();
if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
}
