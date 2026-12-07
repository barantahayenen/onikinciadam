// 12. Adam — üyelik, koltuk, çevrimiçi göstergesi, canlı sohbet, şov senkronizasyonu ve topluluk/gelir özellikleri (Firebase RTDB + Auth)
// Yapı ve kurallar: isler/bjk_stadyum/firebase/ (database.rules.json). ?emu=1 → yalnızca localhost emülatörü.
import {initializeApp} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithCustomToken, sendPasswordResetEmail, signOut, deleteUser,
  connectAuthEmulator, browserLocalPersistence, setPersistence} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import {getDatabase, ref, onValue, onChildAdded, onChildRemoved, onChildChanged, get, update, set, remove, push,
  runTransaction, onDisconnect, serverTimestamp, query, orderByChild, limitToLast, connectDatabaseEmulator} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-database.js';
import {formaYuzeyleriYap, storyKartiIndir, taraftarAraDoldur, macRozetGuncelle, yonetimEkKur} from './oyuncu-ve-gelir.js?v=4';
import {duelloKur} from './duello.js?v=3';

const firebaseConfig = {
  "apiKey": "AIzaSyDwe7gEkFZIqedb95KfKQmCFE6fWggWjEs",
  "authDomain": "onikinciadam.firebaseapp.com",
  "databaseURL": "https://onikinciadam-default-rtdb.europe-west1.firebasedatabase.app",
  "projectId": "onikinciadam",
  "storageBucket": "onikinciadam.firebasestorage.app",
  "messagingSenderId": "678761783635",
  "appId": "1:678761783635:web:bc26e6b8defdfc8a0a41a6"
};
const YONETICI_EPOSTA = 'baranyenenofficial@gmail.com';

/* ---------------- stil + arayüz ---------------- */
const css = `
#uyelik{position:fixed;inset:0;pointer-events:none;z-index:10;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
#uyelik button{font:800 13px system-ui;border-radius:10px;border:1px solid #444;background:rgba(12,12,13,.92);color:#fff;padding:9px 12px;cursor:pointer}
#uyelik button.ana{background:#f5f5f2;color:#0c0c0d;border-color:#f5f5f2}
#uyelik button.kirmizi{background:#e30a17;border-color:#e30a17}
#uyelik button.sec{background:#e30a17;border-color:#e30a17}
#uyelik button.sari{background:#fde047!important;border-color:#facc15!important;color:#111!important}
.u-ust{position:absolute;right:12px;top:34px;display:flex;flex-direction:column;align-items:flex-end;gap:6px;pointer-events:auto;max-width:calc(100vw - 24px)}
.u-sayac{background:rgba(12,12,13,.86);border:1px solid #3a3a3a;border-radius:12px;padding:6px 10px;font:700 12px system-ui;color:#fff}
.u-sayac i{display:inline-block;width:8px;height:8px;border-radius:50%;background:#20c35a;margin-right:5px;box-shadow:0 0 6px #20c35a}
.u-hizli{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}
.u-hizli button{padding:6px 9px!important;font-size:12px!important}
.u-modal{position:absolute;inset:0;z-index:20;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;pointer-events:auto;padding:16px}
.u-modal.ac{display:flex}
.u-kutu{background:#121214;border:1px solid #333;border-radius:16px;padding:18px;max-width:380px;width:100%;color:#f5f5f2;max-height:86vh;overflow:auto}
.u-kutu h3{margin:0 0 4px;font:900 19px system-ui}.u-kutu p{margin:6px 0 12px;font-size:13px;opacity:.85;line-height:1.4}
.u-kutu input,.u-kutu select{width:100%;box-sizing:border-box;font:600 15px system-ui;padding:10px 12px;border-radius:10px;border:1px solid #444;background:#1d1d20;color:#fff;margin:5px 0}
.u-kutu .satir{display:flex;gap:8px;margin-top:10px}.u-kutu .satir button{flex:1}
.u-kutu label{display:flex;gap:8px;align-items:flex-start;font-size:12px;margin:10px 0;opacity:.9}
.u-kutu .hata{color:#ff6b6b;font:700 12px system-ui;min-height:16px}
.u-kutu a{color:#9cc8ff}
.u-ayrac{display:flex;align-items:center;gap:8px;margin:12px 0;font-size:11px;opacity:.6}.u-ayrac:before,.u-ayrac:after{content:"";flex:1;height:1px;background:#444}
.u-sohbet{position:absolute;right:12px;bottom:62px;width:min(360px,calc(100vw - 24px));height:min(54vh,470px);background:rgba(12,12,13,.94);border:1px solid #333;border-radius:14px;display:none;flex-direction:column;pointer-events:auto;overflow:hidden}
.u-sohbet.ac{display:flex}
.u-sbas{display:flex;align-items:center;justify-content:space-between;padding:9px 12px;border-bottom:1px solid #2a2a2a;font:800 14px system-ui;color:#fff}
.u-stabs{display:flex;gap:6px;padding:6px 10px;border-bottom:1px solid #2a2a2a;background:#16171b}
.u-stabs button{flex:1;padding:6px 8px!important;font-size:12px!important}
.u-locabar{display:none;padding:6px 10px;border-bottom:1px solid #2a2a2a;background:#181920}
.u-locabar.ac{display:block}
.u-locabar select{width:100%;padding:6px 8px;border-radius:8px;border:1px solid #444;background:#121214;color:#fff;font:700 12.5px system-ui}
.u-mesajlar{flex:1;overflow-y:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}
.u-m{font-size:13px;line-height:1.35;color:#eee;word-wrap:break-word}
.u-m b{color:#fff;cursor:pointer}.u-m small{opacity:.55;font-size:10px;margin-left:4px}
.u-m .ic{opacity:.5;cursor:pointer;margin-left:6px;font-size:11px}
.u-m.ben b{color:#ff4d57}
.u-yaz{display:flex;gap:6px;padding:8px;border-top:1px solid #2a2a2a}
.u-yaz input{flex:1;min-width:0;font:600 15px system-ui;padding:9px 10px;border-radius:10px;border:1px solid #444;background:#1d1d20;color:#fff}
.u-bilgi{font:600 12px system-ui;color:#bbb;padding:6px 12px}
.u-toast{position:absolute;left:50%;top:70px;transform:translateX(-50%);background:#f5f5f2;color:#111;font:800 13px system-ui;padding:8px 14px;border-radius:10px;display:none;pointer-events:none;z-index:30;text-align:center;max-width:90vw}
.u-isim{position:fixed;transform:translate(-50%,-100%);pointer-events:none;background:rgba(12,12,13,.82);color:#fff;font:700 11px system-ui;padding:2px 7px;border-radius:7px;white-space:nowrap;display:none;z-index:4;border-left:3px solid #20c35a}
.u-isim.kapali{border-left-color:#777;color:#bbb}.u-isim.ben{background:#e30a17;border-left-color:#fff;font-weight:900}
.u-balon{position:fixed;transform:translate(-50%,-100%);pointer-events:none;background:#fff;color:#111;font:700 12.5px/1.3 system-ui;padding:6px 10px;border-radius:12px;max-width:190px;width:max-content;text-align:left;display:none;z-index:5;box-shadow:0 3px 10px rgba(0,0,0,.45);overflow-wrap:anywhere}
.u-balon span{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.u-balon:after{content:'';position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fff}
.u-balon.ben{background:#e30a17;color:#fff}.u-balon.ben:after{border-top-color:#e30a17}
.u-emoji{position:fixed;transform:translate(-50%,-100%);pointer-events:none;font-size:26px;display:none;z-index:4;filter:drop-shadow(0 2px 3px #000)}
.u-hareket{position:absolute;left:68px;bottom:62px;display:none;gap:5px;pointer-events:auto;flex-wrap:wrap;max-width:calc(100vw - 150px)}
.u-hareket.ac{display:flex}.u-hareket button{padding:7px 9px!important;font-size:17px!important}
.u-dolap{position:absolute;left:0;right:0;bottom:0;background:rgba(18,18,20,.97);border-top:2px solid #e30a17;border-radius:16px 16px 0 0;padding:14px 14px 18px;transform:translateY(105%);transition:transform .25s;max-height:60vh;overflow:auto;pointer-events:auto;color:#fff}
.u-dolap.ac{transform:none}.u-dolap h3{margin:0 0 4px;font:900 17px system-ui}.u-dolap h4{margin:10px 0 6px;font:800 11px system-ui;opacity:.75;letter-spacing:.6px}
.u-secenek{display:flex;gap:7px;flex-wrap:wrap}.u-secenek button{min-width:42px;height:38px;padding:0 10px!important;border:2px solid #333!important}
.u-secenek button.sec{border-color:#e30a17!important;box-shadow:0 0 0 2px #e30a17}
.u-duyuru{position:absolute;left:50%;bottom:16px;transform:translateX(-50%);width:max-content;max-width:min(560px,calc(100vw - 300px));background:#e30a17;color:#fff;font:800 13px/1.35 system-ui;padding:7px 14px;border-radius:10px;box-shadow:0 3px 12px rgba(0,0,0,.45);display:none;text-align:center;overflow-wrap:anywhere;pointer-events:auto}
.u-duyuru.ac{display:block}.u-duyuru b{margin-right:6px}
.u-yon .u-kutu{max-width:430px}.u-yon h4{margin:16px 0 7px;font:800 11px system-ui;opacity:.7;letter-spacing:.6px}
.u-yon .secim{display:flex;gap:6px;flex-wrap:wrap}.u-yon .secim button{flex:1;min-width:0;padding:9px 6px!important}
.u-yon .secim button.sec{background:#e30a17!important;border-color:#e30a17!important}
.liste{display:flex;flex-direction:column;gap:6px;max-height:240px;overflow:auto}
.oge{background:#1d1d20;border:1px solid #333;border-radius:10px;padding:8px 10px;font-size:12.5px;line-height:1.35}
.oge .dug{display:flex;gap:5px;margin-top:6px;flex-wrap:wrap}.oge .dug button{padding:5px 8px!important;font-size:11.5px!important}
.bos{font-size:12px;opacity:.55;padding:4px 0}
.u-yon .sayi{display:flex;gap:8px}.u-yon .sayi div{flex:1;background:#1d1d20;border-radius:10px;padding:8px;text-align:center;font:600 11px system-ui;opacity:.9}.u-yon .sayi b{display:block;font:900 20px system-ui}
.kapi .u-ust,.kapi .u-hareket,.kapi .u-sohbet,.kapi .u-dolap,.kapi .u-duyuru,.kapi .u-isim,.kapi .u-balon,.kapi .u-emoji{display:none!important}
@media (max-width:640px){.u-ust{top:62px}.u-hizli button{padding:5px 7px!important;font-size:11px!important}.u-duyuru{top:194px;bottom:auto;left:12px;right:12px;transform:none;width:auto;max-width:none;font-size:12.5px}.u-dolap h4{margin:7px 0 4px}.u-secenek button{height:34px}}
`;
document.head.insertAdjacentHTML('beforeend', `<style>${css}</style>`);
const kok = document.getElementById('uyelik');
kok.innerHTML = `
<div class="u-ust">
  <div class="u-sayac" id="uSayac"><i></i><span id="uCanli">0</span> kişi şu an statta · <span id="uUye">0</span> üye</div>
  <div style="display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button id="uSesBtn" style="display:none" title="Tezahürat sesi">🔊</button><button id="uYonBtn" style="display:none" title="Yönetim paneli">🛠</button><button id="uGiydirBtn" style="display:none">👕</button><button id="uSohbetBtn">💬 Sohbet</button><button id="uGirisBtn" class="ana">Kayıt ol / Giriş</button></div>
  <div class="u-hizli" id="uHizli">
    <button id="uPenaltiBtn" title="Penaltı Mini Oyunu">⚽ Penaltı</button>
    <button id="uFrikikBtn" title="Falsolu / Yerden Frikik Oyunu">🎯 Frikik</button>
    <button id="uDuelloBtn" title="Aktif Oyuncularla Penaltı / Frikik Düellosu">⚔️ Düello</button>
    <button id="uSahaIsikBtn" class="sari" title="Maç Günü Saha Işıkları">💡 Saha Işığı</button>
    <button id="uStoryBtn" title="9:16 Story Hatıra Kartı İndir">📸 Story</button>
    <button id="uAraBtn" title="Taraftar Ara & Yanına Git">🔍 Ara</button>
  </div>
</div>
<div class="u-duyuru" id="uDuyuru"><b>📢</b><span id="uDuyuruYazi"></span></div>
<div class="u-hareket" id="uHareket"></div>
<div class="u-modal u-yon" id="uYon"><div class="u-kutu">
  <h3>🛠 Yönetim paneli</h3><p>Buradaki ayarlar sitedeki herkese anında uygulanır.</p>
  <div class="sayi"><div><b id="yUye">0</b>üye</div><div><b id="yCanli">0</b>şu an statta</div><div><b id="ySikSay">0</b>şikâyet</div></div>
  <h4>GÜNDÜZ / GECE</h4>
  <div class="secim" id="yOrtam"><button data-o="gunduz">☀️ Gündüz</button><button data-o="gece">🌙 Gece</button><button data-o="otomatik">🕒 Otomatik</button></div>
  <div class="u-bilgi" style="padding:6px 0 0" id="yOrtamNot"></div>
  <h4>DUYURU (ekranın üstünde herkese görünür)</h4>
  <input id="yDuyuru" maxlength="140" placeholder="Örn: Maç 20.00'de, herkes statta!">
  <div class="satir"><button id="yDuyuruYay" class="kirmizi">Yayınla</button><button id="yDuyuruKaldir">Kaldır</button></div>
  <h4>SOHBET</h4>
  <div class="secim"><button id="ySohbet"></button><button id="yTemizle">🧹 Son mesajları sil</button></div>
  <h4>STAT</h4>
  <div class="secim"><button id="yIsik"></button><button id="yArma"></button></div><div class="secim" style="margin-top:6px"><button id="yFisek"></button></div>
  <div id="yIsikNot" class="u-bilgi" aria-live="polite"></div>
  <div class="secim" style="margin-top:6px"><button id="yIsci"></button><button id="ySulama"></button><button id="ySahaIsik"></button></div>
  <h4>MAÇ TEKRARI (deneme · BJK 2-1 GS, herkeste aynı anda)</h4>
  <div class="secim"><button id="yTekrarOzet"></button><button id="yTekrarTam"></button><button id="yTekrarDur">⏹ Durdur</button></div>
  <h4>TEZAHÜRAT / MÜZİK (herkeste aynı anda çalar)</h4><div class="secim" id="ySes"></div>
  <h4>BESTE YÜKLE (MP3, en fazla 40 MB)</h4>
  <input id="yBesteAd" maxlength="60" placeholder="Beste adı (boş kalırsa dosya adı)">
  <input id="yBesteDosya" type="file" accept=".mp3,audio/mpeg" style="font-size:13px">
  <div class="satir"><button id="yBesteYukle" class="kirmizi">⬆ Yükle ve listeye ekle</button></div>
  <div class="u-bilgi" style="padding:6px 0 0" id="yBesteDurum"></div>
  <div class="liste" id="yBesteler"></div>
  <div id="uYonEk"></div>
  <h4>ŞİKÂYETLER</h4><div class="liste" id="ySikayet"></div>
  <h4>SUSTURULANLAR</h4><div class="liste" id="ySustur"></div>
  <h4>SON GÖRÜLENLER (son 20 · yalnız sen görürsün)</h4><div class="liste" id="ySonGor"></div>
  <button id="yKapat" class="ana" style="width:100%;margin-top:16px">Kapat</button>
</div></div>
<div class="u-dolap" id="uDolap"><h3>👕 Karakterini giydir</h3><div style="font:600 12px system-ui;opacity:.75">Herkes seni böyle görür. Çevrimiçiyken renklisin, çıkınca gri.</div>
  <h4>FORMA</h4><div class="u-secenek" id="uS_f"></div>
  <h4>SIRT NUMARASI & İSİM (ÖZEL BASKI)</h4>
  <div style="display:flex;gap:6px;align-items:center"><input id="uFormaNo" maxlength="2" placeholder="No (10)" style="width:82px;padding:8px;border-radius:8px;border:1px solid #444;background:#1d1d20;color:#fff;font:700 14px system-ui"><input id="uFormaYazi" maxlength="12" placeholder="Forma ismi (opsiyonel)" style="flex:1;min-width:0;padding:8px;border-radius:8px;border:1px solid #444;background:#1d1d20;color:#fff;font:700 14px system-ui"><button id="uFormaKaydet" class="ana">Uygula</button></div>
  <h4>TEN</h4><div class="u-secenek" id="uS_t"></div>
  <h4>SAÇ</h4><div class="u-secenek" id="uS_s"></div><h4>AKSESUAR</h4><div class="u-secenek" id="uS_x"></div>
  <div class="satir" style="display:flex;gap:8px;margin-top:12px"><button id="uDolapKapat" class="ana" style="flex:1">Tamam</button><button id="uKoltukDegis" style="flex:1">🪑 Koltuk değiştir</button></div></div>
<div class="u-sohbet" id="uSohbet">
  <div class="u-sbas"><span>💬 Canlı sohbet</span><button id="uSohbetKapat" style="padding:4px 9px">✕</button></div>
  <div class="u-stabs"><button id="uTabTribun" class="sec">🏟 Tribün</button><button id="uTabLoca">🥂 Loca Odası</button></div>
  <div class="u-locabar" id="uLocaBar"><select id="uLocaSec"></select></div>
  <div class="u-mesajlar" id="uMesajlar"></div>
  <div class="u-yaz" id="uYaz"><input id="uMesaj" maxlength="200" placeholder="Mesaj yaz…" autocomplete="off"><button id="uGonder" class="ana">Gönder</button></div>
</div>
<div class="u-modal" id="uGiris"><div class="u-kutu">
  <h3>12. Adam hesabınla gir</h3><p>Stattaki koltuğun 12. Adam hesabına bağlı: siteye üye olan herkesin koltuğu hazır. Ayrıca kayıt yok.</p>
  <button id="uSiteGiris" class="ana" style="width:100%">12. Adam ile giriş yap</button>
  <button id="uSiteKayit" style="width:100%;margin-top:6px">Hesap aç (ücretsiz)</button>
  <details id="uEskiHesap" style="margin-top:10px"><summary style="cursor:pointer;opacity:.7;font-size:12px">Eski stadyum hesabıyla gir (yalnız önceden kaydolanlar)</summary>
  <button id="uGoogle" style="width:100%;margin-top:8px">Google ile devam et</button>
  <div class="u-ayrac">ya da e-posta</div>
  <input id="uEposta" type="email" placeholder="E-posta" autocomplete="email">
  <input id="uSifre" type="password" placeholder="Şifre (en az 6 karakter)" autocomplete="current-password">
  <div class="hata" id="uGirisHata"></div>
  <div class="satir"><button id="uEGiris" class="ana">Giriş yap</button><button id="uEKayit" style="display:none">Kayıt ol</button></div>
  <p style="margin-top:10px"><a href="#" id="uSifreUnut">Şifremi unuttum</a></p>
  </details>
  <p style="margin-top:10px"><a href="#" class="uKvkkAc">Gizlilik / KVKK</a></p>
  <button id="uGirisKapat" style="width:100%;margin-top:4px">Vazgeç</button>
</div></div>
<div class="u-modal" id="uKoltuk"><div class="u-kutu">
  <h3>Koltuğunu al</h3><p>Tribünde ve sohbette görünecek adını ve tercih ettiğin tribünü seç.</p>
  <input id="uAd" maxlength="20" placeholder="Görünen ad (3–20 harf)" autocomplete="nickname">
  <select id="uTribunSec">
    <option value="oto">Otomatik (Kapalı alt öncelikli)</option>
    <option value="Kapalı">Kapalı Tribün (Doğu)</option>
    <option value="Numaralı">Numaralı Tribün (Batı)</option>
    <option value="Yeni Açık">Yeni Açık (Kuzey)</option>
    <option value="Eski Açık">Eski Açık (Güney)</option>
  </select>
  <label><input type="checkbox" id="uKvkkOnay" style="width:auto;margin-top:2px"> <span><a href="#" class="uKvkkAc">Aydınlatma metnini</a> okudum; adımın sitede herkese görünmesini kabul ediyorum.</span></label>
  <div class="hata" id="uKoltukHata"></div>
  <div class="satir"><button id="uKoltukVazgec">Sonra</button><button id="uKoltukAl" class="kirmizi">Koltuğumu al</button></div>
</div></div>
<div class="u-modal" id="uAraModal"><div class="u-kutu">
  <h3>🔍 Taraftar ara</h3><p>İsme veya blok numarasına göre ara; yanına uç veya yanındaki boş koltuğa geç.</p>
  <input id="uAraInput" maxlength="24" placeholder="İsim ya da blok (Örn: Kapalı, 114, Ahmet)">
  <div class="liste" id="uAraListe" style="margin-top:8px"></div>
  <button id="uAraKapat" class="ana" style="width:100%;margin-top:12px">Kapat</button>
</div></div>
<div class="u-modal" id="uHesap"><div class="u-kutu">
  <h3 id="uHesapAd">Hesabım</h3><p id="uHesapKoltuk"></p>
  <div class="satir"><button id="uKoltugumaGit" class="ana">Koltuğuma git</button></div>
  <div class="satir"><button id="uCikis">Çıkış yap</button><button id="uHesapKapat">Kapat</button></div>
  <div class="u-ayrac">tehlikeli bölge</div>
  <button id="uHesapSil" style="width:100%;border-color:#e30a17;color:#ff6b6b">Hesabımı ve koltuğumu sil</button>
  <div class="hata" id="uHesapHata"></div>
</div></div>
<div class="u-modal" id="uKvkk"><div class="u-kutu">
  <h3>Aydınlatma metni (KVKK)</h3>
  <p><b>12. Adam hesabınla girersen</b> stadyuma yalnız kullanıcı adın ve koltuk numaran gider; e-posta ya da şifren gitmez. Koltuğun site hesabına bağlıdır, site hesabını silersen koltuğun da boşalır.</p>
  <p><b>Eski stadyum hesabı:</b> giriş için e-posta adresin (Google ile girersen Google hesabının e-postası) ve senin yazdığın görünen ad. Sohbete yazdığın mesajlar, sitede olup olmadığın bilgisi ve siteye son giriş/çıkış zamanın (yalnız yönetici görür).</p>
  <p><b>Ne için?</b> Sana bir koltuk vermek, adını tribünde ve sohbette göstermek, sohbeti küfür/spam'den korumak. E-posta adresin sitede kimseye gösterilmez.</p>
  <p><b>Nerede?</b> Google Firebase (Avrupa sunucuları). Üçüncü kişilerle paylaşılmaz, satılmaz, reklam için kullanılmaz.</p>
  <p><b>Haklarının hepsi sende:</b> "Hesabım → Hesabımı ve koltuğumu sil" ile adın, koltuğun ve hesabın anında silinir. Sorular: Instagram'da @onikinnciadam sayfasına mesaj.</p>
  <p style="opacity:.6">Bu site Beşiktaş JK'nın resmî sitesi değildir; 12. Adam taraftar sayfasının projesidir.</p>
  <button id="uKvkkKapat" class="ana" style="width:100%">Tamam</button>
</div></div>
<div class="u-toast" id="uToast"></div>`;

