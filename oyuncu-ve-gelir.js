// 12. Adam — Story kartı indirici, sırt numaralı/özel forma dokuları, taraftar arama, maç rozeti ve ek yönetim paneli

/** İsteğe bağlı sırt numarası, isim ve siyah-altın/retro stilleriyle detaylı forma dokuları üretir. */
export function formaYuzeyleriYap(THREE, { stil, num, arkaYazi, armaImg }) {
  const W = 128, H = 160;
  const cOn = document.createElement('canvas'); cOn.width = W; cOn.height = H;
  const xOn = cOn.getContext('2d');
  const cArka = document.createElement('canvas'); cArka.width = W; cArka.height = H;
  const xArka = cArka.getContext('2d');

  const renkTab = {
    siyah: ['#151517', '#f2f2ef'],
    beyaz: ['#f2f2ef', '#151517'],
    kirmizi: ['#c8102e', '#ffffff'],
    gri: ['#4a4d52', '#ffffff'],
    lacivert: ['#1b2440', '#ffffff'],
    armali: ['#151517', '#f2f2ef'],
    armalib: ['#f2f2ef', '#151517'],
    kollu: ['#f2f2ef', '#151517'],
    altin: ['#141416', '#e5b94c'],
    retro: ['#ece6d6', '#17171a'],
  };

  function tabanCiz(x) {
    if (stil === 'cubuk') {
      for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f2ef' : '#151517'; x.fillRect(i * (W / 8), 0, W / 8, H); }
      return '#e30a17';
    }
    if (stil === 'kalin') {
      for (let i = 0; i < 3; i++) { x.fillStyle = i % 2 ? '#151517' : '#f2f2ef'; x.fillRect(i * (W / 3), 0, W / 3 + 1, H); }
      return '#e30a17';
    }
    if (stil === 'ikiye') {
      x.fillStyle = '#151517'; x.fillRect(0, 0, W / 2, H);
      x.fillStyle = '#f2f2ef'; x.fillRect(W / 2, 0, W / 2, H);
      return '#e30a17';
    }
    const [zemin, serit] = renkTab[stil] || ['#151517', '#f2f2ef'];
    x.fillStyle = zemin;
    x.fillRect(0, 0, W, H);
    if (stil === 'altin') {
      x.fillStyle = '#e5b94c';
      x.fillRect(0, 0, W, 11);
      x.fillRect(0, H - 10, W, 10);
      x.fillRect(0, 50, W, 8);
    } else if (stil === 'retro') {
      x.fillStyle = '#17171a';
      x.fillRect(0, 0, W, 12);
      x.fillRect(W * 0.44, 0, W * 0.12, H);
    } else {
      x.fillStyle = serit;
      x.fillRect(0, 0, W, 10);
    }
    return stil === 'altin' ? '#f5cf6b' : stil === 'retro' ? '#d41122' : serit;
  }

  tabanCiz(xOn);
  if (armaImg && armaImg.complete && armaImg.naturalWidth) {
    xOn.drawImage(armaImg, 72, 26, 34, 56);
  }
  const numRenk = tabanCiz(xArka);
  const no = String(num || '').replace(/\D/g, '').slice(0, 2);
  const isim = String(arkaYazi || '').trim().slice(0, 12).toUpperCase();

  if (isim || no) {
    xArka.textAlign = 'center';
    xArka.textBaseline = 'middle';
    if (stil === 'cubuk' || stil === 'kalin' || stil === 'ikiye' || stil === 'retro') {
      xArka.fillStyle = stil === 'retro' ? 'rgba(236,230,214,0.88)' : 'rgba(18,18,22,0.78)';
      xArka.fillRect(18, 22, W - 36, H - 44);
    }
    if (isim) {
      xArka.fillStyle = numRenk;
      let f = 20;
      do { xArka.font = `900 ${f}px system-ui,Arial`; } while (xArka.measureText(isim).width > W - 26 && (f -= 2) > 9);
      xArka.fillText(isim, W / 2, 34);
    }
    if (no) {
      xArka.fillStyle = numRenk;
      xArka.font = '900 72px system-ui,Arial';
      xArka.fillText(no, W / 2, isim ? 96 : 82);
    }
    xArka.textAlign = 'left';
  }

  const onT = new THREE.CanvasTexture(cOn); onT.colorSpace = THREE.SRGBColorSpace;
  const arkaT = new THREE.CanvasTexture(cArka); arkaT.colorSpace = THREE.SRGBColorSpace;
  return { onT, arkaT };
}

