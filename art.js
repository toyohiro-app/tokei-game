// え（時計・動物・生活の場面）。すべてこのファイルの中でSVGとして描く。画像ファイルや外部の素材は使わない。
'use strict';
// img フォルダに入れた絵の名前。ここに書いた絵は、下のSVGの代わりに使う（例: 'scene-usagi-wake', 'sticker-usagi1', 'guide-open'）
const IMG = new Set(['wake', 'morning', 'go', 'snack', 'dinner', 'bath', 'sleep'].map(e => 'scene-usagi-' + e).concat('guide-open', 'guide-happy', 'face-usagi', 'face-hiyoko',
  ...['usagi', 'neko', 'inu', 'kuma', 'panda', 'kitsune', 'hiyoko', 'pengin', 'kaeru', 'buta', 'koala', 'hitsuji'].flatMap(a => [`sticker-${a}1`, `sticker-${a}2`])));
const pic = (name, cls = '') => IMG.has(name) ? `<img src="img/${name}.${name.startsWith('scene') ? 'jpg' : 'png'}" class="${cls}" alt="" draggable="false">` : '';
const INK = '#13294b', LINE = '#4a3b35';

// ---------- 時計 ----------
// labels: 外側に分の数字(0,5,10…)を出す  arc: {from,to} 分の範囲を黄色くぬる  knob: 針の先に指でつまむ丸を付ける
function clockSvg(t, { labels = false, arc = null, knob = false, cls = '', id = '' } = {}) {
  const P = (r, deg) => { const a = deg * Math.PI / 180; return [100 + r * Math.sin(a), 100 - r * Math.cos(a)]; };
  let s = `<circle cx="100" cy="100" r="97" fill="#ff8a3d"/><circle cx="100" cy="100" r="89" fill="#fff"/>`;
  if (arc) {
    const d = (arc.to - arc.from + 60) % 60 || 60;
    if (d === 60) s += `<circle cx="100" cy="100" r="89" fill="#ffe27a"/>`;
    else {
      const [x1, y1] = P(89, arc.from * 6), [x2, y2] = P(89, arc.to * 6);
      s += `<path d="M100 100L${x1} ${y1}A89 89 0 ${d > 30 ? 1 : 0} 1 ${x2} ${y2}Z" fill="#ffe27a"/>`;
    }
  }
  for (let i = 0; i < 60; i++) {
    const [x1, y1] = P(i % 5 ? 84 : 80, i * 6), [x2, y2] = P(88, i * 6);
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${INK}" stroke-width="${i % 5 ? 1 : 2.6}" stroke-linecap="round"/>`;
  }
  for (let n = 1; n <= 12; n++) {
    const [x, y] = P(labels ? 56 : 66, n * 30);
    s += `<text x="${x}" y="${y}" font-size="${labels ? 17 : 21}" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="${INK}">${n}</text>`;
    if (labels) {
      const [a, b] = P(73, n * 30);
      s += `<text x="${a}" y="${b}" font-size="10" font-weight="800" text-anchor="middle" dominant-baseline="central" fill="#14699e">${n === 12 ? 0 : n * 5}</text>`;
    }
  }
  const k = (y, r, c) => knob ? `<circle cx="100" cy="${y}" r="${r}" fill="${c}" stroke="#fff" stroke-width="2"/>` : '';
  s += `<g class="hH" transform="rotate(${hourDeg(t)} 100 100)"><line x1="100" y1="108" x2="100" y2="55" stroke="#ff5a5f" stroke-width="9" stroke-linecap="round"/>${k(55, 9, '#ff5a5f')}</g>`
    + `<g class="hM" transform="rotate(${t.m * 6} 100 100)"><line x1="100" y1="112" x2="100" y2="24" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>${k(26, 8, INK)}</g>`
    + `<circle cx="100" cy="100" r="7" fill="${INK}"/><circle cx="100" cy="100" r="3" fill="#ffd23f"/>`;
  return `<svg viewBox="0 0 200 200" class="clk ${cls}"${id ? ` id="${id}"` : ''} aria-hidden="true">${s}</svg>`;
}
const hourDeg = t => (t.h % 12 + t.m / 60) * 30;

