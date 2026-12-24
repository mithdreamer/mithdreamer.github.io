/* ==========================================================
   ÇARKIFELEK: oyunun akışı

   basla -> cevir -> konu -> soru -> cevir -> ... -> bitti

   Sorular sorular.js'te, çarkın çizimi cark.js'te,
   sesler ses.js'te.
========================================================== */

const SORU_SAYISI = 10;
const SURE = 20;          // saniye
const SERI_PRIMI = 50;

const bul = id => document.getElementById(id);
const sayi = n => n.toLocaleString("tr-TR");

const sahne = bul("sahne");
const cicek = bul("cicek");
const ari = bul("ari");

const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- KAYIT (localStorage) ---------- */

// rekor: en yüksek puan, gorulen: daha önce sorulan sorular
let kayit = { rekor: 0, gorulen: [] };

try {
  kayit = { ...kayit, ...JSON.parse(localStorage.getItem("carkifelek") || "{}") };
} catch {
  // kayıt okunamazsa sıfırdan başlarız
}

function kaydet() {
  try {
    localStorage.setItem("carkifelek", JSON.stringify(kayit));
  } catch {
    // gizli pencerede kayıt kapalı olabilir; oyun yine çalışır
  }
}

/* ---------- OYUNUN DURUMU ---------- */

let oyun;             // o anki oyunun bütün bilgisi
let aci = 0;          // çarkın açısı (derece)
let donuyor = false;
let saat = null;      // sorunun geri sayımı

function yeniOyun() {
  oyun = {
    puan: 0,
    seri: 0,
    joker: 1,
    kat: 1,           // 2× yaprağı gelince 2 olur
    deger: 0,         // çarktan gelen puan
    sonuclar: [],     // her soru için true / false
    sorulan: [],
    kacan: [],
    soru: null,
    ozelGeldi: false,
  };
}

/* ---------- YARDIMCILAR ---------- */

function karistir(liste) {
  const yeni = [...liste];
  for (let i = yeni.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [yeni[i], yeni[j]] = [yeni[j], yeni[i]];
  }
  return yeni;
}

function ekranGoster(ad, odak) {
  sahne.dataset.ekran = ad;
  bul("durum").hidden = ad === "basla";
  durumYaz();
  if (odak) odak.focus({ preventScroll: true });
}

function durumYaz() {
  if (!oyun) return;

  bul("puan").textContent = sayi(oyun.puan);
  bul("seri").textContent = oyun.seri > 1 ? `Seri: ${oyun.seri}` : "";

  bul("tomurcuklar").innerHTML = Array.from({ length: SORU_SAYISI }, (_, i) => {
    const s = oyun.sonuclar[i];
    const sinif = s === true ? "acti" : s === false ? "soldu" : i === oyun.sonuclar.length ? "sirada" : "";
    return `<li class="${sinif}"></li>`;
  }).join("");
}

/* ---------- 1. ÇARKI ÇEVİR ---------- */

function cevirEkrani(baslik, yazi) {
  const no = oyun.sonuclar.length + 1;
  bul("cevir-baslik").textContent = baslik || (no === SORU_SAYISI ? "Son soru" : `${no}. soru`);
  bul("cevir-yazi").textContent = yazi || "Çevir bakalım, arı hangi yaprağa konacak?";
  bul("cevir").disabled = false;
  ekranGoster("cevir", bul("cevir"));
}

function cevir() {

  if (donuyor) return;
  donuyor = true;
  bul("cevir").disabled = true;
  cicek.querySelector(".secili")?.classList.remove("secili");

  // Kazanan yaprak rastgele; ama iki özel yaprak üst üste gelmez
  let kazanan;
  do {
    kazanan = Math.floor(Math.random() * DILIMLER.length);
  } while (oyun.ozelGeldi && DILIMLER[kazanan].ozel);

  // Kazanan yaprağı tepeye getiren açı + 5 tam tur + küçük bir sapma
  const sapma = (Math.random() - 0.5) * DILIM_ACISI * 0.7;
  const hedefAci = -kazanan * DILIM_ACISI + sapma;
  const fark = (((hedefAci - aci) % 360) + 360) % 360;
  const ilk = aci;
  const son = aci + fark + (azHareket ? 0 : 360 * 5);
  const sure = azHareket ? 500 : 4200;
  const basladi = performance.now();
  let oncekiSinir = null;

  function kare(simdi) {

    const t = Math.min(1, Math.max(0, (simdi - basladi) / sure));
    const yumusak = 1 - Math.pow(1 - t, 4);     // hızlı başlar, yavaşlayarak durur
    aci = ilk + (son - ilk) * yumusak;
    cicek.style.transform = `rotate(${aci}deg)`;

    // Her yaprak sınırında "tık" sesi çıkar, arı sallanır
    const sinir = Math.floor(aci / DILIM_ACISI + 0.5);
    if (oncekiSinir !== null && sinir !== oncekiSinir) {
      Ses.tik();
      ari.style.transform = "translateX(-50%) rotate(-14deg)";
    } else {
      ari.style.transform = "";
    }
    oncekiSinir = sinir;

    if (t < 1) {
      requestAnimationFrame(kare);
    } else {
      aci = son % 360;
      cicek.style.transform = `rotate(${aci}deg)`;
      ari.style.transform = "";
      donuyor = false;
      carkDurdu(kazanan);
    }

  }

  requestAnimationFrame(kare);

}

