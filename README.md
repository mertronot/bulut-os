# BulutOS

**BTÖ-303** · [Ders yönergesi](ders-yonergesi.md) · [Ders notları](docs/ders-notlari.md)

BulutOS, dosya yönetimi ve masaüstü uygulamalarını tarayıcı üzerinden sunan bir çalışma ortamıdır. Kullanıcılar aynı masaüstünde birden fazla pencere açabilir, metin belgelerini düzenleyebilir ve görseller üzerinde işlem yapabilir. Uygulama, dosyaları ve masaüstü tercihlerini yerel olarak saklar.

## İlk kurulum

Git, Node.js 24 LTS ve npm gerekir. Aşağıdaki komutları yeni bir klasör oluşturabileceğiniz bir terminalde çalıştırın.

```bash
git clone https://github.com/mertronot/bulut-os.git
cd bulut-os
npm ci
npm run dev
```

[Uygulamayı localhost üzerinde açın](http://localhost:3000). Sunucuyu durdurmak için **Ctrl+C** kullanın. Sonraki açılışlarda proje klasöründe yalnızca `npm run dev` çalıştırın.

## Kullanım

3–20 İngilizce harf ve rakamdan oluşan bir masaüstü kodu girin. Simgeleri çift tıklayarak uygulamaları açın. Aynı kodla yeniden giriş yaptığınızda kayıtlarınıza erişebilirsiniz.

Dosyalar ve ayarlar `.local-blob/` altında tutulur. Masaüstü kodu bir parola değildir. Özel dosyalar kullanmayın. Bu sürümde Vercel Blob hesabı veya erişim anahtarı gerekmez.

## Ekran görüntüleri

### Yerel masaüstü

![Yerel masaüstü](docs/ekranlar/1.png)

### Hesap makinesi

![Hesap makinesi](docs/ekranlar/2.png)

---

Bu sürüm, bulut hizmeti yapılandırması gerektirmeden yerel ortamda çalışır. Kişisel veriler ve gizli anahtarlar sürüm kontrolü dışında tutulmalıdır.
