# Ara Uygulama 8: Web İşletim Sistemi (Web OS)

Dec 13, 2026 · @Mertcan Ünal

## Genel bilgi

Öğrenciler 4 saatte, tarayıcıda çalışan ve tam ekran yapılabilen bir Web İşletim Sistemi (Web OS) geliştirir: masaüstü, pencereler, görev çubuğu, bulutta tutulan bir dosya sistemi (klasörler, yükleme, indirme) ve içinde çalışan en az altı uygulama. Amaç, işletim sistemlerinin gelecekte büyük ölçüde buluta ve tarayıcıya taşınabileceğini göstermek ve bugün tarayıcıda nelerin yapılabildiğini deneyimletmektir: aynı masaüstüne başka bir cihazdan girmek (en yalın haliyle bir uzak masaüstü), fotoğraf düzenleme ya da PDF birleştirme gibi ağır işlerin bir sekmede yapılması.

| Başlık | Bilgi |
| --- | --- |
| Ders | BTÖ-303 Web Tabanlı Programlama |
| Süre | 4 saat (240 dakika) |
| Çalışma biçimi | Bireysel |
| Yapay zeka | Serbest |
| Teknoloji | Next.js, Vercel'de yayın; dosyalar için bulut depolama (örneğin Vercel Blob) |
| Teslim | Yalnızca Vercel linki; ayrı bir kanaldan paylaşım gerekmez |
| Puanlama | 6 modül (14 + 8 + 6 + 6 + 20 + 16 = 70), ortak ölçütler 30, toplam 100 |

Uygulama bittiğinde öğrenci şunları kendi cümleleriyle anlatabilmelidir:

- Bir işletim sisteminin masaüstü, pencere, süreç ve dosya sistemi gibi parçaları bir web sayfasında nasıl kurulur
- Hangi işlerin tarayıcıda, kullanıcının cihazında yapılabildiğiği ve bu işlerin buluttaki bir işletim sistemi için ne anlama geldiği

* Dosyaların bir cihazda değil uzakta tutulmasının kullanıcıya ne kazandırdığı (her cihazdan aynı masaüstü) ve neyi risk ettiği (kimlik doğrulama, boyut ve kota sınırları)

## Mini rehber: Web OS nasıl kurulur

Web OS'un ekranı tek bir Next.js sayfasında çalışan bir istemci uygulamasıdır: pencereler ve uygulamalar bir durum (state) olarak tutulur. Dosyalar ise sunucu tarafında, bir bulut depolamada durur; bu yüzden aynı masaüstüne başka bir cihazdan girilince aynı dosyalar gelir. Ekran tarayıcıda çizilir, veri uzakta tutulur; bulut işletim sistemlerinin temel fikri budur.

### Parçalar

| Parça | Görevi |
| --- | --- |
| Masaüstü | Tam ekran bir katman; duvar kağıdı, uygulama simgeleri ve Masaüstü klasöründeki dosyalar |
| Pencere yöneticisi | Açık pencerelerin listesini tutar; taşıma, boyutlandırma, öne getirme, küçültme ve kapatma buradan yönetilir |
| Görev çubuğu ve başlat menüsü | Aynı pencere listesini ve uygulama listesini gösterir |
| Uygulama kaydı | Uygulamaların adını, simgesini ve bileşenini tanımlayan tek bir liste |
| Dosya sistemi | Next.js sunucu uçları (yükle, listele, indir, sil) ve bulut depolama; klasörler dosya yolu önekleridir |

### Pencere ve uygulama kaydı örneği

Bir pencere özetle şu bilgilerle tanımlanır:

```
{"id": "w3", "app": "notepad", "x": 120, "y": 80, "w": 480, "h": 320, "z": 5, "minimized": false}
```

Uygulamalar tek bir kayıt listesinde tanımlanır; yeni uygulama eklemek listeye bir satır eklemektir:

```
const apps = [
  { id: "notepad", title: "Not Defteri", icon: "notepad.svg", component: Notepad },
  { id: "calculator", title: "Hesap Makinesi", icon: "calc.svg", component: Calculator },
]
```

Pencere taşıma `pointerdown`, `pointermove` ve `pointerup` olaylarıyla yapılır. Pencereyi öne getirmek, onun `z` değerini en yüksek değere çekmektir. Tüm Web OS bileşenleri istemci bileşenidir (`"use client"`).

### Uzak masaüstü: dosyalar nasıl saklanır

