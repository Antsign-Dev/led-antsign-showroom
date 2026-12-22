/* เสียงทั้งหมดสร้างสดด้วย Web Audio ไม่มีไฟล์เสียง จึงไม่ติดลิขสิทธิ์ */
window.Sound = (() => {
  let ac, master, music, sfx, noiseBuf, timer, step = 0, next = 0, muted = false, tag;
  const M = () => window.DECK.media;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    master = ac.createGain(); master.gain.value = muted ? 0 : .8;
    const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
    music = ac.createGain(); music.gain.value = 0; music.connect(master);
    sfx = ac.createGain(); sfx.gain.value = .5; sfx.connect(master);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (ac.state === 'suspended') ac.resume();
  }
  function startMusic(delay = 0) {
    if (!ac || timer || tag) return;
    if (M().music) { tag = new Audio(M().music); tag.loop = true; tag.volume = M().musicVolume; tag.muted = muted; tag.play().catch(() => {}); return; }
    music.gain.linearRampToValueAtTime(0, ac.currentTime + delay);
    music.gain.linearRampToValueAtTime(M().musicVolume, ac.currentTime + delay + 5);
    next = ac.currentTime + delay + .05;
    timer = setInterval(sched, 60);
  }
  const f = n => 440 * Math.pow(2, (n - 69) / 12);
  function osc(type, freq, t, dur, vol, out, slide) {
    const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + .02);
  }
  function noise(t, dur, vol, type, f0, f1, out, pan0, pan1) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = .8;
    b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * .4); g.gain.linearRampToValueAtTime(.0001, t + dur);
    s.connect(b); b.connect(g);
    if (pan0 !== undefined && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.setValueAtTime(pan0, t); p.pan.linearRampToValueAtTime(pan1, t + dur); g.connect(p); p.connect(out); } else g.connect(out);
    s.start(t, Math.random()); s.stop(t + dur + .02);
  }
  const CH = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 55, 60, 64], [55, 59, 62, 67]], ARP = [0, 2, 3, 1, 2, 0, 3, 2];
  function sched() {
    if (ac.state !== 'running') { next = ac.currentTime + .05; return; }
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    const s8 = 60 / 66 / 2; /* ช้าและนุ่ม ไม่มีกลอง */
    while (next < ac.currentTime + .2) {
      const bar = Math.floor(step / 8), c = CH[bar % 4], i = step % 8, t = next;
      if (i === 0) { c.forEach(n => pad(f(n), t, s8 * 8.2)); osc('sine', f(c[0] - 12), t, s8 * 7, .1, music); }
      if (bar >= 1 && (i === 2 || i === 5 || (i === 7 && bar % 2))) osc('sine', f(c[ARP[i]] + 12), t, 2.2, .07, music);
      step++; next += s8;
    }
  }
  function pad(freq, t, dur) {
    const o = ac.createOscillator(), l = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'triangle'; o.frequency.value = freq; o.detune.value = Math.random() * 12 - 6; l.type = 'lowpass'; l.frequency.setValueAtTime(420, t); l.frequency.linearRampToValueAtTime(900, t + dur / 2);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(.07, t + dur * .4); g.gain.linearRampToValueAtTime(.0001, t + dur);
    o.connect(l); l.connect(g); g.connect(music); o.start(t); o.stop(t + dur + .05);
  }
  const live = fn => (...a) => { try { if (ac && !muted && ac.state === 'running') fn(...a); } catch (e) {} };
  const now = () => ac.currentTime;
  return {
    init, startMusic,
    mute(v) { muted = v; if (master) master.gain.setTargetAtTime(v ? 0 : .8, ac.currentTime, .03); if (tag) tag.muted = v; },
    get muted() { return muted; },
    tick: live((p = 0) => osc('square', 1300 + p * 900, now(), .03, .06, sfx)),
    /* เสียงคลิกเมาส์: กดลง + ปล่อย */
    click: live(() => { const t = now(); noise(t, .012, .7, 'bandpass', 3200, 2400, sfx); osc('sine', 1500, t, .018, .28, sfx, 500); noise(t + .075, .01, .45, 'bandpass', 4200, 3400, sfx); osc('sine', 2100, t + .075, .014, .17, sfx, 900); }),
    power: live(() => { const t = now(); osc('sine', 70, t, .5, .8, sfx, 38); osc('sawtooth', 50, t + .1, 2.2, .1, sfx, 400); osc('sine', 100, t + .1, 2.2, .2, sfx, 800); noise(t + .1, 2.1, .12, 'bandpass', 200, 6000, sfx); [69, 76, 81, 88].forEach((n, i) => osc('triangle', f(n), t + 2.2 + i * .07, 1.2, .16, sfx)); }),
    ding: live((k = 0) => { const n = [76, 79, 81, 84][k % 4]; osc('sine', f(n), now(), .9, .35, sfx); osc('sine', f(n + 12), now(), .5, .12, sfx); }),
    car: live(d => noise(now(), d, .16, 'lowpass', 260, 700, sfx, -.9, .9)),
    pop: live(() => osc('sine', 420, now(), .12, .16, sfx, 900)),
    count: live(() => osc('square', 1800, now(), .02, .05, sfx)),
    slam: live(() => { const t = now(); osc('sine', 160, t, .6, 1, sfx, 36); noise(t, .3, .4, 'lowpass', 3000, 200, sfx); [72, 76, 79, 84].forEach((n, i) => osc('triangle', f(n), t + .1 + i * .06, .9, .2, sfx)); }),
    ok: live(() => { osc('sine', f(76), now(), .2, .3, sfx); osc('sine', f(83), now() + .1, .4, .3, sfx); }),
    bad: live(() => { osc('triangle', 220, now(), .18, .3, sfx); osc('triangle', 165, now() + .14, .3, .3, sfx); })
  };
})();
