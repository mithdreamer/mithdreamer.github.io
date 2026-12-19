// İTHALAT VERGİ HESAPLAYICI
// Formdaki değerleri okur, CIF kıymetini ve yaklaşık vergileri hesaplar,
// sonucu tabloya yazar.

// 1) HTML'deki elemanları bul ve değişkenlere kaydet
const form = document.getElementById("vergi-formu");
const sonucAlani = document.getElementById("sonuc");

// 2) Sayıyı Türk lirası biçiminde yazmak için yardımcı fonksiyon
//    Örnek: 12345.6 → "₺12.345,60"
function tlYaz(sayi) {
  return sayi.toLocaleString("tr-TR", {
    style: "currency",
    currency: "TRY"
  });
}

// 3) Bir input'un değerini sayı olarak oku (boşsa 0 kabul et)
function sayiOku(id) {
  const deger = document.getElementById(id).value;
  return Number(deger) || 0;
}

// 4) Hesaplamayı yapan ana fonksiyon
function hesapla(olay) {

  // Form gönderilince sayfa yenilenmesin
  olay.preventDefault();

  const fob = sayiOku("fob");
  const navlun = sayiOku("navlun");
  const sigorta = sayiOku("sigorta");
  const kur = sayiOku("kur");
  const gvOrani = sayiOku("gv-orani");
  const kdvOrani = sayiOku("kdv-orani");

  // CIF = FOB + Navlun + Sigorta (döviz cinsinden)
  const cifDoviz = fob + navlun + sigorta;

  // Gümrük kıymeti TL'ye çevrilir
  const kiymet = cifDoviz * kur;

  // Gümrük Vergisi = Kıymet × GV oranı
  const gumrukVergisi = kiymet * gvOrani / 100;

  // KDV matrahı = Kıymet + Gümrük Vergisi
  const kdvMatrahi = kiymet + gumrukVergisi;
  const kdv = kdvMatrahi * kdvOrani / 100;

  const toplamVergi = gumrukVergisi + kdv;

  // Kontrol için sonuçları Console'a da yazdır (DevTools > Console)
  console.log({ cifDoviz, kiymet, gumrukVergisi, kdvMatrahi, kdv, toplamVergi });

  // 5) Sonuçları sayfaya yaz
  document.getElementById("sonuc-cif").textContent = cifDoviz.toFixed(2);
  document.getElementById("sonuc-kiymet").textContent = tlYaz(kiymet);
  document.getElementById("sonuc-gv").textContent = tlYaz(gumrukVergisi);
  document.getElementById("sonuc-matrah").textContent = tlYaz(kdvMatrahi);
  document.getElementById("sonuc-kdv").textContent = tlYaz(kdv);
  document.getElementById("sonuc-toplam").textContent = tlYaz(toplamVergi);

  // Gizli olan sonuç alanını göster
  sonucAlani.classList.remove("hidden");
}

// 6) Form gönderildiğinde (Hesapla butonu) hesapla fonksiyonunu çalıştır
form.addEventListener("submit", hesapla);

// 7) Temizle butonuna basılınca sonuç alanını tekrar gizle
form.addEventListener("reset", () => {
  sonucAlani.classList.add("hidden");
});