Üyelik yoktur; kullanıcı açılışta bir masaüstü kodu yazar (harf ve rakamlardan oluşan 3 ila 20 karakter). O kodla yüklenen her şey sunucudaki bulut depolamada, kodun adıyla başlayan yollar altında durur. Aynı kodu başka bir tarayıcıda yazan aynı masaüstünü görür; uzak masaüstünün en yalın hali budur.

Klasörler bulut depolamada ayrı nesneler değil, dosya yollarının önekleridir:

```
ahmet42/Masaüstü/rapor.pdf
ahmet42/Belgeler/Ders/notlar.txt
ahmet42/Resimler/manzara.png
```

Bir klasörün içeriğini listelemek, o klasörün yolunu önek olarak kullanıp listelemektir. Boş bir klasör için içine `.klasor` adında boş bir işaret dosyası konur; bu dosya listede gösterilmez.

Boyut sınırları: dosya başına 3 MB, masaüstü başına toplam 20 MB. Vercel sunucu işlevleri gelen istek gövdesini 4,5 MB ile sınırladığı için dosya başına sınır bunun altında tutulur. Sınır aşılırsa yükleme başlamadan anlaşılır bir mesaj gösterilir.

Depolama servisinin anahtarı (Vercel Blob için genellikle `BLOB_READ_WRITE_TOKEN`) bir ortam değişkenidir; kodda yazılmaz ve tarayıcıya gönderilmez. Dosya yükleyen ve indiren istekler uygulamanın kendi sunucu uçlarından geçer.

Ayarlar (duvar kağıdı ve tema) için de aynı yol kullanılır: küçük bir `.ayarlar.json` dosyası masaüstü koduyla birlikte saklanır.

Güvenlik notu: kodu bilen herkes o masaüstüne girer. Gerçek sistemler bunun yerine hesap ve kimlik doğrulama kullanır; bu ödevde kod, konuyu yalın tutmak için kasıtlı olarak basit bırakılmıştır.

### Tam ekran

Tam ekran, bir düğmeye tıklanınca tarayıcının kendi API'siyle açılır; kullanıcı hareketi olmadan çağrılırsa tarayıcı reddeder.

```
document.documentElement.requestFullscreen()
document.exitFullscreen()
```

Geliştirirken ekranın köşesinde çıkan Next.js göstergesi `next.config` içindeki `devIndicators` ayarıyla kapatılır (ayar adı Next.js sürümüne göre değişebilir). Yayınlanan sürümde bu gösterge zaten görünmez.

### Araçlar için ipuçları

| Araç | Kullanılabilecek tarayıcı özelliği ya da kütüphane |
| --- | --- |
| Fotoğraf editörü | Canvas API; dosyayı açmak için `FileReader`, indirmek için `toBlob` |
| PDF birleştir/böl | `pdf-lib` kütüphanesi (tamamıyla tarayıcıda çalışır) |
| QR kod üretici | `qrcode` kütüphanesi |
| Resim boyutlandırıcı | Canvas ile yeniden çizip kalite ayarıyla `toBlob` |
| Parola üretici | `crypto.getRandomValues` |
| JSON biçimlendirici | `JSON.parse` ve `JSON.stringify` |
| Terminal | Komut ayrıştırıcı (`help`, `ls`, `cat`, `mkdir`, `clear`) |

Öğrenci, kullandığı kütüphaneyi neden seçtiğini ve verinin cihazdan çıkıp çıkmadığını anlatabilmelidir.

## Senaryo ve uygulama menüsü

Web OS'un üyeliği ve parolası yoktur; kullanıcı açılışta bir masaüstü kodu yazar ve dosyaları o kodla uzak depoda tutulur (Mini rehber). Açılışta masaüstü, duvar kağıdı, hazır klasörler ve seçilen uygulamaların simgeleri gelir. Dosya Gezgini ve görev yöneticisi çekirdeğe dahildir ve uygulama sayısına girmez (Modül 4 ve 5).

Öğrenci aşağıdaki menüden **en az altı uygulama** seçer. Seçilen uygulamanın biri ağır iş uygulaması olmalıdır (Fotoğraf editörü ya da PDF birleştir/böl); bu sınıfın amacı, bugün başlı başına bir masaüstü yazılımı gerektiren işlerin tarayıcıda yapılabildiğini göstermektir.