const $ = id => document.getElementById(id);
const ac = (id, a = true) => $(id).classList.toggle('ac', a);
function toast(m, ms = 2600) { const t = $('uToast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.z); toast.z = setTimeout(() => t.style.display = 'none', ms); }

/* ---------------- küfür / bahis / bağlantı filtresi ---------------- */
const YASAK = ['amk','aq','amq','amına','amina','aminakoy','amcık','amcik','orospu','orosbu','piç','pic','siktir','sikik','sikim','sikiş','sikis','sikerim','sikeyim','yarrak','yarak','yarrağ','oç','göt','got','gavat','pezevenk','kahpe','ibne','yavşak','yavsak','şerefsiz','serefsiz','puşt','pust','dalyarak','ananı','anani','bacını','bacini',
  'bahis','betting','casino','kumar','iddaa','bonus','freespin','deneme bonusu','promosyon kodu','t.me','telegram','whatsapp','http','www.','.com','.net'];
function normal(s) { return s.toLocaleLowerCase('tr').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/0/g, 'o').replace(/@/g, 'a').replace(/\$/g, 's').replace(/[\s._*\-]+/g, ''); }
function temizMi(s) {
  const n = normal(s), kelimeler = s.toLocaleLowerCase('tr').split(/[^a-zçğıöşü0-9.]+/);
  const ham = s.toLocaleLowerCase('tr').replace(/\s+/g, '');
  for (const y of YASAK) {
    if (/[./]/.test(y)) { if (ham.includes(y)) return false; continue; }
    const yn = normal(y);
    if (y.length <= 3 ? (kelimeler.some(k => normal(k) === yn) || n === yn || n.startsWith(yn + '') && n.length <= yn.length + 2) : n.includes(yn)) return false;
  }
  return true;
}

/* ---------------- Firebase ---------------- */
const emu = new URLSearchParams(location.search).get('emu') === '1' && ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app); setPersistence(auth, browserLocalPersistence).catch(() => {});
const db = getDatabase(app);
if (emu) { connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true}); connectDatabaseEmulator(db, '127.0.0.1', 9000); }

/* ---------------- stat hazır olunca ---------------- */
await new Promise(r => { const b = () => window.__STAT ? r() : setTimeout(b, 100); b(); });
const S = window.__STAT, THREE = S.THREE;
const KOLTUK_SAY = S.koltuklar.length; // 42.684

const ONCELIK = {'Kapalı': 0, 'Numaralı': 1, 'Yeni Açık': 2, 'Eski Açık': 3};
const MERKEZ = {'Kapalı': 90, 'Numaralı': 270, 'Yeni Açık': 0, 'Eski Açık': 180};
const sira = S.koltuklar.map((k, i) => {
  const dl = S.dilim(k.t), kose = !!dl.kose, ad = dl.ad;
  let a = (k.t * 180 / Math.PI + 360) % 360, m = MERKEZ[ad], fark = Math.abs(((a - m + 540) % 360) - 180);
  return {i, anahtar: [k.kat, kose ? 4 : ONCELIK[ad], k.r, fark]};
}).sort((x, y) => { for (let j = 0; j < 4; j++) if (x.anahtar[j] !== y.anahtar[j]) return x.anahtar[j] - y.anahtar[j]; return x.i - y.i; }).map(o => o.i);
const nIndeks = n => sira[n - 1];
const indeksN = new Int32Array(KOLTUK_SAY); sira.forEach((idx, j) => indeksN[idx] = j + 1);

/* ---------------- taraftar figürleri + Meksika dalgası shader ---------------- */
const {mergeGeometries} = await import('three/addons/utils/BufferGeometryUtils.js');
const _kb = (w, h, d, x, y, z, rx = 0) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); return g.translate(x, y, z); };
const _boya = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) { a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };
const _bel = (g, alt = 0.84) => { const p = g.attributes.position; g.computeBoundingBox(); const b = g.boundingBox; for (let i = 0; i < p.count; i++) { const t = (p.getY(i) - b.min.y) / (b.max.y - b.min.y); p.setX(i, p.getX(i) * (alt + (1 - alt) * t)); } return g; };
const YS = 0.21, PANT = '#2a2f3a', SAC = '#1d1611';
const govdeG = mergeGeometries([_bel(_kb(0.36, 0.46, 0.22, 0, YS + 0.27, -0.05)), _kb(0.1, 0.36, 0.11, -0.235, YS + 0.29, 0.02, -0.55), _kb(0.1, 0.36, 0.11, 0.235, YS + 0.29, 0.02, -0.55)]);
const kafaG = mergeGeometries([_boya(_kb(0.34, 0.14, 0.42, 0, YS + 0.07, 0.15), PANT), _boya(_kb(0.3, 0.4, 0.12, 0, YS - 0.13, 0.37), PANT),
  _boya(_kb(0.09, 0.09, 0.1, -0.22, YS + 0.13, 0.2), '#ffffff'), _boya(_kb(0.09, 0.09, 0.1, 0.22, YS + 0.13, 0.2), '#ffffff'),
  _boya(_kb(0.24, 0.27, 0.24, 0, YS + 0.66, -0.04), '#ffffff'), _boya(_kb(0.26, 0.08, 0.26, 0, YS + 0.81, -0.05), SAC), _boya(_kb(0.26, 0.15, 0.06, 0, YS + 0.72, -0.165), SAC),
  _boya(_kb(0.045, 0.05, 0.02, -0.06, YS + 0.68, 0.085), '#15100c'), _boya(_kb(0.045, 0.05, 0.02, 0.06, YS + 0.68, 0.085), '#15100c')]);
const govdeSadeG = _kb(0.38, 0.5, 0.28, 0, YS + 0.29, -0.03), kafaSadeG = _boya(_kb(0.25, 0.27, 0.25, 0, YS + 0.67, -0.04), '#ffffff');
const canliAtt = new THREE.InstancedBufferAttribute(new Float32Array(KOLTUK_SAY), 1);
const ziplaAtt = new THREE.InstancedBufferAttribute(new Float32Array(KOLTUK_SAY).fill(-99), 1);
const aciAtt = new THREE.InstancedBufferAttribute(new Float32Array(KOLTUK_SAY), 1);
for (const g of [govdeG, kafaG, govdeSadeG, kafaSadeG]) { g.setAttribute('aCanli', canliAtt); g.setAttribute('aZipla', ziplaAtt); g.setAttribute('aAci', aciAtt); }
const zaman = {value: 0}, dalgaT0 = {value: -99};
const hareketli = m => { m.onBeforeCompile = sh => { sh.uniforms.uZaman = zaman; sh.uniforms.uDalgaT0 = dalgaT0;
  sh.vertexShader = 'attribute float aCanli;\nattribute float aZipla;\nattribute float aAci;\nuniform float uZaman;\nuniform float uDalgaT0;\n' + sh.vertexShader.replace('#include <begin_vertex>',
    `#include <begin_vertex>
     float faz = float(gl_InstanceID)*1.7;
     transformed.x += aCanli * 0.035 * sin(uZaman*1.8 + faz) * max(position.y - 0.2, 0.0);
     float zt = uZaman - aZipla; if (zt > 0.0 && zt < 1.6) transformed.y += 0.55 * abs(sin(zt*5.9)) * (1.0 - zt/1.6);
     float df = mod(aAci + 6.2831853, 6.2831853) / 6.2831853;
     float dw = uZaman - uDalgaT0 - df * 3.8;
     if (dw > 0.0 && dw < 1.1) transformed.y += 0.72 * sin(dw / 1.1 * 3.14159);`); }; return m; };
const govdeMat = hareketli(new THREE.MeshStandardMaterial({roughness: 0.8}));
const kafaMat = hareketli(new THREE.MeshStandardMaterial({roughness: 0.8, vertexColors: true}));
const yap = g => { const m = new THREE.InstancedMesh(g, g === kafaG || g === kafaSadeG ? kafaMat : govdeMat, KOLTUK_SAY); m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); S.statGrubu.add(m); return m; };
const GOVDE = yap(govdeG), KAFA = yap(kafaG), GOVDE_S = yap(govdeSadeG), KAFA_S = yap(kafaSadeG);
GOVDE.setColorAt(0, new THREE.Color()); KAFA.setColorAt(0, new THREE.Color());
GOVDE_S.instanceMatrix = GOVDE.instanceMatrix; KAFA_S.instanceMatrix = KAFA.instanceMatrix; GOVDE_S.instanceColor = GOVDE.instanceColor; KAFA_S.instanceColor = KAFA.instanceColor;
const FIG = GOVDE;
window.__KARE.push(t => { zaman.value = t / 1000;
  const uzak = S.cam.position.distanceTo(S.ctl.target) > 150;
  GOVDE.visible = KAFA.visible = !uzak; GOVDE_S.visible = KAFA_S.visible = uzak; GOVDE_S.count = KAFA_S.count = GOVDE.count; });
