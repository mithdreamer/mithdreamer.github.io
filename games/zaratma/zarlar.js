/* ==========================================================
   ZARLAR: three.js ile 3 boyutlu zarlar.
   Sonuç önce belirlenir (app.js söyler), sonra zar o yüzü üste
   gelecek şekilde yuvarlanır: hareket geriye doğru hesaplanır.
========================================================== */

const Zarlar = (() => {

  const alan = document.getElementById("zar-alani");
  const tuval = alan.querySelector("canvas");
  const TASMA = 60;                  // tuval alandan ne kadar taşıyor (CSS ile aynı)
  const YUVARLAK = 0.15;             // köşe yarıçapı; zarın eni 1

  const RENKLER = [
    { govde: "#a3242b", nokta: "#fff1d6" },
    { govde: "#22356b", nokta: "#fff1d6" },
  ];

  /* Hangi yüz ne tarafa bakıyor? Karşılıklı yüzlerin toplamı 7 */
  const YUZLER = [3, 4, 1, 6, 2, 5];          // +x -x +y -y +z -z
  const YON = {
    3: [1, 0, 0], 4: [-1, 0, 0], 1: [0, 1, 0],
    6: [0, -1, 0], 2: [0, 0, 1], 5: [0, 0, -1],
  };

  const NOKTALAR = {
    1: [[2, 2]],
    2: [[1, 1], [3, 3]],
    3: [[1, 1], [2, 2], [3, 3]],
    4: [[1, 1], [1, 3], [3, 1], [3, 3]],
    5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
    6: [[1, 1], [2, 1], [3, 1], [1, 3], [2, 3], [3, 3]],
  };

  let cizer, sahne, kamera, geometri, malzemeler;
  let zarlar = [];                   // ekrandaki zarlar
  let genislik = 4, derinlik = 2.2;  // görünmesi gereken masa parçası

  try { kur(); } catch { cizer = null; }      // 3 boyut yoksa düz yazıya döner

  function yuzResmi(sayi, renk) {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const r = c.getContext("2d");
    r.fillStyle = renk.govde;
    r.fillRect(0, 0, 256, 256);
    const yari = sayi === 1 ? 36 : 25;
    for (const [x, y] of NOKTALAR[sayi]) {
      const px = 128 + (x - 2) * 60, py = 128 + (y - 2) * 60;
      r.fillStyle = "rgb(0 0 0 / 0.35)";       // oyuk gölgesi
      r.beginPath(); r.arc(px, py - 2, yari + 3, 0, 7); r.fill();
      r.fillStyle = sayi === 1 ? "#ffc44d" : renk.nokta;   // 1 tehlikeli: sarı
      r.beginPath(); r.arc(px, py + 1, yari, 0, 7); r.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 8;
    return t;
  }

  /* Küpün köşelerini yuvarlar: her noktayı içteki küçük küpe
     çeker, sonra oradan yarıçap kadar dışarı iter */
  function yuvarlakKup() {
    const g = new THREE.BoxGeometry(1, 1, 1, 14, 14, 14);
    const p = g.attributes.position, n = g.attributes.normal;
    const ic = 0.5 - YUVARLAK, a = new THREE.Vector3(), b = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      a.fromBufferAttribute(p, i);
      b.copy(a).clampScalar(-ic, ic);
      a.sub(b).normalize();
      n.setXYZ(i, a.x, a.y, a.z);
      p.setXYZ(i, b.x + a.x * YUVARLAK, b.y + a.y * YUVARLAK, b.z + a.z * YUVARLAK);
    }
    return g;
  }

  function kur() {
    cizer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true });
    cizer.outputEncoding = THREE.sRGBEncoding;
    cizer.shadowMap.enabled = true;
    cizer.shadowMap.type = THREE.PCFSoftShadowMap;

    sahne = new THREE.Scene();
    kamera = new THREE.PerspectiveCamera(26, 1, 1, 100);

    sahne.add(new THREE.HemisphereLight("#fff6e6", "#d99a3a", 0.75));
    const isik = new THREE.DirectionalLight("#fff", 0.75);
    isik.position.set(-4, 9, 3);
    isik.castShadow = true;
    isik.shadow.mapSize.set(2048, 2048);
    isik.shadow.radius = 5;
    Object.assign(isik.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 1, far: 30 });
    sahne.add(isik);

    // Zemin görünmez, yalnızca üstüne düşen gölge görünür
    const zemin = new THREE.Mesh(
      new THREE.PlaneGeometry(60, 60),
      new THREE.ShadowMaterial({ color: "#4a1c00", opacity: 0.42 }));
    zemin.rotation.x = -Math.PI / 2;
    zemin.receiveShadow = true;
    sahne.add(zemin);

    geometri = yuvarlakKup();
    malzemeler = RENKLER.map(renk => YUZLER.map(s =>
      new THREE.MeshStandardMaterial({ map: yuzResmi(s, renk), roughness: 0.38 })));

    new ResizeObserver(boyutla).observe(alan);
  }

  function boyutla() {
    const w = tuval.clientWidth, h = tuval.clientHeight;
    if (!w || !h) return;
    cizer.setPixelRatio(Math.min(2, devicePixelRatio));
    cizer.setSize(w, h, false);
    kameraKur();
    ciz();
  }

  /* Kamerayı zarlar ortadaki alana sığacak kadar uzaklaştırır */
  function kameraKur() {
    const ah = alan.clientHeight, aw = alan.clientWidth, h = tuval.clientHeight;
    const birim = Math.min(aw / genislik, ah / derinlik, 150);     // 1 zar kaç piksel
    const uzak = h / birim / 2 / Math.tan(kamera.fov * Math.PI / 360);
    kamera.aspect = tuval.clientWidth / h;
    kamera.position.set(0, uzak * 0.86, uzak * 0.51);
    kamera.lookAt(0, 0.3, 0);
    kamera.updateProjectionMatrix();
  }

  const ciz = () => cizer.render(sahne, kamera);

  /* Her zarın duracağı yer: üçe kadar tek sıra, sonra iki sıra */
  function yerler(n) {
    const ustte = n > 3 ? Math.ceil(n / 2) : n;
    genislik = ustte * 1.95 + 0.5;
    derinlik = n > 3 ? 4.1 : 2.4;
    return Array.from({ length: n }, (_, i) => {
      const arka = i < ustte, k = arka ? ustte : n - ustte, s = arka ? i : i - ustte;
      return new THREE.Vector3(
        (s - (k - 1) / 2) * 1.9 + (Math.random() - 0.5) * 0.3, 0,
        (n > 3 ? (arka ? -0.95 : 0.95) : 0) + (Math.random() - 0.5) * 0.35);
    });
  }

  function hazirla(degerler, renk) {
    zarlar.forEach(z => sahne.remove(z.ag));
    const yer = yerler(degerler.length);
    const yukari = new THREE.Vector3(0, 1, 0);
    zarlar = degerler.map((d, i) => {
      const ag = new THREE.Mesh(geometri, malzemeler[renk]);
      ag.castShadow = true;
      // Doğru yüzü üste getir, sonra masada biraz döndür
      const son = new THREE.Quaternion().setFromAxisAngle(yukari, (Math.random() - 0.5) * 1.3)
        .multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(...YON[d]), yukari));
      sahne.add(ag);
      return { ag, son, yer: yer[i] };
    });
    kameraKur();
  }

  /* Dönmüş bir zarın merkezi masadan ne kadar yukarıda olmalı? */
  const m = new THREE.Matrix4();
  function yukseklik(q) {
    const e = m.makeRotationFromQuaternion(q).elements;
    return (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9])) * (0.5 - YUVARLAK) + YUVARLAK;
  }

  function yerlestir(z) {
    z.ag.quaternion.copy(z.son);
    z.ag.position.copy(z.yer).setY(yukseklik(z.son));
  }

  const yazi = degerler => {
    alan.dataset.yazi = degerler.map(d => "⚀⚁⚂⚃⚄⚅"[d - 1]).join(" ");
  };

  /* Zarları yuvarlamadan masaya koyar */
  function koy(degerler, renk = 0) {
    if (!cizer) return yazi(degerler);
    hazirla(degerler, renk);
    zarlar.forEach(yerlestir);
    ciz();
  }

  /* Sekmeler: [başlangıç, bitiş, tepe yüksekliği] */
  const SEKME = [[0, 0.24, 0], [0.24, 0.52, 1.15], [0.52, 0.72, 0.45], [0.72, 0.84, 0.12]];

  function sekmeYuksekligi(t) {
    if (t < 0.24) return 2.4 * (1 - (t / 0.24) ** 2);
    for (const [a, b, tepe] of SEKME) {
      if (t >= a && t < b) { const k = (t - a) / (b - a); return tepe * 4 * k * (1 - k); }
    }
    return 0;
  }

  /* Zarları atar. yon: 1 sağdan, -1 soldan gelir.
     vurus(guc) her masaya değişte çağrılır */
  function at(degerler, renk, yon, vurus) {
    if (!cizer || AZ_HAREKET.matches) {
      koy(degerler, renk);
      vurus(0.5);
      return new Promise(tamam => setTimeout(tamam, 250));
    }

    hazirla(degerler, renk);

    const SURE = 1150;
    zarlar.forEach((z, i) => {
      z.gecikme = i * 55 + Math.random() * 40;
      z.bas = new THREE.Vector3(yon * (genislik / 2 + 6), 0, z.yer.z * 1.6 + 1.5);
      const yol = z.yer.clone().sub(z.bas).normalize();
      // Yuvarlanma ekseni, gidiş yönüne diktir
      z.eksen = new THREE.Vector3(0, 1, 0).cross(yol)
        .add(new THREE.Vector3(0, (Math.random() - 0.5) * 0.7, 0)).normalize();
      z.donus = 11 + Math.random() * 4;
      z.sekme = 0;
    });

    return new Promise(tamam => {
      const ilk = performance.now(), q = new THREE.Quaternion();
      const kendi = zarlar;
      (function kare() {
        if (kendi !== zarlar) return tamam();           // yeni atış başladı
        const an = performance.now() - ilk;
        let bitti = true;
        for (const z of zarlar) {
          const t = Math.min(1, Math.max(0, (an - z.gecikme) / SURE));
          if (t < 1) bitti = false;
          const kalan = (1 - Math.min(1, t / 0.9)) ** 1.7;    // 1 → 0
          q.setFromAxisAngle(z.eksen, -kalan * z.donus);
          z.ag.quaternion.copy(q).multiply(z.son);
          z.ag.position.lerpVectors(z.yer, z.bas, (1 - t) ** 2.4);
          z.ag.position.y = yukseklik(z.ag.quaternion) + sekmeYuksekligi(t);
          while (z.sekme < 4 && t >= SEKME[z.sekme][1]) vurus([1, 0.6, 0.35, 0.2][z.sekme++]);
        }
        ciz();
        bitti ? tamam() : requestAnimationFrame(kare);
      })();
    });
  }

  return { at, koy };

})();
