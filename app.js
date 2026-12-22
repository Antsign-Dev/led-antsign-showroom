/* เครื่องยนต์ของพรีเซนต์: วาดจอ LED, เปลี่ยนสไลด์, กิมมิคแต่ละหน้า */
(() => {
const D = window.DECK, S = window.Sound;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const fmt = (n, d = 0) => n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const REDUCE = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = p => 1 - Math.pow(1 - clamp(p, 0, 1), 3);
const LIME = '#C6F221', DEEP = '#00241F', TEAL = '#34CC99';
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${window.ICONS[n] || ''}</svg>`;
$$('[data-i]').forEach(e => e.outerHTML = icon(e.dataset.i));

/* ---------- ตัวเลขที่คำนวณจาก content.js ---------- */
const sc = D.screen, air = D.airtime, ey = D.eyeballs;
const N_MOD = sc.cols * sc.rows, AREA = sc.widthM * sc.heightM;
const plays = sec => { const h = air.minutesPerHour * 60 / sec, d = h * sc.hoursPerDay; return { h, d, m: d * air.daysPerMonth }; };
const P15 = plays(air.spotSec);
const seeDay = ey.carsPerDay * ey.seeShare * ey.peoplePerCar, seeMonth = seeDay * air.daysPerMonth;
const SP = ey.speeds.map(v => { const sec = ey.viewDistanceM / (v / 3.6), see = seeMonth * (air.spotSec + sec) / air.loopSec; return { v, sec, see, cost: D.price.promo / see }; });
const B = {
  dim: `${sc.widthM} × ${sc.heightM} ม.`, res: `${fmt(sc.pxW)} × ${fmt(sc.pxH)} px`, wM: `${sc.widthM} ม.`, hM: `${sc.heightM} ม.`,
  tall: `สูงกว่าคน ${(sc.heightM / 1.7).toFixed(1)} เท่า`, hours: `${sc.hoursPerDay} ชม./วัน`, hoursPlain: sc.hoursPerDay,
  eyeNote: `ประมาณการ ไม่ใช่ค่าที่วัดหน้าจอ: รถ ทล.9 ${fmt(ey.carsPerDay)} คัน/วัน (กรมทางหลวง 2564) × ${ey.seeShare * 100}% ที่เห็นจอ × ${ey.peoplePerCar} คน/คัน ระยะมองเห็น ${ey.viewDistanceM} ม. นับรวมคนที่ผ่านซ้ำ`,
  vres: `${fmt(D.video.w)} × ${fmt(D.video.h)} px`, vbest: `คมสุด ${fmt(sc.pxW)} × ${fmt(sc.pxH)} px`, vlen: `${D.video.lengths.join(' หรือ ')} วินาที`,
  vfile: `25/30 fps, ${D.video.minMbps} Mbps ขึ้นไป, ไม่มีเสียง`, vtext: `ไม่เกิน ${D.video.maxWords} คำ/เฟรม`, vtext2: `ตัวอักษรสูง ${D.video.minTextPx} px ขึ้นไป`,
  full: `ราคาเต็ม ${fmt(D.price.full)}`, save: `ประหยัด ${fmt(D.price.full - D.price.promo)} บาท`,
  pday: `${P15.d} ครั้ง/วัน`, pplay: `≈ ${fmt(D.price.promo / P15.m)} บาท`, pbrand: `รับ ${sc.brands} ราย`
};
$$('[data-b]').forEach(e => e.textContent = B[e.dataset.b]);
$('#eyeMonth').textContent = fmt(seeMonth); $('#vat').textContent = D.price.vat;
$('#roads').innerHTML = D.roads.map(r => `<div>${icon('car')}<b>${fmt(r.cars)} <small>คัน/วัน</small></b><span>${r.name} อันดับ ${r.rank} กทม.–ปริมณฑล</span></div>`).join('');
$('#cta').innerHTML = `<a class="btn" href="tel:${D.contact.phone.replace(/\D/g, '')}">${icon('phone')}${D.contact.phone}</a>` +
  (D.contact.line ? `<a class="btn" target="_blank" rel="noopener" href="https://line.me/R/ti/p/${encodeURIComponent(D.contact.line)}">${icon('line')}${D.contact.line}</a>` : '') +
  `<a class="btn ghost" target="_blank" rel="noopener" href="${D.contact.map}">${icon('map')}แผนที่โชว์รูม</a>`;

/* ---------- จอ LED: วาดภาพความละเอียดต่ำแล้วขยายเป็นเม็ดไฟจริง ---------- */
const VW = 336, VH = 192;
class Led {
  constructor(cv, paint, o = {}) {
    this.cv = cv; this.c = cv.getContext('2d'); this.paint = paint; this.vw = o.vw || VW; this.vh = o.vh || VH;
    this.flat = !!o.flat; this.buf = document.createElement('canvas'); this.b = this.buf.getContext('2d');
    this.mods = o.mods || null; this.lit = new Float32Array(N_MOD).fill(1); this.rip = [];
    this.glow = cv.parentElement.querySelector('.glow'); if (this.glow) { this.glow.width = 9; this.glow.height = 6; this.g = this.glow.getContext('2d'); }
    if (!this.flat) cv.addEventListener('pointerdown', e => { const r = cv.getBoundingClientRect(); this.rip.push({ x: (e.clientX - r.left) / r.width * this.vw, y: (e.clientY - r.top) / r.height * this.vh, t: performance.now() }); S.ding(this.rip.length); });
  }
  size() {
    if (this.flat) { if (this.cv.width !== this.vw * 2) { this.cv.width = this.buf.width = this.vw * 2; this.cv.height = this.buf.height = this.vh * 2; } return; }
    const dpr = Math.min(devicePixelRatio || 1, 2), w = this.cv.clientWidth * dpr, h = this.cv.clientHeight * dpr; if (!w) return;
    const key = w + 'x' + h; if (key === this.key) return; this.key = key;
    const cell = clamp(Math.round(w / 260), 3, 8); this.cell = cell;
    this.buf.width = Math.round(w / cell); this.buf.height = Math.round(h / cell);
    this.cv.width = this.buf.width * cell; this.cv.height = this.buf.height * cell;
    const p = document.createElement('canvas'); p.width = p.height = cell; const q = p.getContext('2d');
    q.fillStyle = 'rgba(0,10,8,.6)'; q.fillRect(0, 0, cell, cell); q.globalCompositeOperation = 'destination-out'; q.beginPath(); q.arc(cell / 2, cell / 2, cell * .54, 0, 7); q.fill();
    this.pat = this.c.createPattern(p, 'repeat');
  }
  frame(t) {
    this.size(); const { b, c, buf, cv } = this; if (!buf.width) return;
    b.setTransform(buf.width / this.vw, 0, 0, buf.height / this.vh, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over';
    b.save(); this.paint(b, t, this); b.restore();
    this.rip = this.rip.filter(r => performance.now() - r.t < 1100);
    for (const r of this.rip) { const p = (performance.now() - r.t) / 1100; b.globalCompositeOperation = 'lighter'; b.strokeStyle = `rgba(198,242,33,${1 - p})`; b.lineWidth = 9 * (1 - p) + 1; b.beginPath(); b.arc(r.x, r.y, 4 + p * 130, 0, 7); b.stroke(); }
    b.globalCompositeOperation = 'source-over';
    if (this.mods) { const w = this.vw / sc.cols, h = this.vh / sc.rows; for (let i = 0; i < N_MOD; i++) { const l = this.lit[i]; if (l >= 1) continue; const x = i % sc.cols, y = (i / sc.cols) | 0; b.fillStyle = `rgba(4,14,13,${1 - l})`; b.fillRect(x * w, y * h, w + .5, h + .5); if (l < .01) { b.strokeStyle = 'rgba(120,160,150,.35)'; b.lineWidth = 1; b.strokeRect(x * w + .5, y * h + .5, w - 1, h - 1); } } }
    c.imageSmoothingEnabled = this.flat; c.drawImage(buf, 0, 0, cv.width, cv.height);
    if (!this.flat) { c.fillStyle = this.pat; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .38; c.imageSmoothingEnabled = true; c.drawImage(buf, 0, 0, cv.width, cv.height); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }
    if (this.g) { this.g.imageSmoothingQuality = 'high'; this.g.drawImage(buf, 0, 0, 9, 6); }
  }
}
function font(c, s) { c.font = `700 ${s}px Kanit,sans-serif`; }
function txt(c, s, x, y, size, col, maxW = 312) { font(c, size); const w = c.measureText(s).width; if (w > maxW) font(c, size *= maxW / w); c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = col; c.fillText(s, x, y); return size; }

/* ---------- ภาพที่เล่นบนจอ ---------- */
const logo = new Image(); logo.src = 'assets/logo.png';
const clips = D.media.clips.map(src => { const v = document.createElement('video'); Object.assign(v, { src, muted: true, playsInline: true, preload: 'auto' }); return v; });
let clipI = 0; clips.forEach(v => v.addEventListener('ended', () => { clipI = (clipI + 1) % clips.length; clips[clipI].currentTime = 0; clips[clipI].play().catch(() => {}); }));
function fit(c, m, mw, mh, W = VW, H = VH) { const k = Math.min(W / mw, H / mh); c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.drawImage(m, (W - mw * k) / 2, (H - mh * k) / 2, mw * k, mh * k); }
function plasma(c, t, h0, W = VW, H = VH) { for (let i = 0; i < 28; i++) for (let j = 0; j < 8; j++) { const v = Math.sin(i * .32 + t * 1.6) + Math.sin(j * .6 - t * 1.1) + Math.sin((i + j) * .22 + t); c.fillStyle = `hsl(${h0 + v * 34} 95% ${40 + v * 7}%)`; c.fillRect(i * W / 28, j * H / 8, W / 28 + 1, H / 8 + 1); } }
const REEL = [
  (c, t) => { c.fillStyle = LIME; c.fillRect(0, 0, VW, VH); c.fillStyle = '#ffffff88'; for (let i = -3; i < 9; i++) { const x = i * 56 + (t * 40) % 56; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 22, 0); c.lineTo(x - 40, VH); c.lineTo(x - 62, VH); c.fill(); } if (logo.width) { const h = 178, w = h * logo.width / logo.height; c.save(); c.translate(VW / 2, VH / 2); c.rotate(Math.sin(t * 3) * .05); c.drawImage(logo, -w / 2, -h / 2, w, h); c.restore(); } },
  (c, t) => { plasma(c, t, 235); txt(c, 'จอยักษ์', VW / 2, 92, 74, '#fff'); txt(c, 'บางบัวทอง', VW / 2, 164, 62, '#fff36b'); },
  (c, t) => { ['#fff', '#ffe600', '#00e5ff', '#1de05a', '#ff2bd6', '#ff2a2a', '#2438ff'].forEach((k, i) => { c.fillStyle = k; c.fillRect(i * 48, 0, 48, VH); }); const y = (t * 130) % (VH + 80) - 40; c.fillStyle = DEEP; c.fillRect(0, 62, VW, 68); txt(c, `${fmt(sc.pxW)} × ${fmt(sc.pxH)}`, VW / 2, 111, 42, '#fff'); c.fillStyle = '#ffffff66'; c.fillRect(0, y, VW, 12); },
  (c, t) => { c.fillStyle = DEEP; c.fillRect(0, 0, VW, VH); eq(c, t); txt(c, 'ลงโฆษณา', VW / 2, 70, 50, '#fff'); txt(c, D.contact.phone, VW / 2, 126, 50, LIME); }
];
function eq(c, t, W = VW, H = VH) { for (let i = 0; i < 28; i++) { const h = (Math.sin(i * .7 + t * 5) * .5 + .5) * (Math.sin(i * .23 - t * 3) * .4 + .6) * 46 + 4; c.fillStyle = i % 2 ? TEAL : LIME; c.fillRect(i * W / 28 + 1, H - h, W / 28 - 2, h); } }
function reel(c, t) {
  if (clips.length && clips[clipI].readyState > 1) { const v = clips[clipI]; if (v.paused) v.play().catch(() => {}); fit(c, v, v.videoWidth, v.videoHeight); return; }
  const L = 3.6, i = Math.floor(t / L), p = t % L; REEL[i % 4](c, t);
  if (p < .5 && i > 0) { c.save(); c.beginPath(); for (let k = 0; k < sc.cols; k++) if (p / .5 * sc.cols < k + (k * 7 % 3)) c.rect(k * 24, 0, 24.5, VH); c.clip(); REEL[(i - 1) % 4](c, t); c.restore(); }
}

/* ---------- ฝังจอลงในภาพถ่าย (perspective) ---------- */
function homography(w, h, q) {
  const A = [], src = [[0, 0], [w, 0], [w, h], [0, h]];
  src.forEach(([x, y], i) => { const [u, v] = q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u], [0, 0, 0, x, y, 1, -v * x, -v * y, v]); });
  for (let i = 0; i < 8; i++) { let p = i; for (let r = i; r < 8; r++) if (Math.abs(A[r][i]) > Math.abs(A[p][i])) p = r; [A[i], A[p]] = [A[p], A[i]]; for (let r = 0; r < 8; r++) if (r !== i) { const k = A[r][i] / A[i][i]; for (let j = i; j < 9; j++) A[r][j] -= k * A[i][j]; } }
  const m = A.map((r, i) => r[8] / r[i]);
  return `matrix3d(${[m[0], m[3], 0, m[6], m[1], m[4], 0, m[7], 0, 0, 1, 0, m[2], m[5], 0, 1].join(',')})`;
}
function setQuad(sel, q) { const cv = $(sel); cv.style.width = VW * 2 + 'px'; cv.style.height = VH * 2 + 'px'; cv.style.transform = homography(VW * 2, VH * 2, q); return cv; }
function place(ph, fx, fy, ax, ay, zoom = 1) {
  const w = +ph.dataset.w, h = +ph.dataset.h, W = innerWidth, H = innerHeight, s = Math.max(W / w, H / h) * zoom;
  ph.style.width = w + 'px'; ph.style.height = h + 'px';
  ph.style.transform = `translate(${clamp(W * ax - fx * s, W - w * s, 0)}px,${clamp(H * ay - fy * s, H - h * s, 0)}px) scale(${s})`;
  ph.style.setProperty('--inv', 1 / s);
}

/* ---------- สไลด์ ---------- */
const slides = $$('.slide'), hooks = [], vids = new Map();
['cover', 'size', 'place', 'eye', 'spec', 'loop', 'price', 'book'].forEach((k, i) => { /* วิดีโอพื้นหลัง ถ้าไฟล์เสียจะกลับไปใช้ภาพเดิม */
  const src = (D.media.video || {})[k]; if (!src) return; const v = document.createElement('video'), sh = document.createElement('div');
  Object.assign(v, { src, muted: true, loop: true, playsInline: true, preload: 'auto', className: 'vbg' }); sh.className = 'vshade'; slides[i].prepend(v, sh); slides[i].classList.add('has-video'); vids.set(i, v);
  v.onerror = () => { v.remove(); sh.remove(); slides[i].classList.remove('has-video'); vids.delete(i); };
});
let cur = -1, busy = false, T0 = 0, auto = false, autoAt = 0;
const portrait = () => innerWidth <= innerHeight;
const count = (el, to, ms, d = 0) => ({ t: performance.now(), last: '', run() { const p = REDUCE ? 1 : ease((performance.now() - this.t) / ms), s = fmt(to * p, d); if (s !== this.last) { el.textContent = s; if (p < 1 && Math.random() < .35) S.count(); this.last = s; } } });

/* 1 ปก */
{
  /* คลิปจริงที่เล่นบนจอในหน้าเปิด */
  const clip = D.media.coverClip ? Object.assign(document.createElement('video'), { src: D.media.coverClip, muted: true, loop: true, playsInline: true, preload: 'auto' }) : null;
  const cv = setQuad('.s-cover .quad', [[758, 613], [1045, 364], [1015, 721], [688, 903]]), led = new Led(cv, (c, t) => { if (clip && !clip.error && clip.readyState > 1) { c.drawImage(clip, 0, 0, VW, VH); if (on && clip.paused && cur === 0) clip.play().catch(() => {}); } else reel(c, t); }, { flat: true, mods: true });
  let on = 0; const order = [...Array(N_MOD).keys()].sort((a, b) => (a % 14 + (a / 14 | 0) * .8 + Math.sin(a * 91) * 2) - (b % 14 + (b / 14 | 0) * .8 + Math.sin(b * 91) * 2)), rank = []; order.forEach((m, i) => rank[m] = i);
  const powerOn = () => { if (on) return; S.init(); S.power(); S.startMusic(2.2); on = performance.now(); slides[0].classList.add('lit'); autoAt = on + 9000; if (clip) { clip.currentTime = 0; clip.play().catch(() => {}); } };
  $('#power').onclick = powerOn;
  hooks[0] = {
    enter() { this.fit(); }, leave() { clip?.pause(); }, fit() { place(slides[0].querySelector('.photo'), 870, 640, portrait() ? .5 : .36, .5, on ? 1 + .09 * (1 - Math.cos((performance.now() - on) / 9000)) / 2 : 1); },
    get off() { return !on; }, powerOn,
    frame() { const e = on ? (performance.now() - on) / 1000 : -1; for (let i = 0; i < N_MOD; i++) { const d = e - .15 - rank[i] * .017; led.lit[i] = REDUCE && on ? 1 : d < 0 ? 0 : d < .12 ? (Math.random() < .5 ? .3 : 1) : 1; } led.frame(e > 0 ? e : 0); if (on && !REDUCE) this.fit(); }
  };
}

/* 2 ขนาดจอ: โมดูลติดทีละแผ่น */
{
  const led = new Led($('#wall .led'), (c, t) => reel(c, t), { mods: true }); let n = 0;
  hooks[1] = {
    enter() { this.fit(); n = REDUCE ? N_MOD : 0; led.lit.fill(n ? 1 : 0); this.show(); },
    fit() { const y = $('#yard'), u = parseFloat(getComputedStyle($('h2')).fontSize) / 3 || 10, p = portrait(); y.style.setProperty('--m', (p ? y.clientWidth / 14.5 : Math.min(y.clientWidth / 20, (y.clientHeight - u * 4) / 7.68)) + 'px'); },
    show() { $('#areaNum').textContent = (AREA * n / N_MOD).toFixed(2); },
    frame(t) { const want = Math.min(N_MOD, Math.floor(Math.max(0, t - .5) * 46)); if (want > n) { for (; n < want; n++) led.lit[Math.floor(n / sc.cols) % 2 ? N_MOD - (Math.floor(n / sc.cols) + 1) * sc.cols + n % sc.cols : N_MOD - (Math.floor(n / sc.cols)) * sc.cols - 1 - n % sc.cols] = 1; S.tick(n / N_MOD); this.show(); if (n === N_MOD) S.ok(); } led.frame(t); }
  };
}

/* 3 ทำเล: ผลงานแบรนด์เล่นบนจอในภาพ แล้วฉายขยายออกมาเป็นจอใหญ่ */
{
  const works = D.media.works.map(w => { const im = new Image(); im.src = w.src; return { ...w, im }; }), LEN = D.media.workSec, sl = slides[2], ph = sl.querySelector('.photo'), box = $('#works'), big = box.querySelector('canvas'), bc = big.getContext('2d'), polys = [...sl.querySelectorAll('.beam polygon')], Q = [[918, 483.5], [1049, 469], [1048.6, 543], [918.6, 561.5]];
  let drift = 0, shift = 0, lastI = -1, grid = null, timers = [];
  $('#workDots').innerHTML = works.map(() => '<u></u>').join(''); if (!works.length) box.hidden = true;
  const one = (c, i, t, W, H) => { const w = works[i % works.length]; if (!w.im.naturalWidth) { c.fillStyle = DEEP; c.fillRect(0, 0, W, H); return; } const k = Math.max(W / w.im.naturalWidth, H / w.im.naturalHeight) * (1 + .05 * t / LEN), a = w.im.naturalWidth * k, b = w.im.naturalHeight * k; c.drawImage(w.im, (W - a) / 2, (H - b) / 2, a, b); };
  const show2 = (c, t, W, H) => { if (!works.length) return reel(c, t); const i = Math.floor(t / LEN), p = t - i * LEN; one(c, i, p, W, H); if (i > 0 && p < .55) { c.save(); c.beginPath(); for (let k = 0; k < N_MOD; k++) { const x = k % sc.cols, y = k / sc.cols | 0; if (p / .55 < (x + (k * 7 % 5)) / (sc.cols + 4)) c.rect(x * W / sc.cols, y * H / sc.rows, W / sc.cols + .6, H / sc.rows + .6); } c.clip(); one(c, i - 1, LEN, W, H); c.restore(); } };
  const led = new Led(setQuad('.s-place .quad', Q), (c, t) => show2(c, t + shift, VW, VH), { flat: true });
  box.onclick = () => { const t = (performance.now() - T0) / 1000 + shift; shift += LEN - t % LEN; S.click(); };
  hooks[2] = {
    enter() { shift = 0; lastI = -1; sl.classList.remove('show'); timers.forEach(clearTimeout); ph.style.transition = 'none'; place(ph, 983, 515, .5, .42, REDUCE ? 1 : 7); ph.offsetWidth; ph.style.transition = ''; drift = performance.now() + 4600; timers = [setTimeout(() => this.fit(), 1500), setTimeout(() => sl.classList.add('show'), REDUCE ? 0 : 3700)]; S.car(2.6); autoAt = performance.now() + Math.max(D.autoplaySec, works.length * LEN + 1) * 1000; },
    leave() { timers.forEach(clearTimeout); },
    fit() { const p = portrait(); place(ph, 983, 515, p ? .5 : .6, p ? .47 : .45, (p ? 1.05 : 1.2) + .12 * (1 - Math.cos(Math.max(0, performance.now() - drift) / 7000)) / 2); },
    frame(t) {
      led.frame(t); if (!REDUCE && performance.now() > drift) { ph.style.transition = 'none'; this.fit(); }
      if (!works.length || !sl.classList.contains('show')) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), W = Math.min(1120, Math.round(big.clientWidth * dpr)), H = Math.round(W / 1.75); if (big.width !== W) { big.width = W; big.height = H; const g = document.createElement('canvas'); g.width = g.height = 3; const q = g.getContext('2d'); q.fillStyle = 'rgba(0,12,10,.1)'; q.fillRect(0, 2, 3, 1); q.fillRect(2, 0, 1, 2); grid = bc.createPattern(g, 'repeat'); }
      bc.save(); show2(bc, t + shift, W, H); bc.restore(); bc.fillStyle = grid; bc.fillRect(0, 0, W, H);
      const i = Math.floor((t + shift) / LEN) % works.length; if (i !== lastI) { lastI = i; $('#workName').textContent = works[i].name; [...$('#workDots').children].forEach((u, k) => u.classList.toggle('on', k === i)); }
      /* ลำแสงจากจอในภาพไปยังจอขยาย */
      const m = new DOMMatrix(getComputedStyle(ph).transform), P = Q.map(([x, y]) => [x * m.a + m.e, y * m.d + m.f]), b = { l: box.offsetLeft, t: box.offsetTop, w: box.offsetWidth, h: box.offsetHeight }, r = b.l + b.w, bt = b.t + b.h;
      const pts = portrait() ? [[P[0], [b.l, bt], [r, bt], P[1]], []] : [[P[0], [r, b.t], [r, bt], P[3]], [P[0], [b.l + b.w * .55, bt], [r, bt], P[3]]]; polys.forEach((g, k) => g.setAttribute('points', pts[k].map(a => a.join()).join(' ')));
    }
  };
}

/* 4 Eyeballs: รถผ่าน 1 คัน มีคนดูเด้งขึ้นมาบนจอ 1 คน */
{
  let mode = 0, cars = [], last = 0, ctr, spawn = 0, tracked;
  const COL = ['#fff', '#ff5a3c', '#ffd23c', '#7fd6ff', '#d7dcdb', '#ff8ad0'], wall = $('#eyewall'), road = $('#road');
  const PC = ['#C6F221', '#ffd23c', '#ff8ad0', '#7fd6ff', '#ff9a4a', '#ffffff'], SLOT = 7; let people = [], pn = 0;
  const join = now => { people.push({ n: pn, col: PC[pn % PC.length], t: now }); pn++; if (people.length > SLOT) people.shift(); };
  function person(c, x, y, k, t) { /* คนดูตัวกลมๆ ยิ้มและโบกมือ */
    const wave = Math.sin(t * 7 + k.n) * .45; c.fillStyle = c.strokeStyle = k.col; c.lineCap = 'round'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(x + 11, y - 22); c.lineTo(x + 19 + wave * 5, y - 44 - wave * 3); c.stroke(); c.beginPath(); c.moveTo(x - 11, y - 22); c.lineTo(x - 18, y - 8); c.stroke();
    c.beginPath(); c.roundRect(x - 14, y - 29, 28, 44, 13); c.fill(); c.beginPath(); c.arc(x, y - 44, 15, 0, 7); c.fill();
    c.fillStyle = c.strokeStyle = DEEP; c.beginPath(); c.arc(x - 5, y - 46, 2.3, 0, 7); c.arc(x + 5, y - 46, 2.3, 0, 7); c.fill(); c.lineWidth = 2.2; c.beginPath(); c.arc(x, y - 43, 6, .35, 2.8); c.stroke();
  }
  const led = new Led(wall.querySelector('.led'), (c, t) => {
    plasma(c, t * .5, 235); const pop = people.length ? Math.max(0, 1 - (t - people[people.length - 1].t) * 3) : 0;
    c.save(); c.translate(VW / 2, 62); c.scale(1 + pop * .07, 1 + pop * .07); txt(c, 'แบรนด์คุณ', 0, 22, 70, '#fff'); c.restore();
    c.fillStyle = '#00241Fb0'; c.fillRect(0, 176, VW, 16);
    people.forEach((k, i) => { const e = clamp((t - k.t) / .45, 0, 1), up = 1 - Math.pow(1 - e, 3), hop = e < 1 ? Math.sin(e * 3.14) * 16 : Math.abs(Math.sin(t * 3 + k.n * .9)) * 4, tx = 168 + (i - (people.length - 1) / 2) * 45; k.x = k.x === undefined ? tx : k.x + (tx - k.x) * .15; person(c, k.x, 176 + (1 - up) * 80 - hop, k, t); });
  });
  const NAMES = ['รถไหล', 'หนาแน่น', 'รถติด'], IC = ['gauge', 'car', 'jam'];
  $('#speeds').innerHTML = SP.map((s, i) => `<button type="button" data-n="${i}">${icon(IC[i] || 'car')}${NAMES[i] || ''} ${s.v} กม./ชม.</button>`).join('');
  const set = i => { mode = i; const s = SP[i]; $$('#speeds button').forEach((b, k) => b.setAttribute('aria-pressed', k === i)); $('#vSec').textContent = fmt(s.sec); $('#vSee').textContent = fmt(Math.round(s.see / 100) * 100); $('#vCost').textContent = s.cost.toFixed(2); cars = []; spawn = 0; };
  $('#speeds').onclick = e => { const b = e.target.closest('button'); if (b) { S.click(); set(+b.dataset.n); } };
  const FAST = 5; /* ย่อเวลา 5 เท่า */
  function drawCar(c, k, x, y, s) {
    const g = c.createLinearGradient(x + 4.4 * s, 0, x + 9 * s, 0); g.addColorStop(0, '#fff6c890'); g.addColorStop(1, '#fff6c800'); c.fillStyle = g; c.beginPath(); c.moveTo(x + 4.35 * s, y - .75 * s); c.lineTo(x + 9 * s, y - 1.2 * s); c.lineTo(x + 9 * s, y + .1 * s); c.lineTo(x + 4.35 * s, y - .5 * s); c.fill();
    const P = (a, b) => [x + a * s, y - b * s]; c.fillStyle = k.col; c.beginPath(); c.moveTo(...P(.05, .35)); c.quadraticCurveTo(...P(0, .95), ...P(.5, 1)); if (k.pick) { c.lineTo(...P(1.7, 1)); c.lineTo(...P(1.8, 1.65)); c.lineTo(...P(2.9, 1.65)); } else { c.quadraticCurveTo(...P(1.1, 1.6), ...P(1.9, 1.6)); c.quadraticCurveTo(...P(2.7, 1.6), ...P(3.1, 1.05)); } c.lineTo(...P(3.3, 1.02)); c.quadraticCurveTo(...P(4.4, .95), ...P(4.4, .35)); c.closePath(); c.fill();
    c.fillStyle = '#0a3a33'; c.beginPath(); if (k.pick) { c.moveTo(...P(1.95, 1.05)); c.lineTo(...P(2, 1.5)); c.lineTo(...P(2.8, 1.5)); c.lineTo(...P(3, 1.05)); } else { c.moveTo(...P(1, 1.05)); c.quadraticCurveTo(...P(1.4, 1.46), ...P(1.9, 1.46)); c.quadraticCurveTo(...P(2.5, 1.46), ...P(2.85, 1.05)); } c.fill();
    c.fillStyle = '#ff2a2a'; c.fillRect(x + .02 * s, y - .85 * s, .14 * s, .22 * s);
    for (const w of [.95, 3.45]) { c.fillStyle = '#06110f'; c.beginPath(); c.arc(x + w * s, y - .33 * s, .36 * s, 0, 7); c.fill(); c.fillStyle = '#9fb5af'; c.beginPath(); c.arc(x + w * s, y - .33 * s, .16 * s, 0, 7); c.fill(); }
  }
  hooks[3] = {
    enter() { set(0); ctr = count($('#eyeNum'), seeDay, 1600); last = 0; people = []; pn = 0; [.5, .8, 1.1].forEach(join); }, fit() {},
    frame(t) {
      ctr.run(); const dt = Math.min(.05, t - last); last = t;
      const dpr = Math.min(devicePixelRatio || 1, 2), W = slides[3].clientWidth, H = slides[3].scrollHeight; if (road.width !== Math.round(W * dpr) || road.height !== Math.round(H * dpr)) { road.width = W * dpr; road.height = H * dpr; road.style.height = H + 'px'; }
      const c = road.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      const src = slides[3].querySelector('.src'), p = portrait(), sy = src.offsetTop + (p ? parseFloat(getComputedStyle(src).paddingTop) : 0), y = sy - (p ? 22 : H * .035), s = p ? W / 26 : W / 46, z0 = p ? W * .06 : W * .14, z1 = p ? W * .94 : W * .86, Z = z1 - z0;
      c.fillStyle = '#0c211d'; c.fillRect(0, y - s * 1.1, W, s * 1.9); c.strokeStyle = '#ffffff55'; c.lineWidth = 2; c.setLineDash([s, s]); c.beginPath(); c.moveTo(0, y + s * .45); c.lineTo(W, y + s * .45); c.stroke(); c.setLineDash([]);
      const zy = y - s * 2.9; c.strokeStyle = LIME; c.lineWidth = 2; c.beginPath(); c.moveTo(z0, zy - 6); c.lineTo(z0, zy + 6); c.moveTo(z0, zy); c.lineTo(z1, zy); c.moveTo(z1, zy - 6); c.lineTo(z1, zy + 6); c.stroke();
      const M = SP[mode], v = Z / (M.sec / FAST); spawn -= dt; if (spawn <= 0) { cars.push({ x: -6 * s, col: COL[Math.random() * 6 | 0], pick: Math.random() < .35 }); if (mode < 2 || Math.random() < .3) S.car(Math.min(3, M.sec / FAST)); spawn = Math.max(6.2 * s / v, [1.2, 1.1, 1.0][mode] || 1) * (.95 + Math.random() * .3); }
      cars.forEach(k => k.x += v * dt); cars = cars.filter(k => k.x < W + 2 * s); if (!tracked || !cars.includes(tracked) || tracked.x + 2.2 * s > z1) tracked = cars.find(k => k.x + 2.2 * s >= z0 && k.x + 2.2 * s < z0 + Z * .3);
      if (tracked && !p) { const r = wall.getBoundingClientRect(), R = road.getBoundingClientRect(), x = tracked.x + 2.4 * s, by = r.bottom - R.top + 6, g = c.createLinearGradient(0, y, 0, by); g.addColorStop(0, '#C6F22166'); g.addColorStop(1, '#C6F22108'); c.fillStyle = g; c.beginPath(); c.moveTo(x, y - 1.2 * s); c.lineTo(r.left - R.left, by); c.lineTo(r.right - R.left, by); c.fill(); }
      cars.forEach(k => drawCar(c, k, k.x, y, s));
      const fs = Math.max(13, s * .8); c.textAlign = 'center'; c.textBaseline = 'middle';
      if (tracked) { const x = tracked.x + 2.2 * s, q = clamp((x - z0) / Z, 0, 1), lab = (q * M.sec).toFixed(1) + ' วิ'; c.font = `500 ${fs}px Kanit`; const w = c.measureText('00.0 วิ').width + fs; c.fillStyle = LIME; c.beginPath(); c.roundRect(clamp(x - w / 2, 4, W - w - 4), zy - fs * .8, w, fs * 1.6, fs * .3); c.fill(); c.fillStyle = DEEP; c.fillText(lab, clamp(x, w / 2 + 4, W - w / 2 - 4), zy + 1); }
      cars.forEach(k => { if (!k.seen && k.x + 2.2 * s > z0 + Z * .4) { k.seen = true; join(t); S.pop(); } });
      led.frame(t);
    }
  };
  set(0);
}

/* 5 สเปค: ลองข้อความ/คลิปขึ้นจอ พร้อมตรวจสเปค */
{
  let text = '', media = null, small = false; const seg = window.Intl && Intl.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const words = s => seg ? [...seg.segment(s)].filter(w => w.isWordLike).length : s.trim().split(/\s+/).filter(Boolean).length;
  const LINES = ['เปิดแล้ววันนี้', 'ลดทั้งร้าน', 'เลยสะพานลอย 500 ม.'];
  function layout(c, s) { /* เลือก 1 หรือ 2 บรรทัด ให้ตัวใหญ่ที่สุด */
    const size = l => { font(c, 100); return Math.min(96, 306 / Math.max(...l.map(x => c.measureText(x).width)) * 100, l.length > 1 ? 58 : 96); }; let best = [s], bs = size([s]);
    if (seg) { const p = [...seg.segment(s)].map(x => x.segment); for (let i = 1; i < p.length; i++) { const l = [p.slice(0, i).join('').trim(), p.slice(i).join('').trim()]; if (!l[0] || !l[1]) continue; const z = size(l); if (z > bs) { bs = z; best = l; } } }
    return [best, bs];
  }
  const led = new Led($('#trywall .led'), (c, t) => {
    if (media) { const w = media.videoWidth || media.naturalWidth, h = media.videoHeight || media.naturalHeight; if (w) fit(c, media, w, h); return; }
    const i = Math.floor(t / 4) % 3; plasma(c, t * .6, text ? 205 : [330, 215, 20][i]);
    const [l, z] = layout(c, text || LINES[i]), base = l.length > 1 ? [68, 128] : [100]; l.forEach((x, k) => txt(c, x, VW / 2, base[k], z, '#fff'));
    font(c, z); small = c.measureText('ก').actualBoundingBoxAscent / VH * 1080 < D.video.minTextPx;
    c.fillStyle = DEEP; c.fillRect(0, 146, VW, 46); txt(c, 'โทร 08X-XXX-XXXX', VW / 2, 180, 32, LIME);
  });
  const mark = (k, ok) => { const li = $(`#spec [data-k=${k}]`); li.querySelector('.mark')?.remove(); if (ok === undefined) return; li.insertAdjacentHTML('beforeend', `<span class="mark ${ok ? 'ok' : 'no'}" role="img" aria-label="${ok ? 'ผ่าน' : 'ควรแก้'}">${icon(ok ? 'check' : 'warn')}</span>`); };
  const clear = () => ['res', 'ratio', 'len', 'file', 'text'].forEach(k => mark(k)), msg = s => $('#tryMsg').textContent = s, DEF = $('#tryMsg').textContent;
  const drop = () => { if (media) { media.pause?.(); URL.revokeObjectURL(media.src); media = null; } };
  function reset() { drop(); text = ''; $('#tryText').value = ''; $('#tryFile').value = ''; clear(); msg(DEF); $('#tryReset').hidden = true; }
  $('#tryReset').onclick = reset; $('#tryLabel').onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('#tryFile').click(); } };
  $('#tryText').oninput = e => { const v = e.target.value.trim(); if (!v) return reset(); drop(); clear(); text = v; $('#tryReset').hidden = false; S.tick(Math.random()); setTimeout(() => { if (text !== v) return; const n = words(v), many = n > D.video.maxWords; mark('text', !many && !small); msg(many ? `${n} คำ ยาวไป รถวิ่งผ่านอ่านไม่ทัน ลดให้เหลือ ${D.video.maxWords} คำ` : small ? 'ตัวอักษรเล็กกว่ากำหนด ลองตัดข้อความให้สั้นลง' : `${n} คำ อ่านทันตอนรถวิ่งผ่าน`); }, 90); };
  $('#tryFile').onchange = e => {
    const f = e.target.files[0]; if (!f) return; const url = URL.createObjectURL(f), vid = f.type.startsWith('video'); drop(); text = ''; $('#tryText').value = ''; clear(); $('#tryReset').hidden = false;
    const m = vid ? Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true }) : new Image();
    const done = () => {
      const w = m.videoWidth || m.naturalWidth, h = m.videoHeight || m.naturalHeight, r = w / h, bad = [];
      const chk = (k, ok, s) => { setTimeout(() => { mark(k, ok); ok ? S.ding(1) : S.bad(); }, 180 * chk.n++); if (!ok) bad.push(s); }; chk.n = 1;
      chk('res', w >= D.video.w && h >= D.video.h, `ภาพ ${w} × ${h} px เล็กกว่ากำหนด`); chk('ratio', Math.abs(r - 16 / 9) < .04, 'สัดส่วนไม่ใช่ 16:9');
      if (vid) { chk('len', D.video.lengths.some(x => Math.abs(x - m.duration) < .6), `ยาว ${m.duration.toFixed(1)} วินาที`); const br = f.size * 8 / m.duration / 1e6; chk('file', /mp4/.test(f.type) && br >= D.video.minMbps, /mp4/.test(f.type) ? `bitrate ${br.toFixed(1)} Mbps` : 'ไม่ใช่ไฟล์ MP4'); m.play().catch(() => {}); }
      msg(bad.length ? 'ควรแก้: ' + bad.join(', ') : 'ผ่านสเปคที่ตรวจได้จากไฟล์');
    };
    m.onerror = () => { reset(); msg('เปิดไฟล์นี้ในเบราว์เซอร์ไม่ได้ ลองแปลงเป็น MP4 (H.264)'); }; vid ? m.onloadedmetadata = done : m.onload = done; m.src = url; media = m; if (vid) m.load();
  };
  hooks[4] = { enter() {}, fit() {}, frame(t) { led.frame(t); }, leave() { media?.pause?.(); }, resume() { media?.play?.(); } };
}