const nokta = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshBasicMaterial({color: 0x20e36a}), 4000); nokta.count = 0; nokta.frustumCulled = false;
S.statGrubu.add(nokta);

/* ---------------- dolap: forma, ten, saç, aksesuar + sırt numarası ---------------- */
const DOLAP = {
  f: [['siyah', 'Siyah', '#151517'], ['beyaz', 'Beyaz', '#f2f2ef'], ['cubuk', 'Çubuklu', '#f2f2ef'], ['kirmizi', 'Kırmızı', '#c8102e'], ['gri', 'Antrasit', '#4a4d52'], ['lacivert', 'Lacivert', '#1b2440'],
    ['armali', 'Siyah, göğüste arma', '#151517'], ['armalib', 'Beyaz, göğüste arma', '#f2f2ef'], ['kollu', 'Beyaz gövde, siyah kollar', '#f2f2ef'], ['ikiye', 'Yarı siyah yarı beyaz', '#151517'], ['kalin', 'Kalın çubuklu', '#f2f2ef'],
    ['altin', 'Siyah & Altın', '#141416'], ['retro', 'Retro 1903', '#ece6d6']],
  t: [['1', '', '#f0c8a0'], ['2', '', '#e0b08a'], ['3', '', '#c98f63'], ['4', '', '#a8714a'], ['5', '', '#7a4f32']],
  s: [['kel', 'Kel', null], ['kisa', 'Kısa siyah', '#1b1410'], ['kahve', 'Kısa kahve', '#5a3720'], ['sari', 'Kısa sarı', '#d8b45a'], ['uzun', 'Uzun siyah', '#1b1410'], ['kizil', 'Uzun kızıl', '#7a3a1c']],
  x: [['atki', 'Atkı', null], ['yok', 'Yok', null], ['bere', 'Bere', null], ['gozluk', 'Güneş Gözlüğü', null], ['bayrak', 'Bayrak', null], ['davul', 'Davul 🥁', null], ['mesale', 'Meşale 🔥', null], ['kollar', 'Kollar havada', null]],
};
const renkOf = (tur, k) => (DOLAP[tur].find(o => o[0] === k) || DOLAP[tur][0])[2];
const VARSAYILAN = {f: 'siyah', t: '2', s: 'kisa', x: 'atki', num: '', ad: ''};
const gorunum = new Map();
const yerelEkOku = uid => { try { return JSON.parse(localStorage.getItem('oa_gorunum_ek_' + uid) || '{}'); } catch (_) { return {}; } };
const gorunumAl = uid => Object.assign({}, VARSAYILAN, uid ? yerelEkOku(uid) : {}, gorunum.get(uid) || {});

/* ---------------- kendi karakterin (detaylı, sırt numarası + meşale/davul) ---------------- */
const benAvatar = new THREE.Group(); benAvatar.visible = false; S.statGrubu.add(benAvatar);
const parcalar = {};
const armaGorsel = new Image(); armaGorsel.src = 'arma.png';
const bayrakDoku = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 80; const x = c.getContext('2d');
  for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f2ef' : '#151517'; x.fillRect(i * 16, 0, 16, 80); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const a = new Image(); a.onload = () => { x.drawImage(a, 64 - 22, 40 - 36, 44, 72); t.needsUpdate = true; }; a.src = 'arma.png'; return t; })();

let kendiDoku = null;
function avatarKur() {
  benAvatar.clear(); for (const k in parcalar) delete parcalar[k];
  if (kendiDoku) { kendiDoku.onT?.dispose(); kendiDoku.arkaT?.dispose(); kendiDoku = null; }
  const G = gorunumAl(ben?.uid), forma = renkOf('f', G.f), ten = renkOf('t', G.t), sac = renkOf('s', G.s);
  const mat = c => new THREE.MeshStandardMaterial({color: c, roughness: 0.75});

  const ozelStil = ['cubuk', 'armali', 'armalib', 'ikiye', 'kalin', 'altin', 'retro'].includes(G.f) || !!(G.num || G.ad);
  let formaMat = mat(forma), kolMat = [formaMat, formaMat];
  if (ozelStil) {
    kendiDoku = formaYuzeyleriYap(THREE, { stil: G.f, num: G.num, arkaYazi: G.ad, armaImg: armaGorsel });
    const on = new THREE.MeshStandardMaterial({map: kendiDoku.onT, roughness: 0.75});
    const arka = new THREE.MeshStandardMaterial({map: kendiDoku.arkaT, roughness: 0.75});
    const yanRenk = ['beyaz', 'armalib', 'kollu', 'retro'].includes(G.f) ? '#f2f2ef' : '#151517';
    const yan = mat(yanRenk);
    formaMat = [yan, yan, yan, yan, on, arka];
    kolMat = G.f === 'ikiye' ? [mat('#f2f2ef'), mat('#151517')] : G.f === 'kollu' ? [mat('#151517'), mat('#151517')] : G.f === 'altin' ? [mat('#141416'), mat('#141416')] : [yan, yan];
  } else if (G.f === 'kollu') kolMat = [mat('#151517'), mat('#151517')];

  const kutu = (w, h, d, m, x, y, z, ust = benAvatar) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof m === 'string' ? mat(m) : m); o.position.set(x, y, z); ust.add(o); return o; };
  const govde = new THREE.Group(); benAvatar.add(govde); parcalar.govde = govde;
  kutu(0.34, 0.14, 0.42, PANT, 0, YS + 0.07, 0.15, govde); kutu(0.3, 0.4, 0.12, PANT, 0, YS - 0.13, 0.37, govde);
  kutu(0.11, 0.08, 0.2, '#111', -0.08, YS - 0.32, 0.42, govde); kutu(0.11, 0.08, 0.2, '#111', 0.08, YS - 0.32, 0.42, govde);
  kutu(0.38, 0.48, 0.24, formaMat, 0, YS + 0.37, -0.04, govde);
  if (!ozelStil) kutu(0.39, 0.06, 0.25, G.f === 'siyah' ? '#f2f2ef' : '#151517', 0, YS + 0.5, -0.04, govde);

  const kafa = new THREE.Group(); kafa.position.set(0, YS + 0.68, -0.04); govde.add(kafa); parcalar.kafa = kafa;
  kutu(0.26, 0.28, 0.26, ten, 0, 0, 0, kafa); kutu(0.045, 0.05, 0.02, '#15100c', -0.06, 0.02, 0.131, kafa); kutu(0.045, 0.05, 0.02, '#15100c', 0.06, 0.02, 0.131, kafa);
  kutu(0.08, 0.02, 0.02, '#8a3b30', 0, -0.07, 0.131, kafa);
  if (sac) { kutu(0.28, 0.08, 0.28, sac, 0, 0.15, -0.01, kafa); if (G.s === 'uzun' || G.s === 'kizil') kutu(0.28, 0.32, 0.07, sac, 0, -0.02, -0.15, kafa); else kutu(0.28, 0.14, 0.06, sac, 0, 0.07, -0.13, kafa); }

  if (G.x === 'bere') { kutu(0.29, 0.13, 0.29, '#151517', 0, 0.17, 0, kafa); kutu(0.3, 0.05, 0.3, '#f2f2ef', 0, 0.11, 0, kafa); kutu(0.09, 0.09, 0.09, '#f2f2ef', 0, 0.28, 0, kafa); }
  if (G.x === 'gozluk') {
    kutu(0.09, 0.065, 0.03, '#111113', -0.065, 0.025, 0.135, kafa);
    kutu(0.09, 0.065, 0.03, '#111113', 0.065, 0.025, 0.135, kafa);
    kutu(0.04, 0.02, 0.02, '#333', 0, 0.03, 0.136, kafa);
  }
  if (G.x === 'atki') { kutu(0.36, 0.09, 0.3, '#151517', 0, YS + 0.6, -0.03, govde); kutu(0.1, 0.32, 0.04, '#f2f2ef', 0.1, YS + 0.4, 0.1, govde); kutu(0.1, 0.08, 0.05, '#151517', 0.1, YS + 0.22, 0.1, govde); }
  if (G.x === 'davul') {
    const dM = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 16), new THREE.MeshStandardMaterial({color: '#151517', roughness: 0.6}));
    dM.position.set(0, YS + 0.28, 0.22); govde.add(dM);
    const ust = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.02, 16), new THREE.MeshStandardMaterial({color: '#f5f2e9'}));
    ust.position.set(0, YS + 0.39, 0.22); govde.add(ust);
  }

  for (const sx of [-1, 1]) {
    const kol = new THREE.Group(); kol.position.set(sx * 0.25, YS + 0.55, -0.02); govde.add(kol);
    kutu(0.11, 0.34, 0.12, kolMat[sx < 0 ? 0 : 1], 0, -0.16, 0, kol); kutu(0.1, 0.1, 0.1, ten, 0, -0.36, 0, kol);
    kol.rotation.x = -0.55; parcalar[sx < 0 ? 'kolL' : 'kolR'] = kol;
  }
  if (G.x === 'davul') {
    kutu(0.02, 0.28, 0.02, '#d4a373', 0, -0.44, 0.1, parcalar.kolL);
    kutu(0.02, 0.28, 0.02, '#d4a373', 0, -0.44, 0.1, parcalar.kolR);
  }
  if (G.x === 'bayrak') { const sap = new THREE.Group(); sap.position.set(0, -0.36, 0); parcalar.kolR.add(sap);
    kutu(0.03, 1.5, 0.03, '#2a2f40', 0, 0.7, 0, sap);
    const b = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.56, 8, 1), new THREE.MeshStandardMaterial({map: bayrakDoku, side: THREE.DoubleSide, roughness: 0.8})); b.position.set(0.47, 1.18, 0); sap.add(b); parcalar.bayrak = b; }
  if (G.x === 'mesale') {
    const sap = new THREE.Group(); sap.position.set(0, -0.36, 0); parcalar.kolR.add(sap);
    kutu(0.04, 0.38, 0.04, '#2b2b2e', 0, 0.18, 0, sap);
    const alev = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({color: '#ff3b30'}));
    alev.position.set(0, 0.41, 0); sap.add(alev); parcalar.mesaleAlev = alev;
    const isikM = new THREE.PointLight(0xff4528, 8, 8, 1.5); isikM.position.set(0, 0.48, 0); sap.add(isikM);
  }
  { const isik = new THREE.PointLight(0xfff1d6, 6, 6, 1.6); isik.position.set(0, 1.6, 1.4); benAvatar.add(isik); }
}
armaGorsel.addEventListener('load', () => { if (benN) avatarKur(); });

function benAvatarYerlestir() {
  benAvatar.visible = !!benN;
  if (!benN) return; const k = S.koltuklar[nIndeks(benN)];
  benAvatar.position.set(k.x, k.y + 0.25, k.z); benAvatar.rotation.set(0, k.ry, 0);
}

let hareket = null;
const HAREKET = {selam: ['👋', 'El salla'], alkis: ['👏', 'Alkış'], zipla: ['🦘', 'Zıpla'], gol: ['🙌', 'Gol!'], atki: ['🧣', 'Atkı salla'], davul: ['🥁', 'Davul'], otur: ['🪑', 'Otur']};
function hareketBaslat(h) { hareket = {h, t0: performance.now() / 1000}; }

