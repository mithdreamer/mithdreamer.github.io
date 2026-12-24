/* ==========================================================
   UYGULAMA: ekranlar ve oyunun akışı.

   zar at -> doku -> (bir daha at | düğüm at) -> sıra karşıda
   zarlardan biri 1 ise: ip kopar -> sıra karşıda
========================================================== */

const bul = id => document.getElementById(id);
const bekle = ms => new Promise(tamam => setTimeout(tamam, ms));

const sahne = bul("sahne");
const kilimler = [0, 1].map(o => Kilim.kur(bul(`tezgah-${o}`).querySelector("canvas"), o));

let oyun = null;       // { mod, skor, tur, sira, ilk, turSayisi }
let mesgul = false;    // zar yuvarlanırken düğmeler çalışmasın

/* ---------- EKRAN ---------- */

function ekran(ad) {
  sahne.dataset.ekran = ad;
  for (const parca of sahne.querySelectorAll("[data-ad]")) {
    parca.hidden = !parca.dataset.ad.split(" ").includes(ad);
  }
}

function mesaj(baslik, alt = "") {
  bul("mesaj").textContent = baslik;
  bul("mesaj-alt").textContent = alt;
}

const bilgisayarMi = o => o === 1 && oyun.mod !== "iki";

function ad(o) {
  if (oyun.mod === "iki") return o === 0 ? "Kırmızı" : "Mavi";
  return o === 0 ? "Sen" : RAKIPLER[oyun.mod].ad;
}

function tabelaYaz() {
  for (const o of [0, 1]) {
    const t = bul(`tezgah-${o}`);
    t.querySelector(".ad").textContent = oyun ? ad(o) : "";
    t.querySelector(".skor").textContent = oyun ? `${oyun.skor[o]} / ${HEDEF}` : "";
    t.classList.toggle("sirada", !!oyun && oyun.sira === o);
  }
  sahne.dataset.sira = oyun ? oyun.sira : 0;
}

function dugmeleriAyarla() {
  const insan = !mesgul && !bilgisayarMi(oyun.sira);
  // disabled yerine aria-disabled: klavyeyle oynayan düğmedeki yerini kaybetmez
  bul("zar-at").setAttribute("aria-disabled", !insan);
  bul("dugum-at").setAttribute("aria-disabled", !insan || oyun.tur === 0);
  bul("dugum-at").textContent = oyun.tur && !bilgisayarMi(oyun.sira) ? `${oyun.tur} sırayı düğümle` : "Düğüm at";
}

/* ---------- OYUN ---------- */

function oyunuBaslat(mod, ilk = 0) {
  oyun = { mod, skor: [0, 0], tur: 0, sira: ilk, ilk, turSayisi: 1 };
  mesgul = false;
  kilimler.forEach(k => k.git(0));
  ekran("oyun");
  sahne.scrollIntoView({ block: "start" });
  siraBaslat();
}

function siraBaslat() {
  const { sira } = oyun;
  oyun.tur = 0;
  mesgul = false;
  tabelaYaz();
  dugmeleriAyarla();
  if (oyun.mod === "iki") mesaj(`Sıra: ${ad(sira)}`, "Zarı at.");
  else if (sira === 0) mesaj("Sıra sende", "Zarı at.");
  else {
    mesaj(`${ad(1)} dokuyor`);
    bilgisayarOyna();
  }
}

function siraGecir() {
  oyun.sira = 1 - oyun.sira;
  if (oyun.sira === oyun.ilk) oyun.turSayisi++;
  siraBaslat();
}

/* Tek atış. Sıra sürüyorsa true döner.
   bu !== oyun: beklerken oyundan çıkıldı ya da yenisi başladı demektir */
async function atis() {
  const bu = oyun, o = bu.sira;
  mesgul = true;
  dugmeleriAyarla();

  const a = zarSayisi(), b = zarSayisi();
  await Zarlar.at([a, b], o, o === 0 ? 1 : -1, Ses.vurus);
  if (bu !== oyun) return false;

  const deger = atisDegeri(a, b);

  if (deger === 0) {
    const giden = bu.tur;
    bu.tur = 0;
    Ses.kop();
    mesaj("İp koptu!", giden ? `${giden} sıra söküldü.` : a === b ? "İki 1 birden." : `${a} ve ${b} geldi.`);
    dugmeleriAyarla();
    await Promise.all([kilimler[o].git(bu.skor[o]), bekle(1700)]);
    if (bu === oyun) siraGecir();
    return false;
  }

  bu.tur += deger;
  Ses.doku();
  mesaj(a === b ? `Çift ${a}! +${deger}` : `${a} ve ${b}: +${deger}`, `${bu.tur} sıra gevşek.`);
  await kilimler[o].git(bu.skor[o], bu.tur);
  if (bu !== oyun) return false;

  if (bu.skor[o] + bu.tur >= HEDEF) { oyunuBitir(); return false; }

  mesgul = false;
  dugmeleriAyarla();
  return true;
}