| Kategori | Uygulama | Ne yapar |
| --- | --- | --- |
| Dosya ve belge | Not Defteri | Metin yazılır, uzak dosya sistemine kaydedilir ve oradan açılır |
| Dosya ve belge | PDF birleştir/böl (ağır iş) | Birden çok PDF'i birleştirir ya da bir sayfa aralığını ayrı PDF yapar; sonuç indirilir ya da Belgeler klasörüne kaydedilir |
| Görsel | Fotoğraf editörü (ağır iş) | Fotoğraf açar, kırpar, döndürür, parlaklık ve filtre uygular; sonuç indirilir ya da Resimler klasörüne kaydedilir |
| Görsel | Resim boyutlandırıcı | Resmi yeni boyut ve kaliteyle kaydeder |
| Görsel | Renk seçici | Bir rengin kodunu verir, panoya kopyalar |
| Yardımcı | Hesap makinesi | Dört işlem ve temel fonksiyonlar |
| Yardımcı | QR kod üretici | Girilen metinden QR kod çizer, indirir |
| Yardımcı | Parola üretici | Uzunluğu ve karakter türü seçilen rastgele parola üretir |
| Yardımcı | JSON biçimlendirici | JSON'u doğrular ve girintili gösterir |
| Yardımcı | Birim ya da para dönüştürücü | Seçilen iki birim ya da para birimi arasında çevirir |
| Sistem | Terminal | `help`, `ls`, `cat`, `mkdir`, `clear` komutlarını çalıştırır; `ls` ve `cat` uzak dosya sistemini okur |

Yeni bir masaüstü kodu ilk kez kullanıldığında `Masaüstü`, `Belgeler` ve `Resimler` klasörleri oluşur; `Belgeler` içine kısa bir karşılama metni olan `Merhaba.txt` konur.

## Ortak kurallar

Tüm modüller için geçerli 10 kural vardır.

1. Uygulama Next.js ile geliştirilir ve Vercel'de yayınlanır; Web OS ana sayfada açılır.
2. Ekran ve araçlar istemci tarafında çalışır: fotoğraf ve PDF araçları dosyayı tarayıcıda işler; dosya sunucuya yalnızca kullanıcı yükle ya da kaydet dediğinde gider.
3. Dosyalar bulut depolamada (uzakta) tutulur; üyelik ve veri tabanı yoktur. Kullanıcı açılışta bir masaüstü kodu yazar ve aynı kodla başka bir tarayıcıda aynı masaüstü açılır.
4. Dosya başına en fazla 3 MB, masaüstü başına toplam en fazla 20 MB yüklenebilir. Sınır aşımı yükleme başlamadan fark edilir ve nedeni kullanıcıya söylenir.
5. Depolama anahtarı bir ortam değişkenidir; kodda ve tarayıcıya giden dosyalarda görünmez.
6. Tam ekran düğmesi görev çubuğunda ya da başlat menüsünde bulunur. Tam ekranda tarayıcının adres çubuğu görünmez ve sayfa tipik bir işletim sistemi ekranı gibi görünür.
7. Yayınlanan sürümde Next.js ya da Vercel'e ait hiçbir gösterge ekranda görünmez.
8. Uygulamalar tek bir uygulama kayıt listesinde tanımlanır; masaüstü simgeleri, başlat menüsü ve görev çubuğu bu listeden beslenir.
9. Ekran 1280×720 ile 1920×1080 arası masaüstü çözünürlüklerinde düzgün görünür; mobil uyum gerekmez.
10. Var olan bir işletim sisteminin logosu ya da birebir tasarımı kopyalanmaz; öğrenci kendi görünümünü yapar. Yapay zeka araçları serbesttir; öğrenci yazdırdığı kodu ve seçtiği kütüphaneleri anlatabilmelidir.

## Modüller

Web OS altı modülden oluşur: beşi çekirdek (masaüstü, görev çubuğu, tam ekran, görev yöneticisi, uzak masaüstü ve dosya sistemi), biri uygulama setidir. Modül içi puanlar ilgili tablolardadır.

### Modül 1: Masaüstü ve pencere yöneticisi (14 puan)

| Özellik | Beklenen davranış | Puan |
| --- | --- | --- |
| Masaüstü | Tam ekran bir katman; seçilen uygulamaların simgeleri duvar kağıdının üzerinde görünür | 2 |
| Pencere açma | Simgeye çift tıklayınca başlık çubuğu ve uygulama adıyla bir pencere açılır; aynı anda birden çok pencere açılabilir | 2 |
| Taşıma | Pencere başlık çubuğundan sürüklenir ve ekranın dışına taşmaz | 3 |
| Boyutlandırma | Pencere köşe ya da kenarından büyütülüp küçültülür; bir alt sınırı vardır | 2 |
| Küçült, büyüt, kapat | Üç düğme çalışır; büyütülen pencere masaüstünü (görev çubuğu hariç) kaplar | 3 |
| Öne getirme | Tıklanan pencere diğerlerinin üstüne geçer | 2 |

