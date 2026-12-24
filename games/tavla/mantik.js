/* ==========================================================
   MANTIK: tavlanın kuralları. Ekranla hiç ilgisi yok.

   Durum (d) şöyle tutulur:
     tahta     24 sayı. Artı = 0. oyuncunun pulları (sedef),
               eksi = 1. oyuncunun pulları (abanoz)
     kirik     [0. oyuncunun, 1. oyuncunun] kırık pul sayısı
     toplanan  [0. oyuncunun, 1. oyuncunun] topladığı pul sayısı

   Haneleri "uzaklık" ile sayarız: pulun toplanmaya kaç adımı
   kaldığı. 1-6 kendi evi, 24 en uzak hane, 25 kırık pul,
   0 toplanmış pul. Böylece aynı kod iki oyuncu için de çalışır.
========================================================== */

const KIRIK = 25;
const TOPLANDI = 0;

/* Uzaklığı tahta dizisindeki sıraya çevirir */
const hane = (oyuncu, uzaklik) => (oyuncu === 0 ? uzaklik - 1 : 24 - uzaklik);

/* Bu hanede oyuncunun kaç pulu var? */
function pulSay(d, oyuncu, uzaklik) {
  if (uzaklik === KIRIK) return d.kirik[oyuncu];
  const n = d.tahta[hane(oyuncu, uzaklik)];
  return Math.max(0, oyuncu === 0 ? n : -n);
}

function baslangicDurumu() {
  const d = { tahta: Array(24).fill(0), kirik: [0, 0], toplanan: [0, 0] };
  for (const [uzaklik, adet] of [[24, 2], [13, 5], [8, 3], [6, 5]]) {
    d.tahta[hane(0, uzaklik)] += adet;
    d.tahta[hane(1, uzaklik)] -= adet;
  }
  return d;
}

const kopya = d => ({
  tahta: d.tahta.slice(),
  kirik: d.kirik.slice(),
  toplanan: d.toplanan.slice(),
});

/* Bütün pulları toplamak için gereken toplam adım */
function kalanYol(d, oyuncu) {
  let t = 0;
  for (let u = 1; u <= KIRIK; u++) t += u * pulSay(d, oyuncu, u);
  return t;
}

/* 5-5 atınca dört kere 5 oynanır */
const zarlariAc = (a, b) => (a === b ? [a, a, a, a] : [a, b]);

/* ---------- TEK ADIM ---------- */

/* Tek bir zarla oynanabilecek adımlar: { nereden, nereye, zar } */
function zarAdimlari(d, oyuncu, zar) {

  const rakip = 1 - oyuncu;
  const adimlar = [];

  // Kırık pul varken başka pul oynanamaz
  if (d.kirik[oyuncu] > 0) {
    const nereye = KIRIK - zar;
    if (pulSay(d, rakip, KIRIK - nereye) < 2) adimlar.push({ nereden: KIRIK, nereye, zar });
    return adimlar;
  }

  let enUzak = 24;
  while (enUzak > 0 && !pulSay(d, oyuncu, enUzak)) enUzak--;

  for (let u = enUzak; u >= 1; u--) {
    if (!pulSay(d, oyuncu, u)) continue;
    const nereye = u - zar;

    if (nereye > 0) {
      // Rakibin iki ya da daha çok pulu varsa kapı kapalıdır
      if (pulSay(d, rakip, KIRIK - nereye) < 2) adimlar.push({ nereden: u, nereye, zar });
    } else if (enUzak <= 6 && (nereye === 0 || u === enUzak)) {
      // Toplama: bütün pullar evde olmalı. Büyük zar ancak en arkadaki pulu toplar
      adimlar.push({ nereden: u, nereye: TOPLANDI, zar });
    }
  }

  return adimlar;
}

/* Adımı oynar ve yeni durumu döndürür; eski durum değişmez */
function adimOyna(d, oyuncu, { nereden, nereye }) {

  const yeni = kopya(d);
  const isaret = oyuncu === 0 ? 1 : -1;

  if (nereden === KIRIK) yeni.kirik[oyuncu]--;
  else yeni.tahta[hane(oyuncu, nereden)] -= isaret;

  if (nereye === TOPLANDI) {
    yeni.toplanan[oyuncu]++;
  } else {
    const i = hane(oyuncu, nereye);
    if (yeni.tahta[i] === -isaret) {      // rakibin tek pulu: kırılır
      yeni.tahta[i] = 0;
      yeni.kirik[1 - oyuncu]++;
    }
    yeni.tahta[i] += isaret;
  }

  return yeni;
}

