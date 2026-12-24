/* ==========================================================
   OYUN: Her şeyi birbirine bağlar.
   Tuş/dokunma -> Mantik (kural) -> olay -> Sahne + Ses + yazılar
========================================================== */

const $ = id => document.getElementById(id);

if (typeof Sahne === "undefined") {
  $("hata").hidden = false;
  throw new Error("3B sahne açılamadı");
}

const sayi = n => Math.round(n).toLocaleString("tr-TR");

/* ---------- KAYIT ----------
   localStorage: tarayıcının bu site için tuttuğu küçük not defteri.
   Tanıtım sayfası da rekoru buradan okur. */

const kayit = { rekor: 0, ses: true, oynanan: 0 };

try { Object.assign(kayit, JSON.parse(localStorage.getItem("tetris") || "{}")); } catch { /* bozuk kayıt: baştan */ }

function kaydet() {
  try { localStorage.setItem("tetris", JSON.stringify(kayit)); } catch { /* gizli pencere olabilir */ }
}

/* ---------- DURUM ---------- */

let oyun = null;
let ekran = "say";        // say: 3-2-1, oyun, dur, bitti
let sertti = false;       // son parça hızlı mı bırakıldı?
let sayacT = 0, sonSay = 0;
let ipucuT = 0;

const dokunmatik = matchMedia("(pointer: coarse)").matches;
document.body.classList.toggle("dokunmatik", dokunmatik);

function ekranSec(ad) {
  ekran = ad;
  document.body.dataset.ekran = ad;
}

/* ---------- YAZILAR ---------- */

function yaz(id, metin) {
  const e = $(id);
  if (e.textContent !== metin) e.textContent = metin;
}

function resim(img, tip) {
  img.hidden = !tip;
  if (tip && img.dataset.tip !== tip) {
    img.src = Sahne.RESIM[tip];
    img.dataset.tip = tip;
  }
}

const siradaResimleri = document.querySelectorAll("#sirada img");

function bilgiYaz() {
  yaz("puan", sayi(oyun.puan));
  yaz("seviye", `${oyun.seviye}. seviye`);
  yaz("satir", `${oyun.satir} satır`);
  yaz("rekor", kayit.rekor ? `Rekor ${sayi(kayit.rekor)}` : "");
  resim($("saklanan"), oyun.saklanan);
  $("sakla").classList.toggle("kilitli", oyun.saklandi);
  siradaResimleri.forEach((img, i) => resim(img, oyun.sirada[i]));
}

function aniYaz(buyuk, kucuk = "") {
  const d = document.createElement("div");
  d.textContent = buyuk;
  if (kucuk) {
    const s = document.createElement("small");
    s.textContent = kucuk;
    d.append(s);
  }
  $("ani").replaceChildren(d);
  d.addEventListener("animationend", () => d.remove());
}

function ipucuYaz(metin, sure = 5) {
  yaz("ipucu", metin);
  $("ipucu").classList.add("var");
  ipucuT = sure;
}

/* ---------- MANTIKTAN GELEN HABERLER ---------- */

const SATIR_ADI = ["", "", "İkili", "Üçlü", "Tetris!"];

const OLAYLAR = {

  // yeni parça gelince hızlı indirme biter: tuş basılı kalsa da yeni parça uçup gitmez
  dogdu: p => { birakTus("in"); Sahne.dogdu(p); },

  kaydi: () => Ses.kay(),

  dondu: d => { Sahne.dondu(d); Ses.don(); },

  birakildi: ({ ilk, son }) => {
    sertti = true;
    Sahne.birakildi(oyun.parca, ilk, son);
    Ses.carp();
  },

  kondu: konan => {
    Sahne.kondu(konan, sertti);
    if (!sertti) Ses.kon();
    sertti = false;
  },

  saklandi: () => Ses.sakla(),

  satir: ({ dolu, adet, kazanc, kombo, seri }) => {
    Sahne.satir(dolu, adet);
    Ses.satir(adet, kombo);
    if (navigator.vibrate && navigator.userActivation?.hasBeenActive && kayit.ses) navigator.vibrate(adet * 15);
    const ad = seri ? "Yine Tetris!" : SATIR_ADI[adet];
    const ek = kombo > 0 ? `${kombo + 1} kez üst üste` : "";
    aniYaz(ad || `+${sayi(kazanc)}`, [ad && `+${sayi(kazanc)}`, ek].filter(Boolean).join(" · "));
  },

  seviye: n => {
    const gok = Sahne.seviye(n);
    Ses.seviye();
    setTimeout(() => aniYaz(`${n}. seviye`, gok), 650);
  },

  coktu: () => Sahne.coktu(),

  bitti: () => {
    Sahne.bitti();
    Ses.bitti();
    birakTumu();
    ekranSec("bitti");
    const biten = oyun;
    setTimeout(() => { if (oyun === biten) sonucKarti(); }, 1500);
  },

};

