/* ==========================================================
   MANTIK: Tetris'in kuralları.
   Burada ekran, ses veya tuş yok; sadece sayılar ve kurallar var.
   Bir şey olunca olay("ad", bilgi) ile haber verir,
   oyun.js bu haberi duyup ekranı ve sesi çalıştırır.
========================================================== */

const Mantik = (() => {

  const EN = 10;      // sütun sayısı
  const GIZLI = 2;    // tahtanın üstündeki görünmeyen satırlar (parça burada doğar)
  const BOY = 20 + GIZLI;

  const KILIT_SURESI = 0.5;     // yere değen parça bu kadar saniye oynatılabilir
  const KILIT_HAKKI = 15;       // yerdeyken süreyi en fazla bu kadar kez tazeler
  const TEMIZLIK_SURESI = 0.42; // dolu satırların patlama animasyonu

  const SEKIL = {
    I: ["....", "####", "....", "...."],
    J: ["#..", "###", "..."],
    L: ["..#", "###", "..."],
    O: ["##", "##"],
    S: [".##", "##.", "..."],
    T: [".#.", "###", "..."],
    Z: ["##.", ".##", "..."],
  };

  const TIPLER = Object.keys(SEKIL);

  /* Duvara yaslı parça dönerken sığmazsa sırayla bu kaydırmalar denenir (SRS kuralı).
     Anahtar: eski yön + yeni yön. Değerler: [sağa, yukarı] */

  const KAYDIR = {
    "01": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "10": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "12": [[0, 0], [1, 0], [1, -1], [0, 2], [1, 2]],
    "21": [[0, 0], [-1, 0], [-1, 1], [0, -2], [-1, -2]],
    "23": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
    "32": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "30": [[0, 0], [-1, 0], [-1, -1], [0, 2], [-1, 2]],
    "03": [[0, 0], [1, 0], [1, 1], [0, -2], [1, -2]],
  };

  const KAYDIR_I = {
    "01": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "10": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "12": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
    "21": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "23": [[0, 0], [2, 0], [-1, 0], [2, 1], [-1, -2]],
    "32": [[0, 0], [-2, 0], [1, 0], [-2, -1], [1, 2]],
    "30": [[0, 0], [1, 0], [-2, 0], [1, -2], [-2, 1]],
    "03": [[0, 0], [-1, 0], [2, 0], [-1, 2], [2, -1]],
  };

  const SATIR_PUANI = [0, 100, 300, 500, 800];

  /* Parçanın dolu karelerini [x, y] listesi olarak verir; yon kadar sağa çevrilmiş */

  function kareler(tip, yon) {

    const n = SEKIL[tip].length;
    const liste = [];

    SEKIL[tip].forEach((satir, y) => {
      [...satir].forEach((harf, x) => {
        if (harf !== "#") return;
        let [a, b] = [x, y];
        for (let i = 0; i < yon; i++) [a, b] = [n - 1 - b, a];
        liste.push([a, b]);
      });
    });

    return liste;

  }

  /* Bir satır düşme süresi (saniye). Seviye arttıkça kısalır. */

  function dusmeSuresi(seviye) {
    return Math.max(0.045, Math.pow(0.86, seviye - 1));
  }

  function yeniOyun(olay = () => {}, rastgele = Math.random) {

    const o = {
      tahta: Array.from({ length: BOY }, () => new Array(EN).fill(null)),
      parca: null,
      sirada: [],
      saklanan: null,
      saklandi: false,   // her parçada bir kez saklanabilir
      puan: 0,
      satir: 0,
      seviye: 1,
      kombo: -1,
      dortluSeri: false, // arka arkaya dörtlü = 1,5 kat puan
      bitti: false,
      dolu: null,        // patlamakta olan satırların numaraları
    };

    let sayac = 0, kilit = 0, hak = 0, bekle = 0, torba = [];

    /* 7'li torba: her 7 parçada her şekil tam bir kez gelir */

    function cek() {
      if (!torba.length) {
        torba = [...TIPLER];
        for (let i = torba.length - 1; i > 0; i--) {
          const j = Math.floor(rastgele() * (i + 1));
          [torba[i], torba[j]] = [torba[j], torba[i]];
        }
      }
      return torba.pop();
    }

    function sigar(tip, yon, px, py) {
      return kareler(tip, yon).every(([x, y]) => {
        const X = px + x, Y = py + y;
        return X >= 0 && X < EN && Y >= 0 && Y < BOY && !o.tahta[Y][X];
      });
    }

    function dogur(tip) {
      const n = SEKIL[tip].length;
      const p = { tip, yon: 0, x: Math.floor((EN - n) / 2), y: 0, n };
      o.parca = p;
      sayac = kilit = hak = 0;
      if (!sigar(tip, 0, p.x, p.y)) return bitir();
      if (sigar(tip, 0, p.x, p.y + 1)) p.y++;
      olay("dogdu", p);
    }

    function siradaki() {
      const tip = o.sirada.shift();
      o.sirada.push(cek());
      o.saklandi = false;
      dogur(tip);
    }

    function bitir() {
      o.bitti = true;
      olay("bitti");
    }

    const oynar = () => o.parca && !o.bitti && !o.dolu;

    const yerde = () => !sigar(o.parca.tip, o.parca.yon, o.parca.x, o.parca.y + 1);

    /* Yerdeki parça oynatılınca kilitlenme süresi baştan başlar (sınırlı sayıda) */

    function tazele() {
      if (kilit > 0 && hak < KILIT_HAKKI) { kilit = 0; hak++; }
    }

    o.yatay = dx => {
      if (!oynar()) return false;
      const p = o.parca;
      if (!sigar(p.tip, p.yon, p.x + dx, p.y)) return false;
      p.x += dx;
      tazele();
      olay("kaydi", dx);
      return true;
    };

    o.cevir = (d = 1) => {
      if (!oynar()) return false;
      const p = o.parca;
      if (p.tip === "O") { olay("dondu", 0); return true; }
      const yeni = (p.yon + d + 4) % 4;
      const tablo = p.tip === "I" ? KAYDIR_I : KAYDIR;
      for (const [sx, sy] of tablo[`${p.yon}${yeni}`]) {
        if (!sigar(p.tip, yeni, p.x + sx, p.y - sy)) continue;
        p.x += sx;
        p.y -= sy;
        p.yon = yeni;
        tazele();
        olay("dondu", d);
        return true;
      }
      return false;
    };

    /* Oyuncunun isteğiyle bir satır indirme */

    o.indir = () => {
      if (!oynar() || yerde()) return false;
      o.parca.y++;
      o.puan++;
      sayac = 0;
      return true;
    };

    /* Parçanın düşeceği satır (gölge için) */

    o.golgeY = () => {
      const p = o.parca;
      let y = p.y;
      while (sigar(p.tip, p.yon, p.x, y + 1)) y++;
      return y;
    };

    o.birak = () => {
      if (!oynar()) return false;
      const ilk = o.parca.y;
      o.parca.y = o.golgeY();
      o.puan += (o.parca.y - ilk) * 2;
      olay("birakildi", { ilk, son: o.parca.y });
      kilitle();
      return true;
    };

    o.sakla = () => {
      if (!oynar() || o.saklandi) return false;
      const eski = o.saklanan;
      o.saklanan = o.parca.tip;
      if (eski) dogur(eski); else siradaki();
      o.saklandi = true;
      olay("saklandi");
      return true;
    };

    function kilitle() {

      const p = o.parca;
      const konan = [];

      for (const [x, y] of kareler(p.tip, p.yon)) {
        const kare = { tip: p.tip };
        o.tahta[p.y + y][p.x + x] = kare;
        konan.push({ x: p.x + x, y: p.y + y, kare });
      }

      o.parca = null;
      olay("kondu", konan);

      if (konan.every(k => k.y < GIZLI)) return bitir();

      const dolu = [];
      o.tahta.forEach((satir, y) => { if (satir.every(Boolean)) dolu.push(y); });

      if (!dolu.length) { o.kombo = -1; return siradaki(); }

      /* PUAN */

      const adet = dolu.length;
      const dortlu = adet === 4;
      o.kombo++;
      let kazanc = SATIR_PUANI[adet] * o.seviye;
      if (dortlu && o.dortluSeri) kazanc *= 1.5;
      kazanc += 50 * o.kombo * o.seviye;
      const seri = dortlu && o.dortluSeri;
      o.dortluSeri = dortlu;
      o.puan += kazanc;
      o.satir += adet;
      o.dolu = dolu;
      bekle = TEMIZLIK_SURESI;
      olay("satir", { dolu, adet, kazanc, kombo: o.kombo, seri });

      const seviye = Math.floor(o.satir / 10) + 1;
      if (seviye > o.seviye) { o.seviye = seviye; olay("seviye", seviye); }

    }

    /* Patlama bitince dolu satırları çıkar, üstekileri aşağı al */

    function coktur() {
      const kalan = o.tahta.filter((_, y) => !o.dolu.includes(y));
      while (kalan.length < BOY) kalan.unshift(new Array(EN).fill(null));
      o.tahta = kalan;
      o.dolu = null;
      olay("coktu");
      siradaki();
    }

    /* Zamanı ilerlet. dt: geçen saniye */

    o.adim = dt => {

      if (o.bitti) return;

      if (o.dolu) {
        bekle -= dt;
        if (bekle <= 0) coktur();
        return;
      }

      if (yerde()) {
        kilit += dt;
        sayac = 0;
        if (kilit >= KILIT_SURESI) kilitle();
        return;
      }

      sayac += dt;
      const sure = dusmeSuresi(o.seviye);
      while (sayac >= sure && !yerde()) {
        o.parca.y++;
        sayac -= sure;
        kilit = 0;
      }

    };

    while (o.sirada.length < 3) o.sirada.push(cek());

    o.basla = siradaki;

    return o;

  }

  return { EN, BOY, GIZLI, TIPLER, TEMIZLIK_SURESI, kareler, dusmeSuresi, yeniOyun };

})();

if (typeof module !== "undefined") module.exports = Mantik;
