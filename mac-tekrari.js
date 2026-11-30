// 12. Adam — Maç tekrarı (DENEME): Beşiktaş 2-1 Galatasaray (29 Mart 2025) bizim sahada canlandırılır.
// Veri: mac_bjk_gs_20250329.json (olay tipi, oyuncu, dakika; anlatım METNİ yok). Gerçek olaylar dakikasında, aralarındaki paslar canlandırmadır (tohumlu → herkeste aynı).
// Durum tamamen "an" T'nin fonksiyonudur (T = sunucu saatine göre başlangıçtan geçen sn) → herkes aynı anı görür, sonradan gelen de doğru yerden başlar.
// Kapalıyken hiçbir şey çizilmez/hesaplanmaz: grup gizli, adim() ilk satırda döner.
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const VERI_URL = 'mac_bjk_gs_20250329.json?v=1';
const SAHA_Y = 0.04, OLCEK = 2.0, TOP_R = 0.4, KALE_X = 52.5;
const OZET_SURE = 600; // Özet modu ≈ 10 dk
// olay başına aksiyon süresi (sn): topun uçuşu + bekleme (gerçek süre, moddan bağımsız)
const AKSIYON = {gol: 8, sut: 3, kurtaris: 3.2, tehlike: 3, korner: 3.6, orta: 2.6, faul: 2.4, ofsayt: 2.2,
  kart_sari: 4, kart_kirmizi: 4.5, degisiklik: 3, baslangic: 1.5, devre: 4, bitis: 4};
const ETIKET = {gol: 'GOL', sut: 'Şut', kurtaris: 'Kurtarış', tehlike: 'Tehlike', korner: 'Korner', orta: 'Orta', faul: 'Faul', ofsayt: 'Ofsayt',
  kart_sari: 'Sarı kart', kart_kirmizi: 'Kırmızı kart', degisiklik: 'Değişiklik', baslangic: 'Maç başladı', devre: 'Devre arası', bitis: 'Maç bitti'};
const PASIF = new Set(['kart_sari', 'kart_kirmizi', 'degisiklik']); // topu yerinden oynatmayan olaylar
const smooth = x => { x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); };
const kisit = (x, a, b) => x < a ? a : x > b ? b : x;
// tohumlu rastgele (herkeste aynı): sayıdan [0,1)
function rnd(n) { n = Math.imul(n ^ 0x9E3779B9, 0x85EBCA6B); n ^= n >>> 13; n = Math.imul(n, 0xC2B2AE35); n ^= n >>> 16; return (n >>> 0) / 4294967296; }