window.__KARE.push(t => {
  if (!benAvatar.visible) return; const s = t / 1000, P = parcalar; if (!P.kolL) return;
  const G = gorunumAl(ben?.uid), varsayilanKol = G.x === 'kollar' ? -2.6 : -0.55;
  let kL = varsayilanKol, kR = (G.x === 'bayrak' || G.x === 'mesale') ? -2.4 : varsayilanKol, zL = 0, zR = 0, y = 0, egim = 0;
  if (hareket) { const d = s - hareket.t0, h = hareket.h;
    if (d > 3.2) hareket = null;
    else if (h === 'selam') { kR = -2.7; zR = -0.35 + 0.45 * Math.sin(d * 11); }
    else if (h === 'alkis') { kL = kR = -1.25; zL = 0.55 + 0.35 * Math.sin(d * 18); zR = -zL; }
    else if (h === 'zipla') { y = 0.55 * Math.abs(Math.sin(d * 5.9)) * Math.max(0, 1 - d / 3.2); kL = kR = -2.5; }
    else if (h === 'gol') { kL = kR = -2.9; zL = 0.35; zR = -0.35; y = 0.35 * Math.abs(Math.sin(d * 4)); egim = -0.15; }
    else if (h === 'atki') { kL = kR = -2.75; zL = 0.25 + 0.3 * Math.sin(d * 9); zR = -0.25 + 0.3 * Math.sin(d * 9); }
    else if (h === 'davul') { kL = -1.25 + 0.35 * Math.sin(d * 16); kR = -1.25 - 0.35 * Math.sin(d * 16); }
  } else { y = 0.02 * Math.sin(s * 2.1); }

  if (benN && dalgaT0.value > 0) {
    const kt = S.koltuklar[nIndeks(benN)].t;
    const df = ((kt % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) / (Math.PI * 2);
    const dw = s - dalgaT0.value - df * 3.8;
    if (dw > 0 && dw < 1.1) { y += 0.65 * Math.sin(dw / 1.1 * Math.PI); kL = kR = -2.8; }
  }

  P.kolL.rotation.x = kL; P.kolR.rotation.x = kR; P.kolL.rotation.z = zL; P.kolR.rotation.z = zR; P.govde.position.y = y; P.govde.rotation.x = egim;
  if (P.bayrak) { const pa = P.bayrak.geometry.attributes.position; for (let j = 0; j < pa.count; j++) { const x = pa.getX(j); pa.setZ(j, Math.sin(s * 5.5 + x * 4) * 0.07 * (x + 0.45)); } pa.needsUpdate = true; }
  if (P.mesaleAlev) { const sc = 0.85 + 0.3 * Math.sin(s * 18); P.mesaleAlev.scale.set(sc, 1.1 + sc * 0.3, sc); }
});

/* ---------------- durum ---------------- */
const koltuk = new Map();
const uidN = new Map();
const cevrimici = new Set();
let ben = null, benN = null, benAd = null, yonetici = false;
const AYAR = {
  ortam: 'gunduz', duyuru: '', sohbetKapali: false, isci: true, sulama: true, sahaIsik: true,
  isik: false, arma: false, fisek: false, ses: 0, parca: 'efkar',
  gol: 0, dalga: 0, tifo: 'yok', mac: null, localar: null, pankartlar: null,
};
const figSira = [];
const nFig = new Map();
const SIFIR = new THREE.Vector3(0, 0, 0), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3(1, 1, 1), renk = new THREE.Color(), renk2 = new THREE.Color();

function figMatris(n, j) {
  const k = S.koltuklar[nIndeks(n)], gizli = n === benN;
  e3.set(0, k.ry, 0); q.setFromEuler(e3); m4.compose(v3.set(k.x, k.y + 0.25, k.z), q, gizli ? SIFIR : s3);
  GOVDE.setMatrixAt(j, m4); KAFA.setMatrixAt(j, m4);
  aciAtt.array[j] = k.t; aciAtt.needsUpdate = true;
}
function figEkle(n) {
  if (nFig.has(n)) return; if (nIndeks(n) === undefined) return;
  const j = GOVDE.count; GOVDE.count++; KAFA.count++; figSira[j] = n; nFig.set(n, j);
  figMatris(n, j); figGuncelle(n); GOVDE.instanceMatrix.needsUpdate = KAFA.instanceMatrix.needsUpdate = true;
}
function figSil(n) {
  const j = nFig.get(n); if (j === undefined) return; const son = GOVDE.count - 1, sn = figSira[son];
  if (j !== son) { for (const M of [GOVDE, KAFA]) { M.getMatrixAt(son, m4); M.setMatrixAt(j, m4); M.getColorAt(son, renk); M.setColorAt(j, renk); }
    canliAtt.array[j] = canliAtt.array[son]; ziplaAtt.array[j] = ziplaAtt.array[son]; aciAtt.array[j] = aciAtt.array[son]; figSira[j] = sn; nFig.set(sn, j); }
  nFig.delete(n); GOVDE.count--; KAFA.count--;
  GOVDE.instanceMatrix.needsUpdate = KAFA.instanceMatrix.needsUpdate = true; GOVDE.instanceColor.needsUpdate = KAFA.instanceColor.needsUpdate = true; canliAtt.needsUpdate = ziplaAtt.needsUpdate = aciAtt.needsUpdate = true;
}
function figGuncelle(n) {
  const j = nFig.get(n); if (j === undefined) return; const kk = koltuk.get(n); const canli = !!(kk && cevrimici.has(kk.u));
  const G = gorunumAl(kk?.u);
  if (canli) { renk.set(renkOf('f', G.f)); renk2.set(renkOf('t', G.t)); } else { renk.set(0x5d5f63); renk2.set(0x8b8b8b); }
  GOVDE.setColorAt(j, renk); KAFA.setColorAt(j, renk2); canliAtt.array[j] = canli ? 1 : 0;
  GOVDE.instanceColor.needsUpdate = KAFA.instanceColor.needsUpdate = true; canliAtt.needsUpdate = true;
}
function ziplat(n) { const j = nFig.get(n); if (j === undefined) return; ziplaAtt.array[j] = zaman.value; ziplaAtt.needsUpdate = true; }

let noktaZ = null;
function noktalariCiz() {
  clearTimeout(noktaZ); noktaZ = setTimeout(() => {
    let c = 0;
    for (const uid of cevrimici) { const n = uidN.get(uid); if (!n || c >= 4000) continue; const k = S.koltuklar[nIndeks(n)];
      m4.makeTranslation(k.x, k.y + 1.55, k.z); nokta.setMatrixAt(c++, m4); }
    nokta.count = c; nokta.instanceMatrix.needsUpdate = true;
    $('uCanli').textContent = cevrimici.size.toLocaleString('tr-TR');
    S.duvarAyarla?.({ canliSay: cevrimici.size, uyeSay: koltuk.size });
  }, 120);
}
function sayaclar() {
  $('uUye').textContent = koltuk.size.toLocaleString('tr-TR');
  S.duvarAyarla?.({ canliSay: cevrimici.size, uyeSay: koltuk.size });
}

/* ---------------- isim ve hareket etiketleri ---------------- */
const ISIM_N = 14, isimEl = [], etiketKap = document.createElement('div'); etiketKap.id = 'uIsimler'; document.body.appendChild(etiketKap);
for (let j = 0; j < ISIM_N; j++) { const d = document.createElement('div'); d.className = 'u-isim'; etiketKap.appendChild(d); isimEl.push(d); }
const emojiler = new Map();
let isimListe = [], isimZ = 0; const _p = new THREE.Vector3();
const dunya = n => { const k = S.koltuklar[nIndeks(n)]; return _p.set(k.x, k.y + S.statGrubu.position.y, k.z); };
function isimleriSec() {
  isimListe = []; const cp = S.cam.position; if (!S.fp && cp.distanceTo(S.ctl.target) > 160) { if (benN) isimListe.push(benN); return; }
  const aday = []; for (const n of koltuk.keys()) { const d = dunya(n).distanceToSquared(cp); if (d < 70 * 70) aday.push([d - (cevrimici.has(koltuk.get(n).u) ? 900 : 0), n]); }
  aday.sort((a, b) => a[0] - b[0]); if (S.fp) { const i = aday.findIndex(a => a[1] === benN); if (i >= 0) aday.splice(i, 1); } else if (benN && !aday.some(a => a[1] === benN)) isimListe.push(benN);
  const tut = [];
  for (const [, n] of aday) { if (isimListe.length >= ISIM_N) break; dunya(n).y += 1.4; _p.project(S.cam); if (_p.z > 1 || Math.abs(_p.x) > 1 || Math.abs(_p.y) > 1) continue;
    const sx = (_p.x + 1) / 2 * innerWidth, sy = (1 - _p.y) / 2 * innerHeight; if (sy < 120 || sy > innerHeight - 90) continue;
    if (tut.some(([x, y]) => Math.abs(x - sx) < 90 && Math.abs(y - sy) < 20)) continue; tut.push([sx, sy]); isimListe.push(n); }
}
window.__KARE.push(t => {
  if (t - isimZ > 250) { isimZ = t; isimleriSec(); }
  for (let j = 0; j < ISIM_N; j++) { const d = isimEl[j], n = isimListe[j];
    if (n === undefined) { d.style.display = 'none'; continue; }
    dunya(n).y += (n === benN ? 2.0 : 1.45); _p.project(S.cam); if (_p.z > 1) { d.style.display = 'none'; continue; }
    const kk = koltuk.get(n); if (!kk) { d.style.display = 'none'; continue; }
    d.style.display = 'block'; d.style.left = ((_p.x + 1) / 2 * innerWidth) + 'px'; d.style.top = ((1 - _p.y) / 2 * innerHeight) + 'px';
    const ad = kk.a + (n === benN ? ' · SEN' : ''); if (d.textContent !== ad) d.textContent = ad;
    d.classList.toggle('ben', n === benN); d.classList.toggle('kapali', !cevrimici.has(kk.u) && n !== benN); }
  for (const [n, o] of emojiler) { const yas = (t - o.t0) / 1000; if (yas > 3 || !koltuk.has(n)) { o.el.remove(); emojiler.delete(n); continue; }
    dunya(n).y += 2.0 + yas * 0.5; _p.project(S.cam); if (_p.z > 1) { o.el.style.display = 'none'; continue; }
    o.el.style.display = 'block'; o.el.style.left = ((_p.x + 1) / 2 * innerWidth) + 'px'; o.el.style.top = ((1 - _p.y) / 2 * innerHeight) + 'px'; o.el.style.opacity = String(Math.min(1, 3 - yas)); }
});

/* sohbet baloncuğu */
const balonlar = new Map();
const BALON_N = 8, BALON_UZAT = +(new URLSearchParams(location.search).get('balon') || 1);
let balonHazir = false;
function balonGoster(id, v) {
  const n = +v.k; if (!n || !koltuk.has(n) || balonlar.has(id)) return;
  for (const [bid, o] of balonlar) if (o.n === n) { o.el.remove(); balonlar.delete(bid); }
  while (balonlar.size >= BALON_N) { const [bid, o] = balonlar.entries().next().value; o.el.remove(); balonlar.delete(bid); }
  const el = document.createElement('div'); el.className = 'u-balon' + (n === benN ? ' ben' : ''); const sp = document.createElement('span'); sp.textContent = v.m; el.appendChild(sp); etiketKap.appendChild(el);
  balonlar.set(id, {n, el, t0: null, sure: Math.min(9, 4 + v.m.length / 18) * BALON_UZAT});
}
function balonSil(id) { const o = balonlar.get(id); if (o) { o.el.remove(); balonlar.delete(id); } }
window.__KARE.push(t => {
  for (const [id, o] of balonlar) { if (o.t0 === null) o.t0 = t; if (S.fp && o.n === benN) { o.el.style.display = 'none'; continue; } const yas = (t - o.t0) / 1000; if (yas > o.sure || !koltuk.has(o.n)) { o.el.remove(); balonlar.delete(id); continue; }
    dunya(o.n).y += (o.n === benN ? 2.0 : 1.45); const uz = _p.distanceTo(S.cam.position); _p.project(S.cam);
    if (_p.z > 1 || Math.abs(_p.x) > 1.05 || Math.abs(_p.y) > 1.05 || uz > 220) { o.el.style.display = 'none'; continue; }
    o.el.style.display = 'block'; o.el.style.left = ((_p.x + 1) / 2 * innerWidth) + 'px'; o.el.style.top = ((1 - _p.y) / 2 * innerHeight - 26) + 'px';
    o.el.style.opacity = String(Math.min(1, (o.sure - yas) * 2, yas * 6)); o.el.style.zIndex = String(5 + Math.round(1000 - uz)); }
});
function emojiGoster(n, h) { const e = HAREKET[h]; if (!e) return; emojiler.get(n)?.el.remove(); const el = document.createElement('div'); el.className = 'u-emoji'; el.textContent = e[0]; etiketKap.appendChild(el); emojiler.set(n, {el, t0: performance.now()}); }

/* ---------------- koltuk kartı ekleri (güvenli DOM) ---------------- */
window.__BILET_DOM = (biletEl, i) => {
  const n = indeksN[i], kk = koltuk.get(n);
  if (!kk) {
    const info = document.createElement('div');
    info.style.cssText = 'margin-top:6px;font:700 12px system-ui;opacity:.8';
    info.textContent = `Boş koltuk · no ${n.toLocaleString('tr-TR')}`;
    biletEl.appendChild(info);
    if (benN) {
      const b = document.createElement('button');
      b.dataset.gec = String(n);
      b.style.cssText = 'margin-top:8px;width:100%;font:800 13px system-ui;padding:9px;border-radius:9px;border:0;background:#e30a17;color:#fff;pointer-events:auto;cursor:pointer';
      b.textContent = '🪑 Buraya geç';
      biletEl.appendChild(b);
    } else if (!ben) {
      const sm = document.createElement('div');
      sm.style.cssText = 'font:600 11px system-ui;opacity:.7;margin-top:4px';
      sm.textContent = 'Kayıt olunca buraya oturabilirsin.';
      biletEl.appendChild(sm);
    }
    return;
  }
  const canli = cevrimici.has(kk.u) || n === benN;
  const adDiv = document.createElement('div');
  adDiv.style.cssText = 'margin-top:8px;font:800 15px system-ui';
  adDiv.textContent = kk.a + (n === benN ? ' (sen)' : '');
  const dur = document.createElement('div');
  dur.style.cssText = `font:700 12px system-ui;color:${canli ? '#20e36a' : '#999'}`;
  dur.textContent = canli ? '● Şu an statta' : '○ Çevrimdışı';
  biletEl.append(adDiv, dur);
  if (canli && n !== benN && kk.u && typeof DUELLO !== 'undefined') {
    const bd = document.createElement('button');
    bd.style.cssText = 'margin-top:6px;width:100%;font:800 12.5px system-ui;padding:7px;border-radius:9px;border:0;background:#e30a17;color:#fff;pointer-events:auto;cursor:pointer';
    bd.textContent = '⚔️ Meydan Oku';
    bd.onclick = () => DUELLO.meydanOkuKisi({uid: kk.u, ad: kk.a});
    biletEl.appendChild(bd);
  }
};

/* ---------------- veritabanı dinleyicileri ---------------- */
const kRef = ref(db, 'koltuk');
onChildAdded(kRef, s => { const n = +s.key, v = s.val(); koltuk.set(n, v); uidN.set(v.u, n); figEkle(n); sayaclar(); if (cevrimici.has(v.u)) noktalariCiz(); });
onChildRemoved(kRef, s => { const n = +s.key, v = s.val(); koltuk.delete(n); if (uidN.get(v.u) === n) uidN.delete(v.u); figSil(n); sayaclar(); noktalariCiz(); });
let DUELLO = null;
const cRef = ref(db, 'cevrimici');
onChildAdded(cRef, s => { cevrimici.add(s.key); const n = uidN.get(s.key); if (n) figGuncelle(n); noktalariCiz(); DUELLO?.yenile?.(); });
onChildRemoved(cRef, s => { cevrimici.delete(s.key); const n = uidN.get(s.key); if (n) figGuncelle(n); noktalariCiz(); DUELLO?.yenile?.(); });
const susturulan = new Set();
onValue(ref(db, 'susturulan'), s => { susturulan.clear(); s.forEach(c => { susturulan.add(c.key); }); yazmaDurumu(); if (typeof yonetimCiz === 'function') yonetimCiz(); });

const gRef = ref(db, 'gorunum');
const gorunumYaz = s => { gorunum.set(s.key, s.val() || {}); const n = uidN.get(s.key); if (n) figGuncelle(n); if (ben && s.key === ben.uid) { avatarKur(); benAvatarYerlestir(); } };
onChildAdded(gRef, gorunumYaz); onChildChanged(gRef, gorunumYaz);
const hRef = ref(db, 'hareket');
const hareketAl = s => { const v = s.val(); if (!v || !v.h) return; if (Math.abs(Date.now() - v.t) > 8000) return; const n = uidN.get(s.key); if (!n) return;
  emojiGoster(n, v.h); if (ben && s.key === ben.uid) return; if (['zipla', 'gol', 'selam', 'atki', 'alkis', 'davul'].includes(v.h)) ziplat(n); };
onChildAdded(hRef, hareketAl); onChildChanged(hRef, hareketAl);

/* ---------------- kendi koltuğun & dolap ---------------- */
let oncekiBenN = null;
function benYenile() {
  for (const n of [oncekiBenN, benN]) { if (n == null) continue; const j = nFig.get(n); if (j !== undefined) { figMatris(n, j); figGuncelle(n); } }
  GOVDE.instanceMatrix.needsUpdate = KAFA.instanceMatrix.needsUpdate = true; oncekiBenN = benN;
  avatarKur(); benAvatarYerlestir();
  $('uGiydirBtn').style.display = benN ? 'block' : 'none';
  $('uHareket').classList.toggle('ac', !!benN);
  if (benN) {
    S.kameraEkle('kamGoz', '👀 Gözümden', () => S.gozumden(nIndeks(benN), gir => { benAvatar.visible = !gir && !!benN; }));
    S.kameraEkle('kamYer', '🙋 Yerim', () => S.yerim(nIndeks(benN)));
  } else { S.kameraSil('kamYer'); S.kameraSil('kamGoz'); }
}

$('uHareket').innerHTML = Object.entries(HAREKET).filter(([h]) => h !== 'otur').map(([h, [e, ad]]) => `<button data-h="${h}" title="${ad}">${e}</button>`).join('');
let sonHareket = 0;
$('uHareket').onclick = async e => { const h = e.target.closest('button')?.dataset.h; if (!h || !benN) return;
  hareketBaslat(h); emojiGoster(benN, h);
  if (h === 'davul') S.sesEfekt?.davulSesi?.();
  if (Date.now() - sonHareket < 2500) return; sonHareket = Date.now();
  try { await set(ref(db, 'hareket/' + ben.uid), {h, t: serverTimestamp()}); } catch (er) {} };

async function gorunumKaydet(yeni) {
  if (!ben) return;
  gorunum.set(ben.uid, yeni);
  try { localStorage.setItem('oa_gorunum_ek_' + ben.uid, JSON.stringify({num: yeni.num || '', ad: yeni.ad || ''})); } catch (_) {}
  avatarKur(); benAvatarYerlestir(); figGuncelle(benN); dolapCiz();
  try {
    await set(ref(db, 'gorunum/' + ben.uid), yeni);
  } catch (_) {
    // Katı RTDB kuralları ekstra alanları engellerse temel {f,t,s,x} senkronlanır
    try { await set(ref(db, 'gorunum/' + ben.uid), {f: yeni.f, t: yeni.t, s: yeni.s, x: yeni.x}); } catch (er) { toast('Kaydedilemedi.'); }
  }
}

function dolapCiz() {
  const G = gorunumAl(ben?.uid);
  $('uFormaNo').value = G.num || '';
  $('uFormaYazi').value = G.ad || '';
  for (const tur of ['f', 't', 's', 'x']) { const el = $('uS_' + tur); el.textContent = '';
    for (const [deger, ad, c] of DOLAP[tur]) { const b = document.createElement('button');
      if (tur === 'f' || tur === 't') { b.style.background = {cubuk: 'repeating-linear-gradient(90deg,#151517 0 6px,#f2f2ef 6px 12px)', kalin: 'repeating-linear-gradient(90deg,#f2f2ef 0 14px,#151517 14px 28px)', ikiye: 'linear-gradient(90deg,#151517 50%,#f2f2ef 50%)',
          kollu: 'linear-gradient(90deg,#151517 0 22%,#f2f2ef 22% 78%,#151517 78%)', armali: '#151517 url(arma.png) center/14px no-repeat', armalib: '#f2f2ef url(arma.png) center/14px no-repeat',
          altin: 'linear-gradient(135deg,#141416,#d4af37)', retro: 'linear-gradient(90deg,#ece6d6 0 40%,#17171a 40% 60%,#ece6d6 60%)'}[deger] || c; b.title = ad; }
      else { b.textContent = ad; if (c) { b.style.background = c; b.style.color = '#fff'; } }
      b.classList.toggle('sec', G[tur] === deger);
      b.onclick = () => gorunumKaydet(Object.assign({}, G, {[tur]: deger}));
      el.appendChild(b); } }
}
$('uFormaKaydet').onclick = () => {
  if (!ben) return;
  const num = $('uFormaNo').value.replace(/\D/g, '').slice(0, 2);
  const ad = $('uFormaYazi').value.trim().slice(0, 12);
  if (ad && !temizMi(ad)) return toast('Forma ismi uygun değil.');
  gorunumKaydet(Object.assign({}, gorunumAl(ben.uid), {num, ad}));
  toast('Forma baskısı uygulandı!');
};
$('uGiydirBtn').onclick = () => { if (!benN) return; dolapCiz(); ac('uDolap'); ac('uSohbet', false); S.koltugaYakin(nIndeks(benN)); };
$('uDolapKapat').onclick = () => ac('uDolap', false);
$('uKoltukDegis').onclick = () => { ac('uDolap', false); toast('Boş bir koltuğa dokun, kartta "Buraya geç"e bas.', 4500); S.ucusGit(new THREE.Vector3(0, -6, 0), new THREE.Vector3(0, 70, -110), 1800, 20); };

async function koltugaGec(n) {
  if (!benN || !ben) return; if (koltuk.has(n)) { toast('Bu koltuk dolu.'); return; } if (n === benN) return;
  const eski = benN;
  try { await update(ref(db), {['koltuk/' + eski]: null, ['koltuk/' + n]: {u: ben.uid, a: benAd}, ['uye/' + ben.uid]: String(n)}); }
  catch (e) { toast('Geçilemedi: koltuk az önce dolmuş olabilir.'); return; }
  benN = n; benYenile(); varlikBaslat(); toast('Yeni koltuğun hazır 🪑'); S.gozumden(nIndeks(n), gir => { benAvatar.visible = !gir && !!benN; });
}
document.getElementById('bilet').addEventListener('click', e => { const b = e.target.closest('[data-gec]'); if (b) koltugaGec(+b.dataset.gec); });

/* ---------------- figüre dokununca koltuk kartı ---------------- */
{ const ray = new THREE.Raycaster(), m = new THREE.Vector2(); let bas = null; const cv = document.getElementById('c');
  cv.addEventListener('pointerdown', e => bas = [e.clientX, e.clientY]);
  cv.addEventListener('pointerup', e => { if (S.PENALTI?.aktif || !bas || Math.hypot(e.clientX - bas[0], e.clientY - bas[1]) > 6) return;
    m.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(m, S.cam);
    const hedef = GOVDE.visible ? [GOVDE, KAFA] : [GOVDE_S, KAFA_S]; const h = ray.intersectObjects(hedef)[0];
    const hb = benAvatar.visible ? ray.intersectObject(benAvatar, true)[0] : null;
    if (hb && (!h || hb.distance < h.distance)) { S.biletGoster(nIndeks(benN)); return; }
    if (h) { const n = figSira[h.instanceId]; if (n) S.biletGoster(nIndeks(n)); } }); }

/* ---------------- çevrimiçi durumu ---------------- */
let varlikDinle = null, varlikKendi = null, bagli = false, varlikYaziyor = false;
let varlikDeneme = 0, varlikZ = null;
async function varlikYaz() {
  if (!bagli || !ben || !benN || varlikYaziyor) return; varlikYaziyor = true; clearTimeout(varlikZ);
  const r = ref(db, 'cevrimici/' + ben.uid);
  try { await onDisconnect(r).remove(); await set(r, serverTimestamp()); varlikDeneme = 0; sonGorYaz(); }
  catch (e) { console.warn('varlık', e); varlikDeneme++; varlikZ = setTimeout(varlikYaz, Math.min(30000, 800 * 2 ** Math.min(varlikDeneme, 6))); }
  varlikYaziyor = false;
}
// son görülme: giriş (g) şimdi, çıkış (c) bağlantı kopunca sunucu yazar. Yalnız yönetici okur. Hata olursa varlığı bozmaz.
async function sonGorYaz() {
  if (!ben) return; const k = 'sonGorulme/' + ben.uid;
  try { await onDisconnect(ref(db, k + '/c')).set(serverTimestamp()); await update(ref(db, k), {g: serverTimestamp()}); } catch (e) { console.warn('son görülme', e); }
}
function varlikBaslat() {
  if (varlikDinle) varlikDinle(); if (varlikKendi) varlikKendi();
  varlikDinle = onValue(ref(db, '.info/connected'), s => { bagli = !!s.val(); if (bagli) varlikYaz(); });
  varlikKendi = onValue(ref(db, 'cevrimici/' + ben.uid), s => { if (!s.exists()) { clearTimeout(varlikZ); varlikZ = setTimeout(varlikYaz, 400); } });
}
async function varlikBitir() { clearTimeout(varlikZ); varlikDeneme = 0; if (varlikDinle) { varlikDinle(); varlikDinle = null; } if (varlikKendi) { varlikKendi(); varlikKendi = null; } bagli = false; if (ben) { try { await remove(ref(db, 'cevrimici/' + ben.uid)); } catch (e) {}
  if (benN) { const c = ref(db, 'sonGorulme/' + ben.uid + '/c'); try { await onDisconnect(c).cancel(); await set(c, serverTimestamp()); } catch (e) {} } } }

/* ---------------- 12. Adam site bağı: site oturumu = stadyum girişi; maç modu ---------------- */
// Site (onikinciadam.net) /sozluk?stad=durum: girdi mi, koltuğu, maç modu. /sozluk?stad=giris: Firebase custom token (uid site_<id>).
const SITE = {durum: null, giris: null, bekliyor: true, deniyor: false};
const siteUid = u => !!(u && String(u.uid).startsWith('site_'));
const macAcik = () => !!SITE.durum?.macModu?.acik;
async function siteDurumAl() {
  try { const r = await fetch('/sozluk?stad=durum', {credentials: 'same-origin', cache: 'no-store'}); return r.ok ? await r.json() : null; } catch (e) { return null; }
}
async function siteIstek(tur) {
  const r = await fetch('/sozluk?stad=' + tur, {method: 'POST', credentials: 'same-origin', cache: 'no-store', headers: {'X-Requested-With': 'XMLHttpRequest'}});
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.mesaj || 'Site bağlantısı kurulamadı.');
  return j;
}
async function siteBagla() {
  const d = SITE.durum, u = auth.currentUser;
  if (!d) return;
  if (siteUid(u) && (!d.girdi || u.uid !== d.ben?.uid)) { await varlikBitir(); await signOut(auth); return siteBagla(); } // siteden çıkmış ya da başka hesap
  if (!d.girdi || !d.kurulum || SITE.deniyor) return;
  if (u && (u.uid === d.ben?.uid || (u.email === YONETICI_EPOSTA && u.emailVerified))) return; // yönetici kendi Google hesabıyla kalabilir
  SITE.deniyor = true;
  try { SITE.giris = await siteIstek('giris'); await signInWithCustomToken(auth, SITE.giris.token); }
  catch (e) { console.warn('site girişi', e); toast(String(e.message || e).replace('Firebase: ', ''), 4000); }
  finally { SITE.deniyor = false; }
}
async function siteKoltukAl(u) {
  // Koltuğu site verir (sunucu Firebase'e yazdıysa uye/ zaten vardır). Yoksa burada alınır; doluysa site yenisini verir.
  for (let deneme = 0; deneme < 3 && ben === u; deneme++) {
    try {
      if (!SITE.giris) SITE.giris = await siteIstek('giris');
      const n = +SITE.giris.n, ad = SITE.giris.ad;
      await update(ref(db), {['koltuk/' + n]: {u: u.uid, a: ad}, ['uye/' + u.uid]: String(n)});
      benN = n; benAd = ad; koltugumOldu(); kapiSon = ''; return;
    } catch (e) {
      if (!String(e).includes('PERMISSION_DENIED')) { toast('Koltuk alınamadı: ' + String(e.message || e).replace('Firebase: ', ''), 4000); return; }
      try { SITE.giris = await siteIstek('dolu'); } catch (er) { toast(String(er.message || er), 4000); return; }
    }
  }
}
function macModuCiz() {
  let el = $('uMacModu');
  if (!el) { el = document.createElement('div'); el.id = 'uMacModu';
    el.style.cssText = 'position:fixed;left:50%;bottom:calc(10px + env(safe-area-inset-bottom));transform:translateX(-50%);z-index:30;background:rgba(12,12,13,.85);border:1px solid #333;border-radius:999px;padding:5px 12px;font:700 11px system-ui;color:#ddd;pointer-events:none;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis';
    document.body.appendChild(el); }
  const mm = SITE.durum?.macModu;
  if (!mm || !stadaGirdi) { el.style.display = 'none'; return; }
  el.style.display = '';
  el.style.borderColor = mm.acik ? '#e30a17' : '#333';
  el.textContent = mm.acik ? ('🔴 Maç modu açık' + (mm.mac ? ' · ' + mm.mac.ad : ''))
    : ('Maç modu kapalı' + (mm.sonraki ? ' · sıradaki: ' + mm.sonraki.ad + ' ' + mm.sonraki.yazi + ' (1 saat önce açılır)' : ''));
}
async function siteYenile() {
  const once = JSON.stringify(SITE.durum?.macModu || null);
  const d = await siteDurumAl(); if (d && d.ok) SITE.durum = d;
  await siteBagla();
  if (JSON.stringify(SITE.durum?.macModu || null) !== once && sonAyar) ayarIsle(sonAyar); // maç modu değişti: skorbord/şovlar yeniden
  macModuCiz();
}