async function dugumAt() {
  const bu = oyun, o = bu.sira;
  mesgul = true;
  bu.skor[o] += bu.tur;
  const atilan = bu.tur;
  bu.tur = 0;
  Ses.dugum();
  kilimler[o].git(bu.skor[o]);
  tabelaYaz();
  dugmeleriAyarla();
  mesaj("Düğüm atıldı", `${ad(o)}: +${atilan} sıra.`);
  await bekle(1100);
  if (bu === oyun) siraGecir();
}

async function bilgisayarOyna() {
  const bu = oyun;
  await bekle(800);
  while (bu === oyun && await atis()) {
    await bekle(850);
    if (bu !== oyun) return;
    if (dugumAtsinMi(bu.mod, bu.skor[1], bu.skor[0], bu.tur)) return dugumAt();
  }
}

async function oyunuBitir() {
  const bu = oyun, o = bu.sira;
  bu.skor[o] = HEDEF;
  bu.tur = 0;
  kilimler[o].git(HEDEF);
  tabelaYaz();
  bilgisayarMi(o) ? Ses.kaybet() : Ses.kazan();
  bul("bitti-baslik").textContent = o === 0 && bu.mod !== "iki"
    ? "Kilimi bitirdin!" : `Kilimi ${ad(o)} bitirdi`;
  const kalan = `${ad(1 - o)} ${bu.skor[1 - o]} sırada ${ad(1 - o) === "Sen" ? "kaldın" : "kaldı"}`;
  bul("bitti-yazi").textContent = `${kalan}. ${bu.turSayisi} tur sürdü.`;
  ekran("bitti");
  bul("tekrar").focus({ preventScroll: true });
}

/* ---------- SERBEST ZAR ---------- */

const oncekiler = [];
let atisNo = 0;        // atış sürerken zar sayısı değişirse eski sonucu yok saymak için

const seciliAdet = () => Number(document.querySelector("[name=adet]:checked").value);

function serbestAc() {
  oyun = null;
  mesgul = false;
  tabelaYaz();
  ekran("serbest");
  oncekiler.length = 0;
  bul("onceki").textContent = "";
  adetDegisti();
}

function adetDegisti() {
  atisNo++;
  mesgul = false;
  const n = seciliAdet();
  mesaj("Sadece zar", "Kutu oyununun zarı kayıpsa buradan at.");
  Zarlar.koy([6, 5, 4, 3, 2, 1].slice(0, n), 0);
}

async function serbestAt() {
  mesgul = true;
  const bu = ++atisNo;
  const zarlar = Array.from({ length: seciliAdet() }, zarSayisi);
  await Zarlar.at(zarlar, 0, 1, Ses.vurus);
  if (bu !== atisNo) return;
  mesgul = false;
  const toplam = zarlar.reduce((t, z) => t + z, 0);
  mesaj(zarlar.length === 1 ? `${toplam}` : `Toplam ${toplam}`,
        zarlar.length === 1 ? "" : zarlar.join(" + "));
  bul("onceki").textContent = oncekiler.length ? `Önceki atışlar: ${oncekiler.join(", ")}` : "";
  oncekiler.unshift(toplam);
  oncekiler.length = Math.min(oncekiler.length, 6);
}

/* ---------- DÜĞMELER ---------- */

const secilenMod = () => document.querySelector("[name=mod]:checked").value;

function ipucuYaz() {
  bul("mod-ipucu").textContent = RAKIPLER[secilenMod()]?.ipucu ?? "Aynı cihazda sırayla oynarsınız.";
}

function basaDon() {
  atisNo++;
  oyun = null;
  mesgul = false;
  tabelaYaz();
  ekran("basla");
  kilimler.forEach(k => k.git(HEDEF));
  Zarlar.koy([5, 3], 0);
}

/* Tıklanınca iş yapan düğme: önce sesi açar, meşgulken ya da
   düğme kapalıyken hiçbir şey yapmaz */
function tikla(id, is) {
  bul(id).addEventListener("click", olay => {
    Ses.baslat();
    if (olay.currentTarget.getAttribute("aria-disabled") === "true") return;
    is();
  });
}

bul("ayarlar").addEventListener("change", ipucuYaz);
bul("ayarlar").addEventListener("submit", olay => {
  olay.preventDefault();
  Ses.baslat();
  oyunuBaslat(secilenMod());
});

tikla("zar-at", atis);
tikla("dugum-at", dugumAt);
tikla("serbest-ac", serbestAc);
tikla("serbest-at", () => { if (!mesgul) serbestAt(); });
tikla("tekrar", () => oyunuBaslat(oyun.mod, 1 - oyun.ilk));   // bu kez öteki başlar
tikla("degistir", basaDon);
tikla("cik", basaDon);
tikla("ses", () => {
  const acik = bul("ses").getAttribute("aria-pressed") !== "true";
  bul("ses").setAttribute("aria-pressed", acik);
  bul("ses").textContent = acik ? "Ses açık" : "Ses kapalı";
  Ses.ayarla(acik);
});

bul("adetler").addEventListener("change", adetDegisti);

ipucuYaz();
basaDon();
