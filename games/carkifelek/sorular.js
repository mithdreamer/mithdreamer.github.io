/* ==========================================================
   SORULAR
   Yeni soru eklemek için ilgili konunun listesine bir satır ekle:

   [zorluk, "Soru?", ["DOĞRU cevap", "yanlış", "yanlış", "yanlış"], "Cevaptan sonra çıkan kısa bilgi"]

   zorluk: 1 = kolay (100-200 puan), 2 = orta (300-400), 3 = zor (500-1000)
   Doğru cevap HER ZAMAN ilk sıraya yazılır; oyun şıkları kendisi karıştırır.
========================================================== */

const SORULAR = {

  "Coğrafya": [
    [1, "Türkiye'nin en büyük gölü hangisidir?", ["Van Gölü", "Tuz Gölü", "Beyşehir Gölü", "İznik Gölü"], "Van Gölü sodalıdır; suyu tuzlu ve sabunsudur."],
    [1, "Dünyanın en büyük okyanusu hangisidir?", ["Büyük Okyanus", "Atlas Okyanusu", "Hint Okyanusu", "Arktik Okyanusu"], "Büyük Okyanus, bütün karaların toplamından daha geniştir."],
    [1, "Peribacalarıyla ünlü Göreme hangi ildedir?", ["Nevşehir", "Konya", "Sivas", "Afyonkarahisar"], "Peribacaları, volkanik tüfün yağmur ve rüzgârla aşınmasıyla oluştu."],
    [1, "Pamukkale travertenleri hangi ildedir?", ["Denizli", "Aydın", "Muğla", "Burdur"], "Beyaz basamakları, sıcak suyun bıraktığı kireç oluşturur."],
    [1, "Eyfel Kulesi hangi şehirdedir?", ["Paris", "Londra", "Roma", "Brüksel"], "Kule 1889'daki dünya fuarı için yapıldı."],
    [2, "Kaynağı da ağzı da Türkiye'de olan en uzun akarsu hangisidir?", ["Kızılırmak", "Sakarya", "Yeşilırmak", "Büyük Menderes"], "Kızılırmak Sivas'ta doğar, Samsun'da Karadeniz'e dökülür."],
    [2, "Avustralya'nın başkenti neresidir?", ["Canberra", "Sidney", "Melbourne", "Perth"], "Sidney ile Melbourne anlaşamayınca arada yeni bir başkent kuruldu."],
    [2, "Yüzölçümü en büyük ülke hangisidir?", ["Rusya", "Kanada", "Çin", "Brezilya"], "Rusya 11 ayrı saat dilimine yayılır."],
    [2, "Sümela Manastırı hangi ildedir?", ["Trabzon", "Rize", "Artvin", "Giresun"], "Manastır, Maçka'da sarp bir kayalığın yüzüne kuruludur."],
    [2, "Kanada'nın başkenti neresidir?", ["Ottawa", "Toronto", "Montreal", "Vancouver"], "En kalabalık şehir Toronto, ama başkent Ottawa."],
    [3, "Kilimanjaro Dağı hangi ülkededir?", ["Tanzanya", "Kenya", "Etiyopya", "Uganda"], "5.895 metreyle Afrika'nın en yüksek dağıdır."],
    [3, "Hangisinin denize kıyısı yoktur?", ["Bolivya", "Peru", "Şili", "Ekvador"], "Bolivya kıyısını 19. yüzyılda Şili'yle yaptığı savaşta kaybetti."],
    [3, "Türkiye'nin yüzölçümü en küçük ili hangisidir?", ["Yalova", "Kilis", "Düzce", "Bartın"], "Yalova 1995'te İstanbul'dan ayrılıp il oldu."],
    [3, "Dünyanın en derin gölü hangisidir?", ["Baykal Gölü", "Hazar Denizi", "Tanganika Gölü", "Victoria Gölü"], "Sibirya'daki Baykal 1.600 metreden derindir."],
    [3, "Kazakistan'ın başkenti neresidir?", ["Astana", "Almatı", "Bişkek", "Taşkent"], "Şehrin adı 2019-2022 arasında Nur-Sultan'dı."],
  ],

  "Tarih": [
    [1, "Türkiye Cumhuriyeti hangi yıl ilan edildi?", ["1923", "1919", "1920", "1938"], "Cumhuriyet 29 Ekim 1923'te ilan edildi."],
    [1, "İstanbul'u fetheden Osmanlı padişahı kimdir?", ["Fatih Sultan Mehmet", "Yavuz Sultan Selim", "Kanuni Sultan Süleyman", "Yıldırım Bayezid"], "Şehri 1453'te aldığında 21 yaşındaydı."],
    [1, "Atatürk hangi şehirde doğdu?", ["Selanik", "Ankara", "İstanbul", "Manastır"], "Doğduğu pembe ev bugün müzedir."],
    [1, "Büyük Millet Meclisi hangi yıl açıldı?", ["1920", "1918", "1922", "1923"], "Meclis 23 Nisan 1920'de Ankara'da açıldı."],
    [1, "Gize piramitleri hangi ülkededir?", ["Mısır", "Meksika", "Irak", "Peru"], "En büyüğü firavun Keops için yapıldı."],
    [2, "Malazgirt Savaşı'nda Selçuklu ordusunun başında kim vardı?", ["Alparslan", "Tuğrul Bey", "Melikşah", "Kılıç Arslan"], "Savaş 26 Ağustos 1071'de yapıldı."],
    [2, "Kurtuluş Savaşı'nın ardından imzalanan barış antlaşması hangisidir?", ["Lozan", "Sevr", "Mondros", "Mudanya"], "Lozan Antlaşması 24 Temmuz 1923'te imzalandı."],
    [2, "Çorum'daki Hattuşa hangi uygarlığın başkentiydi?", ["Hititler", "Frigler", "Urartular", "Lidyalılar"], "Hattuşa, UNESCO Dünya Mirası listesindedir."],
    [2, "Berlin Duvarı hangi yıl yıkıldı?", ["1989", "1979", "1985", "1995"], "Duvar 28 yıl boyunca şehri ikiye bölmüştü."],
    [2, "Soyadı Kanunu hangi yıl çıktı?", ["1934", "1924", "1928", "1945"], "Mustafa Kemal'e Atatürk soyadı aynı yıl verildi."],
    [3, "Kadeş Antlaşması kimler arasında yapıldı?", ["Hititler ve Mısırlılar", "Lidyalılar ve Persler", "Yunanlar ve Persler", "Asurlular ve Babilliler"], "Bilinen en eski yazılı barış antlaşmalarından biridir."],
    [3, "Osmanlı'da Türkçe kitap basan ilk matbaayı kim yönetti?", ["İbrahim Müteferrika", "Kâtip Çelebi", "Evliya Çelebi", "Ziya Paşa"], "İlk kitap olan Vankulu Lugatı 1729'da basıldı."],
    [3, "Magna Carta 1215'te hangi ülkede kabul edildi?", ["İngiltere", "Fransa", "İtalya", "İspanya"], "Belge, kralın da kurallara uyması gerektiğini söylüyordu."],
    [3, "İlk madenî parayı bastığı kabul edilen Anadolu uygarlığı hangisidir?", ["Lidyalılar", "Hititler", "Frigler", "Urartular"], "Paralar, altın ve gümüş karışımı elektrumdan yapılıyordu."],
    [3, "Fransız Devrimi hangi yıl başladı?", ["1789", "1689", "1815", "1848"], "Bastille Hapishanesi 14 Temmuz 1789'da basıldı."],
  ],

  "Bilim": [
    [1, "Su hangi iki elementten oluşur?", ["Hidrojen ve oksijen", "Oksijen ve karbon", "Hidrojen ve azot", "Karbon ve helyum"], "Formülü H₂O: iki hidrojen, bir oksijen."],
    [1, "Güneş'e en yakın gezegen hangisidir?", ["Merkür", "Venüs", "Mars", "Dünya"], "Merkür'de bir yıl yalnızca 88 gün sürer."],
    [1, "Kızıl Gezegen diye anılan gezegen hangisidir?", ["Mars", "Jüpiter", "Satürn", "Venüs"], "Rengi, toprağındaki demir oksitten, yani pastan gelir."],
    [1, "Su, deniz seviyesinde kaç derecede kaynar?", ["100 °C", "80 °C", "90 °C", "120 °C"], "Yükseğe çıktıkça su daha düşük sıcaklıkta kaynar."],
    [1, "Bir üçgenin iç açıları toplamı kaç derecedir?", ["180", "90", "270", "360"], "Dörtgende bu toplam 360 derecedir."],
    [2, "Altının kimyasal simgesi nedir?", ["Au", "Ag", "Al", "At"], "Latince altın anlamına gelen aurum sözcüğünden gelir."],
    [2, "Güneş Sistemi'nin en büyük gezegeni hangisidir?", ["Jüpiter", "Satürn", "Neptün", "Uranüs"], "Jüpiter'in içine 1.000'den fazla Dünya sığar."],
    [2, "Güneş ışığı Dünya'ya yaklaşık ne kadar sürede ulaşır?", ["8 dakika", "8 saniye", "8 saat", "1 gün"], "Yani Güneş'i hep 8 dakika önceki hâliyle görürüz."],
    [2, "Havada en çok bulunan gaz hangisidir?", ["Azot", "Oksijen", "Karbondioksit", "Argon"], "Havanın yaklaşık yüzde 78'i azottur."],
    [2, "Penisilini kim keşfetti?", ["Alexander Fleming", "Louis Pasteur", "Isaac Newton", "Robert Koch"], "1928'de unuttuğu bir kaptaki küf sayesinde fark etti."],
    [3, "Hem fizik hem kimya dalında Nobel alan bilim insanı kimdir?", ["Marie Curie", "Albert Einstein", "Niels Bohr", "Ernest Rutherford"], "Nobel alan ilk kadın da odur."],
    [3, "Oda sıcaklığında sıvı olan metal hangisidir?", ["Cıva", "Kurşun", "Kalay", "Çinko"], "Bu yüzden eski termometrelerde cıva kullanılırdı."],
    [3, "Elektrik direncinin birimi nedir?", ["Ohm", "Volt", "Amper", "Watt"], "Arduino devrelerinde LED'in yanına konan direnç de ohm ile ölçülür."],
    [3, "En küçük asal sayı hangisidir?", ["2", "0", "1", "3"], "2 aynı zamanda tek çift asal sayıdır."],
    [3, "Hangisi DNA'da bulunmaz?", ["Urasil", "Adenin", "Guanin", "Sitozin"], "Urasil RNA'dadır; DNA'da onun yerinde timin vardır."],
  ],

  "Doğa": [
    [1, "Örümceklerin kaç bacağı vardır?", ["8", "6", "10", "12"], "Böceklerin 6 bacağı olur; örümcek böcek değildir."],
    [1, "Dünyanın en büyük hayvanı hangisidir?", ["Mavi balina", "Afrika fili", "Balina köpek balığı", "Zürafa"], "Mavi balina 30 metreye kadar uzayabilir."],
    [1, "Karada en hızlı koşan hayvan hangisidir?", ["Çita", "Aslan", "At", "Tazı"], "Kısa mesafede saatte 100 kilometreye yaklaşır."],
    [1, "Arılar balı çiçeklerin nesinden yapar?", ["Nektarından", "Yaprağından", "Kökünden", "Tohumundan"], "Poleni ise yavrularını beslemek için toplarlar."],
    [1, "Kutup ayıları nerede yaşar?", ["Kuzey Kutbu çevresinde", "Güney Kutbu'nda", "And Dağları'nda", "Himalayalar'da"], "Bu yüzden kutup ayısı ile penguen doğada hiç karşılaşmaz."],
    [2, "Hangisi memelidir?", ["Yunus", "Köpek balığı", "Ton balığı", "Vatoz"], "Yunuslar akciğerle nefes alır ve yavrusunu emzirir."],
    [2, "Gerçekten uçabilen tek memeli hangisidir?", ["Yarasa", "Uçan sincap", "Penguen", "Kolugo"], "Uçan sincap kanat çırpmaz, yalnızca süzülür."],
    [2, "Koalalar neredeyse yalnızca hangi ağacın yaprağını yer?", ["Okaliptüs", "Bambu", "Akasya", "Çam"], "Bu yapraklar az enerji verir; koala günün çoğunu uyuyarak geçirir."],
    [2, "Ahtapotun kaç kalbi vardır?", ["3", "1", "2", "8"], "İkisi solungaçlara, biri bedenin kalanına kan pompalar."],
    [2, "Van kedisi en çok hangi özelliğiyle tanınır?", ["İki gözünün farklı renkte olabilmesiyle", "Tüysüz olmasıyla", "Kuyruksuz olmasıyla", "Çizgili tüyleriyle"], "Bir gözü mavi, öteki kehribar olabilir."],
    [3, "Çarkıfelek bitkisinin meyvesi hangi adla satılır?", ["Passion fruit", "Ejder meyvesi", "Yıldız meyvesi", "Liçi"], "Bu oyunun çarkı da o bitkinin çiçeği."],
    [3, "Yavruları erkeğin doğurduğu hayvan hangisidir?", ["Denizatı", "Kanguru", "Penguen", "Kurbağa"], "Dişi yumurtaları erkeğin karnındaki keseye bırakır."],
    [3, "Geri geri uçabilen kuş hangisidir?", ["Sinekkuşu", "Kırlangıç", "Şahin", "Serçe"], "Kanatlarını saniyede onlarca kez çırpar."],
    [3, "Ahtapotun kanı ne renktir?", ["Mavi", "Kırmızı", "Yeşil", "Siyah"], "Kanında demir yerine bakır taşıyan bir protein vardır."],
    [3, "Zürafanın boynunda kaç omur vardır?", ["7", "14", "21", "28"], "İnsanla aynı sayıda; yalnızca her biri çok daha uzun."],
  ],

  "Sanat ve edebiyat": [
    [1, "Mona Lisa tablosunu kim yaptı?", ["Leonardo da Vinci", "Michelangelo", "Raffaello", "Rembrandt"], "Tablo bugün Paris'te, Louvre Müzesi'ndedir."],
    [1, "İstiklal Marşı'nın sözlerini kim yazdı?", ["Mehmet Âkif Ersoy", "Namık Kemal", "Yahya Kemal Beyatlı", "Ziya Gökalp"], "Para ödülünü kabul etmeyip bağışladı."],
    [1, "Nasreddin Hoca göle ne çalmıştır?", ["Yoğurt mayası", "Tuz", "Un", "Ekmek mayası"], "\"Ya tutarsa?\" sözü bu fıkradan gelir."],
    [1, "Gölge oyununda Karagöz'ün arkadaşı kimdir?", ["Hacivat", "Keloğlan", "Kavuklu", "Pişekâr"], "Kavuklu ile Pişekâr ise orta oyununun kahramanlarıdır."],
    [1, "Romeo ve Juliet'i kim yazdı?", ["William Shakespeare", "Charles Dickens", "Victor Hugo", "Molière"], "Hikâye İtalya'nın Verona şehrinde geçer."],
    [2, "Küçük Prens'in yazarı kimdir?", ["Antoine de Saint-Exupéry", "Jules Verne", "Albert Camus", "Alexandre Dumas"], "Yazar aynı zamanda pilottu; kitaptaki çizimler de onun."],
    [2, "İnce Memed romanını kim yazdı?", ["Yaşar Kemal", "Orhan Kemal", "Kemal Tahir", "Fakir Baykurt"], "Roman Çukurova'da geçer ve dört cilttir."],
    [2, "Kürk Mantolu Madonna'yı kim yazdı?", ["Sabahattin Ali", "Peyami Safa", "Sait Faik Abasıyanık", "Oğuz Atay"], "Kitap 1943'te basıldı, onlarca yıl sonra çok satanlara girdi."],
    [2, "Yıldızlı Gece tablosu kime aittir?", ["Vincent van Gogh", "Claude Monet", "Paul Cézanne", "Edvard Munch"], "1889'da, kaldığı akıl hastanesinde yaptı."],
    [2, "Nobel Edebiyat Ödülü alan Türk yazar kimdir?", ["Orhan Pamuk", "Yaşar Kemal", "Elif Şafak", "Nâzım Hikmet"], "Orhan Pamuk ödülü 2006'da aldı."],
    [3, "Kaplumbağa Terbiyecisi tablosu kime aittir?", ["Osman Hamdi Bey", "Şeker Ahmed Paşa", "İbrahim Çallı", "Hoca Ali Rıza"], "Ressam aynı zamanda arkeolog ve müzeciydi."],
    [3, "Mimar Sinan'ın \"ustalık eserim\" dediği cami hangisidir?", ["Selimiye Camii", "Süleymaniye Camii", "Şehzade Camii", "Sultanahmet Camii"], "Selimiye Edirne'dedir; Sinan onu 80'li yaşlarında bitirdi."],
    [3, "Suç ve Ceza'nın yazarı kimdir?", ["Dostoyevski", "Tolstoy", "Çehov", "Gogol"], "Romanın kahramanı, öğrenci Raskolnikov'dur."],
    [3, "Guernica tablosu kime aittir?", ["Pablo Picasso", "Salvador Dalí", "Joan Miró", "Francisco Goya"], "1937'de bombalanan bir Bask kasabasını anlatır."],
    [3, "\"Neşeye Övgü\" bölümü olan 9. Senfoni kimin eseridir?", ["Beethoven", "Mozart", "Bach", "Vivaldi"], "Beethoven bu senfoniyi yazarken neredeyse hiç duymuyordu."],
  ],

  "Spor ve oyun": [
    [1, "Futbolda bir takım sahaya kaç oyuncuyla çıkar?", ["11", "9", "10", "12"], "On biri de sahadadır; biri kalecidir."],
    [1, "Basketbolda bir takımın sahada kaç oyuncusu olur?", ["5", "6", "7", "11"], "Yedeklerin oyuna girme sayısında sınır yoktur."],
    [1, "Olimpiyat bayrağında kaç halka vardır?", ["5", "4", "6", "7"], "Halkalar beş kıtanın buluşmasını simgeler."],
    [1, "Satrançta yalnızca çapraz giden taş hangisidir?", ["Fil", "Kale", "At", "Şah"], "Bu yüzden bir fil oyun boyunca hep aynı renk karede kalır."],
    [1, "Tavlada her elde kaç zar atılır?", ["2", "1", "3", "4"], "Çift gelince zarlar iki kat oynanır."],
    [2, "Satranç tahtasında kaç kare vardır?", ["64", "36", "81", "100"], "8 sıra ve 8 sütun: 8 × 8 = 64."],
    [2, "Voleybolda bir takımın sahada kaç oyuncusu olur?", ["6", "5", "7", "8"], "Üçü filede, üçü geride durur."],
    [2, "Teniste 15 ve 30'dan sonra hangi sayı söylenir?", ["40", "35", "45", "50"], "İki oyuncu da 40'taysa buna berabere denir."],
    [2, "Kırkpınar yağlı güreşleri hangi ilde yapılır?", ["Edirne", "Bursa", "Balıkesir", "Antalya"], "Kazanan başpehlivan altın kemeri takar."],
    [2, "Türkiye 2002 Dünya Kupası'nı kaçıncı bitirdi?", ["Üçüncü", "İkinci", "Dördüncü", "Beşinci"], "Üçüncülük maçında Güney Kore'yi 3-2 yendi."],
    [3, "Maraton yarışı yaklaşık kaç kilometredir?", ["42", "21", "36", "50"], "Tam uzunluğu 42 kilometre 195 metredir."],
    [3, "Tavlada iki oyuncunun toplam kaç pulu vardır?", ["30", "24", "28", "32"], "Her oyuncu 15 pulla başlar."],
    [3, "Naim Süleymanoğlu hangi sporda olimpiyat şampiyonu oldu?", ["Halter", "Güreş", "Boks", "Judo"], "1988, 1992 ve 1996'da üç kez altın aldı."],
    [3, "İlk modern olimpiyatlar 1896'da hangi şehirde yapıldı?", ["Atina", "Paris", "Londra", "Roma"], "Antik oyunlar da Yunanistan'da, Olympia'da yapılırdı."],
    [3, "Tetris hangi ülkede yaratıldı?", ["Sovyetler Birliği", "Japonya", "ABD", "Güney Kore"], "Aleksey Pajitnov 1980'lerde Moskova'da programladı."],
  ],

};
