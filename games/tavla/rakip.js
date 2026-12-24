/* ==========================================================
   RAKİP: bilgisayarın hamle seçimi.

   Zarlar rastgele atılır; bu dosya gelecek zarı bilmez.
   Yalnızca "bu tahta benim için ne kadar iyi?" sorusuna
   puan verir ve en yüksek puanlı hamleyi oynar.

   Çırak  puanlara büyük bir rastgele hata katar, sık yanılır
   Kalfa  yalnızca kendi hamlesinin sonucuna bakar, arada yanılır
   Usta   rakibin 21 olası zarına vereceği en iyi cevabı da hesaplar
========================================================== */

const HATA_PAYI = { cirak: 60, kalfa: 22, usta: 0 };
const DUSUNME_SINIRI = 400;   // Usta en çok bu kadar düşünür (milisaniye)

/* 21 farklı zar. 6-5 iki türlü gelebilir (6-5, 5-6), 6-6 tek türlü */
const BUTUN_ZARLAR = [];
for (let a = 1; a <= 6; a++) {
  for (let b = a; b <= 6; b++) BUTUN_ZARLAR.push({ a, b, sans: (a === b ? 1 : 2) / 36 });
}

/* Kapı almanın değeri; sıra = uzaklık. En değerlisi 5, 4 ve 7 */
const KAPI_DEGERI = [0, 1, 2.5, 5, 7.5, 9, 7, 7.5, 4, 2.5, 2.5, 1.5, 1, 1.5, 1, 1.5, 2, 2.5, 4, 3, 6, 6.5, 4, 2, 1];

/* İki tarafın pulları birbirini geçti mi? Geçtiyse kırma bitti, yarış başladı */
function yarisMi(d) {
  if (d.kirik[0] || d.kirik[1]) return false;
  let en0 = 24, en1 = 24;
  while (en0 > 0 && !pulSay(d, 0, en0)) en0--;
  while (en1 > 0 && !pulSay(d, 1, en1)) en1--;
  return en0 + en1 < 25;
}

/* Açık pulun bir sonraki zarda kırılma ihtimali (0-1) */
function kirilmaSansi(d, oyuncu, uzaklik) {

  const rakip = 1 - oyuncu;
  const hedef = KIRIK - uzaklik;                     // rakibin gözünden aynı hane
  const acik = u => u > 0 && pulSay(d, oyuncu, KIRIK - u) < 2;

  const vuranlar = [];
  for (let u = hedef + 1; u <= KIRIK; u++) {
    if (pulSay(d, rakip, u) && (!d.kirik[rakip] || u === KIRIK)) vuranlar.push(u);
  }
  if (!vuranlar.length) return 0;

  let sans = 0;
  for (const z of BUTUN_ZARLAR) {
    const vurur = vuranlar.some(u => {
      const mesafe = u - hedef;
      if (z.a === z.b) {
        for (let k = 1; k <= 4; k++) {
          if (mesafe === k * z.a) return true;
          if (!acik(u - k * z.a)) return false;
        }
        return false;
      }
      if (mesafe === z.a || mesafe === z.b) return true;
      return mesafe === z.a + z.b && (acik(u - z.a) || acik(u - z.b));
    });
    if (vurur) sans += z.sans;
  }
  return sans;
}