function rRect(g, x, y, w, h, r) {
  if (typeof g.roundRect === 'function') { g.beginPath(); g.roundRect(x, y, w, h, r); return; }
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
  g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
  g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
}

/** Aktif 3D sahneden 1080x1920 dikey Instagram Story kartı PNG indirir. */
export function storyKartiIndir({ canvas, mac, koltukBilgi, benAd, armaSrc, onBildir }) {
  try {
    const W = 1080, H = 1920;
    const out = document.createElement('canvas');
    out.width = W; out.height = H;
    const g = out.getContext('2d');

    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, '#09090b');
    gr.addColorStop(0.5, '#13141a');
    gr.addColorStop(1, '#08080a');
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);

    g.fillStyle = '#e30a17';
    g.fillRect(0, 0, W, 18);
    g.fillRect(0, H - 18, W, 18);

    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.font = '900 54px system-ui,Arial';
    g.fillText('12. ADAM', W / 2, 118);
    g.fillStyle = '#a1a1aa';
    g.font = '700 26px system-ui,Arial';
    g.fillText('BEŞİKTAŞ STADYUMU · SANAL TRİBÜN', W / 2, 168);

    const fx = 54, fy = 220, fw = W - 108, fh = 1140;
    g.save();
    rRect(g, fx, fy, fw, fh, 34);
    g.clip();
    const sw = canvas.width || 1, sh = canvas.height || 1;
    const olcek = Math.max(fw / sw, fh / sh);
    const dw = sw * olcek, dh = sh * olcek;
    g.drawImage(canvas, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
    const vg = g.createLinearGradient(0, fy + fh - 260, 0, fy + fh);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(9,9,11,0.88)');
    g.fillStyle = vg;
    g.fillRect(fx, fy, fw, fh);
    g.restore();

    g.strokeStyle = '#2d2f36';
    g.lineWidth = 4;
    rRect(g, fx, fy, fw, fh, 34);
    g.stroke();

    if (mac?.canli) {
      g.fillStyle = '#e30a17';
      rRect(g, W / 2 - 260, fy + 26, 520, 62, 18);
      g.fill();
      g.fillStyle = '#ffffff';
      g.font = '900 28px system-ui,Arial';
      g.fillText(`● CANLI: BJK ${mac.bjkSkor ?? 0} - ${mac.rakipSkor ?? 0} ${(mac.rakip || '').toUpperCase()}`, W / 2, fy + 66);
    }

    g.fillStyle = '#181920';
    rRect(g, 54, 1410, W - 108, 340, 30);
    g.fill();
    g.strokeStyle = '#e30a17';
    g.lineWidth = 3;
    g.stroke();

    g.fillStyle = '#ffffff';
    g.font = '900 48px system-ui,Arial';
    g.fillText(benAd || '12. ADAM TARAFTARI', W / 2, 1495);

    if (koltukBilgi) {
      g.fillStyle = '#d4d4d8';
      g.font = '800 32px system-ui,Arial';
      g.fillText(`${koltukBilgi.tribun} Tribünü · ${koltukBilgi.kat} Kat`, W / 2, 1565);

      g.fillStyle = '#f5f5f2';
      rRect(g, 120, 1605, W - 240, 102, 20);
      g.fill();
      g.fillStyle = '#09090b';
      g.font = '900 38px system-ui,Arial';
      g.fillText(`BLOK ${koltukBilgi.blok} · SIRA ${koltukBilgi.sira} · KOLTUK ${koltukBilgi.no}`, W / 2, 1670);
    } else {
      g.fillStyle = '#d4d4d8';
      g.font = '800 32px system-ui,Arial';
      g.fillText('42.684 KOLTUKLU SANAL STADYUM', W / 2, 1595);
    }

    g.fillStyle = '#e5e7eb';
    g.font = '800 30px system-ui,Arial';
    g.fillText('📸 @onikinnciadam   ·   🌐 onikinciadam.net/deneme', W / 2, 1835);

    const finalize = () => {
      out.toBlob(blob => {
        if (!blob) return;
        const a = document.createElement('a');
        const u = URL.createObjectURL(blob);
        a.href = u;
        a.download = `12adam-${Date.now().toString().slice(-6)}.png`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(u), 2000);
        onBildir?.('Hatıra Story kartın indirildi! @onikinnciadam etiketiyle paylaş 📸');
      }, 'image/png');
    };

    if (armaSrc) {
      const im = new Image();
      im.onload = () => {
        g.drawImage(im, 64, 52, 68, 110);
        finalize();
      };
      im.onerror = finalize;
      im.src = armaSrc;
    } else {
      finalize();
    }
  } catch (e) {
    console.warn('story kartı', e);
    onBildir?.('Görsel hazırlanamadı.');
  }
}

