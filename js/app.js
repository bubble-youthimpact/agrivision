// 화면 동작: 농장 지도, 지역 비교, 보고서, 사진 분석(VARI), 화면 전환

let cut = 42;
const setCut = (v) => {
  cut = clamp(v, 4, 96);
  $('cut').style.left = cut + '%';
  $('c1').style.clipPath = `inset(0 0 0 ${cut}%)`;
  $('fly').setAttribute('aria-valuenow', rd(cut));
};
const seg = (id, a, cur, fn) => {
  $(id).innerHTML = a
    .map(([k, n]) => `<button aria-pressed="${k == cur}" data-k="${k}">${n}</button>`)
    .join('');
  $(id).onclick = (e) => {
    const b = e.target.closest('button');
    if (b) {
      fn(b.dataset.k);
      const f = $(id).querySelector(`[data-k="${b.dataset.k}"]`);
      f && f.focus();
    }
  };
};
function line(el, sets, lo, hi, pad) {
  const w = el.clientWidth;
  if (!w) return;
  const hh = el.height.baseVal.value,
    x = (i) => 38 + (i * (w - 52 - pad)) / 3,
    y = (v) => hh - 28 - ((v - lo) / (hi - lo)) * (hh - 54);
  const lab = sets.map((s) => ({ s, y: y(s.v[3]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < lab.length; i++) lab[i].y = Math.max(lab[i].y, lab[i - 1].y + 18);
  const over = lab.length > 1 ? Math.max(0, lab.at(-1).y - (hh - 30)) : 0;
  const gr = [];
  const sp = hi - lo > 45 ? 20 : 10;
  for (let g = Math.ceil(lo / sp) * sp; g <= hi; g += sp)
    gr.push(
      `<line x1="0" x2="${w - pad}" y1="${y(g)}" y2="${y(g)}" stroke="var(--line)"/><text x="0" y="${y(g) - 4}" font-size="13" fill="var(--sub)">${g}</text>`,
    );
  el.innerHTML =
    gr.join('') +
    D.map(
      (n, i) =>
        `<text x="${x(i)}" y="${hh - 6}" font-size="13" fill="var(--sub)" text-anchor="${i == 0 ? 'start' : i == 3 && !pad ? 'end' : 'middle'}" ${i == 0 ? 'dx="-12"' : i == 3 && !pad ? 'dx="12"' : ''}>${n.split(' ')[0]}</text>`,
    ).join('') +
    sets
      .map(
        (s) =>
          `<polyline points="${s.v.map((v, i) => x(i) + ',' + y(v)).join(' ')}" fill="none" stroke="${s.c}" stroke-width="${s.b ? 2.5 : 1.5}"/>` +
          (s.n
            ? ''
            : s.v
                .map(
                  (v, i) =>
                    `<circle cx="${x(i)}" cy="${y(v)}" r="${i == S.d ? 5 : 3}" fill="${s.c}"/><text x="${x(i)}" y="${y(v) - 12}" font-size="14" font-weight="700" fill="var(--ink)" text-anchor="middle">${rd(v)}</text>`,
                )
                .join('')),
      )
      .join('') +
    (pad
      ? lab
          .map(
            (o) =>
              `<text x="${x(3) + 10}" y="${o.y + 5 - over}" font-size="14" font-weight="${o.s.b ? 700 : 400}" fill="${o.s.b ? o.s.c : 'var(--ink)'}">${o.s.n} ${rd(o.s.v[3])}</text>`,
          )
          .join('')
      : '');
}
function side() {
  const p = S.p,
    t = p.t[S.d],
    f = flag(t, S.d);
  $('sel').setAttribute('points', p.P.join(' '));
  $('sel2').setAttribute('points', p.P.join(' '));
  $('pn').textContent = 'Plot ' + p.id;
  $('pc').textContent = `${R[S.r].n}, ${crop(p).toLowerCase()}, ${D[S.d]}, 2026`;
  $('ms').innerHTML = [
    ['Growth', t.g, 'g'],
    ['Moisture', t.w, 'w'],
    ['Yield outlook', t.y, 'y'],
  ]
    .map(
      ([n, v, k]) =>
        `<div class="m"><span>${n}</span><span class="tr"><i style="width:${v}%"></i><u style="left:${avg(S.r, S.d, k)}%"></u></span><b>${rd(v)}</b></div>`,
    )
    .join('');
  $('ad').className = 'adv ' + ['', 'wet', 'bad'][f];
  $('ad').innerHTML = [
    `<strong>No major issue found</strong>Check for changes at the next flight.`,
    `<strong>Excess water on ${rd(t.wet)}% of the plot</strong>Check inlets and drainage, and consider reducing irrigation in this area.`,
    `<strong>Weak growth on ${rd(t.weak)}% of the plot</strong>Check leaf color and lesions on site, and test the soil if needed.`,
  ][f];
  line($('tl'), [{ v: p.t.map((z) => z.g), c: 'var(--mark)', b: 1 }], 15, 85, 0);
  $('tl').setAttribute('aria-label', 'Growth index: ' + p.t.map((z, i) => D[i] + ' ' + rd(z.g)).join(', '));
  const o = store[nid()] || {};
  seg('st', Object.entries(ST), o.s || '확인 전', (s) => {
    note({ s });
    side();
  });
  $('mm').value = o.m || '';
}
function list() {
  $('ls').innerHTML =
    flagged(S.r, S.d)
      .map((p) => {
        const t = p.t[S.d],
          o = store[nid(p)],
          f = flag(t, S.d);
        return `<tr data-p="${p.id}"><td><button>${p.id}</button></td><td class="l">${crop(p)}</td><td class="l">${f == 1 ? 'Excess water' : 'Weak growth'}</td><td>${rd(f == 1 ? t.wet : t.weak)}%</td><td class="x">${rd(t.g)}</td><td class="x">${rd(t.w)}</td><td class="x">${rd(t.y)}</td><td>${ST[o?.s] || ST['확인 전']}</td></tr>`;
      })
      .join('') || '<tr><td colspan="8">No plots need a field check on this date.</td></tr>';
}
function map() {
  const fl = flagged(S.r, S.d);
  if (!S.p || !F[S.r].includes(S.p))
    S.p =
      fl.find((p) => p.P[0][0] > 560 && p.P[0][0] < 950 && p.P[0][1] > 150 && p.P[0][1] < 560) ||
      fl[0] ||
      F[S.r][0];
  const wt = fl.filter((p) => flag(p.t[S.d], S.d) == 1).length;
  $('mt').textContent = `Crop growth and moisture in ${R[S.r].n}`;
  $('ml').textContent =
    `Flight of ${D[S.d]}, 2026. Field checks are needed for excess water on ${PL(wt, 'plot')} and weak growth on ${PL(fl.length - wt, 'plot')}.`;
  $('fc').innerHTML =
    `<b>Figure 1.</b> Drone photo (left) and ${L[S.l].n.toLowerCase()} map (right) of the ${R[S.r].n} study area, ${D[S.d]}, 2026. Drag the divider to compare; select a plot for its values. Source: AgriVision demonstration dataset.`;
  $('reg').value = $('reg2').value = S.r;
  const l = L[S.l];
  seg(
    'days',
    D.map((n, i) => [i, n]),
    S.d,
    (k) => {
      S.d = +k;
      draw();
    },
  );
  seg(
    'lays',
    Object.entries(L).map(([k, o]) => [k, o.n]),
    S.l,
    (k) => {
      S.l = k;
      draw();
    },
  );
  $('tagr').textContent = l.n + ' map';
  const e = S.l == 'g' ? [10, 85] : [0, 100];
  $('lo').textContent = l.lo + ' (' + e[0] + ')';
  $('hi').textContent = l.hi + ' (' + e[1] + ')';
  {
    const pv = S.d - 1,
      x = (m, u) => {
        const v = rd(avg(S.r, S.d, m)),
          q = pv < 0 ? 0 : v - rd(avg(S.r, pv, m));
        return [
          v + u,
          pv < 0
            ? 'First flight of the season'
            : q == 0
              ? 'No change since ' + D[pv]
              : (q > 0 ? '+' : '−') + Math.abs(q) + ' since ' + D[pv],
        ];
      },
      c = pv < 0 ? 0 : fl.length - flagged(S.r, pv).length;
    $('kp').innerHTML = [
      [...x('g', ''), 'Mean growth index'],
      [...x('ok', '%'), 'Area with adequate moisture'],
      [...x('y', ''), 'Yield outlook index'],
      [
        fl.length + ' of ' + F[S.r].length,
        pv < 0
          ? 'First flight of the season'
          : c == 0
            ? 'No change since ' + D[pv]
            : (c > 0 ? '+' : '−') + Math.abs(c) + ' since ' + D[pv],
        'Plots needing a field check',
      ],
    ]
      .map(([b, d, n]) => `<div>${n}<b>${b}</b><small>${d}</small></div>`)
      .join('');
  }
  $('rmp').style.background = `linear-gradient(90deg,${l.c.map((c) => `rgb(${c})`)})`;
  $('c0')
    .getContext('2d')
    .putImageData(paint(S.r, S.d, ''), 0, 0);
  $('c1')
    .getContext('2d')
    .putImageData(paint(S.r, S.d, S.l), 0, 0);
  side();
  list();
}
function region() {
  const m = S.m,
    a = R.map((r, i) => ({ n: r.n, i, v: avg(i, S.d, m) })).sort((x, y) => y.v - x.v),
    lo = a.at(-1),
    hi = a[0],
    tot = F.reduce((s, f) => s + f.length, 0),
    wet = R.map((_, i) => avg(i, S.d, 'wet')),
    wi = wet.indexOf(Math.max(...wet)),
    fc = R.map((_, i) => flagged(i, S.d).length);
  $('rtb').innerHTML = R.map(
    (r, i) =>
      `<tr data-r="${i}"><td><button>${r.n}</button></td><td class="x">${F[i].length}</td><td>${rd(avg(i, S.d, 'ok'))}%</td><td>${rd(avg(i, S.d, 'g'))}</td><td>${rd(avg(i, S.d, 'y'))}</td><td class="x">${rd(wet[i])}%</td><td class="x">${rd(avg(i, S.d, 'weak'))}%</td><td>${fc[i]}</td></tr>`,
  ).join('');
  $('rt').textContent = 'Irrigation efficiency and crop condition by region';
  $('rd').textContent =
    `${M[m].n} is highest in ${hi.n} and lowest in ${lo.n}. Results cover ${tot} plots in ${R.length} regions on ${D[S.d]}, combined without farm identities.`;
  seg(
    'mets',
    Object.entries(M).map(([k, o]) => [k, o.n]),
    m,
    (k) => {
      S.m = k;
      draw();
    },
  );
  seg(
    'days2',
    D.map((n, i) => [i, n]),
    S.d,
    (k) => {
      S.d = +k;
      draw();
    },
  );
  $('rk').innerHTML = a
    .map(
      (o) =>
        `<button class="rk ${o == lo ? 'low' : ''}" data-r="${o.i}"><span>${o.n}</span><span class="tr"><i style="width:${o.v}%"></i></span><b>${rd(o.v)}${M[m].u}</b></button>`,
    )
    .join('');
  const sets = R.map((r, i) => ({
      n: r.n,
      v: D.map((_, d) => avg(i, d, m)),
      c: i == lo.i ? 'var(--red)' : i == hi.i ? 'var(--blue)' : 'var(--sub)',
      b: i == lo.i || i == hi.i,
    })),
    all = sets.flatMap((s) => s.v);
  line($('rl'), sets, Math.min(...all) - 2, Math.max(...all) + 2, 104);
  $('rl').setAttribute('aria-label', M[m].n + ' by region over the season');
  $('fd').innerHTML = [
    [
      `${rd(hi.v) - rd(lo.v)}${m == 'ok' ? ' pp' : ' pts'}`,
      `Gap between ${hi.n} and ${lo.n} in ${M[m].n.toLowerCase()}`,
    ],
    [`${R[wi].n} ${rd(wet[wi])}%`, 'Region with the largest share of area with excess water'],
    [`${fc.reduce((x, y) => x + y, 0)} plots`, 'Need a field check across all regions'],
  ]
    .map(([b, s]) => `<div><b>${b}</b>${s}</div>`)
    .join('');
}
function report() {
  const r = S.r,
    d = S.d,
    n = R[r].n,
    fl = flagged(r, d),
    v = (m) => rd(avg(r, d, m)),
    all = (m) => rd(R.reduce((s, _, i) => s + avg(i, d, m), 0) / R.length);
  seg(
    'kinds',
    [
      ['farm', 'Farm report'],
      ['policy', 'Policy memo'],
    ],
    S.k,
    (k) => {
      S.k = k;
      draw();
    },
  );
  seg(
    'days3',
    D.map((n, i) => [i, n]),
    d,
    (k) => {
      S.d = +k;
      draw();
    },
  );
  $('cm').textContent = '';
  $('reg').value = $('reg2').value = r;
  $('dt').textContent =
    S.k == 'farm' ? `${n} farm analysis report` : `${n} irrigation and crop condition memo`;
  const wet = fl.filter((p) => flag(p.t[d], d) == 1),
    weak = fl.filter((p) => flag(p.t[d], d) == 2),
    ok = v('ok'),
    ao = all('ok');
  const H = (t) => `<h3>${t}</h3>`,
    P = (t) => `<p>${t}</p>`,
    TB = (h, x) =>
      `<table><thead><tr>${h.map((c, i) => `<th${i ? '' : ' class="l"'}>${c}</th>`).join('')}</tr></thead><tbody>${x.map((q) => `<tr>${q.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
    pt = (a, k) =>
      a.length
        ? TB(
            ['Plot', 'Crop', 'Affected area', 'Growth', 'Moisture'],
            a.map((p) => [p.id, crop(p), rd(p.t[d][k]) + '%', rd(p.t[d].g), rd(p.t[d].w)]),
          )
        : P('No plots in this category.'),
    sum = TB(
      ['Indicator', n, 'All regions'],
      [
        ['Growth index', v('g'), all('g')],
        ['Moisture index', v('w'), all('w')],
        ['Area with adequate moisture', ok + '%', ao + '%'],
        ['Yield outlook index', v('y'), all('y')],
      ],
    );
  const rec = F[r].filter((p) => {
    const o = store[nid(p)];
    return o && (o.m || o.s != '확인 전');
  });
  $('db').innerHTML =
    `<dl><dt>Region</dt><dd>${n}</dd><dt>Flight date</dt><dd>${D[d]}, 2026</dd><dt>Plots analyzed</dt><dd>${F[r].length}</dd><dt>Data</dt><dd>AgriVision demonstration dataset</dd></dl>` +
    (S.k == 'farm'
      ? H('Summary') +
        P(
          `Field checks are needed on ${fl.length} of ${F[r].length} plots: ${wet.length} for excess water and ${weak.length} for weak growth.`,
        ) +
        sum +
        H('Excess water') +
        pt(wet, 'wet') +
        P('Check inlets and drainage, and adjust irrigation intervals.') +
        H('Weak growth') +
        pt(weak, 'weak') +
        P('Check for lesions and leaf discoloration, and test the soil if needed.') +
        H('Field records') +
        (rec.length
          ? TB(
              ['Plot', 'Status', 'Notes'],
              rec.map((p) => [p.id, ST[store[nid(p)].s] || ST['확인 전'], store[nid(p)].m || '']),
            )
          : P('No records entered.'))
      : H('Key findings') +
        P(
          `Adequate moisture covers ${ok}% of the analyzed area in ${n}, ${ok == ao ? 'equal to' : ok > ao ? 'above' : 'below'} the ${R.length}-region average${ok == ao ? '' : ` of ${ao}%`}. Plots needing a field check account for ${rd((fl.length / F[r].length) * 100)}% of those analyzed.`,
        ) +
        sum +
        H('Current condition') +
        TB(
          ['Issue', 'Plots', 'Share of plots'],
          [
            ['Excess water', wet.length, rd((wet.length / F[r].length) * 100) + '%'],
            ['Weak growth', weak.length, rd((weak.length / F[r].length) * 100) + '%'],
          ],
        ) +
        H('Support to consider') +
        `<ol>${(wet.length >= weak.length
          ? ['Drainage repair and inlet management', 'Disease and soil diagnosis for plots with weak growth']
          : ['Disease and soil diagnosis for plots with weak growth', 'Drainage repair and inlet management']
        )
          .concat('Drone image reading practice in the Rural Return Residency Program')
          .map((t) => `<li>${t}</li>`)
          .join('')}</ol>` +
        H('Limitations') +
        P(
          'Results cover the analyzed plots only. Confirm them with field measurements before applying them to the whole region.',
        ));
}
let src = null;
function veg() {
  if (!src) return;
  const { width: w, height: hh } = src,
    a = src.data,
    o = new ImageData(w, hh),
    b = o.data,
    t = $('th').value / 100,
    V = new Float32Array(w * hh);
  let n = 0,
    s = 0,
    tot = 0;
  $('tv').textContent = t.toFixed(2);
  for (let i = 0, p = 0; p < a.length; i++, p += 4) {
    if (a[p + 3] < 20) {
      V[i] = -9;
      continue;
    }
    tot++;
    const d = a[p + 1] + a[p] - a[p + 2],
      x = d < 8 || a[p + 1] <= a[p + 2] ? -1 : clamp((a[p + 1] - a[p]) / d, -1, 1);
    V[i] = x;
    if (x >= t) {
      n++;
      s += x;
    }
  }
  const m = n ? s / n : 0;
  let wk = 0;
  for (let i = 0, p = 0; i < V.length; i++, p += 4) {
    if (V[i] == -9) continue;
    let c;
    if (V[i] >= t) {
      if (V[i] < m - 0.1) wk++;
      c = ramp(L.g.c, 0.6 + (V[i] - m) * 2.6);
    } else {
      const g = ((a[p] + a[p + 1] + a[p + 2]) / 3) * 0.6 + 60;
      c = [g, g, g];
    }
    b[p] = c[0];
    b[p + 1] = c[1];
    b[p + 2] = c[2];
    b[p + 3] = 255;
  }
  $('p1').width = w;
  $('p1').height = hh;
  $('p1').getContext('2d').putImageData(o, 0, 0);
  $('n0').textContent = (tot ? rd((n / tot) * 100) : 0) + '%';
  $('n1').textContent = (n ? rd((wk / n) * 100) : 0) + '%';
  $('n2').textContent = n ? m.toFixed(2) : 'None';
}
const setPic = (im, n) => {
  src = im;
  $('p0').width = im.width;
  $('p0').height = im.height;
  $('p0').getContext('2d').putImageData(im, 0, 0);
  $('pnm').textContent = n;
  veg();
};
const sample = () => {
  $('msg').textContent = '';
  setPic(paint(S.r, S.d, ''), 'Demonstration image');
};
function load(f) {
  if (!f) return;
  const u = URL.createObjectURL(f),
    i = new Image();
  $('msg').textContent = 'Analyzing photo.';
  i.onload = () => {
    const k = Math.min(1, 1400 / Math.max(i.width, i.height)),
      c = document.createElement('canvas');
    c.width = Math.max(1, rd(i.width * k));
    c.height = Math.max(1, rd(i.height * k));
    const x = c.getContext('2d');
    x.drawImage(i, 0, 0, c.width, c.height);
    setPic(x.getImageData(0, 0, c.width, c.height), f.name);
    $('msg').textContent = 'Analysis complete.';
    URL.revokeObjectURL(u);
  };
  i.onerror = () => {
    $('msg').textContent = 'This file can’t be opened. Choose a JPG, PNG or WebP photo.';
    URL.revokeObjectURL(u);
  };
  i.src = u;
}
// 휴대폰·태블릿 메뉴
const head = document.querySelector('header'),
  menu = (on, back) => {
    head.classList.toggle('menu', on);
    $('mb').setAttribute('aria-expanded', on);
    $('mbt').textContent = on ? 'Close' : 'Menu';
    if (back) $('mb').focus();
  },
  isOpen = () => head.classList.contains('menu');
$('mb').onclick = () => menu(!isOpen());
// onclick이 false를 돌려주면 링크 이동이 취소되므로 중괄호로 감쌈
// 주소: 웹에서는 /regions 같은 깨끗한 주소를, 파일로 열거나 다른 페이지 안에 표시할 때는 #region 형식을 사용
// 웹 서버에는 각 주소에 해당하는 regions.html 등이 있어야 함(tools/build_pages.py가 index.html로 생성)
const PATHS = {
    map: '',
    region: 'regions',
    photo: 'photo-analysis',
    report: 'reports',
    media: 'media',
    guide: 'methods',
    about: 'about',
    privacy: 'privacy',
  },
  CLEAN = /^https?:$/.test(location.protocol) && !window.claude && window.top === window,
  BASE = location.pathname.replace(/[^/]*$/, ''),
  urlOf = (v) => (CLEAN ? BASE + PATHS[v] : '#' + v),
  viewNow = () => {
    const old = location.hash.slice(1);
    if (!CLEAN) return old in PATHS ? old : 'map';
    // 예전 #주소로 들어오면 새 주소로 바꿈
    if (old in PATHS) {
      history.replaceState(null, '', urlOf(old));
      return old;
    }
    const p = location.pathname.slice(BASE.length).replace(/\.html$/, '');
    return Object.keys(PATHS).find((v) => PATHS[v] == p) || 'map';
  },
  go = (v) => {
    if (!CLEAN) location.hash = v;
    else if (v != cur) {
      history.pushState(null, '', urlOf(v));
      route();
    }
  };
if (!CLEAN) document.querySelectorAll('a[data-v]').forEach((a) => (a.href = urlOf(a.dataset.v)));
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[data-v]');
  if (!a || !CLEAN || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  go(a.dataset.v);
});
$('nav').onclick = (e) => {
  if (e.target.closest('a') && isOpen()) menu(false, true);
};
head.onclick = (e) => {
  if (e.target == head && isOpen()) menu(false);
};
document.addEventListener('keydown', (e) => e.key == 'Escape' && isOpen() && menu(false, true));
head.addEventListener('focusout', (e) => e.relatedTarget && !head.contains(e.relatedTarget) && menu(false));
matchMedia('(min-width: 901px)').addEventListener('change', () => menu(false));
// 휴대폰 지도 확대: 선택한 필지가 가운데 오도록 이동
const pan = document.querySelector('.pan'),
  center = () => {
    const x = S.p.P.reduce((s, q) => s + q[0], 0) / 4 / W;
    pan.scrollLeft = x * $('stage').offsetWidth - pan.clientWidth / 2;
  };
$('zm').onclick = () => {
  const on = pan.classList.toggle('big');
  $('zm').setAttribute('aria-pressed', on);
  $('zm').textContent = on ? 'Show whole map' : 'Enlarge map';
  if (on) center();
};
const views = Object.keys(PATHS);
let cur = 'map';
function draw() {
  ({ map, region, report, photo: () => src || sample(), media() {}, guide() {}, about() {}, privacy() {} })[cur]();
  const p = S.p;
  S.p = null;
  save();
  S.p = p;
}
function route() {
  const was = cur;
  // 화면을 옮기면 재생 중인 영상을 멈춤
  document.querySelectorAll('.shots video').forEach((v) => v.pause());
  cur = viewNow();
  views.forEach((v) => ($('v-' + v).hidden = v != cur));
  document
    .querySelectorAll('nav a')
    .forEach((a) =>
      a.dataset.v == cur ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
    );
  draw();
  if (was != cur) scrollTo(0, 0);
}
$('reg').innerHTML = $('reg2').innerHTML = R.map((r, i) => `<option value="${i}">${r.n}</option>`).join('');
$('reg').onchange = $('reg2').onchange = (e) => {
  S.r = +e.target.value;
  S.p = null;
  draw();
};
$('stage').onclick = (e) => {
  if (e.target.closest('#fly')) return;
  const b = $('stage').getBoundingClientRect(),
    x = ((e.clientX - b.left) / b.width) * W,
    y = ((e.clientY - b.top) / b.height) * H,
    p = F[S.r].find(({ P }) =>
      P.every(([a, c], i) => {
        const [d, f] = P[(i + 1) % 4];
        return (d - a) * (y - c) - (f - c) * (x - a) >= 0;
      }),
    );
  if (p) {
    S.p = p;
    side();
  }
};
$('nx').onclick = () => {
  const a = F[S.r];
  S.p = a[(a.indexOf(S.p) + 1) % a.length];
  side();
  center();
};
$('ls').onclick = (e) => {
  const b = e.target.closest('[data-p]');
  if (b) {
    S.p = F[S.r].find((p) => p.id == b.dataset.p);
    side();
    center();
    document.querySelector('.desk').scrollIntoView({ block: 'start' });
  }
};
const note = (o) => {
  store[nid()] = { s: '확인 전', m: '', ...store[nid()], ...o };
  save();
  list();
};
$('mm').oninput = () => note({ m: $('mm').value });
const fly = $('fly');
fly.onpointerdown = (e) => {
  fly.setPointerCapture(e.pointerId);
};
fly.onpointermove = (e) => {
  if (fly.hasPointerCapture(e.pointerId)) {
    const b = $('stage').getBoundingClientRect();
    setCut(((e.clientX - b.left) / b.width) * 100);
  }
};
fly.onkeydown = (e) => {
  const k = { ArrowLeft: -4, ArrowRight: 4 }[e.key];
  if (k) {
    e.preventDefault();
    setCut(cut + k);
  }
};
$('rk').onclick = $('rtb').onclick = (e) => {
  const b = e.target.closest('[data-r]');
  if (b) {
    S.r = +b.dataset.r;
    S.p = null;
    go('map');
  }
};
$('up').onchange = (e) => load(e.target.files[0]);
$('ex').onclick = sample;
$('th').oninput = veg;
const vp = $('v-photo');
vp.ondragover = (e) => {
  e.preventDefault();
  vp.classList.add('over');
};
vp.ondragleave = () => vp.classList.remove('over');
vp.ondrop = (e) => {
  e.preventDefault();
  vp.classList.remove('over');
  load(e.dataTransfer.files[0]);
};
// 보고서 내려받기: 아티팩트에서는 downloads 기능을, 일반 웹에서는 링크 방식을 사용
const inClaude = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null;
$('dl').onclick = async () => {
  const say = (t) => ($('cm').textContent = t),
    name = `AgriVision_${R[S.r].n}_${S.k == 'farm' ? 'farm_report' : 'policy_memo'}_2026_${D[S.d].replace(' ', '_')}.pdf`,
    blob = makePdf($('dt').textContent, $('db'));
  $('dl').disabled = true;
  say('Preparing file.');
  try {
    if (inClaude) {
      const d = await inClaude;
      if (!d) return say('Downloads aren’t available in this view.');
      await d.save({ filename: name, data: blob });
      say('Report downloaded.');
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
      say('Download started.');
    }
  } catch {
    say('The report wasn’t downloaded. Select Download report to try again.');
  } finally {
    $('dl').disabled = false;
  }
};
// 저장된 메모 삭제(두 번 눌러 확정)
const ask = (on) => {
  $('keep').hidden = !on;
  $('wipe').textContent = on ? 'Delete permanently' : 'Delete saved notes';
};
$('wipe').onclick = () => {
  const n = Object.keys(store).length;
  if ($('keep').hidden) {
    if (n) ask(true);
    $('wm').textContent = n ? `This deletes ${PL(n, 'saved record')} and can’t be undone.` : 'No saved notes.';
    return;
  }
  store = {};
  save();
  ask(false);
  $('wm').textContent = 'Saved notes deleted.';
};
$('keep').onclick = () => {
  ask(false);
  $('wm').textContent = '';
  $('wipe').focus();
};
addEventListener('hashchange', route);
addEventListener('popstate', route);
let rz;
const ro = new ResizeObserver(() => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (cur == 'map') side();
    if (cur == 'region') region();
  }, 120);
});
ro.observe(document.body);
setCut(42);
route();
