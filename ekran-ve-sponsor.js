// 12. Adam — Canlı skorbord (dev ekranlar + kat bandı) ve ek tribün pankartları

import * as THREE from 'three';

const GUMLUK_YASAK = /(bahis|casino|kumar|iddaa|freespin|bonus|slot|betting|1xbet|holigan|meritking)/i;

/** Dev ekranları ve katlar arası LED bandını canlı maç/geri sayım/duyuru/beste bilgisiyle günceller. */
export function canliEkranKur({ ekranDoku, bantDoku, bantIsik, ledSatir }) {
  const ec = ekranDoku.image;
  const eg = ec.getContext('2d');
  const bc = bantDoku.image;
  const bg = bc.getContext('2d');
  const bic = bantIsik.image;
  const big = bic.getContext('2d');

  const durum = {
    mac: null,
    duello: null,
    canliSay: 0,
    uyeSay: 0,
    parcaAd: '',
    duyuru: '',
    golBitis: 0,
  };
  let sonCizim = 0;
  let kirli = true;

  function geriSayimMetin(tarihStr) {
    if (!tarihStr) return '';
    const ms = new Date(tarihStr).getTime() - Date.now();
    if (!Number.isFinite(ms) || ms <= 0) return '';
    const sn = Math.floor(ms / 1000);
    const g = Math.floor(sn / 86400);
    const s = Math.floor((sn % 86400) / 3600);
    const d = Math.floor((sn % 3600) / 60);
    const r = sn % 60;
    const p = n => String(n).padStart(2, '0');
    return g > 0 ? `${g}g ${p(s)}:${p(d)}:${p(r)}` : `${p(s)}:${p(d)}:${p(r)}`;
  }

  function sigdirYazi(g, metin, x, y, maxW, basBoy, stil = '900') {
    let f = basBoy;
    do {
      g.font = `${stil} ${f}px system-ui,Arial`;
    } while (g.measureText(metin).width > maxW && (f -= 2) > 10);
    g.fillText(metin, x, y);
  }

  function devEkranCiz(ts) {
    const W = ec.width, H = ec.height;
    const golde = ts < durum.golBitis;
    const m = durum.mac || {};
    const gs = geriSayimMetin(m.tarih);

    eg.fillStyle = golde ? (Math.floor(ts / 220) % 2 ? '#c8102e' : '#09090b') : '#060608';
    eg.fillRect(0, 0, W, H);
    eg.fillStyle = '#e30a17';
    eg.fillRect(0, 0, W, 8);
    eg.fillRect(0, H - 8, W, 8);

    eg.textAlign = 'center';
    eg.textBaseline = 'middle';

    if (golde) {
      eg.fillStyle = '#ffffff';
      sigdirYazi(eg, 'GOOOOOL!', W / 2, H * 0.40, W - 40, 86, '900');
      eg.fillStyle = '#ffd54f';
      const alt = durum.duello?.aktif
        ? `${String(durum.duello.evAd || '').slice(0, 12).toUpperCase()} ${durum.duello.evSkor ?? 0} - ${durum.duello.misafirSkor ?? 0} ${String(durum.duello.misafirAd || '').slice(0, 12).toUpperCase()}`
        : m.canli
          ? `BEŞİKTAŞ ${m.bjkSkor ?? 0} - ${m.rakipSkor ?? 0} ${(m.rakip || 'RAKİP').toUpperCase()}`
          : 'BEŞİKTAŞ JK · 12. ADAM';
      sigdirYazi(eg, alt, W / 2, H * 0.72, W - 44, 30, '800');
    } else if (durum.duello?.aktif) {
      const d = durum.duello;
      eg.fillStyle = d.bitti ? '#166534' : '#e30a17';
      eg.fillRect(W / 2 - 125, 20, 250, 28);
      eg.fillStyle = '#fff';
      eg.font = '800 14px system-ui,Arial';
      eg.fillText(d.bitti ? '🏆 DÜELLO SONUCU' : `⚔️ ${d.mod === 'frikik' ? 'FRİKİK' : 'PENALTI'} DÜELLOSU`, W / 2, 34);

      eg.fillStyle = '#ffffff';
      const evKisa = String(d.evAd || 'EV').slice(0, 11).toUpperCase();
      const msKisa = String(d.misafirAd || 'RAKİP').slice(0, 11).toUpperCase();
      sigdirYazi(eg, `${evKisa}  ${d.evSkor ?? 0} : ${d.misafirSkor ?? 0}  ${msKisa}`, W / 2, H * 0.50, W - 32, 48, '900');

      eg.fillStyle = '#fde047';
      const altD = d.bitti ? (d.kazananMetin || 'TEBRİKLER!') : `${d.limitMetin || ''}${d.siraAd ? ' · ⚽ ' + d.siraAd : ''}`;
      sigdirYazi(eg, altD, W / 2, H * 0.78, W - 38, 22, '800');
    } else if (m.canli) {
      eg.fillStyle = '#e30a17';
      eg.fillRect(W / 2 - 78, 22, 156, 26);
      eg.fillStyle = '#fff';
      eg.font = '800 14px system-ui,Arial';
      eg.fillText(`● CANLI${m.dk ? ' · ' + m.dk : ''}`, W / 2, 35);

      eg.fillStyle = '#ffffff';
      const skorYazi = `BJK  ${m.bjkSkor ?? 0} : ${m.rakipSkor ?? 0}  ${(m.rakip || 'RAKİP').slice(0, 12).toUpperCase()}`;
      sigdirYazi(eg, skorYazi, W / 2, H * 0.46, W - 36, 52, '900');

      const altSatir = durum.duyuru || (durum.parcaAd ? `🎵 ${durum.parcaAd}` : `👥 ${durum.canliSay} KİŞİ STATTA · ${durum.uyeSay} ÜYE`);
      eg.fillStyle = '#d4d4d8';
      sigdirYazi(eg, altSatir, W / 2, H * 0.76, W - 40, 22, '700');
    } else if (gs) {
      eg.fillStyle = '#f59e0b';
      eg.font = '800 18px system-ui,Arial';
      eg.fillText(`SIRADAKİ MAÇ · BJK vs ${(m.rakip || 'RAKİP').toUpperCase()}`, W / 2, H * 0.24);
      eg.fillStyle = '#ffffff';
      sigdirYazi(eg, gs, W / 2, H * 0.50, W - 40, 64, '900');
      eg.fillStyle = '#a1a1aa';
      sigdirYazi(eg, `👥 ${durum.canliSay} KİŞİ STATTA${durum.parcaAd ? ' · 🎵 ' + durum.parcaAd : ''}`, W / 2, H * 0.78, W - 40, 20, '700');
    } else {
      const f = Math.floor(ts / 6000) % 2;
      if (f === 0 || (!durum.duyuru && !durum.parcaAd)) {
        eg.fillStyle = '#fff';
        eg.font = '900 66px system-ui,Arial';
        eg.fillText('12. ADAM', W / 2, H * 0.36);
        eg.font = '700 26px system-ui,Arial';
        eg.fillStyle = '#e5e7eb';
        eg.fillText('BURASI SENİN KOLTUĞUN', W / 2, H * 0.58);
        eg.font = '700 19px system-ui,Arial';
        eg.fillStyle = '#20e36a';
        eg.fillText(`● ${durum.canliSay} TARAFTAR STATTA · ${durum.uyeSay} ÜYE`, W / 2, H * 0.77);
      } else {
        eg.fillStyle = '#e30a17';
        eg.font = '800 22px system-ui,Arial';
        eg.fillText(durum.duyuru ? '📢 STADYUM DUYURUSU' : '🎵 ŞU AN ÇALIYOR', W / 2, H * 0.28);
        eg.fillStyle = '#ffffff';
        sigdirYazi(eg, durum.duyuru || durum.parcaAd, W / 2, H * 0.54, W - 48, 34, '800');
        eg.fillStyle = '#a1a1aa';
        eg.font = '700 18px system-ui,Arial';
        eg.fillText('BEŞİKTAŞ JK · @onikinnciadam', W / 2, H * 0.78);
      }
    }
    eg.textAlign = 'left';
    ekranDoku.needsUpdate = true;
  }

  function katBandiCiz(ts) {
    if (!ledSatir || !ledSatir.length) return;
    const W = bc.width;
    const golde = ts < durum.golBitis;
    const m = durum.mac || {};
    const gs = geriSayimMetin(m.tarih);

    const dd = durum.duello;
    const ustMetin = golde
      ? (dd?.aktif ? `GOOOOOL! · ${String(dd.evAd || '').toUpperCase()} ${dd.evSkor ?? 0}-${dd.misafirSkor ?? 0} ${String(dd.misafirAd || '').toUpperCase()}` : 'GOOOOOL!   ·   BEŞİKTAŞ JK')
      : dd?.aktif
        ? `⚔️ ${String(dd.evAd || '').toUpperCase()} ${dd.evSkor ?? 0} - ${dd.misafirSkor ?? 0} ${String(dd.misafirAd || '').toUpperCase()} · ${String(dd.limitMetin || '').toUpperCase()}`
        : m.canli
          ? `BJK ${m.bjkSkor ?? 0}-${m.rakipSkor ?? 0} ${(m.rakip || '').toUpperCase()} ${m.dk ? '(' + m.dk + ')' : ''}`
          : (durum.parcaAd ? `🎵 ${durum.parcaAd.toUpperCase()}` : 'BEŞİKTAŞ JK   ·   12. ADAM');
    const altMetin = golde
      ? 'DOLMABAHÇE AYAKTA   ·   12. ADAM'
      : dd?.aktif
        ? (dd.bitti ? String(dd.kazananMetin || 'DÜELLO BİTTİ').toUpperCase() : `CANLI ${dd.mod === 'frikik' ? 'FRİKİK' : 'PENALTI'} DÜELLOSU · SIRA: ${String(dd.siraAd || '').toUpperCase()}`)
        : gs
          ? `MAÇA KALAN: ${gs}`
          : `TÜPRAŞ STADYUMU · ${durum.canliSay} STATTA`;

    const yazilar = [ustMetin, altMetin];
    bg.textBaseline = 'middle';
    bg.textAlign = 'center';

    ledSatir.forEach(([y0, hh], idx) => {
      const metin = yazilar[idx % yazilar.length];
      bg.fillStyle = golde ? '#8f0a14' : '#0d0d0e';
      bg.fillRect(0, y0, W, hh);
      bg.fillStyle = '#e9e9e9';
      sigdirYazi(bg, metin, W / 2, y0 + hh / 2, W - 70, Math.round(hh * 0.55), '700');
      const kh = hh * 0.4, ky = y0 + hh * 0.3;
      bg.fillStyle = '#e30a17';
      bg.fillRect(0, ky, 14, kh);
      bg.fillRect(W - 14, ky, 14, kh);
      big.drawImage(bc, 0, y0, W, hh, 0, y0, W, hh);
    });
    bg.textAlign = 'left';
    bantDoku.needsUpdate = true;
    bantIsik.needsUpdate = true;
  }

  return {
    guncelle(yeni) {
      Object.assign(durum, yeni);
      kirli = true;
    },
    golTetikle(sureMs = 12000) {
      durum.golBitis = Math.max(durum.golBitis, performance.now() + sureMs);
      kirli = true;
    },
    adim(ts) {
      if (!kirli && ts - sonCizim < 1000) return;
      sonCizim = ts;
      kirli = false;
      devEkranCiz(ts);
      katBandiCiz(ts);
    },
  };
}

