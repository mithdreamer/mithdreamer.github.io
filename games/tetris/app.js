/* Tanıtım sayfası: oyunun kaydettiği rekoru gösterir.
   Oyunun kendisi /games/tetris/oyun/ klasöründe. */

const rekorYazisi = document.getElementById("rekor");

try {

  const kayit = JSON.parse(localStorage.getItem("tetris") || "{}");

  if (kayit.rekor > 0) {

    rekorYazisi.textContent = `Rekorun ${kayit.rekor.toLocaleString("tr-TR")}`;

    rekorYazisi.hidden = false;

  }

} catch {

  // kayıt okunamazsa rekor satırı gizli kalır

}
