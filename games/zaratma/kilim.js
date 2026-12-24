/* ==========================================================
   KİLİM: puan tablosu. Her puan bir sıra dokumadır.
   Kilimin tamamı önce gizli bir canvas'a ilmek ilmek çizilir,
   ekrana yalnızca dokunmuş kadarı kopyalanır.
========================================================== */

const AZ_HAREKET = matchMedia("(prefers-reduced-motion: reduce)");

const Kilim = (() => {

  const SUTUN = 40, SIRA = 100;      // ilmek sayısı
  const IE = 6, IB = 4;              // bir ilmeğin eni ve boyu
  const SOL = 30, UST = 26;          // kilimin tezgahtaki yeri
  const EN = SUTUN * IE, BOY = SIRA * IB;

  const KOK = "#a3242b", CIVIT = "#22356b", KREM = "#f3e3c3",
        SAFRAN = "#e9ab3c", CEVIZ = "#33190f", YESIL = "#4b7050";

  /* Desenler: hangi ilmek hangi renk?
     u = ortaya uzaklık. Sağ ve sol aynı u'yu aldığı için
     desen kendiliğinden simetrik olur. */

  const bas = y => {                 // kilimin iki ucundaki düz şeritler
    const k = Math.min(y, SIRA - 1 - y);
    return k < 2 ? CEVIZ : k < 4 ? KREM : k < 6 ? YESIL : k < 7 ? KREM : null;
  };

  const desenler = [

    // Kök boya kırmızısı, basamaklı göbekler
    (x, y) => {
      if (bas(y)) return bas(y);
      const u = Math.floor(Math.abs(x - 19.5));
      if (u > 17) return CEVIZ;
      if (u > 13) return (y + (u - 14) * 2) % 10 < 5 ? KREM : CIVIT;
      if (u === 13) return CEVIZ;
      const v = Math.floor(Math.abs(((y - 7) % 28.7) - 14));
      const d = Math.floor(u / 2) * 2 + Math.floor(v / 2) * 2;
      return d < 2 ? KREM : d < 4 ? KOK : d < 6 ? SAFRAN : d < 10 ? CIVIT
           : d < 12 ? KREM : d < 18 ? KOK : d < 20 ? SAFRAN : YESIL;
    },

    // Çivit mavisi, iç içe oklar
    (x, y) => {
      if (bas(y)) return bas(y);
      const u = Math.floor(Math.abs(x - 19.5));
      if (u > 17) return CEVIZ;
      if (u > 14) return y % 6 < 3 ? KOK : KREM;
      if (u === 14) return CEVIZ;
      const k = (y + Math.floor(u / 2) * 2) % 24;
      if (u < 2) return k % 12 < 6 ? KREM : KOK;
      return k < 9 ? CIVIT : k < 11 ? KREM : k < 15 ? KOK : k < 17 ? KREM
           : k < 21 ? CIVIT : SAFRAN;
    },

  ];

  function tamKilim(desen) {
    const c = document.createElement("canvas");
    c.width = EN * 2; c.height = BOY * 2;
    const r = c.getContext("2d");
    r.scale(2, 2);
    for (let y = 0; y < SIRA; y++) {
      for (let x = 0; x < SUTUN; x++) {
        const px = x * IE, py = BOY - (y + 1) * IB;    // alttan üste
        r.fillStyle = desen(x, y);
        r.fillRect(px, py, IE, IB);
        // Yün düz renk değildir: her ilmek biraz açık ya da koyu
        const f = Math.random();
        r.fillStyle = f < 0.5 ? `rgb(0 0 0 / ${f * 0.24})` : `rgb(255 255 255 / ${(f - 0.5) * 0.2})`;
        r.fillRect(px, py, IE, IB);
        // İlmeğin altındaki ve yanındaki gölge
        r.fillStyle = "rgb(20 5 0 / 0.28)";
        r.fillRect(px, py + IB - 0.8, IE, 0.8);
        r.fillRect(px, py, 0.7, IB);
      }
    }
    return c;
  }

  /* Bir tezgah kurar. Dönen nesnenin tek işi var: git(dugumlu, gevsek) */
  function kur(tuval, no) {

    tuval.width = (EN + SOL * 2) * 2;
    tuval.height = (BOY + UST * 2) * 2;
    const r = tuval.getContext("2d");
    r.scale(2, 2);

    const kilim = tamKilim(desenler[no]);
    const ip = [KOK, CIVIT][no];

    let gorunen = SIRA, dugumlu = SIRA, hedef = SIRA, hiz = 60;
    let bitince = null, sonAn = 0;

    function ahsap(x, y, w, h) {
      r.fillStyle = "#6b3a1e"; r.fillRect(x, y, w, h);
      r.fillStyle = "rgb(255 220 170 / 0.25)"; r.fillRect(x, y, w, 2.5);
      r.fillStyle = "rgb(20 5 0 / 0.35)"; r.fillRect(x, y + h - 3, w, 3);
    }

    function parca(altSira, ustSira) {
      if (ustSira <= altSira) return;
      const y = BOY - ustSira * IB, h = (ustSira - altSira) * IB;
      r.drawImage(kilim, 0, y * 2, EN * 2, h * 2, SOL, UST + y, EN, h);
    }

    function ciz(an = 0) {
      r.clearRect(0, 0, EN + SOL * 2, BOY + UST * 2);

      // Tezgahın yan direkleri ve çözgü ipleri
      r.fillStyle = "#54290f";
      r.fillRect(8, 6, 11, BOY + UST * 2 - 6);
      r.fillRect(EN + SOL * 2 - 19, 6, 11, BOY + UST * 2 - 6);
      r.strokeStyle = "#fdf1d8"; r.lineWidth = 1.1;
      r.beginPath();
      for (let x = 0; x <= SUTUN; x++) {
        r.moveTo(SOL + x * IE, UST); r.lineTo(SOL + x * IE, UST + BOY);
      }
      r.stroke();

      const tam = Math.floor(gorunen);
      const dug = Math.min(tam, dugumlu);

      parca(0, dug);

      // Gevşek sıralar: soluk ve kenarlarından ip sarkıyor
      if (tam > dug) {
        const y = UST + BOY - tam * IB, h = (tam - dug) * IB;
        parca(dug, tam);
        r.fillStyle = "rgb(255 246 225 / 0.42)";
        r.fillRect(SOL, y, EN, h);
        r.strokeStyle = ip; r.lineWidth = 1.6;
        r.beginPath();
        for (let s = dug; s < tam; s += 2) {
          const yy = UST + BOY - (s + 0.5) * IB, u = 5 + (s * 7) % 5;
          r.moveTo(SOL, yy); r.quadraticCurveTo(SOL - u, yy, SOL - u, yy + 6);
          r.moveTo(SOL + EN, yy); r.quadraticCurveTo(SOL + EN + u, yy, SOL + EN + u, yy + 6);
        }
        r.stroke();
      }

      // Yarım sıra: mekik bir soldan bir sağdan gelir
      const kesir = gorunen - tam;
      if (kesir > 0) {
        const w = EN * kesir, sagdan = tam % 2;
        const y = BOY - (tam + 1) * IB, x = sagdan ? EN - w : 0;
        r.drawImage(kilim, x * 2, y * 2, w * 2, IB * 2, SOL + x, UST + y, w, IB);

        // Mekiğin ucundaki ip
        const ux = SOL + (sagdan ? EN - w : w), uy = UST + y + 2;
        const sal = Math.sin(an / 60) * 14;
        r.strokeStyle = ip; r.lineWidth = 2.2;
        r.beginPath(); r.moveTo(ux, uy);
        r.bezierCurveTo(ux + sal, uy - 22, ux - sal * 1.6, uy - 30, ux + sal, uy - 52);
        r.stroke();
      }

      ahsap(0, 4, EN + SOL * 2, UST - 6);
      ahsap(0, UST + BOY, EN + SOL * 2, UST - 6);
    }

    function kare(an) {
      const dt = Math.min(0.05, (an - sonAn) / 1000);
      sonAn = an;
      const fark = hedef - gorunen;
      const adim = hiz * dt;
      gorunen = Math.abs(fark) <= adim ? hedef : gorunen + Math.sign(fark) * adim;
      ciz(an);
      if (gorunen === hedef) {
        const b = bitince; bitince = null;
        b?.();
      } else requestAnimationFrame(kare);
    }

    /* Kilimi bu hale getirir. Animasyon bitince söz (Promise) yerine gelir */
    function git(yeniDugumlu, gevsek = 0) {
      const calisiyor = gorunen !== hedef;
      dugumlu = yeniDugumlu;
      hedef = Math.min(SIRA, yeniDugumlu + gevsek);
      if (AZ_HAREKET.matches) gorunen = hedef;
      if (gorunen === hedef) { ciz(); bitince?.(); bitince = null; return Promise.resolve(); }
      // Uzun yol da kısa yol da yaklaşık aynı sürede biter
      hiz = Math.max(18, Math.abs(hedef - gorunen) / 0.8);
      bitince?.();
      return new Promise(tamam => {
        bitince = tamam;
        if (!calisiyor) { sonAn = performance.now(); requestAnimationFrame(kare); }
      });
    }

    ciz();
    return { git };
  }

  return { kur };

})();