// ---------- 案内役の時計のキャラクター ----------
function guideSvg(mood = 'open') {
  if (IMG.has('guide-' + mood)) return pic('guide-' + mood, 'guide');
  const eyes = mood === 'happy'
    ? `<path d="M36 55q6-9 12 0M72 55q6-9 12 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`
    : `<circle cx="42" cy="53" r="5.5" fill="${INK}"/><circle cx="78" cy="53" r="5.5" fill="${INK}"/><circle cx="44" cy="51" r="1.8" fill="#fff"/><circle cx="80" cy="51" r="1.8" fill="#fff"/>`;
  const arms = mood === 'happy'
    ? `<path d="M18 62L4 42M102 62L116 42" stroke="#e06a1f" stroke-width="7" stroke-linecap="round"/>`
    : `<path d="M18 68L6 80M102 68L116 52" stroke="#e06a1f" stroke-width="7" stroke-linecap="round"/>`;
  return `<svg viewBox="0 0 120 130" class="guide" aria-hidden="true">
  <path d="M44 104l-6 16M76 104l6 16" stroke="#e06a1f" stroke-width="8" stroke-linecap="round"/>${arms}
  <circle cx="30" cy="20" r="13" fill="#ffd23f"/><circle cx="90" cy="20" r="13" fill="#ffd23f"/>
  <circle cx="60" cy="62" r="48" fill="#ff8a3d"/><path d="M60 110a48 48 0 0 0 48-48q-10 34-48 48" fill="#e06a1f"/>
  <circle cx="60" cy="62" r="39" fill="#fff"/>
  ${[0, 90, 180, 270].map(a => `<line x1="60" y1="26" x2="60" y2="31" stroke="${INK}" stroke-width="3" stroke-linecap="round" transform="rotate(${a} 60 62)"/>`).join('')}
  ${eyes}<circle cx="33" cy="67" r="5" fill="#ffb3c1"/><circle cx="87" cy="67" r="5" fill="#ffb3c1"/>
  <path d="M50 70q10 ${mood === 'happy' ? 18 : 11} 20 0z" fill="#ff5a5f" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
}

// ---------- 動物 ----------
const SP = {
  usagi: { n: 'うさぎ', c: '#fffafa', d: '#ffb3c1', ear: 'long' },
  neko: { n: 'ねこ', c: '#ffc36b', d: '#f0933a', ear: 'tri' },
  inu: { n: 'いぬ', c: '#f3d9b1', d: '#a86f3f', ear: 'flop' },
  kuma: { n: 'くま', c: '#c98d5b', d: '#f0cfa6', ear: 'round' },
  panda: { n: 'ぱんだ', c: '#ffffff', d: '#3b3b46', ear: 'round' },
  kitsune: { n: 'きつね', c: '#ff9a4a', d: '#ffffff', ear: 'tri' },
  hiyoko: { n: 'ひよこ', c: '#ffe04d', d: '#ff9a2e', ear: 'tuft' },
  pengin: { n: 'ぺんぎん', c: '#4d74b8', d: '#ffffff', ear: 'none' },
  kaeru: { n: 'かえる', c: '#86d36a', d: '#4fa53a', ear: 'frog' },
  buta: { n: 'ぶた', c: '#ffc0cb', d: '#f58ba0', ear: 'pig' },
  koala: { n: 'こあら', c: '#b5bfcc', d: '#ffd5dc', ear: 'big' },
  hitsuji: { n: 'ひつじ', c: '#ffe3cf', d: '#ffffff', ear: 'wool' },
};
// 中心(0,0)・はば およそ44 の顔
function head(id, eye = 'open') {
  const a = SP[id], o = `stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const two = f => f(-1) + f(1);
  let ear = '', face = `<ellipse cx="0" cy="0" rx="22" ry="19" fill="${a.c}" ${o}/>`, deco = '', nose = `<path d="M-2.6 4h5.2L0 7z" fill="${LINE}"/>`;
  let mouth = `<path d="M-5 9q2.500 3 5 0q2.500 3 5 0" fill="none" ${o}/>`;
  if (a.ear === 'long') { ear = two(s => `<g transform="rotate(${s * 9} ${s * 9} -15)"><ellipse cx="${s * 9}" cy="-29" rx="6" ry="15" fill="${a.c}" ${o}/><ellipse cx="${s * 9}" cy="-28" rx="2.800" ry="10" fill="${a.d}"/></g>`); nose = `<path d="M-2.6 4h5.2L0 7z" fill="#f58ba0"/>`; }
  if (a.ear === 'tri') ear = two(s => `<path d="M${s * 20} -5L${s * 18} -28L${s * 4} -17z" fill="${a.c}" ${o}/><path d="M${s * 17} -12L${s * 16} -22L${s * 9} -17z" fill="${id === 'neko' ? '#ffb3c1' : '#7a4a2b'}"/>`);
  if (a.ear === 'flop') ear = '';
  if (a.ear === 'round') ear = two(s => `<circle cx="${s * 16}" cy="-15" r="7.500" fill="${id === 'panda' ? a.d : a.c}" ${o}/>`) + (id === 'kuma' ? two(s => `<circle cx="${s * 16}" cy="-15" r="3.800" fill="${a.d}"/>`) : '');
  if (a.ear === 'big') ear = two(s => `<circle cx="${s * 21}" cy="-9" r="11" fill="${a.c}" ${o}/><circle cx="${s * 21}" cy="-9" r="6" fill="${a.d}"/>`);
  if (a.ear === 'pig') ear = two(s => `<path d="M${s * 19} -9L${s * 20} -25L${s * 5} -17z" fill="${a.d}" ${o}/>`);
  if (a.ear === 'tuft') ear = `<path d="M-5 -17q-4 -9 2 -10q0 5 3 2q3 -4 6 0q-4 2 -3 8z" fill="${a.c}" ${o}/>`;
  if (a.ear === 'frog') ear = two(s => `<circle cx="${s * 12}" cy="-16" r="8.500" fill="${a.c}" ${o}/>`);
  if (a.ear === 'wool') {
    ear = two(s => `<ellipse cx="${s * 23}" cy="1" rx="7" ry="4" fill="${a.c}" ${o}/>`) + [...Array(9)].map((_, i) => { const r = (180 + i * 22.5) * Math.PI / 180; return `<circle cx="${20 * Math.cos(r)}" cy="${17 * Math.sin(r)}" r="7.500" fill="#fff" ${o}/>`; }).join('');
    deco = `<path d="M-16 -9q4 6 8 0q4 6 8 0q4 6 8 0q4 6 8 0q-3 -11 -16 -11t-16 11" fill="#fff"/>`;
  }
  if (id === 'inu') { deco = `<ellipse cx="0" cy="8" rx="9" ry="7" fill="#fff"/>` + two(s => `<path d="M${s * 14} -15q${s * 14} 0 ${s * 11} 22q${s * -9} 2 ${s * -11} -22" fill="${a.d}" ${o}/>`); }
  if (id === 'kuma') deco = `<ellipse cx="0" cy="8" rx="9" ry="7" fill="${a.d}"/>`;
  if (id === 'kitsune') deco = two(s => `<path d="M${s * 21} 3Q${s * 11} 0 0 11Q${s * 7} 19 ${s * 13} 15Q${s * 20} 11 ${s * 21} 3z" fill="#fff"/>`) + `<ellipse cx="0" cy="0" rx="22" ry="19" fill="none" ${o}/>`;
  if (id === 'neko') deco = `<path d="M-4 -18l1 7M0 -19v8M4 -18l-1 7" stroke="${a.d}" stroke-width="2.400" stroke-linecap="round"/>` + two(s => `<path d="M${s * 15} 5l${s * 10} -2M${s * 15} 8l${s * 10} 2" stroke="${LINE}" stroke-width="1.200" stroke-linecap="round"/>`);
  if (id === 'panda') deco = two(s => `<ellipse cx="${s * 9}" cy="-1" rx="5.500" ry="7" fill="${a.d}" transform="rotate(${s * 20} ${s * 9} -1)"/>`);
  if (id === 'pengin') deco = `<path d="M0 -8Q-8 -16 -15 -6Q-20 12 0 17Q20 12 15 -6Q8 -16 0 -8z" fill="#fff"/>`;
  if (id === 'koala') { nose = `<ellipse cx="0" cy="3" rx="4" ry="6" fill="${LINE}"/>`; mouth = `<path d="M-4 11q4 3 8 0" fill="none" ${o}/>`; }
  if (id === 'buta') { nose = `<ellipse cx="0" cy="5" rx="7" ry="5" fill="${a.d}" ${o}/><circle cx="-2.400" cy="5" r="1.300" fill="${LINE}"/><circle cx="2.400" cy="5" r="1.300" fill="${LINE}"/>`; mouth = `<path d="M-4 12q4 3 8 0" fill="none" ${o}/>`; }
  if (id === 'hiyoko' || id === 'pengin') { nose = `<path d="M-5 4Q0 0 5 4Q0 11 -5 4z" fill="#ff9a2e" ${o}/>`; mouth = ''; }
  if (id === 'kaeru') { nose = ''; mouth = `<path d="M-10 5q10 9 20 0" fill="none" ${o}/>`; }
  const ey = id === 'kaeru' ? -16 : -2, ex = id === 'kaeru' ? 12 : 9, ec = id === 'panda' && eye !== 'open' ? '#fff' : '#2b2330';
  const eyes = two(s => eye === 'open'
    ? `${id === 'panda' ? `<circle cx="${s * ex}" cy="${ey}" r="3.600" fill="#fff"/>` : ''}<circle cx="${s * ex}" cy="${ey}" r="2.800" fill="#2b2330"/><circle cx="${s * ex + 1}" cy="${ey - 1}" r="1" fill="#fff"/>`
    : `<path d="M${s * ex - 3.5} ${ey}q3.500 ${eye === 'sleep' ? 4 : -5} 7 0" fill="none" stroke="${ec}" stroke-width="2" stroke-linecap="round"/>`);
  return ear + face + deco + two(s => `<circle cx="${s * 15}" cy="6" r="3.200" fill="#ff8fa3" opacity=".6"/>`) + eyes + nose + mouth;
}
const animalSvg = (id, eye = 'happy') => pic('face-' + id) || `<svg viewBox="-34 -48 68 72" aria-hidden="true">${head(id, eye)}</svg>`;

