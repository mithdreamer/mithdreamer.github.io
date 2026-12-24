/* ==========================================================
   TAVLA: oyunun akışı

   Sıra şöyle döner:
   zar at -> pulları oyna -> bitir -> sıra karşıda -> ...

   Kurallar mantik.js'te, bilgisayarın aklı rakip.js'te,
   çizim tahta.js'te, sesler ses.js'te.
========================================================== */

const bul = id => document.getElementById(id);

const sahne = bul("sahne");
const azHareket = matchMedia("(prefers-reduced-motion: reduce)").matches;

const MODLAR = {
  cirak: { ad: "Çırak", ipucu: "Yeni öğreniyor, sık hata yapar." },
  kalfa: { ad: "Kalfa", ipucu: "Pullarını korur, bulduğu açığı kırar." },
  usta:  { ad: "Usta",  ipucu: "Senin cevabını da hesaplar, hata affetmez." },
  iki:   { ad: "Arkadaşım", ipucu: "Aynı cihazda sırayla oynarsınız." },
};

/* Tavlada zarların kendi adları vardır */
const ZAR_ADI = {
  "1-1": "Hepyek", "2-2": "Dubara", "3-3": "Düse", "4-4": "Dörtcihar", "5-5": "Dübeş", "6-6": "Düşeş",
  "2-1": "İki bir", "3-1": "Seyek", "3-2": "Sebaidü", "4-1": "Cıharıyek", "4-2": "Cıharıdü", "4-3": "Cıharıse",
  "5-1": "Pencüyek", "5-2": "Pencüdü", "5-3": "Pencüse", "5-4": "Beş dört",
  "6-1": "Şeşyek", "6-2": "Şeşidü", "6-3": "Şeşüse", "6-4": "Şeşcihar", "6-5": "Şeşbeş",
};

const zarAdi = (a, b) => ZAR_ADI[`${Math.max(a, b)}-${Math.min(a, b)}`];
const zarSayisi = () => 1 + Math.floor(Math.random() * 6);

/* ---------- OYUNUN DURUMU ---------- */

let oyun = null;       // o anki oyunun bütün bilgisi
let gecmis = [];       // geri almak için eski durumlar
let secili = null;     // dokunulan pulun uzaklığı
let akis = 0;          // her yeni akışta artar; eski akış bunu görüp durur

const insan = o => o === 0 || oyun.mod === "iki";

function ad(o) {
  if (oyun.mod === "iki") return o === 0 ? "Beyaz" : "Siyah";
  return o === 0 ? "Sen" : MODLAR[oyun.mod].ad;
}

/* Uzaklığı tahta.js'in yer adına çevirir */
const yerAdiVer = (o, u) => (u === KIRIK ? "k" + o : u === TOPLANDI ? "t" + o : hane(o, u));

/* ---------- KAYIT (localStorage) ---------- */

function kaydet() {
  try {
    if (oyun) localStorage.setItem("tavla", JSON.stringify(oyun));
    else localStorage.removeItem("tavla");
  } catch {
    // gizli pencerede kayıt kapalı olabilir; oyun yine çalışır
  }
}

function kayitOku() {
  try {
    const k = JSON.parse(localStorage.getItem("tavla"));
    return k?.d?.tahta?.length === 24 && MODLAR[k.mod] ? k : null;
  } catch {
    return null;
  }
}

/* ---------- BEKLEME ----------
   Oyuncu masadan kalkarsa yarım kalan akış sessizce durmalı.
   Bunun için bekleme bitince akış numarasına bakarız. */

class AkisBitti extends Error {}

const bekle = async ms => {
  const no = akis;
  await new Promise(r => setTimeout(r, azHareket ? ms * 0.6 : ms));
  if (no !== akis) throw new AkisBitti();
};

/* Bir akışı başlatır, durdurulursa hatayı yutar */
function baslatAkis(is) {
  akis++;
  is().catch(hata => {
    if (!(hata instanceof AkisBitti)) throw hata;
  });
}

/* ---------- EKRAN ---------- */

function ekranGoster(adi) {
  sahne.dataset.ekran = adi;
}

function mesaj(baslik, alt = "") {
  bul("mesaj").textContent = baslik;
  bul("mesaj-alt").textContent = alt;
}

/* dugmeler: görünecek düğmelerin id'leri, yan: tahtanın hangi yarısı */
function dugmeler(yan, ...idler) {
  bul("dugmeler").dataset.yan = yan;
  for (const id of ["zar-at", "geri-al", "bitir"]) bul(id).hidden = !idler.includes(id);
}