/* ---------- KARTLAR ---------- */

function adaCumlesi() {
  // \u00a0: satır sonunda bölünmeyen boşluk ("2" ile "ağaç" ayrılmasın)
  const parcalar = Object.entries(Sahne.adaOzeti()).map(([ad, n]) => `${n} ${ad}`.replaceAll(" ", "\u00a0"));
  if (!parcalar.length) return "Bir satır doldurunca adada ilk lale açacak.";
  const son = parcalar.pop();
  return `Adanda artık ${parcalar.length ? parcalar.join(", ") + " ve " : ""}${son} var.`;
}

function sonucKarti() {
  const yeniRekor = oyun.puan > kayit.rekor;
  if (yeniRekor) kayit.rekor = oyun.puan;
  kayit.oynanan++;
  kaydet();
  yaz("kart-baslik", yeniRekor ? "Yeni rekor!" : "Tahta doldu");
  yaz("kart-puan", sayi(oyun.puan));
  yaz("kart-yazi", `${oyun.satir} satır, ${oyun.seviye}. seviye${yeniRekor ? "" : `, rekorun ${sayi(kayit.rekor)}`}. ${adaCumlesi()}`);
  yaz("devam", "Tekrar oyna");
  $("bastan").hidden = true;
  $("ses").style.gridColumn = "1 / -1";
  kartAc();
}

function duraklat() {
  if (ekran !== "oyun" && ekran !== "say") return;
  birakTumu();
  $("say").replaceChildren();
  ekranSec("dur");
  yaz("kart-baslik", "Mola");
  yaz("kart-puan", "");
  yaz("kart-yazi", dokunmatik
    ? "Dokun: çevir. Kaydır: taşı. Aşağı fırlat: bırak. Sakla kutusuna dokun: parçayı kenara koy."
    : "Oklar: taşı ve indir. Yukarı: çevir. Boşluk: bırak. C: sakla. P: mola. M: ses.");
  yaz("devam", "Devam et");
  $("bastan").hidden = false;
  $("ses").style.gridColumn = "";
  kartAc();
}

function kartAc() {
  sesYaz();
  $("kart").hidden = false;
  $("devam").focus({ preventScroll: true });
}

function sesYaz() { yaz("ses", kayit.ses ? "Ses açık" : "Ses kapalı"); }

function sesDegistir() {
  kayit.ses = !kayit.ses;
  Ses.ayarla(kayit.ses);
  kaydet();
  sesYaz();
}

/* ---------- BAŞLAT / DEVAM ---------- */

function geriSay() {
  $("kart").hidden = true;
  document.activeElement?.blur();
  ekranSec("say");
  sayacT = 1.95;
  sonSay = 0;
}

function yeniOyun() {
  Sahne.bastan();
  oyun = Mantik.yeniOyun((ad, bilgi) => OLAYLAR[ad]?.(bilgi));
  oyun.basladi = false;
  $("ani").replaceChildren();
  geriSay();
  bilgiYaz();
}

/* ---------- KOMUTLAR ---------- */

const KOMUT = {
  sol: () => oyun.yatay(-1),
  sag: () => oyun.yatay(1),
  in: () => oyun.indir(),
  cevir: () => oyun.cevir(1),
  tersCevir: () => oyun.cevir(-1),
  birak: () => oyun.birak(),
  sakla: () => oyun.sakla(),
};