### Modül 2: Görev çubuğu ve başlat menüsü (8 puan)

| Özellik | Beklenen davranış | Puan |
| --- | --- | --- |
| Görev çubuğu | Açık her pencere için bir düğme vardır; düğme pencereyi öne getirir ya da küçülmüş pencereyi geri getirir | 2 |
| Başlat menüsü | Tüm uygulamalar listelenir, tıklanınca açılır; dışına tıklanınca menü kapanır | 2 |
| Saat ve tarih | Görev çubuğunda canlı güncellenir | 1 |
| Bağlam menüsü | Masaüstünde sağ tıkla en az iki seçenekli bir menü açılır | 1 |
| Duvar kağıdı | En az iki seçenek vardır; seçim uzak ayarlara kaydedilir ve sayfa yenilenince korunur | 2 |

### Modül 3: Tam ekran ve görünüm (6 puan)

| Özellik | Beklenen davranış | Puan |
| --- | --- | --- |
| Tam ekran | Bir düğme tam ekrana geçirir ve tam ekrandan çıkarır; Esc ile çıkıldığında düğme durumu doğru gösterir | 3 |
| Tam ekran görünümü | Tam ekranda adres çubuğu olmadan görev çubuğu altta sabit durur ve ekran bir işletim sistemi gibi görünür | 1 |
| Açılış ekranı | Sayfa açılırken kısa bir açılış ekranı gösterilir; ardından masaüstü kodunun istendiği giriş ekranı gelir (Modül 5) | 1 |
| Tema | Açık ve koyu tema arasında geçiş vardır; seçim uzak ayarlara kaydedilir | 1 |

### Modül 4: Görev yöneticisi (6 puan)

Görev yöneticisi, Web OS'un kendi içinde açılan bir uygulamadır ve uygulama sayısına girmez.

| Özellik | Beklenen davranış | Puan |
| --- | --- | --- |
| Pencere listesi | Açık pencereleri ve uygulama adlarını listeler; pencere açılıp kapanınca liste anında güncellenir | 2 |
| Sonlandırma | Listeden seçilen pencere ya da uygulama kapatılır | 2 |
| Sistem bilgisi | Açık pencere sayısı, çalışma süresi ve çevrimiçi ya da çevrimdışı durumu gösterilir | 1 |
| Kaynak göstergesi | Tahmini bellek kullanımı ya da pencere başına tahmini yük gösterilir; tarayıcı bilgi vermiyorsa bunu belirten bir mesaj çıkar | 1 |

### Modül 5: Uzak masaüstü ve dosya sistemi (20 puan)

Dosya Gezgini çekirdeğin parçasıdır ve uygulama sayısına girmez. Dosyalar tarayıcıda değil sunucudaki bulut depolamada durur; öğrenci bir masaüstü kodu girer ve o kodun masaüstüne bağlanır. Boyut sınırları: dosya başına 3 MB, masaüstü başına toplam 20 MB.

| Özellik | Beklenen davranış | Puan |
| --- | --- | --- |
| Masaüstü kodu | Açılışta kod girilir; aynı kodla aynı masaüstü açılır; geçersiz kod anlaşılır bir mesajla reddedilir; çıkış yapılıp başka bir kodla girilebilir | 3 |
| Klasör işlemleri | Klasör oluşturulur, yeniden adlandırılır ve silinir; yeni masaüstünde Masaüstü, Belgeler ve Resimler hazır gelir | 4 |
| Gezinme | Alt klasörlere girilir; yol çubuğu ya da geri düğmesiyle üst klasöre dönülür | 3 |
| Dosya yükleme | Düğmeyle ya da sürükle-bırakla dosya yüklenir; 3 MB üstü ve 20 MB kotayı aşan dosya yükleme başlamadan anlaşılır bir mesajla reddedilir | 4 |
| Dosya indirme | Listeden seçilen dosya özgün adıyla indirilir | 2 |
| Masaüstünde dosyalar | Masaüstü klasöründeki dosya ve klasörler masaüstünde simge olarak görünür; çift tıklayınca açılır ya da gezgin o klasörde açılır | 2 |
| Cihazlar arası | Aynı kod başka bir tarayıcıda ya da cihazda girilince aynı dosyalar, duvar kağıdı ve tema gelir | 2 |

### Modül 6: Uygulama seti (16 puan)

Öğrenci menüden en az altı uygulama seçer. Altıdan fazlası ek puan getirmez; çalışmayan uygulama puan almaz.