/* İnce belli çay bardakları: kazanılanlar dolu, diğerleri boş */
function cayCiz(kutu, dolu, toplam) {
  kutu.setAttribute("role", "img");
  kutu.setAttribute("aria-label", `${toplam} çayın ${dolu} tanesi kazanıldı`);
  if (kutu.dataset.dolu === `${dolu}/${toplam}`) return;
  kutu.dataset.dolu = `${dolu}/${toplam}`;
  kutu.innerHTML = Array.from({ length: toplam }, (_, i) => `
    <svg class="cay ${i < dolu ? "dolu" : ""}" viewBox="0 0 40 60">
      <ellipse cx="20" cy="54" rx="19" ry="4.5" class="tabak"/>
      <path class="icecek" d="M10.4 13H29.6C29 20 25 23 25 28C25 34 31 37 29 48Q28.500 51 25 51H15Q11.500 51 11 48C9 37 15 34 15 28C15 23 11 20 10.4 13Z"/>
      <path class="bardak" d="M8 4C9 19 15 22 15 28C15 34 9 37 11 48Q11.500 52 15 52H25Q28.500 52 29 48C31 37 25 34 25 28C25 22 31 19 32 4Z"/>
    </svg>`).join("");
}

function durumYaz() {
  for (const o of [0, 1]) {
    const kutu = bul("oyuncu-" + o);
    kutu.classList.toggle("sirada", oyun.sira === o);
    kutu.querySelector(".ad").textContent = ad(o);
    kutu.querySelector(".yol").textContent = `${kalanYol(oyun.d, o)} adım kaldı`;
    cayCiz(kutu.querySelector(".caylar"), oyun.skor[o], oyun.hedef);
  }
}

/* ---------- OYUN BAŞLANGICI ---------- */

function yeniMac(mod, hedef) {
  oyun = { mod, hedef, skor: [0, 0], d: baslangicDurumu(), sira: null, atilan: [], zarlar: [] };
  yeniEl();
}

/* Yeni el: ilk elde kimin başlayacağını zar belirler, sonra kazanan başlar */
function yeniEl() {
  oyun.d = baslangicDurumu();
  oyun.zarlar = [];
  oyun.atilan = [];
  ekranGoster("oyun");
  Tahta.zarGizle(0);
  Tahta.zarGizle(1);
  Tahta.diz(oyun.d);
  Tahta.isaretle(oyun.d);
  durumYaz();
  kaydet();

  if (oyun.sira === null) {
    mesaj("Kim başlayacak?", "Birer zar atılır, büyük atan başlar.");
    dugmeler("sag", "zar-at");
  } else {
    baslatAkis(siraBaslat);
  }
}

async function baslayaniSec() {
  dugmeler("sag");
  let a, b;
  do {
    a = zarSayisi();
    b = zarSayisi();
    Ses.zar();
    Tahta.zarYuvarla(0, [a]);
    Tahta.zarYuvarla(1, [b]);
    await bekle(1000);
    if (a === b) {
      mesaj("Berabere", "Bir daha atılıyor.");
      await bekle(900);
    }
  } while (a === b);

  oyun.sira = a > b ? 0 : 1;
  durumYaz();
  mesaj(oyun.sira === 0 && oyun.mod !== "iki" ? "Sen başlıyorsun" : `${ad(oyun.sira)} başlıyor`, `${Math.max(a, b)} attı, ${Math.min(a, b)} attı.`);
  bul("mesaj-alt").textContent = `Zarlar: ${ad(0)} ${a}, ${ad(1)} ${b}.`;
  await bekle(1500);
  Tahta.zarGizle(0);
  Tahta.zarGizle(1);
  await siraBaslat();
}

/* ---------- SIRA ---------- */

async function siraBaslat() {
  oyun.zarlar = [];
  oyun.atilan = [];
  gecmis = [];
  secili = null;
  durumYaz();
  kaydet();

  if (insan(oyun.sira)) {
    mesaj(oyun.mod === "iki" ? `Sıra: ${ad(oyun.sira)}` : "Sıra sende", "Zarı at.");
    Tahta.zarGizle(oyun.sira);
    dugmeler(oyun.sira === 0 ? "sag" : "sol", "zar-at");
  } else {
    dugmeler("sag");
    await bekle(500);
    await zarAt();
  }
}

