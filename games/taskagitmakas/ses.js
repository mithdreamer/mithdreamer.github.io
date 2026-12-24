/* ==========================================================
   SES: Ses dosyası yok; sesleri tarayıcının Web Audio
   özelliği üretir. Tarayıcı ilk tıklamadan önce sese izin
   vermediği için Ses.baslat() düğmeye basınca çağrılır.
========================================================== */

const Ses = (() => {

  let ac = null, acik = true, hisirti = null;

  function baslat() {
    const Baglam = window.AudioContext || window.webkitAudioContext;
    if (!ac && Baglam) {
      ac = new Baglam();

      /* Hışırtı: yarım saniyelik rastgele gürültü */

      hisirti = ac.createBuffer(1, ac.sampleRate / 2, ac.sampleRate);
      const veri = hisirti.getChannelData(0);
      for (let i = 0; i < veri.length; i++) veri[i] = Math.random() * 2 - 1;
    }
    if (ac && ac.state === "suspended") ac.resume();
  }

  function cal(kaynak, gecikme, sure, guc, ara) {
    const t = ac.currentTime + gecikme;
    const g = ac.createGain();
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    if (ara) kaynak.connect(ara).connect(g); else kaynak.connect(g);
    g.connect(ac.destination);
    kaynak.start(t);
    kaynak.stop(t + sure);
  }

  function nota(frekans, gecikme = 0, sure = 0.35, guc = 0.12, tur = "triangle", bitis = frekans) {
    if (!ac || !acik) return;
    const t = ac.currentTime + gecikme;
    const o = ac.createOscillator();
    o.type = tur;
    o.frequency.setValueAtTime(frekans, t);
    o.frequency.exponentialRampToValueAtTime(bitis, t + sure);
    cal(o, gecikme, sure, guc);
  }

  function hisir(frekans, gecikme, sure, guc) {
    if (!ac || !acik) return;
    const k = ac.createBufferSource(), f = ac.createBiquadFilter();
    k.buffer = hisirti;
    f.type = "bandpass";
    f.frequency.value = frekans;
    cal(k, gecikme, sure, guc, f);
  }

  /* Sırayla: taş makası kırar, kağıt taşı sarar, makas kağıdı keser */

  const carpisma = [
    () => { nota(150, 0, 0.3, 0.4, "sine", 45); nota(1900, 0.02, 0.25, 0.05, "square"); nota(1430, 0.06, 0.3, 0.04, "square"); },
    () => [0, 0.09, 0.2, 0.28].forEach((g, i) => hisir(2600 + i * 500, g, 0.12, 0.3)),
    () => [0, 0.14, 0.28].forEach(g => { hisir(5200, g, 0.07, 0.4); nota(3100, g + 0.05, 0.05, 0.04, "square"); }),
  ];

  return {
    baslat,
    ayarla:   durum => { acik = durum; },
    vurus:    i => nota([196, 220, 294][i], 0, 0.12, 0.16),
    carp:     kazanan => carpisma[kazanan](),
    berabere: () => nota(170, 0, 0.18, 0.25, "sine", 90),
    puan:     () => [523, 784].forEach((f, i) => nota(f, 0.3 + i * 0.09)),
    kayip:    () => [294, 220].forEach((f, i) => nota(f, 0.3 + i * 0.12)),
    kazandi:  () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, i * 0.13, 0.6)),
    kaybetti: () => [392, 330, 262, 196].forEach((f, i) => nota(f, i * 0.16, 0.5)),
  };

})();
