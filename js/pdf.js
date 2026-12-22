// 화면의 보고서를 PDF 파일로 변환. 외부 라이브러리 없음
// 지원 요소: h3, p, ol, dl, table
// 영문은 PDF 기본 글꼴의 텍스트로, 한글 등 그 밖의 문자가 든 줄은 이미지로 넣어 어느 기기에서나 보이게 함

// 기본 글꼴의 글자 너비(ASCII 32~126, 1/1000em)
const PDF_W = {
  F1: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584,
  ],
  F2: [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, 975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, 333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, 611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584,
  ],
  F3: [
    250, 333, 555, 500, 500, 1000, 833, 278, 333, 333, 500, 570, 250, 333, 250, 278, 500, 500, 500, 500, 500, 500, 500, 500, 500, 500, 333, 333, 570, 570, 570, 500, 930, 722, 667, 722, 722, 667, 611, 778, 778, 389, 500, 778, 667, 944, 722, 778, 611, 778, 722, 556, 667, 722, 722, 1000, 722, 722, 667, 333, 278, 333, 581, 500, 333, 500, 556, 444, 556, 444, 333, 500, 556, 278, 333, 556, 278, 833, 556, 500, 556, 556, 444, 389, 333, 556, 500, 722, 500, 500, 444, 394, 220, 394, 520,
  ],
};

