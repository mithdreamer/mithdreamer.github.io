/* ==========================================================
   ÇARK: Bir çarkıfelek çiçeği.
   Gerçek çarkıfelek çiçeğinin de 10 taç yaprağı vardır;
   her yaprak çarkın bir dilimidir. Resim dosyası yok,
   hepsi burada SVG olarak çizilir.
========================================================== */

const DILIMLER = [
  { yazi: "100",   puan: 100 },
  { yazi: "400",   puan: 400 },
  { yazi: "200",   puan: 200 },
  { yazi: "2×",    ozel: "kat" },
  { yazi: "300",   puan: 300 },
  { yazi: "1000",  puan: 1000 },
  { yazi: "200",   puan: 200 },
  { yazi: "500",   puan: 500 },
  { yazi: "Joker", ozel: "joker" },
  { yazi: "300",   puan: 300 },
];

const DILIM_ACISI = 360 / DILIMLER.length;   // 36 derece

function cizCark(svg) {

  const parcalar = [];

  /* Taç yapraklar */

  DILIMLER.forEach((dilim, i) => {

    const tur = dilim.ozel || (dilim.puan >= 1000 ? "altin" : i % 2 ? "yesilce" : "beyaz");
    const boy = dilim.yazi.length > 4 ? 23 : dilim.yazi.length > 3 ? 27 : 31;

    parcalar.push(`
      <g transform="rotate(${i * DILIM_ACISI})">
        <g class="yaprak yaprak-${tur}" style="animation-delay:${i * 60}ms">
          <path d="M0-30C-34-62-58-128-40-166C-30-186-12-191 0-197C12-191 30-186 40-166C58-128 34-62 0-30Z"/>
          <path class="damar" d="M0-112V-128M-14-114Q-20-122-21-130M14-114Q20-122 21-130"/>
          <text y="-144" font-size="${boy}">${dilim.yazi}</text>
        </g>
      </g>`);

  });

  /* Ortadaki ince mor-beyaz-mavi teller */

  const teller = [];
  for (let i = 0; i < 80; i++) {
    const uzun = 102 + (i % 3) * 4;
    teller.push(`<path d="M0-26Q${i % 2 ? 5 : -5}-70 0-${uzun}" transform="rotate(${i * 4.5})"/>`);
  }

  /* Göbek: 5 sarı-yeşil erkek organ, 3 mor dişi organ */

  const bes = [0, 72, 144, 216, 288].map(a => `
    <g transform="rotate(${a})">
      <path d="M0 0V-30" stroke="#a9c25a" stroke-width="7"/>
      <rect x="-15" y="-41" width="30" height="13" rx="6.5" fill="#f2d64b" stroke="#c79a1c" stroke-width="1.5"/>
    </g>`).join("");

  const uc = [36, 156, 276].map(a => `
    <g transform="rotate(${a})">
      <path d="M0 0Q5-14 0-27" stroke="#6a2a63" stroke-width="5" fill="none"/>
      <circle cy="-28" r="6" fill="#8d3c80"/>
    </g>`).join("");

  svg.innerHTML = `
    <defs>
      <radialGradient id="tel-rengi" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="112">
        <stop offset=".3" stop-color="#4a1d5e"/>
        <stop offset=".5" stop-color="#5d2a78"/>
        <stop offset=".56" stop-color="#ffffff"/>
        <stop offset=".7" stop-color="#ffffff"/>
        <stop offset=".78" stop-color="#5b62c9"/>
        <stop offset="1" stop-color="#3b3fa8"/>
      </radialGradient>
    </defs>
    ${parcalar.join("")}
    <g class="teller" fill="none" stroke="url(#tel-rengi)" stroke-width="2.6" stroke-linecap="round">${teller.join("")}</g>
    <circle r="30" fill="#cfdc8e"/>
    ${bes}
    ${uc}
    <circle r="10" fill="#a9c25a"/>`;

}