/* 6 รอบฉาย: นาฬิกา 1 ชั่วโมง */
{
  let sec = 15, lastHit = -1, flash = 0; const cv = $('#ring');
  $('#lens').innerHTML = D.video.lengths.map(l => `<button type="button" data-n="${l}">${icon('film')}คลิป ${l} วิ</button>`).join('');
  const set = l => { sec = l; const p = plays(l); $$('#lens button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === l)); $('#perDay').textContent = p.d; $('#perHour').textContent = `${p.h} รอบ/ชั่วโมง`; $('#every').textContent = `ห่างกันทุก ${60 / p.h} นาที`; $('#perMonth').textContent = `${fmt(p.m)} ครั้ง/เดือน`; lastHit = -1; };
  $('#lens').onclick = e => { const b = e.target.closest('button'); if (b) { S.click(); set(+b.dataset.n); } };
  hooks[5] = {
    enter() { set(15); lastHit = -1; }, fit() {},
    frame(t) {
      const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth; if (cv.width !== Math.round(w * dpr)) cv.width = cv.height = Math.round(w * dpr); const c = cv.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, w);
      const R = w / 2, h = plays(sec).h, m = (t * 5) % 60, N = 240, hit = Math.floor(m / (60 / h)); if (hit !== lastHit) { lastHit = hit; flash = 1; S.ding(hit); } flash *= .95; $('#ringMin').textContent = Math.floor(m);
      for (let i = 0; i < N; i++) { const mine = i % (N / h) < sec / 15, mi = i / N * 60, past = mi <= m, a = i / N * 6.2832 - 1.5708, near = Math.max(0, 1 - Math.abs(mi - m) / 1.6), r0 = R * (mine ? .66 : .74), r1 = R * (mine ? .97 : .88 + near * .06);
        c.strokeStyle = mine ? LIME : near > 0 ? '#fff' : past ? '#2f7a6c' : '#1b4a42'; c.lineWidth = mine ? R * .032 : R * .013; c.lineCap = 'butt'; if (mine && Math.floor(mi / (60 / h)) === hit) { c.shadowColor = LIME; c.shadowBlur = 40 * flash; } else c.shadowBlur = 0;
        c.beginPath(); c.moveTo(R + Math.cos(a) * R * (r0 / R), R + Math.sin(a) * r0); c.lineTo(R + Math.cos(a) * r1, R + Math.sin(a) * r1); c.stroke(); }
      c.shadowBlur = 0; if (flash > .03) { c.strokeStyle = `rgba(198,242,33,${flash})`; c.lineWidth = 3; c.beginPath(); c.arc(R, R, R * (.62 - flash * .16), 0, 7); c.stroke(); }
    }
  };
}

/* 7 ราคา: ตัวเลขร่วงจากราคาเต็มเหลือราคาโปร */
let bits = [];
{
  const PW = 336, PH = 105, w = $('#pricewall'); let hit = false, lastV = 0;
  const led = new Led(w.querySelector('.led'), (c, t) => {
    c.fillStyle = DEEP; c.fillRect(0, 0, PW, PH); const p = REDUCE ? 1 : clamp((t - .9) / 1.5, 0, 1), v = p >= 1 ? D.price.promo : Math.round((D.price.full - (D.price.full - D.price.promo) * p * p) / 250) * 250;
    if (v !== lastV) { if (p > 0 && p < 1) S.count(); lastV = v; }
    if (p >= 1 && !hit) { hit = true; S.slam(); w.classList.remove('hit'); w.offsetWidth; w.classList.add('hit'); burst(w); }
    if (hit) for (let i = 0; i < 28; i++) for (let j = 0; j < 9; j++) { const a = Math.sin(i * .5 - t * 4 + j * .4); if (a > .82) { c.fillStyle = '#34CC9955'; c.fillRect(i * 12, j * 12, 11, 11); } }
    txt(c, fmt(v), PW / 2, 85, 96, p >= 1 ? LIME : '#fff', 326);
  }, { vw: PW, vh: PH });
  hooks[6] = { enter() { hit = false; lastV = 0; }, fit() {}, frame(t) { led.frame(t); } };
}
function burst(el) { if (REDUCE) return; const r = el.getBoundingClientRect(); for (let i = 0; i < 130; i++) { const a = Math.random() * 6.28, v = 200 + Math.random() * 700; bits.push({ x: r.left + Math.random() * r.width, y: r.top + r.height * (Math.random() < .5 ? 0 : 1), vx: Math.cos(a) * v, vy: Math.sin(a) * v - 250, s: 5 + Math.random() * 11, c: [DEEP, '#fff', TEAL, DEEP][i % 4], l: 1.4 + Math.random() * .6 }); } }

/* 8 จอง */
{
  const BW = 336, BH = 105; const led = new Led($('#bookwall .led'), (c, t) => { c.fillStyle = '#001713'; c.fillRect(0, 0, BW, BH); eq(c, t, BW, BH); c.fillStyle = '#001713aa'; c.fillRect(0, 0, BW, BH); txt(c, D.contact.phone, BW / 2, 72, 60, Math.floor(t * 1.2) % 6 === 5 ? '#fff' : LIME); }, { vw: BW, vh: BH });
  hooks[7] = { enter() {}, fit() {}, frame(t) { led.frame(t); } };
}

/* ---------- เปลี่ยนสไลด์ด้วยโมดูล 14 x 8 ---------- */
const fx = $('#fx'), F = fx.getContext('2d'); let wipe = null;
function show(i) { if (cur >= 0) { hooks[cur].leave?.(); slides[cur].classList.remove('on'); } cur = i; slides[i].classList.add('on'); slides[i].scrollTop = 0; T0 = performance.now(); autoAt = T0 + D.autoplaySec * 1000; hooks[i].fit(); hooks[i].enter(); hooks[i].resume?.(); $$('#dots button').forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); try { history.replaceState(null, '', '#' + (i + 1)); } catch (e) { /* หน้าพรีวิวบางแบบห้ามแก้ URL */ } $('#goNext').hidden = i === slides.length - 1; $('#goNext').classList.toggle('dark', i === 4 || i === 6); vids.forEach((v, k) => k === i ? v.play().catch(() => {}) : v.pause()); }
function go(i) {
  if (busy && wipe && performance.now() - wipe.t > 2500) { wipe = null; busy = false; }
  if (busy || i < 0 || i >= slides.length || i === cur) return; if (REDUCE) { S.click(); return show(i); }
  busy = true; S.click(); const dir = i > cur ? 1 : -1, p = portrait(), cols = p ? 8 : 14, rows = p ? 14 : 8, d = [], col = []; for (let k = 0; k < cols * rows; k++) { const x = k % cols, y = k / cols | 0; d[k] = ((dir > 0 ? x : cols - 1 - x) / cols * .6 + y / rows * .15 + Math.random() * .25); col[k] = [LIME, LIME, TEAL, '#fff', '#0A4A40', DEEP][Math.random() * 6 | 0]; }
  wipe = { t: performance.now(), to: i, cols, rows, d, col, sw: false };
}
function drawFx(now, dt) {
  const W = innerWidth, H = innerHeight; if (fx.width !== W || fx.height !== H) { fx.width = W; fx.height = H; } if (!wipe && !bits.length) { if (fx.dirty) { F.clearRect(0, 0, W, H); fx.dirty = false; } return; } fx.dirty = true; F.clearRect(0, 0, W, H);
  if (wipe) { const e = (now - wipe.t) / 420, w = W / wipe.cols, h = H / wipe.rows; if (e >= 1.15 && !wipe.sw) { wipe.sw = true; show(wipe.to); }
    wipe.d.forEach((d, k) => { const a = clamp((e - d * .85) / .15, 0, 1) * (1 - clamp((e - 1.25 - d * .85) / .15, 0, 1)); if (a <= 0) return; const s = .55 + .45 * a; F.globalAlpha = a; F.fillStyle = wipe.col[k]; F.fillRect((k % wipe.cols + .5 - s / 2) * w - .5, ((k / wipe.cols | 0) + .5 - s / 2) * h - .5, w * s + 1, h * s + 1); }); F.globalAlpha = 1; if (e > 2.35) { wipe = null; busy = false; } }
  bits = bits.filter(b => (b.l -= dt) > 0 && b.y < H + 20); bits.forEach(b => { b.vy += 900 * dt; b.x += b.vx * dt; b.y += b.vy * dt; F.fillStyle = b.c; F.globalAlpha = Math.min(1, b.l * 2); F.fillRect(b.x, b.y, b.s, b.s); }); F.globalAlpha = 1;
}