/* ---------------- giriş ---------------- */
$('uSiteGiris').onclick = () => { location.href = SITE.durum?.giris || '/'; };
$('uSiteKayit').onclick = () => { location.href = SITE.durum?.kayit || '/register'; };
$('uGirisBtn').onclick = () => { if (ben) { hesapAc(); } else ac('uGiris'); };
$('uGirisKapat').onclick = () => ac('uGiris', false);
document.querySelectorAll('.uKvkkAc').forEach(a => a.onclick = e => { e.preventDefault(); ac('uKvkk'); });
$('uKvkkKapat').onclick = () => ac('uKvkk', false);
const HATA = {'auth/invalid-email': 'E-posta geçersiz.', 'auth/missing-password': 'Şifre yaz.', 'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
  'auth/email-already-in-use': 'Bu e-posta zaten kayıtlı; Giriş yap\'a bas.', 'auth/invalid-credential': 'E-posta ya da şifre yanlış.', 'auth/user-not-found': 'Bu e-postayla kayıt yok.',
  'auth/wrong-password': 'Şifre yanlış.', 'auth/too-many-requests': 'Çok deneme oldu, biraz bekle.', 'auth/popup-closed-by-user': 'Pencere kapandı.', 'auth/network-request-failed': 'Bağlantı yok.'};
const hataYaz = (id, e) => { $(id).textContent = HATA[e?.code] || (e?.message || String(e)).replace('Firebase: ', ''); };
$('uGoogle').onclick = async () => {
  $('uGirisHata').textContent = '';
  const p = new GoogleAuthProvider(); p.setCustomParameters({prompt: 'select_account'});
  try { await signInWithPopup(auth, p); }
  catch (e) {
    if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) { await signInWithRedirect(auth, p); return; }
    hataYaz('uGirisHata', e);
  }
};
getRedirectResult(auth).catch(e => hataYaz('uGirisHata', e));
$('uEGiris').onclick = async () => { $('uGirisHata').textContent = ''; try { await signInWithEmailAndPassword(auth, $('uEposta').value.trim(), $('uSifre').value); } catch (e) { hataYaz('uGirisHata', e); } };
$('uEKayit').onclick = async () => { $('uGirisHata').textContent = ''; try { await createUserWithEmailAndPassword(auth, $('uEposta').value.trim(), $('uSifre').value); } catch (e) { hataYaz('uGirisHata', e); } };
$('uSifreUnut').onclick = async e => { e.preventDefault(); const em = $('uEposta').value.trim(); if (!em) { $('uGirisHata').textContent = 'Önce e-postanı yaz.'; return; }
  try { await sendPasswordResetEmail(auth, em); $('uGirisHata').textContent = 'Şifre sıfırlama bağlantısı gönderildi.'; } catch (er) { hataYaz('uGirisHata', er); } };

onAuthStateChanged(auth, async u => {
  await varlikBitir();
  ben = u; benN = null; benAd = null; benYenile();
  yonetici = !!(u && u.email === YONETICI_EPOSTA && u.emailVerified); yonetimDurum();
  if (!u) { $('uGirisBtn').textContent = 'Kayıt ol / Giriş'; yazmaDurumu(); mesajlariYenidenCiz(); kapiAuth = true; kapiDurum(); if (stadaGirdi && KAPI) location.reload(); return; }
  ac('uGiris', false);
  const s = await get(ref(db, 'uye/' + u.uid)).catch(() => null);
  if (s && s.exists()) { benN = +s.val(); const kk = koltuk.get(benN) || (await get(ref(db, 'koltuk/' + benN))).val(); benAd = kk?.a; koltugumOldu(); }
  else if (siteUid(u)) { await siteKoltukAl(u); }
  else { $('uGirisBtn').textContent = 'Koltuğunu al'; ac('uKoltuk'); setTimeout(() => $('uAd').focus(), 50); }
  yazmaDurumu(); mesajlariYenidenCiz(); kapiAuth = true; kapiDurum();
});
function koltugumOldu() {
  $('uGirisBtn').textContent = '👤 ' + (benAd || 'Hesabım');
  benYenile(); varlikBaslat(); yazmaDurumu();
}

/* ---------------- koltuk alma (tribün tercihli!) ---------------- */
$('uKoltukVazgec').onclick = () => ac('uKoltuk', false);
$('uKoltukAl').onclick = async () => {
  const ad = $('uAd').value.trim().replace(/\s+/g, ' '), h = $('uKoltukHata'); h.textContent = '';
  if (!/^[A-Za-z0-9_.ÇĞİÖŞÜçğıöşü ]{3,20}$/.test(ad)) { h.textContent = 'Ad 3–20 karakter olmalı; harf, rakam, boşluk, nokta ve _ olabilir.'; return; }
  if (!temizMi(ad)) { h.textContent = 'Bu ad kullanılamaz.'; return; }
  if (!$('uKvkkOnay').checked) { h.textContent = 'Aydınlatma metnini onaylaman gerekiyor.'; return; }
  const tercih = $('uTribunSec').value;
  $('uKoltukAl').disabled = true;
  try {
    let alindi = false, secilenN = 0;
    const deneListe = [];
    if (tercih !== 'oto') {
      for (let j = 0; j < sira.length && deneListe.length < 80; j++) {
        const n = j + 1;
        if (koltuk.has(n)) continue;
        const k = S.koltuklar[sira[j]];
        if (S.dilim(k.t).ad === tercih) deneListe.push(n);
      }
    }
    const sayacN = ((await get(ref(db, 'sayac'))).val() || 0) + 1;
    for (let n = sayacN; n <= KOLTUK_SAY && deneListe.length < 140; n++) {
      if (!koltuk.has(n) && !deneListe.includes(n)) deneListe.push(n);
    }
    for (const n of deneListe) {
      try {
        await update(ref(db), {['koltuk/' + n]: {u: ben.uid, a: ad}, ['uye/' + ben.uid]: String(n)});
        alindi = true; secilenN = n; break;
      } catch (e) { if (!String(e).includes('PERMISSION_DENIED')) throw e; }
    }
    if (!alindi) throw new Error('Boş koltuk bulunamadı, biraz sonra tekrar dene.');
    benN = secilenN; benAd = ad;
    for (let i = 0; i < 80; i++) { const r = await runTransaction(ref(db, 'sayac'), c => ((c || 0) < secilenN ? (c || 0) + 1 : undefined)).catch(() => null); if (!r || !r.committed) break; }
    ac('uKoltuk', false); koltugumOldu();
    toast('Koltuğun hazır: ' + ad + ' 🦅');
    S.koltugaUc(nIndeks(secilenN));
  } catch (e) { h.textContent = String(e.message || e).replace('Firebase: ', ''); }
  finally { $('uKoltukAl').disabled = false; }
};