/** İsim / blok ile taraftar arayıp yanına uçma, boş koltuğa geçme veya meydan okuma listesini çizer. */
export function taraftarAraDoldur({ listeEl, aramaMetni, koltuk, cevrimici, S, nIndeks, indeksN, benN, benUid, onUcus, onYaninaGec, onMeydanOku }) {
  listeEl.textContent = '';
  const q = String(aramaMetni || '').trim().toLocaleLowerCase('tr');
  const adaylar = [];

  for (const [n, v] of koltuk.entries()) {
    const i = nIndeks(n);
    if (i === undefined) continue;
    const k = S.koltuklar[i];
    const adMatch = (v.a || '').toLocaleLowerCase('tr').includes(q);
    const blokMatch = String(k.blok || '').toLocaleLowerCase('tr').includes(q);
    if (q && !adMatch && !blokMatch) continue;
    const canli = cevrimici.has(v.u);
    adaylar.push({ n, v, k, canli });
  }

  adaylar.sort((a, b) => (b.canli - a.canli) || a.n - b.n);
  const goster = adaylar.slice(0, 30);

  if (!goster.length) {
    const bos = document.createElement('div');
    bos.className = 'bos';
    bos.textContent = 'Eşleşen taraftar bulunamadı.';
    listeEl.appendChild(bos);
    return;
  }

  function yanindaBosBul(hedefK) {
    let enYakin = null, enD = Infinity;
    for (let i = 0; i < S.koltuklar.length; i++) {
      const k = S.koltuklar[i];
      if (k.kat !== hedefK.kat || Math.abs(k.r - hedefK.r) > 2) continue;
      const n = indeksN[i];
      if (!n || koltuk.has(n)) continue;
      const d = (k.x - hedefK.x) ** 2 + (k.z - hedefK.z) ** 2;
      if (d < enD) { enD = d; enYakin = n; }
    }
    return enYakin;
  }

  for (const { n, v, k, canli } of goster) {
    const dl = S.dilim(k.t);
    const row = document.createElement('div');
    row.className = 'oge';

    const bas = document.createElement('div');
    bas.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:6px';
    const sol = document.createElement('b');
    sol.textContent = `${canli ? '🟢 ' : '⚪ '}${v.a}${n === benN ? ' (Sen)' : ''}`;
    const konum = document.createElement('small');
    konum.style.opacity = '0.75';
    konum.textContent = `${dl.ad} · Blok ${k.blok} · Sıra ${k.sira}`;
    bas.append(sol, konum);

    const dug = document.createElement('div');
    dug.className = 'dug';
    const bUc = document.createElement('button');
    bUc.textContent = '✈ Yanına uç';
    bUc.onclick = () => onUcus(nIndeks(n));
    dug.appendChild(bUc);

    if (benN && n !== benN) {
      const bosN = yanindaBosBul(k);
      if (bosN) {
        const bGec = document.createElement('button');
        bGec.textContent = '🪑 Yanına geç';
        bGec.onclick = () => onYaninaGec(bosN);
        dug.appendChild(bGec);
      }
    }
    if (canli && onMeydanOku && v.u && v.u !== benUid) {
      const bDuel = document.createElement('button');
      bDuel.className = 'kirmizi';
      bDuel.textContent = '⚔️ Meydan Oku';
      bDuel.onclick = () => onMeydanOku({ uid: v.u, ad: v.a });
      dug.appendChild(bDuel);
    }
    row.append(bas, dug);
    listeEl.appendChild(row);
  }
}

/** Üst soldaki canlı maç / düello skorbord rozetini günceller. */
export function macRozetGuncelle(el, mac, duello) {
  if (!el) return;
  if (duello?.aktif) {
    el.textContent = duello.bitti
      ? `🏆 ${duello.kazananMetin || (duello.evAd + ' ' + duello.evSkor + ' - ' + duello.misafirSkor + ' ' + duello.misafirAd)}`
      : `⚔️ ${duello.mod === 'frikik' ? 'FRİKİK' : 'PENALTI'} · ${duello.evAd} ${duello.evSkor ?? 0} - ${duello.misafirSkor ?? 0} ${duello.misafirAd} · ${duello.limitMetin || ''}`;
    el.classList.add('ac');
    return;
  }
  if (mac?.canli) {
    el.textContent = `🔴 CANLI · BJK ${mac.bjkSkor ?? 0} - ${mac.rakipSkor ?? 0} ${(mac.rakip || 'Rakip').toUpperCase()}${mac.dk ? ' · ' + mac.dk : ''}`;
    el.classList.add('ac');
    return;
  }
  if (mac?.tarih) {
    const ms = new Date(mac.tarih).getTime() - Date.now();
    if (ms > 0) {
      const sn = Math.floor(ms / 1000);
      const g = Math.floor(sn / 86400), s = Math.floor((sn % 86400) / 3600), d = Math.floor((sn % 3600) / 60), r = sn % 60;
      const pad = n => String(n).padStart(2, '0');
      el.textContent = `⏳ BJK - ${(mac.rakip || 'Rakip').toUpperCase()} · ${g > 0 ? g + 'g ' : ''}${pad(s)}:${pad(d)}:${pad(r)}`;
      el.classList.add('ac');
      return;
    }
  }
  el.classList.remove('ac');
}

