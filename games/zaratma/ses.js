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
      hisirti = ac.createBuffer(1, ac.sampleRate * 0.1, ac.sampleRate);
      const v = hisirti.getChannelData(0);
      for (let i = 0; i < v.length; i++) v[i] = Math.random() * 2 - 1;
    }
    if (ac && ac.state === "suspended") ac.resume();
  }

  /* Ses düzeyi: hızla açılır, yavaşça söner */
  function duzey(t, sure, guc) {
    const g = ac.createGain();
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    g.connect(ac.destination);
    return g;
  }

  /* Tahtaya vuran bir şey */
  function tak(frekans, guc, gecikme = 0) {
    if (!ac || !acik) return;
    const t = ac.currentTime + gecikme;
    const k = ac.createBufferSource(), f = ac.createBiquadFilter();
    k.buffer = hisirti;
    f.type = "bandpass"; f.frequency.value = frekans; f.Q.value = 2.5;
    k.connect(f).connect(duzey(t, 0.07, guc));
    k.start(t); k.stop(t + 0.07);
  }

  /* Bağlama teli gibi kısa bir nota. son verilirse ses oraya kayar */
  function tel(frekans, gecikme = 0, sure = 0.4, guc = 0.1, son = 0) {
    if (!ac || !acik) return;
    const t = ac.currentTime + gecikme, o = ac.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(frekans, t);
    if (son) o.frequency.exponentialRampToValueAtTime(son, t + sure);
    o.connect(duzey(t, sure, guc));
    o.start(t); o.stop(t + sure);
  }

  return {
    baslat,
    ayarla: durum => { acik = durum; },
    vurus:  guc => tak(1500 + Math.random() * 700, guc * 0.8),
    doku:   () => [0, 0.16, 0.32].forEach(g => { tak(420, 0.35, g); tak(700, 0.2, g + 0.05); }),
    kop:    () => { tel(620, 0, 0.5, 0.16, 90); tak(2600, 0.7); },
    dugum:  () => { tel(392, 0, 0.3); tel(587, 0.09, 0.45); },
    kazan:  () => [392, 440, 587, 784].forEach((f, i) => tel(f, i * 0.13, 0.55, 0.13)),
    kaybet: () => [392, 349, 294].forEach((f, i) => tel(f, i * 0.18, 0.5)),
  };

})();
