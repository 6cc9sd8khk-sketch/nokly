/* Nokly, лендинг.
   ┌─────────────────────────────────────────────────────────────────────────┐
   │ FORM_URL - адрес, который принимает заявки (POST, JSON:                 │
   │            {contact, flats, consent, page}). Пока он пустой, форма       │
   │            ничего не отправляет и честно об этом говорит.                │
   │ POLICY_URL - ссылка на политику обработки данных. Пока пусто -           │
   │            открывается пояснение, что текста ещё нет.                    │
   └─────────────────────────────────────────────────────────────────────────┘ */
const FORM_URL = '';
const POLICY_URL = '';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const MOVE = document.documentElement.classList.contains('m');
const cl = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const seg = (v, a, b) => cl((v - a) / (b - a)), io3 = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2, out3 = t => 1 - (1 - t) ** 3;
const put = (e, k, v) => { v = String(v); const c = e._v || (e._v = {}); if (c[k] !== v) { c[k] = v; k[0] == '-' ? e.style.setProperty(k, v) : e.style[k] = v } };  // пишем стиль, только если он изменился
const wait = ms => new Promise(r => setTimeout(r, ms));
const A = p => (window.NOKLY_ASSETS || {})[p] || p;                  // в сборке «одним файлом» картинки лежат внутри
const later = fn => document.readyState == 'complete' ? fn() : addEventListener('load', fn, { once: true });
const seen = (el, fn, o = .35) => { const i = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { i.disconnect(); fn() } }, { threshold: o }); i.observe(el) };

/* ================= 1. Первый экран =================
   Слои сцены: «Сцена/КАК СОБРАТЬ.md». Числа - из кадры/geometry-d.json и geometry-m.json.
   WH - высота слоя стены: он длиннее экрана, чтобы нижние комнаты закончились рамкой уже под первым экраном. */
const GEO = {
  d: { W: 1440, H: 900, WH: 1000, M: 67, VP: [560, 575], S: [10.364, 16.42, 5.338, 8.662],
    rooms: { O: [[356, 622, 706, 838], [370.7, 636.7, 691.3, 823.3]], K: [[-74, 694, 292, 910], [-59.3, 708.7, 277.3, 895.3]], L: [[770, 770, 1104, 986], [784.7, 784.7, 1089.3, 971.3]], Y: [[1168, 652, 1522, 868], [1182.7, 666.7, 1507.3, 853.3]] },
    blocks: [[0, 668.5, 316.5, 435, 234.5], [.99, 672.5, 306, 453, 244], [1.95, 676.5, 295, 472.5, 254], [2.87, 680.5, 283.5, 493, 264.5], [3.75, 684.5, 271.5, 514, 275.5], [4.59, 689, 259, 536, 287], [5.4, 693.5, 246, 558.5, 299], [6.18, 698, 232.5, 583, 311.5], [6.92, 702.5, 218.5, 607.5, 324.5], [7.64, 707, 204, 634, 338], [8.33, 712, 189, 661.5, 351.5], [9, 716.5, 173, 690.5, 366.5]],
    cal: [852, 294, 182], letter: [1140, 484], note: [1404, 164],
    caps: { O: [356, 610], K: [72, 682], L: [770, 758], Y: [1168, 640], N: [1122, 322, 280] } },
  m: { W: 390, H: 844, WH: 968, M: 60, VP: [-30, 705], S: [.247, 3.959, 3.117, 5.741],
    rooms: { O: [[-150, 716, 150, 914], [-136.8, 729.2, 136.8, 900.8]], K: [[182, 756, 480, 954], [195.2, 769.2, 466.8, 940.8]] },
    blocks: [[0, 4.333, 496.333, 236.333, 172], [.99, 5.333, 488, 246.333, 178.667], [1.95, 6.667, 479, 256.667, 186.333], [2.87, 8, 469.667, 267.333, 194.333], [3.75, 9.333, 460, 278.667, 202.333], [4.59, 11, 450.333, 290, 210.667], [5.4, 12.333, 439.667, 302, 219.667], [6.18, 14, 429, 314.667, 228.667], [6.92, 15.333, 417.667, 327.667, 238.667], [7.64, 17, 406, 341.333, 248.333], [8.33, 18.667, 393.667, 355.667, 259], [9, 20, 381, 370, 270]],
    cal: [70, 486, 146], letter: [208, 590], note: null,
    caps: { O: [20, 706, 140], K: [196, 746, 180], N: [250, 504, 130] } }
};
const D0 = 25, DEP = 5, FLY = 9, SUN = [-.125, -.575];
const CAPS = { N: 'Письмо пришло - бронь в календаре', O: 'Гость спросил ночью. Ответ ушёл', K: 'Договор подписан по SMS', L: 'Гость выехал - уборка назначена', Y: 'Видно, сколько принесла квартира' };