function carkDurdu(kazanan) {

  const dilim = DILIMLER[kazanan];
  cicek.querySelectorAll(".yaprak")[kazanan].classList.add("secili");
  oyun.ozelGeldi = Boolean(dilim.ozel);

  if (dilim.ozel === "kat") {
    oyun.kat = 2;
    Ses.ozel();
    cevirEkrani("İki kat!", "Sıradaki sorunun puanı ikiye katlanacak. Bir daha çevir.");
    return;
  }

  if (dilim.ozel === "joker") {
    oyun.joker++;
    Ses.ozel();
    cevirEkrani("Joker kazandın", `Artık ${oyun.joker} jokerin var. Bir daha çevir.`);
    return;
  }

  oyun.deger = dilim.puan * oyun.kat;
  setTimeout(konuEkrani, 650);      // kazanan yaprağı görmek için kısa bir an

}

/* ---------- 2. KONU SEÇ ---------- */

// Puandan zorluğa: 100-200 kolay, 300-400 orta, 500+ zor
const zorlukBul = puan => puan >= 500 ? 3 : puan >= 300 ? 2 : 1;

// Bu konuda, bu zorlukta, bu oyunda sorulmamış sorular
const uygunSorular = (konu, zorluk) =>
  SORULAR[konu].filter(s => s[0] === zorluk && !oyun.sorulan.includes(s[1]));

function konuEkrani() {

  const zorluk = zorlukBul(oyun.deger / oyun.kat);
  const adaylar = Object.keys(SORULAR).filter(k => uygunSorular(k, zorluk).length);
  const ikisi = karistir(adaylar).slice(0, 2);

  bul("konu-baslik").textContent =
    `${sayi(oyun.deger)} puanlık ${["", "kolay", "orta", "zor"][zorluk]} soru`;

  bul("konular").replaceChildren(...ikisi.map(konu => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "sik";
    d.textContent = konu;
    d.addEventListener("click", () => soruEkrani(konu, zorluk));
    return d;
  }));

  ekranGoster("konu", bul("konular").firstChild);

}

/* ---------- 3. SORU ---------- */

function soruEkrani(konu, zorluk) {

  // Önce daha önceki oyunlarda da hiç görülmemiş sorulara bak
  const hepsi = uygunSorular(konu, zorluk);
  const yeniler = hepsi.filter(s => !kayit.gorulen.includes(s[1]));
  if (!yeniler.length) {
    // Bu gruptaki her şey görülmüş: bu grubu baştan başlat
    const metinler = hepsi.map(s => s[1]);
    kayit.gorulen = kayit.gorulen.filter(m => !metinler.includes(m));
  }

  const [, metin, siklar, bilgi] = karistir(yeniler.length ? yeniler : hepsi)[0];
  oyun.soru = { metin, dogru: siklar[0], bilgi, bittiMi: false };
  oyun.sorulan.push(metin);
  kayit.gorulen.push(metin);
  kaydet();

  bul("soru-ust").textContent = `${konu}, ${sayi(oyun.deger)} puan`;
  bul("soru").textContent = metin;
  bul("sonuc").hidden = true;

  bul("siklar").replaceChildren(...karistir(siklar).map(yazi => {
    const d = document.createElement("button");
    d.type = "button";
    d.className = "sik";
    d.textContent = yazi;
    d.addEventListener("click", () => cevapla(yazi));
    return d;
  }));

  jokerYaz();
  ekranGoster("soru");
  sureBaslat();

}

function sureBaslat() {

  const bitis = Date.now() + SURE * 1000;
  const cubuk = bul("sure");

  clearInterval(saat);

  const guncelle = () => {
    const kalan = Math.max(0, bitis - Date.now()) / 1000;
    cubuk.style.transform = `scaleX(${kalan / SURE})`;
    cubuk.classList.toggle("az", kalan <= 5);
    if (kalan === 0) cevapla(null);       // null = süre doldu
  };

  guncelle();
  saat = setInterval(guncelle, 100);

}

function jokerYaz() {
  const d = bul("joker");
  d.hidden = false;
  d.disabled = oyun.joker === 0;
  d.textContent = oyun.joker ? `Joker kullan: iki yanlışı sil (${oyun.joker})` : "Jokerin kalmadı";
}

function jokerKullan() {
  if (!oyun.joker || oyun.soru.bittiMi) return;
  oyun.joker--;
  const yanlislar = [...bul("siklar").children].filter(d => d.textContent !== oyun.soru.dogru);
  karistir(yanlislar).slice(0, 2).forEach(d => {
    d.disabled = true;
    d.classList.add("silindi");
  });
  Ses.ozel();
  jokerYaz();
  bul("joker").disabled = true;           // bir soruda bir joker yeter
}

/* ---------- 4. CEVAP ---------- */

