# Beni Ne Kadar Tanıyorsun? 💗

İki kişinin farklı telefonlardan oda koduyla oynayabildiği romantik quiz sitesi.

## Supabase kurulumu
1. Supabase projesinde SQL Editor'ü açın.
2. `supabase.sql` içeriğini çalıştırın.
3. Project URL ve Publishable Key değerlerini alın.
4. `config.js` dosyasındaki yer tutucuları kendi bilgilerinizle değiştirin.

## GitHub Pages
1. Repository > Settings > Pages bölümünü açın.
2. Build and deployment altında **Deploy from a branch** seçin.
3. Branch olarak `main`, klasör olarak `/(root)` seçip Save'e basın.

## Oynama
1. İkiniz de aynı siteyi açın.
2. Bir kişi adını yazıp oda oluşturur.
3. Oda kodunu sevgilisine gönderir.
4. Diğer kişi adını ve kodu girip katılır.
5. Oda sahibi oyunu başlatır.

## Güvenlik notu
Bu hızlı başlangıç sürümünde Supabase RLS politikaları geniş izinlidir. Hassas bilgi girmeyin. Herkese açık büyük ölçekli kullanım öncesinde oda üyeliği ve hamle doğrulaması sunucu tarafında uygulanmalıdır.

Sorular `app.js` içindeki `questions` dizisinde, sürpriz mesajlar `surprises` dizisindedir.