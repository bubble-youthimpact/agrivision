// 항공 이미지와 분석 지도를 픽셀 단위로 그리는 시연용 렌더러
// 실제 정사영상과 지수 래스터가 있으면 paint()를 이미지 로딩으로 교체하세요.

const cs = {};
function paint(ri, d, l) {
  const key = ri + '-' + d + '-' + l;
  if (cs[key]) return cs[key];
  const reg = R[ri],
    s = reg.s,
    c = Math.cos(reg.r),
    q = Math.sin(reg.r),
    Q = 4 / 3,
    PX = 1600,
    PY = 987,
    im = new ImageData(PX, PY),
    A = im.data,
    pc = {};
  for (let py = 0, p = 0; py < PY; py++)
    for (let px = 0; px < PX; px++, p += 4) {
      const x = px / Q,
        y = py / Q,
        X = x - W / 2,
        Y = y - H / 2,
        u = X * c + Y * q,
        v = -X * q + Y * c;
      let C,
        f = 0;
      const e = reg.sea ? sea(x, y) : -99,
        n = h(px, py, 1) - 0.5;
      if (e > 16) {
        const k = ns(x / 60, y / 26, s + 7),
          m = clamp((95 - e) / 70 + (k - 0.5) * 1.4);
        C = [52 + k * 22 + m * 86, 104 + k * 18 + m * 24, 122 + k * 14 - m * 18];
      } else if (e > 0) {
        C = e < 4 || e > 12 ? [128, 126, 108] : [206, 202, 188];
      } else {
        const b = Math.floor((u + 337) / BW),
          bu = mod(u + 337, BW),
          rb = Math.floor((v + 200) / BH),
          bv = mod(v + 200, BH);
        if (bu > 640) {
          const k = bu - 640;
          C = k < 13 ? [186, 179, 163] : k > 17 && k < 30 ? [66, 84, 84] : [98, 106, 72];
        } else if (bv > 380) C = [182, 173, 154];
        else {
          const cl = (bu / PW) | 0,
            ro = (bv / PH) | 0,
            fu = bu - cl * PW,
            fv = bv - ro * PH,
            I = b * 4 + cl,
            J = rb * 5 + ro,
            o = (pc[I + ',' + J] ??= plot(I, J, s));
          if (fu < 3 || fu > 157 || fv < 2.5 || fv > 73.5) C = [122, 118, 84];
          else if (o.type == 9) {
            const k = mod(fv - 3, 14);
            C =
              k < 11
                ? [232 - Math.abs(k - 4) * 9, 236 - Math.abs(k - 4) * 8, 232 - Math.abs(k - 4) * 6]
                : [112, 104, 78];
          } else {
            const z = val(o, fu, fv, u, v, reg, d);
            f = 1;
            if (l) C = ramp(L[l].c, l == 'y' ? z[2] : l == 'g' ? (z[0] - 0.1) / 0.75 : z[1]);
            else {
              const g = clamp((z[0] - 0.1) / 0.65),
                rw = o.type ? Math.sin(fv * 1.05) * (o.type == 2 ? 20 : 12) : Math.sin(fv * 2.2) * 3.5,
                gd = o.type == 0 && d == 3 ? 0.45 + o.a * 0.5 : 0;
              const tn =
                (o.b - 0.5) * 20 +
                (ns(u / 70, v / 50, s + 11) - 0.5) * 16 +
                (ns(u / 3.2, v / 3.2, s + 12) - 0.5) * 13;
              C = [152 - g * 82 + tn, 136 - g * 38 + tn, 106 - g * 56 + tn * 0.7];
              C = [C[0] + gd * 92, C[1] + gd * 44, C[2] + gd * 18];
              const wt = clamp((z[1] - 0.6) * 2.2) * 0.5;
              C = [
                C[0] * (1 - wt) + 60 * wt + rw,
                C[1] * (1 - wt) + 92 * wt + rw,
                C[2] * (1 - wt) + 92 * wt + rw * 0.6,
              ];
            }
          }
        }
      }
      if (l && !f) {
        const m = (C[0] + C[1] + C[2]) / 3;
        C = C.map((k) => (k * 0.3 + m * 0.7) * 0.62 + 70);
      }
      const t = l ? n * 12 : n * 15;
      A[p] = C[0] + t;
      A[p + 1] = C[1] + t;
      A[p + 2] = C[2] + t;
      A[p + 3] = 255;
    }
  const k = Object.keys(cs);
  if (k.length > 7) delete cs[k[0]];
  return (cs[key] = im);
}