const hero = $('#hero'), pin = $('.hero-pin'), scene = $('#scene');
let H = null;                      // собранная сцена
function buildScene(V) {
  const G = GEO[V], { W, H: HH, WH, M, VP, S } = G, img = 'img/';
  const keys = Object.keys(G.rooms), box = [Math.min(...G.blocks.map(b => b[1])), Math.min(...G.blocks.map(b => b[2])), Math.max(...G.blocks.map(b => b[1] + b[3])), Math.max(...G.blocks.map(b => b[2] + b[4]))];
  const R = (r, id = '') => `<rect ${id} pathLength="1" x="${r[0]}" y="${r[1]}" width="${r[2] - r[0]}" height="${r[3] - r[1]}"/>`;
  const slot = [S[0] * M, HH - S[3] * M, S[1] * M, HH - S[2] * M];
  const cap = k => { const c = G.caps[k]; return c ? `<span class="cap" data-k="${k}" style="left:${c[0]}px;top:${c[1]}px;${c[2] ? `width:${c[2]}px` : 'white-space:nowrap'}">${CAPS[k]}</span>` : '' };
  // маленькие знаки на стенах комнат: сообщение, договор, задача, столбики
  const glyph = V == 'd' ? `
    <g class="gl" data-k="O"><rect x="574" y="650" width="74" height="19" rx="9.5" fill="#fff"/><path d="M585 659.500h44" stroke="#8D94B8" stroke-width="3"/><rect x="600" y="675" width="74" height="19" rx="9.500" fill="#AEB8FF"/><path d="M611 684.500h50" stroke="#1C2688" stroke-width="3"/></g>
    <g class="gl" data-k="K"><path d="M229 722h38v52h-38z" fill="#fff"/><path d="M235 731h20M235 738h26M235 745h26" stroke="#B9BFDD" stroke-width="2.400"/><path d="M235 764c4-9 8-9 7-3s6-6 8-3 6 2 10-2" stroke="#3442C8" stroke-width="2" fill="none"/></g>
    <g class="gl" data-k="L"><path d="M930 800h62v42h-62z" fill="#fff"/><path d="M938 812h34" stroke="#3442C8" stroke-width="3.400"/><path d="M938 822h24" stroke="#B9BFDD" stroke-width="2.600"/><circle cx="979" cy="829" r="6" fill="none" stroke="#3442C8" stroke-width="2.4"/></g>
    <g class="gl bars" data-k="Y" fill="#fff"><path d="M1290 742h9v-18h-9zM1303 742h9v-27h-9zM1316 742h9v-22h-9zM1329 742h9v-36h-9z"/><path d="M1342 742h9v-52h-9z" fill="#AEB8FF"/></g>` : `
    <g class="gl" data-k="O"><rect x="22" y="744" width="62" height="17" rx="8.500" fill="#fff"/><path d="M32 752.500h36" stroke="#8D94B8" stroke-width="3"/><rect x="42" y="766" width="62" height="17" rx="8.500" fill="#AEB8FF"/><path d="M52 774.500h42" stroke="#1C2688" stroke-width="3"/></g>`;
  scene.className = 'scene v-' + V; scene.style.width = W + 'px'; scene.style.height = HH + 'px';
  scene.innerHTML = `<img src="${A(`${img}wall-${V}-off.webp`)}" width="${W}" height="${WH}" alt="">` +
    // слой света - ровно по комнате: прозрачность меняет видеокарта, стена не перерисовывается
    keys.map(k => { const [a, b, c, d] = G.rooms[k][0], x = Math.max(0, a), y = Math.max(0, b); return `<div class="lampr" data-k="${k}" style="opacity:0;left:${x}px;top:${y}px;width:${Math.min(W, c) - x}px;height:${Math.min(WH, d) - y}px;background-image:url(${A(`${img}wall-${V}-on.webp`)});background-size:${W}px ${WH}px;background-position:${-x}px ${-y}px"></div>` }).join('') +
    `<svg width="${W}" height="${WH}" viewBox="0 0 ${W} ${WH}">${glyph}</svg><canvas class="shc" width="${W / 2}" height="${WH / 2}" style="width:${W}px;height:${WH}px"></canvas>
    <svg class="lines" width="${W}" height="${WH}" viewBox="0 0 ${W} ${WH}">${keys.map(k => R(G.rooms[k][0], `data-k="${k}"`)).join('')}${R(slot, 'data-k="N"')}</svg>
    <div class="cv" style="width:${W}px;height:${HH}px;--vx:${VP[0]}px;--vy:${VP[1]}px"><canvas style="position:absolute;left:${box[0]}px;top:${box[1]}px;width:${box[2] - box[0]}px;height:${box[3] - box[1]}px"></canvas></div>
    <div class="wcal" style="width:300px;height:148px">${'<i></i>'.repeat(21)}<b style="left:94px;top:56px;width:152px;height:36px;font-size:25px">Дарья</b></div>
    ${keys.map(cap).join('')}${cap('N')}${G.note ? `<span class="note" style="right:${W - G.note[0]}px;left:auto;top:${G.note[1]}px;transform:translateY(-100%)">Пример. Имена, даты и суммы придуманы.</span>` : ''}
    <div class="air hl"><div class="paper"><b>Новая бронь</b><span>Дарья, 12-15 января</span><span>Лесная, 12<small>Пример</small></span></div></div>`;
  const RES = V == 'd' ? 2 : 3, cv = $('.cv canvas', scene); cv.width = (box[2] - box[0]) * RES; cv.height = (box[3] - box[1]) * RES;
  const fr = G.blocks.map((b, i) => ({ out: b[0], x: b[1], y: b[2], w: b[3], h: b[4], src: A(`${img}block-${V}-${String(i).padStart(2, '0')}.webp`), im: null }));
  // Safari иногда отклоняет decode() у целой картинки: тогда берём её после обычной загрузки
  const load = f => { const i = new Image; i.src = f.src; const ok = () => { f.im = i }; return i.decode().then(ok, () => i.complete && i.naturalWidth ? ok() : new Promise(r => { i.onload = () => { ok(); r() }; i.onerror = r })) };
  const off = { src: A(`${img}block-${V}-11-off.webp`) };
  const c = G.cal, sw = D0 / (D0 - FLY + DEP - .2);
  const h = { V, G, RES, box, fr, off, slot, cv, cx: cv.getContext('2d'), sh: $('.shc', scene).getContext('2d'), wrap: $('.cv', scene), cal: $('.wcal', scene), hl: $('.hl', scene), lamp: 0, shown: -1, shLamp: -1, shO: -1,
    cw: [(c[0] - VP[0]) / sw, (c[1] - VP[1]) / sw, c[2] / sw / 300], room: Object.fromEntries(keys.map(k => [k, $(`.lampr[data-k=${k}]`, scene)])) };
  // сначала крайний кадр; кадры движения - после загрузки страницы, без движения они не нужны вовсе
  h.ready = Promise.all([load(fr[11]), load(off)]).then(() => { h.on = 1; draw(); if (MOVE) later(() => { for (let i = 10; i >= 0; i--) load(fr[i]).then(draw) }) });
  return h;
}
let sway = 0, push = 0, pushT = 0, heroT = 0, ptr = null;
function fit() {
  const w = innerWidth, h = pin.clientHeight, V = w < 700 ? 'm' : 'd';
  if (!H || H.V != V) { const lit = H && H.lit; H = buildScene(V); if (lit) light(true) }
  let k, ox = 0, oy = 0, ty = 148;
  if (V == 'm') { k = w / 390; oy = Math.max(0, h - 844 * k) }
  else if (w / h < 1.12) { k = w / 900; ox = w - 1440 * k; oy = h - 850 * k; ty = 88 }
  else { k = w / 1440; oy = h - 900 * k; oy = oy < 0 ? Math.max(112 - 173 * k, oy * .62) : oy; ty = Math.max(104, 148 * k + oy * .7) }
  const st = pin.style; st.setProperty('--k', k); st.setProperty('--ox', ox + 'px'); st.setProperty('--oy', oy + 'px'); st.setProperty('--ty', ty + 'px'); hero.parentNode.style.setProperty('--low', Math.max(0, oy + H.G.WH * k - h).toFixed(1) + 'px'); st.setProperty('--ck', V == 'm' ? .87 : Math.max(1, .92 / k));
  H.k = k; H.ox = ox; H.oy = oy; for (const c in H.G.caps) { const e = $(`.cap[data-k=${c}]`, scene); if (!e) continue; e.style.left = Math.max(H.G.caps[c][0], (20 - ox) / k) + 'px'; const fr = H.G.rooms[c]; if (fr) e.hidden = fr[0][2] * k + ox < 120 } draw();
}
function draw() {
  if (!H || !H.on) return;
  const { G, fr, cx, box, RES } = H, { M, VP, S, W, H: HH } = G, t = heroT;
  const o = Math.max(0, FLY * (1 - io3(seg(t, .08, .84))) + (sway + push) * (1 - seg(t, 0, .5)));
  let b = null; for (const f of fr) if (f.im && (!b || Math.abs(f.out - o) < Math.abs(b.out - o))) b = f;
  const top = b === fr[11], lk = top ? H.lamp : 1;
  if (H.shown !== b || H.shLamp !== lk) {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, H.cv.width, H.cv.height);
    const p = [(b.x - box[0]) * RES, (b.y - box[1]) * RES, b.w * RES, b.h * RES];
    if (lk < 1 && H.offIm) cx.drawImage(H.offIm, ...p);
    cx.globalAlpha = lk; cx.drawImage(b.im, ...p); cx.globalAlpha = 1; H.shown = b; H.shLamp = lk;
  }
  H.wrap.style.transform = `scale(${(D0 - b.out) / (D0 - o)})`;
  // тень квартиры: ближние слои плотные и резче, дальние мягче и сходят на нет; вокруг блока - ореол, чтобы белая рамка читалась на белой стене
  if (Math.abs(H.shO - o) > (t ? .012 : .05)) {
    H.shO = o; const s = H.sh, SH = G.WH / 2, sc = (D0 - b.out) / (D0 - o), yb = (VP[1] + (b.y + b.h - VP[1]) * sc) / 2, far = 3000, bw = (S[1] - S[0]) * M / 2, bh = (S[3] - S[2]) * M / 2;
    s.setTransform(1, 0, 0, 1, 0, 0); s.globalCompositeOperation = 'source-over'; s.clearRect(0, 0, W, SH); s.shadowOffsetX = far; s.shadowColor = '#000'; s.globalAlpha = cl(o / .4);
    let y1 = 0; for (let i = 0; i < 6; i++) { const d = mix(o, Math.max(0, o - DEP), i / 5), y = (HH - (S[3] + SUN[1] * d) * M) / 2; s.shadowBlur = .8 + d * 2.4; y1 = Math.max(y1, y + bh + s.shadowBlur * .6); s.fillRect((S[0] + SUN[0] * d) * M / 2 - far, y, bw, bh) }
    s.globalAlpha = 1; s.shadowColor = 'transparent'; s.globalCompositeOperation = 'source-in';
    const g = s.createLinearGradient(0, yb, 0, Math.max(yb + 4, y1)); [[0, .4], [.3, .25], [.65, .09], [1, 0]].forEach(([k, a]) => g.addColorStop(k, `rgba(52,72,128,${a})`)); s.fillStyle = g; s.fillRect(0, 0, W, SH);
    s.globalCompositeOperation = 'destination-out'; s.fillStyle = 'rgba(0,0,0,.65)'; for (const k in G.rooms) { const r = G.rooms[k][1]; s.fillRect(r[0] / 2, r[1] / 2, (r[2] - r[0]) / 2, (r[3] - r[1]) / 2) }
    s.globalCompositeOperation = 'destination-over'; s.globalAlpha = cl(o / 4); s.shadowColor = 'rgba(52,72,128,.3)'; s.shadowBlur = 30; s.fillStyle = '#000';
    s.fillRect((VP[0] + (b.x + b.w * .13 - VP[0]) * sc) / 2 - far, (VP[1] + (b.y + 6 - VP[1]) * sc) / 2, (b.w * .87 - 6) * sc / 2, (b.h - 12) * sc / 2); s.globalAlpha = 1; s.shadowColor = 'transparent';
  }
  // календарь висит на задней стене и едет вместе с ней
  const sw = D0 / (D0 - o + DEP - .2), cxp = VP[0] + H.cw[0] * sw, cyp = VP[1] + H.cw[1] * sw, cs = H.cw[2] * sw; H.cal.style.transform = `translate(${cxp}px,${cyp}px) scale(${cs})`;
  // письмо летит в календарь
  const f = MOVE ? io3(seg(t, .02, .5)) : 0, e = MOVE ? seg(t, .44, .6) : 1, L = G.letter, lw = H.V == 'd' ? 228 : 168, tx = cxp + 94 * cs, tyy = cyp + 50 * cs, ls = mix(1, 152 * cs / lw, f);
  const fx = ptr ? ptr[0] * -12 : 0, fy = ptr ? ptr[1] * -8 : 0;
  H.hl.style.transform = `translate(${mix(L[0] + fx, tx, f)}px,${mix(L[1] + fy + sway * 26, tyy, f) - Math.sin(f * Math.PI) * 60}px) scale(${ls})`; H.hl.style.transformOrigin = '0 0';
  H.hl.style.opacity = MOVE ? 1 - seg(t, .47, .54) : 1; put(H.hl, '--o', mix(1, .1, f).toFixed(2)); put(H.cal, '--f', e);
  const set = t > .835; if (H.set !== set) { H.set = set; $('.lines rect[data-k=N]', scene).classList.toggle('on', set); $('.cap[data-k=N]', scene).classList.toggle('on', set) }
}
async function light(fast) {
  const h = H; h.lit = true; await h.ready; h.offIm = new Image; h.offIm.src = h.off.src; try { await h.offIm.decode() } catch { } h.shLamp = -1; draw();
  const on = k => { if (h.room[k]) { h.room[k].style.opacity = 1; h.room[k].dataset.base = 1 } $$(`[data-k=${k}]`, scene).forEach(e => { if (!e.classList.contains('lampr')) e.classList.add('on') }) };
  document.documentElement.classList.add('lit');
  if (!MOVE || fast) { h.lamp = 1; Object.keys(h.room).forEach(on); draw(); h.live = MOVE; return }
  const t0 = performance.now(), step = n => { h.lamp = out3(cl((n - t0 - 150) / 1000)); draw(); h.lamp < 1 && requestAnimationFrame(step) }; requestAnimationFrame(step);
  let i = 0; for (const k of ['O', 'Y', 'K', 'L']) if (h.room[k]) setTimeout(on, 420 + 260 * i++, k); await wait(1700); h.live = 1;
}
// свет идёт за курсором; без курсора комнаты сами гаснут и загораются
function lamps() {
  if (!H || !H.live) return;
  for (const k in H.room) {
    let v = 1; if (ptr && ptr[4]) { const r = H.G.rooms[k][0], x = (ptr[2] - H.ox) / H.k, y = (ptr[3] - H.oy) / H.k, dx = x - cl(x, r[0], r[2]), dy = y - cl(y, r[1], r[3]); v = y < 540 ? .82 : cl(1.12 - Math.hypot(dx, dy) / 330, .06, 1) }
    if (H.dim === k) v = .05; H.room[k].style.opacity = v;
  }
}