/** Kapalı ortası dışındaki tribün ön korkuluklarına yönetici panelinden pankart ekler. */
export function ekPankartKur({ hedefGrup, ic }) {
  const grup = new THREE.Group();
  hedefGrup.add(grup);
  let geceMi = false;
  const matlar = [];

  const KONUM_ACI = {
    eskiAcik: 180,
    yeniAcik: 0,
    kapaliSol: 64,
    kapaliSag: 116,
    numaraliSol: 244,
    numaraliSag: 296,
  };

  const TEMA = {
    krem: { zemin: '#edeae1', geceZemin: '#dbd8cf', yazi: '#151618', serit: '#b8191f' },
    siyah: { zemin: '#141416', geceZemin: '#101012', yazi: '#f4f4f0', serit: '#e30a17' },
    kirmizi: { zemin: '#b8191f', geceZemin: '#9c151a', yazi: '#ffffff', serit: '#141416' },
  };

  function pankartDokuYap(veri, gece) {
    const t = TEMA[veri.tema] || TEMA.krem;
    const c = document.createElement('canvas');
    c.width = 2048; c.height = 360;
    const g = c.getContext('2d');
    const W = c.width, H = c.height;

    g.fillStyle = gece ? t.geceZemin : t.zemin;
    g.fillRect(0, 0, W, H);
    const gr = g.createLinearGradient(0, 0, W, 0);
    for (let i = 0; i <= 14; i++) gr.addColorStop(i / 14, i % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.05)');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    g.fillStyle = t.serit;
    g.fillRect(0, 0, W, 16);
    g.fillRect(0, H - 16, W, 16);

    g.fillStyle = t.yazi;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const bas = String(veri.baslik || '').slice(0, 42);
    const alt = String(veri.alt || '').slice(0, 48);
    let f = 148;
    do { g.font = `900 ${f}px "Arial Narrow",Arial,system-ui`; } while (g.measureText(bas).width > W - 180 && (f -= 4) > 24);
    g.fillText(bas, W / 2, alt ? H * 0.42 : H * 0.5);
    if (alt) {
      let f2 = 64;
      do { g.font = `800 ${f2}px system-ui,Arial`; } while (g.measureText(alt).width > W - 220 && (f2 -= 2) > 16);
      g.fillStyle = t.serit;
      g.fillText(alt, W / 2, H * 0.77);
    }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.anisotropy = 4;
    return tx;
  }

  function seritPankart(merkezDeg, enM, veri) {
    const merkezT = merkezDeg * Math.PI / 180;
    const p0 = ic(merkezT), p1 = ic(merkezT + 0.01);
    const yayHizi = Math.hypot(p1.x - p0.x, p1.z - p0.z) / 0.01 || 50;
    const deltaT = enM / yayHizi;
    const NX = 36, NY = 4, y0 = 0.14, y1 = 1.66;
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NY; j++) {
      const v = j / NY, y = y0 + (y1 - y0) * v;
      for (let i = 0; i <= NX; i++) {
        const u = i / NX, t = merkezT + (u - 0.5) * deltaT, p = ic(t);
        const d = -0.25 - (1 - v) * 0.04 + 0.02 * Math.sin(u * Math.PI * 12) * (1 - v);
        pos.push(p.x + p.nx * d, y, p.z + p.nz * d);
        uv.push(u, v);
      }
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const a = j * (NX + 1) + i, b = a + NX + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx);
    geo.computeVertexNormals();

    const gunduzT = pankartDokuYap(veri, false);
    const geceT = pankartDokuYap(veri, true);
    const mat = new THREE.MeshStandardMaterial({
      map: geceMi ? geceT : gunduzT,
      emissiveMap: geceMi ? geceT : gunduzT,
      emissive: new THREE.Color(geceMi ? 0xfff6e5 : 0xffffff),
      emissiveIntensity: geceMi ? 0.78 : 0.08,
      roughness: 0.9,
      side: THREE.DoubleSide,
    });
    mat.userData = { gunduzT, geceT };
    matlar.push(mat);
    grup.add(new THREE.Mesh(geo, mat));
  }

  function ayarla(liste) {
    while (grup.children.length) {
      const m = grup.children.pop();
      m.geometry?.dispose();
    }
    for (const m of matlar) { m.userData?.gunduzT?.dispose(); m.userData?.geceT?.dispose(); m.dispose(); }
    matlar.length = 0;
    if (!Array.isArray(liste)) return;
    for (const o of liste) {
      if (!o || !o.baslik || GUMLUK_YASAK.test(o.baslik + ' ' + (o.alt || ''))) continue;
      const deg = KONUM_ACI[o.konum];
      if (deg === undefined) continue;
      seritPankart(deg, 10.2, o);
    }
  }

  function geceMod(g) {
    geceMi = !!g;
    for (const mat of matlar) {
      const tx = geceMi ? mat.userData.geceT : mat.userData.gunduzT;
      mat.map = tx;
      mat.emissiveMap = tx;
      mat.emissive.setHex(geceMi ? 0xfff6e5 : 0xffffff);
      mat.emissiveIntensity = geceMi ? 0.78 : 0.08;
      mat.needsUpdate = true;
    }
  }

  return { ayarla, geceMod };
}