// ---------- シール ----------
// 12の動物 × 2しゅるい（リボン／ぼうし）
const STICKERS = Object.keys(SP).flatMap(id => [{ id: id + '1', sp: id, v: 1 }, { id: id + '2', sp: id, v: 2 }]);
const ST_BG = ['#ffd23f', '#ff9fb0', '#8fdc9b', '#a9d8ff', '#ffb978', '#cdb8ff'];
function stickerSvg(s) {
  if (IMG.has('sticker-' + s.id)) return pic('sticker-' + s.id, 'stk');
  const i = STICKERS.findIndex(x => x.id === s.id);
  const item = s.v === 1
    ? `<path d="M0 25l-13 -6v12zM0 25l13 -6v12z" fill="#ff5a5f" stroke="${LINE}" stroke-width="1.600" stroke-linejoin="round"/><circle cx="0" cy="25" r="3.500" fill="#ffd23f" stroke="${LINE}" stroke-width="1.400"/>`
    : `<path d="M-10 -14L1 -39L11 -14Q0 -9 -10 -14z" fill="#3fb6e8" stroke="${LINE}" stroke-width="1.600" stroke-linejoin="round"/><circle cx="1" cy="-39" r="4" fill="#ffd23f" stroke="${LINE}" stroke-width="1.400"/><circle cx="-2" cy="-20" r="2" fill="#fff"/><circle cx="4" cy="-25" r="2" fill="#fff"/>`;
  return `<svg viewBox="-50 -52 100 100" aria-hidden="true"><circle cy="-2" r="47" fill="#fff"/><circle cy="-2" r="42" fill="${ST_BG[(i * 5 + s.v) % 6]}"/>${head(s.sp, s.v === 1 ? 'open' : 'happy')}${item}</svg>`;
}

