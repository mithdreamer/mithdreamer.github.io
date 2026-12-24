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
      // Tahta sesi için kısa bir gürültü kaydı
      hisirti = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate);
      const v = hisirti.getChannelData(0);
      for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
    }
    if (ac && ac.state === "suspended") ac.resume();
  }

  /* Ortak bağlantı: kaynak -> (süzgeç) -> ses düzeyi -> hoparlör */
  function cal(kaynak, gecikme, sure, guc, suzgec) {
    const t = ac.currentTime + gecikme;
    const g = ac.createGain();
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    if (suzgec) {
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = suzgec;
      f.Q.value = 2.5;
      kaynak.connect(f).connect(g);
    } else {
      kaynak.connect(g);
    }
    g.connect(ac.destination);
    kaynak.start(t);
    kaynak.stop(t + sure);
  }

  /* Tahtaya vuran bir şey: ne kadar düşük frekans, o kadar tok ses */
  function tak(frekans, gecikme = 0, guc = 0.6) {
    if (!ac || !acik) return;
    const k = ac.createBufferSource();
    k.buffer = hisirti;
    cal(k, gecikme, 0.07, guc, frekans);
  }

  function nota(frekans, gecikme = 0, sure = 0.4, guc = 0.12) {
    if (!ac || !acik) return;
    const o = ac.createOscillator();
    o.type = "triangle";
    o.frequency.value = frekans;
    cal(o, gecikme, sure, guc);
  }

  return {
    baslat,
    ayarla: durum => { acik = durum; },
    zar:    () => [0, 0.11, 0.2, 0.3, 0.42, 0.55].forEach((t, i) => tak(1900 - i * 90 + Math.random() * 300, t, 0.6 - i * 0.07)),
    pul:    () => { tak(850); tak(420, 0.01, 0.5); },
    kir:    () => { tak(1100, 0, 0.9); tak(500, 0.02, 0.8); tak(380, 0.13, 0.6); },
    topla:  () => { tak(1300, 0, 0.5); tak(700, 0.05, 0.4); },
    kazan:  () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.12, 0.5)),
    kaybet: () => [392, 330, 262].forEach((f, i) => nota(f, i * 0.18, 0.5)),
  };

})();
