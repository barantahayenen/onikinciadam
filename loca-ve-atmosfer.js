// 12. Adam — 5 VIP cam loca, tribün karton koreografisi (tifo), stadyum atmosfer efektleri ve penaltı mini oyunu

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const VARSAYILAN_LOCALAR = [
  { id: 'loca1', aci: 246, ad: 'Loca 1 · Çarşı', sahip: 'Çarşı Tribünü', slogan: 'HALKIN TAKIMI', renk: '#e30a17' },
  { id: 'loca2', aci: 258, ad: 'Loca 2 · 1903', sahip: '1903 Efsaneler', slogan: 'ŞEREFİNLE OYNA', renk: '#d4af37' },
  { id: 'loca3', aci: 270, ad: 'Loca 3 · 12. Adam VIP', sahip: '12. ADAM', slogan: 'MERKEZ VIP LOCA', renk: '#e30a17' },
  { id: 'loca4', aci: 282, ad: 'Loca 4 · Kartal', sahip: 'Kara Kartal', slogan: 'BİR SEVDADIR BEŞİKTAŞ', renk: '#f5f5f2' },
  { id: 'loca5', aci: 294, ad: 'Loca 5 · Dolmabahçe', sahip: 'Dolmabahçe Locası', slogan: 'BOĞAZIN İNCİSİ', renk: '#38bdf8' },
];

/** Numaralı tribünde 5 camlı VIP loca kurar; ekranlarını ve koltuk seçimini yönetir. */
export function localarKur({ scene, ic, nokta, serit, bantMat, UST_D0, BANT_Y0, BANT_H, BT, ZEMIN_ALT, R }) {
  const W = 8.4, D = 4.4, H = BT.loca, d0 = UST_D0 - 0.3, y0 = BANT_Y0 + BT.doseme + BT.led;
  const M = (c, e = 0, ek = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: 0.7, emissive: c, emissiveIntensity: e }, ek));

  const ahZem = M(0x4a3426, 0.25), ahBas = M(0x3e2c20, 0.25), tavanM = M(0x161618, 0.2);
  const seritM = M(0xfff4dc, 2.2), arkaM = M(0x23262c, 0.3), yanM = M(0x2a2d33, 0.3), cerM = M(0x0e0e10, 0.1);
  const camM = new THREE.MeshStandardMaterial({ color: 0x9fc8dc, transparent: true, opacity: 0.16, roughness: 0.05, metalness: 0.6, side: THREE.DoubleSide, depthWrite: false });
  const korkM = new THREE.MeshStandardMaterial({ color: 0xbfd8e6, transparent: true, opacity: 0.22, depthWrite: false });
  const deriM = M(0x121214, 0.12, { roughness: 0.45 }), dikisM = M(0xc8102e, 0.5), ayakM = M(0x2b2b2e), sehpaM = M(0x5a3d2a, 0.2);

  const odalar = [];
  const koltukHedefler = [];

  for (const l of VARSAYILAN_LOCALAR) {
    const T = l.aci * R;
    let da = 0.001;
    const uz = a => {
      const [x1, z1] = nokta(T - a, d0), [x2, z2] = nokta(T + a, d0);
      return Math.hypot(x2 - x1, z2 - z1);
    };
    while (uz(da) < W && da < 0.45) da += 0.0005;
    const a0 = (T - da) / R, a1 = (T + da) / R;
    const p = ic(T), [cx, cz] = nokta(T, d0);
    const n = new THREE.Vector3(p.nx, 0, p.nz);
    const tg = new THREE.Vector3(p.nz, 0, -p.nx);
    const basis = new THREE.Matrix4().makeBasis(tg, new THREE.Vector3(0, 1, 0), n);
    const ters = basis.clone().transpose();

    const g = new THREE.Group();
    g.position.set(cx, y0, cz);
    g.quaternion.setFromRotationMatrix(basis);

    const kutular = []; // 12adam-perf: loca kutuları sonda malzeme başına tek parçaya birleşir (~75 çizim → ~12)
    const kut = (w, h, d, m, x, y, z) => {
      const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
      o.position.set(x, y, z);
      g.add(o);
      kutular.push(o);
      return o;
    };

    kut(W, 0.12, D, ahZem, 0, -0.06, D / 2);
    kut(W, 0.35, D * 0.5, ahBas, 0, 0.175, D * 0.75);
    kut(W, 0.1, D, tavanM, 0, H - 0.05, D / 2);
    for (const x of [-W / 3, 0, W / 3]) kut(W / 3 - 0.6, 0.03, 0.25, seritM, x, H - 0.11, D * 0.55);
    kut(W, H, 0.12, arkaM, 0, H / 2, D);
    for (const sx of [-1, 1]) kut(0.12, H, D, yanM, sx * W / 2, H / 2, D / 2);

    const cam = new THREE.Mesh(new THREE.PlaneGeometry(W, H - 0.25), camM);
    cam.position.set(0, H / 2 - 0.02, 0.02);
    g.add(cam);
    kut(W, 0.12, 0.1, cerM, 0, 0.06, 0);
    kut(W, 0.1, 0.1, cerM, 0, H - 0.1, 0);
    for (let i = 0; i <= 6; i++) kut(0.07, H, 0.08, cerM, -W / 2 + i * W / 6, H / 2, 0);
    kut(W, 0.95, 0.06, korkM, 0, 0.48, 0.25);

    const koltukKoy = (x, y, z) => {
      const mind = kut(0.62, 0.12, 0.6, deriM, x, y + 0.46, z);
      const sirt = kut(0.62, 0.62, 0.12, deriM, x, y + 0.82, z + 0.28);
      kut(0.1, 0.3, 0.55, deriM, x - 0.33, y + 0.6, z);
      kut(0.1, 0.3, 0.55, deriM, x + 0.33, y + 0.6, z);
      kut(0.5, 0.03, 0.02, dikisM, x, y + 0.98, z + 0.215);
      kut(0.12, 0.4, 0.12, ayakM, x, y + 0.2, z);

      const yerelGoz = new THREE.Vector3(x, y + 1.25, z).applyMatrix4(basis);
      const gozDunya = new THREE.Vector3(cx + yerelGoz.x, y0 - ZEMIN_ALT + yerelGoz.y, cz + yerelGoz.z);
      const ileri = n.clone().negate();
      for (const m of [mind, sirt]) {
        m.userData.locaKoltuk = { locaId: l.id, goz: gozDunya, ileri };
        koltukHedefler.push(m);
      }
    };

    const SIRA = [[1.4, 0], [3.0, 0.35]];
    const KOL = [-3.0, -1.5, 0, 1.5, 3.0];
    for (const [z, y] of SIRA) for (const x of KOL) koltukKoy(x, y, z);
    kut(0.9, 0.06, 0.5, sehpaM, 0, 0.75, 2.15);
    {
      const gruplar = new Map();
      for (const o of kutular) { o.updateMatrix(); const gg = o.geometry.clone().applyMatrix4(o.matrix); (gruplar.get(o.material) || gruplar.set(o.material, []).get(o.material)).push(gg); }
      for (const [m, liste] of gruplar) g.add(new THREE.Mesh(mergeGeometries(liste), m));
      // koltuk minderi/sırtı tıklama için görünmez kalır (ışın görünmezleri de yakalar); diğerleri çıkar
      for (const o of kutular) { if (o.userData.locaKoltuk) o.visible = false; else { g.remove(o); o.geometry.dispose(); } }
    }

    const ekC = document.createElement('canvas');
    ekC.width = 512; ekC.height = 256;
    const ekT = new THREE.CanvasTexture(ekC);
    ekT.colorSpace = THREE.SRGBColorSpace;
    const ekran = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.1), new THREE.MeshBasicMaterial({ map: ekT }));
    ekran.position.set(0, 1.9, D - 0.07);
    ekran.rotation.y = Math.PI;
    g.add(ekran);
    scene.add(g);

    const ortaGozY = new THREE.Vector3(0.8, 0.35 + 1.25, 3.0).applyMatrix4(basis);
    const oda = {
      ...l,
      a0, a1, cx, cz, basis, ters, n, ekC, ekT,
      meta: Object.assign({}, l),
      icinde(pw) {
        const v = new THREE.Vector3(pw.x - cx, pw.y + ZEMIN_ALT - y0, pw.z - cz).applyMatrix4(ters);
        return Math.abs(v.x) < W / 2 - 0.15 && v.y > 0.1 && v.y < H - 0.15 && v.z > 0.05 && v.z < D - 0.15;
      },
      gozPoz() {
        return new THREE.Vector3(cx + ortaGozY.x, y0 - ZEMIN_ALT + ortaGozY.y, cz + ortaGozY.z);
      },
      ileriYon: n.clone().negate(),
    };
    odalar.push(oda);
  }

  // Bant şeritlerini tüm 5 loca boşluklarını atlayarak döşe
  const vOf = y => (y - BANT_Y0) / BANT_H;
  const sirali = [...odalar].sort((a, b) => a.a0 - b.a0);
  let aci = 0;
  for (const o of sirali) {
    if (o.a0 > aci) scene.add(serit(d0, BANT_Y0, BANT_Y0 + BANT_H, bantMat, aci, o.a0, 9));
    scene.add(serit(d0, BANT_Y0, y0, bantMat, o.a0, o.a1, 9, 0, vOf(y0)));
    scene.add(serit(d0, y0 + H, BANT_Y0 + BANT_H, bantMat, o.a0, o.a1, 9, vOf(y0 + H), 1));
    aci = o.a1;
  }
  if (aci < 360) scene.add(serit(d0, BANT_Y0, BANT_Y0 + BANT_H, bantMat, aci, 360, 9));

  function ekranCiz(o) {
    const c = o.ekC, x = c.getContext('2d'), m = o.meta;
    x.fillStyle = '#0b0b0d';
    x.fillRect(0, 0, 512, 256);
    x.fillStyle = m.renk || '#e30a17';
    x.fillRect(0, 0, 512, 10);
    x.fillRect(0, 246, 512, 10);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillStyle = '#ffffff';
    let fs = 54;
    do { x.font = `900 ${fs}px system-ui,Arial`; } while (x.measureText(m.sahip).width > 460 && (fs -= 3) > 18);
    x.fillText(m.sahip, 256, 102);
    x.fillStyle = m.renk || '#e30a17';
    x.font = '800 24px system-ui,Arial';
    x.fillText(m.slogan || '12. ADAM LOCA', 256, 168);
    x.fillStyle = '#8b8b95';
    x.font = '700 16px system-ui,Arial';
    x.fillText(m.ad.toUpperCase(), 256, 214);
    o.ekT.needsUpdate = true;
  }

  function ayarla(ayarLocalar) {
    const kayit = ayarLocalar && typeof ayarLocalar === 'object' ? ayarLocalar : {};
    for (const o of odalar) {
      const k = kayit[o.id];
      o.meta = k
        ? {
            id: o.id,
            ad: String(k.ad || o.ad).slice(0, 32),
            sahip: String(k.sahip || o.sahip).slice(0, 32),
            slogan: String(k.slogan || o.slogan).slice(0, 48),
            renk: /^#[0-9a-f]{3,6}$/i.test(k.renk || '') ? k.renk : o.renk,
          }
        : Object.assign({}, { id: o.id, ad: o.ad, sahip: o.sahip, slogan: o.slogan, renk: o.renk });
      ekranCiz(o);
    }
  }

  ayarla(null);

  return {
    icinde(pw) {
      return odalar.some(o => o.icinde(pw));
    },
    goz(id = 'loca3') {
      return (odalar.find(o => o.id === id) || odalar[2] || odalar[0]).gozPoz();
    },
    get ileri() {
      return (odalar[2] || odalar[0]).ileriYon;
    },
    ileriOf(id = 'loca3') {
      return (odalar.find(o => o.id === id) || odalar[2] || odalar[0]).ileriYon;
    },
    liste() {
      return odalar.map(o => Object.assign({}, o.meta));
    },
    ayarla,
    tiklamaBagla(cv, cam, onKoltuk) {
      const ray = new THREE.Raycaster(), m = new THREE.Vector2();
      let bas = null;
      cv.addEventListener('pointerdown', e => { bas = [e.clientX, e.clientY]; });
      cv.addEventListener('pointerup', e => {
        if (!bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 6) return;
        m.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        ray.setFromCamera(m, cam);
        const h = ray.intersectObjects(koltukHedefler, false)[0];
        if (!h || h.distance > 40) return;
        const veri = h.object.userData.locaKoltuk;
        if (veri) onKoltuk(veri);
      });
    },
  };
}

