# Defter

Kişisel günlük uygulaması: web (Next.js) ve Android (Expo). Ürün kararları için `docs/SPEC.md`'ye, geliştirici notları için `CLAUDE.md`'ye bak.

## Yapı

| Klasör | Ne |
|---|---|
| `apps/web` | Next.js web uygulaması + mobilin kullandığı API (`/api/v1`). Vercel'e deploy edilir. |
| `apps/mobile` | Expo / React Native Android uygulaması. |
| `packages/shared` | İkisinin ortak kodu: doğrulama, çeviriler (TR/EN), mood ölçeği, takvim, dışa aktarma. |

## İlk kurulum (bir kerelik)

### 1. Neon veritabanı
1. [neon.tech](https://neon.tech) üzerinde yeni proje aç, bölge olarak **Frankfurt (eu-central-1)** seç.
2. **Pooled** connection string'i kopyala (`...-pooler...` içeren).

### 2. Veritabanını hazırla (kendi bilgisayarında)
```bash
npm install
cp apps/web/.env.example apps/web/.env.local
# apps/web/.env.local içine DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, CRON_SECRET yaz
npm run db:migrate -w web      # tabloları oluşturur
npm run seed:admin -w web      # ilk yönetici hesabını açar
```
`CRON_SECRET` için: `openssl rand -hex 32`.

### 3. Vercel
1. GitHub reposunu Vercel'e import et.
2. **Root Directory**: `apps/web` (Framework: Next.js, diğer ayarlar varsayılan).
3. Environment Variables: `DATABASE_URL` ve `CRON_SECRET` (yukarıdakilerin aynısı).
4. Deploy. Fonksiyonlar Neon'a yakın olsun diye `fra1` bölgesinde çalışır, çöp kutusu her gece otomatik temizlenir.

### 4. Android uygulaması
1. `apps/mobile/eas.json` içindeki `https://CHANGE-ME.vercel.app` adresini Vercel adresinle değiştir (iki yerde).
2. APK al:
   ```bash
   cd apps/mobile
   npx eas-cli@latest login
   npx eas-cli@latest build --platform android --profile preview
   ```
3. Build bitince verilen linkten APK'yı telefona indirip kur.

## Geliştirme

```bash
npm run dev:web        # http://localhost:3000
npm run dev:mobile     # Expo; emülatörde API adresi varsayılan olarak http://10.0.2.2:3000
npm run typecheck && npm run lint && npm test
```

Mobilde editör, kilit ve bildirim gibi native modüller olduğu için Expo Go yerine **development build** önerilir:
`npx eas-cli@latest build --platform android --profile development`.

## Kullanım notları
- Kayıt kapalı. Yeni kullanıcıyı yönetici **Kullanıcılar** sayfasından e-posta + geçici şifre ile ekler; kişi ilk girişte şifresini değiştirir.
- Girdiler otomatik kaydedilir. Silinen girdiler 30 gün çöp kutusunda kalır.
- Dışa aktarma: Ayarlar → JSON yedek, Markdown veya PDF.
