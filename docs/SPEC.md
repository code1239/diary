# Defter — Ürün kararları

Kullanıcıyla 25 Kasım 2026'da netleşen kararlar. Yeni bir özellik eklerken önce buraya bak.

## Platformlar ve altyapı
- Web: Next.js (App Router, TypeScript, Tailwind) — `apps/web`. Mobil API'si de buradan sunulur.
- Mobil: React Native + Expo (Expo Router) — `apps/mobile`. Şimdilik sadece Android build'i; kod iOS'a hazır.
- Ortak kod: `packages/shared` (zod şemaları, çeviriler, mood ölçeği, takvim, metin dönüştürücüler).
- Veritabanı: Neon Postgres + Drizzle ORM. Supabase seçilmedi: ücretsiz planı 7 gün aktivite olmazsa projeyi duraklatıyor; Neon sadece uyuyor ve ilk sorguda uyanıyor.
- Deploy: Vercel, fonksiyonlar `fra1` (Neon Frankfurt'ta).

## Hesaplar
- Kayıt kapalı. İlk admin `npm run seed:admin -w web` ile oluşturulur.
- Admin yeni kullanıcıyı e-posta + geçici şifre ile ekler; kullanıcı ilk girişte şifresini değiştirmek zorundadır.
- Giriş: e-posta + şifre. Oturum tokenları veritabanında (hash'lenmiş) tutulur: web'de httpOnly cookie, mobilde `Authorization: Bearer`.
- Gizlilik: standart (sunucu tarafı şifreleme, uçtan uca yok). Mobilde isteğe bağlı parmak izi/PIN kilidi.

## Girdiler
- Bir güne sınırsız girdi. Tarih seçilebilir: bugün veya geçmiş, gelecek olamaz.
- Zengin metin editörü (TipTap): kalın, italik, başlıklar, madde/numaralı listeler. İçerik TipTap JSON olarak, aramalar için düz metin kopyasıyla saklanır.
- Otomatik kaydetme (yazmayı bırakınca ~1.5 sn).
- Mood isteğe bağlı, 1–10 puan; her puanın bir emojisi ve rengi var.
- Etiketler: otomatik renk (isimden türetilir).
- Silme: çöp kutusu, 30 gün sonra kalıcı silinir.

## Gezinme
- Arama: metin (başlık + içerik), etiket, tarih aralığı, mood aralığı.
- Takvim: hafta Pazartesi başlar; gün hücresinde ortalama mood rengi + emoji, girdi sayısı rozeti.
- İstatistik: mood grafiği (zaman içinde), mood dağılımı, yazma serisi (streak), toplam girdi/kelime.

## Diğer
- Dil: Türkçe + İngilizce (çeviriler ortak pakette).
- Tema: açık + koyu, varsayılan sisteme uy.
- Mobil: günlük hatırlatma bildirimi (yerel, saati ayarlanabilir, varsayılan kapalı). İnternet gerektirir; yeni girdi taslağı cihazda saklanır.
- Dışa aktarma: JSON yedek, Markdown, PDF (web'de yazdır → PDF, mobilde expo-print).
