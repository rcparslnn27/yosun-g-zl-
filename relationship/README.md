# Bizim Hikâyemiz — İlişki Simülatörü

Mobil uyumlu, iki oyunculu, gerçek zamanlı 3D ortak yaşam alanı.

## İlk sürüm
- Oda oluşturma ve 6 karakterli davet koduyla katılma
- Aynı dünyada iki oyuncu, gerçek zamanlı konum senkronizasyonu
- 3D ev, bahçe, ağaçlar, masa ve karakterler
- WASD / ok tuşları ve mobil dokunmatik hareket kontrolleri
- Ortak kalp puanı, bahçe geliştirme ve ev seviyesi
- Supabase üzerinde kalıcı oda ve dünya durumu

Supabase yapılandırması ana dizindeki `config.js` dosyasından okunur. Veritabanı için `supabase/migrations/202612240001_create_couple_world_simulator.sql` uygulanmalıdır.