/* ---------------- hesap ---------------- */
function hesapAc() {
  if (!benN) { if (siteUid(ben)) { siteKoltukAl(ben); return; } ac('uKoltuk'); return; }
  { const site = siteUid(ben); $('uHesapSil').style.display = site ? 'none' : ''; $('uCikis').textContent = site ? 'Profilim' : 'Çıkış yap'; }
  const k = S.koltuklar[nIndeks(benN)], dl = S.dilim(k.t);
  $('uHesapAd').textContent = benAd || 'Hesabım';
  const hk = $('uHesapKoltuk'); hk.textContent = '';
  const s1 = document.createTextNode(`${dl.ad} Tribünü · ${k.kat === 1 ? 'Alt' : 'Üst'} kat`);
  const br1 = document.createElement('br');
  const b = document.createElement('b'); b.textContent = `Blok ${k.blok} · Sıra ${k.sira} · Koltuk ${k.no}`;
  const br2 = document.createElement('br');
  const sp = document.createElement('span'); sp.style.opacity = '0.6'; sp.textContent = `Koltuk no ${benN.toLocaleString('tr-TR')} / 42.684`;
  hk.append(s1, br1, b, br2, sp);
  $('uHesapHata').textContent = ''; ac('uHesap');
}
$('uHesapKapat').onclick = () => ac('uHesap', false);
$('uKoltugumaGit').onclick = () => { ac('uHesap', false); if (benN) S.koltugaUc(nIndeks(benN)); };
$('uCikis').onclick = async () => { ac('uHesap', false); if (siteUid(ben)) { location.href = SITE.durum?.ben?.profil || '/'; return; } await varlikBitir(); await signOut(auth); toast('Çıkış yapıldı. Koltuğun seni bekliyor.'); };
$('uHesapSil').onclick = async () => {
  if (!confirm('Adın, koltuğun ve hesabın kalıcı olarak silinecek. Emin misin?')) return;
  try {
    await varlikBitir();
    const g = {['uye/' + ben.uid]: null}; if (benN) g['koltuk/' + benN] = null;
    await update(ref(db), g);
    await remove(ref(db, 'gorunum/' + ben.uid)).catch(() => {}); await remove(ref(db, 'hareket/' + ben.uid)).catch(() => {}); await remove(ref(db, 'sonGorulme/' + ben.uid)).catch(() => {});
    await deleteUser(ben);
    ac('uHesap', false); toast('Hesabın silindi.'); setTimeout(() => location.reload(), 1200);
  } catch (e) {
    if (e.code === 'auth/requires-recent-login') { $('uHesapHata').textContent = 'Güvenlik için çıkış yapıp tekrar giriş yap, sonra yeniden dene.'; }
    else hataYaz('uHesapHata', e);
  }
};

/* ---------------- sohbet (Tribün + Loca Odası sekmesi) ---------------- */
$('uSohbetBtn').onclick = () => { ac('uSohbet', !$('uSohbet').classList.contains('ac')); kaydir(); };
$('uSohbetKapat').onclick = () => ac('uSohbet', false);
const mesajlar = new Map();
const locaMesajlar = new Map();
let sohbetMod = 'tribun', aktifLocaId = 'loca3', locaDinle = null, locaKuralHatasi = false;
const kutu = $('uMesajlar');
function kaydir() { kutu.scrollTop = kutu.scrollHeight; }
function koltukEtiket(n) { const i = nIndeks(+n); if (i === undefined) return ''; const k = S.koltuklar[i]; return `Blok ${k.blok}`; }

function mesajDiv(id, v) {
  const d = document.createElement('div');
  d.className = 'u-m' + (ben && v.u === ben.uid ? ' ben' : '');
  d.id = 'm_' + id;
  const saat = v.t ? new Date(v.t).toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}) : '';

  const b = document.createElement('b');
  if (v.k) b.dataset.n = String(v.k);
  b.textContent = String(v.a || '');

  const sm = document.createElement('small');
  sm.textContent = `${koltukEtiket(v.k)} · ${saat}`;

  const br = document.createElement('br');
  const metin = document.createTextNode(String(v.m || ''));
  d.append(b, sm, br, metin);

  if (sohbetMod === 'tribun' && ben && benN && v.u !== ben.uid) {
    const sk = document.createElement('span');
    sk.className = 'ic'; sk.dataset.sik = id; sk.title = 'Şikâyet et'; sk.textContent = '⚑';
    d.appendChild(sk);
  }
  if (sohbetMod === 'tribun' && yonetici) {
    const sl = document.createElement('span'); sl.className = 'ic'; sl.dataset.sil = id; sl.title = 'Sil'; sl.textContent = '🗑';
    const ss = document.createElement('span'); ss.className = 'ic'; ss.dataset.sus = String(v.u || ''); ss.title = 'Sustur'; ss.textContent = '🔇';
    d.append(sl, ss);
  }
  return d;
}

function mesajlariYenidenCiz() {
  kutu.textContent = '';
  const kaynak = sohbetMod === 'loca' ? locaMesajlar : mesajlar;
  if (sohbetMod === 'loca' && locaKuralHatasi) {
    const uyari = document.createElement('div'); uyari.className = 'u-bilgi';
    uyari.textContent = 'Loca odası sohbeti için Firebase kuralında locaSohbet izni açılmalı. Tribün sohbeti aktif.';
    kutu.appendChild(uyari);
  }
  [...kaynak.entries()].sort((a, b) => (a[1].t || 0) - (b[1].t || 0)).forEach(([id, v]) => kutu.appendChild(mesajDiv(id, v)));
  kaydir();
}

function locaSohbetBagla(locaId) {
  if (locaDinle) { locaDinle(); locaDinle = null; }
  locaMesajlar.clear(); locaKuralHatasi = false;
  if (sohbetMod !== 'loca') return;
  const lr = query(ref(db, 'locaSohbet/' + locaId), orderByChild('t'), limitToLast(40));
  locaDinle = onValue(lr, s => {
    locaMesajlar.clear();
    s.forEach(c => { locaMesajlar.set(c.key, c.val()); });
    if (sohbetMod === 'loca') mesajlariYenidenCiz();
  }, () => { locaKuralHatasi = true; if (sohbetMod === 'loca') mesajlariYenidenCiz(); });
}

function lokaSecDoldur() {
  const sel = $('uLocaSec'); if (!sel) return;
  const eski = sel.value || aktifLocaId;
  sel.textContent = '';
  for (const l of (S.lokalariAl?.() || [])) {
    const o = document.createElement('option');
    o.value = l.id; o.textContent = `${l.ad} — ${l.sahip}`;
    sel.appendChild(o);
  }
  if (eski) sel.value = eski;
  aktifLocaId = sel.value || 'loca3';
}
lokaSecDoldur();

$('uTabTribun').onclick = () => {
  sohbetMod = 'tribun';
  $('uTabTribun').classList.add('sec'); $('uTabLoca').classList.remove('sec');
  $('uLocaBar').classList.remove('ac');
  locaSohbetBagla(aktifLocaId); mesajlariYenidenCiz();
};
$('uTabLoca').onclick = () => {
  sohbetMod = 'loca';
  $('uTabLoca').classList.add('sec'); $('uTabTribun').classList.remove('sec');
  $('uLocaBar').classList.add('ac');
  lokaSecDoldur(); locaSohbetBagla(aktifLocaId); mesajlariYenidenCiz();
};
$('uLocaSec').onchange = () => {
  aktifLocaId = $('uLocaSec').value;
  locaSohbetBagla(aktifLocaId);
  S.locaGir?.(aktifLocaId);
};

const sRef = query(ref(db, 'sohbet'), orderByChild('t'), limitToLast(50));
onChildAdded(sRef, s => { const v = s.val(); if (!v || !v.m) return; mesajlar.set(s.key, v); if (balonHazir) balonGoster(s.key, v);
  if (sohbetMod === 'tribun') { const alt = kutu.scrollHeight - kutu.scrollTop - kutu.clientHeight < 60; kutu.appendChild(mesajDiv(s.key, v)); while (kutu.children.length > 60) kutu.firstChild.remove(); if (alt) kaydir(); } });
get(sRef).catch(() => {}).finally(() => { setTimeout(() => { balonHazir = true; }, 300); });
onChildRemoved(sRef, s => { mesajlar.delete(s.key); balonSil(s.key); if (sohbetMod === 'tribun') $('m_' + s.key)?.remove(); });

kutu.onclick = async e => {
  const t = e.target;
  if (t.dataset.n) { const i = nIndeks(+t.dataset.n); if (i !== undefined) S.koltugaUc(i); return; }
  if (t.dataset.sik) { const v = mesajlar.get(t.dataset.sik); if (!v || !confirm('Bu mesajı şikâyet et?')) return;
    try { await set(push(ref(db, 'sikayet')), {kimden: ben.uid, mesaj: {id: t.dataset.sik, u: v.u, a: v.a, m: v.m}, t: serverTimestamp()}); toast('Şikâyetin iletildi, teşekkürler.'); } catch (er) { toast('Şikâyet gönderilemedi.'); } return; }
  if (t.dataset.sil) { try { await remove(ref(db, 'sohbet/' + t.dataset.sil)); } catch (er) { toast('Silinemedi.'); } return; }
  if (t.dataset.sus) { if (!confirm('Bu kişi susturulsun mu?')) return; try { await set(ref(db, 'susturulan/' + t.dataset.sus), true); toast('Susturuldu.'); } catch (er) { toast('Susturulamadı.'); } }
};

function yazmaDurumu() {
  const inp = $('uMesaj'), btn = $('uGonder');
  let not = '';
  if (!ben) not = 'Yazmak için kayıt ol / giriş yap.'; else if (!benN) not = 'Yazmak için önce koltuğunu al.'; else if (susturulan.has(ben.uid)) not = 'Sohbette susturuldun.'; else if (AYAR.sohbetKapali && !yonetici) not = 'Sohbet şu an yönetici tarafından kapatıldı.';
  inp.disabled = btn.disabled = !!not; inp.placeholder = not || 'Mesaj yaz… (Enter)';
}
let sonGonder = 0;
async function gonder() {
  const inp = $('uMesaj'), m = inp.value.trim().replace(/\s+/g, ' ');
  if (!m || !ben || !benN) return;
  if (Date.now() - sonGonder < 3000) { toast('Biraz yavaş: 3 saniyede bir mesaj.'); return; }
  if (!temizMi(m)) { toast('Mesajda küfür, bahis ya da bağlantı var; gönderilmedi.'); return; }
  if (sohbetMod === 'loca') {
    const id = push(ref(db, 'locaSohbet/' + aktifLocaId)).key;
    try {
      await update(ref(db), {[`locaSohbet/${aktifLocaId}/${id}`]: {u: ben.uid, a: benAd, k: String(benN), m: m.slice(0, 200), t: serverTimestamp()}, ['sonMesaj/' + ben.uid]: serverTimestamp()}); // sonMesaj: kuraldaki 3 sn sınırı (genel sohbetle aynı)
      inp.value = ''; sonGonder = Date.now();
    } catch (_) {
      locaKuralHatasi = true;
      locaMesajlar.set(id, {u: ben.uid, a: benAd, k: String(benN), m: m.slice(0, 200), t: Date.now()});
      inp.value = ''; mesajlariYenidenCiz();
    }
    return;
  }
  const id = push(ref(db, 'sohbet')).key;
  try { await update(ref(db), {['sohbet/' + id]: {u: ben.uid, a: benAd, k: String(benN), m: m.slice(0, 200), t: serverTimestamp()}, ['sonMesaj/' + ben.uid]: serverTimestamp()}); inp.value = ''; sonGonder = Date.now(); }
  catch (e) { toast(susturulan.has(ben.uid) ? 'Susturuldun.' : 'Gönderilemedi (çok hızlı olabilir).'); }
}
$('uGonder').onclick = gonder;
$('uMesaj').addEventListener('keydown', e => { if (e.key === 'Enter') gonder(); });
yazmaDurumu();

/* ---------------- hızlı çubuk: penaltı, saha ışığı, story, ara ---------------- */
function sahaIsikBtnYenile(acik) {
  const b = $('uSahaIsikBtn'); if (!b) return;
  b.classList.toggle('sari', !!acik);
  b.textContent = acik ? '💡 Saha Işığı' : '🌑 Saha Işığı';
}
window.__SAHA_ISIK_DEGIS = sahaIsikBtnYenile;
sahaIsikBtnYenile(S.sahaIsikAcik);

DUELLO = duelloKur({
  kok, db, ref, onValue, get, set, update, onDisconnect,
  koltuk, cevrimici, benAl: () => (ben && benN ? {uid: ben.uid, ad: benAd, koltukNo: benN} : null),
  S, toast, ac,
});

$('uPenaltiBtn').onclick = () => (S.PENALTI?.aktif && S.PENALTI.durum.mod === 'penalti' && !S.PENALTI.durum.duel) ? S.PENALTI.kapat() : S.PENALTI?.ac();
$('uFrikikBtn').onclick = () => (S.PENALTI?.aktif && S.PENALTI.durum.mod === 'frikik' && !S.PENALTI.durum.duel) ? S.PENALTI.kapat() : S.PENALTI?.frikikAc();
$('uDuelloBtn').onclick = () => DUELLO.ac();
$('uSahaIsikBtn').onclick = () => {
  const acik = S.sahaIsikDegistir?.();
  toast(acik ? '💡 Maç günü saha ışıkları açıldı' : '🌑 Saha ışıkları kapatıldı');
};
$('uStoryBtn').onclick = () => {
  const kBil = benN ? (() => { const k = S.koltuklar[nIndeks(benN)], dl = S.dilim(k.t); return {tribun: dl.ad, kat: k.kat === 1 ? 'Alt' : 'Üst', blok: k.blok, sira: k.sira, no: k.no}; })() : null;
  storyKartiIndir({canvas: document.getElementById('c'), mac: AYAR.mac, koltukBilgi: kBil, benAd, armaSrc: 'arma.png', onBildir: toast});
};
function araListele() {
  taraftarAraDoldur({
    listeEl: $('uAraListe'), aramaMetni: $('uAraInput').value, koltuk, cevrimici, S, nIndeks, indeksN, benN, benUid: ben?.uid,
    onUcus: idx => { ac('uAraModal', false); S.koltugaUc(idx); },
    onYaninaGec: bosN => { ac('uAraModal', false); koltugaGec(bosN); },
    onMeydanOku: hedef => { ac('uAraModal', false); DUELLO.meydanOkuKisi(hedef); },
  });
}
$('uAraBtn').onclick = () => { ac('uAraModal'); araListele(); setTimeout(() => $('uAraInput').focus(), 40); };
$('uAraInput').oninput = araListele;
$('uAraKapat').onclick = () => ac('uAraModal', false);
$('uAraModal').onclick = e => { if (e.target === $('uAraModal')) ac('uAraModal', false); };

/* ---------------- ayarlar + yönetim paneli ---------------- */
const ORTAM_AD = {gunduz: 'Gündüz', gece: 'Gece', otomatik: 'Otomatik'};
let oncekiGol = 0, oncekiDalga = 0, oncekiSahaIsik = null, ilkAyar = true, aktifDuelloRozet = null;
window.__DUELLO_ROZET = d => {
  aktifDuelloRozet = d?.aktif ? d : null;
  macRozetGuncelle(document.getElementById('macRozet'), AYAR.mac, aktifDuelloRozet);
};
const yonetimEk = yonetimEkKur({kap: $('uYonEk'), AYAR, S, ayarYaz, serverTimestamp, toast});