/** 42.684 koltuk üzerinde blok karton koreografileri (tifo) uygular. */
export function tifoKur({ koltuklar, KM, asilRenk }) {
  const N = koltuklar.length;
  const aktifRenk = new Uint32Array(asilRenk);
  const c = new THREE.Color();
  const R2D = 180 / Math.PI;
  let simdiki = 'yok';

  function kartalMaskeYap() {
    const cv = document.createElement('canvas');
    cv.width = 240; cv.height = 96;
    const g = cv.getContext('2d');
    g.fillStyle = '#f2f2ef';
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#151517';
    // Kanatlar açık kartal silüeti
    g.beginPath();
    g.moveTo(120, 14);
    g.lineTo(132, 24);
    g.lineTo(222, 16);
    g.lineTo(192, 48);
    g.lineTo(206, 62);
    g.lineTo(142, 62);
    g.lineTo(132, 86);
    g.lineTo(120, 76);
    g.lineTo(108, 86);
    g.lineTo(98, 62);
    g.lineTo(34, 62);
    g.lineTo(48, 48);
    g.lineTo(18, 16);
    g.lineTo(108, 24);
    g.closePath();
    g.fill();
    return { data: g.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
  }

  function yazi1903MaskeYap() {
    const cv = document.createElement('canvas');
    cv.width = 240; cv.height = 96;
    const g = cv.getContext('2d');
    g.fillStyle = '#151517';
    g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = '#f5f5f2';
    g.font = '900 72px system-ui,Arial';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('1903', 120, 50);
    return { data: g.getImageData(0, 0, cv.width, cv.height).data, w: cv.width, h: cv.height };
  }

  const KARTAL_M = kartalMaskeYap();
  const Y1903_M = yazi1903MaskeYap();

  const dereceNorm = t => (((t * R2D) % 360) + 360) % 360;
  const aciFark = (a, b) => ((a - b + 540) % 360) - 180;

  function pikselAl(maske, u, v) {
    const px = Math.min(maske.w - 1, Math.max(0, Math.floor(u * maske.w)));
    const py = Math.min(maske.h - 1, Math.max(0, Math.floor((1 - v) * maske.h)));
    return maske.data[(py * maske.w + px) * 4] > 128;
  }

  function uygula(tip, isaretli = -1) {
    const yeni = tip || 'yok';
    if (yeni === simdiki) return;
    simdiki = yeni;

    for (let i = 0; i < N; i++) {
      let hex = asilRenk[i];
      if (yeni !== 'yok') {
        const k = koltuklar[i];
        const deg = dereceNorm(k.t);
        const maxSatir = k.kat === 1 ? 27 : 29;
        const rv = Math.min(0.99, (k.r + 0.5) / maxSatir);

        if (yeni === 'serit') {
          hex = Math.floor(deg / 6) % 2 ? 0x161618 : 0xf2f2ee;
        } else if (yeni === 'bayrak') {
          const fKapali = aciFark(deg, 90);
          if (Math.abs(fKapali) < 28 && k.kat === 1) {
            const u = (fKapali + 28) / 56;
            const dx = (u - 0.45) * 1.4, dy = rv - 0.5;
            const hilalDis = Math.hypot(dx, dy) < 0.25;
            const hilalIc = Math.hypot(dx - 0.08, dy) < 0.20;
            const yildiz = Math.hypot(dx - 0.24, dy) < 0.08;
            hex = (hilalDis && !hilalIc) || yildiz ? 0xf7f7f5 : 0xd41122;
          } else {
            hex = k.kat === 1 ? 0xd41122 : (Math.floor(deg / 10) % 2 ? 0xf5f5f2 : 0xd41122);
          }
        } else if (yeni === '1903') {
          const fKap = aciFark(deg, 90);
          if (Math.abs(fKap) < 32) {
            const beyaz = pikselAl(Y1903_M, (fKap + 32) / 64, rv);
            hex = beyaz ? 0xf5f5f2 : 0x151517;
          } else {
            hex = Math.floor(deg / 8) % 2 ? 0x151517 : 0xf5f5f2;
          }
        } else if (yeni === 'kartal') {
          const fKap = aciFark(deg, 90);
          if (Math.abs(fKap) < 34) {
            const beyaz = pikselAl(KARTAL_M, (fKap + 34) / 68, rv);
            hex = beyaz ? 0xf4f4f0 : 0x151517;
          } else {
            hex = k.kat === 1 ? 0xf2f2ee : 0x18181b;
          }
        }
      }
      aktifRenk[i] = hex;
      if (i !== isaretli) KM.setColorAt(i, c.setHex(hex));
    }
    KM.instanceColor.needsUpdate = true;
  }

  return {
    uygula,
    renkOf(i) { return aktifRenk[i]; },
    get tip() { return simdiki; },
  };
}

/** Çatı projektör parlamaları ve Boğaz'da gezen 2 ışıklı vapur ekler. */
export function atmosferEkKur({ scene, statGrubu, catiNokta, ST, RIB }) {
  // 1) Projektör halkası glow noktaları (tek draw call)
  const pn = RIB * 4;
  const pPos = new Float32Array(pn * 3);
  for (let i = 0; i < pn; i++) {
    const t = (i / pn) * Math.PI * 2;
    const [x, y, z] = catiNokta(t, 0.03);
    pPos[i * 3] = x;
    pPos[i * 3 + 1] = y - 4.7;
    pPos[i * 3 + 2] = z;
  }
  const gc = document.createElement('canvas');
  gc.width = gc.height = 64;
  const gx = gc.getContext('2d');
  const gr = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,252,240,1)');
  gr.addColorStop(0.35, 'rgba(255,246,220,0.45)');
  gr.addColorStop(1, 'rgba(255,246,220,0)');
  gx.fillStyle = gr;
  gx.fillRect(0, 0, 64, 64);

  const glowGeo = new THREE.BufferGeometry();
  glowGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const glowMat = new THREE.PointsMaterial({
    size: 7.5,
    map: new THREE.CanvasTexture(gc),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xfff5dc,
  });
  const glowPts = new THREE.Points(glowGeo, glowMat);
  glowPts.frustumCulled = false;
  statGrubu.add(glowPts);

  // 2) Boğaz'da 2 süzülen vapur
  const vapurYap = (bas, bit, faz, hiz) => {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(new THREE.BoxGeometry(26, 3.2, 7.5), new THREE.MeshStandardMaterial({ color: 0xf4f4f0, roughness: 0.7 }));
    govde.position.y = 1.6;
    const kabin = new THREE.Mesh(new THREE.BoxGeometry(17, 2.8, 5.6), new THREE.MeshStandardMaterial({ color: 0xebe9e2, roughness: 0.6 }));
    kabin.position.set(-1, 4.4, 0);
    const camMat = new THREE.MeshStandardMaterial({ color: 0x22252b, emissive: 0xffcf70, emissiveIntensity: 0 });
    const camSerit = new THREE.Mesh(new THREE.BoxGeometry(15.2, 0.9, 5.8), camMat);
    camSerit.position.set(-1, 4.5, 0);
    const baca = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0xd92727 }));
    baca.position.set(1.5, 7.2, 0);
    const fener = new THREE.Mesh(new THREE.SphereGeometry(0.6, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe49e }));
    fener.position.set(12.2, 3.5, 0);
    g.add(govde, kabin, camSerit, baca, fener);
    scene.add(g);
    const p0 = ST(bas[0], bas[1]), p1 = ST(bit[0], bit[1]);
    return { g, camMat, fener, p0, p1, faz, hiz };
  };

  const vapurlar = [
    vapurYap([860, -290], [1680, 180], 0.1, 0.008),
    vapurYap([1580, -450], [920, 420], 0.55, 0.0065),
  ];

  let golBitis = 0;
  let projektörZorla = false;
  return {
    golTetikle(sure = 12000) { golBitis = Math.max(golBitis, performance.now() + sure); },
    isikDurumu(acik) { projektörZorla = !!acik; },
    adim(ts, spotK) {
      const gol = ts < golBitis ? (Math.sin(ts * 0.025) > 0 ? 0.95 : 0.35) : 0;
      const projektör = projektörZorla && spotK > 0.08 ? Math.max(0.75, spotK) : 0;
      const guc = Math.max(spotK * 0.45, projektör, gol);
      glowPts.visible = guc > 0.02;
      glowMat.opacity = guc;

      const s = ts / 1000;
      for (const v of vapurlar) {
        const u = (Math.sin(s * v.hiz + v.faz * Math.PI * 2) + 1) * 0.5;
        const yon = Math.cos(s * v.hiz + v.faz * Math.PI * 2) >= 0 ? 1 : -1;
        const x = THREE.MathUtils.lerp(v.p0[0], v.p1[0], u);
        const z = THREE.MathUtils.lerp(v.p0[1], v.p1[1], u);
        v.g.position.set(x, 0.3, z);
        const dx = (v.p1[0] - v.p0[0]) * yon;
        const dz = (v.p1[1] - v.p0[1]) * yon;
        v.g.rotation.y = -Math.atan2(dz, dx);
        v.camMat.emissiveIntensity = THREE.MathUtils.clamp(spotK * 2.2, 0.08, 2.0);
        v.fener.visible = spotK > 0.25;
      }
    },
  };
}

/** Maç günü saha ve kale bölgesi projektörlerini kurar; tek tuşla açılıp kapatılabilir. */
export function sahaIsiklariKur({ statGrubu }) {
  const isiklar = [];
  const ekle = (pos, target, bazI, angle, distance) => {
    const s = new THREE.SpotLight(0xf8fbff, 0, distance, angle, 0.48, 0);
    s.position.set(...pos);
    s.target.position.set(...target);
    s.visible = false;
    s.userData.bazI = bazI;
    statGrubu.add(s);
    statGrubu.add(s.target);
    isiklar.push(s);
  };

  // Merkez yüksek stadyum projektörü + iki kale önü/ceza sahası projektörleri (gölge hesaplamasız → yüksek FPS)
  ekle([0, 96, 0], [0, 0, 0], 3.2, Math.PI * 0.46, 260);
  ekle([-18, 38, -16], [-47, 0.5, 0], 2.4, Math.PI * 0.36, 150);
  ekle([18, 38, 16], [47, 0.5, 0], 2.4, Math.PI * 0.36, 150);
  ekle([0, 38, 24], [-40, 0, 0], 2.2, Math.PI * 0.38, 160);
  ekle([0, 38, -24], [40, 0, 0], 2.2, Math.PI * 0.38, 160);

  let acik = true;
  let geceK = 0;

  function uygula() {
    const etkin = acik && (geceK > 0.08);
    const carpan = geceK > 0.45 ? 1 : THREE.MathUtils.smoothstep(geceK, 0.08, 0.45);
    for (const s of isiklar) {
      s.visible = etkin;
      s.intensity = etkin ? s.userData.bazI * carpan : 0;
    }
  }

  return {
    ayarla(a) { acik = !!a; uygula(); },
    geceGuncelle(k) { geceK = k; uygula(); },
    get acik() { return acik; },
  };
}

