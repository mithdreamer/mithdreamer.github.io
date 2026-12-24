/* ==========================================================
   TAHTA: çizim. Tahta ve pullar SVG, zarlar CSS ile 3 boyutlu.

   SVG'nin kendi ölçüsü 800 x 824 birimdir. Ekranda büyüse de
   küçülse de buradaki sayılar değişmez.
========================================================== */

const Tahta = (() => {

  const EN = 800, BOY = 824;
  const KENAR = 58;            // üst ve alt çerçeve
  const YAN = 16;              // sol ve sağ çerçeve
  const HANE = 60;             // bir hanenin eni
  const ORTA = 48;             // ortadaki kırık çubuğu
  const CAP = 56;              // pulun çapı
  const YIGIN = 5 * CAP;       // bir hanede pullara ayrılan boy

  const svg = document.getElementById("cizim");
  const NS = "http://www.w3.org/2000/svg";

  const ekle = (ana, ad, ozellik = {}) => {
    const e = document.createElementNS(NS, ad);
    for (const k in ozellik) e.setAttribute(k, ozellik[k]);
    ana.append(e);
    return e;
  };

  /* ---------- YERLER ----------
     Yer adları: 0-23 hane, "k0" "k1" kırık, "t0" "t1" toplanan */

  const haneX = i => {
    const sutun = i < 12 ? 11 - i : i - 12;
    return YAN + HANE / 2 + sutun * HANE + (sutun > 5 ? ORTA : 0);
  };

  function pulYeri(yer, sira, adet) {
    if (typeof yer === "number") {
      const adim = adet > 5 ? (YIGIN - CAP) / (adet - 1) : CAP;
      const y = CAP / 2 + sira * adim;
      return [haneX(yer), yer < 12 ? BOY - KENAR - y : KENAR + y];
    }
    const o = +yer[1];
    if (yer[0] === "k") {
      const adim = Math.min(CAP * 0.8, 200 / adet);
      return [EN / 2, BOY / 2 + (o === 0 ? 1 : -1) * (80 + sira * adim)];
    }
    return [YAN + 6 * HANE + ORTA + 22 + sira * 23, o === 0 ? BOY - KENAR / 2 : KENAR / 2];
  }

  /* Ekrandaki noktanın hangi yere denk geldiği */
  function noktadakiYer(olay) {
    const k = svg.getBoundingClientRect();
    const x = (olay.clientX - k.left) / k.width * EN;
    const y = (olay.clientY - k.top) / k.height * BOY;
    const sag = x > EN / 2;
    let yer;
    if (sag && y > BOY - KENAR) yer = "t0";
    else if (sag && y < KENAR) yer = "t1";
    else if (Math.abs(x - EN / 2) < ORTA / 2) yer = "k";
    else {
      const sutun = Math.max(0, Math.min(11, Math.floor((x - YAN - (sag ? ORTA : 0)) / HANE)));
      yer = y > BOY / 2 ? 11 - sutun : 12 + sutun;
    }
    return { x, y, yer };
  }

  /* ---------- SABİT ÇİZİM ---------- */

  svg.innerHTML = `
    <defs>
      <linearGradient id="ceviz" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#6b3a1e"/><stop offset=".5" stop-color="#54290f"/><stop offset="1" stop-color="#432009"/>
      </linearGradient>
      <linearGradient id="zemin" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#a8703f"/><stop offset=".5" stop-color="#b98049"/><stop offset="1" stop-color="#a8703f"/>
      </linearGradient>
      <linearGradient id="sedef" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".3" stop-color="#f6e3ea"/>
        <stop offset=".55" stop-color="#dff1ec"/><stop offset=".8" stop-color="#fbf3dc"/><stop offset="1" stop-color="#d9d3e6"/>
      </linearGradient>
      <linearGradient id="abanoz" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#54484f"/><stop offset=".4" stop-color="#2a2227"/><stop offset="1" stop-color="#120e11"/>
      </linearGradient>
      <pattern id="mozaik" width="34" height="18" patternUnits="userSpaceOnUse">
        <path d="M17 1L31 9L17 17L3 9Z" fill="url(#sedef)"/>
        <path d="M17 5.5L24 9L17 12.5L10 9Z" fill="#7d2331"/>
        <circle cx="0" cy="9" r="1.8" fill="#f3e6d0"/><circle cx="34" cy="9" r="1.8" fill="#f3e6d0"/>
      </pattern>
    </defs>
    <rect width="${EN}" height="${BOY}" rx="14" fill="url(#ceviz)"/>`;

  const SOL = YAN, SAG = YAN + 6 * HANE + ORTA, IC = BOY - 2 * KENAR;

  // Çerçevedeki sedef kakma: sağ taraf pul toplama yeri olduğu için sade
  for (const y of [KENAR / 2 - 9, BOY - KENAR / 2 - 9]) {
    ekle(ekle(svg, "g", { transform: `translate(${SOL + 10} ${y})` }), "rect", { width: 340, height: 18, fill: "url(#mozaik)" });
  }
  for (const y of [9, BOY - KENAR + 9]) {
    ekle(svg, "rect", { x: SAG + 2, y, width: 356, height: KENAR - 18, rx: 6, fill: "#2b1305" });
  }

  for (const x of [SOL, SAG]) {
    ekle(svg, "rect", { x, y: KENAR, width: 360, height: IC, fill: "url(#zemin)" });

    // Ağaç damarları
    let damar = "";
    for (let i = 0; i < 26; i++) {
      const dx = x + 8 + i * 13.6, s = Math.sin(i * 2.4 + x) * 7;
      damar += `M${dx} ${KENAR}C${dx + s} ${KENAR + 230} ${dx - s * 1.5} ${KENAR + 460} ${dx + s * 0.5} ${BOY - KENAR}`;
    }
    ekle(svg, "path", { d: damar, fill: "none", stroke: "#5f3213", "stroke-width": 1.6, opacity: 0.22 });
  }

  // Haneler (üçgenler)
  for (let i = 0; i < 24; i++) {
    const x = haneX(i), alt = i < 12;
    const taban = alt ? BOY - KENAR : KENAR, yon = alt ? -1 : 1;
    const uc = taban + yon * 288;
    ekle(svg, "path", {
      d: `M${x - 28} ${taban}L${x} ${uc}L${x + 28} ${taban}Z`,
      fill: i % 2 ? "#7d2331" : "#f1dfbd",
    });
    ekle(svg, "path", {
      d: `M${x - 20} ${taban}L${x} ${uc - yon * 70}L${x + 20} ${taban}`,
      fill: "none", stroke: i % 2 ? "#e9c9a0" : "#a06a3a", "stroke-width": 1.5, opacity: 0.6,
    });
    ekle(svg, "circle", { cx: x, cy: uc, r: 4.5, fill: "url(#sedef)" });
  }

  // Sekiz köşeli yıldızlar
  for (const x of [SOL + 180, SAG + 180]) {
    const g = ekle(svg, "g", { transform: `translate(${x} ${BOY / 2})` });
    for (const a of [0, 45]) ekle(g, "rect", { x: -33, y: -33, width: 66, height: 66, fill: "#54290f", transform: `rotate(${a})` });
    for (const a of [0, 45]) ekle(g, "rect", { x: -27, y: -27, width: 54, height: 54, fill: "url(#sedef)", transform: `rotate(${a})` });
    for (const a of [0, 45]) ekle(g, "rect", { x: -17, y: -17, width: 34, height: 34, fill: "#7d2331", transform: `rotate(${a})` });
    ekle(g, "circle", { r: 9, fill: "url(#sedef)" });
  }

  // Menteşeler
  for (const y of [KENAR + 70, BOY - KENAR - 110]) {
    ekle(svg, "rect", { x: EN / 2 - 9, y, width: 18, height: 40, rx: 4, fill: "#c9973f" });
    ekle(svg, "path", { d: `M${EN / 2} ${y + 2}V${y + 38}`, stroke: "#6f4c12", "stroke-width": 2 });
  }

  /* ---------- PULLAR ---------- */

  const pulKati = ekle(svg, "g");
  const yerler = {};                       // yer -> o yerdeki pullar, alttan üste

  for (const o of [0, 1]) {
    yerler["t" + o] = [];
    for (let i = 0; i < 15; i++) {
      const g = ekle(pulKati, "g", { class: "pul pul-" + o });
      const renk = o === 0 ? "url(#sedef)" : "url(#abanoz)";
      const cizgi = o === 0 ? "#b39a9f" : "#8d7a80";
      const yuz = ekle(g, "g", { class: "yuz" });
      ekle(yuz, "circle", { r: 27, cy: 3, fill: "#1e0c02", opacity: 0.45 });
      ekle(yuz, "circle", { r: 27, fill: renk, stroke: o === 0 ? "#9b8389" : "#0b0809", "stroke-width": 1.5 });
      ekle(yuz, "circle", { r: 20, fill: "none", stroke: cizgi, "stroke-width": 1.5 });
      ekle(yuz, "circle", { r: 15.5, fill: "none", stroke: cizgi, "stroke-width": 1 });
      ekle(yuz, "circle", { r: 4, fill: o === 0 ? "#7d2331" : "url(#sedef)" });
      const yan = ekle(g, "g", { class: "yandan" });
      ekle(yan, "rect", { x: -9.5, y: -18, width: 19, height: 36, rx: 4, fill: renk, stroke: cizgi });
      yerler["t" + o].push(g);
    }
  }

  const oku = (d, yer, o) => {
    if (yer === "k" + o) return d.kirik[o];
    if (yer === "t" + o) return d.toplanan[o];
    if (typeof yer !== "number") return 0;
    return Math.max(0, o === 0 ? d.tahta[yer] : -d.tahta[yer]);
  };

  const BUTUN_YERLER = [...Array(24).keys(), "k0", "k1", "t0", "t1"];

  const koy = (pul, [x, y]) => { pul.style.transform = `translate(${x}px, ${y}px)`; };

  /* Pulları duruma göre dizer: fazla olan yerden alır, eksik olan yere koyar */
  function diz(d) {

    for (const o of [0, 1]) {
      const bosta = [];
      const benim = yer => (yerler[yer] || []).filter(p => p.classList.contains("pul-" + o));

      for (const yer of BUTUN_YERLER) {
        const fazla = benim(yer).slice(oku(d, yer, o));
        if (!fazla.length) continue;
        yerler[yer] = yerler[yer].filter(p => !fazla.includes(p));
        bosta.push(...fazla);
      }
      for (const yer of BUTUN_YERLER) {
        while (benim(yer).length < oku(d, yer, o)) {
          const pul = bosta.pop();
          pulKati.append(pul);             // hareket eden pul en üstte görünsün
          pul.getBoundingClientRect();     // tarayıcı eski yerini görsün, kayarak gitsin
          (yerler[yer] ||= []).push(pul);
        }
      }
    }

    for (const yer of BUTUN_YERLER) {
      (yerler[yer] || []).forEach((pul, i, hepsi) => {
        pul.classList.toggle("toplandi", String(yer)[0] === "t");
        koy(pul, pulYeri(yer, i, hepsi.length));
      });
    }
  }

  const ustPul = yer => yerler[yer]?.at(-1);

  /* ---------- İŞARETLER VE DOKUNMA ALANLARI ---------- */

  const isaretKati = ekle(svg, "g", { class: "isaretler" });
  const alanlar = {};

  for (const yer of BUTUN_YERLER) {
    const g = ekle(isaretKati, "g", { class: "alan", role: "button", tabindex: -1 });
    g.dataset.yer = yer;
    if (typeof yer === "number") {
      ekle(g, "rect", { x: haneX(yer) - 29, y: yer < 12 ? BOY - KENAR - 290 : KENAR, width: 58, height: 290, rx: 8 });
    } else if (yer[0] === "k") {
      ekle(g, "rect", { x: EN / 2 - 27, y: yer === "k0" ? BOY / 2 + 48 : KENAR, width: 54, height: 306, rx: 8 });
    } else {
      ekle(g, "rect", { x: SAG + 2, y: yer === "t0" ? BOY - KENAR + 7 : 7, width: 356, height: KENAR - 14, rx: 8 });
    }
    alanlar[yer] = g;
  }

  const hedefKati = ekle(svg, "g", { class: "hedefler" });

  /* kaynaklar: oynanabilen yerler, secili: dokunulan yer, hedefler: gidilebilen yerler */
  function isaretle(d, kaynaklar = [], secili = null, hedefler = []) {

    hedefKati.replaceChildren();
    svg.querySelectorAll(".oynar, .secili").forEach(p => p.classList.remove("oynar", "secili"));

    for (const yer of BUTUN_YERLER) {
      const alan = alanlar[yer];
      const hedef = hedefler.includes(yer), kaynak = kaynaklar.includes(yer);
      alan.classList.toggle("hedef", hedef);
      alan.setAttribute("tabindex", hedef || kaynak ? 0 : -1);
      alan.setAttribute("aria-label", yerAdi(d, yer) + (hedef ? ", buraya oynanabilir" : kaynak ? ", oynanabilir" : ""));

      if (kaynak && secili === null) ustPul(yer)?.classList.add("oynar");

      if (hedef && typeof yer === "number") {
        // Pulun konacağı yeri göster
        const n = Math.max(oku(d, yer, 0), oku(d, yer, 1));
        const [x, y] = pulYeri(yer, Math.min(n, 4), 1);
        ekle(hedefKati, "circle", { cx: x, cy: y, r: 13 });
      }
    }
    if (secili !== null) ustPul(secili)?.classList.add("secili");
  }

  function yerAdi(d, yer) {
    const b = oku(d, yer, 0), s = oku(d, yer, 1);
    const pul = b ? `${b} beyaz pul` : s ? `${s} siyah pul` : "boş";
    if (typeof yer === "number") return `${yer + 1}. hane, ${pul}`;
    return (yer[0] === "k" ? "Kırık pullar" : "Toplanan pullar") + `, ${pul}`;
  }

  /* ---------- ZARLAR ---------- */

  // Küpün hangi yüzü öne gelsin: [x dönüşü, y dönüşü]
  const DONUS = { 1: [0, 0], 2: [90, 0], 3: [0, -90], 4: [0, 90], 5: [-90, 0], 6: [0, 180] };

  // Noktaların 3x3 ızgaradaki yerleri
  const NOKTA = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] };

  const zarKutusu = [0, 1].map(o => document.getElementById("zarlar-" + o));
  let tur = 0;

  zarKutusu.forEach((kutu, o) => {
    kutu.innerHTML = Array(4).fill(`<div class="zar zar-${o}" hidden><div class="egim"><div class="kup">${
      [1, 2, 3, 4, 5, 6].map(s => `<div class="yuzey y${s}">${
        NOKTA[s].map(n => `<i style="grid-area:${Math.ceil(n / 3)}/${(n - 1) % 3 + 1}"></i>`).join("")
      }</div>`).join("")
    }</div></div></div>`).join("");
  });

  /* Zarları yuvarlar. Çift gelirse iki zar daha belirir */
  function zarYuvarla(o, degerler) {
    const zarlar = [...zarKutusu[o].children];
    tur++;
    zarlar.forEach((z, i) => {
      const deger = degerler[i];
      z.hidden = !deger;
      z.classList.remove("oynandi", "sonradan");
      if (!deger) return;
      const kup = z.querySelector(".kup");
      const [x, y] = DONUS[deger];
      if (i > 1) z.classList.add("sonradan");
      kup.getBoundingClientRect();
      const t = i > 1 ? 0 : tur * 720;
      kup.style.transform = `rotateX(${x + t}deg) rotateY(${y + (i ? -t : t)}deg)`;
    });
  }

  /* Kullanılan zarları soluklaştırır */
  function zarGoster(o, degerler, kalan) {
    const k = kalan.slice();
    [...zarKutusu[o].children].forEach((z, i) => {
      const j = k.indexOf(degerler[i]);
      if (j >= 0) k.splice(j, 1);
      z.classList.toggle("oynandi", !!degerler[i] && j < 0);
    });
  }

  function zarGizle(o) {
    [...zarKutusu[o].children].forEach(z => { z.hidden = true; });
  }

  return { svg, diz, isaretle, noktadakiYer, ustPul, koy, zarYuvarla, zarGoster, zarGizle };

})();