// Skorbord: maç modu açıkken yöneticinin elle girdiği canlı skor, yoksa sitedeki maç (saat, skor, dakika); kapalıyken yalnız sıradaki maça geri sayım.
function macVerisi(fb) {
  const mm = SITE.durum?.macModu;
  if (!mm) return null;
  if (!mm.acik) return mm.sonraki ? {canli: false, rakip: mm.sonraki.rakip, tarih: mm.sonraki.tarih} : null;
  if (fb?.canli) return fb;
  const m = mm.mac || mm.sonraki; if (!m) return fb || null;
  const canli = !!mm.mac && m.durum === 'canli';
  return {canli, rakip: m.rakip, tarih: m.tarih, ...(m.bjk !== null && m.durum !== 'once' ? {bjkSkor: m.bjk, rakipSkor: m.rakipSkor, dk: m.dk} : {})};
}
let sonAyar = null;
function ayarIsle(s) {
  sonAyar = s; const v = s.val() || {}; kapiAyar = true;
  YUKLENEN = Object.entries(v.parcalar || {}).filter(([, p]) => p && p.dosya && p.sure > 1).sort((a, b) => (a[1].t || 0) - (b[1].t || 0));
  PARCA = Object.assign({}, SABIT_PARCA); for (const [k, p] of YUKLENEN) PARCA[k] = {ad: p.ad, dosya: p.dosya, sure: p.sure, yuklenen: true};
  AYAR.ortam = v.ortam || 'gunduz'; AYAR.duyuru = v.duyuru || ''; AYAR.sohbetKapali = v.sohbetKapali === true; AYAR.isci = v.isci !== false; AYAR.sulama = v.sulama !== false;
  AYAR.sahaIsik = v.efekt?.sahaIsik !== false;
  AYAR.isik = v.efekt?.isik === true; AYAR.ses = typeof v.efekt?.ses === 'number' ? v.efekt.ses : 0; AYAR.parca = PARCA[v.efekt?.sesParca] ? v.efekt.sesParca : 'efkar';
  AYAR.arma = v.efekt?.arma === true; AYAR.fisek = v.efekt?.fisek === true;
  AYAR.gol = typeof v.efekt?.gol === 'number' ? v.efekt.gol : 0;
  AYAR.dalga = typeof v.efekt?.dalga === 'number' ? v.efekt.dalga : 0;
  AYAR.tekrar = typeof v.efekt?.tekrar === 'number' ? v.efekt.tekrar : 0; AYAR.tekrarMod = v.efekt?.tekrarMod === 'tam' ? 'tam' : 'ozet';
  window.__SUNUCU_FARK = sunucuFark; window.__TEKRAR?.ayarla(macAcik() ? AYAR.tekrar : 0, AYAR.tekrarMod); // maç tekrarı: herkeste aynı anda (mac-tekrari.js)
  AYAR.tifo = v.tifo || 'yok'; AYAR.mac = macVerisi(v.mac); AYAR.localar = v.localar || null;
  AYAR.pankartlar = v.pankartlar || null;

  window.__EFEKT?.('fisek', AYAR.fisek);
  if (oncekiSahaIsik === null || oncekiSahaIsik !== AYAR.sahaIsik) {
    oncekiSahaIsik = AYAR.sahaIsik;
    window.__EFEKT?.('sahaIsik', AYAR.sahaIsik);
  }
  window.__ORTAM?.(AYAR.ortam); window.__EFEKT?.('isci', AYAR.isci); window.__EFEKT?.('sulama', AYAR.sulama);
  window.__ISIK_SOVLARI(AYAR.isik, AYAR.arma);

  S.duvarAyarla?.({
    mac: AYAR.mac, canliSay: cevrimici.size, uyeSay: koltuk.size,
    parcaAd: AYAR.ses ? (PARCA[sesKonum().k]?.ad || '') : '',
    duyuru: AYAR.duyuru, localar: AYAR.localar, tifo: AYAR.tifo, pankartlar: AYAR.pankartlar,
  });
  macRozetGuncelle(document.getElementById('macRozet'), AYAR.mac, aktifDuelloRozet);
  lokaSecDoldur();

  // Canlı GOL şovu tetikleme (son 18 sn içinde geldiyse). Maç modu kapalıyken maç şovları çalışmaz.
  const simdi = Date.now() + sunucuFark;
  if (AYAR.gol && AYAR.gol !== oncekiGol) {
    oncekiGol = AYAR.gol;
    if (macAcik() && (!ilkAyar || simdi - AYAR.gol < 15000)) {
      S.golSovu?.(12000);
      if (benN) hareketBaslat('gol');
      for (const uid of cevrimici) { const n = uidN.get(uid); if (n && n !== benN) ziplat(n); }
      toast('⚽ GOOOOOL! Dolmabahçe yıkılıyor!!', 5000);
    }
  }
  // Canlı Meksika dalgası tetikleme
  if (AYAR.dalga && AYAR.dalga !== oncekiDalga) {
    oncekiDalga = AYAR.dalga;
    if (macAcik() && (!ilkAyar || simdi - AYAR.dalga < 12000)) {
      dalgaT0.value = zaman.value;
      toast('🌊 Meksika dalgası başladı!', 3200);
    }
  }
  ilkAyar = false;

  sesUygula();
  $('uDuyuruYazi').textContent = AYAR.duyuru; ac('uDuyuru', !!AYAR.duyuru);
  yazmaDurumu(); yonetimCiz(); macModuCiz();
}
onValue(ref(db, 'ayar'), ayarIsle, e => console.warn('ayar', e));

setInterval(() => { if (AYAR.mac) macRozetGuncelle(document.getElementById('macRozet'), AYAR.mac); }, 1000);

function yonetimDurum() { $('uYonBtn').style.display = yonetici ? 'block' : 'none'; if (!yonetici) { ac('uYon', false); sikayetDinleBitir(); sonGorBitir(); } }
async function ayarYaz(alan, deger, mesaj) {
  try { await set(ref(db, 'ayar/' + alan), deger); if (mesaj) toast(mesaj); }
  catch (e) { console.warn('ayar yaz', e); toast('Kaydedilemedi (yetki?).'); }
}

function yonetimCiz() {
  if (!$('uYon').classList.contains('ac')) return;
  $('yUye').textContent = koltuk.size.toLocaleString('tr-TR'); $('yCanli').textContent = cevrimici.size.toLocaleString('tr-TR');
  for (const b of $('yOrtam').children) b.classList.toggle('sec', b.dataset.o === AYAR.ortam);
  const gy = window.__GUNES ? window.__GUNES(Date.now()) : 0;
  $('yOrtamNot').textContent = AYAR.ortam === 'otomatik' ? `İstanbul saatine göre: güneş batınca gece, doğunca gündüz olur (şu an ${gy < -4 ? 'gece' : 'gündüz'}).` : 'Şu an herkes için: ' + ORTAM_AD[AYAR.ortam] + '.';
  if (document.activeElement !== $('yDuyuru')) $('yDuyuru').value = AYAR.duyuru;
  $('ySohbet').textContent = AYAR.sohbetKapali ? '🔒 Sohbet kapalı → aç' : '💬 Sohbet açık → kapat'; $('ySohbet').classList.toggle('sec', AYAR.sohbetKapali);
  $('yIsik').textContent = AYAR.isik ? 'Klasik şovu kapat' : 'Klasik şovu başlat'; $('yIsik').classList.toggle('sec', AYAR.isik);
  $('yArma').textContent = AYAR.arma ? 'Arma şovunu kapat' : 'Arma şovunu başlat'; $('yArma').classList.toggle('sec', AYAR.arma);
  $('yIsikNot').textContent = AYAR.isik && AYAR.arma ? 'Klasik şov beklemede. Arma kapanınca devam eder.' : '';

  { const su = AYAR.ses ? sesKonum().k : null;
    const ys = $('ySes'); ys.textContent = '';
    for (const [k, p] of Object.entries(PARCA)) {
      const b = document.createElement('button');
      b.dataset.p = k; if (su === k) b.className = 'sec';
      b.textContent = (su === k ? '▶ ' : '🎵 ') + p.ad;
      ys.appendChild(b);
    }
    if (AYAR.ses) { const bd = document.createElement('button'); bd.dataset.p = 'dur'; bd.textContent = '⏹ Durdur'; ys.appendChild(bd); }
    const inf = document.createElement('div'); inf.className = 'u-bilgi'; inf.style.cssText = 'padding:6px 0 0;width:100%';
    inf.textContent = AYAR.ses ? 'Sırayla çalıyor, sondan sonra başa döner.' : 'Bir parçaya bas: oradan başlayıp sırayla hepsi çalar.';
    ys.appendChild(inf); }

  $('yFisek').textContent = AYAR.fisek ? '🎇 Havai fişek atılıyor → durdur' : '🎇 Havai fişek başlat'; $('yFisek').classList.toggle('sec', AYAR.fisek);
  $('yIsci').textContent = '🦺 Görevliler: ' + (AYAR.isci ? 'açık' : 'kapalı'); $('yIsci').classList.toggle('sec', AYAR.isci);
  $('yTekrarOzet').textContent = '⚽ Özet (~10 dk)'; $('yTekrarOzet').classList.toggle('sec', AYAR.tekrar > 0 && AYAR.tekrarMod === 'ozet');
  $('yTekrarTam').textContent = '⚽ Tam (90 dk)'; $('yTekrarTam').classList.toggle('sec', AYAR.tekrar > 0 && AYAR.tekrarMod === 'tam');
  $('ySulama').textContent = '💦 Çim sulama: ' + (AYAR.sulama ? 'açık' : 'kapalı'); $('ySulama').classList.toggle('sec', AYAR.sulama);
  $('ySahaIsik').textContent = '💡 Saha ışığı: ' + (AYAR.sahaIsik ? 'açık' : 'kapalı'); $('ySahaIsik').classList.toggle('sec', AYAR.sahaIsik);

  const yb = $('yBesteler'); yb.textContent = '';
  if (!YUKLENEN.length) {
    const bos = document.createElement('div'); bos.className = 'bos'; bos.textContent = 'Henüz yüklenen beste yok.'; yb.appendChild(bos);
  } else {
    for (const [k, p] of YUKLENEN) {
      const row = document.createElement('div'); row.className = 'oge';
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
      const sp = document.createElement('span'); sp.textContent = `🎵 ${p.ad} `;
      const sm = document.createElement('small'); sm.style.opacity = '0.55';
      sm.textContent = `${Math.floor(Math.round(p.sure) / 60)}:${String(Math.round(p.sure) % 60).padStart(2, '0')}`;
      sp.appendChild(sm);
      const b = document.createElement('button'); b.dataset.bsil = k; b.textContent = '🗑 Sil'; b.style.cssText = 'padding:5px 8px!important;font-size:11.5px!important';
      row.append(sp, b); yb.appendChild(row);
    }
  }

  const sl = [...sikayetler.entries()].sort((a, b) => b[1].t - a[1].t);
  $('ySikSay').textContent = sl.length;
  const ysik = $('ySikayet'); ysik.textContent = '';
  if (!sl.length) {
    const bos = document.createElement('div'); bos.className = 'bos'; bos.textContent = 'Şikâyet yok.'; ysik.appendChild(bos);
  } else {
    for (const [id, v] of sl) {
      const m = v.mesaj || {}, kim = koltukAdi(v.kimden);
      const row = document.createElement('div'); row.className = 'oge';
      const b = document.createElement('b'); b.textContent = m.a || '?';
      const txt = document.createTextNode(': ' + (m.m || ''));
      const meta = document.createElement('div'); meta.style.cssText = 'opacity:.55;font-size:10.5px;margin-top:3px';
      meta.textContent = `${new Date(v.t).toLocaleString('tr-TR', {day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'})} · şikâyet eden: ${kim}${mesajlar.has(m.id) ? '' : ' · mesaj artık sohbette yok'}`;
      const dug = document.createElement('div'); dug.className = 'dug';
      if (mesajlar.has(m.id)) { const bs = document.createElement('button'); bs.dataset.ys = id; bs.dataset.m = m.id || ''; bs.textContent = '🗑 Mesajı sil'; dug.appendChild(bs); }
      if (m.u && !susturulan.has(m.u)) { const bz = document.createElement('button'); bz.dataset.yz = id; bz.dataset.u = m.u; bz.textContent = '🔇 Sustur'; dug.appendChild(bz); }
      const bk = document.createElement('button'); bk.dataset.yk = id; bk.textContent = '✓ Kapat'; dug.appendChild(bk);
      row.append(b, txt, meta, dug); ysik.appendChild(row);
    }
  }

  const su = [...susturulan];
  const ysus = $('ySustur'); ysus.textContent = '';
  if (!su.length) {
    const bos = document.createElement('div'); bos.className = 'bos'; bos.textContent = 'Susturulan yok.'; ysus.appendChild(bos);
  } else {
    for (const u of su) {
      const row = document.createElement('div'); row.className = 'oge';
      row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
      const sp = document.createElement('span'); sp.textContent = koltukAdi(u);
      const b = document.createElement('button'); b.dataset.ya = u; b.textContent = 'Susturmayı kaldır'; b.style.cssText = 'padding:5px 8px!important;font-size:11.5px!important';
      row.append(sp, b); ysus.appendChild(row);
    }
  }
  sonGorCiz();
  yonetimEk.yenile();
}

/* ---------------- son görülenler (yalnız yönetici okur) ---------------- */
const sonGor = new Map(); let sonGorDinle = null;
function sonGorBasla() { if (sonGorDinle) return; sonGorDinle = onValue(query(ref(db, 'sonGorulme'), orderByChild('g'), limitToLast(60)), s => { sonGor.clear(); s.forEach(c => { sonGor.set(c.key, c.val() || {}); }); sonGorCiz(); }, e => console.warn('son görülme', e)); }
function sonGorBitir() { if (sonGorDinle) { sonGorDinle(); sonGorDinle = null; } sonGor.clear(); }
function sonGorZaman(t) {
  const fark = Date.now() - t, dk = Math.floor(fark / 60000);
  if (dk < 1) return 'az önce'; if (dk < 60) return dk + ' dk önce';
  const d = new Date(t), bugun = new Date(), saat = d.toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Istanbul'});
  const gun = x => x.toLocaleDateString('tr-TR', {timeZone: 'Europe/Istanbul'});
  if (gun(d) === gun(bugun)) return 'bugün ' + saat;
  if (gun(d) === gun(new Date(bugun - 864e5))) return 'dün ' + saat;
  return d.toLocaleDateString('tr-TR', {day: 'numeric', month: 'short', timeZone: 'Europe/Istanbul'}) + ' ' + saat;
}
function sonGorCiz() {
  const el = $('ySonGor'); if (!el || !$('uYon').classList.contains('ac')) return;
  const satir = [];
  for (const [uid, v] of sonGor) { const n = uidN.get(uid), kk = n && koltuk.get(n); if (!kk || kk.u !== uid) continue;
    const canli = cevrimici.has(uid), son = Math.max(v.g || 0, v.c || 0); satir.push({uid, ad: kk.a, n, canli, son, g: v.g || 0}); }
  satir.sort((a, b) => (b.canli - a.canli) || (b.son - a.son));
  el.textContent = '';
  if (!satir.length) { const bos = document.createElement('div'); bos.className = 'bos'; bos.textContent = 'Henüz kayıt yok (özellik yeni; girenler buraya düşer).'; el.appendChild(bos); return; }
  for (const r of satir.slice(0, 20)) {
    const row = document.createElement('div'); row.className = 'oge';
    row.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px';
    const ad = document.createElement('span'); ad.textContent = r.ad + ' · ' + r.n;
    const z = document.createElement('span'); z.style.cssText = 'opacity:.8;font-size:12px;white-space:nowrap;text-align:right';
    z.textContent = r.canli ? '🟢 şu an statta' : sonGorZaman(r.son);
    if (r.g) z.title = 'Son giriş: ' + new Date(r.g).toLocaleString('tr-TR', {timeZone: 'Europe/Istanbul'});
    row.append(ad, z); el.appendChild(row);
  }
}