/** Yönetici panelindeki tribün şovları, skorbord, VIP loca ve pankart bölümlerini kurar. */
export function yonetimEkKur({ kap, AYAR, S, ayarYaz, serverTimestamp, toast }) {
  const mk = (tag, txt, css) => {
    const e = document.createElement(tag);
    if (txt) e.textContent = txt;
    if (css) e.style.cssText = css;
    return e;
  };
  const inp = (ph, val = '', tip = 'text') => {
    const i = document.createElement('input');
    i.type = tip; i.placeholder = ph; i.value = val;
    return i;
  };

  // --- 1. GOL & DALGA & TİFO ---
  kap.appendChild(mk('h4', 'TRİBÜN ŞOVU · GOL & DALGA & TİFO'));
  const sovSatir = mk('div', '', 'display:flex;gap:6px;margin-bottom:6px');
  const bGol = mk('button', '⚽ GOL ŞOVU BAŞLAT');
  bGol.className = 'kirmizi'; bGol.style.flex = '1';
  bGol.onclick = () => ayarYaz('efekt/gol', serverTimestamp(), 'GOOOOL şovu tüm statta tetiklendi!');
  const bDalga = mk('button', '🌊 Meksika Dalgası');
  bDalga.style.flex = '1';
  bDalga.onclick = () => ayarYaz('efekt/dalga', serverTimestamp(), 'Meksika dalgası tribünleri turluyor!');
  sovSatir.append(bGol, bDalga);
  kap.appendChild(sovSatir);

  const tifoSecim = mk('div', '', 'display:flex;gap:5px;flex-wrap:wrap');
  const TIFOLAR = [['yok', 'Normal'], ['1903', '1903'], ['kartal', 'Kartal'], ['serit', 'Çubuklu'], ['bayrak', 'Bayrak']];
  const tifoButonlar = {};
  for (const [k, ad] of TIFOLAR) {
    const b = mk('button', ad);
    b.style.cssText = 'flex:1;min-width:60px;padding:7px 6px';
    b.onclick = () => ayarYaz('tifo', k, `Koreografi: ${ad}`);
    tifoSecim.appendChild(b);
    tifoButonlar[k] = b;
  }
  kap.appendChild(tifoSecim);

  // --- 2. CANLI SKOR / SONRAKİ MAÇ ---
  kap.appendChild(mk('h4', 'SKORBORD & SONRAKİ MAÇ'));
  const mRakip = inp('Rakip takım (Örn: Fenerbahçe)');
  const mSkorSatir = mk('div', '', 'display:flex;gap:6px');
  const mBjk = inp('BJK', '0', 'number'); const mRak = inp('Rakip', '0', 'number'); const mDk = inp('Dk (67\')');
  for (const x of [mBjk, mRak, mDk]) x.style.cssText = 'flex:1;min-width:0';
  mSkorSatir.append(mBjk, mRak, mDk);
  const mTarih = inp('Sonraki maç ISO (2026-12-06T19:00)');
  const mBtnSat = mk('div', '', 'display:flex;gap:6px;margin-top:6px');
  const bCanli = mk('button', '🔴 Canlı Skor Yayınla'); bCanli.className = 'kirmizi'; bCanli.style.flex = '1';
  const bSayac = mk('button', '⏳ Geri Sayım'); bSayac.style.flex = '1';
  const bMacSil = mk('button', 'Sıfırla');
  bCanli.onclick = () => ayarYaz('mac', { canli: true, rakip: mRakip.value.trim() || 'Rakip', bjkSkor: +mBjk.value || 0, rakipSkor: +mRak.value || 0, dk: mDk.value.trim(), tarih: mTarih.value.trim() }, 'Canlı skor dev ekranda!');
  bSayac.onclick = () => ayarYaz('mac', { canli: false, rakip: mRakip.value.trim() || 'Rakip', tarih: mTarih.value.trim() }, 'Maç geri sayımı dev ekranda!');
  bMacSil.onclick = () => ayarYaz('mac', null, 'Skorbord sıfırlandı.');
  mBtnSat.append(bCanli, bSayac, bMacSil);
  kap.append(mRakip, mSkorSatir, mTarih, mBtnSat);

  // --- 3. VIP LOCA ÖZELLEŞTİRME ---
  kap.appendChild(mk('h4', 'VIP LOCA EKRANLARI'));
  const lSec = document.createElement('select');
  lSec.style.cssText = 'width:100%;padding:9px;border-radius:10px;border:1px solid #444;background:#1d1d20;color:#fff;margin-bottom:5px';
  for (const l of (S.lokalariAl?.() || [])) { const o = mk('option', l.ad); o.value = l.id; lSec.appendChild(o); }
  const lSahip = inp('Loca ekran başlığı');
  const lSlogan = inp('Alt slogan');
  const lRenk = inp('Şerit rengi (#e30a17)', '#e30a17');
  const lKaydet = mk('button', '🥂 Loca Ekranını Güncelle'); lKaydet.style.width = '100%';
  lKaydet.onclick = () => {
    const id = lSec.value || 'loca1';
    ayarYaz('localar/' + id, { id, sahip: lSahip.value.trim() || '12. ADAM LOCA', slogan: lSlogan.value.trim() || 'VIP', renk: lRenk.value.trim() || '#e30a17' }, `${id} güncellendi.`);
  };
  kap.append(lSec, lSahip, lSlogan, lRenk, lKaydet);

  // --- 4. EK TRİBÜN PANKARTI ---
  kap.appendChild(mk('h4', 'EK TRİBÜN PANKARTI EKLE'));
  const pKonum = document.createElement('select');
  pKonum.style.cssText = 'width:100%;padding:9px;border-radius:10px;border:1px solid #444;background:#1d1d20;color:#fff;margin-bottom:5px';
  for (const [v, ad] of [['eskiAcik', 'Eski Açık Önü'], ['yeniAcik', 'Yeni Açık Önü'], ['kapaliSol', 'Kapalı Sol'], ['kapaliSag', 'Kapalı Sağ'], ['numaraliSol', 'Numaralı Sol'], ['numaraliSag', 'Numaralı Sağ']]) {
    const o = mk('option', ad); o.value = v; pKonum.appendChild(o);
  }
  const pBas = inp('Büyük pankart yazısı');
  const pAlt = inp('Alt imza / grup adı');
  const pTema = document.createElement('select');
  pTema.style.cssText = 'width:100%;padding:9px;border-radius:10px;border:1px solid #444;background:#1d1d20;color:#fff;margin-bottom:5px';
  for (const [v, ad] of [['krem', 'Krem Bez'], ['siyah', 'Siyah Bez'], ['kirmizi', 'Kırmızı Bez']]) {
    const o = mk('option', ad); o.value = v; pTema.appendChild(o);
  }
  const pBtnSat = mk('div', '', 'display:flex;gap:6px');
  const pEkle = mk('button', '🏳 Pankart As'); pEkle.style.flex = '1';
  const pSil = mk('button', 'Konumu Temizle');
  pEkle.onclick = () => {
    const b = pBas.value.trim(); if (!b) return toast('Pankart yazısı gir.');
    const liste = (Array.isArray(AYAR.pankartlar) ? AYAR.pankartlar : []).filter(x => x && x.konum !== pKonum.value);
    liste.push({ konum: pKonum.value, baslik: b, alt: pAlt.value.trim(), tema: pTema.value });
    ayarYaz('pankartlar', liste, 'Pankart asıldı!');
  };
  pSil.onclick = () => {
    const liste = (Array.isArray(AYAR.pankartlar) ? AYAR.pankartlar : []).filter(x => x && x.konum !== pKonum.value);
    ayarYaz('pankartlar', liste, 'Konumdaki pankart kaldırıldı.');
  };
  pBtnSat.append(pEkle, pSil);
  kap.append(pKonum, pBas, pAlt, pTema, pBtnSat);

  return {
    yenile() {
      for (const [k, b] of Object.entries(tifoButonlar)) b.classList.toggle('sec', (AYAR.tifo || 'yok') === k);
      if (document.activeElement !== mRakip && AYAR.mac) mRakip.value = AYAR.mac.rakip || '';
    },
  };
}