/* ================= 3. Почта: слова переезжают из письма в приложение ================= */
const mail = $('#pochta'), mPin = $('#mailPin'), fly = $('#fly'), letters = $$('.letter', mail), app = $('#mailApp'), mEnd = $('.mail-end'), mHead = $('.mail-head');
let ML = null;
function mailFit() {
  if (!MOVE) return;
  letters.forEach(l => { l.style.transform = 'none' }); const P = mPin.getBoundingClientRect(), rel = r => ({ x: r.left - P.left + r.width / 2, y: r.top - P.top + r.height / 2, w: r.width, h: r.height });
  fly.innerHTML = ''; ML = letters.map(l => $$('mark', l).map(m => { const c = document.createElement('div'); c.className = 'chip'; c.innerHTML = `<span>${m.textContent}</span>`; c.style.fontSize = getComputedStyle(m).fontSize; c.style.visibility = 'hidden'; fly.append(c); return { m, c, keep: m.dataset.keep, tw: c.firstChild.offsetWidth, a: rel(m.getBoundingClientRect()), b: rel($('#' + m.dataset.to).getBoundingClientRect()), n: $(`[data-for=${m.dataset.to}]`) } }));
}
function mailDraw(p) {
  if (!ML) return;
  letters.forEach((l, i) => {
    const u = p / .3 - i, on = u > -.02 && u < 1.02 || i == 0 && u <= 0, s = l.style; put(l, 'visibility', on ? 'visible' : 'hidden');
    if (on) { const e = i ? out3(seg(u, 0, .2)) : 1, x = seg(u, .88, 1); s.transform = `translate(${(1 - e) * -90}px,${(1 - e) * innerHeight * .5 - x * 50}px) scale(${1 + (1 - e) * .25 - x * .04})`; s.opacity = Math.min(1, e * 3) * (1 - x); put(l, '--o', mix(1.5, .8, e).toFixed(3)) }
    ML[i].forEach((f, j) => {
      const hi = seg(u, .2 + j * .04, .3 + j * .04), t = io3(seg(u, .4 + j * .05, .68 + j * .05)), g = t > 0; put(f.m, 'background', g ? 'none' : `rgb(52 66 200/${hi})`); put(f.m, 'color', g ? '#7F86AD' : hi > .5 ? '#fff' : '');
      const c = f.c.style; if (!on || !g || t >= 1) put(f.c, 'visibility', 'hidden'); else { const w = mix(f.a.w, f.b.w, t), h = mix(f.a.h, f.b.h, t), k = Math.sin(t * Math.PI); put(f.c, 'visibility', 'visible'); c.width = w + 'px'; c.height = h + 'px'; c.transform = `translate(${mix(f.a.x, f.b.x, t) - w / 2}px,${mix(f.a.y, f.b.y, t) - h / 2 - k * 46}px) scale(${1 + k * .16})`; c.boxShadow = `${-10 * k}px ${46 * k}px ${16 * k}px #1c268833`; const sp = f.c.firstChild.style; sp.opacity = f.keep ? 1 : 1 - seg(t, .3, .6); if (f.keep) sp.transform = `translateX(${(f.keep == 'l' ? -1 : 1) * t * Math.max(0, (w - f.tw) / 2 - 13)}px)` }
      if (j == ML[i].length - 1 || ML[i][j + 1].n !== f.n) f.n.classList.toggle('on', t >= 1);
    })
  });
  const e = seg(p, .9, .96); put(mEnd, 'opacity', e); put(app, '--ln', seg(p, .88, .985));
}