async function zarAt() {
  const o = oyun.sira;
  const [a, b] = [zarSayisi(), zarSayisi()];

  dugmeler("sag");
  Tahta.zarGizle(1 - o);
  Ses.zar();
  oyun.atilan = zarlariAc(a, b);
  oyun.zarlar = zarlariAc(a, b);
  Tahta.zarYuvarla(o, oyun.atilan);
  kaydet();                                // sayfa yenilenince zar değişmesin
  mesaj(`${ad(o)}: zar atılıyor`);
  await bekle(950);
  await zarSonrasi();
}

async function zarSonrasi() {
  const o = oyun.sira;
  const [a, b] = oyun.atilan;
  const isim = zarAdi(a, b);

  if (!kuralliAdimlar(oyun.d, o, oyun.zarlar).length) {
    mesaj(`${isim}. Gele!`, `${ad(o)}: oynayacak yer yok, sıra geçiyor.`);
    await bekle(1900);
    return siraGecir();
  }

  if (insan(o)) {
    mesaj(isim, a === b ? `Dört kere ${a} oyna.` : `${a} ve ${b} oyna.`);
    hamleBekle();
  } else {
    mesaj(isim, `${ad(o)} oynuyor.`);
    await bekle(500);
    const adimlar = hamleSec(oyun.d, o, oyun.zarlar, oyun.mod);
    await adimlariOyna(adimlar, 520);
    if (await elBittiMi()) return;
    await bekle(450);
    await siraGecir();
  }
}

/* Adımları tek tek, görülebilecek hızda oynar */
async function adimlariOyna(adimlar, ara) {
  const o = oyun.sira;
  for (const adim of adimlar) {
    const kirikti = oyun.d.kirik[1 - o];
    oyun.d = adimOyna(oyun.d, o, adim);
    oyun.zarlar = zarsiz(oyun.zarlar, adim.zar);
    Tahta.diz(oyun.d);
    Tahta.zarGoster(o, oyun.atilan, oyun.zarlar);
    if (oyun.d.kirik[1 - o] > kirikti) Ses.kir();
    else if (adim.nereye === TOPLANDI) Ses.topla();
    else Ses.pul();
    durumYaz();
    await bekle(ara);
  }
}

async function siraGecir() {
  oyun.sira = 1 - oyun.sira;
  await siraBaslat();
}

/* ---------- İNSANIN HAMLESİ ---------- */

/* Şu an oynanabilen pulların uzaklıkları */
const kaynaklar = () => [...new Set(kuralliAdimlar(oyun.d, oyun.sira, oyun.zarlar).map(a => a.nereden))];

function hamleBekle() {
  const o = oyun.sira;
  const liste = kaynaklar();
  secili = liste.length === 1 ? liste[0] : null;
  svgHazir(true);
  isaretle();

  const idler = [];
  if (gecmis.length) idler.push("geri-al");
  if (!liste.length) idler.push("bitir");
  dugmeler(o === 0 ? "sol" : "sag", ...idler);

  if (!liste.length) {
    mesaj("Hamlen tamam", oyun.zarlar.length ? "Kalan zarla oynayacak yer yok." : "Sırayı vermek için bitir.");
    if (klavye) bul("bitir").focus();
  } else {
    if (klavye) Tahta.svg.querySelector('.alan[tabindex="0"]')?.focus();
  }
}

function svgHazir(durum) {
  Tahta.svg.classList.toggle("hamlede", durum);
  if (!durum) Tahta.isaretle(oyun.d);
}

const seciliYollar = () => (secili === null ? new Map() : gidilebilirler(oyun.d, oyun.sira, oyun.zarlar, secili));

function isaretle() {
  const o = oyun.sira;
  Tahta.isaretle(
    oyun.d,
    kaynaklar().map(u => yerAdiVer(o, u)),
    secili === null ? null : yerAdiVer(o, secili),
    [...seciliYollar().keys()].map(u => yerAdiVer(o, u)),
  );
}

/* Tahtadaki yeri, sırası gelen oyuncunun uzaklığına çevirir */
function yerdenUzaklik(yer) {
  const o = oyun.sira;
  if (yer === "k" || yer === "k" + o) return KIRIK;
  if (yer === "t" + o) return TOPLANDI;
  if (typeof yer !== "number") return null;
  return o === 0 ? yer + 1 : 24 - yer;
}

/* Seçili pulu bu uzaklığa oynar; olmuyorsa false döner */
function oynaBuraya(uzaklik) {
  const yol = seciliYollar().get(uzaklik);
  if (!yol) return false;

  gecmis.push({ d: oyun.d, zarlar: oyun.zarlar });
  secili = null;
  svgHazir(false);
  dugmeler("sol");

  baslatAkis(async () => {
    await adimlariOyna(yol, 230);
    if (await elBittiMi()) return;
    hamleBekle();
  });
  return true;
}

