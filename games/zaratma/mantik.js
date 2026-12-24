/* ==========================================================
   MANTIK: oyunun kuralları ve bilgisayar rakipler.
   Bu dosya ekrana hiçbir şey çizmez.
========================================================== */

const HEDEF = 100;               // kilim 100 sırada biter

const zarSayisi = () => 1 + Math.floor(Math.random() * 6);

/* İki zarın kaç sıra dokuduğu.
   1 varsa ip kopar (0), çift gelirse iki katı sayılır. */
function atisDegeri(a, b) {
  if (a === 1 || b === 1) return 0;
  return a === b ? (a + b) * 2 : a + b;
}

/* Rakipler aynı zarı atar; farkları ne zaman düğüm attıklarıdır.
   durSiniri: o turda kaç sıra birikince durur.

   Hesaplı'nın 22'si hesaptan gelir: 36 atışın 11'inde ip kopar,
   kalan 25'i toplam 240 sıra kazandırır. Elde t sıra varken bir
   daha atmak, 240 > 11 x t olduğu sürece kârlıdır: t < 21,8 */
const RAKIPLER = {
  temkinli: { ad: "Temkinli", durSiniri: 9,  ipucu: "Az dokur, hemen düğüm atar." },
  gozukara: { ad: "Gözü kara", durSiniri: 38, ipucu: "Durmayı pek bilmez. Ya çok dokur ya ipi koparır." },
  hesapli:  { ad: "Hesaplı",  durSiniri: 22, ipucu: "Olasılık hesabı yapar. En zor rakip." },
};

/* Bilgisayar düğüm atsın mı? */
function dugumAtsinMi(rakip, benim, onun, tur) {
  if (benim + tur >= HEDEF) return true;
  // Hesaplı, karşı taraf bitirmek üzereyse durmaz: sıra bir daha gelmeyebilir
  if (rakip === "hesapli" && onun >= 82) return false;
  return tur >= RAKIPLER[rakip].durSiniri;
}
