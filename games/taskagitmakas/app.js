/* ==========================================================
   OYUN AKIŞI: Düğmeleri dinler, turu yürütür, puanı tutar.
   Kurallar ve rakip rakip.js'te, çizimler cizim.js'te,
   sesler ses.js'te.
========================================================== */

const el = id => document.getElementById(id);

const ADLAR = ["Taş", "Kağıt", "Makas"];
const OLAY = ["Taş makası kırar", "Kağıt taşı sarar", "Makas kağıdı keser"];

const RAKIPLER = {
  kurnaz: { ad: "Kurnaz", in: "Kurnaz'ın", ipucu: "Seçimlerini izler, alışkanlığını bulmaya çalışır." },
  sansli: { ad: "Şanslı", in: "Şanslı'nın", ipucu: "Hiç düşünmez, her turda rastgele seçer." },
  iki:    { ad: "2. oyuncu", in: "2. oyuncunun", ipucu: "Aynı ekranda iki kişi. Seçerken öbürü bakmasın!" },
};

/* ---------- TARAYICI HAFIZASI ---------- */

/* Gizli pencerede localStorage kapalı olabilir; oyun yine çalışsın */

const Hafiza = {
  oku(ad, yoksa) {
    try { return JSON.parse(localStorage.getItem("tkm-" + ad)) ?? yoksa; } catch { return yoksa; }
  },
  yaz(ad, deger) {
    try { localStorage.setItem("tkm-" + ad, JSON.stringify(deger)); } catch { /* önemli değil */ }
  },
};

/* ---------- DURUM ---------- */

let mod = "kurnaz", hedef = 5;
let skor = [0, 0];
let secim = [null, null];
let turlar = [];              /* bu oyunun turları */
let mesgul = false;           /* sayım ya da çarpışma sürüyor */
let masaDagilsin = false;     /* ekranda hâlâ eski turun sonucu var */
let oyunNo = 0;               /* oyundan çıkılınca eski turu durdurur */
let zamanlayici = 0;

let gecmis = Hafiza.oku("gecmis", []);   /* Kurnaz'ın hatırladıkları */
let sesAcik = Hafiza.oku("ses", true);

const bekle = ms => new Promise(bitti => setTimeout(bitti, ms));

const ekran = ad => { el("sahne").dataset.ekran = ad; };

function mesaj(ust, alt = "") {
  el("mesaj").textContent = ust;
  el("mesaj-alt").textContent = alt;
}

/* ---------- ÇİZDİRME ---------- */

function skorYaz() {
  skor.forEach((n, i) => {
    el("cetele-" + i).innerHTML = Cizim.cetele(n) + `<span class="gizli">${n} puan</span>`;
  });
}

function sonSecimler() {
  el("son-secimler").innerHTML = turlar.slice(-6).map(t =>
    `<li>${Cizim.resim(Cizim.nesneler[t.rakip])}<span class="gizli">${ADLAR[t.rakip]}</span></li>`).join("");
  el("son-baslik").hidden = !turlar.length;
}

function dugmeleriAyarla() {
  document.querySelectorAll(".secim").forEach(d => {
    const kapali = mesgul || secim[d.dataset.taraf] !== null;
    d.setAttribute("aria-disabled", kapali);
  });
}

/* ---------- TUR ---------- */

/* Bilgisayar seçimini sen düğmeye basmadan önce yapar */

function turHazirla() {
  secim = [null, null];
  if (mod === "kurnaz") secim[1] = Rakip.kurnaz(gecmis);
  if (mod === "sansli") secim[1] = Rakip.rastgele();
}

function masayiKur() {
  clearTimeout(zamanlayici);
  masaDagilsin = false;
  [0, 1].forEach(i => {
    Cizim.keseKoy(i);
    if (secim[i] !== null) Cizim.secti(i);
  });
  if (mod === "iki") mesaj("İkiniz de seçin", "Öbürü bakmasın");
  else mesaj(RAKIPLER[mod].ad + " seçti", "Sıra sende");
}

function sec(taraf, ne) {
  if (el("sahne").dataset.ekran !== "oyun" || mesgul || secim[taraf] !== null) return;

  Ses.baslat();
  if (masaDagilsin) masayiKur();

  secim[taraf] = ne;
  Cizim.secti(taraf);
  dugmeleriAyarla();

  if (secim[1 - taraf] === null) {
    mesaj(`${taraf + 1}. oyuncu seçti`, `Sıra ${2 - taraf}. oyuncuda`);
    return;
  }

  turuOyna();
}