/* ================= 8. Всё, что вокруг ================= */
// на компьютере экран стоит, строки сменяет прокрутка; нажатие переводит прокрутку к своей строке
const PINNED = matchMedia('(min-width:900px) and (min-height:640px) and (prefers-reduced-motion:no-preference)'), its = $$('.it');
let itOn = 0; const openIt = n => { if (n === itOn) return; itOn = n; its.forEach((x, i) => { x.classList.toggle('on', i === n); $('button', x).setAttribute('aria-expanded', i === n) }) };
its.forEach((it, i) => $('button', it).onclick = () => {
  if (PINNED.matches && MOVE) { const r = rest.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * (i + .5) / its.length, behavior: 'instant' }); openIt(i) }
  else openIt(innerWidth < 900 && i === itOn ? -1 : i);
});

/* ================= прокрутка: одна на всю страницу ================= */
const top_ = $('.top'), night = $('#gosti'), roomO = $('#roomO'), bits = $$('.bits .air'), mess = $('.mess'), outs = $$('.go'), pass = $('#gate'), rest = $('#vokrug'), suns = $$('.sun');
let lastY = scrollY, tick = 0;
const vis = r => r.bottom > -200 && r.top < innerHeight + 200;
function frame() {
  tick = 0; const y = scrollY, vh = innerHeight;
  if (Math.abs(y - lastY) > 6 || y < 10) { top_.classList.toggle('hide', y > lastY && y > 120); top_.classList.toggle('solid', y > vh * .5); lastY = y }
  if (!MOVE) return;
  // сначала все замеры, потом все записи: иначе браузер пересчитывает стили по несколько раз за кадр
  const B = e => e.getBoundingClientRect(), hr = B(hero), mr = B(mess), ar = B(mail), pr = B(pass), nr = B(night), rr = B(rest), sr = suns.map(e => B(e.parentNode));
  const ph = pin.clientHeight, st = innerWidth < 900 ? mHead.offsetHeight : 0, mh = mPin.clientHeight, amp = innerWidth < 700 ? 70 : 190;
  if (hr.bottom > -50) { heroT = cl(-hr.top / (hr.height - ph)); draw() }
  if (vis(mr)) { const q = (mr.top + mr.height / 2 - vh / 2) / vh; bits.forEach(b => put(b, 'transform', `translate3d(0,${(q * +b.dataset.d * amp).toFixed(1)}px,0)`)) }
  if (vis(ar)) mailDraw(cl(-(ar.top + st) / (ar.height - st - mh)));
  if (vis(pr)) outs.forEach((o, i) => put(o, '--x', (1 - io3(seg(vh * .62 - pr.top, i * 80, i * 80 + vh * .36))).toFixed(3)));
  if (PINNED.matches && vis(rr)) openIt(cl(Math.floor(-rr.top / (rr.height - vh) * its.length), 0, its.length - 1));
  if (vis(nr)) put(roomO, '--c', cl(nr.top / vh).toFixed(3));
  suns.forEach((e, i) => { const r = sr[i]; if (vis(r)) put(e, 'transform', `translate(${((r.top / vh) * 90).toFixed(1)}px,${((r.top / vh) * -50).toFixed(1)}px)`) });
}
const ask = () => { tick || (tick = requestAnimationFrame(frame)) };
addEventListener('scroll', ask, { passive: true });
let rt; const refit = () => { fit(); mailFit(); frame() };
addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(refit, 120) });
fit(); frame(); light();
(document.fonts ? document.fonts.ready : Promise.resolve()).then(() => { mailFit(); frame() }); addEventListener('load', refit);

