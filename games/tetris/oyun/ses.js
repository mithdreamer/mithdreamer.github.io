/* ==========================================================
   SES: Hiç ses dosyası yok. Bütün sesler tarayıcının
   Web Audio özelliğiyle o anda üretilir.
   Tarayıcılar kullanıcı bir tuşa/ekrana dokunmadan sese izin
   vermez; bu yüzden Ses.baslat() ilk dokunuşta çağrılır.
========================================================== */

const Ses = (() => {

  let ac = null, cikis, yanki, hisirti, acik = true;

  function baslat() {

    if (ac) {
      if (ac.state === "suspended") ac.resume();
      return;
    }

    const Baglam = window.AudioContext || window.webkitAudioContext;
    if (!Baglam) return;

    ac = new Baglam();

    cikis = ac.createGain();
    cikis.gain.value = acik ? 0.8 : 0;
    const sikistir = ac.createDynamicsCompressor();
    cikis.connect(sikistir);
    sikistir.connect(ac.destination);

    // yankı: giderek sönen gürültü
    const n = ac.sampleRate * 2;
    const oda = ac.createBuffer(2, n, ac.sampleRate);
    for (let k = 0; k < 2; k++) {
      const d = oda.getChannelData(k);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
    }
    yanki = ac.createConvolver();
    yanki.buffer = oda;
    const yankiGuc = ac.createGain();
    yankiGuc.gain.value = 0.3;
    yanki.connect(yankiGuc);
    yankiGuc.connect(cikis);

    hisirti = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const h = hisirti.getChannelData(0);
    for (let i = 0; i < h.length; i++) h[i] = Math.random() * 2 - 1;

  }

  /* Saz teli gibi tınlayan nota */

  function tel(frekans, guc = 0.15, gecikme = 0, sure = 1.1) {
    if (!ac) return;
    const t = ac.currentTime + gecikme;
    for (const [kat, pay, tur] of [[1, 1, "triangle"], [2.003, 0.35, "sine"], [3.01, 0.14, "sine"]]) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = tur;
      o.frequency.value = frekans * kat;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(guc * pay, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + sure / kat);
      o.connect(g);
      g.connect(cikis);
      g.connect(yanki);
      o.start(t);
      o.stop(t + sure);
    }
  }

  /* Çini karoların tok sesi */

  function tok(incelik = 1, guc = 0.3) {
    if (!ac) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.setValueAtTime(260 * incelik, t);
    o.frequency.exponentialRampToValueAtTime(110 * incelik, t + 0.07);
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    o.connect(g);
    g.connect(cikis);
    o.start(t);
    o.stop(t + 0.12);

    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), v = ac.createGain();
    s.buffer = hisirti;
    f.type = "bandpass";
    f.frequency.value = 2400 * incelik;
    f.Q.value = 2;
    v.gain.setValueAtTime(guc * 0.5, t);
    v.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    s.connect(f);
    f.connect(v);
    v.connect(cikis);
    s.start(t, Math.random() * 0.8, 0.06);
  }

  /* Beş sesli (pentatonik) dizi: hangi nota gelirse gelsin kulağa hoş gelir */

  const nota = i => 293.66 * Math.pow(2, [0, 2, 4, 7, 9][((i % 5) + 5) % 5] / 12 + Math.floor(i / 5));

  let sonraki = 0, yer = 4;

  function muzik(zaman) {
    if (!ac || zaman < sonraki) return;
    sonraki = zaman + [0.7, 0.7, 1.4, 1.4, 2.1][Math.floor(Math.random() * 5)];
    yer = Math.min(8, Math.max(-3, yer + Math.floor(Math.random() * 5) - 2));
    tel(nota(yer), 0.04, 0, 2);
    if (Math.random() < 0.3) tel(nota(yer - 5), 0.03, 0.02, 2.4);
  }

  function ayarla(durum) {
    acik = durum;
    if (ac) cikis.gain.setTargetAtTime(acik ? 0.8 : 0, ac.currentTime, 0.05);
  }

  return {
    baslat, ayarla, muzik,
    kay: () => tok(1.7, 0.07),
    don: () => tok(1.35, 0.14),
    kon: () => tok(0.9, 0.3),
    carp: () => tok(0.6, 0.5),
    sakla: () => { tel(nota(4), 0.07, 0, 0.5); tel(nota(6), 0.06, 0.06, 0.5); },
    say: son => tel(nota(son ? 9 : 4), 0.12, 0, 0.7),
    satir: (adet, kombo) => {
      const bas = Math.min(kombo, 6);
      for (let i = 0; i <= adet * 2; i++) tel(nota(bas + i + 2), 0.11, i * 0.055);
    },
    seviye: () => [0, 2, 4, 5, 7, 9].forEach((n, i) => tel(nota(n), 0.12, 0.25 + i * 0.09, 1.4)),
    bitti: () => [7, 5, 4, 2, 0].forEach((n, i) => tel(nota(n), 0.12, i * 0.16, 1.6)),
  };

})();
