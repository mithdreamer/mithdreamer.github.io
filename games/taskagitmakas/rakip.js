/* ==========================================================
   KURALLAR VE RAKİP: Ekranla ilgili hiçbir şey yok.
   Seçimler sayıyla tutulur: 0 taş, 1 kağıt, 2 makas.
   Her sayı bir öncekini yener (1, 0'ı; 2, 1'i; 0, 2'yi).
========================================================== */

const Kural = {

  /* 0: berabere, 1: a kazandı, 2: b kazandı */
  sonuc: (a, b) => (a - b + 3) % 3,

  /* Verilen seçimi yenen seçim */
  yenen: x => (x + 1) % 3,

};

const Rakip = (() => {

  const rastgele = () => Math.floor(Math.random() * 3);

  /* Kurnaz'ın baktığı ipuçları. Her biri geçmişten kısa bir
     "durum" yazısı üretir. Aynı durum yeniden gelince, oyuncunun
     o durumda eskiden ne seçtiğine bakılır.
     g: geçmiş turlar, i: tahmin edilecek turun sırası */

  const ben = t => t.ben;
  const ikisi = t => t.ben + "" + t.rakip;

  const son = (oku, adet) => (g, i) =>
    i < adet ? null : g.slice(i - adet, i).map(oku).join("-");

  const ipuclari = [
    () => "hep",              /* en çok neyi seçiyor? */
    son(ben, 1),              /* taştan sonra ne geliyor? */
    son(ben, 2),
    son(ben, 3),
    son(ikisi, 1),            /* kazanınca, kaybedince ne yapıyor? */
    son(ikisi, 2),
  ];

  const enCok = s => s.indexOf(Math.max(...s));

  /* Oyuncunun sıradaki seçimi için üç ağırlık döndürür */

  function tahmin(gecmis) {

    const defter = ipuclari.map(() => ({}));
    const guven = ipuclari.map(() => 0);
    const toplam = [0, 0, 0];

    for (let i = 0; i <= gecmis.length; i++) {

      ipuclari.forEach((ipucu, k) => {

        const durum = ipucu(gecmis, i);
        if (durum === null) return;

        const sayac = defter[k][durum] || (defter[k][durum] = [0, 0, 0]);
        const bilinen = sayac[0] + sayac[1] + sayac[2];

        /* Son adım: gerçek tahmin. Tutmayan ipucunun sözü geçmez */

        if (i === gecmis.length) {
          if (bilinen && guven[k] > 0) {
            sayac.forEach((n, s) => { toplam[s] += guven[k] * n / bilinen; });
          }
          return;
        }

        const gercek = gecmis[i].ben;

        /* Bu ipucu bu turu bilir miydi? Eski turların etkisi azalır */

        if (bilinen) {
          guven[k] = guven[k] * 0.9 + (enCok(sayac) === gercek ? 1 : -0.5);
        }

        /* Eski alışkanlıklar yavaş yavaş unutulur */

        sayac.forEach((n, s) => { sayac[s] = n * 0.93; });
        sayac[gercek] += 1;

      });

    }

    return toplam;

  }

  function kurnaz(gecmis) {

    /* Arada bir rastgele oynar ki o da kolay okunmasın */

    if (gecmis.length < 3 || Math.random() < 0.1) return rastgele();

    const t = tahmin(gecmis);
    if (t[0] + t[1] + t[2] === 0) return rastgele();

    /* Her seçimin beklenen kazancı: yendiği eksi yenildiği */

    const kazanc = [0, 1, 2].map(s => t[(s + 2) % 3] - t[Kural.yenen(s)]);
    const enIyi = Math.max(...kazanc);
    const adaylar = [0, 1, 2].filter(s => kazanc[s] > enIyi - 1e-9);

    return adaylar[Math.floor(Math.random() * adaylar.length)];

  }

  return { rastgele, kurnaz };

})();