/* Basılı tutunca tekrar eden komutlar: [ilk bekleme, sonraki aralık] saniye */

const TEKRAR = { sol: [0.17, 0.04], sag: [0.17, 0.04], in: [0.18, 0.06] };

const basili = new Map();

function bas(is) {
  Ses.baslat();
  if (ekran !== "oyun") return;
  KOMUT[is]();
  if (TEKRAR[is]) basili.set(is, TEKRAR[is][0]);
}

const birakTus = is => basili.delete(is);
const birakTumu = () => basili.clear();

function tekrarla(dt) {
  // iki yön birden basılıysa son basılan geçerli
  const yonler = [...basili.keys()].filter(k => k !== "in");
  for (const [is, kalan] of [...basili]) {
    if (is !== "in" && is !== yonler.at(-1)) continue;
    let k = kalan - dt;
    while (k <= 0) { KOMUT[is](); k += TEKRAR[is][1]; }
    if (basili.has(is)) basili.set(is, k);
  }
}

/* KLAVYE */

const TUS = {
  ArrowLeft: "sol", ArrowRight: "sag", ArrowDown: "in", ArrowUp: "cevir",
  KeyA: "sol", KeyD: "sag", KeyS: "in", KeyW: "cevir",
  KeyX: "cevir", KeyZ: "tersCevir", Space: "birak",
  KeyC: "sakla", ShiftLeft: "sakla", ShiftRight: "sakla",
};

addEventListener("keydown", e => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  if (e.code === "KeyM" && !e.repeat) { Ses.baslat(); return sesDegistir(); }
  if ((e.code === "KeyP" || e.code === "Escape") && !e.repeat) {
    Ses.baslat();
    return ekran === "dur" ? geriSay() : duraklat();
  }
  const is = TUS[e.code];
  if (!is || !$("kart").hidden) return;
  e.preventDefault();
  if (!e.repeat) bas(is);
});

addEventListener("keyup", e => birakTus(TUS[e.code]));

/* EKRAN TUŞLARI */

document.querySelectorAll("#tuslar button").forEach(d => {
  const is = d.dataset.is;
  d.addEventListener("pointerdown", e => {
    e.preventDefault();
    d.setPointerCapture(e.pointerId);
    d.classList.add("basili");
    bas(is);
  });
  for (const ad of ["pointerup", "pointercancel"]) {
    d.addEventListener(ad, () => { d.classList.remove("basili"); birakTus(is); });
  }
  d.addEventListener("contextmenu", e => e.preventDefault());
});

$("sakla").addEventListener("click", e => { e.currentTarget.blur(); bas("sakla"); });
$("dur").addEventListener("click", () => { Ses.baslat(); duraklat(); });
$("bastan").addEventListener("click", yeniOyun);
$("ses").addEventListener("click", () => { Ses.baslat(); sesDegistir(); });
$("devam").addEventListener("click", () => {
  Ses.baslat();
  if (ekran === "bitti") yeniOyun(); else geriSay();
});

/* TAHTADA PARMAK HAREKETLERİ
   dokun: çevir · yana kaydır: taşı · yavaş aşağı: indir · aşağı fırlat: bırak */

let parmak = null, birim = 30;

$("tuval").addEventListener("pointerdown", e => {
  Ses.baslat();
  if (e.pointerType === "mouse" || parmak) return;
  parmak = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t0: e.timeStamp, eksen: "", iz: [], parca: oyun.parca };
});

addEventListener("pointermove", e => {
  const p = parmak;
  if (!p || e.pointerId !== p.id || ekran !== "oyun") return;
  p.iz.push([e.timeStamp, e.clientY]);
  if (p.iz.length > 6) p.iz.shift();
  if (!p.eksen) {
    const dx = Math.abs(e.clientX - p.x0), dy = Math.abs(e.clientY - p.y0);
    if (Math.max(dx, dy) < 12) return;
    p.eksen = dx > dy ? "x" : "y";
  }
  // parça değiştiyse aşağı hareketi yeni parçaya taşma
  if (p.parca !== oyun.parca) { if (p.eksen === "y") return; p.parca = oyun.parca; }
  if (p.eksen === "x") {
    const adim = birim * 0.85;
    while (e.clientX - p.x > adim) { oyun.yatay(1); p.x += adim; }
    while (e.clientX - p.x < -adim) { oyun.yatay(-1); p.x -= adim; }
  } else {
    while (e.clientY - p.y > birim) { oyun.indir(); p.y += birim; }
  }
});