/* Bir haneye dokunuldu (ya da klavyeyle seçildi) */
function dokunuldu(yer) {
  const u = yerdenUzaklik(yer);
  if (u === null) return;
  if (secili !== null && oynaBuraya(u)) return;
  // Seçili pula bir daha dokunmak: toplanabiliyorsa topla
  if (secili === u && oynaBuraya(TOPLANDI)) return;

  const liste = kaynaklar();
  if (liste.length === 1) return;          // tek seçenek zaten seçili
  secili = secili !== u && liste.includes(u) ? u : null;
  isaretle();
}

function geriAl() {
  const eski = gecmis.pop();
  if (!eski) return;
  akis++;
  oyun.d = eski.d;
  oyun.zarlar = eski.zarlar;
  Tahta.diz(oyun.d);
  Tahta.zarGoster(oyun.sira, oyun.atilan, oyun.zarlar);
  durumYaz();
  const [a, b] = oyun.atilan;
  mesaj(zarAdi(a, b), a === b ? `Dört kere ${a} oyna.` : `${a} ve ${b} oyna.`);
  Ses.pul();
  hamleBekle();
}

/* ---------- DOKUNMA, SÜRÜKLEME, KLAVYE ---------- */

let tutulan = null;    // parmağın altındaki pul: { x, y, u, pul, surukleniyor }
let klavye = false;    // son işlem klavyeyle mi yapıldı?

const hamlede = () => Tahta.svg.classList.contains("hamlede");

Tahta.svg.addEventListener("pointerdown", olay => {
  if (!hamlede() || olay.button || tutulan) return;
  const { x, y, yer } = Tahta.noktadakiYer(olay);
  const u = yerdenUzaklik(yer);
  tutulan = { id: olay.pointerId, x, y, yer, u: kaynaklar().includes(u) ? u : null, pul: null };
  Tahta.svg.setPointerCapture(olay.pointerId);
});

Tahta.svg.addEventListener("pointermove", olay => {
  if (!tutulan || olay.pointerId !== tutulan.id || tutulan.u === null) return;
  const { x, y } = Tahta.noktadakiYer(olay);

  // 10 birimden az oynadıysa sürükleme değil, dokunmadır
  if (!tutulan.pul && Math.hypot(x - tutulan.x, y - tutulan.y) > 10) {
    secili = tutulan.u;
    isaretle();
    tutulan.pul = Tahta.ustPul(yerAdiVer(oyun.sira, secili));
    tutulan.pul.parentNode.append(tutulan.pul);
    tutulan.pul.classList.add("elde");
  }
  if (tutulan.pul) Tahta.koy(tutulan.pul, [x, y]);
});

function birak(olay) {
  if (!tutulan || olay.pointerId !== tutulan.id) return;
  const t = tutulan;
  tutulan = null;

  if (t.pul) {
    t.pul.classList.remove("elde");
    const u = yerdenUzaklik(Tahta.noktadakiYer(olay).yer);
    if (olay.type === "pointercancel" || u === null || !oynaBuraya(u)) {
      Tahta.diz(oyun.d);                   // olmadı: pul yerine döner
    }
  } else if (olay.type === "pointerup") {
    dokunuldu(t.yer);
  }
}

Tahta.svg.addEventListener("pointerup", birak);
Tahta.svg.addEventListener("pointercancel", birak);

document.addEventListener("pointerdown", () => { klavye = false; }, true);
document.addEventListener("keydown", () => { klavye = true; }, true);

Tahta.svg.addEventListener("keydown", olay => {
  if (!hamlede()) return;
  if (olay.key === "Escape") {
    secili = null;
    return isaretle();
  }
  if (olay.key !== "Enter" && olay.key !== " ") return;
  const alan = olay.target.closest(".alan");
  if (!alan) return;
  olay.preventDefault();
  const yer = alan.dataset.yer;
  dokunuldu(isNaN(yer) ? yer : +yer);
});

/* ---------- ELİN VE MAÇIN SONU ---------- */