async function turuOyna() {

  const no = oyunNo;
  const [ben, rakip] = secim;

  mesgul = true;
  dugmeleriAyarla();

  /* Sayım: taş, kağıt, makas! */

  for (let i = 0; i < 3; i++) {
    mesaj(ADLAR[i] + (i === 2 ? "!" : "…"));
    Cizim.zipla();
    Ses.vurus(i);
    await bekle(260);
    if (no !== oyunNo) return;
  }

  Cizim.goster(0, ben);
  Cizim.goster(1, rakip);
  await bekle(260);
  if (no !== oyunNo) return;

  /* Çarpışma */

  const s = Kural.sonuc(ben, rakip);

  if (s === 0) {
    Cizim.berabere();
    Ses.berabere();
    mesaj("Berabere", `İkisi de ${ADLAR[ben].toLocaleLowerCase("tr")}`);
  } else {
    const kazanan = s - 1;
    const ne = secim[kazanan];
    Cizim.yen(kazanan, ne);
    Ses.carp(ne);
    mesaj(OLAY[ne], kazanan === 0
      ? (mod === "iki" ? "Puan 1. oyuncunun" : "Puan senin")
      : "Puan " + RAKIPLER[mod].in);
    skor[kazanan] += 1;
    if (kazanan === 0 || mod === "iki") Ses.puan(); else Ses.kayip();
  }

  turlar.push({ ben, rakip });

  /* Kurnaz son 200 turu hatırlar (iki kişilik oyun sayılmaz) */

  if (mod !== "iki") {
    gecmis = [...gecmis, { ben, rakip }].slice(-200);
    Hafiza.yaz("gecmis", gecmis);
  }

  await bekle(750);
  if (no !== oyunNo) return;

  skorYaz();
  sonSecimler();

  if (Math.max(...skor) >= hedef) {
    await bekle(900);
    if (no === oyunNo) oyunBitti();
    return;
  }

  /* Yeni tur hemen seçilebilir; seçilmezse masa kendiliğinden toplanır */

  mesgul = false;
  masaDagilsin = true;
  turHazirla();
  dugmeleriAyarla();
  zamanlayici = setTimeout(masayiKur, 1100);

}

/* ---------- OYUN BAŞI VE SONU ---------- */

function oyunuBaslat() {
  oyunNo += 1;
  mesgul = false;
  skor = [0, 0];
  turlar = [];

  el("sahne").dataset.mod = mod;
  el("ad-0").textContent = mod === "iki" ? "1. oyuncu" : "Sen";
  el("ad-1").textContent = RAKIPLER[mod].ad;
  el("son-baslik").textContent = `${RAKIPLER[mod].in} son seçimleri`;
  document.querySelectorAll(".hedef-yazi").forEach(y => { y.textContent = `${hedef} olan kazanır`; });

  ekran("oyun");
  skorYaz();
  sonSecimler();
  turHazirla();
  masayiKur();
  dugmeleriAyarla();

  el("sahne").scrollIntoView({ block: "start" });
  document.querySelector(".secim").focus({ preventScroll: true });
}

/* Oyuncunun bu oyundaki alışkanlığını bulur.
   Az veriyle konuşmaz: en az 3 örnek ve yüzde 60 ister */

function aliskanlik() {

  let kazaninca = 0, kazanincaAyni = 0, kaybedince = 0, kaybedinceDegis = 0;

  for (let i = 1; i < turlar.length; i++) {
    const once = turlar[i - 1];
    const s = Kural.sonuc(once.ben, once.rakip);
    const ayni = turlar[i].ben === once.ben;
    if (s === 1) { kazaninca += 1; if (ayni) kazanincaAyni += 1; }
    if (s === 2) { kaybedince += 1; if (!ayni) kaybedinceDegis += 1; }
  }

  const adet = [0, 1, 2].map(n => turlar.filter(t => t.ben === n).length);
  const cok = adet.indexOf(Math.max(...adet));

  if (turlar.length >= 5 && adet[cok] / turlar.length >= 0.6) {
    return `${turlar.length} turun ${adet[cok]} tanesinde ${ADLAR[cok].toLocaleLowerCase("tr")} seçtin. Dikkatli bir rakip bunu fark eder.`;
  }
  if (kazaninca >= 3 && kazanincaAyni / kazaninca >= 0.6) {
    return `Kazandıktan sonraki ${kazaninca} turun ${kazanincaAyni} tanesinde aynı şeyi yeniden seçtin.`;
  }
  if (kaybedince >= 3 && kaybedinceDegis / kaybedince >= 0.6) {
    return `Kaybettikten sonraki ${kaybedince} turun ${kaybedinceDegis} tanesinde seçimini değiştirdin.`;
  }
  return "Bu oyunda belirgin bir alışkanlığın görünmüyor. Okunması zor birisin.";

}

