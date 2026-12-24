/* ==========================================================
   ÇİZİM VE HAREKET: Taş, kağıt, makas ve kese kağıdı SVG
   olarak burada çizilir. Hepsinin ortası (0, 0) noktasıdır.
   Sağdaki tarafı CSS aynalar; o yüzden iki taraf için de
   "ileri" yönü artı x yönüdür.
========================================================== */

const Cizim = (() => {

  /* ---------- PARÇALAR ---------- */

  const tasYolu = "M-106 22C-114 -36 -70 -80 -10 -86C52 -92 108 -56 112 0C116 54 66 84 -2 86C-62 88 -100 68 -106 22Z";

  const tas = `
    <g class="tas">
      <path d="${tasYolu}" transform="translate(-7 9)" fill="#000" opacity=".25"/>
      <path d="${tasYolu}" fill="#7f8a90"/>
      <path d="M-98 -8C-88 -52 -52 -76 -8 -80C46 -84 92 -58 102 -14C84 -40 50 -34 20 -44C-20 -56 -58 -10 -98 -8Z" fill="#a9b3b7"/>
      <path d="M-104 30C-60 54 -10 40 34 52C66 60 92 44 110 18C106 60 58 84 -2 86C-58 88 -96 70 -104 30Z" fill="#647077"/>
      <path d="M-46 -72C-34 -30 -6 -8 -10 30C-12 52 2 72 8 86L24 84C14 66 6 52 8 30C12 -10 -20 -34 -30 -78Z" fill="#eef1ee"/>
      <path d="M52 -76C50 -52 62 -34 58 -8L66 -8C70 -34 58 -52 62 -72Z" fill="#eef1ee"/>
      <g fill="#4c575d"><circle cx="-66" cy="14" r="4"/><circle cx="-48" cy="44" r="3"/><circle cx="40" cy="8" r="4"/><circle cx="80" cy="6" r="3"/><circle cx="56" cy="34" r="3"/><circle cx="-62" cy="-30" r="3"/></g>
    </g>`;

  /* Defter yaprağı: kareli, kırmızı kenar çizgili */

  const yaprak = `
    <path d="M-84 -112H56L84 -84V112H-84Z" fill="#fffdf5"/>
    <path d="M-84 -112H56L84 -84V112H-84Z" fill="url(#kareli)"/>
    <path d="M-54 -112V112" stroke="#e5486a" stroke-width="3"/>
    <path d="M56 -112V-84H84Z" fill="#cfd8e6"/>
    <g fill="#8b97ab"><circle cx="-70" cy="-70" r="5"/><circle cx="-70" cy="0" r="5"/><circle cx="-70" cy="70" r="5"/></g>`;

  const golge = `<path d="M-84 -112H56L84 -84V112H-84Z" transform="translate(-7 9)" fill="#000" opacity=".25"/>`;

  const kagit = `<g class="kagit" transform="rotate(8)">${golge}${yaprak}</g>`;

  const kesikKagit = `
    <g class="ust"><g clip-path="url(#ust-yari)">${yaprak}</g></g>
    <g class="alt"><g clip-path="url(#alt-yari)">${yaprak}</g></g>`;

  /* Kağıda sarılmış taş */

  const sargiYolu = "M-118 6L-104 -48L-64 -76L-40 -104L4 -92L50 -100L84 -66L118 -40L112 8L124 44L82 76L40 98L-6 90L-52 104L-88 70L-114 52Z";

  const sargi = `
    <path d="${sargiYolu}" transform="translate(-7 9)" fill="#000" opacity=".25"/>
    <path d="${sargiYolu}" fill="#fffdf5"/>
    <path d="${sargiYolu}" fill="url(#kareli)"/>
    <path d="M-118 6L-46 -14L-64 -76L-104 -48ZM4 -92L22 -30L84 -66L50 -100ZM-46 -14L-14 38L-52 104L-88 70ZM112 8L44 22L82 76L124 44Z" fill="#b9c6d9" opacity=".6"/>
    <path d="M-46 -14L22 -30L44 22L-14 38Z" fill="#fff"/>
    <path d="M-60 -78C-30 -40 30 20 92 68" fill="none" stroke="#e5486a" stroke-width="3"/>`;

  /* Makas iki ayrı koldan oluşur; vida (0, 0) noktasında.
     Ucu ileriye (sağa) baksın diye bütün makas 90 derece döner */

  const kol = (ad, yon, sap, koyu) => `
    <g class="kol ${ad}">
      <path d="M${-13 * yon} 14L${-12 * yon} -26L${2 * yon} -132L${13 * yon} -20L${9 * yon} 20Z" fill="${koyu ? "#b4c0c8" : "#e4ebef"}"/>
      <path d="M${2 * yon} -132L${13 * yon} -20L${9 * yon} 6L${4 * yon} -20Z" fill="${koyu ? "#8e9ca6" : "#b4c0c8"}"/>
      <path d="M${-9 * yon} 8L${9 * yon} 8L${4 * yon} 44L${-14 * yon} 46Z" fill="${sap}"/>
      <ellipse cx="${-14 * yon}" cy="74" rx="24" ry="33" fill="none" stroke="${sap}" stroke-width="16"/>
    </g>`;

  const makas = `
    <g transform="rotate(90)">
      <g class="makas" transform="translate(0 22)">
        ${kol("kol-a", 1, "#ffc21f", true)}
        ${kol("kol-b", -1, "#ffd65c", false)}
        <circle class="vida" r="7" fill="#4c575d"/>
      </g>
    </g>`;

  /* Kese kağıdı: açık olan henüz seçmedi, mandallı olan seçti */

  const kese = `
    <g class="kese">
      <path d="M-78 -70L78 -70L86 108L-86 108Z" transform="translate(-7 9)" fill="#000" opacity=".25"/>
      <g class="acik-agiz">
        <path d="M-78 -66L-66 -98L66 -98L78 -66Z" fill="#7d5229"/>
      </g>
      <path d="M-78 -70L-65 -80L-52 -70L-39 -80L-26 -70L-13 -80L0 -70L13 -80L26 -70L39 -80L52 -70L65 -80L78 -70L86 108L-86 108Z" fill="#cf9a5b"/>
      <path d="M46 -75L52 -70L65 -80L78 -70L86 108L40 108L54 20Z" fill="#b5813f"/>
      <path d="M-86 108L-82 66L54 66L40 108Z" fill="#b5813f" opacity=".55"/>
      <g class="kapali-agiz">
        <path d="M-79 -84H79L82 -30L-82 -30Z" fill="#dcab6e"/>
        <path d="M-82 -30H82L82 -22H-82Z" fill="#000" opacity=".18"/>
        <rect x="-12" y="-104" width="24" height="86" rx="5" fill="#ffc21f"/>
        <rect x="-15" y="-66" width="30" height="9" fill="#4c575d"/>
      </g>
    </g>`;

  const nesneler = [tas, kagit, makas];

  const resim = ic => `<svg viewBox="-150 -150 300 300" aria-hidden="true">${ic}</svg>`;

  /* Çetele: beşerli çizgiler, beşinci çizgi öbürlerini keser */

  function cetele(n) {
    let s = "";
    for (let i = 0; i < n; i++) {
      const x = Math.floor(i / 5) * 66;
      const k = i % 5;
      s += k === 4
        ? `<path d="M${x + 1} 33L${x + 53} 9"/>`
        : `<path d="M${x + 9 + k * 12} ${k % 2 ? 5 : 3}L${x + 7 + k * 12} ${k % 2 ? 38 : 40}"/>`;
    }
    const en = Math.max(1, Math.ceil(n / 5)) * 66;
    return `<svg class="cetele" viewBox="0 0 ${en} 43" style="aspect-ratio:${en}/43" aria-hidden="true">${s}</svg>`;
  }

  /* ---------- SAHNEDEKİ İKİ TARAF ---------- */

  const arena = document.getElementById("arena");
  const kutular = [document.getElementById("nesne-0"), document.getElementById("nesne-1")];

  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)");

  function oynat(el, kareler, secenek) {
    const sure = azHareket.matches ? 1 : secenek.duration;
    return el.animate(kareler, { fill: "forwards", easing: "ease-in-out", ...secenek, duration: sure });
  }

  function koy(taraf, ic) {
    const k = kutular[taraf];
    k.getAnimations({ subtree: true }).forEach(a => a.cancel());
    k.classList.remove("ustte", "secti");
    k.innerHTML = resim(ic);
  }

  const keseKoy = taraf => koy(taraf, kese);
  const secti = taraf => kutular[taraf].classList.add("secti");
  const goster = (taraf, ne) => {
    koy(taraf, nesneler[ne]);
    oynat(kutular[taraf], [{ transform: "scale(.6)" }, { transform: "scale(1.12)" }, { transform: "none" }], { duration: 200 });
  };

  /* Keseler her sayışta bir zıplar */

  function zipla() {
    kutular.forEach(k => oynat(k,
      [{ transform: "none" }, { transform: "translateY(-16%) rotate(-5deg)" }, { transform: "none" }],
      { duration: 240, easing: "ease-out" }));
  }

  /* Bir taraftan öbürüne olan uzaklık: sahnenin yarısı */

  const uzaklik = () => arena.clientWidth / 2;

  function berabere() {
    const y = uzaklik() / 2 - kutular[0].clientWidth * 0.36;
    kutular.forEach(k => oynat(k, [
      { transform: "none" },
      { transform: `translateX(${y}px) rotate(6deg)`, offset: 0.4 },
      { transform: "translateX(-6%) rotate(-5deg)", offset: 0.75 },
      { transform: "none" },
    ], { duration: 520 }));
  }

  /* Kazanan, kaybedenin yanına gider ve işini yapar */

  const yenisler = [

    /* Taş makası kırar */

    (k, m, u) => {
      oynat(k, [
        { transform: "none", easing: "ease-out" },
        { transform: `translate(${u * 0.5}px, -55%) rotate(60deg)`, offset: 0.5, easing: "ease-in" },
        { transform: `translate(${u}px, 0) rotate(110deg) scale(.86)`, offset: 0.85 },
        { transform: `translate(${u}px, 4%) rotate(114deg) scale(.86)` },
      ], { duration: 560 });

      /* Makas 90 derece dönük: burada y ekranda geriye, x aşağı demek */

      const ucur = (sec, x, y, d) => oynat(m.querySelector(sec),
        [{}, { transform: `translate(${x}px, ${y}px) rotate(${d}deg)` }],
        { duration: 420, delay: 470, easing: "cubic-bezier(.1,.8,.4,1)" });

      ucur(".kol-a", 42, 78, 38);
      ucur(".kol-b", -46, -78, -152);
      ucur(".vida", 88, -70, 0);
    },

    /* Kağıt taşı sarar */

    (k, m, u) => {
      oynat(k, [
        { transform: "none" },
        { transform: `translate(${u * 0.6}px, -22%) rotate(-16deg)`, offset: 0.6 },
        { transform: `translate(${u}px, 0) scale(1.1)` },
      ], { duration: 480 }).onfinish = () => {
        if (!m.isConnected || !k.classList.contains("ustte")) return;
        k.innerHTML = resim(sargi);
        m.innerHTML = "";
        oynat(k.firstChild, [
          { transform: "scale(1.2, .8) rotate(-12deg)" },
          { transform: "scale(.88, 1.08) rotate(8deg)" },
          { transform: "none" },
        ], { duration: 360 });
      };
    },

    /* Makas kağıdı keser */

    (k, m, u) => {
      m.innerHTML = resim(kesikKagit);

      oynat(k, [{ transform: "none" }, { transform: `translateX(${u}px)` }], { duration: 760 });

      [[".kol-a", 1], [".kol-b", -1]].forEach(([sec, yon]) => oynat(k.querySelector(sec),
        [{ transform: `rotate(${20 * yon}deg)` }, { transform: `rotate(${3 * yon}deg)` }, { transform: `rotate(${20 * yon}deg)` }],
        { duration: 253, iterations: 3 }));

      [[".ust", -1], [".alt", 1]].forEach(([sec, yon]) => oynat(m.querySelector(sec),
        [{ transform: "rotate(8deg)" }, { transform: `translate(${14 * yon}px, ${62 * yon}px) rotate(${15 * yon}deg)` }],
        { duration: 480, delay: 400, easing: "ease-out" }));
    },

  ];

  function yen(taraf, ne) {
    const k = kutular[taraf], m = kutular[1 - taraf];
    k.getAnimations().forEach(a => a.cancel());
    k.classList.add("ustte");
    yenisler[ne](k, m, uzaklik());
  }

  /* ---------- SABİT RESİMLER ---------- */

  /* data-resim="0|1|2" olan her yere o nesnenin resmi konur */

  document.querySelectorAll("[data-resim]").forEach(el => {
    el.innerHTML = resim(nesneler[el.dataset.resim]);
  });

  /* Sağdaki yaprağın yırtık kenarı: önce beyaz lif, sonra renk */

  const yirtik = kay => {
    let d = "M40 0";
    for (let y = 0; y <= 1000; y += 20) {
      d += `L${(kay + 6 * Math.sin(y / 71) + 5 * Math.sin(y / 23 + kay) + (y / 20 % 2) * 4).toFixed(1)} ${y}`;
    }
    return d + "L40 1000Z";
  };

  document.getElementById("yirtik").innerHTML =
    `<path d="${yirtik(13)}" fill="#fff6e9"/><path d="${yirtik(24)}" fill="#1c2750"/>`;

  return { resim, nesneler, cetele, keseKoy, secti, goster, zipla, berabere, yen };

})();
