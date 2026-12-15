# BulutOS

**BTÖ-303 · Ara uygulama 8** · [Ders yönergesi](26-27-bto-303-ara-uygulama-8.md) · [Ders notları](docs/ders-notlari.md)

Tarayıcıda çalışan bir masaüstünde dosya yöneticisini, not defterini, hesap makinesini ve diğer araçları açın.

## İlk kurulum

Git, Node.js 24 LTS ve npm gerekir. Aşağıdaki komutları yeni bir klasör oluşturabileceğiniz bir terminalde çalıştırın.

```bash
git clone https://github.com/mertronot/bto303-ara-8.git
cd bto303-ara-8
npm ci
npm run dev
```

[Uygulamayı localhost üzerinde açın](http://localhost:3000). Sunucuyu durdurmak için **Ctrl+C** kullanın. Sonraki açılışlarda proje klasöründe yalnızca `npm run dev` çalıştırın.

## İlk deneme

3–20 İngilizce harf ve rakamdan oluşan bir masaüstü kodu girin. Simgeleri çift tıklayarak uygulamaları açın. Aynı kodla tekrar girince kayıtlarınıza erişebilirsiniz.

Dosyalar ve ayarlar `.local-blob/` altında tutulur. Masaüstü kodu bir parola değildir. Özel dosyalar kullanmayın. Bu sürümde Vercel Blob hesabı veya erişim anahtarı gerekmez.

## Ekran görüntüleri

### Yerel masaüstü

![Yerel masaüstü](docs/ekranlar/1.png)

### Hesap makinesi

![Hesap makinesi](docs/ekranlar/2.png)

---

Bu örnek, derste öğretmen bilgisayarında yapay zekâ desteğiyle geliştirildi. Ders yönergesi özgün ödev koşullarını içerir. Bu sürüm tek bilgisayarda yerel kullanım içindir. Bulut kurulumu gerekmez. Gerçek kişisel verileri ve gizli anahtarları depoya eklemeyin.