function makePdf(title, root) {
  const PWD = 595.28,
    PHT = 841.89,
    MX = 56,
    TOP = 60,
    BOT = 70,
    BODY = PWD - MX * 2,
    INK = '0.094 0.129 0.114',
    GRAY = '0.337 0.38 0.357',
    LINE = '0.859 0.878 0.867';
  const pages = [],
    images = [];
  let pg,
    y; // 페이지 위에서부터의 거리(pt)
  const newPage = () => {
    pages.push((pg = { ops: [], im: [] }));
    y = TOP;
  };
  const need = (hh) => {
    if (y + hh > PHT - BOT && y > TOP) {
      newPage();
      return true;
    }
  };
  const n2 = (v) => v.toFixed(2);
  const ascii = (t) => /^[\x20-\x7e]*$/.test(t);
  const cv = document.createElement('canvas').getContext('2d');
  const css = (f, size) =>
    `${f == 'F1' ? 400 : 700} ${size}px "Pretendard Variable", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif`;
  const width = (t, f, size) => {
    if (ascii(t)) return ([...t].reduce((s, c) => s + PDF_W[f][c.charCodeAt(0) - 32], 0) * size) / 1000;
    cv.font = css(f, size);
    return cv.measureText(t).width;
  };
  // 너비에 맞춰 줄바꿈. 한 줄보다 긴 낱말은 글자 단위로 나눔
  const wrap = (text, f, size, max) => {
    const out = [];
    for (const raw of String(text).replace(/\t/g, ' ').split(/\r?\n/)) {
      let ln = '';
      for (const word of raw.split(' ')) {
        const next = ln ? ln + ' ' + word : word;
        if (width(next, f, size) <= max) {
          ln = next;
          continue;
        }
        if (ln) out.push(ln);
        ln = '';
        for (const c of word) {
          if (ln && width(ln + c, f, size) > max) {
            out.push(ln);
            ln = '';
          }
          ln += c;
        }
      }
      out.push(ln);
    }
    return out;
  };
  // base: 글자 기준선 위치
  const text = (t, x, base, f, size, color = INK) => {
    if (!t) return;
    if (ascii(t)) {
      pg.ops.push(
        `BT /${f} ${size} Tf ${color} rg ${n2(x)} ${n2(PHT - base)} Td (${t.replace(/[\\()]/g, '\\$&')}) Tj ET`,
      );
      return;
    }
    const k = 4,
      c = document.createElement('canvas'),
      g = c.getContext('2d'),
      w = width(t, f, size) + 2,
      hh = size * 1.5;
    c.width = Math.ceil(w * k);
    c.height = Math.ceil(hh * k);
    g.fillStyle = '#fff';
    g.fillRect(0, 0, c.width, c.height);
    g.scale(k, k);
    g.font = css(f, size);
    g.fillStyle = '#18211d';
    g.fillText(t, 0, size * 1.1);
    const bin = atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]);
    images.push({ w: c.width, h: c.height, data: Uint8Array.from(bin, (ch) => ch.charCodeAt(0)) });
    const id = images.length - 1;
    pg.im.push(id);
    pg.ops.push(
      `q ${n2(c.width / k)} 0 0 ${n2(c.height / k)} ${n2(x)} ${n2(PHT - base + size * 1.1 - c.height / k)} cm /I${id} Do Q`,
    );
  };
  const rule = (at, wd, color) =>
    pg.ops.push(`${color} RG ${wd} w ${MX} ${n2(PHT - at)} m ${n2(PWD - MX)} ${n2(PHT - at)} l S`);
  const para = (t, x = MX, max = BODY) => {
    for (const ln of wrap(t, 'F1', 10.5, max)) {
      need(16);
      text(ln, x, y + 11, 'F1', 10.5);
      y += 16;
    }
  };
  const table = (rows, cols, left) => {
    const PAD = 5,
      LH = 13.5,
      xs = cols.map((_, i) => MX + cols.slice(0, i).reduce((a, b) => a + b, 0));
    const row = (cells, f) => {
      const hh = Math.max(...cells.map((c) => c.length)) * LH + 8;
      cells.forEach((ls, j) =>
        ls.forEach((t, i) =>
          text(
            t,
            left(j) ? xs[j] + PAD : xs[j] + cols[j] - PAD - width(t, f, 9.5),
            y + 4 + 10 + i * LH,
            f,
            9.5,
          ),
        ),
      );
      y += hh;
    };
    const fit = (r, f) => r.map((c, j) => wrap(c, f, 9.5, cols[j] - PAD * 2)),
      headCells = fit(rows[0], 'F2'),
      head = () => {
        rule(y, 1.2, INK);
        row(headCells, 'F2');
        rule(y, 0.8, INK);
      };
    need(60);
    head();
    rows.slice(1).forEach((r, i, all) => {
      const cells = fit(r, 'F1'),
        n = Math.max(...cells.map((c) => c.length)),
        MAX = 40; // 아주 긴 메모는 여러 페이지로 나눔
      for (let s = 0; s < n; s += MAX) {
        const part = cells.map((c) => c.slice(s, s + MAX));
        if (y + Math.min(n - s, MAX) * LH + 8 > PHT - BOT) {
          rule(y, 1.2, INK);
          newPage();
          head();
        }
        row(part, 'F1');
      }
      const last = i == all.length - 1;
      rule(y, last ? 1.2 : 0.5, last ? INK : LINE);
    });
    y += 10;
  };

  newPage();
  for (const ln of wrap(title, 'F3', 21, BODY)) {
    text(ln, MX, y + 18, 'F3', 21);
    y += 26;
  }
  y += 6;
  rule(y, 1.2, INK);
  y += 14;
  const els = [...root.children];
  els.forEach((el, i) => {
    const tag = el.tagName;
    if (tag == 'DL') {
      for (const dt of el.querySelectorAll('dt')) {
        text(dt.textContent, MX, y + 11, 'F1', 10, GRAY);
        text(dt.nextElementSibling.textContent, MX + 120, y + 11, 'F1', 10);
        y += 16;
      }
    } else if (tag == 'H3') {
      y += 14;
      // 제목이 페이지 끝에 홀로 남지 않도록 표가 이어지면 여유를 더 둠
      need(els[i + 1]?.tagName == 'TABLE' ? 95 : 60);
      text(el.textContent, MX, y + 13, 'F3', 14);
      y += 22;
    } else if (tag == 'P') {
      para(el.textContent);
      y += 6;
    } else if (tag == 'OL') {
      [...el.children].forEach((li, j) => {
        need(16);
        text(j + 1 + '.', MX, y + 11, 'F1', 10.5);
        para(li.textContent, MX + 18, BODY - 18);
        y += 2;
      });
      y += 4;
    } else if (tag == 'TABLE') {
      const rows = [...el.rows].map((r) => [...r.cells].map((c) => c.textContent)),
        n = rows[0].length,
        notes = rows[0][n - 1] == 'Notes',
        rest = (BODY * 0.68) / (n - 1),
        cols = notes ? [60, 110, BODY - 170] : rows[0].map((_, j) => (j ? rest : BODY * 0.32));
      table(rows, cols, (j) => !j || notes || rows[0][j] == 'Crop');
    }
  });
  pages.forEach((p, i) => {
    pg = p;
    const t = `Project AgriVision, page ${i + 1} of ${pages.length}`;
    text(t, PWD - MX - width(t, 'F1', 8.5), PHT - 36, 'F1', 8.5, GRAY);
  });

  // 파일 조립: 1 카탈로그, 2 페이지 목록, 3~5 글꼴, 6 정보, 이후 이미지와 페이지
  const enc = new TextEncoder(),
    chunks = [],
    offs = [];
  let at = 0;
  const put = (b) => {
      b = typeof b == 'string' ? enc.encode(b) : b;
      chunks.push(b);
      at += b.length;
    },
    obj = (id, dict, data) => {
      offs[id] = at;
      put(`${id} 0 obj\n${dict}\n`);
      if (data) {
        put('stream\n');
        put(data);
        put('\nendstream\n');
      }
      put('endobj\n');
    },
    im0 = 7,
    pg0 = im0 + images.length,
    esc2 = (t) => t.replace(/[\\()]/g, '\\$&').replace(/[^\x20-\x7e]/g, '?');
  put(new Uint8Array([37, 80, 68, 70, 45, 49, 46, 52, 10, 37, 226, 227, 207, 211, 10])); // %PDF-1.4
  obj(1, '<< /Type /Catalog /Pages 2 0 R /Lang (en) /ViewerPreferences << /DisplayDocTitle true >> >>');
  obj(
    2,
    `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${pg0 + i * 2} 0 R`).join(' ')}] >>`,
  );
  ['Helvetica', 'Helvetica-Bold', 'Times-Bold'].forEach((f, i) =>
    obj(3 + i, `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`),
  );
  obj(6, `<< /Title (${esc2(title)}) /Creator (AgriVision) >>`);
  images.forEach((m, i) =>
    obj(
      im0 + i,
      `<< /Type /XObject /Subtype /Image /Width ${m.w} /Height ${m.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${m.data.length} >>`,
      m.data,
    ),
  );
  pages.forEach((p, i) => {
    const s = enc.encode(p.ops.join('\n')),
      id = pg0 + i * 2;
    obj(
      id,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PWD} ${PHT}] /Contents ${id + 1} 0 R /Resources << /Font << /F1 3 0 R /F2 4 0 R /F3 5 0 R >> /XObject << ${p.im.map((k) => `/I${k} ${im0 + k} 0 R`).join(' ')} >> >> >>`,
    );
    obj(id + 1, `<< /Length ${s.length} >>`, s);
  });
  const xref = at;
  put(
    `xref\n0 ${offs.length}\n0000000000 65535 f \n${offs
      .slice(1)
      .map((o) => String(o).padStart(10, '0') + ' 00000 n \n')
      .join('')}trailer\n<< /Size ${offs.length} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${xref}\n%%EOF\n`,
  );
  return new Blob(chunks, { type: 'application/pdf' });
}
