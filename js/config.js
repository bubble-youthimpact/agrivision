// 설정: 지역, 촬영일, 지도 색상표, 공통 계산 함수, 브라우저 저장
// S = 화면 상태(r 지역, d 촬영일, l 지도 항목, p 선택 필지, m 비교 항목, k 문서 종류)
// store = 필지별 조치 상태와 메모

const $ = (i) => document.getElementById(i),
  W = 1200,
  H = 740,
  clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x),
  mod = (a, b) => ((a % b) + b) % b;
const R = [
  { k: '서산', n: 'Seosan', s: 3, r: -0.2, sea: 1, g: 0.02, w: 0.06 },
  { k: '김제', n: 'Gimje', s: 17, r: 0.06, g: 0.07, w: 0.03 },
  { k: '철원', n: 'Cheorwon', s: 29, r: 0.24, g: 0.03, w: -0.03 },
  { k: '의성', n: 'Uiseong', s: 41, r: -0.34, g: -0.05, w: -0.06 },
  { k: '해남', n: 'Haenam', s: 58, r: 0.15, sea: 1, g: 0, w: -0.02 },
  { k: '밀양', n: 'Miryang', s: 73, r: -0.08, g: 0.04, w: 0 },
];
const D = ['Jun 12', 'Jul 10', 'Aug 7', 'Sep 4'];
const L = {
  g: {
    n: 'Growth',
    lo: 'Weak',
    hi: 'Vigorous',
    c: [
      [165, 15, 38],
      [244, 125, 77],
      [254, 228, 150],
      [120, 190, 105],
      [10, 104, 60],
    ],
  },
  w: {
    n: 'Moisture',
    lo: 'Dry',
    hi: 'Excess',
    c: [
      [140, 81, 10],
      [223, 194, 125],
      [240, 241, 238],
      [103, 169, 207],
      [5, 60, 115],
    ],
  },
  y: {
    n: 'Yield outlook',
    lo: 'Low',
    hi: 'High',
    c: [
      [68, 1, 84],
      [59, 82, 139],
      [33, 145, 140],
      [94, 201, 98],
      [253, 231, 37],
    ],
  },
};
const M = {
  ok: { n: 'Adequate moisture', u: '%' },
  g: { n: 'Growth index', u: '' },
  y: { n: 'Yield outlook index', u: '' },
};
const CR = ['rice', 'rice', 'rice', 'soy', 'pepper'];
let S = { r: 0, d: 2, l: 'g', p: null, m: 'ok', k: 'farm' },
  store = {};
try {
  store = JSON.parse(localStorage.getItem('agrivision-notes')) || {};
  Object.assign(S, JSON.parse(localStorage.getItem('agrivision-view')) || {});
} catch {}
if (!R[S.r]) S.r = 0;
if (!D[S.d]) S.d = 2;
if (!L[S.l]) S.l = 'g';
if (!M[S.m]) S.m = 'ok';
S.p = null;
// 메모 키는 '필지@촬영일'. 촬영일이 없는 예전 메모는 마지막으로 본 촬영일로 옮김
for (const k of Object.keys(store))
  if (!k.includes('@')) {
    store[k + '@' + D[S.d]] ??= store[k];
    delete store[k];
  }
const save = () => {
  try {
    localStorage.setItem('agrivision-notes', JSON.stringify(store));
    localStorage.setItem('agrivision-view', JSON.stringify(S));
  } catch {}
};
const h = (a, b, k) => {
  let n = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263) + Math.imul(k | 0, 1274126177)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const ns = (x, y, k) => {
  const i = Math.floor(x),
    j = Math.floor(y);
  let a = x - i,
    b = y - j;
  a = a * a * (3 - 2 * a);
  b = b * b * (3 - 2 * b);
  const p = h(i, j, k),
    q = h(i + 1, j, k),
    r = h(i, j + 1, k),
    s = h(i + 1, j + 1, k);
  return p + (q - p) * a + (r - p) * b + (p - q - r + s) * a * b;
};
const ramp = (c, t) => {
  t = clamp(t) * (c.length - 1);
  const i = Math.min(c.length - 2, t | 0),
    f = t - i;
  return [0, 1, 2].map((k) => c[i][k] + (c[i + 1][k] - c[i][k]) * f);
};