| Ölçüt | Beklenen davranış | Puan |
| --- | --- | --- |
| Her uygulama (6 adet) | Pencerede açılır (1 puan) ve ana işlevini gerçekten yapar (1 puan) | 6 × 2 = 12 |
| Ağır iş uygulaması | Fotoğraf editörü ya da PDF birleştir/böl gerçek bir dosyayla çalışır (2 puan); sonuç indirilebilir ya da uzak Belgeler ya da Resimler klasörüne kaydedilir (2 puan) | 4 |

## Değerlendirme

Toplam 100 puan: altı modül 70 puan, beş ortak ölçüt 30 puan.

| Bileşen | Puan |
| --- | --- |
| Modül 1: Masaüstü ve pencere yöneticisi | 14 |
| Modül 2: Görev çubuğu ve başlat menüsü | 8 |
| Modül 3: Tam ekran ve görünüm | 6 |
| Modül 4: Görev yöneticisi | 6 |
| Modül 5: Uzak masaüstü ve dosya sistemi | 20 |
| Modül 6: Uygulama seti | 16 |
| Ortak ölçütler (aşağıdaki tablo) | 30 |
| Toplam | 100 |

### Ortak ölçütler (30 puan)

| Ölçüt | Nasıl kontrol edilir | Puan |
| --- | --- | --- |
| Kararlılık | Pencereler art arda açılıp kapatılır, çok sayıda pencere ve uygulamalar arası geçiş denenir; çökme ve konsol hatası yoktur; sunucu hataları (ağ kesintisi, sınır aşımı) çökme yerine mesaj verir | 8 |
| Kalıcılık | Sayfa yenilenince ya da başka bir tarayıcıda aynı kodla girilince duvar kağıdı, tema ve yüklenen dosyalar korunur | 8 |
| Görünüm ve kullanılabilirlik | Tasarım tutarlıdır, yazılar okunaklıdır; 1280×720 ve 1920×1080 çözünürlüklerinde düzgün görünür | 6 |
| Yayın | Vercel linki açılır; Next.js göstergesi yoktur; sayfa başlığı ve simgesi Web OS'a özeldir; depolama anahtarı kodda ve tarayıcıya giden dosyalarda görünmez | 4 |
| Uygulama kaydı | Uygulamalar tek listede tanımlıdır; yeni bir uygulama eklemek listeye bir satır ve bir bileşen eklemektir | 4 |

## Teslim ve zaman planı

Teslim yalnızca çalışan Vercel linkidir. Öğrenci süre bitmeden linki açıp tam ekrana geçerek, bir masaüstü koduyla dosya yükleyip başka bir tarayıcıda aynı kodla açarak bir kez denemelidir. İlk Vercel yayını en geç 60. dakikada yapılır; sonraki her değişiklik aynı adrese otomatik gider.

### Teslim listesi

- [ ] Vercel linki açılıyor ve tam ekran düğmesi çalışıyor
- [ ] Ekranda Next.js göstergesi görünmüyor
- [ ] Pencereler taşınıyor, boyutlanıyor, küçülüyor, kapanıyor
- [ ] Görev çubuğu, başlat menüsü ve saat çalışıyor
- [ ] Görev yöneticisi açık pencereleri gösteriyor ve kapatabiliyor
- [ ] Masaüstü koduyla giriliyor; klasör açılıyor, dosya yükleniyor ve indiriliyor; 3 MB üstü dosya reddediliyor
- [ ] Aynı kod başka bir tarayıcıda aynı dosyaları ve ayarları getiriyor
- [ ] En az altı uygulama çalışıyor; biri ağır iş uygulaması ve gerçek dosyayla deneniyor
- [ ] Depolama anahtarı kodda ya da tarayıcıya giden dosyalarda yok

### 240 dakikalık plan

| Dakika | Süre (dk) | İş |
| --- | --- | --- |
| 0–15 | 15 | Rehberi oku, Next.js projesini kur, Vercel'e bağla, bulut depolamayı projeye bağla |
| 15–60 | 45 | Modül 1: masaüstü ve pencere yöneticisi; bitince ilk kez Vercel'e al |
| 60–85 | 25 | Modül 2: görev çubuğu ve başlat menüsü |
| 85–100 | 15 | Modül 3: tam ekran ve görünüm |
| 100–115 | 15 | Modül 4: görev yöneticisi |
| 115–170 | 55 | Modül 5: masaüstü kodu, klasörler, yükleme ve indirme |
| 170–225 | 55 | Modül 6: en az altı uygulama, önce ağır iş uygulaması |
| 225–240 | 15 | Son kontrol, Next.js göstergesini kapatma, Vercel'e son alış |