function koltukAdi(uid) { for (const v of koltuk.values()) if (v.u === uid) return v.a; return 'koltuğu olmayan üye'; }
const sikayetler = new Map(); let sikDinle = null;
function sikayetDinleBasla() { if (sikDinle) return; sikDinle = onValue(ref(db, 'sikayet'), s => { sikayetler.clear(); s.forEach(c => { sikayetler.set(c.key, c.val()); }); yonetimCiz(); }, e => console.warn('şikâyet', e)); }
function sikayetDinleBitir() { if (sikDinle) { sikDinle(); sikDinle = null; } sikayetler.clear(); }
let yonZ = null;
$('uYonBtn').onclick = () => { if (!yonetici) return; ac('uYon'); sikayetDinleBasla(); sonGorBasla(); yonetimCiz(); clearInterval(yonZ); yonZ = setInterval(() => { if (!$('uYon').classList.contains('ac')) return clearInterval(yonZ); yonetimCiz(); }, 5000); };
$('yKapat').onclick = () => ac('uYon', false);
$('yOrtam').onclick = e => { const o = e.target.closest('button')?.dataset.o; if (o) ayarYaz('ortam', o, ORTAM_AD[o] + ' herkes için açıldı.'); };
$('yDuyuruYay').onclick = () => { const d = $('yDuyuru').value.trim().replace(/\s+/g, ' ').slice(0, 140); if (!d) { toast('Önce duyuruyu yaz.'); return; } $('yDuyuru').blur(); ayarYaz('duyuru', d, 'Duyuru yayında.'); };
$('yDuyuruKaldir').onclick = () => { $('yDuyuru').value = ''; ayarYaz('duyuru', null, 'Duyuru kaldırıldı.'); };
$('ySohbet').onclick = () => ayarYaz('sohbetKapali', !AYAR.sohbetKapali, AYAR.sohbetKapali ? 'Sohbet açıldı.' : 'Sohbet kapatıldı.');
$('yIsik').onclick = () => ayarYaz('efekt/isik', !AYAR.isik, AYAR.isik ? 'Işık şovu kapandı.' : 'Işık şovu başladı (herkeste).');
$('yArma').onclick = () => ayarYaz('efekt/arma', !AYAR.arma, AYAR.arma ? 'Arma şovu kapandı.' : 'Arma şovu başladı.');
$('ySes').onclick = async e => { const k = e.target.closest('button')?.dataset.p; if (!k) return;
  const dur = k === 'dur';
  try { await update(ref(db, 'ayar/efekt'), dur ? {ses: 0} : {ses: serverTimestamp(), sesParca: k}); toast(dur ? 'Tezahürat durdu.' : PARCA[k].ad + ' başladı, sırayla devam edecek (herkeste).'); }
  catch (er) { console.warn(er); toast('Kaydedilemedi (yetki?).'); } };
async function besteIstek(islem, id, govde) {
  const tok = await ben.getIdToken();
  const r = await fetch(`yukle.php?islem=${islem}${id ? '&id=' + id : ''}`, {method: 'POST', headers: {'X-Kimlik': tok}, body: govde || ''});
  const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.hata || ('sunucu ' + r.status)); return j; }
let besteMesgul = false;
$('yBesteYukle').onclick = async () => {
  if (besteMesgul) return; const f = $('yBesteDosya').files[0], d = $('yBesteDurum');
  if (!f) { toast('Önce bir MP3 seç.'); return; }
  if (!/\.mp3$/i.test(f.name)) { toast('Yalnız MP3 dosyası.'); return; }
  if (f.size > 40 * 1024 * 1024) { toast('Dosya 40 MB\'tan büyük.'); return; }
  const ad = ($('yBesteAd').value.trim() || f.name.replace(/\.mp3$/i, '').replace(/[_-]+/g, ' ')).slice(0, 60);
  besteMesgul = true; $('yBesteYukle').disabled = true;
  try {
    d.textContent = 'Süre okunuyor…';
    const sure = await new Promise(res => { const a = new Audio(), u = URL.createObjectURL(f); a.preload = 'metadata'; a.onloadedmetadata = () => { res(a.duration); URL.revokeObjectURL(u); }; a.onerror = () => res(0); a.src = u; });
    if (!(sure > 1)) throw new Error('dosya çalınamıyor (bozuk MP3?)');
    const {id} = await besteIstek('baslat'), P = 1024 * 1024;
    for (let i = 0; i < f.size; i += P) { d.textContent = `Yükleniyor… %${Math.round(i / f.size * 100)}`; await besteIstek('parca', id, f.slice(i, i + P)); }
    d.textContent = 'Kaydediliyor…'; const {dosya} = await besteIstek('bitir', id);
    await set(ref(db, 'ayar/parcalar/' + id), {ad, dosya, sure: Math.round(sure * 100) / 100, t: serverTimestamp()});
    d.textContent = `✓ "${ad}" listeye eklendi.`; $('yBesteDosya').value = ''; $('yBesteAd').value = '';
  } catch (e) { console.warn(e); d.textContent = 'Yüklenemedi: ' + e.message; }
  besteMesgul = false; $('yBesteYukle').disabled = false; yonetimCiz(); };
$('yBesteler').onclick = async e => { const k = e.target.closest('button')?.dataset.bsil; if (!k || !PARCA[k]) return;
  if (!confirm(`"${PARCA[k].ad}" silinsin mi?`)) return;
  try { await remove(ref(db, 'ayar/parcalar/' + k)); await besteIstek('sil', k).catch(() => {}); toast('Beste silindi.'); } catch (er) { toast('Silinemedi.'); } };
const tekrarYaz = async m => { try { await update(ref(db, 'ayar/efekt'), m === 'dur' ? {tekrar: 0} : {tekrar: serverTimestamp(), tekrarMod: m}); toast(m === 'dur' ? 'Maç tekrarı durdu.' : 'Maç tekrarı başladı (herkeste, ' + (m === 'tam' ? 'tam' : 'özet') + ').'); } catch (er) { console.warn(er); toast('Kaydedilemedi (yetki?).'); } };
$('yTekrarOzet').onclick = () => tekrarYaz('ozet'); $('yTekrarTam').onclick = () => tekrarYaz('tam'); $('yTekrarDur').onclick = () => tekrarYaz('dur');
$('yFisek').onclick = () => ayarYaz('efekt/fisek', !AYAR.fisek, AYAR.fisek ? 'Havai fişek durdu.' : 'Havai fişek başladı (herkeste).');
$('yIsci').onclick = () => ayarYaz('isci', !AYAR.isci);
$('ySulama').onclick = () => ayarYaz('sulama', !AYAR.sulama);
$('ySahaIsik').onclick = () => ayarYaz('efekt/sahaIsik', !AYAR.sahaIsik, AYAR.sahaIsik ? 'Saha ışıkları kapatıldı (herkeste).' : 'Saha ışıkları açıldı (herkeste).');
$('yTemizle').onclick = async () => { const n = mesajlar.size; if (!n) { toast('Silinecek mesaj yok.'); return; } if (!confirm(`Sohbetteki son ${n} mesaj herkes için silinsin mi?`)) return;
  const g = {}; for (const id of mesajlar.keys()) g['sohbet/' + id] = null;
  try { await update(ref(db), g); toast(n + ' mesaj silindi.'); } catch (e) { console.warn(e); toast('Silinemedi.'); } };
$('uYon').onclick = async e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  try {
    if (d.ys) { await update(ref(db), {['sohbet/' + d.m]: null, ['sikayet/' + d.ys]: null}); toast('Mesaj silindi.'); }
    else if (d.yz) { if (!confirm('Bu kişi susturulsun mu?')) return; await set(ref(db, 'susturulan/' + d.u), true); await remove(ref(db, 'sikayet/' + d.yz)); toast('Susturuldu.'); }
    else if (d.yk) { await remove(ref(db, 'sikayet/' + d.yk)); }
    else if (d.ya) { await remove(ref(db, 'susturulan/' + d.ya)); toast('Susturma kaldırıldı.'); }
    else return;
  } catch (er) { console.warn(er); toast('Yapılamadı (yetki?).'); }
  yonetimCiz(); };

/* ---------------- v0.20: tezahürat sesi (senkronize beste) ---------------- */
let sunucuFark = 0; onValue(ref(db, '.info/serverTimeOffset'), s => { sunucuFark = s.val() || 0; });
const SABIT_PARCA = {efkar: {ad: 'Sen Benim Her Gece Efkârım', dosya: 'sarki_efkar.mp3', sure: 97.12}, ates: {ad: 'Ateşini Yolla Bana', dosya: 'sarki_ates.mp3', sure: 119.67}, outro: {ad: 'Wegh – Outro', dosya: 'sarki_outro.mp3', sure: 73.93}};
let PARCA = Object.assign({}, SABIT_PARCA), YUKLENEN = [];
const ses = new Audio(); ses.preload = 'none';
let sesKapali = false; try { sesKapali = sessionStorage.getItem('oa_ses') === '0'; } catch (e) {}
let sesBekliyor = false, sesK = null;
function sesKonum() {
  const LISTE = Object.keys(PARCA), i0 = Math.max(0, LISTE.indexOf(AYAR.parca)), top = LISTE.reduce((a, k) => a + PARCA[k].sure, 0);
  let g = (((Date.now() + sunucuFark - AYAR.ses) / 1000) % top + top) % top;
  for (let j = 0; j < LISTE.length; j++) { const k = LISTE[(i0 + j) % LISTE.length]; if (g < PARCA[k].sure) return {k, sn: g}; g -= PARCA[k].sure; }
  return {k: LISTE[i0], sn: 0};
}
const sesAktif = () => !!AYAR.ses && !sesKapali && stadaGirdi;
function sesUygula() {
  const btn = $('uSesBtn'); btn.style.display = AYAR.ses ? 'block' : 'none'; btn.textContent = sesKapali ? '🔇' : '🔊'; sesUygulaBtn();
  if (!sesAktif()) { ses.pause(); sesBekliyor = false; S.duvarAyarla?.({parcaAd: ''}); return; }
  const {k} = sesKonum(), dosya = PARCA[k].dosya; btn.title = '🎵 ' + PARCA[k].ad;
  S.duvarAyarla?.({parcaAd: PARCA[k].ad});
  if (sesK !== k || !ses.src.endsWith(dosya)) { sesK = k; ses.src = dosya; ses.load(); }
  const basla = () => { const n = sesKonum(); if (n.k !== sesK) return sesUygula(); try { ses.currentTime = n.sn; } catch (e) {}
    ses.play().then(() => { sesBekliyor = false; sesUygulaBtn(); }).catch(() => { sesBekliyor = true; sesUygulaBtn(); toast('🎵 Statta tezahürat var — dinlemek için ekrana dokun', 4000); }); };
  if (ses.readyState >= 1) basla(); else ses.addEventListener('loadedmetadata', basla, {once: true});
}
function sesEsitle() { if (!sesAktif() || sesBekliyor) return; const n = sesKonum();
  if (n.k !== sesK) return sesUygula();
  if (ses.paused && ses.readyState >= 1 && n.sn < PARCA[n.k].sure - 1) return sesUygula();
  if (!ses.paused && Math.abs(n.sn - ses.currentTime) > 1.2) { try { ses.currentTime = n.sn; } catch (e) {} } }
setInterval(sesEsitle, 1000);
ses.addEventListener('ended', () => setTimeout(sesEsitle, 150));
function sesUygulaBtn() { $('uSesBtn').classList.toggle('kirmizi', sesAktif() && !sesBekliyor); }
addEventListener('pointerdown', () => { if (sesBekliyor && sesAktif()) sesUygula(); }, true);
$('uSesBtn').onclick = () => { sesKapali = !sesKapali; try { sessionStorage.setItem('oa_ses', sesKapali ? '0' : '1'); } catch (e) {} sesBekliyor = false; sesUygula(); };
document.addEventListener('visibilitychange', () => { if (!document.hidden && sesAktif()) sesUygula(); });

/* ---------------- açılış kapısı ---------------- */
const KAPI = !new URLSearchParams(location.search).has('kapisiz');
let stadaGirdi = false, kapiAuth = false, kapiAyar = false, kapiT0 = performance.now();
function acilisYaz(durum, dugmeler) { $('acDurum') && ($('acDurum').textContent = durum); const d = document.getElementById('acDug'); if (!d) return;
  d.textContent = ''; for (const [ad, fn, ikinci] of dugmeler) { const b = document.createElement('button'); b.textContent = ad; if (ikinci) b.className = 'ikinci'; b.onclick = fn; d.appendChild(b); d.appendChild(document.createElement('br')); } }
let kapiSon = '';
function kapiDurum() {
  if (stadaGirdi) return;
  const hazir = kapiAuth && kapiAyar && !SITE.bekliyor && !SITE.deniyor && (window.__CEVRE || performance.now() - kapiT0 > 15000);
  if (!hazir) { kapiSon = ''; return acilisYaz(!kapiAuth || !kapiAyar ? 'Tribünler açılıyor…' : 'Şehir yükleniyor…', []); }
  const bar = document.getElementById('acBar'); if (bar) bar.style.width = '100%';
  if (!KAPI) return stadaGir();
  const anahtar = (ben ? ben.uid : '-') + '|' + (benN || '-');
  if (anahtar === kapiSon) return; kapiSon = anahtar;
  if (!ben && SITE.durum?.girdi && !SITE.durum?.kurulum) acilisYaz('Stadyum girişi kuruluyor; çok yakında 12. Adam hesabınla doğrudan gireceksin.', [['Eski stadyum hesabıyla gir', () => { ac('uGiris'); $('uEskiHesap').open = true; }, true]]);
  else if (!ben) acilisYaz('Stada girmek için 12. Adam hesabınla giriş yap. Üye olan herkesin koltuğu hazır.', [['12. Adam ile giriş yap', () => { location.href = SITE.durum?.giris || '/'; }], ['Hesap aç', () => { location.href = SITE.durum?.kayit || '/register'; }, true], ['Eski stadyum hesabı', () => { ac('uGiris'); $('uEskiHesap').open = true; }, true]]);
  else if (!benN && siteUid(ben)) acilisYaz('Koltuğun hazırlanıyor…', []);
  else if (!benN) acilisYaz('Son adım: koltuğunu al.', [['🪑 Koltuğumu al', () => { ac('uKoltuk'); setTimeout(() => $('uAd').focus(), 50); }], ['Çıkış yap', async () => { await signOut(auth); }, true]]);
  else if (siteUid(ben) && SITE.giris?.etiket) acilisYaz(`Hoş geldin ${benAd || ''}! Koltuğun: ${SITE.giris.etiket}`, [['🏟 Stada gir', stadaGir]]);
  else acilisYaz(`Hoş geldin ${benAd || ''}! Koltuğun seni bekliyor.`, [['🏟 Stada gir', stadaGir]]);
}
setInterval(kapiDurum, 400);
function stadaGir() {
  if (stadaGirdi) return; stadaGirdi = true;
  document.body.classList.remove('kapi'); const o = document.getElementById('acilis'); if (o) { o.classList.add('kapan'); setTimeout(() => o.remove(), 800); }
  sesUygula(); macModuCiz();
  const hedefN = +new URLSearchParams(location.search).get('koltuk');
  if (hedefN >= 1 && hedefN <= KOLTUK_SAY && hedefN !== benN) { setTimeout(() => S.koltugaUc(nIndeks(hedefN)), 900); return; }
  if (benN && !S.kameraOynadi) {
    S.cam.position.set(170, 130, 190); S.ctl.target.set(0, 8, 0); S.ctl.update();
    setTimeout(() => { if (!S.kameraOynadi && benN) S.yerim(nIndeks(benN)); }, 900);
  }
}

window.__sesDurum = () => ({calıyor: !ses.paused, parca: sesK, sn: +ses.currentTime.toFixed(1), olmali: AYAR.ses ? sesKonum() : null});
window.__UYELIK = {db, auth, koltuk, cevrimici, nIndeks, indeksN, get ben() { return ben; }, get benN() { return benN; }, FIG, get DUELLO() { return DUELLO; }};
window.__UYELIK_HAZIR = true;
// site bağı en sonda başlar (yukarıdaki tüm değişkenler hazır)
siteYenile().finally(() => { SITE.bekliyor = false; kapiSon = ''; kapiDurum(); });
setInterval(siteYenile, 60000);
