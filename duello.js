// 12. Adam — Aktif oyuncular arası Penaltı / Frikik Düellosu (meydan okuma, limitler, sırayla şut & kalecilik)

/** Kurallara göre kazananı belirler; maç sürüyorsa null döner. */
export function duelloKazananiBul(ev, misafir, limitTur, limit) {
  const lim = Math.max(1, Math.min(99, +limit || 5));
  const esitSut = (ev.sut || 0) === (misafir.sut || 0);

  if (limitTur === 'gol') {
    if (esitSut) {
      if ((ev.skor >= lim || misafir.skor >= lim) && ev.skor !== misafir.skor) {
        return ev.skor > misafir.skor ? ev : misafir;
      }
      return null;
    }
    if (ev.sut > misafir.sut && ev.skor >= lim && (ev.skor - misafir.skor) > 1) return ev;
    if (misafir.sut > ev.sut && misafir.skor >= lim && (misafir.skor - ev.skor) > 1) return misafir;
    return null;
  }

  // 'atist': Herkes lim kez atar; matematiksel olarak yakalanamazsa erken biter, eşitse altın gole gider
  const evKalan = Math.max(0, lim - (ev.sut || 0));
  const msKalan = Math.max(0, lim - (misafir.sut || 0));
  if (ev.sut >= lim && misafir.sut >= lim && esitSut) {
    if (ev.skor !== misafir.skor) return ev.skor > misafir.skor ? ev : misafir;
    return null;
  }
  if (ev.sut <= lim && misafir.sut <= lim) {
    if (ev.skor > misafir.skor + msKalan) return ev;
    if (misafir.skor > ev.skor + evKalan) return misafir;
  }
  return null;
}