/* ---------- KURALA UYGUN HAMLELER ---------- */

const anahtar = (d, zarlar) => d.tahta.join() + "|" + d.kirik + "|" + zarlar;

const zarsiz = (zarlar, zar) => {
  const yeni = zarlar.slice();
  yeni.splice(yeni.indexOf(zar), 1);
  return yeni;
};

/* Bu zarlarla en çok kaç adım oynanabilir? */
function enCokAdim(d, oyuncu, zarlar, bellek = new Map()) {

  if (!zarlar.length) return 0;

  const k = anahtar(d, zarlar);
  if (bellek.has(k)) return bellek.get(k);

  let enCok = 0;
  for (const zar of new Set(zarlar)) {
    for (const adim of zarAdimlari(d, oyuncu, zar)) {
      enCok = Math.max(enCok, 1 + enCokAdim(adimOyna(d, oyuncu, adim), oyuncu, zarsiz(zarlar, zar), bellek));
      if (enCok === zarlar.length) break;
    }
    if (enCok === zarlar.length) break;
  }

  bellek.set(k, enCok);
  return enCok;
}

/* Kural: iki zar da oynanabiliyorsa ikisini de oynamak zorunludur.
   Yalnızca biri oynanabiliyorsa büyük olan oynanır. */
function kuralliAdimlar(d, oyuncu, zarlar) {

  const bellek = new Map();
  const enCok = enCokAdim(d, oyuncu, zarlar, bellek);
  if (!enCok) return [];

  let sonuc = [];
  for (const zar of new Set(zarlar)) {
    for (const adim of zarAdimlari(d, oyuncu, zar)) {
      const kalan = enCokAdim(adimOyna(d, oyuncu, adim), oyuncu, zarsiz(zarlar, zar), bellek);
      if (1 + kalan === enCok) sonuc.push(adim);
    }
  }

  if (enCok === 1 && zarlar.length === 2) {
    const buyuk = Math.max(...sonuc.map(a => a.zar));
    sonuc = sonuc.filter(a => a.zar === buyuk);
  }

  return sonuc;
}

/* Bir puldan başlayıp gidilebilecek bütün haneler.
   3-5 atınca aynı pul 3, 5 ya da 8 gidebilir.
   Sonuç: Map(nereye -> oynanacak adımlar) */
function gidilebilirler(d, oyuncu, zarlar, nereden) {

  const yollar = new Map();

  (function ilerle(durum, kalanZar, yer, yol) {
    for (const adim of kuralliAdimlar(durum, oyuncu, kalanZar)) {
      if (adim.nereden !== yer) continue;
      const yeniYol = [...yol, adim];
      const eski = yollar.get(adim.nereye);
      if (!eski || eski.length > yeniYol.length) yollar.set(adim.nereye, yeniYol);
      if (adim.nereye !== TOPLANDI && nereden !== KIRIK) {
        ilerle(adimOyna(durum, oyuncu, adim), zarsiz(kalanZar, adim.zar), adim.nereye, yeniYol);
      }
    }
  })(d, zarlar, nereden, []);

  return yollar;
}

/* Bir zar için oynanabilecek bütün hamleler (bilgisayar kullanır).
   Aynı sonuca varan hamlelerden yalnızca biri tutulur. */
function butunHamleler(d, oyuncu, zarlar) {

  let katman = [{ d, zarlar, adimlar: [] }];
  let son = katman;

  while (katman.length) {
    son = katman;
    katman = [];
    const gorulen = new Set();

    for (const h of son) {
      for (const zar of new Set(h.zarlar)) {
        const kalan = zarsiz(h.zarlar, zar);
        for (const adim of zarAdimlari(h.d, oyuncu, zar)) {
          const yeni = adimOyna(h.d, oyuncu, adim);
          const k = anahtar(yeni, kalan);
          if (gorulen.has(k)) continue;
          gorulen.add(k);
          katman.push({ d: yeni, zarlar: kalan, adimlar: [...h.adimlar, adim] });
        }
      }
    }
  }

  if (son[0].adimlar.length === 1 && zarlar.length === 2) {
    const buyuk = Math.max(...son.map(h => h.adimlar[0].zar));
    son = son.filter(h => h.adimlar[0].zar === buyuk);
  }

  return son;
}

/* 0: oyun sürüyor, 1: normal kazanç, 2: mars (rakip hiç toplayamadı) */
function kazanc(d, oyuncu) {
  if (d.toplanan[oyuncu] < 15) return 0;
  return d.toplanan[1 - oyuncu] === 0 ? 2 : 1;
}