async function elBittiMi() {
  const o = oyun.sira;
  const cay = kazanc(oyun.d, o);
  if (!cay) return false;

  dugmeler("sag");
  svgHazir(false);
  oyun.skor[o] = Math.min(oyun.hedef, oyun.skor[o] + cay);
  durumYaz();

  const macBitti = oyun.skor[o] >= oyun.hedef;
  const mars = cay === 2;
  const tekKisi = oyun.mod !== "iki";
  const benKazandim = tekKisi && o === 0;

  if (tekKisi && o === 1) Ses.kaybet();
  else Ses.kazan();

  const kazanan = tekKisi ? (benKazandim ? "Sen kazandın" : `${ad(o)} kazandı`) : `${ad(o)} kazandı`;

  bul("bitti-baslik").textContent = mars ? `Mars! ${kazanan}` : kazanan;
  if (macBitti) {
    const odeyen = tekKisi ? (benKazandim ? `${ad(1)} ısmarlıyor` : "Senden") : `${ad(1 - o)} ısmarlıyor`;
    bul("bitti-yazi").textContent = `Maç ${oyun.skor[o]}-${oyun.skor[1 - o]} bitti. Çaylar: ${odeyen}.`;
  } else {
    bul("bitti-yazi").textContent = `${ad(0)} ${oyun.skor[0]}, ${ad(1)} ${oyun.skor[1]}. ${oyun.hedef} çaya ulaşan maçı alır.`;
  }
  cayCiz(bul("bitti-caylar"), oyun.skor[o], oyun.hedef);
  bul("sonraki").textContent = macBitti ? "Yeni maç" : "Sonraki el";

  // Yarım kalan maç sonraki elden devam etsin
  if (macBitti) {
    try { localStorage.removeItem("tavla"); } catch { /* kayıt kapalı */ }
  } else {
    oyun.d = baslangicDurumu();
    oyun.zarlar = [];
    oyun.atilan = [];
    kaydet();
  }

  await bekle(900);
  ekranGoster("bitti");
  bul("sonraki").focus({ preventScroll: true });
  return true;
}

/* ---------- YARIM KALAN OYUN ---------- */

function devamEt() {
  oyun = kayitOku();
  if (!oyun) return baslaEkrani();
  if (oyun.sira === null) return yeniEl();

  ekranGoster("oyun");
  Tahta.zarGizle(0);
  Tahta.zarGizle(1);
  Tahta.diz(oyun.d);
  durumYaz();
  gecmis = [];

  if (oyun.atilan.length) {
    Tahta.zarYuvarla(oyun.sira, oyun.atilan);
    dugmeler("sag");
    baslatAkis(async () => { await bekle(950); await zarSonrasi(); });
  } else {
    baslatAkis(siraBaslat);
  }
}

function baslaEkrani() {
  akis++;
  tutulan = null;
  secili = null;
  oyun = null;
  Tahta.svg.classList.remove("hamlede");
  Tahta.zarGizle(0);
  Tahta.zarGizle(1);
  Tahta.diz(baslangicDurumu());
  Tahta.isaretle(baslangicDurumu());
  dugmeler("sag");
  bul("devam").hidden = !kayitOku();
  ekranGoster("basla");
}

/* ---------- DÜĞMELER ---------- */

bul("ayarlar").addEventListener("submit", olay => {
  olay.preventDefault();
  Ses.baslat();
  const f = new FormData(olay.target);
  yeniMac(f.get("mod"), +f.get("hedef"));
  if (klavye) bul("zar-at").focus({ preventScroll: true });
  sahne.scrollIntoView({ behavior: azHareket ? "auto" : "smooth" });
});

function ipucuYaz() {
  bul("mod-ipucu").textContent = MODLAR[new FormData(bul("ayarlar")).get("mod")].ipucu;
}

bul("ayarlar").addEventListener("change", ipucuYaz);

bul("devam").addEventListener("click", () => { Ses.baslat(); devamEt(); });

bul("zar-at").addEventListener("click", () => {
  Ses.baslat();
  baslatAkis(oyun.sira === null ? baslayaniSec : zarAt);
});

bul("geri-al").addEventListener("click", geriAl);

bul("bitir").addEventListener("click", () => {
  svgHazir(false);
  baslatAkis(siraGecir);
});

bul("sonraki").addEventListener("click", () => {
  if (Math.max(...oyun.skor) >= oyun.hedef) baslaEkrani();
  else yeniEl();
});

bul("cik").addEventListener("click", baslaEkrani);

bul("ses").addEventListener("click", olay => {
  const acik = olay.target.getAttribute("aria-pressed") !== "true";
  olay.target.setAttribute("aria-pressed", acik);
  olay.target.textContent = acik ? "Ses açık" : "Ses kapalı";
  Ses.ayarla(acik);
});

ipucuYaz();
Tahta.svg.classList.add("ilk-dizilis");
baslaEkrani();
setTimeout(() => Tahta.svg.classList.remove("ilk-dizilis"), 100);