/* Bir oyuncunun duruşunun puanı (temas varken) */
function durusPuani(d, oyuncu, siraRakipte) {

  const rakip = 1 - oyuncu;
  let puan = 0, evKapisi = 0, rakipEvKapisi = 0;

  for (let u = 1; u <= 6; u++) {
    if (pulSay(d, oyuncu, u) >= 2) evKapisi++;
    if (pulSay(d, rakip, u) >= 2) rakipEvKapisi++;
  }

  // Rakibin en gerideki pulu, bizim gözümüzden hangi hanede?
  let geride = 25;
  while (geride > 0 && !pulSay(d, rakip, geride)) geride--;
  const rakipYeri = KIRIK - geride;

  let zincir = 0;
  for (let u = 1; u <= 24; u++) {
    const n = pulSay(d, oyuncu, u);

    if (n >= 2) {
      const ise_yarar = u > rakipYeri;               // rakibin önünü kesiyor mu?
      puan += KAPI_DEGERI[u] * (ise_yarar ? 1 : 0.35);
      puan -= Math.max(0, n - 3) * 1.6;              // üst üste yığmak israftır
      zincir++;
      if (ise_yarar && zincir >= 3) puan += [0, 0, 0, 3, 8, 14, 22][Math.min(6, zincir)];
    } else {
      zincir = 0;
    }

    if (n === 1) {
      const kayip = (KIRIK - u) + 5 + rakipEvKapisi * 5;
      puan -= kirilmaSansi(d, oyuncu, u) * kayip * (siraRakipte ? 1 : 0.3);
    }
  }

  // Kırık pul: rakibin evi ne kadar kapalıysa o kadar kötü
  puan -= d.kirik[oyuncu] * (4 + rakipEvKapisi * rakipEvKapisi * 1.5);

  // En geride kalan pullar önlerindeki duvarı geçmekte zorlanır
  let duvar = 0;
  for (let u = 1; u <= 9; u++) if (pulSay(d, rakip, u) >= 2) duvar++;
  puan -= (pulSay(d, oyuncu, 24) + pulSay(d, oyuncu, 23)) * duvar * 1.1;

  return puan;
}

/* Tahtanın oyuncu için değeri. Büyük = iyi */
function tahtaDegeri(d, oyuncu, siradaki) {

  const rakip = 1 - oyuncu;

  const k = kazanc(d, oyuncu);
  if (k) return 200 * k;
  const r = kazanc(d, rakip);
  if (r) return -200 * r;

  const yol = kalanYol(d, rakip) - kalanYol(d, oyuncu);

  if (yarisMi(d)) {
    let puan = yol * 1.5 + (d.toplanan[oyuncu] - d.toplanan[rakip]) * 5;
    for (let u = 1; u <= 6; u++) {
      if (!pulSay(d, oyuncu, u)) puan -= 1;          // boş hane zarı boşa harcatır
      if (!pulSay(d, rakip, u)) puan += 1;
    }
    if (!d.toplanan[oyuncu] && d.toplanan[rakip] > 5) puan -= 20;   // mars tehlikesi
    return puan;
  }

  return yol * 0.45
    + (d.toplanan[oyuncu] - d.toplanan[rakip]) * 3
    + durusPuani(d, oyuncu, siradaki !== oyuncu)
    - durusPuani(d, rakip, siradaki !== rakip);
}

/* Rakibin 21 zarına da en iyi cevabı verdiğini varsayan ortalama değer */
function ileriBak(d, oyuncu) {
  const rakip = 1 - oyuncu;
  let toplam = 0;
  for (const z of BUTUN_ZARLAR) {
    let enKotu = Infinity;
    for (const h of butunHamleler(d, rakip, zarlariAc(z.a, z.b))) {
      enKotu = Math.min(enKotu, tahtaDegeri(h.d, oyuncu, oyuncu));
    }
    toplam += enKotu * z.sans;
  }
  return toplam;
}

/* Oynanacak adımların listesini döndürür (oynanacak hamle yoksa boş liste) */
function hamleSec(d, oyuncu, zarlar, seviye) {

  const hamleler = butunHamleler(d, oyuncu, zarlar);
  if (hamleler.length === 1) return hamleler[0].adimlar;

  for (const h of hamleler) {
    h.puan = tahtaDegeri(h.d, oyuncu, 1 - oyuncu);
    h.puan += (Math.random() - 0.5) * HATA_PAYI[seviye];
  }
  hamleler.sort((x, y) => y.puan - x.puan);

  // Usta, en iyi görünen 6 hamleyi bir adım daha ileriden tartar
  if (seviye === "usta" && !kazanc(hamleler[0].d, oyuncu)) {
    const bitis = performance.now() + DUSUNME_SINIRI;
    const adaylar = [];
    for (const h of hamleler.slice(0, 6)) {
      if (adaylar.length > 1 && performance.now() > bitis) break;
      h.puan = ileriBak(h.d, oyuncu);
      adaylar.push(h);
    }
    adaylar.sort((x, y) => y.puan - x.puan);
    return adaylar[0].adimlar;
  }

  return hamleler[0].adimlar;
}