/** Güney kalesi önünde sürükle-bırak falsolu/yerden penaltı ve frikik mini oyunu (hakem + akıllı kaleci dahil) kurar. */
export function penaltiKur({ statGrubu, cam, ctl, ucusGit, fpBitir, cv, ZEMIN_ALT, oyunSesi, golSesi, dudukSesi, onDurum, onSurukle, onGucBar }) {
  const penNokta = { x: -41.5, z: 0 }, kaleX = -52.45;
  const FRIKIK_NOKTALAR = [
    { ad: 'Sol 19m', x: -33.6, z: 6.4 },
    { ad: 'Orta 21m', x: -31.5, z: 0.0 },
    { ad: 'Sağ 20m', x: -32.8, z: -6.6 },
    { ad: 'Uzak 25m', x: -27.5, z: -3.2 },
  ];

  const oyunGrup = new THREE.Group();
  statGrubu.add(oyunGrup);

  const topTex = (() => {
    const c = document.createElement('canvas');
    c.width = 128; c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#f8f8f6';
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = '#141416';
    for (let y = 8; y < 64; y += 24) {
      for (let x = ((y / 24) % 2) * 16; x < 128; x += 32) {
        g.beginPath(); g.arc(x + 8, y + 6, 7, 0, 7); g.fill();
      }
    }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  })();

  const top = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 16, 12),
    new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.45, emissive: 0xffffff, emissiveIntensity: 0.14 })
  );
  top.position.set(penNokta.x, 0.18, penNokta.z);
  oyunGrup.add(top);

  const golge = new THREE.Mesh(
    new THREE.CircleGeometry(0.2, 16).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.32 })
  );
  golge.position.set(penNokta.x, 0.055, penNokta.z);
  oyunGrup.add(golge);

  const kM = (c, e = 0.08) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.65, emissive: c, emissiveIntensity: e });
  function oyuncuModelYap(forma, sort) {
    const g = new THREE.Group();
    const p = (w, h, d, c, x, y, z, e = 0.08) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), kM(c, e));
      m.position.set(x, y, z);
      g.add(m);
      return m;
    };
    p(0.32, 0.56, 0.52, forma, 0, 1.15, 0, 0.20);
    p(0.28, 0.46, 0.44, sort, 0, 0.66, 0);
    p(0.22, 0.44, 0.16, sort, 0, 0.24, -0.14);
    p(0.22, 0.44, 0.16, sort, 0, 0.24, 0.14);
    p(0.28, 0.28, 0.28, '#e0b08a', 0, 1.62, 0, 0.12);
    p(0.29, 0.08, 0.29, '#1c1917', 0, 1.79, 0);
    return { g, p };
  }

  // Gelişmiş eklemli 3D Kaleci (baş-gövde eğimi, omuz pivotlu uzanan kollar, kalça pivotlu bacaklar)
  const kaleci = new THREE.Group();
  kaleci.position.set(kaleX + 0.4, 0.04, 0);
  kaleci.visible = false;
  oyunGrup.add(kaleci);

  const kGovde = new THREE.Group();
  kGovde.position.set(0, 0.72, 0);
  kaleci.add(kGovde);

  const kKutu = (parent, w, h, d, col, x, y, z, em = 0.10) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), kM(col, em));
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  kKutu(kGovde, 0.32, 0.56, 0.52, '#22c55e', 0, 0.36, 0, 0.22); // kaleci kazağı
  kKutu(kGovde, 0.33, 0.08, 0.53, '#111827', 0, 0.62, 0, 0.08); // yaka
  kKutu(kGovde, 0.30, 0.24, 0.46, '#111827', 0, 0.02, 0, 0.06); // şort
  const kKafa = new THREE.Group();
  kKafa.position.set(0.02, 0.80, 0);
  kGovde.add(kKafa);
  kKutu(kKafa, 0.27, 0.27, 0.27, '#e0b08a', 0, 0, 0, 0.12);
  kKutu(kKafa, 0.28, 0.09, 0.28, '#1c1917', 0, 0.16, 0, 0.05);

  const kaleciKolYap = (zOfs) => {
    const omuz = new THREE.Group();
    omuz.position.set(0.02, 0.58, zOfs);
    kKutu(omuz, 0.14, 0.46, 0.15, '#22c55e', 0, -0.22, 0, 0.22);
    kKutu(omuz, 0.18, 0.20, 0.18, '#f8fafc', 0.02, -0.50, 0, 0.28); // eldiven
    kKutu(omuz, 0.16, 0.07, 0.16, '#16a34a', 0.02, -0.39, 0, 0.20); // bileklik
    kGovde.add(omuz);
    return omuz;
  };
  const kKolL = kaleciKolYap(-0.34);
  const kKolR = kaleciKolYap(0.34);

  const kaleciBacakYap = (zOfs) => {
    const kalca = new THREE.Group();
    kalca.position.set(0, 0, zOfs);
    kKutu(kalca, 0.22, 0.28, 0.17, '#111827', 0, -0.14, 0, 0.06);
    kKutu(kalca, 0.18, 0.34, 0.15, '#16a34a', 0, -0.44, 0, 0.12); // tozluk
    kKutu(kalca, 0.28, 0.11, 0.17, '#0f172a', 0.04, -0.65, 0, 0.05); // krampon
    kGovde.add(kalca);
    return kalca;
  };
  const kBacakL = kaleciBacakYap(-0.15);
  const kBacakR = kaleciBacakYap(0.15);

  // Kaleci 1. şahıs eldivenleri (kaleci gözü modunda kameranın önünde görünür)
  const eldivenGrup = new THREE.Group();
  const eldivenYap = (zs) => {
    const eg = new THREE.Group();
    const avuc = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.16), kM('#f8fafc', 0.28));
    const bilek = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.13), kM('#22c55e', 0.25));
    bilek.position.set(0, -0.14, 0);
    const basp = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.10, 0.06), kM('#f8fafc', 0.28));
    basp.position.set(0, 0.02, zs > 0 ? -0.09 : 0.09);
    eg.add(avuc, bilek, basp);
    eg.position.set(0, 0, zs * 0.35);
    eldivenGrup.add(eg);
  };
  eldivenYap(-1);
  eldivenYap(1);
  eldivenGrup.position.set(kaleX + 1.65, 1.22, 0);
  eldivenGrup.visible = false;
  oyunGrup.add(eldivenGrup);

  // 3D Hakem (sarı forma, siyah şort/düdük, hareketli kollar)
  const { g: hakem, p: hakemParca } = oyuncuModelYap('#eab308', '#111827');
  hakemParca(0.06, 0.18, 0.1, '#111827', 0.17, 1.28, -0.14, 0.05); // cep / kartlar
  hakemParca(0.06, 0.05, 0.06, '#e5e7eb', 0.16, 1.46, 0, 0.2);     // düdük
  const hakemKolYap = (zOfs) => {
    const omuz = new THREE.Group();
    omuz.position.set(0, 1.38, zOfs);
    const ust = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.44, 0.14), kM('#eab308', 0.2));
    ust.position.set(0, -0.2, 0);
    const el = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), kM('#e0b08a', 0.1));
    el.position.set(0, -0.45, 0);
    omuz.add(ust, el);
    hakem.add(omuz);
    return omuz;
  };
  const hakemKolL = hakemKolYap(-0.34);
  const hakemKolR = hakemKolYap(0.34);
  hakem.position.set(-4, 0.04, 14);
  hakem.rotation.y = Math.PI;
  oyunGrup.add(hakem);

  // 4 kişilik frikik barajı
  const barajGrup = new THREE.Group();
  barajGrup.visible = false;
  oyunGrup.add(barajGrup);
  const barajOyunculari = [];
  for (let i = 0; i < 4; i++) {
    const { g, p } = oyuncuModelYap('#dc2626', '#1e293b');
    p(0.12, 0.46, 0.14, '#dc2626', 0.18, 1.08, -0.14, 0.14);
    p(0.12, 0.46, 0.14, '#dc2626', 0.18, 1.08, 0.14, 0.14);
    barajGrup.add(g);
    barajOyunculari.push({ g, x: 0, z: 0 });
  }

  // Canlı 3D nişan / falso / yerden önizleme noktaları (sürüklerken anında güncellenir)
  const IZ_N = 24;
  const izMesh = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.085, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
    IZ_N
  );
  izMesh.setColorAt(0, new THREE.Color(0x4ade80));
  izMesh.visible = false;
  izMesh.frustumCulled = false;
  oyunGrup.add(izMesh);

  // Şut kuyruk izi
  const KUYRUK_N = 16;
  const kuyrukPos = new Float32Array(KUYRUK_N * 3);
  const kuyrukGeo = new THREE.BufferGeometry();
  kuyrukGeo.setAttribute('position', new THREE.BufferAttribute(kuyrukPos, 3));
  const kuyrukPts = new THREE.Points(
    kuyrukGeo,
    new THREE.PointsMaterial({ color: 0xfde047, size: 0.36, transparent: true, opacity: 0.88, depthWrite: false })
  );
  kuyrukPts.visible = false;
  kuyrukPts.frustumCulled = false;
  oyunGrup.add(kuyrukPts);

  let aktif = false;
  let mod = 'penalti';
  let rol = 'atici';      // 'atici' | 'kaleci'
  let pratik = false;     // tek kişilik kalecilik pratiği mi
  let duel = null;        // null | { aktif, evAd, misafirAd, evSkor, misafirSkor, limitMetin, bitti, kazananMetin, tip, onRovans }
  let duelHooks = null;   // { onSut, onKaleciStance, onSonuc, onNoktaSec, onAyril }
  let frikikIdx = 0;
  let falso = 0; // -1..+1
  let yerden = false;
  const KALECI_ZORLUKLAR = [
    { id: 'baslangic', ad: 'Başlangıç', gecikmeEk: 0.16, hataPayi: 0.44, tersSans: 0.30, erisim: 0.64, parmakEk: 0.34, gucKirilma: 0.48 },
    { id: 'amator', ad: 'Amatör', gecikmeEk: 0.08, hataPayi: 0.28, tersSans: 0.18, erisim: 0.78, parmakEk: 0.36, gucKirilma: 0.36 },
    { id: 'profesyonel', ad: 'Profesyonel', gecikmeEk: 0.02, hataPayi: 0.16, tersSans: 0.09, erisim: 0.90, parmakEk: 0.40, gucKirilma: 0.26 },
    { id: 'zor', ad: 'Zor', gecikmeEk: 0.00, hataPayi: 0.08, tersSans: 0.03, erisim: 1.04, parmakEk: 0.44, gucKirilma: 0.16 },
  ];
  let aiZorluk = 'profesyonel';
  try {
    const kZor = localStorage.getItem('oa_kaleci_zorluk');
    if (KALECI_ZORLUKLAR.some(z => z.id === kZor)) aiZorluk = kZor;
  } catch (_) {}
  const zorlukAl = () => KALECI_ZORLUKLAR.find(z => z.id === aiZorluk) || KALECI_ZORLUKLAR[2];

  let ucus = null;
  let sekme = null;
  let sekmeGol = null; // kaleci müdahale etti ama top ağlara süzüldü animasyonu
  let kaleciInis = null; // atlayış sonrası çime iniş & doğrulma animasyonu
  let simZaman = 0;      // hafif ağır çekim destekli animasyon saati
  let sonGercekTs = 0;
  let yavasModBitis = 0;
  let sifirlaZaman = 0;
  let aiSutZaman = 0;
  let kamHazir = false;
  let kaleciZ = 0, kaleciY = 1.05, uzakKaleciZ = 0;
  let atlayis = null; // kaleci 1. şahıs atlayışı
  let eskiKam = null;
  let hakemMod = 'bekle', hakemT0 = 0;
  let sonHedef = { y: 1.5, z: 0, guc: 0.72, falso: 0, yerden: false };
  let kilitliYon = null; // 2. aşama: yön kilitlendiğinde güç barı açılır
  let sonStansGonder = 0;
  let sonIslenenResId = null;
  let skor = { gol: 0, kurtaris: 0, sut: 0, seri: 0, enIyi: 0, siddet: 0, mesaj: '1/2 · Kaleye doğru sürükle-bırak ile YÖN & KAVİS ver!' };
  try { skor.enIyi = +(localStorage.getItem('oa_penalti_rekor') || 0); } catch (_) {}

  const topPoz = () => (mod === 'frikik' ? FRIKIK_NOKTALAR[frikikIdx] : penNokta);
  const kTuslar = new Set();
  const _ray = new THREE.Raycaster();
  const _fwd = new THREE.Vector3();
  const _kaleDuzlem = new THREE.Plane(new THREE.Vector3(1, 0, 0), -(kaleX - 0.25));
  const _cimDuzlem = new THREE.Plane(new THREE.Vector3(0, 1, 0), ZEMIN_ALT);
  const _hedefTmp = new THREE.Vector3();
  const _cimTmp = new THREE.Vector3();

  function durumObj() {
    return Object.assign({
      aktif, mod, rol, pratik, duel, frikikIdx, frikikAdlari: FRIKIK_NOKTALAR.map(n => n.ad),
      falso: Math.round(falso * 100), yerden, kaleciZ: +kaleciZ.toFixed(2), atladim: !!atlayis,
      yonKilitli: !!kilitliYon, aiZorluk, zorluklar: KALECI_ZORLUKLAR.map(z => ({ id: z.id, ad: z.ad })),
    }, skor);
  }
  const zorlukAyarla = id => {
    if (!KALECI_ZORLUKLAR.some(z => z.id === id)) return;
    aiZorluk = id;
    try { localStorage.setItem('oa_kaleci_zorluk', id); } catch (_) {}
    bildir();
  };
  function gucBarBildir() {
    if (!aktif || !kilitliYon || ucus || rol !== 'atici') {
      onGucBar?.(null);
      return;
    }
    onGucBar?.({
      aktif: true,
      yuzde: Math.round(kilitliYon.guc * 100),
      yerden: kilitliYon.yerden,
      falso: Math.round(kilitliYon.falso * 100),
    });
  }
  function bildir() { onDurum?.(durumObj()); }

  function hakemKonumla() {
    if (!aktif) {
      hakem.position.set(-4, 0.04, 14);
      hakem.rotation.set(0, -Math.PI * 0.5, 0);
      return;
    }
    const p0 = topPoz();
    const hx = mod === 'frikik' ? -45.5 : -45.2;
    const hz = mod === 'frikik' ? (p0.z >= 0 ? -4.45 : 4.45) : 4.35;
    const tx = mod === 'frikik' ? (p0.x + kaleX) * 0.5 : p0.x;
    const tz = mod === 'frikik' ? p0.z * 0.4 : p0.z;
    hakem.position.set(hx, 0.04, hz);
    hakem.rotation.set(0, Math.atan2(-(tz - hz), tx - hx), 0);
  }

  function noktaHesapla(ease, p0, zHedef, yHedef, curFalso, curYerden, guc = 0.72) {
    const dx = (kaleX - 0.25) - p0.x, dz = zHedef - p0.z;
    const L = Math.hypot(dx, dz) || 1;
    const rx = -dz / L, rz = dx / L;
    // Gerçek futbol fiziğine yakın yanal sapma üst sınırı (penaltıda ~0.7m, frikikte ~1.9m)
    const maxSapma = mod === 'frikik'
      ? (1.42 + 0.48 * THREE.MathUtils.clamp(guc, 0.25, 1.0))
      : (0.50 + 0.22 * THREE.MathUtils.clamp(guc, 0.25, 1.0));
    const yanal = curFalso * maxSapma * Math.sin(Math.PI * ease) * (1.18 - 0.36 * ease);
    let y;
    if (curYerden) {
      const sonY = Math.min(yHedef, 0.30);
      y = THREE.MathUtils.lerp(0.18, sonY, ease) + 0.05 * Math.sin(Math.PI * ease);
    } else {
      const bazYay = mod === 'frikik' ? (0.72 + yHedef * 0.34) : (0.28 + guc * 0.20);
      const yayYuk = bazYay * Math.sin(Math.PI * ease) * (1.12 - 0.25 * ease);
      y = THREE.MathUtils.lerp(0.18, yHedef, ease) + yayYuk;
    }
    return {
      x: THREE.MathUtils.lerp(p0.x, kaleX - 0.25, ease) + rx * yanal,
      y: Math.max(0.16, y),
      z: THREE.MathUtils.lerp(p0.z, zHedef, ease) + rz * yanal,
    };
  }

  function barajiYerlestir() {
    if (mod !== 'frikik') { barajGrup.visible = false; return; }
    barajGrup.visible = true;
    const p0 = topPoz();
    const zKoruma = THREE.MathUtils.clamp(p0.z * 0.28, -1.5, 1.5);
    const dx = kaleX - p0.x, dz = zKoruma - p0.z, L = Math.hypot(dx, dz) || 1;
    const ux = dx / L, uz = dz / L;
    const rx = -uz, rz = ux;
    const mx = p0.x + ux * 9.15, mz = p0.z + uz * 9.15;
    const yaw = Math.atan2(-(p0.z - mz), p0.x - mx);
    const ofsetler = [-0.84, -0.28, 0.28, 0.84];
    for (let i = 0; i < 4; i++) {
      const bx = mx + rx * ofsetler[i], bz = mz + rz * ofsetler[i];
      const b = barajOyunculari[i];
      b.x = bx; b.z = bz;
      b.g.position.set(bx, 0.04, bz);
      b.g.rotation.set(0, yaw, 0);
    }
  }

  function izOnizlemeGuncelle(zorlaGoster = false) {
    if (!aktif || ucus || rol === 'kaleci' || duel?.kilitli || (!zorlaGoster && mod !== 'frikik' && !yerden && Math.abs(falso) < 0.05)) { izMesh.visible = false; return; }
    izMesh.visible = true;
    const p0 = topPoz();
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    let barajCarpar = false;
    for (let i = 0; i < IZ_N; i++) {
      const e = (i + 1) / IZ_N;
      const pt = noktaHesapla(e, p0, sonHedef.z, sonHedef.y, sonHedef.falso, sonHedef.yerden, sonHedef.guc);
      m.makeTranslation(pt.x, pt.y, pt.z);
      izMesh.setMatrixAt(i, m);
      if (mod === 'frikik' && pt.y > 0.36 && pt.y < 1.95 && barajOyunculari.some(b => Math.hypot(pt.x - b.x, pt.z - b.z) < 0.44)) {
        barajCarpar = true;
      }
      c.setHex(barajCarpar ? 0xf87171 : sonHedef.yerden ? 0x38bdf8 : 0x4ade80);
      izMesh.setColorAt(i, c);
    }
    izMesh.instanceMatrix.needsUpdate = true;
    if (izMesh.instanceColor) izMesh.instanceColor.needsUpdate = true;
  }

  function kamerayiKonumla(hizli = false) {
    const p0 = topPoz();
    ctl.enabled = false;
    kamHazir = false;
    if (rol === 'kaleci') {
      // 3. şahıs: üst direğin üzerinden, kale çizgisi + tüm kaleci + top kadrajda olacak şekilde
      ucusGit(
        new THREE.Vector3(p0.x, -0.35 - ZEMIN_ALT, p0.z * 0.35),
        new THREE.Vector3(kaleX - 6.1, 4.10 - ZEMIN_ALT, kaleciZ * 0.42 + 0.52),
        hizli ? 480 : 680, 1,
        () => { if (aktif) { ctl.enabled = false; kamHazir = true; } }
      );
      return;
    }
    const dx = kaleX - p0.x, dz = -p0.z, L = Math.hypot(dx, dz) || 1;
    const ux = dx / L, uz = dz / L;
    const geride = mod === 'frikik' ? 10.2 : 9.0;
    const yukseklik = mod === 'frikik' ? 2.75 : 2.35;
    const hedefY = mod === 'frikik' ? -0.55 : 0.95;
    const camX = p0.x - ux * geride, camZ = p0.z - uz * geride;
    ucusGit(
      new THREE.Vector3(kaleX, hedefY - ZEMIN_ALT, mod === 'frikik' ? p0.z * 0.12 : 0),
      new THREE.Vector3(camX, yukseklik - ZEMIN_ALT, camZ),
      hizli ? 700 : 1150, 4,
      () => { if (aktif) { ctl.enabled = false; kamHazir = true; } }
    );
  }

  function topuSifirla() {
    ucus = null;
    sekme = null;
    sekmeGol = null;
    kaleciInis = null;
    sifirlaZaman = 0;
    aiSutZaman = 0;
    atlayis = null;
    kilitliYon = null;
    kaleciY = 1.05;
    kuyrukPts.visible = false;
    onGucBar?.(null);
    const p0 = topPoz();
    top.position.set(p0.x, 0.18, p0.z);
    top.rotation.set(0, 0, 0);
    golge.position.set(p0.x, 0.055, p0.z);
    kaleci.position.set(kaleX + 0.4, 0.04, rol === 'kaleci' ? 0 : uzakKaleciZ);
    kaleci.rotation.set(0, 0, 0);
    kGovde.position.set(0, 0.72, 0);
    kGovde.rotation.set(0, 0, -0.14);
    kKafa.rotation.set(0, 0, 0);
    kKolL.rotation.set(-0.25, 0, 0.95);
    kKolR.rotation.set(0.25, 0, 0.95);
    kBacakL.rotation.set(0.08, 0, 0);
    kBacakR.rotation.set(-0.08, 0, 0);
    yavasModBitis = 0;
    eldivenGrup.position.set(kaleX + 1.65, 1.22, kaleciZ);
    eldivenGrup.rotation.set(0, 0, 0);
    hakemKonumla();
    barajiYerlestir();
    sonHedef = {
      z: mod === 'frikik' ? (p0.z >= 0 ? -2.2 : 2.2) : 0,
      y: yerden ? 0.26 : (mod === 'frikik' ? 1.85 : 1.35),
      guc: 0.72,
      falso,
      yerden,
    };
    izOnizlemeGuncelle(false);
  }

  function baslatMod(yeniMod, yeniRol = 'atici', pratikMi = false) {
    const ilkAcilis = !aktif;
    if (ilkAcilis) eskiKam = { pos: cam.position.clone(), tar: ctl.target.clone() };
    aktif = true;
    duel = null;
    duelHooks = null;
    kilitliYon = null;
    mod = yeniMod;
    rol = yeniRol;
    pratik = !!pratikMi;
    kaleciZ = 0;
    uzakKaleciZ = 0;
    kaleci.visible = true;                   // Kaleci modeli her zaman görünür (kaleci modunda 3. şahıs)
    eldivenGrup.visible = false;              // 3. şahıs: eldiven grubu artık gerekmez
    skor.siddet = 0;
    falso = 0;
    yerden = false;
    if (rol === 'kaleci') {
      skor.mesaj = mod === 'frikik'
        ? '🧤 KALECİ PRATİĞİ (Frikik): Şut gelince tıkla/sürükle ya da A·D·W·S ile kurtar!'
        : '🧤 KALECİ PRATİĞİ (Penaltı): Topa odaklan, tıkla/sürükle veya A·D·W·S!';
    } else if (mod === 'frikik') {
      skor.mesaj = '1/2 · Sürükleyip bırakarak YÖN ve KAVİS ver, sonra güç barıyla vur!';
    } else {
      skor.mesaj = '1/2 · Kaleye doğru sürükle-bırak ile YÖN ver, sonra güç barıyla vur!';
    }
    topuSifirla();
    if (rol === 'kaleci') aiSutZaman = performance.now() + 2300;
    kamerayiKonumla(!ilkAcilis);
    hakemMod = 'duduk';
    hakemT0 = performance.now();
    dudukSesi?.(false);
    bildir();
  }

  const ac = () => baslatMod('penalti', 'atici', false);
  const frikikAc = () => baslatMod('frikik', 'atici', false);
  const kaleciAc = (m = 'penalti') => baslatMod(m === 'frikik' ? 'frikik' : 'penalti', 'kaleci', true);
  const modSec = m => baslatMod(m === 'frikik' ? 'frikik' : 'penalti', 'atici', false);
  const noktaSec = idx => {
    frikikIdx = ((idx % FRIKIK_NOKTALAR.length) + FRIKIK_NOKTALAR.length) % FRIKIK_NOKTALAR.length;
    if (!aktif || mod !== 'frikik') return;
    if (duel) {
      topuSifirla();
      kamerayiKonumla(true);
      duelHooks?.onNoktaSec?.(frikikIdx);
      bildir();
    } else {
      baslatMod('frikik', rol, pratik);
    }
  };
  const falsoAyarla = (val, sessiz = false) => {
    falso = THREE.MathUtils.clamp(+val / 100, -1, 1);
    sonHedef.falso = falso;
    if (kilitliYon) {
      kilitliYon.falso = falso;
      gucBarBildir();
    }
    izOnizlemeGuncelle(Math.abs(falso) >= 0.05 || yerden || !!kilitliYon);
    if (!sessiz) bildir();
  };
  const yerdenAyarla = v => {
    yerden = v === undefined ? !yerden : !!v;
    sonHedef.yerden = yerden;
    if (yerden) sonHedef.y = 0.26;
    else if (sonHedef.y < 0.8) sonHedef.y = mod === 'frikik' ? 1.85 : 1.35;
    if (kilitliYon) {
      kilitliYon.yerden = yerden;
      if (yerden) kilitliYon.yHedef = 0.25;
      else if (kilitliYon.yHedef < 0.5) kilitliYon.yHedef = 1.25;
      gucBarBildir();
    }
    izOnizlemeGuncelle(yerden || !!kilitliYon);
    bildir();
  };

  function kapat(sessiz = false) {
    if (!aktif) return;
    const ayrilCb = duel && !duel.bitti ? duelHooks?.onAyril : null;
    aktif = false;
    pratik = false;
    rol = 'atici';
    duel = null;
    duelHooks = null;
    surukle = null;
    kaleciSurukle = null;
    onSurukle?.(null);
    onGucBar?.(null);
    kilitliYon = null;
    kaleci.visible = false;
    eldivenGrup.visible = false;
    barajGrup.visible = false;
    izMesh.visible = false;
    kuyrukPts.visible = false;
    hakemMod = 'bekle';
    kamHazir = false;
    topuSifirla();
    ctl.enabled = true;
    if (!sessiz && eskiKam) {
      ucusGit(eskiKam.tar, eskiKam.pos, 1100, 10);
    }
    eskiKam = null;
    bildir();
    ayrilCb?.();
  }

  /** PvP düello turunu başlatır veya rol değiştirir. */
  function duelBaslat({ mod: yeniMod, rol: yeniRol, frikikIdx: fIdx, duelBilgi, hooks }) {
    const ilkAcilis = !aktif;
    if (ilkAcilis) eskiKam = { pos: cam.position.clone(), tar: ctl.target.clone() };
    aktif = true;
    pratik = false;
    mod = yeniMod === 'frikik' ? 'frikik' : 'penalti';
    rol = yeniRol === 'kaleci' ? 'kaleci' : 'atici';
    frikikIdx = ((+fIdx || 0) % FRIKIK_NOKTALAR.length + FRIKIK_NOKTALAR.length) % FRIKIK_NOKTALAR.length;
    duel = Object.assign({ aktif: true }, duelBilgi);
    duelHooks = hooks || null;
    surukle = null;
    kaleciSurukle = null;
    kaleciZ = 0;
    uzakKaleciZ = 0;
    falso = 0;
    yerden = false;
    kaleci.visible = true;                   // Kaleci modeli her zaman görünür (kaleci modunda 3. şahıs)
    eldivenGrup.visible = false;              // 3. şahıs: eldiven grubu artık gerekmez
    skor.siddet = 0;
    skor.mesaj = duel.bitti
      ? (duel.kazananMetin || '🏆 Düello bitti!')
      : rol === 'kaleci'
        ? '🧤 KALECİ SENSİN! Hareket et ve şutu kurtarmak için tıkla/sürükle!'
        : '⚽ ŞUT SIRASI SENDE! 1/2 · Sürükle-bırak ile yön ver!';
    topuSifirla();
    kamerayiKonumla(!ilkAcilis);
    hakemMod = 'duduk';
    hakemT0 = performance.now();
    dudukSesi?.(false);
    bildir();
  }

  function duelBilgiGuncelle(duelBilgi, mesaj) {
    if (!aktif || !duel) return;
    duel = Object.assign({ aktif: true }, duelBilgi);
    if (mesaj) skor.mesaj = mesaj;
    bildir();
  }

  function duelDisNoktaSec(idx) {
    if (!aktif || !duel || mod !== 'frikik') return;
    const yeni = ((+idx || 0) % FRIKIK_NOKTALAR.length + FRIKIK_NOKTALAR.length) % FRIKIK_NOKTALAR.length;
    if (yeni === frikikIdx) return;
    frikikIdx = yeni;
    topuSifirla();
    kamerayiKonumla(true);
    bildir();
  }

  function duelDisKaleciStance(z) {
    uzakKaleciZ = THREE.MathUtils.clamp(+z || 0, -2.8, 2.8);
    if (aktif && rol === 'atici' && !ucus) {
      kaleci.position.z = THREE.MathUtils.lerp(kaleci.position.z, uzakKaleciZ, 0.55);
    }
  }

  /** İmlecin bittiği ekran koordinatını doğrudan 3D kale veya çim düzlemine iz düşürür. */
  function ekranNoktasiniKaleyeIzDus(cx, cy, topN) {
    cam.updateMatrixWorld();
    _ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
    const hitKale = _ray.ray.intersectPlane(_kaleDuzlem, _hedefTmp);
    const rawY = hitKale ? (_hedefTmp.y + ZEMIN_ALT) : 1.2;

    if (rawY <= 0.34 && _ray.ray.intersectPlane(_cimDuzlem, _cimTmp) && _cimTmp.x < topN.x - 0.6 && _cimTmp.x >= kaleX - 1.0) {
      const t = (kaleX - 0.25 - topN.x) / (_cimTmp.x - topN.x);
      const uzanZ = topN.z + (_cimTmp.z - topN.z) * t;
      return {
        zHedef: THREE.MathUtils.clamp(uzanZ, -5.2, 5.2),
        yHedef: 0.24,
        vurusYerden: true,
      };
    }

    const zRaw = hitKale ? _hedefTmp.z : (-(cx / innerWidth - 0.5) * 8.0);
    const vurusYerden = yerden || rawY <= 0.34;
    return {
      zHedef: THREE.MathUtils.clamp(zRaw, -5.2, 5.2),
      yHedef: vurusYerden ? 0.25 : THREE.MathUtils.clamp(rawY, 0.34, 3.25),
      vurusYerden,
    };
  }

  /** 1. aşama: yeşil çizginin bitiş noktasını hedef, orta kavisini ise gerçekçi falsoya çevirir. */
  function suruklemeHesapla(pts) {
    const p0 = pts[0], pEnd = pts[pts.length - 1];
    const dx = pEnd.x - p0.x, dy = pEnd.y - p0.y;
    const L = Math.hypot(dx, dy);
    if (L < 14) return null;

    const { zHedef, yHedef, vurusYerden } = ekranNoktasiniKaleyeIzDus(pEnd.x, pEnd.y, topPoz());

    // Çizilen yayın ağırlıklı orta sapmasından gerçekçi falso (absürt çizimler/döngüler yumuşatılır)
    let wSapma = 0, wTop = 0, yolUz = 0;
    const rx = -dy / L, ry = dx / L;
    for (let i = 1; i < pts.length; i++) {
      yolUz += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
      if (i < pts.length - 1) {
        const arcW = Math.pow(Math.sin(Math.PI * (i / (pts.length - 1))), 1.5);
        const d = (pts[i].x - p0.x) * rx + (pts[i].y - p0.y) * ry;
        wSapma += d * arcW;
        wTop += arcW;
      }
    }
    const ortSapma = wTop > 0 ? wSapma / wTop : 0;
    const dolambac = yolUz / Math.max(1, L);
    const sonum = dolambac > 1.45 ? Math.max(0.52, 1.45 / dolambac) : 1;
    const olcekRef = Math.max(46, Math.min(L * 0.26, 115));
    const cizgiFalso = Math.abs(ortSapma) > 6 ? Math.tanh((ortSapma / olcekRef) * 1.1) * sonum : 0;
    const etkinFalso = THREE.MathUtils.clamp(falso + cizgiFalso, -1, 1);

    return { zHedef, yHedef, falso: etkinFalso, yerden: vurusYerden, guc: 0.72 };
  }

  /** Seçilen zorluk seviyesine göre AI kaleci tahminini hesaplar. */
  function kaleciTahminEt(v) {
    const z = zorlukAl();
    const falsoYaniltma = Math.abs(v.falso) > 0.42 && Math.random() < z.tersSans;
    let kz;
    if (falsoYaniltma) {
      const yanilgi = z.id === 'baslangic' ? 1.55 : z.id === 'amator' ? 1.05 : 0.62;
      kz = THREE.MathUtils.clamp(-v.zHedef * 0.35 - Math.sign(v.falso || 1) * yanilgi, -3.15, 3.15);
    } else {
      const koseUzaklik = (Math.abs(v.zHedef) > 2.2 ? (0.36 + v.guc * 0.46) : (0.14 + v.guc * 0.28)) * (z.hataPayi * 4.5);
      const hedefYonu = Math.sign(v.zHedef) || (Math.random() < 0.5 ? 1 : -1);
      const sapmaYonu = Math.random() < 0.72 ? hedefYonu : -hedefYonu;
      kz = THREE.MathUtils.clamp(v.zHedef - sapmaYonu * koseUzaklik * (0.35 + Math.random() * 0.55), -3.28, 3.28);
    }
    const yHata = z.id === 'baslangic' ? 0.52 : z.id === 'amator' ? 0.34 : 0.18;
    const ky = v.yerden
      ? (0.28 + Math.random() * (0.25 + yHata * 0.6))
      : THREE.MathUtils.clamp(v.yHedef * (0.82 + (Math.random() - 0.5) * yHata) - v.guc * 0.14, 0.36, 2.26);
    return { kz, ky };
  }

  /** Tek noktadan atış/top uçuşunu başlatır (solo, pratik veya düello). */
  function ucusuBaslat(v, opts = {}) {
    const p0 = topPoz();
    const mesafe = Math.hypot(kaleX - p0.x, v.zHedef - p0.z);
    const pvpYavas = (rol === 'kaleci') || (duel && duel.tip === 'kalecili');
    const bazSure = pvpYavas
      ? (mod === 'frikik' ? THREE.MathUtils.lerp(1380, 940, v.guc) : THREE.MathUtils.lerp(1050, 740, v.guc))
      : (mod === 'frikik' ? THREE.MathUtils.lerp(1100, 520, v.guc) : THREE.MathUtils.lerp(820, 390, v.guc));
    const sure = opts.sure || Math.max(360, Math.round(bazSure * (mesafe / (mod === 'frikik' ? 21 : 11))));

    let kz = 0, ky = 1.05;
    if (opts.kz !== undefined && opts.ky !== undefined) {
      kz = opts.kz; ky = opts.ky;
    } else if (rol === 'kaleci' && atlayis) {
      kz = atlayis.kz; ky = atlayis.ky;
    } else if (duel && duel.tip === 'kalecili') {
      kz = uzakKaleciZ; ky = 1.05;
    } else if (rol !== 'kaleci') {
      ({ kz, ky } = kaleciTahminEt(v));
    }

    oyunSesi?.('sut');
    if (rol === 'atici' || !duel) skor.sut++;
    skor.siddet = Math.round(v.guc * 100);
    skor.mesaj = rol === 'kaleci'
      ? '🚨 TOP GELİYOR! Tıkla/sürükle veya A·D·W·S ile kurtar!'
      : v.yerden
        ? `⚡ Yerden şut (%${skor.siddet})`
        : Math.abs(v.falso) > 0.38
          ? `↪️ Falsolu şut (%${skor.siddet})`
          : `🚀 Şut çekildi (%${skor.siddet})`;
    izMesh.visible = false;
    kuyrukPts.visible = true;
    bildir();

    ucus = {
      t0: simZaman || performance.now(),
      sure,
      shotId: opts.shotId || ('s_' + Math.random().toString(36).slice(2, 8)),
      p0: { x: p0.x, z: p0.z },
      zHedef: v.zHedef,
      yHedef: v.yHedef,
      falso: v.falso,
      yerden: v.yerden,
      guc: v.guc,
      kz, ky,
      uzaktan: !!opts.uzaktan,
      bekleSonucT0: 0,
      bitti: false,
      barajVurdu: false,
    };
    return ucus;
  }

  /** Tek noktadan kurtarış / gol / direk / aut sonucunu uygular ve efektleri çalar. */
  function sonucUygula({ shotId, sonuc, kz, ky, zHedef, yHedef, falso: fVal, yerden: yrd, mesaj, ts }) {
    if (shotId && shotId === sonIslenenResId) return;
    if (shotId) sonIslenenResId = shotId;
    const simdi = ts || performance.now();
    kuyrukPts.visible = false;
    if (!kaleciInis && (kz !== undefined || ky !== undefined)) {
      const kZ = kz ?? 0, kY = ky ?? 1.05;
      const basZ = rol === 'kaleci' ? kaleciZ : uzakKaleciZ;
      kaleciInis = {
        t0: simZaman || simdi,
        z0: kaleci.position.z,
        y0: kaleci.position.y,
        govY0: kGovde.position.y,
        egim0: kGovde.rotation.x,
        kolL0: kKolL.rotation.z,
        kolR0: kKolR.rotation.z,
        bacakL0: kBacakL.rotation.x,
        bacakR0: kBacakR.rotation.x,
        sgn: Math.sign(kZ - basZ) || 1,
        lat: Math.abs(kZ - basZ),
        kz: kZ,
        ky: kY,
      };
      if (rol === 'kaleci') atlayis = null; // İniş animasyonuna geçerken atlayışı bitir
    }

    const goluTamamla = (golMesaj) => {
      if (!duel) {
        if (rol === 'kaleci') skor.seri = 0;
        else {
          skor.gol++;
          skor.seri++;
          if (skor.seri > skor.enIyi) {
            skor.enIyi = skor.seri;
            try { localStorage.setItem('oa_penalti_rekor', String(skor.enIyi)); } catch (_) {}
          }
        }
      }
      hakemMod = 'gol';
      hakemT0 = performance.now();
      skor.mesaj = golMesaj;
      golSesi?.();
      bildir();
      if (!duel) sifirlaZaman = performance.now() + (rol === 'kaleci' ? 1900 : 1750);
    };

    if (sonuc === 'baraj') {
      skor.seri = 0;
      skor.mesaj = mesaj || '🧱 BARAJDAN DÖNDÜ!';
      oyunSesi?.('sut');
    } else if (sonuc === 'direk') {
      skor.seri = 0;
      skor.mesaj = mesaj || '💥 DİREKTEN DÖNDÜ!';
      oyunSesi?.('direk');
      sekme = { t0: simdi, x0: kaleX + 0.15, z0: zHedef, y0: yHedef, vx: 6.5, vz: (zHedef >= 0 ? 1 : -1) * 3.2 };
    } else if (sonuc === 'aut') {
      skor.seri = 0;
      skor.mesaj = mesaj || '💨 AUT! Bir daha dene';
    } else if (sonuc === 'kurtardi') {
      if (rol === 'kaleci' && !duel) {
        skor.kurtaris++;
        skor.seri++;
      } else {
        skor.seri = 0;
      }
      skor.mesaj = mesaj || '🧤 KALECİ KURTARDI!';
      oyunSesi?.('alkis');
      const kZ = kz ?? kaleci.position.z;
      const yerdenKurt = yrd || yHedef < 0.72;
      const koseKurt = Math.abs(zHedef - kZ) > 0.65;
      const disYon = Math.sign(zHedef - kZ) || (zHedef >= 0 ? 1 : -1);
      if (!duel) yavasModBitis = simdi + 760;
      sekme = {
        t0: simZaman || simdi,
        x0: kaleX + 0.42,
        y0: Math.max(0.18, yHedef),
        z0: zHedef,
        vx: koseKurt ? (yerdenKurt ? 3.8 : 5.4) : 2.5,
        vy: yerdenKurt ? (koseKurt ? 1.55 : 1.15) : 3.15,
        vz: koseKurt ? disYon * (yerdenKurt ? 3.1 : 3.6) : disYon * 1.1,
        spin: disYon * (koseKurt ? 0.36 : 0.22),
      };
    } else if (sonuc === 'parmak') {
      // Kaleci eldivenle müdahale eder, top hız kesip elinden kaçarak ağların içine süzülür!
      oyunSesi?.('sut');
      skor.mesaj = '✋ KALECİ MÜDAHALE ETTİ! Top kaleye doğru…';
      bildir();
      if (!duel) yavasModBitis = simdi + 620;
      const iceriZ = THREE.MathUtils.clamp(zHedef + (Math.sign(zHedef - (kz || 0)) || 1) * 0.38, -3.45, 3.45);
      sekmeGol = {
        t0: simZaman || simdi,
        sure: 580,
        x0: kaleX + 0.20,
        y0: Math.max(0.24, yHedef),
        z0: zHedef,
        x1: kaleX - 1.55,
        y1: Math.max(0.20, yHedef * 0.42),
        z1: iceriZ,
        bitince: () => goluTamamla(mesaj || `🧤❌ KALECİ MÜDAHALE ETTİ AMA TOP İÇERİ GİRDİ! (Seri: ${skor.seri + 1})`),
      };
      return;
    } else {
      const koseGol = mod === 'frikik' && Math.abs(fVal || 0) > 0.38 && yHedef > 1.7;
      const yerdenGol = mod === 'frikik' && yrd;
      goluTamamla(mesaj || (koseGol
        ? `🔥 90'A FALSOLU GOL! (Seri: ${skor.seri + 1})`
        : yerdenGol
          ? `⚡ YERDEN BARAJ ALTI GOL! (Seri: ${skor.seri + 1})`
          : `⚽ GOOOOOL! (Seri: ${skor.seri + 1})`));
      return;
    }
    bildir();
    if (!duel) sifirlaZaman = simdi + (rol === 'kaleci' ? 1900 : 1750);
  }

  /** Atışın matematiksel sonucunu zorluk seviyesine ve şut gücüne göre hesaplar. */
  function atisSonucHesapla(u, kz, ky, insanKaleci = false) {
    const z = zorlukAl();
    const dz = Math.abs(u.zHedef);
    const direk = (dz >= 3.48 && dz <= 3.78 && u.yHedef <= 2.55) || (u.yHedef >= 2.30 && u.yHedef <= 2.58 && dz <= 3.78);
    const aut = dz > 3.66 || u.yHedef > 2.44;
    if (direk) return { sonuc: 'direk', kz, ky };
    if (aut) return { sonuc: 'aut', kz, ky };

    const yerdenTop = u.yerden || u.yHedef < 0.72;
    const bazErisim = insanKaleci
      ? (atlayis ? 1.06 : 0.72)
      : (z.erisim - (mod === 'frikik' ? 0.04 : 0));
    const erisim = bazErisim + (u.guc < 0.48 ? 0.14 : 0);

    // Yerden toplarda kaleci yatayda daha geniş, dikeyde ise yer seviyesine odaklı erişir
    const zOlcek = yerdenTop ? 1.16 : 1.02;
    const yOlcek = yerdenTop ? 0.86 : 0.96;
    const dZ = (u.zHedef - kz) / zOlcek;
    const dY = (u.yHedef - ky) / yOlcek;
    const uzaklik = Math.hypot(dZ, dY);

    // Kaleci müdahale etti ama sert vuruş elinden sekip ağlara mı girdi?
    const eldenKacirma = !insanKaleci
      && uzaklik >= erisim * 0.48
      && uzaklik < erisim
      && u.guc >= 0.72
      && Math.random() < z.gucKirilma * (0.65 + u.guc * 0.5);

    const kurtardi = !eldenKacirma && uzaklik < erisim;
    const disParmak = !kurtardi && (eldenKacirma || (uzaklik < erisim + (insanKaleci ? 0.34 : z.parmakEk) && (insanKaleci || u.guc >= 0.48)));
    const sonuc = kurtardi ? 'kurtardi' : (disParmak ? 'parmak' : 'gol');
    return { sonuc, kz, ky };
  }

  /** Kaleci 3. şahıs modunda belirli koordinata atlayışı başlatır (yalnızca şut gelirken ve ayaktayken). */
  function kaleciAtlaYap(kz, ky, yon = 0) {
    if (!aktif || rol !== 'kaleci' || duel?.bitti || !ucus || atlayis || kaleciInis) return;
    const hZ = THREE.MathUtils.clamp(kz, -3.55, 3.55);
    const hY = THREE.MathUtils.clamp(ky, 0.28, 2.28);
    atlayis = { t0: simZaman || performance.now(), sure: 380, z0: kaleciZ, y0: kaleciY, kz: hZ, ky: hY, yon };
    if (ucus) {
      ucus.kz = hZ;
      ucus.ky = hY;
    }
    bildir();
  }

  /** Kilitli yön + seçilen güçle vuruşu ateşler. */
  function kilitliVur(secilenGuc) {
    if (!aktif || !kilitliYon || ucus || rol !== 'atici' || duel?.bitti) return;
    const ky = kilitliYon;
    kilitliYon = null;
    onGucBar?.(null);
    const guc = THREE.MathUtils.clamp(+secilenGuc || 0.72, 0.15, 1.0);
    const v = { zHedef: ky.zHedef, yHedef: ky.yHedef, falso: ky.falso, yerden: ky.yerden, guc };
    const u = ucusuBaslat(v, {});
    if (duelHooks?.onSut) {
      duelHooks.onSut({
        shotId: u.shotId, fIdx: frikikIdx,
        zHedef: v.zHedef, yHedef: v.yHedef, falso: v.falso, yerden: v.yerden, guc: v.guc, sure: u.sure,
      });
    }
  }

  /** 2. aşama güç barını iptal edip yeniden yön seçimine döner. */
  function gucBarIptal() {
    if (!kilitliYon) return;
    kilitliYon = null;
    onGucBar?.(null);
    skor.siddet = 0;
    skor.mesaj = '1/2 · Yeniden sürükle-bırak ile YÖN ver!';
    izOnizlemeGuncelle(false);
    bildir();
  }

  /** Güç barı üzerinde manuel sürükleme/seçim yapılmasını sağlar. */
  function gucBarManuel(oran, atesEt = false) {
    if (!aktif || !kilitliYon || ucus) return;
    kilitliYon.barManuel = true;
    kilitliYon.guc = THREE.MathUtils.clamp(0.15 + THREE.MathUtils.clamp(+oran || 0, 0, 1) * 0.85, 0.15, 1.0);
    skor.siddet = Math.round(kilitliYon.guc * 100);
    gucBarBildir();
    if (atesEt) kilitliVur(kilitliYon.guc);
  }

  let surukle = null;
  let kaleciSurukle = null;

  cv.addEventListener('pointerdown', e => {
    if (!aktif || duel?.bitti || duel?.kilitli) return;
    ctl.enabled = false;
    if (rol === 'kaleci') {
      if (!ucus || atlayis || kaleciInis) return;
      kaleciSurukle = { x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, moved: false };
      return;
    }
    if (ucus) return;
    if (kilitliYon) {
      // 2. aşamada sahaya tek tıkla güç barındaki değeri kilitleyip şutu çeker
      kilitliVur(kilitliYon.guc);
      return;
    }
    surukle = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
    skor.siddet = 0;
    onSurukle?.(surukle);
  });

  cv.addEventListener('pointermove', e => {
    if (!aktif || duel?.bitti) return;
    if (rol === 'kaleci') {
      if (kaleciSurukle) {
        kaleciSurukle.x = e.clientX;
        kaleciSurukle.y = e.clientY;
        if (Math.hypot(e.clientX - kaleciSurukle.x0, e.clientY - kaleciSurukle.y0) >= 20) {
          kaleciSurukle.moved = true;
          onSurukle?.([{ x: kaleciSurukle.x0, y: kaleciSurukle.y0 }, { x: e.clientX, y: e.clientY }]);
        }
      } else if (!atlayis && !ucus) {
        kaleciZ = THREE.MathUtils.clamp(((e.clientX / innerWidth) * 2 - 1) * 2.4, -2.4, 2.4);
        const simdi = performance.now();
        if (duelHooks?.onKaleciStance && simdi - sonStansGonder > 160) {
          sonStansGonder = simdi;
          duelHooks.onKaleciStance(kaleciZ);
        }
      }
      return;
    }
    if (!surukle || ucus || kilitliYon) return;
    const son = surukle[surukle.length - 1];
    if (Math.hypot(e.clientX - son.x, e.clientY - son.y) >= 4) {
      surukle.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    }
    onSurukle?.(surukle);
    const v = suruklemeHesapla(surukle);
    if (v) {
      sonHedef = { z: v.zHedef, y: v.yHedef, falso: v.falso, yerden: v.yerden, guc: 0.72 };
      izOnizlemeGuncelle(true);
    }
  });

  function kaleciPointerBitir(e, iptal = false) {
    if (!kaleciSurukle) return;
    const ks = kaleciSurukle;
    kaleciSurukle = null;
    onSurukle?.(null);
    if (iptal || !aktif || rol !== 'kaleci' || duel?.bitti) return;

    if (ks.moved) {
      const dx = ks.x - ks.x0, dy = ks.y - ks.y0;
      const dxPay = Math.sign(dx) * Math.min(3.55, Math.pow(Math.abs(dx) / 205, 0.95) * 3.55);
      const hZ = THREE.MathUtils.clamp(kaleciZ + dxPay, -3.55, 3.55);
      const hY = THREE.MathUtils.clamp(1.02 + (-dy / Math.min(innerHeight * 0.16, 95)) * 1.25, 0.28, 2.28);
      kaleciAtlaYap(hZ, hY);
      return;
    }

    // Tıklanan ekran noktasını doğrudan 3D kale veya çim düzlemine iz düşür (alt köşeye tık = yere yatış)
    const cx = e?.clientX ?? ks.x, cy = e?.clientY ?? ks.y;
    _ray.setFromCamera(new THREE.Vector2((cx / innerWidth) * 2 - 1, -(cy / innerHeight) * 2 + 1), cam);
    let hZ = kaleciZ, hY = 0.95;
    if (_ray.ray.intersectPlane(_kaleDuzlem, _hedefTmp)) {
      const rawY = _hedefTmp.y + ZEMIN_ALT;
      hZ = THREE.MathUtils.clamp(_hedefTmp.z, -3.55, 3.55);
      hY = rawY <= 0.45 ? 0.34 : THREE.MathUtils.clamp(rawY, 0.28, 2.28);
    } else if (_ray.ray.intersectPlane(_cimDuzlem, _cimTmp)) {
      hZ = THREE.MathUtils.clamp(_cimTmp.z, -3.55, 3.55);
      hY = 0.34;
    } else {
      cam.getWorldDirection(_fwd);
      const dAng = Math.atan2(_ray.ray.direction.z, _ray.ray.direction.x) - Math.atan2(_fwd.z, _fwd.x);
      hZ = THREE.MathUtils.clamp(kaleciZ * 0.3 + Math.tan(dAng) * 5.8, -3.55, 3.55);
      hY = THREE.MathUtils.clamp(0.28 + (1 - cy / innerHeight) * 1.95, 0.28, 2.28);
    }
    kaleciAtlaYap(hZ, hY);
  }

  function surukleBitir(e, iptal = false) {
    if (rol === 'kaleci') { kaleciPointerBitir(e, iptal); return; }
    if (!surukle) return;
    const pts = surukle;
    surukle = null;
    onSurukle?.(null);
    if (iptal || !aktif || ucus || kilitliYon || duel?.bitti) return;

    const v = suruklemeHesapla(pts);
    if (!v) {
      skor.siddet = 0;
      skor.mesaj = '1/2 · Yön vermek için biraz daha uzun sürükleyip bırak!';
      izOnizlemeGuncelle(false);
      bildir();
      return;
    }

    // 1. aşama yön & kavis kilitlendi → şimdi 2. aşama güç barı açılır
    kilitliYon = {
      zHedef: v.zHedef,
      yHedef: v.yHedef,
      falso: v.falso,
      yerden: v.yerden,
      barT0: performance.now(),
      guc: 0.15,
      barManuel: false,
    };
    sonHedef = { z: v.zHedef, y: v.yHedef, falso: v.falso, yerden: v.yerden, guc: 0.72 };
    skor.siddet = 15;
    skor.mesaj = '2/2 · Güç barından ŞİDDET seç: tıkla / Boşluk = Vur!';
    izOnizlemeGuncelle(true);
    gucBarBildir();
    bildir();
  }

  cv.addEventListener('pointerup', e => surukleBitir(e, false));
  cv.addEventListener('pointercancel', e => surukleBitir(e, true));

  addEventListener('keydown', e => {
    if (!aktif || duel?.bitti) return;
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (rol === 'atici' && kilitliYon) {
      if (k === ' ' || k === 'enter') { e.preventDefault(); kilitliVur(kilitliYon.guc); return; }
      if (k === 'escape') { e.preventDefault(); gucBarIptal(); return; }
    }
    if (rol !== 'kaleci') return;
    if (!['a', 'd', 'w', 's', ' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown'].includes(k)) return;
    kTuslar.add(k);
    if (e.repeat) return;
    const tusYon = (k === 'd' || k === 'arrowright') ? 1 : (k === 'a' || k === 'arrowleft') ? -1 : 0;
    if (ucus && !kaleciInis) {
      if (!atlayis) {
        const zYon = (kTuslar.has('d') || kTuslar.has('arrowright')) ? 1 : (kTuslar.has('a') || kTuslar.has('arrowleft')) ? -1 : 0;
        const zY = THREE.MathUtils.clamp(kaleciZ + zYon * 1.15, -3.55, 3.55);
        const yY = (kTuslar.has('w') || kTuslar.has('arrowup')) ? 1.88 : (kTuslar.has('s') || kTuslar.has('arrowdown')) ? 0.36 : 1.04;
        if (zYon !== 0 || yY !== 1.04 || k === ' ') kaleciAtlaYap(zY, yY, zYon);
      } else if (tusYon !== 0) {
        // Çoklu tıklamada aynı yöne ekstra uzanma şiddeti ekle
        atlayis.kz = THREE.MathUtils.clamp(atlayis.kz + tusYon * 0.85, -3.55, 3.55);
        atlayis.yon = tusYon;
        ucus.kz = atlayis.kz;
      } else if (k === 's' || k === 'arrowdown') {
        atlayis.ky = 0.36;
        ucus.ky = 0.36;
      } else if (k === 'w' || k === 'arrowup') {
        atlayis.ky = 1.88;
        ucus.ky = 1.88;
      }
    }
  });
  addEventListener('keyup', e => kTuslar.delete(e.key.toLowerCase()));
  addEventListener('blur', () => kTuslar.clear());

  function duelDisSutOyna(aksiyon) {
    if (!aktif || !duel || !aksiyon) return;
    if (ucus && ucus.shotId === aksiyon.shotId) return;
    ucusuBaslat({
      zHedef: aksiyon.zHedef, yHedef: aksiyon.yHedef,
      falso: aksiyon.falso, yerden: aksiyon.yerden, guc: aksiyon.guc,
    }, { shotId: aksiyon.shotId, sure: aksiyon.sure, uzaktan: true });
  }

  function duelSonucUygula(sonRes) {
    if (!aktif || !sonRes) return;
    if (sonRes.id && sonRes.id === sonIslenenResId) return;
    const hedef = ucus || { zHedef: 0, yHedef: 1.2, falso: 0, yerden: false };
    ucus = null;
    sonucUygula({
      shotId: sonRes.id,
      sonuc: sonRes.sonuc,
      kz: sonRes.kz,
      ky: sonRes.ky,
      zHedef: sonRes.zHedef ?? hedef.zHedef,
      yHedef: sonRes.yHedef ?? hedef.yHedef,
      falso: sonRes.falso ?? hedef.falso,
      yerden: sonRes.yerden ?? hedef.yerden,
      mesaj: sonRes.mesaj,
    });
  }

  /** Eklemli kaleci hazır duruşu ve vuruş anı tam uzanma atlayışı (topa dk=1'de tepe noktada ulaşır). */
  function kaleciPozUygula(ts, startZ, targetZ, targetY, dk) {
    const dZ = targetZ - startZ;
    const lat = Math.abs(dZ);
    const sgn = Math.sign(dZ) || 1;
    if (dk <= 0) {
      const nefes = Math.sin(ts * 0.006);
      kGovde.position.set(0, 0.70 + Math.abs(nefes) * 0.035, 0);
      kGovde.rotation.set(0, 0, -0.14);
      kKafa.rotation.set(0, 0, 0.08);
      kKolL.rotation.set(-0.28, 0, 0.95 + nefes * 0.08);
      kKolR.rotation.set(0.28, 0, 0.95 - nefes * 0.08);
      kBacakL.rotation.set(0.08, 0, -0.12);
      kBacakR.rotation.set(-0.08, 0, 0.12);
      return;
    }

    const p = 1 - Math.pow(1 - Math.min(1, dk), 2);
    const havaYuk = Math.sin(p * Math.PI * 0.5); // dk=1.0 iken tam zirvede topu yakalar

    if (lat > 0.56 && targetY < 0.82) {
      // Yerden köşeye kayarak kurtarış: çim üstünde neredeyse yatay kayma, alt el topu süpürür, üst diz bükülü
      const maxEgim = THREE.MathUtils.clamp(lat * 0.56, 1.08, 1.46);
      const govOfs = Math.min(0.92, lat * 0.42) * sgn;
      kaleci.position.z = THREE.MathUtils.lerp(startZ, targetZ - govOfs, p);
      kaleci.position.y = 0.04;
      kGovde.position.set(0, THREE.MathUtils.lerp(0.70, 0.27, p), 0);
      kGovde.rotation.set(sgn * maxEgim * p, sgn * 0.16 * p, -0.16);
      kKafa.rotation.set(-sgn * 0.42 * p, 0, 0.12 * p);

      // Alt kol yere paralel süpürme, üst kol göğüs önünde denge; arka bacak düz, ön diz bükülü
      const supurKol = THREE.MathUtils.lerp(0.95, 2.74, p);
      const dengeKol = THREE.MathUtils.lerp(0.95, 1.42, p);
      const sagAlt = sgn > 0;
      kKolR.rotation.set(THREE.MathUtils.lerp(0.28, 0.22, p), 0, sagAlt ? supurKol : dengeKol);
      kKolL.rotation.set(THREE.MathUtils.lerp(-0.28, -0.22, p), 0, sagAlt ? dengeKol : supurKol);
      kBacakL.rotation.set((sagAlt ? 0.14 : -0.62) * p, 0, -0.18 * p);
      kBacakR.rotation.set((sagAlt ? 0.62 : -0.14) * p, 0, 0.18 * p);
    } else if (lat > 0.62) {
      // Köşeye havadan yatay kaleci uçuşu: gövde yatay yaylanır, üst kol eldiveni tam hedef koordinata yetişir
      const maxEgim = THREE.MathUtils.clamp(lat * 0.52, 0.88, 1.38);
      const govOfs = Math.min(0.95, lat * 0.44) * sgn;
      const hedefY = THREE.MathUtils.clamp(targetY - 0.66, 0.16, 1.05);
      kaleci.position.z = THREE.MathUtils.lerp(startZ, targetZ - govOfs, p);
      kaleci.position.y = THREE.MathUtils.lerp(0.04, hedefY, havaYuk);
      kGovde.position.set(0, THREE.MathUtils.lerp(0.70, 0.62, p), 0);
      kGovde.rotation.set(sgn * maxEgim * p, sgn * 0.10 * p, -0.10 - 0.14 * Math.sin(p * Math.PI));
      kKafa.rotation.set(-sgn * 0.36 * p, 0, 0.10 * p);

      // Üst kol tam baş üstünden topa uzanır, alt kol denge için hafif göğüs önünde kalır
      const ustKol = THREE.MathUtils.lerp(0.95, 2.98, p);
      const altKol = THREE.MathUtils.lerp(0.95, 2.38, p);
      const sagUst = sgn > 0;
      kKolR.rotation.set(THREE.MathUtils.lerp(0.28, 0.08, p), 0, sagUst ? ustKol : altKol);
      kKolL.rotation.set(THREE.MathUtils.lerp(-0.28, -0.08, p), 0, sagUst ? altKol : ustKol);
      kBacakL.rotation.set(0.32 * sgn * p, 0, -0.22 * p);
      kBacakR.rotation.set(-0.36 * sgn * p, 0, 0.24 * p);
    } else if (targetY > 1.52) {
      // Üst ortaya sıçrama ve iki elle yumruk/çelme
      kaleci.position.z = THREE.MathUtils.lerp(startZ, targetZ, p);
      kaleci.position.y = THREE.MathUtils.lerp(0.04, THREE.MathUtils.clamp(targetY - 1.12, 0.14, 0.78), havaYuk);
      kGovde.position.set(0, 0.72, 0);
      kGovde.rotation.set(dZ * 0.25 * p, 0, -0.06);
      kKafa.rotation.set(0, 0, 0.14 * p);
      const yukKol = THREE.MathUtils.lerp(0.95, 2.92, p);
      kKolL.rotation.set(THREE.MathUtils.lerp(-0.28, -0.14, p), 0, yukKol);
      kKolR.rotation.set(THREE.MathUtils.lerp(0.28, 0.14, p), 0, yukKol);
      kBacakL.rotation.set(0.08, 0, -0.10);
      kBacakR.rotation.set(-0.08, 0, 0.10);
    } else if (targetY < 0.82) {
      // Yerden/alçak ortaya tek diz & kucaklama kapanışı (ayak arası kapatır)
      kaleci.position.z = THREE.MathUtils.lerp(startZ, targetZ, p);
      kaleci.position.y = 0.04;
      kGovde.position.set(0, THREE.MathUtils.lerp(0.70, 0.30, p), 0);
      kGovde.rotation.set(dZ * 0.32 * p, 0, -0.34 * p);
      kKafa.rotation.set(0, 0, -0.12 * p);
      const kucakKol = THREE.MathUtils.lerp(0.95, 0.44, p);
      kKolL.rotation.set(THREE.MathUtils.lerp(-0.28, 0.38, p), 0, kucakKol);
      kKolR.rotation.set(THREE.MathUtils.lerp(0.28, -0.38, p), 0, kucakKol);
      kBacakL.rotation.set(-0.48 * p, 0, -0.18);
      kBacakR.rotation.set(0.48 * p, 0, 0.18);
    } else {
      // Orta seviye refleks kapanma (göğüs hizası eldiven blok)
      kaleci.position.z = THREE.MathUtils.lerp(startZ, targetZ, p);
      kaleci.position.y = 0.04;
      kGovde.position.set(0, THREE.MathUtils.lerp(0.70, 0.50, p), 0);
      kGovde.rotation.set(dZ * 0.35 * p, 0, -0.18);
      kKafa.rotation.set(0, 0, 0);
      const kolRef = THREE.MathUtils.lerp(0.95, 1.75, p);
      kKolL.rotation.set(-0.20, 0, kolRef);
      kKolR.rotation.set(0.20, 0, kolRef);
      kBacakL.rotation.set(0.32 * p, 0, -0.16);
      kBacakR.rotation.set(-0.32 * p, 0, 0.16);
    }
  }

  function adim(ts) {
    // Hafif ağır çekim zaman saati (kurtarış/uçuş anlarında akışı yumuşatır)
    if (!sonGercekTs) { sonGercekTs = ts; simZaman = ts; }
    const hamDt = Math.min(50, Math.max(0, ts - sonGercekTs));
    sonGercekTs = ts;
    const ucusSon = !duel && ucus && (atlayis || (simZaman - ucus.t0) / ucus.sure > 0.52);
    const simHiz = (!duel && (ts < yavasModBitis || ucusSon)) ? 0.54 : 1.0;
    simZaman += hamDt * simHiz;
    const simTs = simZaman;

    // Hakem animasyonu (+X ön yönüne göre Z ekseninde kol hareketi)
    if (hakemMod === 'gol') {
      const dt = (ts - hakemT0) / 1000;
      hakemKolL.rotation.z = 2.65;
      hakemKolR.rotation.z = 2.65;
      hakem.position.y = 0.04 + Math.abs(Math.sin(dt * 8)) * 0.14;
    } else if (hakemMod === 'duduk') {
      const dt = (ts - hakemT0) / 1000;
      hakemKolR.rotation.z = dt < 0.7 ? 2.25 : 0.12;
      hakemKolL.rotation.z = 0.08;
      hakem.position.y = 0.04;
      if (dt >= 0.8) hakemMod = 'bekle';
    } else {
      hakemKolL.rotation.z = 0.08 + Math.sin(ts * 0.002) * 0.08;
      hakemKolR.rotation.z = 0.08 - Math.sin(ts * 0.002) * 0.08;
      hakem.position.y = 0.04;
    }

    if (!aktif) return;

    // 2. aşama güç barı salınımı (yön kilitlendikten sonra)
    if (rol === 'atici' && kilitliYon && !ucus && !duel?.bitti) {
      if (!kilitliYon.barManuel) {
        const p = ((ts - kilitliYon.barT0) / 820) % 2;
        const u = p <= 1 ? p : 2 - p;
        kilitliYon.guc = 0.15 + u * 0.85;
      }
      skor.siddet = Math.round(kilitliYon.guc * 100);
      gucBarBildir();
    }

    // 3. şahıs Kaleci modunda: kaleci modeli + kamera takibi
    if (rol === 'kaleci') {
      if (!atlayis && !duel?.bitti) {
        const yon = ((kTuslar.has('d') || kTuslar.has('arrowright')) ? 1 : 0) - ((kTuslar.has('a') || kTuslar.has('arrowleft')) ? 1 : 0);
        if (yon) {
          kaleciZ = THREE.MathUtils.clamp(kaleciZ + yon * 0.10, -2.7, 2.7);
          if (duelHooks?.onKaleciStance && ts - sonStansGonder > 160) {
            sonStansGonder = ts;
            duelHooks.onKaleciStance(kaleciZ);
          }
        }
      }
      let hZ = kaleciZ, hY = 1.05;
      if (atlayis) {
        const dt = THREE.MathUtils.clamp((simTs - atlayis.t0) / (atlayis.sure || 380), 0, 1);
        // Basılı tutulan yöne göre atlayış şiddetini uzat (az basıldıysa kısa, çok basıldıysa uzun uçuş)
        const tutYon = (kTuslar.has('d') || kTuslar.has('arrowright')) ? 1 : (kTuslar.has('a') || kTuslar.has('arrowleft')) ? -1 : 0;
        if (tutYon !== 0 && dt < 0.72) {
          atlayis.kz = THREE.MathUtils.clamp(atlayis.kz + tutYon * 0.11, -3.55, 3.55);
          if (ucus) ucus.kz = atlayis.kz;
        }
        const e = 1 - Math.pow(1 - dt, 2);
        hZ = THREE.MathUtils.lerp(atlayis.z0, atlayis.kz, e);
        hY = THREE.MathUtils.lerp(atlayis.y0, atlayis.ky, e);
      }
      kaleciZ = THREE.MathUtils.lerp(kaleciZ, hZ, 0.28);
      kaleciY = THREE.MathUtils.lerp(kaleciY, hY, 0.28);

      // Kaleci 3D modelini oyuncunun kontrolüne göre hareket ettir (iniş animasyonu aktifken ezme)
      if (!kaleciInis) {
        kaleci.position.set(kaleX + 0.4, 0.04, kaleciZ);
        if (atlayis) {
          const dk = THREE.MathUtils.clamp((simTs - atlayis.t0) / (atlayis.sure || 380), 0, 1);
          kaleciPozUygula(ts, atlayis.z0, atlayis.kz, atlayis.ky, dk);
          // Erken uçuş tamamlandıysa havada asılı kalmaz, doğal yerçekimiyle çime düşer
          if (dk >= 1) {
            kaleciInis = {
              t0: simTs,
              z0: kaleci.position.z,
              y0: kaleci.position.y,
              govY0: kGovde.position.y,
              egim0: kGovde.rotation.x,
              kolL0: kKolL.rotation.z,
              kolR0: kKolR.rotation.z,
              bacakL0: kBacakL.rotation.x,
              bacakR0: kBacakR.rotation.x,
              sgn: Math.sign(atlayis.kz - atlayis.z0) || 1,
              lat: Math.abs(atlayis.kz - atlayis.z0),
              kz: atlayis.kz,
              ky: atlayis.ky,
            };
            atlayis = null;
          }
        } else {
          // Hazır bekleme pozu (nefes animasyonlu)
          kaleciPozUygula(ts, kaleciZ, kaleciZ, 1.0, 0);
        }
      }

      // Eldivenleri gizli tut (3. şahıs)
      eldivenGrup.visible = false;

      // 3. şahıs kamerayı üst direk üzerinden kale çizgisi görünür şekilde takip et
      if (kamHazir && !duel?.bitti) {
        const p0 = topPoz();
        const camZ = THREE.MathUtils.lerp(cam.position.z, kaleciZ * 0.42 + 0.52, 0.12);
        const camY = THREE.MathUtils.lerp(cam.position.y, (kaleciY > 1.3 ? 4.35 : 4.10) - ZEMIN_ALT, 0.10);
        cam.position.set(kaleX - 6.1, camY, camZ);
        ctl.target.set(p0.x, -0.35 - ZEMIN_ALT, p0.z * 0.35);
        cam.lookAt(ctl.target);
      }
    } else if (duel && !ucus && !kaleciInis && !duel.bitti) {
      kaleci.position.z = THREE.MathUtils.lerp(kaleci.position.z, uzakKaleciZ, 0.14);
      kaleciPozUygula(ts, kaleci.position.z, kaleci.position.z, 1.0, 0);
    } else if (rol !== 'kaleci' && !ucus && !kaleciInis) {
      kaleciPozUygula(ts, kaleci.position.z, kaleci.position.z, 1.0, 0);
    }

    // Solo Kaleci Pratiği: AI otomatik şut çeker
    if (pratik && rol === 'kaleci' && !ucus && !sifirlaZaman && aiSutZaman && ts >= aiSutZaman) {
      aiSutZaman = 0;
      const guc = 0.45 + Math.random() * 0.48;
      const zHedef = (Math.random() - 0.5) * 6.2;
      const yr = mod === 'frikik' ? Math.random() < 0.22 : Math.random() < 0.35;
      const yHedef = yr ? 0.28 : (0.55 + Math.random() * 1.65);
      const fl = mod === 'frikik' ? (Math.random() - 0.5) * 1.5 : (Math.random() - 0.5) * 0.7;
      ucusuBaslat({ zHedef, yHedef, falso: fl, yerden: yr, guc }, {});
    }

    if (ucus) {
      const k = Math.min(1, (simTs - ucus.t0) / ucus.sure);
      const ease = 1 - Math.pow(1 - k, 1.25);
      const pt = noktaHesapla(ease, ucus.p0, ucus.zHedef, ucus.yHedef, ucus.falso, ucus.yerden, ucus.guc);
      top.position.set(pt.x, pt.y, pt.z);
      top.rotation.z += 0.30;
      top.rotation.y += ucus.falso * 0.52 + 0.16;
      golge.position.set(pt.x, 0.055, pt.z);

      for (let i = 0; i < KUYRUK_N; i++) {
        const ke = Math.max(0, ease - (i / KUYRUK_N) * 0.22);
        const qp = noktaHesapla(ke, ucus.p0, ucus.zHedef, ucus.yHedef, ucus.falso, ucus.yerden, ucus.guc);
        kuyrukPos[i * 3] = qp.x;
        kuyrukPos[i * 3 + 1] = qp.y;
        kuyrukPos[i * 3 + 2] = qp.z;
      }
      kuyrukGeo.attributes.position.needsUpdate = true;

      // Frikik baraj zıplaması ve çarpma
      if (mod === 'frikik') {
        const jf = THREE.MathUtils.clamp((k - 0.10) / 0.56, 0, 1);
        const barajJumpY = Math.sin(jf * Math.PI) * 0.56;
        for (const b of barajOyunculari) {
          b.g.position.y = 0.04 + barajJumpY;
          if (!ucus.barajVurdu && pt.y >= barajJumpY + 0.22 && pt.y <= barajJumpY + 1.92) {
            if (Math.hypot(pt.x - b.x, pt.z - b.z) < 0.42) {
              ucus.barajVurdu = true;
              const sid = ucus.shotId;
              const uK = ucus;
              sekme = { t0: ts, x0: pt.x + 0.4, z0: pt.z, y0: pt.y, vx: 5.8, vz: (Math.random() - 0.5) * 5.0 };
              ucus = null;
              if (duelHooks?.onSonuc && ((duel.tip !== 'kalecili' && rol === 'atici') || (duel.tip === 'kalecili' && rol === 'kaleci'))) {
                duelHooks.onSonuc({ shotId: sid, sonuc: 'baraj', kz: kaleciZ, ky: kaleciY, zHedef: uK.zHedef, yHedef: uK.yHedef, falso: uK.falso, yerden: uK.yerden });
              } else if (!duel) {
                sonucUygula({ shotId: sid, sonuc: 'baraj', zHedef: uK.zHedef, yHedef: uK.yHedef, ts });
              }
              return;
            }
          }
        }
      }

      // 3D Kaleci atlayışı (AI zorluk gecikmesine veya rakibin hamlesine göre)
      if (rol !== 'kaleci') {
        const z = zorlukAl();
        const gecikme = (mod === 'frikik' ? 0.14 : 0.04) + (duel?.tip === 'kalecili' ? 0.02 : z.gecikmeEk);
        const dk = THREE.MathUtils.clamp((k - gecikme) / Math.max(0.15, 1 - gecikme), 0, 1);
        kaleciPozUygula(ts, uzakKaleciZ, ucus.kz, ucus.ky, dk);
      }

      if (k >= 1 && !ucus.bitti) {
        if (duel && duel.tip === 'kalecili' && rol === 'atici') {
          // PvP düelloda: aut/direk hemen çözülür, kaleye giden top rakibin kurtarış sonucunu max 3.2sn bekler
          const dTest = atisSonucHesapla(ucus, uzakKaleciZ, 1.05, true);
          if (dTest.sonuc === 'aut' || dTest.sonuc === 'direk') {
            ucus.bitti = true;
            const uK = ucus; ucus = null;
            sonucUygula({ shotId: uK.shotId, sonuc: dTest.sonuc, kz: uzakKaleciZ, ky: 1.05, zHedef: uK.zHedef, yHedef: uK.yHedef, ts });
            duelHooks?.onSonuc?.({ shotId: uK.shotId, sonuc: dTest.sonuc, kz: uzakKaleciZ, ky: 1.05, zHedef: uK.zHedef, yHedef: uK.yHedef });
            return;
          }
          if (!ucus.bekleSonucT0) {
            ucus.bekleSonucT0 = ts;
            skor.mesaj = '⏳ Kalecinin hamlesi doğrulanıyor…';
            bildir();
          } else if (ts - ucus.bekleSonucT0 > 3200) {
            ucus.bitti = true;
            const uK = ucus; ucus = null;
            duelHooks?.onSonuc?.({ shotId: uK.shotId, sonuc: dTest.sonuc, kz: uzakKaleciZ, ky: 1.05, zHedef: uK.zHedef, yHedef: uK.yHedef, falso: uK.falso, yerden: uK.yerden });
          }
          return;
        }

        ucus.bitti = true;
        const uK = ucus;
        ucus = null;
        let sonZ = uK.kz, sonY = uK.ky;
        if (rol === 'kaleci') {
          if (atlayis) {
            const dk = THREE.MathUtils.clamp((simTs - atlayis.t0) / (atlayis.sure || 380), 0, 1);
            const p = 1 - Math.pow(1 - dk, 2);
            sonZ = THREE.MathUtils.lerp(atlayis.z0, atlayis.kz, p);
            sonY = THREE.MathUtils.lerp(atlayis.y0, atlayis.ky, p);
          } else if (kaleciInis) {
            // Erken atlayıp yere düştüyse artık yer seviyesindedir
            sonZ = kaleci.position.z;
            sonY = 0.36;
          } else {
            sonZ = kaleciZ;
            sonY = kaleciY;
          }
        }
        const res = atisSonucHesapla(uK, sonZ, sonY, rol === 'kaleci');

        if (duel && duelHooks?.onSonuc) {
          duelHooks.onSonuc({
            shotId: uK.shotId, sonuc: res.sonuc, kz: res.kz, ky: res.ky,
            zHedef: uK.zHedef, yHedef: uK.yHedef, falso: uK.falso, yerden: uK.yerden,
          });
        }
        sonucUygula({
          shotId: uK.shotId, sonuc: res.sonuc, kz: res.kz, ky: res.ky,
          zHedef: uK.zHedef, yHedef: uK.yHedef, falso: uK.falso, yerden: uK.yerden, ts,
        });
      }
    }
    if (sekme) {
      const dt = Math.min(1.25, (simTs - sekme.t0) / 1000);
      const g = 11.8;
      const vy0 = sekme.vy ?? 2.6;
      let sy = sekme.y0 + vy0 * dt - 0.5 * g * dt * dt;
      if (sy < 0.16) {
        // Çime çarptıktan sonra doğal sekme
        const tCarp = (vy0 + Math.sqrt(Math.max(0, vy0 * vy0 + 2 * g * (sekme.y0 - 0.16)))) / g;
        const dt2 = Math.max(0, dt - tCarp);
        const vyCarp = Math.abs(vy0 - g * tCarp) * 0.46;
        sy = Math.max(0.16, 0.16 + vyCarp * dt2 - 0.5 * g * dt2 * dt2);
      }
      const surt = 1 - Math.min(0.35, dt * 0.25);
      top.position.set(sekme.x0 + sekme.vx * dt * surt, sy, sekme.z0 + sekme.vz * dt * surt);
      top.rotation.z -= 0.24;
      top.rotation.y += sekme.spin ?? 0.22;
      golge.position.set(top.position.x, 0.055, top.position.z);
    }
    if (sekmeGol) {
      const p = THREE.MathUtils.clamp((simTs - sekmeGol.t0) / sekmeGol.sure, 0, 1);
      const sg = sekmeGol;
      const sx = THREE.MathUtils.lerp(sg.x0, sg.x1, p);
      const sy = THREE.MathUtils.lerp(sg.y0, sg.y1, p) + Math.sin(p * Math.PI) * 0.34;
      const sz = THREE.MathUtils.lerp(sg.z0, sg.z1, p);
      top.position.set(sx, Math.max(0.16, sy), sz);
      top.rotation.z -= 0.42;
      golge.position.set(sx, 0.055, sz);
      if (p >= 1) {
        sekmeGol = null;
        sg.bitince?.();
      }
    }
    if (kaleciInis) {
      const ci = kaleciInis;
      const gt = (simTs - ci.t0) / 1000;
      const yanYat = Math.abs(ci.egim0) > 0.35;
      if (gt < 0.54) {
        // Temas anından yerçekimiyle yatay pozu bozmadan yumuşakça çime iniş ve kısa kayma
        const u = gt / 0.54;
        const dusus = u * u;
        const zKayma = THREE.MathUtils.clamp(ci.z0 + ci.sgn * (yanYat ? 0.38 : 0.06) * Math.sin(u * Math.PI * 0.5), -3.45, 3.45);
        kaleci.position.set(kaleX + 0.4, THREE.MathUtils.lerp(ci.y0, 0.04, dusus), zKayma);
        const yerdeEgim = yanYat ? THREE.MathUtils.lerp(ci.egim0, ci.sgn * Math.min(1.44, Math.abs(ci.egim0) + 0.12), u) : ci.egim0;
        kGovde.position.set(0, THREE.MathUtils.lerp(ci.govY0, yanYat ? 0.24 : 0.48, dusus), 0);
        kGovde.rotation.set(yerdeEgim, ci.sgn * 0.08 * (1 - u), -0.10);
      } else if (gt < 1.40) {
        // Çimden yavaşça doğrulup garda kalkma (ani dikilme yok)
        const up = (gt - 0.54) / 0.86;
        const s = up * up * (3 - 2 * up);
        kaleci.position.y = 0.04;
        const yatEgim = yanYat ? ci.sgn * Math.min(1.44, Math.abs(ci.egim0) + 0.12) : ci.egim0;
        kGovde.position.set(0, THREE.MathUtils.lerp(yanYat ? 0.24 : 0.48, 0.70, s), 0);
        kGovde.rotation.set(THREE.MathUtils.lerp(yatEgim, 0, s), 0, -0.14);
        kKafa.rotation.set(THREE.MathUtils.lerp(-ci.sgn * 0.28, 0, s), 0, THREE.MathUtils.lerp(0.10, 0.08, s));
        kKolL.rotation.set(THREE.MathUtils.lerp(-0.08, -0.28, s), 0, THREE.MathUtils.lerp(ci.kolL0, 0.95, s));
        kKolR.rotation.set(THREE.MathUtils.lerp(0.08, 0.28, s), 0, THREE.MathUtils.lerp(ci.kolR0, 0.95, s));
        kBacakL.rotation.set(THREE.MathUtils.lerp(ci.bacakL0, 0.08, s), 0, THREE.MathUtils.lerp(-0.20, -0.12, s));
        kBacakR.rotation.set(THREE.MathUtils.lerp(ci.bacakR0, -0.08, s), 0, THREE.MathUtils.lerp(0.22, 0.12, s));
      } else {
        if (rol === 'kaleci') kaleciZ = kaleci.position.z;
        kaleciInis = null;
      }
    }
    if (!duel && sifirlaZaman && ts >= sifirlaZaman) {
      hakemMod = 'duduk';
      hakemT0 = ts;
      dudukSesi?.(false);
      topuSifirla();
      skor.siddet = 0;
      if (rol === 'kaleci') {
        aiSutZaman = ts + 2000;
        skor.mesaj = '🧤 Hazır! Sıradaki şut geliyor…';
      } else {
        skor.mesaj = mod === 'frikik' ? '1/2 · Sürükleyip bırakarak YÖN & KAVİS ver!' : '1/2 · Kaleye doğru sürükle-bırak ile YÖN ver!';
      }
      bildir();
    }
  }

  return {
    ac, frikikAc, kaleciAc, kapat, modSec, noktaSec, falsoAyarla, yerdenAyarla, zorlukAyarla, adim,
    duelBaslat, duelBilgiGuncelle, duelDisNoktaSec, duelDisKaleciStance, duelDisSutOyna, duelSonucUygula,
    gucBarVur: () => kilitliYon && kilitliVur(kilitliYon.guc),
    gucBarIptal,
    gucBarManuel,
    get aktif() { return aktif; },
    get durum() { return durumObj(); },
  };
}
