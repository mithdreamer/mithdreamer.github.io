/* ==========================================================
   SAHNE: Ekranda gördüğün her şey (three.js ile 3 boyut).
   Yüzen ada, çini tahta, taşlar, ağaçlar, balonlar, parçacıklar.
   Kuralları bilmez; oyun.js "şunu çiz" der, o çizer.
========================================================== */

const Sahne = (() => {

  THREE.ColorManagement.legacyMode = false;

  const PI = Math.PI;
  const { EN, BOY, GIZLI } = Mantik;
  const SATIR = BOY - GIZLI;

  const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const C = renk => new THREE.Color(renk);
  const kis = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const yak = (a, b, hiz, dt) => a + (b - a) * (1 - Math.exp(-hiz * dt));
  const ras = (a = -1, b = 1) => a + Math.random() * (b - a);
  const sec = liste => liste[Math.floor(Math.random() * liste.length)];
  const sakin = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* TAŞ RENKLERİ: İznik çinisi sırları */

  const RENK = {
    I: "#1fc3d6", O: "#f9bd1c", T: "#9a5fd0", S: "#53b84c",
    Z: "#e4483b", J: "#3d78f0", L: "#f5852b",
  };
  const RENK3 = Object.fromEntries(Object.entries(RENK).map(([k, v]) => [k, C(v)]));

  /* DÜNYALAR: her seviyede gökyüzü değişir */

  const DUNYA = [
    { ad: "Bozkır", gok: ["#58b6e6", "#d9f1f3"], gun: "#fff0d0", gg: 1.55, h: ["#cfeaff", "#c9a56a", 0.45], yazi: "#0d3a57" },
    { ad: "Zeytinlik", gok: ["#3aa6b9", "#fbe7c0"], gun: "#ffe2b0", gg: 1.55, h: ["#d6f3f0", "#b89a78", 0.45], yazi: "#0b3f49" },
    { ad: "Gün batımı", gok: ["#6a5bb8", "#ffc7a8"], gun: "#ffc79a", gg: 1.5, h: ["#e9d3ff", "#c08a78", 0.48], yazi: "#ffffff" },
    { ad: "Fener gecesi", gok: ["#0c1a44", "#3d5aa0"], gun: "#a9c4ff", gg: 0.95, h: ["#6f8ede", "#4a4468", 0.45], yazi: "#eaf1ff", gece: true },
  ];

  /* ---------- PARÇA BİRLEŞTİRİCİ ----------
     Küçük şekilleri tek modele birleştirir.
     c: kurak rengi, k: yeşermiş rengi */

  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler();

  function birles(liste) {
    const P = [], N = [], A = [], B = [];
    for (const o of liste) {
      const g = o.g.index ? o.g.toNonIndexed() : o.g.clone();
      const s = o.s === undefined ? [1, 1, 1] : typeof o.s === "number" ? [o.s, o.s, o.s] : o.s;
      g.applyMatrix4(m4.compose(V(...(o.p || [])), q4.setFromEuler(e4.set(...(o.r || [0, 0, 0]))), V(...s)));
      const a = C(o.c), b = C(o.k || o.c), par = o.kp || 1;
      P.push(...g.attributes.position.array);
      N.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) {
        A.push(a.r, a.g, a.b);
        B.push(b.r * par, b.g * par, b.b * par);
      }
    }
    const g = new THREE.BufferGeometry();
    const koy = (ad, dizi) => g.setAttribute(ad, new THREE.Float32BufferAttribute(dizi, 3));
    koy("position", P); koy("normal", N); koy("color", A); koy("renk2", B);
    return g;
  }

  const kutu = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const sil = (ust, alt, h, n = 8) => new THREE.CylinderGeometry(ust, alt, h, n);
  const koni = (r, h, n = 7) => new THREE.ConeGeometry(r, h, n);
  const top = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

  function yuvarlakKare(w, h, r) {
    const s = new THREE.Shape(), x = w / 2, y = h / 2;
    s.moveTo(-x + r, -y);
    s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r);
    s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
    s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r);
    s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y);
    return s;
  }

  const kabart = (sekil, kal, pah, n = 3) => new THREE.ExtrudeGeometry(sekil, {
    depth: kal - pah * 2, bevelThickness: pah, bevelSize: pah, bevelOffset: -pah,
    bevelSegments: n, curveSegments: 5,
  }).translate(0, 0, pah);

  /* Yatık plaka: ada katmanları için */

  const plaka = (w, h, r, kal) => kabart(yuvarlakKare(w, h, r), kal, 0.12, 2).rotateX(-PI / 2).translate(0, -kal, 0);

  /* ---------- MALZEMELER ---------- */

  /* Kurak renkten yeşil renge geçebilen malzeme: yas = 0 kurak, 1 yemyeşil */

  function canli() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 0.85, envMapIntensity: 0.5 });
    const u = { value: 0 };
    m.yas = u;
    m.onBeforeCompile = s => {
      s.uniforms.yas = u;
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 renk2; uniform float yas;")
        .replace("#include <color_vertex>", "vColor = mix(color, renk2, yas);");
      s.fragmentShader = s.fragmentShader
        .replace("#include <output_fragment>", "outgoingLight += diffuseColor.rgb * max(0., max(diffuseColor.r, diffuseColor.g) - 1.) * .8;\n#include <output_fragment>");
    };
    m.customProgramCacheKey = () => "canli";
    return m;
  }

  const cini = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.22, envMapIntensity: 0.7 });

  /* ---------- ÇİZİCİ, IŞIK, KAMERA ---------- */

  const tuval = document.getElementById("tuval");
  const cizer = new THREE.WebGLRenderer({ canvas: tuval, antialias: true, alpha: true });
  cizer.outputEncoding = THREE.sRGBEncoding;
  cizer.shadowMap.enabled = true;
  cizer.shadowMap.type = THREE.PCFSoftShadowMap;

  const sahne = new THREE.Scene();
  const kamera = new THREE.PerspectiveCamera(24, 1, 5, 220);
  const gok = new THREE.HemisphereLight("#fff", "#aaa", 0.45);
  const gunes = new THREE.DirectionalLight("#fff", 1.55);
  gunes.position.set(-13, 34, 26);
  gunes.target.position.set(0, 7, 0);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  gunes.shadow.bias = -0.0008;
  gunes.shadow.normalBias = 0.04;
  Object.assign(gunes.shadow.camera, { left: -20, right: 20, top: 19, bottom: -17, near: 5, far: 80 });
  sahne.add(gok, gunes, gunes.target);

  /* Sırlı yüzeylerde parlayan yansıma için küçük bir hayali gökyüzü */

  {
    const e = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), a = g.attributes.position, L = [];
    for (let i = 0; i < a.count; i++) {
      const c = C("#c9a878").lerp(C("#bfe6ff"), kis(a.getY(i) / 10 * 3 + 0.5));
      L.push(c.r, c.g, c.b);
    }
    g.setAttribute("color", new THREE.Float32BufferAttribute(L, 3));
    e.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const pencere = new THREE.Mesh(kutu(5, 3, 0.1), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 6.6, 6) }));
    pencere.position.set(-4, 7, 6);
    pencere.lookAt(0, 0, 0);
    e.add(pencere);
    const p = new THREE.PMREMGenerator(cizer);
    sahne.environment = p.fromScene(e, 0.03).texture;
    p.dispose();
  }

  /* ---------- TAŞ (tek kare) ---------- */

  const tasSekli = (() => {
    const L = [{ g: kabart(yuvarlakKare(0.96, 0.96, 0.17), 0.86, 0.11), c: "#ffffff", p: [0, 0, -0.43] }];
    const govde = L[0].g.attributes.position.count;
    // ortadaki çini lalesi: dört taç yaprağı ve göbek
    const yaprak = new THREE.Shape();
    yaprak.moveTo(0, 0.05);
    yaprak.quadraticCurveTo(0.17, 0.13, 0, 0.29);
    yaprak.quadraticCurveTo(-0.17, 0.13, 0, 0.05);
    for (let i = 0; i < 4; i++) L.push({ g: new THREE.ShapeGeometry(yaprak, 5), c: "#ffffff", p: [0, 0, 0.436], r: [0, 0, i * PI / 2] });
    L.push({ g: new THREE.CircleGeometry(0.045, 8), c: "#ffffff", p: [0, 0, 0.436] });
    const g = birles(L), renk = g.attributes.color;
    // çiçek, taşın kendi renginin daha açığı olsun
    for (let i = 0; i < renk.count; i++) {
      const k = i < govde ? 0.9 : 1.9;
      renk.setXYZ(i, k, k, k);
    }
    return g;
  })();

  const TAS_SAYISI = 260;
  const taslar = new THREE.InstancedMesh(tasSekli, cini, TAS_SAYISI);
  taslar.castShadow = taslar.receiveShadow = true;
  taslar.frustumCulled = false;
  taslar.setColorAt(0, C("#fff"));

  /* Gölge taş: parçanın nereye düşeceğini gösteren ince çerçeve */

  const golgeSekli = (() => {
    const s = yuvarlakKare(0.92, 0.92, 0.16);
    s.holes.push(yuvarlakKare(0.74, 0.74, 0.1));
    return new THREE.ShapeGeometry(s, 5);
  })();
  const golgeMalzeme = new THREE.MeshBasicMaterial({ color: "#fff", transparent: true, opacity: 0.75, depthWrite: false });
  const golgeler = new THREE.InstancedMesh(golgeSekli, golgeMalzeme, 4);
  golgeler.frustumCulled = false;

  /* ---------- ÇİNİ TAHTA ---------- */

  const tahta = new THREE.Group();
  sahne.add(tahta);
  tahta.add(taslar, golgeler);

  {
    const KREM = "#f7f1e2", LAC = "#1d4fa8", ALTIN = "#f0b429";

    // arka pano
    const pano = new THREE.Mesh(kabart(yuvarlakKare(EN + 0.5, SATIR + 0.5, 0.3), 0.3, 0.05),
      new THREE.MeshStandardMaterial({ color: "#10325c", roughness: 0.6, envMapIntensity: 0.35 }));
    pano.position.set(0, SATIR / 2, -0.85);
    pano.receiveShadow = pano.castShadow = true;
    tahta.add(pano);

    // panodaki silik kareler
    const goz = new THREE.InstancedMesh(new THREE.ShapeGeometry(yuvarlakKare(0.9, 0.9, 0.14), 4),
      new THREE.MeshStandardMaterial({ color: "#17406f", roughness: 0.5, envMapIntensity: 0.35 }), EN * SATIR);
    for (let i = 0; i < EN * SATIR; i++) {
      goz.setMatrixAt(i, m4.makeTranslation(i % EN - EN / 2 + 0.5, Math.floor(i / EN) + 0.5, -0.53));
    }
    goz.receiveShadow = true;
    tahta.add(goz);

    // krem çerçeve, lacivert ve altın süsler
    const L = [];
    const x = EN / 2 + 0.34;
    for (const s of [-1, 1]) {
      L.push({ g: kabart(yuvarlakKare(0.6, SATIR + 0.5, 0.24), 1.3, 0.1), c: KREM, p: [s * x, SATIR / 2 - 0.05, -0.75] });
      for (let y = 1; y < SATIR; y += 2) {
        L.push({ g: new THREE.SphereGeometry(0.13, 10, 6), c: (y - 1) % 4 ? "#12a5a0" : LAC, p: [s * x, y, 0.55], s: [1, 1.5, 0.35] });
      }
      L.push({ g: sil(0.36, 0.3, 0.24, 16), c: LAC, p: [s * x, SATIR + 0.28, -0.1] });
      L.push({ g: top(0.29, 2), c: ALTIN, p: [s * x, SATIR + 0.62, -0.1] });
    }
    L.push({ g: kabart(yuvarlakKare(EN + 1.9, 0.72, 0.24), 1.6, 0.1), c: KREM, p: [0, -0.37, -0.9] });
    for (let i = -5; i <= 5; i++) {
      L.push({ g: new THREE.SphereGeometry(0.13, 10, 6), c: i % 2 ? "#e0563b" : LAC, p: [i, -0.37, 0.7], s: [1.4, 1, 0.35] });
    }
    const cerceve = new THREE.Mesh(birles(L), cini);
    cerceve.castShadow = cerceve.receiveShadow = true;
    tahta.add(cerceve);
  }

  /* Kare numarasını (sütun, satır) sahnedeki yere çevirir */

  const X = x => x - EN / 2 + 0.5;
  const Y = y => BOY - 1 - y + 0.5;

  /* ---------- ADA ---------- */

  const ZEMIN = -0.75;
  const adaMalzeme = canli();
  const ada = new THREE.Group();
  ada.position.y = ZEMIN;
  sahne.add(ada);

  {
    const W = 31, H = 13, alt = C("#a9713f");
    const koyu = n => "#" + alt.clone().multiplyScalar(n).getHexString();
    const kat = (k, y, h, c, yes) => ({ g: plaka(W * k, H * k, 3.4 * k, h), c, k: yes, p: [0, y, 0] });
    const L = [
      kat(1, 0, 1, "#d8b06a", "#72b44c"),
      kat(0.97, -0.9, 1.5, koyu(1)),
      kat(0.83, -2.2, 1.6, koyu(0.8)),
      kat(0.6, -3.6, 1.9, koyu(0.62)),
      kat(0.33, -5.2, 2.2, koyu(0.48)),
    ];
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4;
      L.push({ g: top(ras(0.7, 1.5), 0), c: koyu(ras(0.7, 1.05)), p: [Math.cos(a) * W * 0.42, ras(-2.6, -1.6), Math.sin(a) * H * 0.4], r: [ras(0, 3), ras(0, 3), 0] });
    }
    // çimen öbekleri
    for (let i = 0; i < 70; i++) {
      const x = ras(-14, 14), z = ras(-5.4, 5.6);
      if (Math.abs(x) < 6.6 && Math.abs(z) < 1.4) continue;
      for (let j = 0; j < 3; j++) L.push({ g: koni(0.07, ras(0.35, 0.65), 3), c: "#b59a55", k: j ? "#4fae4a" : "#8ad062", p: [x + ras(-0.18, 0.18), 0.2, z + ras(-0.18, 0.18)], r: [ras(-0.3, 0.3), ras(0, 3), ras(-0.3, 0.3)] });
    }
    const m = new THREE.Mesh(birles(L), adaMalzeme);
    m.castShadow = m.receiveShadow = true;
    ada.add(m);
  }

  /* ---------- ADANIN SÜSLERİ ---------- */

  const servi = (h, x = 0, z = 0) => [
    { g: sil(0.1, 0.14, 0.5, 5), c: "#6d4c33", p: [x, 0.2, z] },
    { g: koni(0.55, h * 0.75), c: "#8d8248", k: "#2f7d48", p: [x, 0.35 + h * 0.37, z] },
    { g: koni(0.4, h * 0.6), c: "#9c8f50", k: "#3b9155", p: [x, 0.35 + h * 0.68, z], r: [0, 0.4, 0] },
  ];

  const ev = (duvar, cati) => [
    { g: kutu(2, 1.5, 1.7), c: duvar, p: [0, 0.75, 0] },
    { g: new THREE.CylinderGeometry(0.001, 1.7, 1, 4, 1), c: cati, p: [0, 1.98, 0], r: [0, PI / 4, 0], s: [1, 1, 0.88] },
    { g: kutu(0.44, 0.85, 0.08), c: "#2f6d8f", p: [-0.42, 0.43, 0.87] },
    { g: kutu(0.42, 0.42, 0.08), c: "#54483f", k: "#ffcf5e", kp: 1.4, p: [0.45, 0.9, 0.87] },
    { g: kutu(0.3, 0.8, 0.3), c: duvar, p: [0.5, 2.1, -0.2] },
  ];

  const agac = (yaprak, meyve) => {
    const L = [{ g: sil(0.14, 0.24, 1.3, 6), c: "#7a5a40", p: [0, 0.65, 0] }];
    [[0, 2.2, 0, 0.85], [0.6, 1.8, 0.2, 0.62], [-0.6, 1.85, -0.1, 0.62], [0.05, 1.75, 0.55, 0.55]]
      .forEach(([x, y, z, r], i) => L.push({ g: top(r), c: "#a8814f", k: yaprak[i % 2], p: [x, y, z] }));
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, v = 0.1 + (i % 4) * 0.25;
      L.push({ g: top(0.13, 0), c: "#8a6a40", k: meyve, p: [Math.cos(a) * 1.0 * Math.cos(v), 1.95 + Math.sin(v) * 0.75, Math.abs(Math.sin(a)) * 0.95 * Math.cos(v)] });
    }
    return L;
  };

  const laleler = renkler => {
    const L = [];
    for (let i = 0; i < 9; i++) {
      const x = (i % 5 - 2) * 0.34 + (i > 4 ? 0.17 : 0), z = i > 4 ? 0.3 : -0.05, h = 0.55 + (i * 7 % 4) * 0.08;
      L.push(
        { g: sil(0.03, 0.04, h, 4), c: "#8f7a45", k: "#3b9a45", p: [x, h / 2, z] },
        { g: koni(0.06, 0.45, 4), c: "#8f7a45", k: "#4fb053", p: [x + 0.09, 0.2, z], r: [0, 0, -0.35] },
        { g: top(0.15), c: "#8a5d3c", k: renkler[i % 2], p: [x, h + 0.08, z], s: [1, 1.35, 1] });
    }
    return L;
  };

  const koyun = [
    { g: top(0.5), c: "#e6dcc6", k: "#fffdf6", p: [0, 0.68, 0], s: [1.25, 0.95, 0.95] },
    { g: top(0.25), c: "#4a3c36", p: [0.66, 0.85, 0.1], s: [1.1, 1, 0.8] },
    { g: top(0.2), c: "#e6dcc6", k: "#fffdf6", p: [0.56, 1.08, 0.08] },
    ...[[0.3, 0.22], [-0.3, 0.22], [0.3, -0.22], [-0.3, -0.22]].map(([x, z]) => ({ g: sil(0.06, 0.06, 0.4, 5), c: "#4a3c36", p: [x, 0.2, z] })),
  ];

  const cali = [
    { g: top(0.45), c: "#b09a5c", k: "#5fb257", p: [0, 0.28, 0] },
    { g: top(0.3), c: "#a38e54", k: "#7cc665", p: [0.45, 0.2, 0.15] },
    ...[[0.05, 0.72, 0.15], [-0.25, 0.5, 0.3], [0.5, 0.45, 0.35]].map((p, i) => ({ g: top(0.11, 0), c: "#a38e54", k: i % 2 ? "#ffffff" : "#ff86ad", p })),
  ];

  const kaya = [
    { g: top(0.6, 0), c: "#a59885", k: "#a9a79c", p: [0, 0.25, 0], s: [1.1, 0.85, 0.9], r: [0.3, 0.5, 0] },
    { g: top(0.32, 0), c: "#b7aa95", k: "#bcbab0", p: [0.6, 0.12, 0.35], r: [1, 0.5, 0] },
  ];

  const SUS = {
    servi: { ad: "servi", g: birles([...servi(3.1, -0.4), ...servi(2.3, 0.5, 0.25)]) },
    kiraz: { ad: "ağaç", g: birles(agac(["#f7a8c4", "#fbc3d6"], "#fff3f7")) },
    portakal: { ad: "ağaç", g: birles(agac(["#3fa34d", "#58b957"], "#ff8a1f")) },
    elma: { ad: "ağaç", g: birles(agac(["#6aa84f", "#7dbb58"], "#e23b3b")) },
    ev: { ad: "ev", g: birles(ev("#f6efe0", "#cf5b38")) },
    ev2: { ad: "ev", g: birles(ev("#ffe0b8", "#b8472f")) },
    koyun: { ad: "koyun", g: birles(koyun) },
    lale: { ad: "lale tarhı", g: birles(laleler(["#e8323c", "#ffc42e"])) },
    lale2: { ad: "lale tarhı", g: birles(laleler(["#c93a9b", "#ffffff"])) },
    cali: { ad: "çiçekli çalı", g: birles(cali) },
    kaya: { ad: "", g: birles(kaya) },
  };

  /* Baştan duranlar: [tür, x, z, boy, dönüş] */

  const DURAN = [
    ["kaya", -12.6, 3.6, 1, 0.4], ["kaya", 9.3, -3.6, 1.2, 2], ["ev", 10.4, -0.6, 1.1, -0.35],
    ["servi", 13, -2.6, 1, 0], ["cali", -7.2, 3, 0.9, 1],
  ];

  /* Her temizlenen satırda sıradaki süs yerden biter.
     Önde duranlar (z > 2) telefonda da görünür; o yüzden sıraya serpiştirildi. */

  const DIKIM = [
    ["lale", -3.4, 3.4, 1, 0], ["servi", -8.4, -2.4, 1.1, 0], ["koyun", 3, 3.6, 0.9, 0.3], ["portakal", 8.2, 2, 1, 0],
    ["cali", 0.2, 4, 0.9, 0], ["kiraz", -11.9, 0.9, 1.05, 0], ["lale2", 4.6, 2.6, 1, 0], ["servi", 7.8, -3.4, 1.3, 1],
    ["koyun", -1.6, 2.9, 0.8, 2.8], ["ev2", 12.6, 2.6, 1, -0.4], ["elma", -8, 1.4, 0.9, 1], ["cali", -5.1, 4.3, 0.8, 2],
    ["lale", 1.7, 3, 0.9, 0.2], ["servi", -13.4, -2.2, 1.2, 0.5], ["koyun", 10, 4.4, 1, 2.6], ["kiraz", 13.8, 0.4, 0.9, 2],
    ["cali", 5.3, 4.5, 0.8, 1], ["lale2", -9.7, 4.2, 1.1, 0], ["ev", -10.4, -3.8, 1, 0.3], ["portakal", 6.8, -4.6, 1.1, 1],
    ["koyun", -3.3, 4.8, 0.75, 0.2], ["lale", 7.6, 4.6, 1, 0], ["elma", -6.9, -4.4, 1.2, 0], ["servi", 11.4, -4.6, 1.2, 2],
    ["cali", 2.9, 5.1, 0.7, 0], ["koyun", -12, 2.9, 0.9, 0.6], ["kiraz", 9.9, -4.9, 1.2, 1], ["lale2", -0.9, 5, 0.9, 0],
  ];

  let susler = [];

  function susKoy([tur, x, z, boy, don], aninda) {
    const m = canli(), o = new THREE.Mesh(SUS[tur].g, m);
    o.position.set(x, 0, z);
    o.rotation.y = don;
    o.scale.setScalar(0.001);
    o.castShadow = o.receiveShadow = true;
    ada.add(o);
    susler.push({ o, m, tur, boy, t: aninda ? 1 : 0, faz: x * 2, zip: 0 });
  }

  /* Yel değirmeni: adanın simgesi, seviye arttıkça hızlanır */

  const kanat = new THREE.Group();
  {
    const g = new THREE.Group();
    const govde = new THREE.Mesh(birles([
      { g: sil(0.95, 1.3, 3.6, 12), c: "#f7f1e2", p: [0, 1.8, 0] },
      { g: sil(1.02, 1.02, 0.22, 12), c: "#1d4fa8", p: [0, 3.6, 0] },
      { g: koni(1.2, 1.4, 12), c: "#cf5b38", p: [0, 4.4, 0] },
      { g: kutu(0.6, 1.1, 0.15), c: "#2f6d8f", p: [0, 0.55, 1.2], r: [-0.08, 0, 0] },
      { g: kutu(0.42, 0.5, 0.15), c: "#54483f", k: "#ffcf5e", kp: 1.4, p: [0, 2.2, 1.12], r: [-0.08, 0, 0] },
    ]), adaMalzeme);
    const L = [{ g: top(0.22), c: "#f0b429" }];
    for (let i = 0; i < 4; i++) {
      const a = i * PI / 2;
      L.push({ g: kutu(0.1, 2.3, 0.08), c: "#7a5a40", p: [-Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0], r: [0, 0, a] });
      L.push({ g: kutu(0.55, 1.6, 0.05), c: "#fffaf0", p: [-Math.sin(a) * 1.4 + Math.cos(a) * 0.3, Math.cos(a) * 1.4 + Math.sin(a) * 0.3, 0.03], r: [0, 0, a] });
    }
    kanat.add(new THREE.Mesh(birles(L), adaMalzeme));
    kanat.position.set(0, 3.5, 1.35);
    g.add(govde, kanat);
    g.traverse(o => { o.castShadow = o.receiveShadow = true; });
    g.position.set(-10.2, 0, -1.6);
    g.rotation.y = 0.3;
    g.scale.setScalar(1.2);
    ada.add(g);
  }

  /* ---------- GÖKYÜZÜ: bulutlar ve balonlar ---------- */

  const bulutlar = [], balonlar = [];
  const bulutMalzeme = new THREE.MeshStandardMaterial({ color: "#fff", emissive: "#8fb4d0", emissiveIntensity: 0.14, roughness: 1, flatShading: true });

  for (let i = 0; i < 9; i++) {
    const g = birles([0, 1, 2, 3, 4].map(k => ({ g: top(1.6 + (k * 7 + i) % 5 * 0.4, 2), c: "#fff", p: [k * 1.9 - 3.8, Math.sin(k * 2 + i) * 0.4, Math.cos(k * 3 + i)], s: [1, 0.7, 0.9] })));
    const o = new THREE.Mesh(g, bulutMalzeme);
    o.position.set(ras(-45, 45), i < 5 ? ras(-11, -7) : ras(6, 24), i < 5 ? ras(-14, 4) : ras(-45, -26));
    o.scale.setScalar(ras(0.7, 1.3));
    sahne.add(o);
    bulutlar.push({ o, hiz: ras(0.3, 0.9) });
  }

  [["#e0563b", "#fff3d6", -15, 13, -12], ["#1f8fc9", "#ffd23f", 16, 16, -16], ["#7d5ac0", "#ffc7a8", 25, 7, -24], ["#12a5a0", "#fff3d6", -27, 19, -28]].forEach(([a, b, x, y, z]) => {
    const g = new THREE.SphereGeometry(1.7, 24, 12).toNonIndexed(), p = g.attributes.position, renk = [];
    for (let i = 0; i < p.count; i++) {
      const j = i - i % 3, aci = Math.atan2((p.getZ(j) + p.getZ(j + 1) + p.getZ(j + 2)), (p.getX(j) + p.getX(j + 1) + p.getX(j + 2)));
      const c = C(Math.floor((aci / PI + 1) * 6) % 2 ? a : b);
      renk.push(c.r, c.g, c.b);
    }
    for (let i = 0; i < p.count; i++) { const yy = p.getY(i); if (yy < 0) { const k = 1 - 0.3 * Math.pow(-yy / 1.7, 1.5); p.setXYZ(i, p.getX(i) * k, yy * 1.25, p.getZ(i) * k); } }
    g.computeVertexNormals();
    g.setAttribute("color", new THREE.Float32BufferAttribute(renk, 3));
    const o = new THREE.Group();
    const sepet = new THREE.Mesh(birles([{ g: kutu(0.6, 0.45, 0.6), c: "#8a5d3c", p: [0, -3.1, 0] }, ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([s, t]) => ({ g: sil(0.025, 0.025, 1, 3), c: "#7a5a40", p: [s * 0.28, -2.5, t * 0.28] }))]), cini);
    o.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, envMapIntensity: 0.5 })), sepet);
    o.position.set(x, y, z);
    sahne.add(o);
    balonlar.push({ o, x, y, faz: x });
  });

  /* ---------- PARÇACIKLAR ---------- */

  const PN = 600;
  const parcaciklar = Array.from({ length: PN }, () => ({ omur: 0 }));
  const pg = new THREE.BufferGeometry();
  for (const [ad, n] of [["position", 3], ["rk", 4], ["by", 1]]) pg.setAttribute(ad, new THREE.BufferAttribute(new Float32Array(PN * n), n));
  const pOlcek = { value: 1 };
  const pMesh = new THREE.Points(pg, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ol: pOlcek },
    vertexShader: "attribute vec4 rk; attribute float by; uniform float ol; varying vec4 c; void main(){ c=rk; vec4 q=modelViewMatrix*vec4(position,1.); gl_PointSize=by*ol/-q.z; gl_Position=projectionMatrix*q; }",
    fragmentShader: "varying vec4 c; void main(){ float a=smoothstep(.5,.38,length(gl_PointCoord-.5))*c.a; if(a<.01) discard; gl_FragColor=vec4(c.rgb,a);\n#include <encodings_fragment>\n}",
  }));
  pMesh.frustumCulled = false;
  pMesh.renderOrder = 5;
  sahne.add(pMesh);
  let pSira = 0;

  function sac(x, y, z, vx, vy, vz, omur, boy, renk, g = -16) {
    Object.assign(parcaciklar[pSira = (pSira + 1) % PN], { x, y, z, vx, vy, vz, omur, tam: omur, boy, renk, g });
  }

  function parcacikAdim(dt) {
    const p = pg.attributes.position.array, c = pg.attributes.rk.array, b = pg.attributes.by.array;
    parcaciklar.forEach((o, i) => {
      if (o.omur <= 0) { b[i] = 0; c[i * 4 + 3] = 0; return; }
      o.omur -= dt;
      o.vy += o.g * dt;
      o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt;
      const k = kis(o.omur / o.tam);
      p[i * 3] = o.x; p[i * 3 + 1] = o.y; p[i * 3 + 2] = o.z;
      c[i * 4] = o.renk.r; c[i * 4 + 1] = o.renk.g; c[i * 4 + 2] = o.renk.b;
      c[i * 4 + 3] = Math.min(1, k * 2.5);
      b[i] = o.boy;
    });
    for (const ad of ["position", "rk", "by"]) pg.attributes[ad].needsUpdate = true;
  }

  /* Hızlı bırakışta parçanın arkasında kalan ışık izi */

  const izler = Array.from({ length: 8 }, () => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1).translate(0, 0.5, 0), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { a: { value: 0 }, r: { value: C("#fff") } },
      vertexShader: "varying float v; void main(){ v=uv.y; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: "uniform float a; uniform vec3 r; varying float v; void main(){ gl_FragColor=vec4(mix(r,vec3(1.),.45),a*(1.-v)*.7);\n#include <encodings_fragment>\n}",
    }));
    m.visible = false;
    tahta.add(m);
    return m;
  });

  /* ---------- YERLEŞİM: ekran boyuna göre kamera ---------- */

  let uzak = 60, genislik = 1, yukseklik = 1, kalite = Math.min(devicePixelRatio || 1, 2);
  let fareX = 0, fareY = 0, salX = 0, salY = 0, birim = 30;

  /* Boşluklar piksel: tahta bu alanın içine sığdırılır */

  function boyut(ust, alt, yan) {
    genislik = innerWidth;
    yukseklik = innerHeight;
    cizer.setPixelRatio(kalite);
    cizer.setSize(genislik, yukseklik, false);
    const alanH = yukseklik - ust - alt, alanW = genislik - yan * 2;
    birim = Math.min(alanH / (SATIR + 1.9), alanW / (EN + 1.5));
    uzak = yukseklik / birim / 2 / Math.tan(kamera.fov * PI / 360) + 0.6;
    kamera.aspect = genislik / yukseklik;
    // görüntüyü, tahtanın ortası boş alanın ortasına gelecek kadar kaydır
    const orta = ust + alanH / 2;
    kamera.setViewOffset(genislik, yukseklik, 0, yukseklik / 2 - orta, genislik, yukseklik);
    pOlcek.value = yukseklik * kalite / (2 * Math.tan(kamera.fov * PI / 360));
    return birim;
  }

  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    fareX = e.clientX / innerWidth * 2 - 1;
    fareY = e.clientY / innerHeight * 2 - 1;
  });

  /* ---------- PARÇA RESİMLERİ (Sakla ve Sıradaki kutuları için) ---------- */

  const RESIM = {};

  function resimleriCek() {
    const s = new THREE.Scene(), k = new THREE.PerspectiveCamera(20, 4 / 3, 1, 50);
    s.environment = sahne.environment;
    const isik = new THREE.DirectionalLight("#fff6e0", 1.3);
    isik.position.set(-3, 5, 8);
    s.add(isik, new THREE.HemisphereLight("#fff", "#c9b08a", 0.5));
    cizer.setPixelRatio(1);
    cizer.setSize(240, 180, false);
    for (const tip of Mantik.TIPLER) {
      const L = Mantik.kareler(tip, 0), xs = L.map(a => a[0]), ys = L.map(a => a[1]);
      const ox = (Math.min(...xs) + Math.max(...xs)) / 2, oy = (Math.min(...ys) + Math.max(...ys)) / 2;
      const m = new THREE.InstancedMesh(tasSekli, cini, 4);
      L.forEach(([x, y], i) => { m.setMatrixAt(i, m4.makeTranslation(x - ox, oy - y, 0)); m.setColorAt(i, RENK3[tip]); });
      s.add(m);
      k.position.set(1.6, 2, 10.6);
      k.lookAt(0, 0, 0);
      cizer.render(s, k);
      RESIM[tip] = tuval.toDataURL();
      s.remove(m);
      m.dispose();
    }
  }

  resimleriCek();

  /* ---------- OLAYLAR (oyun.js çağırır) ---------- */

  let t = 0, tahtaY = 0, tahtaHiz = 0, tahtaDon = 0, tahtaDonHiz = 0, yesil = 0, yesilHedef = 0, dikilen = 0, degirmenHizi = 0.5;
  let parca = null, gx = 0, gy = 0, gAci = 0, temiz = null, sonme = 0, dunya = DUNYA[0];
  const hedefRenk = { gun: C(dunya.gun), h0: C(dunya.h[0]), h1: C(dunya.h[1]) };

  function dunyaSec(seviye) {
    dunya = DUNYA[(seviye - 1) % DUNYA.length];
    hedefRenk.gun.set(dunya.gun);
    hedefRenk.h0.set(dunya.h[0]);
    hedefRenk.h1.set(dunya.h[1]);
    const stil = document.body.style;
    stil.setProperty("--g1", dunya.gok[0]);
    stil.setProperty("--g2", dunya.gok[1]);
    stil.setProperty("--yz", dunya.yazi);
    document.body.classList.toggle("gece", !!dunya.gece);
    return dunya.ad;
  }

  function bastan() {
    susler.forEach(s => { ada.remove(s.o); s.m.dispose(); });
    susler = [];
    DURAN.forEach(d => susKoy(d, true));
    dikilen = yesilHedef = sonme = 0;
    degirmenHizi = 0.5;
    parca = temiz = null;
    dunyaSec(1);
  }

  function dogdu(p) {
    parca = p;
    gx = p.x; gy = p.y - 0.6; gAci = 0;
  }

  const dondu = yon => { gAci += yon * PI / 2; };

  function birakildi(p, ilk, son) {
    const renk = RENK3[p.tip], ust = {};
    for (const [x, y] of Mantik.kareler(p.tip, p.yon)) ust[p.x + x] = Math.min(ust[p.x + x] ?? 99, y);
    if (son - ilk > 1) {
      let i = 0;
      for (const [x, y] of Object.entries(ust)) {
        const m = izler[i++];
        m.position.set(X(+x), Y(son + y), 0.1);
        m.scale.y = son - ilk;
        m.material.uniforms.a.value = 1;
        m.material.uniforms.r.value.copy(renk);
        m.visible = true;
      }
    }
    gy = son;
    if (!sakin) tahtaHiz -= 3 + (son - ilk) * 0.22;
  }

  const TOZ = C("#fff6de");

  function kondu(konan, sert) {
    konan.forEach(({ x, y, kare }) => { kare.gy = y; kare.v = 0; kare.ez = 1; });
    const altlar = konan.filter(a => !konan.some(b => b.x === a.x && b.y === a.y + 1));
    if (sert) altlar.forEach(({ x, y }) => {
      for (let i = 0; i < 5; i++) sac(X(x) + ras(-0.45, 0.45), Y(y) - 0.45, 0.6, ras(-3, 3), ras(0.5, 3), ras(0.5, 3), ras(0.25, 0.5), ras(0.1, 0.22), TOZ, -6);
    });
    if (!sakin) tahtaDonHiz += (konan[0].x - EN / 2 + 0.5) * -0.012 * (sert ? 1 : 0.4);
    parca = null;
  }

  function satir(dolu, adet) {
    temiz = { dolu, t: 0, patladi: new Set() };
    if (!sakin) tahtaHiz -= adet * 1.2;
    for (let i = 0; i < adet && dikilen < DIKIM.length; i++) susKoy(DIKIM[dikilen++]);
    yesilHedef = kis(yesilHedef + adet / 16);
    susler.forEach(s => { s.zip = 1; });
  }

  const KONFETI = ["#ff9fc0", "#ffd23f", "#ffffff", "#ff7a5c", "#9be7ff"].map(C);

  function seviye(n) {
    degirmenHizi = 0.5 + n * 0.25;
    for (let i = 0; i < 90; i++) {
      const s = i % 2 ? 1 : -1;
      sac(s * (EN / 2 + 0.6), ras(0, 8), 1, -s * ras(1, 8), ras(9, 20), ras(0, 5), ras(1.2, 2.4), ras(0.18, 0.34), sec(KONFETI), -13);
    }
    return dunyaSec(n);
  }

  function coktu() { temiz = null; }

  function bitti() { sonme = 0.0001; parca = null; }

  /* ---------- HER KARE ---------- */

  const kukla = new THREE.Object3D(), renk = C("#fff"), BEYAZ = C("#ffffff"), KUL = C("#8b98a6");

  /* Yerden fırlayıp hafifçe geri esneyen büyüme eğrisi */

  const zipla = u => u <= 0 ? 0.001 : u >= 1 ? 1 : 1 + 2.4 * Math.pow(u - 1, 3) + 1.4 * Math.pow(u - 1, 2);

  function ciz(dt, oyun, golgeGoster) {

    t += dt;
    let n = 0;

    const koy = (x, y, z, aci, ox, oy, r) => {
      if (n >= TAS_SAYISI) return;
      kukla.position.set(x, y, z);
      kukla.rotation.set(0, 0, aci);
      kukla.scale.set(ox, oy, ox);
      kukla.updateMatrix();
      taslar.setMatrixAt(n, kukla.matrix);
      taslar.setColorAt(n++, r);
    };

    /* YERLEŞMİŞ TAŞLAR */

    if (temiz) temiz.t += dt;
    if (sonme) sonme += dt;

    oyun?.tahta.forEach((sira, y) => sira.forEach((kare, x) => {

      if (!kare) return;

      // üstü boşalan taş aşağı düşer
      if (kare.gy === undefined) kare.gy = y;
      if (kare.gy < y) {
        kare.v = (kare.v || 0) + 90 * dt;
        kare.gy += kare.v * dt;
        if (kare.gy >= y) { kare.gy = y; kare.v = 0; kare.ez = 0.8; }
      }

      kare.ez = Math.max(0, (kare.ez || 0) - dt * 5);
      const ez = Math.sin(kare.ez * PI) * 0.14;
      renk.copy(RENK3[kare.tip]);
      let boy = 1, aci = 0;

      if (temiz?.dolu.includes(y)) {
        // ortadan kenarlara doğru sırayla patlat
        const u = (temiz.t - Math.abs(X(x)) * 0.032) / 0.2;
        renk.lerp(BEYAZ, kis(temiz.t * 14) * 0.75);
        if (u > 0) {
          boy = Math.max(0, 1 + 0.25 * Math.sin(kis(u * 2) * PI) - u);
          aci = u * 0.9;
          const ad = y * 100 + x;
          if (!temiz.patladi.has(ad)) {
            temiz.patladi.add(ad);
            for (let i = 0; i < 6; i++) sac(X(x), Y(y), 0.5, ras(-5, 5), ras(-1, 8), ras(1, 7), ras(0.5, 1), ras(0.14, 0.32), i % 3 ? RENK3[kare.tip] : BEYAZ);
          }
        }
        if (boy <= 0.02) return;
      }

      // oyun bitince taşlar alttan yukarı doğru matlaşır
      if (sonme) renk.lerp(KUL, kis((sonme - (BOY - y) * 0.045) * 4) * 0.8);

      koy(X(x), Y(kare.gy) - ez * 0.5, 0, aci, boy * (1 + ez * 0.5), boy * (1 - ez), renk);

    }));

    /* OYNATILAN PARÇA */

    golgeler.count = 0;

    if (parca && oyun?.parca === parca) {

      gx = yak(gx, parca.x, 32, dt);
      gy = yak(gy, parca.y, 26, dt);
      gAci = yak(gAci, 0, 24, dt);

      const m = (parca.n - 1) / 2, L = Mantik.kareler(parca.tip, parca.yon);
      const cs = Math.cos(gAci), sn = Math.sin(gAci);
      renk.copy(RENK3[parca.tip]);

      for (const [x, y] of L) {
        const a = x - m, b = m - y;
        koy(X(gx + m) + a * cs - b * sn, Y(gy + m) + a * sn + b * cs, 0.04, gAci, 1, 1, renk);
      }

      if (golgeGoster) {
        const y0 = oyun.golgeY();
        if (y0 > parca.y) {
          golgeler.count = 4;
          golgeMalzeme.color.copy(RENK3[parca.tip]).lerp(BEYAZ, 0.35);
          L.forEach(([x, y], i) => golgeler.setMatrixAt(i, m4.makeTranslation(X(parca.x + x), Y(y0 + y), -0.45)));
          golgeler.instanceMatrix.needsUpdate = true;
        }
      }

    }

    taslar.count = n;
    taslar.instanceMatrix.needsUpdate = true;
    taslar.instanceColor.needsUpdate = true;

    izler.forEach(m => {
      if (!m.visible) return;
      const a = m.material.uniforms.a;
      a.value -= dt * 3.6;
      if (a.value <= 0) m.visible = false;
    });

    /* TAHTA YAYI: sert bırakınca hafifçe çöker, geri zıplar */

    const adim = Math.min(dt, 1 / 40);
    tahtaHiz += (-tahtaY * 420 - tahtaHiz * 20) * adim;
    tahtaY += tahtaHiz * adim;
    tahtaDonHiz += (-tahtaDon * 300 - tahtaDonHiz * 14) * adim;
    tahtaDon += tahtaDonHiz * adim;
    tahta.position.y = tahtaY;
    tahta.rotation.z = tahtaDon;

    /* ADA */

    yesil = yak(yesil, yesilHedef, 1.6, dt);
    adaMalzeme.yas.value = yesil;
    kanat.rotation.z -= degirmenHizi * dt;

    susler.forEach(s => {
      s.t = Math.min(1, s.t + dt * 1.8);
      s.zip = Math.max(0, s.zip - dt * 1.7);
      const u = zipla(s.t) * s.boy, z = sakin ? 0 : Math.sin(s.zip * PI * 3) * s.zip * 0.13;
      s.o.scale.set(u * (1 - z * 0.6), u * (1 + z), u * (1 - z * 0.6));
      s.o.position.y = s.tur === "koyun" ? Math.max(0, Math.sin(s.zip * PI * 2)) * 0.7 : 0;
      s.o.rotation.z = sakin ? 0 : Math.sin(t * 1.3 + s.faz) * 0.018;
      const suslu = DURAN.length > susler.indexOf(s) ? yesil : kis(s.t * 1.6 - 0.3);
      s.m.yas.value = yak(s.m.yas.value, suslu, 4, dt);
    });

    bulutlar.forEach(b => { b.o.position.x += b.hiz * dt; if (b.o.position.x > 50) b.o.position.x = -50; });
    balonlar.forEach(b => {
      b.o.position.y = b.y + Math.sin(t * 0.4 + b.faz) * 0.8;
      b.o.position.x = b.x + Math.sin(t * 0.13 + b.faz) * 2;
    });

    /* IŞIK: yeni dünyanın rengine yavaşça geç */

    gunes.color.lerp(hedefRenk.gun, 1 - Math.exp(-2 * dt));
    gok.color.lerp(hedefRenk.h0, 1 - Math.exp(-2 * dt));
    gok.groundColor.lerp(hedefRenk.h1, 1 - Math.exp(-2 * dt));
    gunes.intensity = yak(gunes.intensity, dunya.gg, 2, dt);
    bulutMalzeme.color.lerp(renk.set(dunya.gece ? "#5b70a8" : "#ffffff"), 1 - Math.exp(-2 * dt));

    parcacikAdim(dt);

    /* KAMERA: fareyle çok hafif döner */

    salX = yak(salX, sakin ? 0 : fareX, 3, dt);
    salY = yak(salY, sakin ? 0 : fareY, 3, dt);
    const a = salX * 0.05, e = 0.13 + salY * 0.025, orta = SATIR / 2 + 0.1;
    kamera.position.set(Math.sin(a) * Math.cos(e) * uzak, orta + Math.sin(e) * uzak, Math.cos(a) * Math.cos(e) * uzak);
    kamera.lookAt(0, orta, 0);
    cizer.render(sahne, kamera);

  }

  /* Cihaz zorlanıyorsa görüntü çözünürlüğünü bir kademe düşür */

  function hafiflet() {
    if (kalite <= 1) return false;
    kalite = Math.max(1, kalite - 0.5);
    return true;
  }

  /* Oyun sonu özeti: adada neler bitti? */

  function adaOzeti() {
    const say = {};
    susler.slice(DURAN.length).forEach(s => { const ad = SUS[s.tur].ad; say[ad] = (say[ad] || 0) + 1; });
    return say;
  }

  bastan();

  return { RESIM, boyut, ciz, bastan, dogdu, dondu, birakildi, kondu, satir, seviye, coktu, bitti, hafiflet, adaOzeti };

})();
