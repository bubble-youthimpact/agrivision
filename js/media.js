// 현장 사진과 영상: 목록, 배치, 크게 보기
// 파일은 assets/ 폴더에 있음. 이름-s.jpg는 목록용 작은 이미지, 이름.jpg 또는 이름.mp4는 원본
// HTML에서 <div class="shots" data-m="이름 이름"></div>로 원하는 곳에 배치

// [이름, 가로, 세로, 설명, 영상 길이(초)]
const MEDIA = [
  ['setup', 3, 4, 'Setting up the drone on its landing pad'],
  ['reviewing-screen', 3, 4, 'Reviewing the controller screen beside the field'],
  ['controller-briefing', 3, 4, 'Going over the controller before a flight'],
  ['preparing-drone', 3, 4, 'Preparing the drone'],
  ['placing-drone', 3, 4, 'Placing the drone on the landing pad'],
  ['flying-field-edge', 4, 3, 'Flying from the edge of a rice field'],
  ['watching-drone', 3, 4, 'Watching the drone in flight'],
  ['drone-over-rice', 4, 3, 'The drone above a rice field'],
  ['controls', 4, 3, 'Hands on the controller during a flight'],
  ['coming-in-to-land', 4, 3, 'Bringing the drone in to land'],
  ['at-the-field', 4, 3, 'Beside the rice field after flying'],
  ['takeoff-landing', 9, 16, 'Takeoff and landing practice', 25],
  ['toward-field', 9, 16, 'The drone heads out over the field', 27],
  ['over-field', 16, 9, 'Crossing the rice field', 20],
  ['at-the-controls', 9, 16, 'At the controls', 37],
  ['return-flight', 16, 9, 'The drone returns to its pilot', 22],
].map(([id, w, h, cap, sec]) => ({ id, w, h, cap, sec }));

{
  const el = (i) => document.getElementById(i),
    lb = el('lb'),
    // 한 파일로 묶은 미리보기에서는 window.MEDIA_FILES에 내장된 파일을 사용
    file = (n) => window.MEDIA_FILES?.[n] || 'assets/' + n,
    time = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  let at = 0;
  for (const box of document.querySelectorAll('.shots'))
    box.innerHTML = box.dataset.m
      .split(' ')
      .map((id) => {
        const m = MEDIA.find((x) => x.id == id);
        const small = file(id + '-s.jpg'),
          size = `style="aspect-ratio:${m.w}/${m.h}"`,
          img = `<img src="${small}" alt="" loading="lazy">`,
          // 크게 보기는 Media 화면에서만. 다른 화면의 사진은 누를 수 없고, 영상은 그 자리에서 재생
          tile = !box.closest('#v-media')
            ? m.sec
              ? `<video class="tile" ${size} src="${file(id + '.mp4')}" poster="${small}" preload="none" controls muted playsinline aria-label="${m.cap}"></video>`
              : `<div class="tile" ${size}>${img}</div>`
            : `<button class="tile" data-id="${id}" ${size} aria-label="${m.sec ? 'Play video' : 'Enlarge photo'}: ${m.cap}">${img}${m.sec ? `<span class="play"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 3.5v13l11-6.5z"/></svg>${time(m.sec)}</span>` : ''}</button>`;
        return `<figure class="${m.w > m.h ? 'land' : 'port'}" style="flex:${m.w / m.h} 1 0">${tile}<figcaption>${m.cap}</figcaption></figure>`;
      })
      .join('');
  const show = (i) => {
    at = (i + MEDIA.length) % MEDIA.length;
    const m = MEDIA[at],
      n = document.createElement(m.sec ? 'video' : 'img');
    if (m.sec) {
      Object.assign(n, { controls: true, muted: true, playsInline: true, poster: file(m.id + '-s.jpg') });
      n.setAttribute('aria-label', m.cap);
    } else n.alt = m.cap;
    n.width = m.w * 100;
    n.height = m.h * 100;
    n.style.setProperty('--r', m.w / m.h);
    n.src = file(m.id + (m.sec ? '.mp4' : '.jpg'));
    el('lbm').replaceChildren(n);
    el('lbc').textContent = `${m.cap} (${at + 1} of ${MEDIA.length})`;
    if (m.sec) n.play().catch(() => {});
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('.shots button');
    if (!b) return;
    show(MEDIA.findIndex((m) => m.id == b.dataset.id));
    lb.showModal();
  });
  el('lbp').onclick = () => show(at - 1);
  el('lbn').onclick = () => show(at + 1);
  el('lbx').onclick = () => lb.close();
  lb.addEventListener('click', (e) => {
    if (e.target == lb || e.target.id == 'lbm') lb.close();
  });
  // 닫으면 영상도 멈춤
  lb.addEventListener('close', () => el('lbm').replaceChildren());
  lb.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (k && e.target.tagName != 'VIDEO') show(at + k);
  });
  for (const t of ['hashchange', 'popstate']) addEventListener(t, () => lb.open && lb.close());
}