function rekorYaz() {
  const r = Hafiza.oku("rekor", {})[mod];
  el("rekor").hidden = !r;
  if (r) el("rekor").textContent = `${RAKIPLER[mod].ad} ile: ${r[0]} galibiyet, ${r[1]} yenilgi`;
}

function oyunBitti() {

  const kazanan = skor[0] > skor[1] ? 0 : 1;

  if (mod === "iki") {
    el("bitti-baslik").textContent = `${kazanan + 1}. oyuncu kazandı`;
  } else {
    el("bitti-baslik").textContent = kazanan === 0 ? "Kazandın" : RAKIPLER[mod].ad + " kazandı";

    const rekor = Hafiza.oku("rekor", {});
    const r = rekor[mod] || [0, 0];
    r[kazanan] += 1;
    rekor[mod] = r;
    Hafiza.yaz("rekor", rekor);
  }

  el("bitti-yazi").textContent = `${skor[0]} - ${skor[1]}, ${turlar.length} turda bitti.`;
  el("aliskanlik").hidden = mod === "iki";
  el("aliskanlik").textContent = mod === "iki" ? "" : aliskanlik();

  el("tablo-0").textContent = el("ad-0").textContent;
  el("tablo-1").textContent = el("ad-1").textContent;
  el("tablo").innerHTML = ADLAR.map((ad, n) => {
    const say = kim => turlar.filter(t => t[kim] === n).length;
    return `<tr><th scope="row">${Cizim.resim(Cizim.nesneler[n])}${ad}</th><td>${say("ben")}</td><td>${say("rakip")}</td></tr>`;
  }).join("");

  if (kazanan === 0 || mod === "iki") Ses.kazandi(); else Ses.kaybetti();

  ekran("bitti");
  el("sahne").scrollIntoView({ block: "start" });
  el("tekrar").focus({ preventScroll: true });
}

function baslangicaDon() {
  oyunNo += 1;
  clearTimeout(zamanlayici);
  mesgul = false;
  rekorYaz();
  ekran("basla");
}

/* ---------- OLAYLAR ---------- */

function ayarOku() {
  const veri = new FormData(el("ayarlar"));
  mod = veri.get("mod");
  hedef = Number(veri.get("hedef"));
  el("mod-ipucu").textContent = RAKIPLER[mod].ipucu;
  rekorYaz();
}

function sesYaz() {
  Ses.ayarla(sesAcik);
  el("ses").textContent = sesAcik ? "Ses açık" : "Ses kapalı";
  el("ses").setAttribute("aria-pressed", sesAcik);
}

el("ayarlar").addEventListener("change", ayarOku);

el("ayarlar").addEventListener("submit", e => {
  e.preventDefault();          /* form sayfayı yenilemesin */
  ayarOku();
  Ses.baslat();
  oyunuBaslat();
});

document.querySelectorAll(".secim").forEach(d => {
  d.addEventListener("click", () => sec(Number(d.dataset.taraf), Number(d.dataset.ne)));
});

el("tekrar").addEventListener("click", oyunuBaslat);
el("rakip-degistir").addEventListener("click", baslangicaDon);
el("cik").addEventListener("click", baslangicaDon);

el("ses").addEventListener("click", () => {
  sesAcik = !sesAcik;
  Hafiza.yaz("ses", sesAcik);
  sesYaz();
});

/* Klavye: tek kişide 1 2 3, iki kişide A S D ve J K L */

const TUSLAR = {
  tek: { Digit1: [0, 0], Digit2: [0, 1], Digit3: [0, 2], Numpad1: [0, 0], Numpad2: [0, 1], Numpad3: [0, 2] },
  iki: { KeyA: [0, 0], KeyS: [0, 1], KeyD: [0, 2], KeyJ: [1, 0], KeyK: [1, 1], KeyL: [1, 2] },
};

document.addEventListener("keydown", e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.target.closest("input, textarea")) return;
  const tus = TUSLAR[mod === "iki" ? "iki" : "tek"][e.code];
  if (tus) sec(...tus);
});

ayarOku();
sesYaz();