if (MOVE) {
  if (matchMedia('(hover:hover)').matches) {
    pin.addEventListener('pointermove', e => { ptr = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5, e.clientX, e.clientY, 1]; pushT = ptr[0] * .5; lamps() });
    pin.addEventListener('pointerleave', () => { ptr = null; pushT = 0; lamps() });
  }
  // касание комнаты: выключатель
  pin.addEventListener('pointerdown', e => { if (e.target.closest('a')) return; const x = (e.clientX - H.ox) / H.k, y = (e.clientY - H.oy) / H.k; for (const k in H.room) { const r = H.G.rooms[k][0]; if (x > r[0] && x < r[2] && y > r[1] && y < r[3]) { H.dim = H.dim === k ? null : k; H.hold = performance.now(); lamps() } } });
  let inView = true, n0 = 0, raf = 0; const run = () => { raf || (raf = requestAnimationFrame(idle)) };
  const idle = n => { raf = 0; if (!inView || document.hidden) return; if (n - n0 > 30) { n0 = n; sway = Math.sin(n / 1500) * .13; push += (pushT - push) * .12; if (heroT < .5) draw() } run() };
  new IntersectionObserver(e => { inView = e[e.length - 1].isIntersecting; inView && run() }).observe(hero);
  document.addEventListener('visibilitychange', () => { document.hidden || run() });
  setInterval(() => { if (!H || !H.live || !inView || ptr || performance.now() - (H.hold || -9e9) < 6000) return; const ks = Object.keys(H.room), i = ks.indexOf(H.dim); H.dim = H.dim ? null : ks[(H.ix = (H.ix ?? -1) + 1) % ks.length]; lamps() }, 2200);
}