addEventListener("pointerup", e => {
  const p = parmak;
  if (!p || e.pointerId !== p.id) return;
  parmak = null;
  if (ekran !== "oyun") return;
  if (!p.eksen) { if (e.timeStamp - p.t0 < 350) oyun.cevir(1); return; }
  const ilk = p.iz[0];
  const hiz = (e.clientY - ilk[1]) / Math.max(1, e.timeStamp - ilk[0]); // piksel / milisaniye
  if (p.eksen === "y" && hiz > 0.7 && e.clientY - p.y0 > 40 && p.parca === oyun.parca) oyun.birak();
});

addEventListener("pointercancel", () => { parmak = null; });

/* Sekme değişince oyun kendiliğinden durur */

document.addEventListener("visibilitychange", () => {
  if (document.hidden) duraklat();
  Ses.ayarla(kayit.ses && !document.hidden);
});

addEventListener("blur", birakTumu);

/* ---------- YERLEŞİM ---------- */

function yerlestir() {
  const dik = innerWidth <= 760 && innerHeight > innerWidth;
  const ust = dik ? 100 : 26;
  const alt = dik ? (dokunmatik ? 104 : 56) : innerHeight < 520 ? 22 : 74;
  birim = Sahne.boyut(ust, alt, dik ? 8 : 150);
  document.documentElement.style.setProperty("--yari", `${Math.round(birim * 5.75 + 20)}px`);
}

addEventListener("resize", yerlestir);

/* ---------- OYUN DÖNGÜSÜ ----------
   Tarayıcı ekranı her tazelediğinde (saniyede ~60 kez) çalışır.
   dt: son kareden bu yana geçen süre (saniye). */

let onceki = 0, zaman = 0, yavas = 0;

function dongu(simdi) {

  const ham = (simdi - onceki) / 1000;
  const dt = Math.min(ham, 0.05);
  onceki = simdi;
  zaman += dt;

  if (ekran === "say") {
    sayacT -= dt;
    const n = Math.ceil(sayacT / 0.65);
    if (n !== sonSay && n > 0) {
      sonSay = n;
      const s = document.createElement("span");
      s.textContent = n;
      $("say").replaceChildren(s);
      Ses.say(false);
    }
    if (sayacT <= 0) {
      $("say").replaceChildren();
      ekranSec("oyun");
      Ses.say(true);
      if (!oyun.basladi) {
        oyun.basladi = true;
        oyun.basla();
        if (kayit.oynanan < 3) ipucuYaz(dokunmatik ? "Dokun: çevir. Kaydır: taşı. Aşağı fırlat: bırak." : "Oklarla taşı, yukarı okla çevir, boşlukla bırak.", 7);
      }
    }
  }

  if (ekran === "oyun") {
    tekrarla(dt);
    oyun.adim(dt);
    Ses.muzik(zaman);
  }

  if (ipucuT > 0) {
    ipucuT -= dt;
    if (ipucuT <= 0) $("ipucu").classList.remove("var");
  }

  bilgiYaz();
  if (ekran !== "dur") Sahne.ciz(dt, oyun, ekran === "oyun");

  // bir süre 40 karenin altında kalırsa çözünürlüğü azalt
  yavas = ham > 0.025 && ham < 0.2 ? yavas + 1 : Math.max(0, yavas - 1);
  if (yavas > 50) { yavas = 0; if (Sahne.hafiflet()) yerlestir(); }

  requestAnimationFrame(dongu);

}

Ses.ayarla(kayit.ses);
yerlestir();
yeniOyun();
requestAnimationFrame(s => { onceki = s; dongu(s); });