/** Aktif üyeler arası meydan okuma, canlı davet, RTDB + yerel sekme senkronizasyonu kurar. */
export function duelloKur({
  kok, db, ref, onValue, get, set, update, onDisconnect,
  koltuk, cevrimici, benAl, S, toast, ac,
}) {
  const kanalAdi = 'oa_duello_v1';
  const kanal = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(kanalAdi) : null;
  const misafirId = (() => {
    try {
      let id = sessionStorage.getItem('oa_duel_gid');
      if (!id) { id = 'misafir_' + Math.random().toString(36).slice(2, 8); sessionStorage.setItem('oa_duel_gid', id); }
      return id;
    } catch (_) { return 'misafir_' + Math.random().toString(36).slice(2, 8); }
  })();

  const kimlikAl = () => {
    const b = benAl?.();
    if (b && b.uid && b.ad) return { uid: b.uid, ad: b.ad, koltukNo: b.koltukNo || null, uyeMi: true };
    const kisa = misafirId.slice(-4).toUpperCase();
    return { uid: misafirId, ad: `Kartal_${kisa}`, koltukNo: null, uyeMi: false };
  };

  // UI DOM enjeksiyonu (yalnızca güvenli DOM düğümleri)
  kok.insertAdjacentHTML('beforeend', `
    <div class="u-modal" id="uDuelloModal"><div class="u-kutu" style="max-width:410px">
      <h3>⚔️ Penaltı / Frikik Düellosu</h3>
      <p style="margin-bottom:8px">Aktif bir oyuncuya meydan oku; sırayla vurun, kalecilikle 1. şahıs kurtarış yapın!</p>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <button id="dModPen" class="ana" style="flex:1">⚽ Penaltı</button>
        <button id="dModFri" style="flex:1">🎯 Frikik</button>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:8px">
        <button id="dTipKal" class="sec" style="flex:1">🧤 Kalecilikli (PvP)</button>
        <button id="dTipAi" style="flex:1">🤖 AI Kalecili</button>
      </div>
      <div style="font:800 11px system-ui;opacity:.75;margin:8px 0 4px">MAÇ LİMİTİ</div>
      <div style="display:flex;gap:6px;margin-bottom:6px">
        <button id="dLimGol" class="sec" style="flex:1;padding:7px 8px">İlk X Golde Biter</button>
        <button id="dLimAtis" style="flex:1;padding:7px 8px">X'er Atış (Tur)</button>
      </div>
      <div style="display:flex;gap:5px;align-items:center;margin-bottom:10px">
        <button data-dlim="3" style="padding:7px 10px">3</button>
        <button data-dlim="5" class="sec" style="padding:7px 10px">5</button>
        <button data-dlim="10" style="padding:7px 10px">10</button>
        <input id="dOzelSayi" type="number" min="1" max="50" value="5" style="width:74px;margin:0;padding:7px 8px;text-align:center" title="Özel sayı yaz (1-50)">
        <span style="font:700 11.5px system-ui;opacity:.75" id="dLimitOzet">5 golde biter</span>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:10px">
        <button id="dPratikBtn" style="flex:1;background:#0c4a6e;border-color:#38bdf8">🧤 Tek Kişilik Kaleci Gözü Pratiği</button>
      </div>
      <div id="dBekleyenKutusu" style="display:none;background:#1e293b;border:1px solid #38bdf8;border-radius:10px;padding:8px 10px;margin-bottom:10px;font:700 12.5px system-ui"></div>
      <div id="dKuralUyari" style="display:none;background:#3f1d1d;border:1px solid #ef4444;border-radius:10px;padding:7px 9px;margin-bottom:8px;font:600 11.5px/1.35 system-ui;color:#fecaca"></div>
      <div style="font:800 11px system-ui;opacity:.75;margin:4px 0 6px">ÇEVRİMİÇİ RAKİPLER</div>
      <div class="liste" id="dRakipListe" style="max-height:190px"></div>
      <button id="dKapat" class="ana" style="width:100%;margin-top:12px">Kapat</button>
    </div></div>
    <div id="uDuelloDavetBar" style="display:none;position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:26;background:rgba(12,12,13,.96);border:2px solid #fde047;border-radius:14px;padding:10px 14px;color:#fff;max-width:min(440px,calc(100vw - 24px));width:max-content;box-shadow:0 10px 30px rgba(0,0,0,.6);pointer-events:auto">
      <div id="dDavetMetin" style="font:800 13px/1.35 system-ui;margin-bottom:8px"></div>
      <div style="display:flex;gap:8px;justify-content:flex-end">
        <button id="dDavetRed" style="padding:6px 12px">✕ Reddet</button>
        <button id="dDavetKabul" style="padding:6px 14px;background:#22c55e;border-color:#22c55e;color:#052e16">✓ Kabul Et</button>
      </div>
    </div>
  `);

  const $ = id => document.getElementById(id);
  const ay = { mod: 'penalti', tip: 'kalecili', limitTur: 'gol', limit: 5 };
  const aktifDueller = new Map();
  const yerelAkranlar = new Map(); // BroadcastChannel ile keşfedilen yerel sekmeler
  let aktifDuelId = null;
  let gelenDavetId = null;
  let gidenDavetId = null;
  let rtdbEngelli = false;
  let kilitliHedef = null;
  let sonAksiyonIslenen = null;
  let sonSonucIslenen = null;
  let sonTurAnahtar = '';
  let turGecisTimer = null;

  const limitEtiket = (lt, lm) => lt === 'gol' ? `${lm} Golde Biter` : `${lm} Atışlık Seri`;

  function ayarDugmeYenile() {
    $('dModPen').className = ay.mod === 'penalti' ? 'sec' : '';
    $('dModFri').className = ay.mod === 'frikik' ? 'sec' : '';
    $('dTipKal').className = ay.tip === 'kalecili' ? 'sec' : '';
    $('dTipAi').className = ay.tip === 'ai' ? 'sec' : '';
    $('dLimGol').className = ay.limitTur === 'gol' ? 'sec' : '';
    $('dLimAtis').className = ay.limitTur === 'atist' ? 'sec' : '';
    document.querySelectorAll('[data-dlim]').forEach(b => b.classList.toggle('sec', +b.dataset.dlim === ay.limit));
    $('dOzelSayi').value = String(ay.limit);
    $('dLimitOzet').textContent = ay.limitTur === 'gol' ? `${ay.limit} golde biter` : `${ay.limit}'er atış`;
  }

  $('dModPen').onclick = () => { ay.mod = 'penalti'; ayarDugmeYenile(); };
  $('dModFri').onclick = () => { ay.mod = 'frikik'; ayarDugmeYenile(); };
  $('dTipKal').onclick = () => { ay.tip = 'kalecili'; ayarDugmeYenile(); };
  $('dTipAi').onclick = () => { ay.tip = 'ai'; ayarDugmeYenile(); };
  $('dLimGol').onclick = () => { ay.limitTur = 'gol'; ayarDugmeYenile(); };
  $('dLimAtis').onclick = () => { ay.limitTur = 'atist'; ayarDugmeYenile(); };
  document.querySelectorAll('[data-dlim]').forEach(b => {
    b.onclick = () => { ay.limit = Math.max(1, Math.min(50, +b.dataset.dlim || 5)); ayarDugmeYenile(); };
  });
  $('dOzelSayi').oninput = () => {
    const v = parseInt($('dOzelSayi').value, 10);
    if (v >= 1 && v <= 50) {
      ay.limit = v;
      document.querySelectorAll('[data-dlim]').forEach(b => b.classList.toggle('sec', +b.dataset.dlim === ay.limit));
      $('dLimitOzet').textContent = ay.limitTur === 'gol' ? `${ay.limit} golde biter` : `${ay.limit}'er atış`;
    }
  };
  $('dPratikBtn').onclick = () => {
    ac('uDuelloModal', false);
    S.PENALTI?.kaleciAc?.(ay.mod);
  };
  $('dKapat').onclick = () => { kilitliHedef = null; ac('uDuelloModal', false); };
  $('uDuelloModal').onclick = e => { if (e.target === $('uDuelloModal')) { kilitliHedef = null; ac('uDuelloModal', false); } };

  async function duelYaz(id, data) {
    aktifDueller.set(id, data);
    kanal?.postMessage({ tip: 'duel', id, data });
    if (!rtdbEngelli && kimlikAl().uyeMi && !String(id).startsWith('yerel_')) {
      try {
        await set(ref(db, 'duello/' + id), data);
        const onD = onDisconnect(ref(db, 'duello/' + id + '/durum'));
        onD.set('iptal').catch(() => {});
      } catch (e) {
        if (String(e).includes('PERMISSION_DENIED') || String(e).includes('permission_denied')) {
          rtdbEngelli = true;
          kuralUyarisiGoster();
        }
      }
    }
    duelDurumIsle(id, data);
  }

  async function duelGuncelleDb(id, yama) {
    const mevcut = Object.assign({}, aktifDueller.get(id) || {}, yama, { updatedAt: Date.now() });
    aktifDueller.set(id, mevcut);
    kanal?.postMessage({ tip: 'duel', id, data: mevcut });
    if (!rtdbEngelli && kimlikAl().uyeMi && !String(id).startsWith('yerel_')) {
      try { await update(ref(db, 'duello/' + id), Object.assign({}, yama, { updatedAt: Date.now() })); }
      catch (e) {
        if (String(e).includes('PERMISSION_DENIED') || String(e).includes('permission_denied')) {
          rtdbEngelli = true;
          kuralUyarisiGoster();
        }
      }
    }
    duelDurumIsle(id, mevcut);
  }

  function kuralUyarisiGoster() {
    const el = $('dKuralUyari');
    if (!el) return;
    el.style.display = 'block';
    el.textContent = 'Firebase kuralında "duello" izni henüz kapalı; aynı tarayıcıdaki sekmeler arasında anında oynayabilirsin. Uzak oyuncular için database.rules.json içine "duello": { ".read": true, "$id": { ".write": "auth != null" } } eklenmeli.';
  }

  function durumGonder(id, tip, veri) {
    kanal?.postMessage({ tip, id, veri });
    if (!rtdbEngelli && kimlikAl().uyeMi && !String(id).startsWith('yerel_')) {
      update(ref(db, 'duello/' + id), { [tip === 'stance' ? 'stans' : 'fIdx']: veri, updatedAt: Date.now() }).catch(() => {});
    }
  }

  function duelBilgiOlustur(d) {
    const ben = kimlikAl();
    const benEv = d.ev?.u === ben.uid;
    const benKaleci = d.durum === 'oynuyor' && ((d.sira === 'ev' && !benEv) || (d.sira === 'misafir' && benEv)) && d.tip === 'kalecili';
    const benAtici = d.durum === 'oynuyor' && ((d.sira === 'ev' && benEv) || (d.sira === 'misafir' && !benEv));
    const aticiAd = d.sira === 'ev' ? d.ev.a : d.misafir.a;
    return {
      aktif: true,
      id: d.id,
      tip: d.tip,
      evAd: d.ev.a,
      misafirAd: d.misafir.a,
      evSkor: d.ev.skor || 0,
      misafirSkor: d.misafir.skor || 0,
      limitMetin: limitEtiket(d.limitTur, d.limit),
      siraAd: aticiAd,
      kilitli: !benAtici && !benKaleci,
      bitti: d.durum === 'bitti',
      kazananMetin: d.kazananAd ? `🏆 KAZANAN: ${d.kazananAd} (${d.ev.skor}-${d.misafir.skor})` : '🏆 Düello Bitti!',
      mesajBekleme: !benAtici && !benKaleci ? `⏳ ${aticiAd} AI kaleciye karşı vuruyor…` : null,
      onRovans: () => rovansBaslat(d.id),
    };
  }

  function rovansBaslat(id) {
    const d = aktifDueller.get(id);
    if (!d) return;
    sonAksiyonIslenen = null;
    sonSonucIslenen = null;
    sonTurAnahtar = '';
    duelYaz(id, {
      id, mod: d.mod, tip: d.tip, limitTur: d.limitTur, limit: d.limit, durum: 'oynuyor',
      ev: { u: d.ev.u, a: d.ev.a, skor: 0, sut: 0 },
      misafir: { u: d.misafir.u, a: d.misafir.a, skor: 0, sut: 0 },
      sira: d.sira === 'ev' ? 'misafir' : 'ev',
      tur: 1,
      fIdx: 0,
      aksiyon: null,
      sonRes: null,
      kazananUid: null,
      kazananAd: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  }

  function sahneyiTuraKur(d) {
    const ben = kimlikAl();
    const benEv = d.ev?.u === ben.uid;
    const siraBen = (d.sira === 'ev' && benEv) || (d.sira === 'misafir' && !benEv);
    const rol = siraBen ? 'atici' : (d.tip === 'kalecili' ? 'kaleci' : 'atici');
    const bilgi = duelBilgiOlustur(d);
    const turAnahtar = `${d.id}:${d.createdAt || 0}:${d.tur}:${d.sira}`;
    if (sonTurAnahtar === turAnahtar && aktifDuelId === d.id && S.PENALTI?.aktif) return;
    sonTurAnahtar = turAnahtar;
    aktifDuelId = d.id;

    S.PENALTI?.duelBaslat({
      mod: d.mod,
      rol,
      frikikIdx: d.fIdx || 0,
      duelBilgi: bilgi,
      hooks: {
        onNoktaSec: idx => { if (siraBen) durumGonder(d.id, 'nokta', idx); },
        onKaleciStance: z => { if (rol === 'kaleci') durumGonder(d.id, 'stance', { u: ben.uid, z, t: Date.now() }); },
        onSut: aks => {
          duelGuncelleDb(d.id, {
            fIdx: aks.fIdx ?? d.fIdx ?? 0,
            aksiyon: Object.assign({}, aks, { tur: d.tur, aticiUid: ben.uid, ts: Date.now() }),
          });
        },
        onSonuc: res => {
          const mevcut = aktifDueller.get(d.id);
          if (!mevcut || mevcut.durum !== 'oynuyor') return;
          if (mevcut.sonRes?.id === res.shotId) return;
          const evY = Object.assign({}, mevcut.ev);
          const msY = Object.assign({}, mevcut.misafir);
          const golMu = res.sonuc === 'gol' || res.sonuc === 'parmak';
          if (mevcut.sira === 'ev') { evY.sut = (evY.sut || 0) + 1; if (golMu) evY.skor = (evY.skor || 0) + 1; }
          else { msY.sut = (msY.sut || 0) + 1; if (golMu) msY.skor = (msY.skor || 0) + 1; }

          const kazanan = duelloKazananiBul(evY, msY, mevcut.limitTur, mevcut.limit);
          const sonMesaj = res.sonuc === 'baraj' ? '🧱 BARAJDAN DÖNDÜ!'
            : res.sonuc === 'direk' ? '💥 DİREKTEN DÖNDÜ!'
            : res.sonuc === 'aut' ? '💨 AUT! Kaçtı!'
            : res.sonuc === 'kurtardi' ? '🧤 KALECİ KURTARDI!'
            : res.sonuc === 'parmak' ? `🧤❌ KALECİ MÜDAHALE ETTİ AMA TOP İÇERİ GİRDİ! (${evY.skor}-${msY.skor})`
            : `⚽ GOOOOOL! (${evY.skor}-${msY.skor})`;

          const yeniYama = {
            ev: evY,
            misafir: msY,
            sonRes: {
              id: res.shotId, tur: mevcut.tur,
              sonuc: res.sonuc, kz: res.kz, ky: res.ky,
              zHedef: res.zHedef, yHedef: res.yHedef, falso: res.falso, yerden: res.yerden,
              mesaj: sonMesaj,
            },
          };
          if (kazanan) {
            yeniYama.durum = 'bitti';
            yeniYama.kazananUid = kazanan.u;
            yeniYama.kazananAd = kazanan.a;
          }
          duelGuncelleDb(d.id, yeniYama);

          if (!kazanan) {
            clearTimeout(turGecisTimer);
            turGecisTimer = setTimeout(() => {
              const g = aktifDueller.get(d.id);
              if (!g || g.durum !== 'oynuyor' || g.tur !== mevcut.tur) return;
              duelGuncelleDb(d.id, {
                sira: g.sira === 'ev' ? 'misafir' : 'ev',
                tur: (g.tur || 1) + 1,
                aksiyon: null,
              });
            }, 2150);
          }
        },
        onAyril: () => {
          clearTimeout(turGecisTimer);
          aktifDuelId = null;
          const m = aktifDueller.get(d.id);
          if (m && m.durum === 'oynuyor') {
            duelGuncelleDb(d.id, { durum: 'iptal', ayrilanUid: ben.uid, ayrilanAd: ben.ad });
          }
        },
      },
    });
    if (!siraBen && d.tip !== 'kalecili') {
      S.PENALTI?.duelBilgiGuncelle(bilgi, bilgi.mesajBekleme);
    }
  }

  function davetBaneriYenile() {
    const bar = $('uDuelloDavetBar');
    if (!gelenDavetId || !aktifDueller.has(gelenDavetId)) { bar.style.display = 'none'; return; }
    const d = aktifDueller.get(gelenDavetId);
    if (!d || d.durum !== 'bekliyor') { bar.style.display = 'none'; gelenDavetId = null; return; }
    bar.style.display = 'block';
    const modAd = d.mod === 'frikik' ? '🎯 Frikik' : '⚽ Penaltı';
    const tipAd = d.tip === 'kalecili' ? '🧤 Kalecilikli' : '🤖 AI Kalecili';
    $('dDavetMetin').textContent = `⚔️ ${d.ev.a} sana meydan okuyor: ${modAd} · ${tipAd} · ${limitEtiket(d.limitTur, d.limit)}`;
  }

  $('dDavetKabul').onclick = () => {
    const d = gelenDavetId && aktifDueller.get(gelenDavetId);
    if (!d || d.durum !== 'bekliyor') { gelenDavetId = null; davetBaneriYenile(); return; }
    gelenDavetId = null;
    davetBaneriYenile();
    ac('uAraModal', false);
    ac('uDuelloModal', false);
    duelGuncelleDb(d.id, { durum: 'oynuyor', updatedAt: Date.now() });
  };

  $('dDavetRed').onclick = () => {
    const d = gelenDavetId && aktifDueller.get(gelenDavetId);
    gelenDavetId = null;
    davetBaneriYenile();
    if (d && d.durum === 'bekliyor') duelGuncelleDb(d.id, { durum: 'red' });
  };

  function duelDurumIsle(id, d) {
    if (!d) return;
    const ben = kimlikAl();
    const ilgili = d.ev?.u === ben.uid || d.misafir?.u === ben.uid;
    if (!ilgili) return;

    // Eski sahipsiz/bayat kayıtları atla (> 10 dakika)
    if (Date.now() - (d.updatedAt || d.createdAt || 0) > 600000) return;

    if (d.durum === 'bekliyor') {
      if (d.misafir.u === ben.uid && !aktifDuelId) {
        if (gelenDavetId !== id) {
          gelenDavetId = id;
          S.sesEfekt?.dudukSesi?.(false);
        }
        davetBaneriYenile();
      }
      if (d.ev.u === ben.uid && gidenDavetId === id) bekleyenKutusuCiz();
      return;
    }

    if (gelenDavetId === id) { gelenDavetId = null; davetBaneriYenile(); }

    if (d.durum === 'red') {
      if (gidenDavetId === id) {
        gidenDavetId = null;
        bekleyenKutusuCiz();
        toast(`❌ ${d.misafir.a} meydan okumayı reddetti.`);
      }
      return;
    }

    if (d.durum === 'iptal') {
      if (gidenDavetId === id) { gidenDavetId = null; bekleyenKutusuCiz(); }
      if (aktifDuelId === id) {
        clearTimeout(turGecisTimer);
        aktifDuelId = null;
        S.PENALTI?.kapat();
        toast(d.ayrilanUid && d.ayrilanUid !== ben.uid ? `🏳️ ${d.ayrilanAd || 'Rakip'} düellodan çekildi!` : 'Düello iptal edildi.');
      }
      return;
    }

    if (d.durum === 'oynuyor') {
      if (gidenDavetId === id) { gidenDavetId = null; bekleyenKutusuCiz(); ac('uDuelloModal', false); }
      sahneyiTuraKur(d);

      if (d.fIdx !== undefined) S.PENALTI?.duelDisNoktaSec(d.fIdx);
      if (d.stans && d.stans.u !== ben.uid) S.PENALTI?.duelDisKaleciStance(d.stans.z);

      if (d.aksiyon && d.aksiyon.tur === d.tur && d.aksiyon.shotId !== sonAksiyonIslenen) {
        sonAksiyonIslenen = d.aksiyon.shotId;
        if (d.aksiyon.aticiUid !== ben.uid) {
          S.PENALTI?.duelDisSutOyna(d.aksiyon);
        }
      }
      if (d.sonRes && d.sonRes.tur === d.tur && d.sonRes.id !== sonSonucIslenen) {
        sonSonucIslenen = d.sonRes.id;
        S.PENALTI?.duelSonucUygula(d.sonRes);
        S.PENALTI?.duelBilgiGuncelle(duelBilgiOlustur(d), d.sonRes.mesaj);
      }
      return;
    }

    if (d.durum === 'bitti') {
      sahneyiTuraKur(d);
      let sonYeni = false;
      if (d.sonRes && d.sonRes.id !== sonSonucIslenen) {
        sonSonucIslenen = d.sonRes.id;
        sonYeni = true;
        S.PENALTI?.duelSonucUygula(d.sonRes);
      }
      const bilgi = duelBilgiOlustur(d);
      S.PENALTI?.duelBilgiGuncelle(bilgi, bilgi.kazananMetin);
      if (d.kazananUid === ben.uid && (!sonYeni || (d.sonRes?.sonuc !== 'gol' && d.sonRes?.sonuc !== 'parmak'))) {
        S.sesEfekt?.golSesi?.();
      }
    }
  }

  function bekleyenKutusuCiz() {
    const box = $('dBekleyenKutusu');
    const d = gidenDavetId && aktifDueller.get(gidenDavetId);
    if (!d || d.durum !== 'bekliyor') { box.style.display = 'none'; box.textContent = ''; return; }
    box.style.display = 'flex';
    box.style.justifyContent = 'space-between';
    box.style.alignItems = 'center';
    box.style.gap = '8px';
    box.textContent = '';
    const sp = document.createElement('span');
    sp.textContent = `⏳ ${d.misafir.a} yanıtı bekleniyor… (${limitEtiket(d.limitTur, d.limit)})`;
    const ipt = document.createElement('button');
    ipt.textContent = 'İptal';
    ipt.style.cssText = 'padding:4px 9px;font-size:11px';
    ipt.onclick = () => {
      const id = gidenDavetId;
      gidenDavetId = null;
      bekleyenKutusuCiz();
      if (id) duelGuncelleDb(id, { durum: 'iptal' });
    };
    box.append(sp, ipt);
  }

  async function meydanOkuGonder(hedef) {
    const ben = kimlikAl();
    if (!hedef || !hedef.uid || hedef.uid === ben.uid) return;
    if (aktifDuelId) { toast('Önce mevcut düelloyu tamamla veya çık.'); return; }
    const yerel = !!hedef.yerelMi || !ben.uyeMi || rtdbEngelli;
    const id = (yerel ? 'yerel_' : 'd_') + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6);
    gidenDavetId = id;
    const data = {
      id,
      mod: ay.mod,
      tip: ay.tip,
      limitTur: ay.limitTur,
      limit: ay.limit,
      durum: 'bekliyor',
      ev: { u: ben.uid, a: ben.ad, skor: 0, sut: 0 },
      misafir: { u: hedef.uid, a: hedef.ad, skor: 0, sut: 0 },
      sira: 'ev',
      tur: 1,
      fIdx: 0,
      aksiyon: null,
      sonRes: null,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await duelYaz(id, data);
    bekleyenKutusuCiz();
    toast(`⚔️ ${hedef.ad} adlı oyuncuya meydan okuma gönderildi!`);
  }

  function rakipListesiCiz() {
    const el = $('dRakipListe');
    if (!el) return;
    el.textContent = '';
    const ben = kimlikAl();
    const simdi = Date.now();
    const rakipler = [];

    // 1) Yerel BroadcastChannel sekmeleri (iki sekme / misafir testi veya hızlı lokal eşleşme)
    for (const [uid, info] of yerelAkranlar.entries()) {
      if (uid === ben.uid || simdi - info.t > 12000) continue;
      rakipler.push({ uid, ad: info.ad, alt: 'Bu tarayıcıdaki aktif sekme', yerelMi: true });
    }

    // 2) Firebase online üyeler (cevrimici + koltuk)
    for (const [n, kk] of koltuk.entries()) {
      if (!kk?.u || kk.u === ben.uid || !cevrimici.has(kk.u)) continue;
      if (rakipler.some(r => r.uid === kk.u)) continue;
      const i = S.koltuklar ? null : null;
      rakipler.push({ uid: kk.u, ad: kk.a, alt: `Koltuk #${n.toLocaleString('tr-TR')}`, yerelMi: false });
    }

    if (kilitliHedef && !rakipler.some(r => r.uid === kilitliHedef.uid)) {
      rakipler.unshift(Object.assign({ alt: 'Seçilen oyuncu', yerelMi: !ben.uyeMi }, kilitliHedef));
    }

    if (!rakipler.length) {
      const bos = document.createElement('div');
      bos.className = 'bos';
      bos.textContent = ben.uyeMi
        ? 'Şu an çevrimiçi başka oyuncu yok. Başka bir sekme açıp veya "Tek Kişilik Kaleci Gözü Pratiği" ile test edebilirsin.'
        : 'Online üyelere meydan okumak için giriş yapıp koltuk alabilir veya başka bir tarayıcı sekmesi açarak yerel düello yapabilirsin.';
      el.appendChild(bos);
      return;
    }

    for (const r of rakipler) {
      const satir = document.createElement('div');
      satir.className = 'oge';
      satir.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:8px';
      if (kilitliHedef?.uid === r.uid) satir.style.borderColor = '#fde047';

      const sol = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = '🟢 ' + r.ad;
      const sm = document.createElement('div');
      sm.style.cssText = 'font-size:11px;opacity:.7';
      sm.textContent = r.alt;
      sol.append(b, sm);

      const btn = document.createElement('button');
      btn.className = 'kirmizi';
      btn.style.cssText = 'padding:6px 10px!important;font-size:12px!important;white-space:nowrap';
      btn.textContent = '⚔️ Meydan Oku';
      btn.onclick = () => meydanOkuGonder(r);
      satir.append(sol, btn);
      el.appendChild(satir);
    }
  }

  // Yerel tarayıcı sekmeleri arası kalp atışı & senkronizasyon
  function varlikYay() {
    const k = kimlikAl();
    kanal?.postMessage({ tip: 'merhaba', uid: k.uid, ad: k.ad, t: Date.now() });
  }
  kanal?.addEventListener('message', ev => {
    const m = ev.data;
    if (!m || !m.tip) return;
    if (m.tip === 'merhaba') {
      yerelAkranlar.set(m.uid, { ad: m.ad, t: Date.now() });
      if ($('uDuelloModal')?.classList.contains('ac')) rakipListesiCiz();
      return;
    }
    if (m.tip === 'duel' && m.id && m.data) {
      aktifDueller.set(m.id, m.data);
      duelDurumIsle(m.id, m.data);
      return;
    }
    if (m.tip === 'stance' && m.id === aktifDuelId) {
      if (m.veri?.u !== kimlikAl().uid) S.PENALTI?.duelDisKaleciStance(m.veri.z);
    } else if (m.tip === 'nokta' && m.id === aktifDuelId) {
      S.PENALTI?.duelDisNoktaSec(m.veri);
    }
  });
  setInterval(varlikYay, 2500);
  setTimeout(varlikYay, 200);

  // Firebase RTDB 'duello' canlı dinleyicisi
  onValue(ref(db, 'duello'), snap => {
    snap.forEach(c => {
      const val = c.val();
      if (!val) return;
      aktifDueller.set(c.key, Object.assign({ id: c.key }, val));
      duelDurumIsle(c.key, Object.assign({ id: c.key }, val));
    });
  }, () => {
    rtdbEngelli = true;
  });

  function acModal(hedef = null) {
    kilitliHedef = hedef;
    ayarDugmeYenile();
    bekleyenKutusuCiz();
    if (rtdbEngelli) kuralUyarisiGoster();
    varlikYay();
    rakipListesiCiz();
    ac('uDuelloModal', true);
  }

  return {
    ac: acModal,
    yenile: () => { if ($('uDuelloModal')?.classList.contains('ac')) rakipListesiCiz(); },
    meydanOkuKisi: (hedef) => acModal(hedef),
    get aktifId() { return aktifDuelId; },
  };
}