/* ================= 4. Гости ================= */
const chat = $('#chat'), askB = $('#ask'), done = $('#done'), again = $('#again');
if (MOVE) {
  const line = [...chat.children].filter(e => !e.hidden && !e.classList.contains('sr') && !e.classList.contains('chat-ex')); line.forEach(e => e.classList.add('wait')); roomO.style.setProperty('--lamp', 0);
  seen(chat, async () => { roomO.style.setProperty('--lamp', 1); await wait(350); for (const e of line) { e.classList.remove('wait'); await wait(e.classList.contains('g') ? 480 : 620) } }, .25);
}
$$('button', askB).forEach(b => b.onclick = () => { $('p', done).textContent = b.dataset.a; askB.hidden = true; done.hidden = again.hidden = false; $('#chatLive').textContent = 'Гостю ушёл ответ: ' + b.dataset.a; again.focus({ preventScroll: true }) });
again.onclick = () => { askB.hidden = false; done.hidden = again.hidden = true; $('button', askB).focus({ preventScroll: true }) };

/* ================= 5. Договор ================= */
const deal = $('.deal'), FL = [['Лесная, 12', 'Дарья', '12-15 января', 'до 2', '3 000 ₽', '14:00 и 12:00', 'нельзя'], ['Речная, 4', 'Марина', '14-18 января', 'до 4', '5 000 ₽', '15:00 и 12:00', 'можно'], ['Мира, 31', 'Олег', '11-16 января', 'до 3', 'без залога', '14:00 и 11:00', 'нельзя']];
if (MOVE) { deal.classList.add('pre'); seen($('#sheet'), () => setTimeout(() => deal.classList.remove('pre'), 350), .5) }
$$('.win').forEach(w => w.onclick = () => {
  if (w.getAttribute('aria-pressed') == 'true') return; $$('.win').forEach(x => x.setAttribute('aria-pressed', x === w));
  $$('#terms dd').forEach((d, i) => { const v = FL[w.dataset.f][i]; if (d.textContent != v) { d.textContent = v; d.classList.remove('ch'); void d.offsetWidth; d.classList.add('ch') } });
  if (MOVE) { const p = $('.sign path'); p.style.transition = 'none'; deal.classList.add('pre'); void p.getBoundingClientRect(); p.style.transition = ''; setTimeout(() => deal.classList.remove('pre'), 420) }
});

