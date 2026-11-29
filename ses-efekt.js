// 12. Adam — Web Audio stadyum ses efektleri (gol kornası, davul, penaltı şut/direk/alkış)

let ctx = null;
let gurultuTamponu = null;

function sesBaglami() {
  if (typeof window === 'undefined') return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tamponAl(ac) {
  if (gurultuTamponu && gurultuTamponu.sampleRate === ac.sampleRate) return gurultuTamponu;
  const uzunluk = ac.sampleRate * 3;
  const buf = ac.createBuffer(1, uzunluk, ac.sampleRate);
  const d = buf.getChannelData(0);
  let b0 = 0, b1 = 0, b2 = 0;
  for (let i = 0; i < uzunluk; i++) {
    const beyaz = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + beyaz * 0.099046;
    b1 = 0.96300 * b1 + beyaz * 0.2965164;
    b2 = 0.57000 * b2 + beyaz * 1.0526913;
    d[i] = (b0 + b1 + b2 + beyaz * 0.1848) * 0.08;
  }
  gurultuTamponu = buf;
  return buf;
}

function kalabalikDalga(ac, t0, sure, tepe = 0.28) {
  const src = ac.createBufferSource();
  src.buffer = tamponAl(ac);
  src.loop = true;
  const f = ac.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(520, t0);
  f.frequency.linearRampToValueAtTime(920, t0 + sure * 0.25);
  f.frequency.linearRampToValueAtTime(480, t0 + sure);
  f.Q.value = 0.65;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.001, t0);
  g.gain.exponentialRampToValueAtTime(tepe, t0 + 0.35);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + sure);
  src.connect(f);
  f.connect(g);
  g.connect(ac.destination);
  src.start(t0);
  src.stop(t0 + sure + 0.05);
}

/** Gol kornası + tribün coşkusu çalar. */
export function golSesi() {
  const ac = sesBaglami();
  if (!ac) return;
  const t0 = ac.currentTime;
  for (const [bas, bitti, frek] of [[0, 0.45, 220], [0.52, 0.95, 220], [1.05, 2.5, 277.18]]) {
    for (const det of [-6, 0, 7]) {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(frek, t0 + bas);
      o.detune.value = det;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1150;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.001, t0 + bas);
      g.gain.linearRampToValueAtTime(0.055, t0 + bas + 0.06);
      g.gain.setValueAtTime(0.055, t0 + bitti - 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + bitti);
      o.connect(lp);
      lp.connect(g);
      g.connect(ac.destination);
      o.start(t0 + bas);
      o.stop(t0 + bitti + 0.04);
    }
  }
  kalabalikDalga(ac, t0 + 0.1, 4.2, 0.32);
}

/** Tribün davulu ritmi (üçlü vuruş) çalar. */
export function davulSesi() {
  const ac = sesBaglami();
  if (!ac) return;
  const t0 = ac.currentTime;
  for (const ofset of [0, 0.24, 0.48]) {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(118, t0 + ofset);
    o.frequency.exponentialRampToValueAtTime(46, t0 + ofset + 0.16);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.28, t0 + ofset);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + ofset + 0.22);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0 + ofset);
    o.stop(t0 + ofset + 0.24);
  }
}

/** Penaltı şutu, direk veya kurtarış alkışı sesi çalar. */
export function oyunSesi(tur) {
  const ac = sesBaglami();
  if (!ac) return;
  const t0 = ac.currentTime;
  if (tur === 'sut') {
    const o = ac.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(160, t0);
    o.frequency.exponentialRampToValueAtTime(52, t0 + 0.11);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.24, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.13);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + 0.14);
  } else if (tur === 'direk') {
    const o = ac.createOscillator();
    o.type = 'square';
    o.frequency.setValueAtTime(540, t0);
    o.frequency.exponentialRampToValueAtTime(280, t0 + 0.35);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.38);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t0);
    o.stop(t0 + 0.4);
  } else if (tur === 'alkis') {
    kalabalikDalga(ac, t0, 1.8, 0.22);
  }
}

/** Hakem düdüğü (trilli çift ton) çalar. */
export function dudukSesi(uzun = false) {
  const ac = sesBaglami();
  if (!ac) return;
  const t0 = ac.currentTime;
  const sure = uzun ? 0.55 : 0.28;
  const lfo = ac.createOscillator();
  const lfoGain = ac.createGain();
  lfo.frequency.value = 38;
  lfoGain.gain.value = 115;
  lfo.connect(lfoGain);

  const master = ac.createGain();
  master.gain.setValueAtTime(0.001, t0);
  master.gain.linearRampToValueAtTime(0.085, t0 + 0.02);
  master.gain.setValueAtTime(0.085, t0 + sure - 0.04);
  master.gain.exponentialRampToValueAtTime(0.001, t0 + sure);
  master.connect(ac.destination);

  for (const frek of [2780, 3040]) {
    const o = ac.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(frek, t0);
    lfoGain.connect(o.frequency);
    o.connect(master);
    o.start(t0);
    o.stop(t0 + sure + 0.03);
  }
  lfo.start(t0);
  lfo.stop(t0 + sure + 0.03);
}