// ---------- 生活の場面 ----------
function sceneSvg(ev, sp) {
  if (IMG.has(`scene-${sp}-${ev}`)) return pic(`scene-${sp}-${ev}`, 'scene');
  const a = SP[sp], o = `stroke="${LINE}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"`;
  const at = (x, y, eye, s = .82) => `<g transform="translate(${x} ${y}) scale(${s})">${head(sp, eye)}</g>`;
  const arm = d => `<path d="${d}" fill="none" stroke="${LINE}" stroke-width="8" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${a.c}" stroke-width="5" stroke-linecap="round"/>`;
  const body = (x, y, c) => `<path d="M${x - 13} ${y + 26}Q${x - 14} ${y} ${x} ${y}T${x + 13} ${y + 26}z" fill="${c}" ${o}/>`;
  const win = (x, night) => `<rect x="${x}" y="8" width="28" height="25" rx="3" fill="${night ? '#26386f' : '#9adcff'}" stroke="#fff" stroke-width="3"/>`
    + (night ? `<path d="M${x + 17} 13a7 7 0 1 0 5 12a8 8 0 0 1 -5 -12" fill="#ffe27a"/>` : `<circle cx="${x + 14}" cy="20" r="6.500" fill="#ffb52e"/>`);
  const table = `<rect x="8" y="67" width="104" height="8" rx="3" fill="#c98d5b" ${o}/><path d="M18 75v15M102 75v15" stroke="#a86f3f" stroke-width="6"/>`;
  const S = {
    wake: () => `<rect width="120" height="90" fill="#ffe6a6"/>${win(84, false)}<rect x="8" y="42" width="8" height="44" rx="3" fill="#a86f3f" ${o}/>${body(48, 50, '#8fc7ff')}${arm('M37 58L24 40')}${arm('M59 58L72 40')}${at(48, 40, 'happy')}<path d="M12 68Q60 58 112 68V86H12z" fill="#ff9fb0" ${o}/><path d="M12 74Q60 64 112 74" fill="none" stroke="#fff" stroke-width="4"/>`,
    morning: () => `<rect width="120" height="90" fill="#fff0c2"/>${win(86, false)}${body(50, 47, '#8fc7ff')}${at(50, 40, 'happy')}${table}<ellipse cx="50" cy="66" rx="18" ry="4" fill="#fff" ${o}/><path d="M39 63V53q-3 -7 5 -7h12q8 0 5 7v10z" fill="#ffd99a" stroke="#b8752f" stroke-width="2.400"/><path d="M84 48h14l-2 18H86z" fill="#fff" ${o}/><path d="M85 53h12" stroke="#a9d8ff" stroke-width="2.500"/>`,
    go: () => `<rect width="120" height="90" fill="#9adcff"/><circle cx="16" cy="15" r="8" fill="#ffb52e"/><path d="M0 66Q50 54 120 64V90H0z" fill="#86d36a"/><path d="M66 38L88 20L112 38z" fill="#ff5a5f" ${o}/><rect x="70" y="38" width="38" height="28" fill="#fff" ${o}/><rect x="83" y="48" width="12" height="18" rx="6" fill="#c98d5b" ${o}/><path d="M88 20V8l12 4l-12 4" fill="#ffd23f" ${o}/><path d="M28 78v8M42 78v8" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>${body(35, 54, '#5a86d6')}${at(35, 44, 'happy')}<path d="M19 33Q20 19 35 19T51 33Q35 27 19 33z" fill="#ffd23f" ${o}/><path d="M17 34Q35 26 53 34" fill="none" stroke="#e0a800" stroke-width="3.500" stroke-linecap="round"/><path d="M27 58L46 70" stroke="#ffd23f" stroke-width="3"/><rect x="42" y="67" width="13" height="11" rx="3" fill="#ffd23f" ${o}/>`,
    snack: () => `<rect width="120" height="90" fill="#ffd9e2"/><path d="M0 0h120v10q-7.500 8 -15 0q-7.500 8 -15 0q-7.500 8 -15 0q-7.500 8 -15 0q-7.500 8 -15 0q-7.500 8 -15 0q-7.500 8 -15 0q-7.500 8 -15 0z" fill="#ff9fb0"/>${body(40, 47, '#8fdc9b')}${at(40, 46, 'happy')}${table}<ellipse cx="82" cy="66" rx="25" ry="4" fill="#fff" ${o}/><circle cx="82" cy="49" r="15" fill="#e8a65c" ${o}/><circle cx="82" cy="48" r="12.500" fill="#ff8fa3"/><circle cx="82" cy="49" r="5" fill="#ffd9e2" ${o}/><path d="M74 42l3 1M88 40l2 2M91 51l-1 3M75 54l2 2M82 38v2" stroke="#fff" stroke-width="2.200" stroke-linecap="round"/>`,
    dinner: () => `<rect width="120" height="90" fill="#ffc58a"/>${win(86, true)}${body(50, 47, '#ffd23f')}${at(50, 40, 'happy')}${table}<path d="M22 54Q31 40 40 54z" fill="#fff" ${o}/><path d="M20 54h22q-1 12 -11 12t-11 -12z" fill="#5a86d6" ${o}/><ellipse cx="74" cy="65" rx="25" ry="4.500" fill="#fff" ${o}/><ellipse cx="68" cy="59" rx="11" ry="6" fill="#8a4b2a" ${o}/><circle cx="85" cy="58" r="5" fill="#ff5a5f" ${o}/><circle cx="92" cy="61" r="4" fill="#4fa53a" ${o}/><path d="M31 37q-3 -4 0 -7M36 38q-3 -4 0 -7" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/>`,
    bath: () => `<rect width="120" height="90" fill="#bdeaf2"/><path d="M0 22h120M0 44h120M30 0v44M60 0v44M90 0v44" stroke="#fff" stroke-width="1.600"/>${at(56, 44, 'happy')}<path d="M40 31Q56 21 72 31L70 36Q56 29 42 36z" fill="#ff9fb0" ${o}/><path d="M12 56h96q0 28 -16 28H28q-16 0 -16 -28z" fill="#fff" ${o}/><rect x="8" y="51" width="104" height="8" rx="4" fill="#fff" ${o}/><path d="M22 40q-5 -6 0 -12t0 -12M88 42q-5 -6 0 -12t0 -12M101 36q-4 -5 0 -10t0 -9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
    sleep: () => `<rect width="120" height="90" fill="#26386f"/><path d="M98 9a13 13 0 1 0 10 21a14 14 0 0 1 -10 -21" fill="#ffe27a"/><g fill="#fff"><circle cx="66" cy="12" r="1.800"/><circle cx="20" cy="12" r="1.800"/><circle cx="80" cy="30" r="1.400"/><circle cx="110" cy="44" r="1.600"/></g><rect x="6" y="36" width="8" height="50" rx="3" fill="#a86f3f" ${o}/><rect x="12" y="66" width="100" height="18" rx="4" fill="#fff" ${o}/><ellipse cx="34" cy="60" rx="24" ry="10" fill="#fff" ${o}/>${at(36, 52, 'sleep')}<path d="M50 84V66Q54 54 76 56T112 68V84z" fill="#7aa6f0" ${o}/><g fill="#ffd23f"><circle cx="66" cy="68" r="3"/><circle cx="82" cy="74" r="3"/><circle cx="97" cy="69" r="3"/></g><path d="M62 36h8l-8 9h8M74 21h6l-6 7h6" fill="none" stroke="#fff" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>`,
  };
  return `<svg viewBox="0 0 120 90" class="scene" aria-hidden="true">${S[ev]()}</svg>`;
}
