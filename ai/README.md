# WEB CİZİM AI — Satış Paneli MVP

Bu uygulama Minik Aile oyunundan ayrı olarak `/ai/` klasöründe çalışır. Mevcut oyun dosyalarına dokunmaz.

## Özellikler
- İşletme, sektör, şehir, Instagram profili, web sitesi ve gözlem notuyla aday ekleme.
- Aday listesi, arama ve satış aşaması takibi.
- Kişiselleştirilmiş ilk temas mesaj taslağı.
- Taslağı düzenleme, kopyalama, onaylama veya reddetme.
- Toplam aday, yanıt ve satış metrikleri.

## Yayın
GitHub Pages etkinse depo URL'sinin sonuna `/ai/` ekleyerek açılabilir. Örneğin `https://KULLANICI.github.io/DEPO/ai/`.

## Veri durumu
Bu MVP aday ve taslakları şu an tarayıcının localStorage alanında tutar; Supabase'e henüz yazmaz. Supabase bağlantı alanı yalnızca bağlantı/şema kontrolü içindir. `supabase-schema.sql` ileride kalıcı kayıt için başlangıç şemasıdır; kullanıcı kimlik doğrulaması ve test edilmeden üretim verisi eklemeyin.

## Instagram ve güvenlik
Panel Instagram şifresi istemez ve otomatik DM göndermez. Mesaj taslağını kullanıcı kontrol edip kendisi gönderir. İleride yalnızca resmi Meta OAuth ve uygun Instagram Messaging API izinleriyle entegrasyon yapılmalıdır. İzinsiz profil kazıma ve toplu soğuk DM yoktur. Tarayıcıya asla service_role/secret anahtar koymayın.