/* ================= 6. Уборка ================= */
const task = $('#task');
if (MOVE) seen(task, async () => { await wait(300); task.classList.add('seat') }, .6); else task.classList.add('seat');

/* ================= 7. Деньги ================= */
$$('.shaft').forEach(s => { const a = +s.dataset.in, b = +s.dataset.out; $('.wg', s).innerHTML = Array.from({ length: a + b }, (_, i) => `<i class="${i < a ? '' : 'x'}" style="--i:${i}"></i>`).join('') });
if (MOVE) {
  const h = $('#h-money'), t = h.dataset.type, house = $('#house'), num = $('[data-count]'); house.classList.add('pre');
  h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span style="white-space:nowrap" aria-hidden="true">${[...w].map(c => `<span class="ty">${c}</span>`).join('')}</span>`).join(' ');
  seen(h, () => { const s = $$('.ty', h), cur = document.createElement('i'); cur.className = 'cur'; let i = 0; const id = setInterval(() => { s[i].style.opacity = 1; s[i].after(cur); if (++i == s.length) { clearInterval(id); setTimeout(() => cur.remove(), 2600) } }, 34) }, .6);
  seen($('.sum-n'), () => { const n = +num.dataset.count, t0 = performance.now(), f = x => { const p = out3(cl((x - t0) / 900)); num.textContent = Math.round(n * p / 100) * 100 >= n ? n.toLocaleString('ru-RU') : (Math.round(n * p / 100) * 100).toLocaleString('ru-RU'); p < 1 && requestAnimationFrame(f) }; requestAnimationFrame(f) }, .6);
  seen(house, () => house.classList.remove('pre'), .35);
}

/* ================= 9. Доверие ================= */
$('#sw').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-checked') != 'true'; b.setAttribute('aria-checked', on); $('#doverie').classList.toggle('ask-me', on) };
$('#sw2').onclick = e => { const b = e.currentTarget, on = b.getAttribute('aria-checked') != 'true'; b.setAttribute('aria-checked', on) };

/* ================= 10. Цена ================= */
let qty = 2; const nis = $$('.ni'), cost = n => (990 + 490 * (n - 1)).toLocaleString('ru-RU') + ' ₽';
function price(n) { qty = cl(n, 1, 5); $('#qty').textContent = qty; $('#sum').textContent = cost(qty); const less = $('#less'), more = $('#more'), was = document.activeElement; less.disabled = qty == 1; more.disabled = qty == 5; if (was == less && less.disabled) more.focus({ preventScroll: true }); if (was == more && more.disabled) less.focus({ preventScroll: true }); nis.forEach((x, i) => x.classList.toggle('on', i < qty)) }
$('#less').onclick = () => price(qty - 1); $('#more').onclick = () => price(qty + 1);
price(qty); if (MOVE) { nis.forEach(n => n.classList.remove('on')); seen($('#wall5'), () => { if ($('.step').contains(document.activeElement)) return price(qty); price(1); setTimeout(price, 420, 2) }, .4) }

/* ================= 12. Ранний доступ ================= */
const form = $('#form'), st = $('#st'), send = $('#send'), roomE = $('#roomE');
if (MOVE) { roomE.style.setProperty('--lamp', 0); seen(roomE, () => setTimeout(() => roomE.style.setProperty('--lamp', 1), 350), .3) }
send.disabled = false;               // без JS кнопка выключена, чтобы контакт не уехал в адрес страницы
const NOT = 'Приём заявок ещё не подключён: форма пока только проверяет поля и ничего не отправляет.';
if (!FORM_URL) st.textContent = NOT;
const okContact = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || /^[+\d\s()-]+$/.test(v) && /^\d{10,15}$/.test(v.replace(/\D/g, ''));
const rules = [['contact', () => okContact(form.contact.value.trim()), () => form.contact], ['flats', () => !!form.flats.value, () => form.flats[0]], ['ok', () => form.ok.checked, () => form.ok]];
const check = ([n, ok, el]) => { const good = ok(), e = $('#e-' + n), f = e.closest('.f'); e.hidden = good; f.classList.toggle('bad-f', !good); const t = el(); good ? t.removeAttribute('aria-invalid') : t.setAttribute('aria-invalid', 'true'); return good };
const say = (t, c) => { st.className = 'st ' + c; st.textContent = t };
form.addEventListener('input', () => rules.forEach(r => { if (!$('#e-' + r[0]).hidden) check(r) }));
$('#contact').addEventListener('blur', () => { if (form.contact.value.trim()) check(rules[0]) });
form.addEventListener('submit', async e => {
  e.preventDefault(); if (send.hasAttribute('aria-busy')) return; const bad = rules.filter(r => !check(r)); if (bad.length) { bad[0][2]().focus(); return }
  if (!FORM_URL) { say('Поля заполнены верно, но приём заявок ещё не подключён. Контакт никуда не отправлен и нигде не сохранён.', 'say-now'); return }
  send.setAttribute('aria-busy', 'true'); send.textContent = 'Отправляем'; say('', '');
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 15000);   // чтобы кнопка не зависла навсегда
  try {
    const r = await fetch(FORM_URL, { method: 'POST', signal: stop.signal, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contact: form.contact.value.trim(), flats: form.flats.value, consent: true, page: location.protocol == 'file:' ? '' : location.href }) });
    if (!r.ok) throw 0; form.reset(); say('Записали. Напишем, когда откроем доступ.', 'say-now');
  } catch { say('Не отправилось. Проверьте интернет и нажмите ещё раз.', 'no') }
  clearTimeout(timer);
  send.removeAttribute('aria-busy'); send.textContent = 'Получить ранний доступ';
});
// политика - в новой вкладке, чтобы не стереть заполненную форму
const pol = e => { e.preventDefault(); if (POLICY_URL) open(POLICY_URL, '_blank', 'noopener'); else $('#pol').showModal() };
$('#polLink').onclick = pol; $('#polBtn').onclick = pol;
