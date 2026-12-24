/* ==========================================================
   SES: Ses dosyası yok; sesleri tarayıcının Web Audio
   özelliği üretir. Tarayıcı ilk tıklamadan önce sese izin
   vermediği için Ses.baslat() düğmeye basınca çağrılır.
========================================================== */

const Ses = (() => {

  let ac = null, acik = true;

  function baslat() {
    const Baglam = window.AudioContext || window.webkitAudioContext;
    if (!ac && Baglam) ac = new Baglam();
    if (ac && ac.state === "suspended") ac.resume();
  }

  function nota(frekans, gecikme = 0, sure = 0.4, guc = 0.12, tur = "triangle") {
    if (!ac || !acik) return;
    const t = ac.currentTime + gecikme;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = tur;
    o.frequency.value = frekans;
    g.gain.setValueAtTime(guc, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + sure);
    o.connect(g);
    g.connect(ac.destination);
    o.start(t);
    o.stop(t + sure);
  }

  return {
    baslat,
    ayarla: durum => { acik = durum; },
    tik:    () => nota(900, 0, 0.04, 0.05, "square"),
    dogru:  () => [523, 659, 784].forEach((f, i) => nota(f, i * 0.09)),
    yanlis: () => [294, 220].forEach((f, i) => nota(f, i * 0.16, 0.45)),
    ozel:   () => [659, 988, 1319].forEach((f, i) => nota(f, i * 0.07, 0.5)),
    bitti:  () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => nota(f, i * 0.13, 0.6)),
  };

})();
