# fthbot

Discord botu: moderasyon, kayıt, ticket, seviye, çekiliş, müzik ve topluluk komutları.

## Gereksinimler

- Node.js 24 veya üzeri
- Discord uygulaması ve bot tokenı
- Botun sunucuda gerekli izinlerle kurulu olması

Discord Developer Portal'da `Server Members Intent` ve `Message Content Intent` intentlerini açın.

## Kurulum

```powershell
npm install
Copy-Item .env.example .env
```

`.env` dosyasına Discord değerlerini girin:

- `DISCORD_TOKEN`: Bot tokenı
- `CLIENT_ID`: Discord uygulama ID'si
- `GUILD_ID`: Komutları geliştirme için yükleyeceğiniz sunucu ID'si

## Çalıştırma

```powershell
npm start
```

Geliştirme sırasında otomatik yeniden başlatma:

```powershell
npm run dev
```

Komutları tek bir sunucuya yüklemek için bot çalışmıyorken:

```powershell
npm run deploy
```

Bot açıldığında komutlar bağlı olduğu sunuculara otomatik yüklenir. Veritabanı `data/bot.db` altında oluşturulur; yerel veritabanı ve gizli `.env` dosyası Git'e dahil edilmez.