/* ---------- ปุ่มและคีย์บอร์ด ---------- */
const next = () => { if (cur === 0 && hooks[0].off) return hooks[0].powerOn(); go(cur + 1); }, prev = () => go(cur - 1);
$('#dots').innerHTML = slides.map((s, i) => `<button type="button" title="${s.dataset.name}" aria-label="${s.dataset.name}">${icon(s.dataset.icon)}</button>`).join('');
$$('#dots button').forEach((b, i) => b.onclick = () => go(i));
$('#bNext').onclick = $('#goNext').onclick = next; $('#bPrev').onclick = prev;
/* ล้อเมาส์ / ทัชแพด: 1 ครั้ง = 1 หน้า และเลื่อนเนื้อหาในหน้าให้สุดก่อน */
let wheelAt = 0, wheelSum = 0;
const canScroll = d => { const s = slides[cur]; return getComputedStyle(s).overflowY !== 'hidden' && s.scrollHeight - s.clientHeight > 24 && (d > 0 ? s.scrollTop + s.clientHeight < s.scrollHeight - 2 : s.scrollTop > 2); };
addEventListener('wheel', e => { if (e.ctrlKey) return; const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = performance.now(), quiet = now - wheelAt > 180; wheelAt = now; if (canScroll(d)) return; if (quiet) wheelSum = 0; if (wheelSum === null) return; wheelSum += d; if (Math.abs(wheelSum) > 30) { const f = wheelSum > 0; wheelSum = null; f ? next() : prev(); } }, { passive: true });
const setMute = v => { S.mute(v); $('#bSound').innerHTML = icon(v ? 'mute' : 'sound'); $('#bSound').setAttribute('aria-label', v ? 'เปิดเสียง' : 'ปิดเสียง'); };
$('#bSound').onclick = () => setMute(!S.muted);
const setAuto = v => { auto = v; autoAt = performance.now() + D.autoplaySec * 1000; $('#bPlay').innerHTML = icon(v ? 'pause' : 'play'); $('#bPlay').setAttribute('aria-label', v ? 'หยุดเล่นอัตโนมัติ' : 'เล่นอัตโนมัติ'); if (v && cur === 0) hooks[0].powerOn(); };
$('#bPlay').onclick = () => setAuto(!auto);
const full = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.().catch(() => {});
$('#bFull').onclick = full; if (!document.documentElement.requestFullscreen) $('#bFull').hidden = true;
addEventListener('keydown', e => {
  if (e.target.matches('input') || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, onBtn = e.target.closest('button,a,label') && (k === ' ' || k === 'Enter'); if (onBtn) return;
  if (['ArrowRight', 'PageDown', ' ', 'ArrowDown', 'Enter'].includes(k)) { e.preventDefault(); next(); } else if (['ArrowLeft', 'PageUp', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
  else if (e.code === 'KeyF') full(); else if (e.code === 'KeyM') setMute(!S.muted); else if (e.code === 'KeyA') setAuto(!auto); else if (k >= '1' && k <= String(slides.length)) go(k - 1);
});
const wake = () => { if (cur !== 0 || !hooks[0].off) { S.init(); S.startMusic(); } }; addEventListener('pointerup', wake); addEventListener('keydown', wake);
let idle; const poke = () => { $('#bar').classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => cur > 0 && $('#bar').classList.add('idle'), 3500); }; ['pointermove', 'pointerdown', 'keydown'].forEach(n => addEventListener(n, poke)); poke();
let sx, sy0, scr; addEventListener('touchstart', e => { sx = e.target.closest('input') ? null : e.touches[0].clientX; sy0 = e.touches[0].clientY; scr = [canScroll(1), canScroll(-1)]; }, { passive: true });
addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy0; if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) dx < 0 ? next() : prev(); else if (Math.abs(dy) > 70 && Math.abs(dy) > Math.abs(dx) * 1.6 && !scr[dy < 0 ? 0 : 1]) dy < 0 ? next() : prev(); }, { passive: true });
addEventListener('resize', () => hooks[cur].fit()); addEventListener('hashchange', () => go((+location.hash.slice(1) || 1) - 1));

let lastF = 0;
function loop(now) { requestAnimationFrame(loop); /* สั่งเฟรมถัดไปก่อนเสมอ กันสไลด์ค้าง */ const dt = Math.min(.05, (now - lastF) / 1000); lastF = now; hooks[cur].frame(Math.max(0, now - T0) / 1000); drawFx(now, dt); if (auto && now > autoAt && !busy) { autoAt = now + D.autoplaySec * 1000; go((cur + 1) % slides.length); } }
show(clamp((+location.hash.slice(1) || 1) - 1, 0, slides.length - 1));
Promise.all(['700 40px Kanit', '500 20px Kanit'].flatMap(f => [document.fonts.load(f, 'ก'), document.fonts.load(f, 'A1')])).finally(() => requestAnimationFrame(loop));
})();
