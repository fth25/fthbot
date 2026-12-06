<div align="center">

# 🤖 fthbot

### Sunucunu yönetmek, topluluğunu büyütmek ve eğlenceyi artırmak için çok amaçlı Discord botu.

[![Node.js](https://img.shields.io/badge/Node.js-24%2B-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord&logoColor=white)](https://discord.js.org/)
[![Komutlar](https://img.shields.io/badge/Slash%20Komut-100-8A2BE2)](#-özellikler)
[![Lisans](https://img.shields.io/badge/Lisans-Apache--2.0-blue)](./LICENSE)

</div>

---

## ✨ Özellikler

| Alan | Özellikler |
| --- | --- |
| 🛡️ **Moderasyon** | Ban, kick, timeout, mute, uyarı kuralları, mesaj temizleme ve kanal yönetimi |
| 🎫 **Destek** | Butonlu ticket açma, kapatma ve yetkiliye atama |
| 📝 **Kayıt** | Başvuru paneli, yetkili onayı/reddi ve rol yönetimi |
| 📊 **Seviye** | XP, seviye rolleri, rank ve sunucu sıralaması |
| 🎉 **Topluluk** | Çekiliş, anket, hatırlatıcı, AFK ve doğum günü özellikleri |
| 🎵 **Müzik** | Ses kanalında müzik oynatma komutları |
| 🌤️ **Hava durumu** | Şehre göre güncel hava ve tahmin bilgisi |
| ⚙️ **Sunucu araçları** | Hoş geldin mesajı, otomatik rol, loglar ve özelleştirilebilir ayarlar |

> Botta genel, yönetim ve topluluk kategorilerinde **100 slash komut** bulunur.

## 🚀 Hızlı Başlangıç

### Gereksinimler

- [Node.js 24 veya üzeri](https://nodejs.org/)
- Discord Developer Portal'da oluşturulmuş bir uygulama ve bot
- Botun sunucuya davet edilmesi ve gerekli izinlerin verilmesi

Developer Portal'da bot için `Server Members Intent` ve `Message Content Intent` intentlerini etkinleştirin.

### Kurulum

```powershell
git clone https://github.com/fth25/fthbot.git
cd fthbot
npm install
Copy-Item .env.example .env
```

`.env` dosyasını açıp değerleri doldurun:

| Değişken | Açıklama |
| --- | --- |
| `DISCORD_TOKEN` | Discord bot tokenı |
| `CLIENT_ID` | Discord uygulama ID'si |
| `GUILD_ID` | Geliştirme komutlarının yükleneceği sunucu ID'si |

> 🔒 `.env` dosyanı kimseyle paylaşma ve Git'e ekleme. `.gitignore` bu dosyayı dışarıda tutar.

### ▶️ Botu çalıştır

```powershell
npm start
```

Geliştirme sırasında dosya değişikliklerinde otomatik yeniden başlat:

```powershell
npm run dev
```

Slash komutlarını tek bir test sunucusuna elle yükle:

```powershell
npm run deploy
```

Bot açıldığında komutları üyesi olduğu sunuculara otomatik yükler. SQLite veritabanı `data/bot.db` konumunda oluşturulur.

## 🧭 İlk Yapılandırma

1. Botu çalıştırıp sunucuda `/kur` komutunu kullan.
2. Karşılama, log ve otomatik rol gibi seçenekleri `/ayarla` ile yapılandır.
3. Yardım menüsünü görmek için `/yardim` komutunu çalıştır.
4. Komutlara erişim için bot rolünün gerekli kanal ve rol izinlerine sahip olduğundan emin ol.

## 🧰 Teknolojiler

- JavaScript ve Node.js
- discord.js 14
- SQLite

## 📄 Lisans

Bu proje [Apache License 2.0](./LICENSE) altında yayımlanır.