function parca(w, h, d, x, y, z, renk) { // renkli kutu parçası
  // ışıksız (Basic) malzeme: gece/gündüz fark etmeden okunur; yüz yönüne göre hafif gölgeyi renge gömüyoruz
  const g = new THREE.BoxGeometry(w, h, d).translate(x, y, z), c = new THREE.Color(renk), n = g.attributes.position.count, a = new Float32Array(n * 3), nr = g.attributes.normal;
  for (let i = 0; i < n; i++) { const k = nr.getY(i) > 0.5 ? 1 : Math.abs(nr.getZ(i)) > 0.5 ? 0.86 : 0.7; a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
}
function figur(tk) { // gövde + kafa + kollar + bacaklar tek geometri; yüz +z yönüne bakar
  const P = [], ten = '#e0b08a', sac = '#2a1d14';
  if (tk === 'bjk') {
    for (let i = 0; i < 5; i++) P.push(parca(0.092, 0.6, 0.26, -0.184 + i * 0.092, 1.15, 0, i % 2 ? '#f2f2f2' : '#111111'));
    P.push(parca(0.4, 0.38, 0.19, 0, 0.66, 0, '#111111')); // şort
    for (const s of [-1, 1]) { P.push(parca(0.11, 0.5, 0.12, s * 0.285, 1.17, 0, '#111111'), parca(0.15, 0.45, 0.16, s * 0.11, 0.225, 0, '#f2f2f2')); }
  } else {
    P.push(parca(0.23, 0.6, 0.26, -0.115, 1.15, 0, '#a90432'), parca(0.23, 0.6, 0.26, 0.115, 1.15, 0, '#fdb913'));
    P.push(parca(0.4, 0.38, 0.19, 0, 0.66, 0, '#a90432'));
    P.push(parca(0.11, 0.5, 0.12, -0.285, 1.17, 0, '#a90432'), parca(0.11, 0.5, 0.12, 0.285, 1.17, 0, '#fdb913'));
    for (const s of [-1, 1]) P.push(parca(0.15, 0.45, 0.16, s * 0.11, 0.225, 0, '#fdb913'));
  }
  P.push(parca(0.22, 0.25, 0.22, 0, 1.58, 0, ten), parca(0.24, 0.08, 0.24, 0, 1.73, -0.01, sac), parca(0.16, 0.05, 0.02, 0, 1.6, 0.115, '#15100c'));
  return mergeGeometries(P);
}

export function macTekrariKur({statGrubu, golSovu, simdi}) {
  let aktif = false, yukleniyor = false, yerel = false, bas = 0, mod = 'ozet', sonBas = -1, sonMod = '', veri = null, ofset = 0;
  let sahne = null, ov = null; // gecikmeli kurulur: kapalıyken hiçbir şey yok
  let n = 0, E = null, Tm = null, Tz = null, Tam = null, Ozet = null, P = null, Q = null, Slot = null, Skor = null, Yon = null;
  let idxDevre = 0, idxBas2 = 0, ix = 0, golYapildi = -1, sonT = 0, sonYazi = '';
  const px = new Float32Array(22), pz = new Float32Array(22), qx = new Float32Array(22), qz = new Float32Array(22), yaw = new Float32Array(22), faz = new Float32Array(22);
  const gizli = new Uint8Array(22);
  const top = {x: 0, y: TOP_R, z: 0}, hedef = {x: 0, z: 0};
  let rolU = null;

  function kurSahne() {
    const g = new THREE.Group(); g.visible = false; g.position.y = SAHA_Y; statGrubu.add(g);
    const mat = new THREE.MeshBasicMaterial({vertexColors: true}), im = {};
    for (const tk of ['bjk', 'gs']) { const m = new THREE.InstancedMesh(figur(tk), mat, 11); m.frustumCulled = false; g.add(m); im[tk] = m; }
    const tp = new THREE.Mesh(new THREE.SphereGeometry(TOP_R, 10, 8), new THREE.MeshBasicMaterial({color: 0xffffff})); g.add(tp);
    const kart = {}; for (const [k, r] of [['kart_sari', 0xffd400], ['kart_kirmizi', 0xe00000]]) { // kameraya dönük düz renkli kart
      const m = new THREE.Sprite(new THREE.SpriteMaterial({color: r, depthTest: false})); m.scale.set(0.9 * OLCEK, 1.3 * OLCEK, 1); m.renderOrder = 5; m.visible = false; g.add(m); kart[k] = m; }
    const d = document.createElement('div');
    d.style.cssText = 'position:fixed;top:8px;left:50%;transform:translateX(-50%);z-index:12;pointer-events:none;text-align:center;font:800 13px system-ui;color:#fff;background:rgba(12,12,13,.84);border:1px solid #e30a17;border-radius:12px;padding:6px 12px;max-width:92vw;display:none';
    d.innerHTML = '<div class="tk1"></div><div class="tk2" style="font-size:12px;margin-top:2px"></div><div style="font:600 10px system-ui;opacity:.65;margin-top:2px">Maç tekrarı · olay kaynağı: anlatım, ara paslar canlandırma</div>';
    document.body.appendChild(d);
    ov = {d, a: d.querySelector('.tk1'), b: d.querySelector('.tk2')};
    sahne = {g, im, tp, kart, m: new THREE.Matrix4()};
  }

  function hazirla(v) { // JSON → dizi (bir kez)
    veri = v; E = v.olaylar; n = E.length;
    const kad = []; // ad → genel slot (0-10 bjk, 11-21 gs)
    const slotAd = {}; let rolu = [];
    for (const [ti, tk] of ['bjk', 'gs'].entries()) v.kadro[tk].diz.forEach((r, i) => { slotAd[r.ad] = ti * 11 + i; rolu[ti * 11 + i] = r; });
    for (const e of E) if (e.tip === 'degisiklik' && slotAd[e.cikan] !== undefined) slotAd[e.oyuncu] = slotAd[e.cikan];
    rolU = rolu;
    Slot = new Int16Array(n); Skor = new Uint8Array(n * 2); P = new Float32Array(n * 2); Q = new Float32Array(n * 2); Yon = new Int8Array(n);
    let sb = 0, sg = 0;
    for (let i = 0; i < n; i++) {
      const e = E[i]; Slot[i] = e.oyuncu && slotAd[e.oyuncu] !== undefined ? slotAd[e.oyuncu] : -1;
      if (e.tip === 'gol') { if (e.takim === 'bjk') sb++; else sg++; } Skor[i * 2] = sb; Skor[i * 2 + 1] = sg;
      // olayın taraf yönü (hücum ettiği kale): bölge x'inin işaretinden değil takım+yarıdan
      P[i * 2] = e.bolge.x; P[i * 2 + 1] = e.bolge.z;
      if (e.tip === 'devre') idxDevre = i; if (e.tip === 'baslangic' && e.saniye > 1000) idxBas2 = i;
    }
    // hücum yönü: ilk yarı BJK +x, GS -x; ikinci yarı ters
    for (let i = 0; i < n; i++) { const ik = i >= idxBas2 && idxBas2 > 0; const t = E[i].takim; Yon[i] = (t === 'gs' ? -1 : 1) * (ik ? -1 : 1); }
    // pasif olaylar (kart/değişiklik) topu oynatmaz: konum bir önceki bitiş noktası
    for (let i = 0; i < n; i++) {
      const e = E[i], y = Yon[i], ac = (i >> 0) * 2;
      let qx0 = P[ac], qz0 = P[ac + 1];
      if (PASIF.has(e.tip) && i > 0) { P[ac] = Q[ac - 2]; P[ac + 1] = Q[ac - 1]; qx0 = P[ac]; qz0 = P[ac + 1]; }
      const r1 = rnd(i * 7 + 1), r2 = rnd(i * 7 + 2), r3 = rnd(i * 7 + 3);
      switch (e.tip) {
        case 'gol': qx0 = 0; qz0 = 0; break;
        case 'kurtaris': qx0 = y * (KALE_X - 4.5); qz0 = (r1 - 0.5) * 5; break; // kaleci topu tutar
        case 'tehlike': case 'sut':
          if (e.sonuc === 'kaleci') { qx0 = y * (KALE_X - 4.5); qz0 = (r1 - 0.5) * 5; }
          else if (e.sonuc === 'disari') { qx0 = y * (KALE_X - 5.5); qz0 = (r1 - 0.5) * 8; } // aut: kaleci vuruşu
          else { qx0 = P[ac] - y * (7 + r1 * 6); qz0 = kisit(P[ac + 1] + (r2 - 0.5) * 22, -31, 31); } // engellendi/seken top
          break;
        case 'korner': case 'orta': qx0 = y * (KALE_X - 9 - r1 * 3); qz0 = (r2 - 0.5) * 9; break;
        case 'baslangic': case 'devre': case 'bitis': qx0 = 0; qz0 = 0; break;
      }
      Q[ac] = qx0; Q[ac + 1] = qz0;
    }
    // zamanlama
    Tam = new Float32Array(n); Ozet = new Float32Array(n);
    Tam[0] = E[0].saniye;
    for (let i = 1; i < n; i++) Tam[i] = Math.max(E[i].saniye, Tam[i - 1] + (AKSIYON[E[i - 1].tip] || 2.5) + 1.2);
    const w = new Float32Array(n); let sw = 0, sx = 0;
    for (let i = 0; i < n - 1; i++) { w[i] = 0.5 + Math.sqrt(Math.max(0, (E[i + 1].saniye - E[i].saniye) / 60)); sw += w[i]; sx += (AKSIYON[E[i].tip] || 2.5) + 1.2; }
    const K = Math.max(0.15, (OZET_SURE - sx) / sw);
    Ozet[0] = 0; for (let i = 0; i < n - 1; i++) Ozet[i + 1] = Ozet[i] + (AKSIYON[E[i].tip] || 2.5) + 1.2 + K * w[i];
  }

  function modSec() { Tm = mod === 'tam' ? Tam : Ozet; }

  // t anında topun yeri
  function topuKoy(T) {
    const e = E[ix], t0 = Tm[ix], tau = Math.max(0, T - t0), A = AKSIYON[e.tip] || 2.5, y = Yon[ix], c = ix * 2;
    const px0 = P[c], pz0 = P[c + 1], qx0 = Q[c], qz0 = Q[c + 1];
    top.y = TOP_R;
    if (tau < A) {
      const r1 = rnd(ix * 11 + 5), r2 = rnd(ix * 11 + 6);
      switch (e.tip) {
        case 'gol': { const f = smooth(tau / 0.9); top.x = px0 + (y * (KALE_X + 1.4) - px0) * f; top.z = pz0 + ((r1 - 0.5) * 5 - pz0) * f; top.y = TOP_R + (0.6 + r2) * Math.sin(Math.min(1, tau / 0.9) * Math.PI * 0.6); return; }
        case 'kurtaris': case 'sut': case 'tehlike': {
          if (e.sonuc === 'engellendi') { // kaleye gider, bloktan seker
            const f = tau < 0.5 ? tau / 0.5 : 1;
            if (tau < 0.5) { top.x = px0 + (y * 44 - px0) * 0.18 * f; top.z = pz0 * (1 - 0.18 * f); }
            else { const g = smooth((tau - 0.5) / 0.7), mx = px0 + (y * 44 - px0) * 0.18, mz = pz0 * 0.82; top.x = mx + (qx0 - mx) * g; top.z = mz + (qz0 - mz) * g; }
            return; }
          const f = smooth(tau / 0.8);
          let ex = qx0, ez = qz0, ey = 0.9;
          if (e.sonuc === 'disari') { ex = y * (KALE_X + 1.2); ez = (r1 < 0.5 ? -1 : 1) * (4.6 + r1 * 3); ey = 1 + r2 * 2.5; } // yan/üst auta
          top.x = px0 + (ex - px0) * f; top.z = pz0 + (ez - pz0) * f; top.y = TOP_R + (ey - TOP_R) * f * (e.sonuc === 'disari' ? 1 : 0.7);
          if (e.sonuc === 'disari' && tau > 1.6) { const g = smooth((tau - 1.6) / 1.0); top.x = ex + (qx0 - ex) * g; top.z = ez + (qz0 - ez) * g; top.y = TOP_R; }
          return; }
        case 'korner': case 'orta': {
          const bk = e.tip === 'korner' ? 1.2 : 0.3, f = smooth((tau - bk) / 1.1);
          top.x = px0 + (qx0 - px0) * f; top.z = pz0 + (qz0 - pz0) * f; top.y = TOP_R + 3.2 * 4 * f * (1 - f); return; }
        default: top.x = px0; top.z = pz0; return;
      }
    }
    if (ix >= n - 1) { top.x = qx0; top.z = qz0; return; }
    // serbest oyun: bitiş noktasından sonraki olayın yerine birkaç pasla
    const D = Tm[ix + 1] - t0 - A, st = tau - A, nx = P[c + 2], nz = P[c + 3];
    if (D <= 0.3) { top.x = nx; top.z = nz; return; }
    const k = Math.max(1, Math.min(90, Math.round(D / 2.4))), pd = D / k, j = Math.min(k - 1, Math.floor(st / pd)), f = kisit(((st - j * pd) / pd - 0.28) / 0.72, 0, 1);
    const w0x = nokta(j, k, qx0, nx, ix, 0), w1x = nokta(j + 1, k, qx0, nx, ix, 0), w0z = nokta(j, k, qz0, nz, ix, 1), w1z = nokta(j + 1, k, qz0, nz, ix, 1);
    top.x = w0x + (w1x - w0x) * f; top.z = w0z + (w1z - w0z) * f;
    const L = Math.hypot(w1x - w0x, w1z - w0z); top.y = TOP_R + Math.min(2.2, L * 0.07) * 4 * f * (1 - f);
  }
  function nokta(j, k, a, b, i, eks) { // j. pas durağı (0 ve k kesin: başlangıç/bitiş)
    if (j <= 0) return a; if (j >= k) return b;
    const s = j / k, gen = eks ? 15 : 10, g = (rnd(i * 977 + j * 31 + eks * 7) - 0.5) * 2 * gen * Math.sin(Math.PI * s);
    return kisit(a + (b - a) * s + g, eks ? -32 : -50, eks ? 32 : 50);
  }

  function adimOyuncu(T, dt) {
    const e = E[ix], t0 = Tm[ix], tau = Math.max(0, T - t0), A = AKSIYON[e.tip] || 2.5;
    const flip = idxBas2 > idxDevre ? smooth((T - Tm[idxDevre]) / Math.max(1, Tm[idxBas2] - Tm[idxDevre])) : 0, yb = 1 - 2 * flip; // BJK'nın +x/-x yönü
    const sahipTk = E[Math.min(ix + 1, n - 1)].takim || e.takim; // topa sahip taraf (sıradaki olayın takımı)
    const bx = top.x, bz = top.z;
    // taban dizilim + topa doğru kayma
    for (let s = 0; s < 22; s++) {
      const r = rolU[s], yon = s < 11 ? yb : -yb, ubx = yon * (r.u * 105 - 52.5), ubz = r.l * 30 * yon;
      const k = r.rol === 'K' ? 0.03 : 0.2 + 0.28 * r.u;
      let x = ubx + (bx - ubx) * k, z = ubz + (bz - ubz) * (r.rol === 'K' ? 0.1 : k);
      px[s] = x; pz[s] = z;
    }
    // topa en yakın iki oyuncu (topa sahip takım) ve bir baskı oyuncusu topa yürür
    for (let ti = 0; ti < 2; ti++) {
      const sahip = (ti === 0) === (sahipTk === 'bjk'); // bu takım topa sahip mi
      let b1 = -1, b2 = -1, d1 = 1e9, d2 = 1e9;
      for (let s = ti * 11 + 1; s < ti * 11 + 11; s++) { const d = Math.hypot(px[s] - bx, pz[s] - bz); if (d < d1) { d2 = d1; b2 = b1; d1 = d; b1 = s; } else if (d < d2) { d2 = d; b2 = s; } }
      const a1 = sahip ? 0.85 : 0.55, a2 = sahip ? 0.5 : 0;
      if (b1 >= 0) { px[b1] += (bx - px[b1]) * a1; pz[b1] += (bz - pz[b1]) * a1; }
      if (b2 >= 0 && a2) { px[b2] += (bx - px[b2]) * a2; pz[b2] += (bz - pz[b2]) * a2; }
    }
    // olayın oyuncusu (şimdiki + sıradaki): olay noktasına gider
    const aktor = (i, w) => { const s = Slot[i]; if (s < 0 || w <= 0) return; px[s] += (P[i * 2] - px[s]) * w; pz[s] += (P[i * 2 + 1] - pz[s]) * w; };
    if (!PASIF.has(e.tip)) aktor(ix, tau < A + 1.5 ? 1 : Math.max(0, 1 - (tau - A - 1.5) / 2));
    if (ix + 1 < n) { const t1 = Tm[ix + 1]; aktor(ix + 1, smooth((T - (t1 - 3.4)) / 3.4)); }
    // kaleci: şut/kurtarışta topa/uca doğru uzanır
    if (e.tip === 'kurtaris' || e.tip === 'gol' || e.tip === 'sut' || e.tip === 'tehlike') {
      const y = Yon[ix];
      const ksl = e.takim === 'bjk' ? 11 : 0, w = tau < A ? smooth(tau / 0.7) * 0.9 : Math.max(0, 0.9 * (1 - (tau - A) / 1.5));
      const ex = e.tip === 'gol' || e.sonuc === 'kaleci' || e.tip === 'kurtaris' ? y * (KALE_X - 1.8) : y * (KALE_X - 3), ez = kisit(top.z, -3.2, 3.2);
      px[ksl] += (ex - px[ksl]) * w; pz[ksl] += (ez - pz[ksl]) * w;
    }
    // gizleme (kırmızı kart sonrası)
    for (let i = 0; i <= ix; i++) if (E[i].tip === 'kart_kirmizi' && Slot[i] >= 0 && T > Tm[i] + 5) gizli[Slot[i]] = 1;
    // matrisleri yaz
    const im = sahne.im;
    for (let s = 0; s < 22; s++) {
      const m = (s < 11 ? im.bjk : im.gs), j = s < 11 ? s : s - 11, a = m.instanceMatrix.array, o = j * 16;
      if (gizli[s]) { a.fill(0, o, o + 16); a[o + 15] = 1; continue; }
      const dx = px[s] - qx[s], dz = pz[s] - qz[s], sp = Math.hypot(dx, dz) / dt;
      qx[s] = px[s]; qz[s] = pz[s];
      const ddx = bx - px[s], ddz = bz - pz[s]; if (ddx * ddx + ddz * ddz > 0.25) yaw[s] = Math.atan2(ddx, ddz);
      faz[s] += Math.min(sp, 9) * dt * 2.4; const yy = Math.abs(Math.sin(faz[s])) * 0.07 * Math.min(1, sp / 3);
      const c = Math.cos(yaw[s]) * OLCEK, sn = Math.sin(yaw[s]) * OLCEK;
      a[o] = c; a[o + 1] = 0; a[o + 2] = -sn; a[o + 3] = 0; a[o + 4] = 0; a[o + 5] = OLCEK; a[o + 6] = 0; a[o + 7] = 0;
      a[o + 8] = sn; a[o + 9] = 0; a[o + 10] = c; a[o + 11] = 0; a[o + 12] = px[s]; a[o + 13] = yy; a[o + 14] = pz[s]; a[o + 15] = 1;
    }
    im.bjk.instanceMatrix.needsUpdate = true; im.gs.instanceMatrix.needsUpdate = true;
  }

  function kartlar(T) {
    const k = sahne.kart; k.kart_sari.visible = false; k.kart_kirmizi.visible = false;
    for (let j = ix; j >= 0 && j > ix - 4; j--) {
      const e = E[j]; if (T - Tm[j] > 7) break;
      if ((e.tip === 'kart_sari' || e.tip === 'kart_kirmizi') && Slot[j] >= 0 && T >= Tm[j] && !k[e.tip].visible) {
        const m = k[e.tip], s = Slot[j]; m.visible = true; m.position.set(px[s], 4.6 + Math.sin(T * 4) * 0.12, pz[s]);
      }
    }
  }

  function yazi(T) {
    const e = E[ix], s1 = `BJK ${Skor[ix * 2]} – ${Skor[ix * 2 + 1]} GS · ${e.dk} · ${mod === 'tam' ? 'Tam' : 'Özet'}`;
    let s2 = ETIKET[e.tip] || '';
    if (e.tip === 'gol') s2 = '⚽ GOL! ' + (e.oyuncu || '');
    else if (e.tip === 'degisiklik') s2 = '🔄 Değişiklik: ' + (e.cikan || '') + ' → ' + (e.oyuncu || '');
    else if (e.tip === 'kart_sari') s2 = '🟨 ' + (e.oyuncu || '');
    else if (e.tip === 'kart_kirmizi') s2 = '🟥 ' + (e.oyuncu || '');
    else if (e.oyuncu) s2 += ' · ' + e.oyuncu;
    const h = s1 + '|' + s2; if (h === sonYazi) return; sonYazi = h; ov.a.textContent = s1; ov.b.textContent = s2;
  }

  function kapat() {
    aktif = false; if (!sahne) return; sahne.g.visible = false; ov.d.style.display = 'none'; sonYazi = '';
  }

  async function ac() {
    if (!veri) { if (yukleniyor) return; yukleniyor = true; try { const r = await fetch(VERI_URL); hazirla(await r.json()); } catch (er) { console.warn('maç tekrarı verisi', er); yukleniyor = false; return; } yukleniyor = false; }
    if (!bas) return; // bu arada durdurulduysa
    if (!sahne) kurSahne();
    modSec(); ix = 0; golYapildi = -1; gizli.fill(0); qx.fill(1e4); aktif = true; sahne.g.visible = true; ov.d.style.display = 'block';
  }

  return {
    // bas: başlangıç anı (ms, sunucu saati); 0 = durdur. Aynı değerle tekrar çağrı zararsız.
    ayarla(b, m, yer) {
      if (yerel && !yer) return; // adres parametresiyle yerel test sürüyorsa sunucu ayarı karışmasın
      if (yer) yerel = true;
      m = m === 'tam' ? 'tam' : 'ozet';
      if (!b) { if (bas) { bas = 0; sonBas = -1; kapat(); } return; }
      if (b === sonBas && m === sonMod) return;
      sonBas = b; sonMod = m; bas = b; mod = m; ac();
    },
    ofsetAyarla(sn) { ofset = sn; },
    adim(tms) {
      if (!aktif) return; // kapalıyken hesap yok
      const t = performance.now(); let dt = (t - sonT) / 1000; sonT = t; dt = kisit(dt, 0.001, 0.2);
      const T = (simdi() - bas) / 1000 + ofset;
      if (T > Tm[n - 1] + 25) { kapat(); return; } // maç bitti: tekrar kendiliğinden kapanır
      while (ix + 1 < n && Tm[ix + 1] <= T) ix++; while (ix > 0 && Tm[ix] > T) ix--;
      if (E[ix].tip === 'gol' && golYapildi !== ix) { golYapildi = ix; if (T - Tm[ix] < 4) golSovu?.(12000); }
      topuKoy(T); sahne.tp.position.set(top.x, top.y, top.z);
      adimOyuncu(T, dt); kartlar(T); yazi(T);
    },
    get aktif() { return aktif; },
    zamanlar() { return Tm ? Array.from(Tm) : []; }, // test/hata ayıklama
    durum() { return {aktif, ix, n, mod, T: aktif ? (simdi() - bas) / 1000 + ofset : null, olay: aktif ? E[ix].tip + ' ' + E[ix].dk : null, toplam: n ? Tm[n - 1] : 0}; },
  };
}