function cevapla(secilen) {

  if (oyun.soru.bittiMi) return;
  oyun.soru.bittiMi = true;
  clearInterval(saat);

  const { metin, dogru, bilgi } = oyun.soru;
  const bildi = secilen === dogru;
  let baslik;

  if (bildi) {
    oyun.seri++;
    const prim = (oyun.seri - 1) * SERI_PRIMI;
    oyun.puan += oyun.deger + prim;
    baslik = prim
      ? `Doğru, +${sayi(oyun.deger)} ve seri için +${prim}.`
      : `Doğru, +${sayi(oyun.deger)}.`;
    Ses.dogru();
    yaprakSac();
  } else {
    oyun.seri = 0;
    oyun.kacan.push([metin, dogru]);
    baslik = secilen === null ? `Süre doldu. Doğrusu: ${dogru}.` : `Olmadı. Doğrusu: ${dogru}.`;
    Ses.yanlis();
  }

  oyun.sonuclar.push(bildi);
  oyun.kat = 1;

  for (const d of bul("siklar").children) {
    d.disabled = true;
    if (d.textContent === dogru) d.classList.add("dogru");
    else if (d.textContent === secilen) d.classList.add("yanlis");
  }

  bul("joker").hidden = true;
  bul("sonuc-baslik").textContent = baslik;
  bul("sonuc-bilgi").textContent = bilgi;
  bul("devam").textContent = oyun.sonuclar.length === SORU_SAYISI ? "Sonucu gör" : "Devam et";
  bul("sonuc").hidden = false;
  durumYaz();
  bul("devam").focus({ preventScroll: true });
  bul("devam").scrollIntoView({ block: "nearest" });

}

// Doğru cevapta çiçekten yapraklar saçılır
function yaprakSac() {
  if (azHareket) return;
  for (let i = 0; i < 16; i++) {
    const y = document.createElement("i");
    y.className = "ucan";
    y.style.setProperty("--x", `${(Math.random() - 0.5) * 520}px`);
    y.style.setProperty("--y", `${120 + Math.random() * 260}px`);
    y.style.setProperty("--d", `${(Math.random() - 0.5) * 900}deg`);
    y.style.animationDelay = `${Math.random() * 150}ms`;
    y.addEventListener("animationend", () => y.remove());
    document.querySelector(".cark-pencere").append(y);
  }
}

/* ---------- 5. OYUN SONU ---------- */

function bitir() {

  const dogruSayisi = oyun.sonuclar.filter(Boolean).length;
  const eski = kayit.rekor;
  const rekorMu = oyun.puan > eski;

  if (rekorMu) kayit.rekor = oyun.puan;
  kaydet();

  bul("bitti-baslik").textContent = rekorMu ? "Yeni rekor!" :
    dogruSayisi >= 8 ? "Harika oynadın" :
    dogruSayisi >= 5 ? "Güzel oyundu" : "Bir tur daha?";

  bul("bitti-yazi").textContent =
    `${SORU_SAYISI} sorudan ${dogruSayisi} tanesini bildin ve ${sayi(oyun.puan)} puan topladın.` +
    (rekorMu ? (eski ? ` Eski rekorun ${sayi(eski)} puandı.` : "") : ` Rekorun ${sayi(eski)} puan.`);

  bul("kacanlar").hidden = !oyun.kacan.length;
  bul("kacanlar").open = false;
  bul("kacan-liste").replaceChildren(...oyun.kacan.map(([soru, cevap]) => {
    const kutu = document.createElement("div");
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = soru;
    dd.textContent = cevap;
    kutu.append(dt, dd);
    return kutu;
  }));

  Ses.bitti();
  ekranGoster("bitti", bul("tekrar"));

}

/* ---------- DÜĞMELER ---------- */

function basla() {
  Ses.baslat();
  yeniOyun();
  sahne.scrollIntoView({ block: "start" });
  cevirEkrani();
}

bul("basla").addEventListener("click", basla);
bul("tekrar").addEventListener("click", basla);
bul("cevir").addEventListener("click", cevir);
bul("joker").addEventListener("click", jokerKullan);

bul("devam").addEventListener("click", () =>
  oyun.sonuclar.length === SORU_SAYISI ? bitir() : cevirEkrani());

bul("ses").addEventListener("click", () => {
  const acik = bul("ses").getAttribute("aria-pressed") !== "true";
  bul("ses").setAttribute("aria-pressed", acik);
  bul("ses").textContent = acik ? "Ses açık" : "Ses kapalı";
  Ses.ayarla(acik);
});

// Klavye: soruda 1-4 tuşları şık seçer
document.addEventListener("keydown", e => {
  if (sahne.dataset.ekran !== "soru" || e.ctrlKey || e.altKey || e.metaKey) return;
  const d = bul("siklar").children[Number(e.key) - 1];
  if (d && !d.disabled) d.click();
});

/* ---------- AÇILIŞ ---------- */

cizCark(cicek);

if (kayit.rekor > 0) {
  bul("rekor").textContent = `Rekorun ${sayi(kayit.rekor)} puan`;
  bul("rekor").hidden = false;
}
