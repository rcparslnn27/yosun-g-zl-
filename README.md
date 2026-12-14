# Minik Aile

İki kişinin iki farklı telefondan aynı sanal bebeği büyüttüğü mobil uyumlu web oyunu.

## Özellikler (ilk sürüm)
- İki ebeveynli davet kodu sistemi (8 karakter).
- Anonim Supabase oturumu; e-posta/şifre gerekmez.
- Ortak bebek profili, bakım değerleri ve anı defteri.
- Besleme, uyutma, banyo, oyun ve sağlık kontrolü.
- Sunucu tarafında doğrulanan işlemler ve aile üyeliğine bağlı RLS okuma politikaları.
- Mobil uyumlu arayüz.

## Kurulum

1. Ücretsiz bir Supabase projesi oluşturun: https://supabase.com/dashboard
2. Supabase > Authentication > Sign In / Providers bölümünde **Anonymous Sign-Ins** özelliğini etkinleştirin.
3. Supabase > SQL Editor > New query bölümünde `supabase/setup.sql` dosyasının tamamını çalıştırın.
4. Supabase > Project Settings > API bölümünden Project URL ve anon/public key değerlerini alın.
5. Depodaki `config.js` dosyasını açıp Project URL ve anon/public key değerlerinizi girin:

```js
window.MINIK_AILE_CONFIG = {
  supabaseUrl: "https://PROJECT_REF.supabase.co",
  supabaseAnonKey: "SUPABASE_ANON_PUBLIC_KEY"
};
```

6. Kaydedip GitHub Pages üzerinden yayınlayın. `config.js` zaten sayfaya bağlıdır.
7. Supabase > Database > Replication bölümünde `babies` ve `baby_memories` tabloları için Realtime yayınını etkinleştirin.
8. GitHub Pages veya Cloudflare Pages üzerinden yayınlayın.

## İki telefonda eşleştirme
- İlk telefonda bebeğin adını girip aileyi oluşturun.
- Oluşan 8 karakterli kodu ikinci ebeveyne gönderin.
- İkinci telefonda kodu girip aileye katılın.
- İki cihaz da aynı bebeğin verilerini görür.

## Güvenlik notları
- Tarayıcıya yalnızca Supabase anon/public key konur; service_role key asla kullanılmaz.
- Veritabanı tablolarında RLS açıktır. Doğrudan tablo yazma politikası yoktur; değişiklikler doğrulanan RPC fonksiyonlarıyla yapılır.
- Anonymous auth, cihaz/oturum tabanlıdır. Tarayıcı verileri silinirse o cihazın anonim oturumu kaybolabilir. Uzun süreli kullanım için sonraki aşamada kalıcı ebeveyn hesabı (e-posta veya OAuth) eklenmesi önerilir.
- Bu bir oyun simülasyonudur; gerçek sağlık veya ebeveynlik tavsiyesi değildir.

## Durum
İlk oynanabilir iskelet. İleriki sürümlerde büyüme kilometre taşları, mini oyunlar, kıyafetler, oda dekorasyonu, görevler ve daha ayrıntılı zaman/ ihtiyaç sistemi eklenebilir.
