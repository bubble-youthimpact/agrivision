// 시연용 데이터 생성과 집계
// 실제 데이터를 붙일 때 교체할 파일입니다. 교체 후에도 F, avg, flagged의 형태를 유지하세요.
// F[지역][필지] = { id, key, P: 꼭짓점 4개, o: 작물 정보, t: 촬영일별 {g,w,y,wet,weak,ok} }

const PW = 160,
  PH = 76,
  BW = 674,
  BH = 396;
const plot = (I, J, s) => {
  const q = h(I, J, s + 1),
    t = h(I, J, s + 9);
  return {
    type: t > 0.93 ? 9 : CR[(h(I, J, s + 2) * 5) | 0] == 'rice' ? 0 : h(I, J, s + 2) < 0.8 ? 1 : 2,
    a: h(I, J, s + 3),
    b: h(I, J, s + 4),
    patch: q > 0.5 ? (h(I, J, s + 5) > 0.5 ? 1 : 2) : 0,
    cx: 35 + h(I, J, s + 6) * 90,
    cy: 18 + h(I, J, s + 7) * 40,
    rr: 24 + h(I, J, s + 8) * 26,
    fix: h(I, J, s + 10) > 0.6,
  };
};
// 필지 안 한 점의 생육(g)·수분(w)·수확 전망(y)
const val = (o, fu, fv, u, v, reg, d) => {
  let g =
      [0.4, 0.56, 0.63, 0.57][d] +
      reg.g +
      0.22 * (o.a - 0.4) +
      (ns(u / 31, v / 27, reg.s) * 0.6 + ns(u / 9, v / 8, reg.s + 2) * 0.4 - 0.5) * 0.3,
    w = 0.45 + reg.w + 0.14 * (o.b - 0.5) + (ns(u / 34, v / 34, reg.s + 5) - 0.5) * 0.2;
  if (o.patch) {
    const k = [0.45, 0.8, 1, o.fix ? 0.35 : 1.1][d],
      t = k * Math.exp(-((fu - o.cx) ** 2 + (1.7 * (fv - o.cy)) ** 2) / o.rr ** 2);
    if (o.patch == 1) {
      w += 0.48 * t;
      g -= 0.2 * t;
    } else {
      g -= 0.42 * t;
      w -= 0.1 * t;
    }
  }
  g = clamp(g);
  w = clamp(w);
  return [g, w, clamp(0.82 * g + 0.25 * (1 - 2 * Math.abs(w - 0.5)))];
};
const sea = (x, y) => x + y * -0.42 - W * 0.79;
// 지역마다 화면 안에 온전히 들어오는 필지 목록과 날짜별 집계
const F = R.map((reg, ri) => {
  const c = Math.cos(reg.r),
    q = Math.sin(reg.r),
    a = [];
  for (let I = -9; I < 9; I++)
    for (let J = -14; J < 14; J++) {
      const o = plot(I, J, reg.s);
      if (o.type == 9) continue;
      const u = Math.floor(I / 4) * BW - 337 + mod(I, 4) * PW,
        v = Math.floor(J / 5) * BH - 200 + mod(J, 5) * PH,
        P = [
          [u, v],
          [u + PW, v],
          [u + PW, v + PH],
          [u, v + PH],
        ].map(([m, n]) => [m * c - n * q + W / 2, m * q + n * c + H / 2]);
      if (P.some(([x, y]) => x < 3 || y < 3 || x > W - 3 || y > H - 3 || (reg.sea && sea(x, y) > -2)))
        continue;
      const t = D.map((_, d) => {
        let g = 0,
          w = 0,
          y = 0,
          wet = 0,
          weak = 0,
          ok = 0,
          n = 0;
        for (let fu = 8; fu < 156; fu += 12)
          for (let fv = 6; fv < 73; fv += 8) {
            const z = val(o, fu, fv, u + fu, v + fv, reg, d);
            g += z[0];
            w += z[1];
            y += z[2];
            wet += z[1] > 0.68;
            weak += z[0] < 0.42;
            ok += z[1] >= 0.35 && z[1] <= 0.68;
            n++;
          }
        return {
          g: (g / n) * 100,
          w: (w / n) * 100,
          y: (y / n) * 100,
          wet: (wet / n) * 100,
          weak: (weak / n) * 100,
          ok: (ok / n) * 100,
        };
      });
      a.push({ I, J, o, P, t });
    }
  const Is = [...new Set(a.map((p) => p.I))].sort((x, y) => x - y),
    Js = [...new Set(a.map((p) => p.J))].sort((x, y) => x - y);
  a.forEach((p) => {
    const i = Is.indexOf(p.I),
      j = Js.indexOf(p.J) + 1;
    p.key = R[ri].k + '가나다라마바사아자차카타'[i] + j;
    p.id = 'ABCDEFGHIJKL'[i] + j;
  });
  return a;
});
const avg = (r, d, m) => F[r].reduce((s, p) => s + p.t[d][m], 0) / F[r].length;
// 6월에는 아직 작물이 어려 전체 지수가 낮으므로 생육 부진은 7월부터 판정
const flag = (t, d) => (t.wet >= 8 ? 1 : d > 0 && t.weak >= 12 ? 2 : 0),
  flagged = (r, d) =>
    F[r]
      .filter((p) => flag(p.t[d], d))
      .sort((a, b) => Math.max(b.t[d].wet, b.t[d].weak) - Math.max(a.t[d].wet, a.t[d].weak));
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
const PL = (n, w) => n + ' ' + w + (n == 1 ? '' : 's');
const crop = (p) => ['Rice', 'Soybean', 'Chili pepper'][p.o.type],
  rd = Math.round,
  nid = (p = S.p, d = S.d) => p.key + '@' + D[d],
  ST = { '확인 전': 'Not checked', '현장 확인함': 'Checked on site', '조치 완료': 'Resolved' };
