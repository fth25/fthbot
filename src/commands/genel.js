const {
  SlashCommandBuilder,
  EmbedBuilder,
  PermissionFlagsBits,
  MessageFlags,
  ChannelType,
} = require('discord.js');
const db = require('../database');
const config = require('../config');

module.exports = [
  // ============ /ping ============
  {
    data: new SlashCommandBuilder().setName('ping').setDescription('Gecikmeyi gösterir.'),
    async execute(i) {
      const s = await i.reply({ content: 'Ölçülüyor...', fetchReply: true });
      await i.editReply(`🏓 Pong!\nGecikme: **${s.createdTimestamp - i.createdTimestamp}ms**\nWS: **${i.client.ws.ping}ms**`);
    },
  },

  // ============ /sunucustatistik ============
  {
    data: new SlashCommandBuilder()
      .setName('sunucustatistik')
      .setDescription('Bot ve sunucu sağlık durumunu gösterir.')
      .setDMPermission(false),
    async execute(i) {
      const uptime = process.uptime();
      const uptimeText = `${Math.floor(uptime / 3600)}s ${Math.floor((uptime % 3600) / 60)}d`;
      const memoryMb = Math.round(process.memoryUsage().rss / 1024 / 1024);
      const counts = {
        members: i.guild.memberCount,
        channels: i.guild.channels.cache.size,
        roles: i.guild.roles.cache.size,
        emojis: i.guild.emojis.cache.size,
      };

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`📊 ${config.botName} — Sistem Durumu`)
            .setThumbnail(i.client.user.displayAvatarURL({ size: 256 }))
            .addFields(
              { name: 'Sunucular', value: `${i.client.guilds.cache.size}`, inline: true },
              { name: 'Komutlar', value: `${i.client.commands.size}`, inline: true },
              { name: 'Gecikme', value: `${i.client.ws.ping}ms`, inline: true },
              { name: 'Çalışma Süresi', value: uptimeText, inline: true },
              { name: 'Bellek', value: `${memoryMb} MB`, inline: true },
              { name: 'Node.js', value: process.version, inline: true },
              { name: 'Üyeler', value: `${counts.members}`, inline: true },
              { name: 'Kanallar', value: `${counts.channels}`, inline: true },
              { name: 'Roller/Emoji', value: `${counts.roles}/${counts.emojis}`, inline: true }
            )
            .setTimestamp(),
        ],
      });
    },
  },

  // ============ /zitmir ============
  {
    data: new SlashCommandBuilder()
      .setName('zitmir')
      .setDescription('Zitmiri çağırır 😂'),
    async execute(i) {
      const laughs = ['😂', '🤣', '😆', '😹', '💀'];
      const emoji = laughs[Math.floor(Math.random() * laughs.length)];
      const texts = [
        `mal öküz kare comar zitmiri ${emoji}`,
        `MAL ÖKÜZ KARE COMAR ZİTMİRİ ${emoji}${emoji}${emoji}`,
        `mal öküz kare comar zitmiri 😂🤣💀`,
        `mal öküz kare comar zitmiri ${emoji}${emoji}`,
      ];
      const pick = texts[Math.floor(Math.random() * texts.length)];
      i.reply(pick);
    },
  },

  // ============ /yardim ============
  {
    data: new SlashCommandBuilder().setName('yardim').setDescription('Komut listesi.'),
    async execute(i) {
      const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');

      const categories = {
        genel: { label: '📌 Genel', desc: 'Genel komutlar', commands: [] },
        araclar: { label: '🧰 Araçlar', desc: 'Kullanışlı yardımcı komutlar', commands: [] },
        sunucu: { label: '🏠 Sunucu', desc: 'Sunucu ve üyeleriyle ilgili komutlar', commands: [] },
        moderasyon: { label: '🛡️ Moderasyon', desc: 'Mod komutları', commands: [] },
        seviye: { label: '📊 Seviye', desc: 'XP ve rank', commands: [] },
        ticket: { label: '🎫 Ticket', desc: 'Destek sistemi', commands: [] },
        topluluk: { label: '🎉 Topluluk', desc: 'Çekiliş ve etkinlik', commands: [] },
        kayit: { label: '📝 Kayıt', desc: 'Roblox kayıt sistemi', commands: [] },
        ayarlar: { label: '⚙️ Ayarlar', desc: 'Bot ayarları', commands: [] },
      };

      const map = {
        ping: 'genel', yardim: 'genel', avatar: 'genel', userinfo: 'genel', hava: 'genel', muzik: 'genel',
        sunucustatistik: 'genel',
        serverinfo: 'genel', '8ball': 'genel', zar: 'genel', yazitura: 'genel',
        ship: 'genel', anket: 'genel', hatirlat: 'genel', say: 'genel',
        hatirlatmalar: 'genel', 'hatirlat-sil': 'genel', davet: 'genel',
        emoji: 'genel', rolbilgi: 'genel', afk: 'genel', embed: 'genel',
        aktiflik: 'genel', 'sohbet-top': 'genel', dogumgunu: 'genel', dogumgunleri: 'genel',
        cevir: 'genel', rolmenu: 'genel', zitmir: 'genel',
        mute: 'moderasyon', unmute: 'moderasyon', mutelist: 'moderasyon',
        ban: 'moderasyon', kick: 'moderasyon', timeout: 'moderasyon', untimeout: 'moderasyon',
        warn: 'moderasyon', unban: 'moderasyon', banlist: 'moderasyon', voicekick: 'moderasyon',
        purge: 'moderasyon', slowmode: 'moderasyon', lock: 'moderasyon', nuke: 'moderasyon',
        modlog: 'moderasyon', 'ses-at': 'moderasyon', 'kanal-kopyala': 'moderasyon',
        'uyari-temizle': 'moderasyon', 'role-ver': 'moderasyon', 'role-al': 'moderasyon',
        nickname: 'moderasyon', 'nickname-sifirla': 'moderasyon', 'ses-tasi': 'moderasyon',
        'ses-mute': 'moderasyon', 'ses-mute-ac': 'moderasyon', 'emoji-ekle': 'moderasyon',
        'emoji-sil': 'moderasyon', 'ban-bilgi': 'moderasyon', 'uyari-say': 'moderasyon',
        'uyelik-kontrol': 'moderasyon', 'davetler': 'moderasyon', 'kanal-aciklama': 'moderasyon',
        'kanal-yedekle': 'moderasyon', 'gorevli-rolleri': 'moderasyon',
        rank: 'seviye', leaderboard: 'seviye',
        ticketpanel: 'ticket',
        cekilis: 'topluluk', seviyerol: 'topluluk', zamanli: 'topluluk',
        duyuru: 'topluluk',
        'kayit-panel': 'kayit', 'kayit-onayla': 'kayit', 'kayit-reddet': 'kayit',
        'kayit-bekleyen': 'kayit', 'kayit-bilgi': 'kayit', 'kayit-sil': 'kayit',
        'kayit-ayarla': 'kayit',
        kur: 'ayarlar', ayarla: 'ayarlar',
        'rastgele-sayi': 'araclar', 'rastgele-uye': 'araclar', sec: 'araclar',
        'ters-yaz': 'araclar', 'buyuk-yaz': 'araclar', 'kucuk-yaz': 'araclar',
        'karakter-say': 'araclar', 'base64-sifrele': 'araclar', 'base64-coz': 'araclar',
        timestamp: 'araclar', 'kullanici-id': 'araclar',
        'kanal-bilgi': 'sunucu', 'uyelik-suresi': 'sunucu', 'sunucu-ikon': 'sunucu',
        'bot-bilgi': 'sunucu', 'kanal-listesi': 'sunucu', 'rol-listesi': 'sunucu',
        'uye-sayisi': 'sunucu', cevrimici: 'sunucu', 'sunucu-tarih': 'sunucu',
        'hesap-tarih': 'sunucu', 'sunucu-ozet': 'sunucu',
      };

      for (const c of i.client.commands.values()) {
        const g = map[c.data.name] || 'genel';
        categories[g].commands.push(`\`/${c.data.name}\` — ${c.data.description}`);
      }

      const buildEmbed = (key) => {
        const cat = categories[key];
        return new EmbedBuilder()
          .setColor(config.embedColor)
          .setTitle(`${cat.label} — ${cat.commands.length} Komut`)
          .setDescription(cat.commands.join('\n') || '*Bu kategoride komut yok.*')
          .setFooter({ text: `${config.botName} • Bir kategori seçmek için menüyü kullanın` })
          .setTimestamp();
      };

      const menu = new StringSelectMenuBuilder()
        .setCustomId('help_menu')
        .setPlaceholder('Kategori seç...')
        .addOptions(
          Object.entries(categories).map(([key, cat]) => ({
            label: cat.label.replace(/^[^\s]+\s/, ''),
            value: key,
            description: cat.desc,
          }))
        );

      const row = new ActionRowBuilder().addComponents(menu);
      const overview = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle(`📚 ${config.botName} — Komut Rehberi`)
        .setDescription(
          'Aşağıdaki menüden bir kategori seçerek komutları görüntüle.\n\n' +
          Object.values(categories)
            .map((cat) => `${cat.label} — ${cat.desc}`)
            .join('\n')
        )
        .setFooter({ text: 'Komutları kategorilere göre görüntüleyin' })
        .setTimestamp();

      i.reply({ embeds: [overview], components: [row] });
    },
  },

  // ============ /avatar ============
  {
    data: new SlashCommandBuilder().setName('avatar').setDescription('Avatar gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye')),
    async execute(i) {
      const u = i.options.getUser('uye') || i.user;
      i.reply({ embeds: [new EmbedBuilder().setTitle(u.tag).setImage(u.displayAvatarURL({ size: 1024 }))] });
    },
  },

  // ============ /userinfo ============
  {
    data: new SlashCommandBuilder().setName('userinfo').setDescription('Kullanıcı bilgisi.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye')),
    async execute(i) {
      const u = i.options.getUser('uye') || i.user;
      const m = await i.guild.members.fetch(u.id).catch(() => null);
      const embed = new EmbedBuilder()
        .setColor(config.embedColor).setTitle(u.tag)
        .setThumbnail(u.displayAvatarURL({ size: 256 }))
        .addFields(
          { name: 'ID', value: u.id, inline: true },
          { name: 'Bot?', value: u.bot ? 'Evet' : 'Hayır', inline: true },
          { name: 'Hesap', value: `<t:${Math.floor(u.createdTimestamp / 1000)}:R>`, inline: true }
        );
      if (m) embed.addFields(
        { name: 'Katıldı', value: `<t:${Math.floor(m.joinedTimestamp / 1000)}:R>`, inline: true },
        { name: 'Roller', value: m.roles.cache.filter((r) => r.id !== i.guild.id).map((r) => r).join(', ') || '-' }
      );
      i.reply({ embeds: [embed] });
    },
  },

  // ============ /serverinfo ============
  {
    data: new SlashCommandBuilder().setName('serverinfo').setDescription('Sunucu bilgisi.'),
    async execute(i) {
      const g = i.guild;
      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor).setTitle(g.name)
            .setThumbnail(g.iconURL({ size: 256 }))
            .addFields(
              { name: 'Üye', value: `${g.memberCount}`, inline: true },
              { name: 'Kanal', value: `${g.channels.cache.size}`, inline: true },
              { name: 'Rol', value: `${g.roles.cache.size}`, inline: true },
              { name: 'Kuruldu', value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>` }
            ),
        ],
      });
    },
  },

  // ============ /8ball ============
  {
    data: new SlashCommandBuilder().setName('8ball').setDescription('Sihirli top.')
      .addStringOption((o) => o.setName('soru').setDescription('Sorun').setRequired(true)),
    async execute(i) {
      const s = i.options.getString('soru');
      const answers = ['Kesinlikle evet.', 'Evet.', 'Belki.', 'Emin değilim.', 'Hayır.', 'Kesinlikle hayır.', 'Şüpheli.', 'Sonra tekrar sor.'];
      i.reply(`🎱 **Soru:** ${s}\n**Cevap:** ${answers[Math.floor(Math.random() * answers.length)]}`);
    },
  },

  // ============ /zar ============
  {
    data: new SlashCommandBuilder().setName('zar').setDescription('Zar atar.')
      .addIntegerOption((o) => o.setName('adet').setDescription('Kaç zar? (1-10)').setMinValue(1).setMaxValue(10)),
    async execute(i) {
      const n = i.options.getInteger('adet') || 1;
      const rolls = Array.from({ length: n }, () => Math.floor(Math.random() * 6) + 1);
      i.reply(`🎲 **${rolls.join(' + ')}** = **${rolls.reduce((a, b) => a + b, 0)}**`);
    },
  },

  // ============ /yazitura ============
  {
    data: new SlashCommandBuilder().setName('yazitura').setDescription('Yazı tura atar.'),
    async execute(i) { i.reply(Math.random() < 0.5 ? '🪙 **Yazı**' : '🪙 **Tura**'); },
  },

  // ============ /ship ============
  {
    data: new SlashCommandBuilder().setName('ship').setDescription('İki kişiyi ölçer.')
      .addUserOption((o) => o.setName('a').setDescription('Birinci').setRequired(true))
      .addUserOption((o) => o.setName('b').setDescription('İkinci').setRequired(true)),
    async execute(i) {
      const a = i.options.getUser('a'); const b = i.options.getUser('b');
      const p = Math.floor(Math.random() * 101);
      const bar = '❤️'.repeat(Math.round(p / 10)) + '🖤'.repeat(10 - Math.round(p / 10));
      i.reply(`**${a.username}** + **${b.username}** = **%${p}**\n${bar}`);
    },
  },

  // ============ /anket ============
  {
    data: new SlashCommandBuilder().setName('anket').setDescription('Anket başlatır.')
      .addStringOption((o) => o.setName('soru').setDescription('Soru').setRequired(true))
      .addStringOption((o) => o.setName('secenekler').setDescription('Virgülle ayır: elma,armut').setRequired(true)),
    async execute(i) {
      const soru = i.options.getString('soru');
      const opts = i.options.getString('secenekler').split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10);
      if (opts.length < 2) return i.reply({ content: 'En az 2 seçenek gir.', flags: MessageFlags.Ephemeral });
      const emojis = ['1️⃣','2️⃣','3️⃣','4️⃣','5️⃣','6️⃣','7️⃣','8️⃣','9️⃣','🔟'];
      const desc = opts.map((o, x) => `${emojis[x]} ${o}`).join('\n');
      const msg = await i.reply({ embeds: [new EmbedBuilder().setTitle(`📊 ${soru}`).setDescription(desc)], fetchReply: true });
      for (let k = 0; k < opts.length; k++) await msg.react(emojis[k]);
    },
  },

  // ============ /hatirlat ============
  {
    data: new SlashCommandBuilder().setName('hatirlat').setDescription('Hatırlatıcı kurar.')
      .addIntegerOption((o) => o.setName('dakika').setDescription('Kaç dk sonra?').setRequired(true).setMinValue(1))
      .addStringOption((o) => o.setName('mesaj').setDescription('Ne hatırlatayım?').setRequired(true)),
    async execute(i) {
      const dk = i.options.getInteger('dakika');
      const m = i.options.getString('mesaj');
      const at = Date.now() + dk * 60 * 1000;
      db.prepare('INSERT INTO reminders (user_id, channel_id, message, remind_at) VALUES (?, ?, ?, ?)')
        .run(i.user.id, i.channel.id, m, at);
      i.reply({ content: `⏰ ${dk} dakika sonra hatırlatacağım: **${m}**`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /hatirlatmalar ============
  {
    data: new SlashCommandBuilder()
      .setName('hatirlatmalar')
      .setDescription('Aktif hatırlatıcılarını listeler.')
      .setDMPermission(false),
    async execute(i) {
      const rows = db.prepare(
        'SELECT * FROM reminders WHERE user_id = ? AND remind_at > ? ORDER BY remind_at ASC'
      ).all(i.user.id, Date.now());

      if (!rows.length) {
        return i.reply({ content: 'Aktif hatırlatıcın yok.', flags: MessageFlags.Ephemeral });
      }

      const list = rows
        .slice(0, 20)
        .map((r) => `**#${r.id}** • <t:${Math.floor(r.remind_at / 1000)}:R>\n> ${r.message}`)
        .join('\n');

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`⏰ Hatırlatıcılarım (${rows.length})`)
            .setDescription(list),
        ],
        flags: MessageFlags.Ephemeral,
      });
    },
  },

  // ============ /hatirlat-sil ============
  {
    data: new SlashCommandBuilder()
      .setName('hatirlat-sil')
      .setDescription('Hatırlatıcını siler.')
      .addIntegerOption((o) => o.setName('id').setDescription('Hatırlatıcı ID').setRequired(true).setMinValue(1)),
    async execute(i) {
      const id = i.options.getInteger('id');
      const result = db.prepare(
        'DELETE FROM reminders WHERE id = ? AND user_id = ?'
      ).run(id, i.user.id);

      i.reply({
        content: result.changes
          ? `✅ #${id} numaralı hatırlatıcı silindi.`
          : 'Bu ID\'ye ait bir hatırlatıcın bulunamadı.',
        flags: MessageFlags.Ephemeral,
      });
    },
  },

  // ============ /davet ============
  {
    data: new SlashCommandBuilder()
      .setName('davet')
      .setDescription('Yeni üyeler için geçici davet bağlantısı oluşturur.')
      .addIntegerOption((o) =>
        o.setName('dakika').setDescription('Bağlantının geçerlilik süresi').setMinValue(5).setMaxValue(10080)
      )
      .addIntegerOption((o) =>
        o.setName('kullanim').setDescription('Kullanım sınırı (0 = sınırsız)').setMinValue(0).setMaxValue(100)
      )
      .setDMPermission(false),
    async execute(i) {
      if (!i.guild.members.me.permissions.has(PermissionFlagsBits.CreateInstantInvite)) {
        return i.reply({ content: 'Botun davet oluşturma yetkisi yok.', flags: MessageFlags.Ephemeral });
      }

      const minutes = i.options.getInteger('dakika') || 60;
      const uses = i.options.getInteger('kullanim') || 0;

      try {
        const invite = await i.channel.createInvite({
          maxAge: minutes * 60,
          maxUses: uses,
          unique: true,
          reason: `/${i.commandName} komutuyla oluşturuldu`,
        });
        i.reply({
          content: `🔗 Davet bağlantısı: ${invite.url}\n⏱️ Süre: **${minutes} dakika** • 👥 Kullanım: **${uses || 'Sınırsız'}**`,
          flags: MessageFlags.Ephemeral,
        });
      } catch {
        i.reply({ content: 'Davet bağlantısı oluşturulamadı.', flags: MessageFlags.Ephemeral });
      }
    },
  },

  // ============ /emoji ============
  {
    data: new SlashCommandBuilder()
      .setName('emoji')
      .setDescription('Sunucudaki özel emoji listesini gösterir.')
      .setDMPermission(false),
    async execute(i) {
      const emojis = [...i.guild.emojis.cache.values()];
      if (!emojis.length) {
        return i.reply({ content: 'Bu sunucuda özel emoji yok.', flags: MessageFlags.Ephemeral });
      }

      const animated = emojis.filter((emoji) => emoji.animated).length;
      const list = emojis
        .slice(0, 40)
        .map((emoji) => `${emoji} \`<:${emoji.name}:${emoji.id}>\``)
        .join(' ');

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`😄 Özel Emojiler (${emojis.length})`)
            .setDescription(list)
            .setFooter({ text: `Sabit: ${emojis.length - animated} • Hareketli: ${animated}` }),
        ],
      });
    },
  },

  // ============ /rolbilgi ============
  {
    data: new SlashCommandBuilder()
      .setName('rolbilgi')
      .setDescription('Bir rolün ayrıntılı bilgilerini gösterir.')
      .addRoleOption((o) => o.setName('rol').setDescription('Gösterilecek rol').setRequired(true))
      .setDMPermission(false),
    async execute(i) {
      const role = i.options.getRole('rol');
      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(role.color || config.embedColor)
            .setTitle(`🎭 ${role.name}`)
            .addFields(
              { name: 'ID', value: role.id, inline: true },
              { name: 'Üye', value: `${role.members.size}`, inline: true },
              { name: 'Konum', value: `${role.position}`, inline: true },
              { name: 'Renk', value: role.hexColor, inline: true },
              { name: 'Bahsedilebilir', value: role.mentionable ? 'Evet' : 'Hayır', inline: true },
              { name: 'Yöneticilerle Ayrı', value: role.managed ? 'Evet' : 'Hayır', inline: true }
            )
            .setTimestamp(),
        ],
      });
    },
  },

  // ============ /afk ============
  {
    data: new SlashCommandBuilder()
      .setName('afk')
      .setDescription('AFK durumuna geçer.')
      .addStringOption((o) => o.setName('sebep').setDescription('AFK sebebi')),
    async execute(i) {
      const reason = i.options.getString('sebep') || 'Şu anda müsait değil';
      db.prepare(`
        INSERT INTO afk (guild_id, user_id, message, since_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(guild_id, user_id) DO UPDATE SET
          message = excluded.message,
          since_at = excluded.since_at
      `).run(i.guild.id, i.user.id, reason, Date.now());

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xfee75c)
            .setDescription(`💤 **${i.user.tag}** AFK oldu.\n**Sebep:** ${reason}`),
        ],
      });
    },
  },

  // ============ /embed ============
  {
    data: new SlashCommandBuilder()
      .setName('embed')
      .setDescription('Özel bir embed mesajı gönderir.')
      .addChannelOption((o) => o.setName('kanal').setDescription('Gönderilecek kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption((o) => o.setName('baslik').setDescription('Embed başlığı').setRequired(true).setMaxLength(256))
      .addStringOption((o) => o.setName('mesaj').setDescription('Embed içeriği').setRequired(true).setMaxLength(4000))
      .addStringOption((o) => o.setName('renk').setDescription('Hex renk, örnek: #5865F2'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    async execute(i) {
      const channel = i.options.getChannel('kanal');
      const title = i.options.getString('baslik');
      const description = i.options.getString('mesaj');
      const hex = i.options.getString('renk')?.trim();
      let color = config.embedColor;

      if (hex) {
        const normalized = hex.replace(/^#/, '');
        if (!/^[0-9A-Fa-f]{6}$/.test(normalized)) {
          return i.reply({ content: 'Renk 6 haneli hex formatında olmalı: `#5865F2`', flags: MessageFlags.Ephemeral });
        }
        color = parseInt(normalized, 16);
      }

      await channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(color)
            .setTitle(title)
            .setDescription(description)
            .setFooter({ text: `${i.user.tag} tarafından gönderildi` })
            .setTimestamp(),
        ],
      });

      i.reply({ content: `✅ Embed mesajı ${channel} kanalına gönderildi.`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /aktiflik ============
  {
    data: new SlashCommandBuilder()
      .setName('aktiflik')
      .setDescription('Kullanıcının günlük/haftalık sohbet aktivitesini gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye')),
    async execute(i) {
      const user = i.options.getUser('uye') || i.user;
      const today = new Date();
      const weekAgo = new Date(today);
      weekAgo.setUTCDate(today.getUTCDate() - 6);
      const weekStart = weekAgo.toISOString().slice(0, 10);
      const todayKey = today.toISOString().slice(0, 10);

      const todayRow = db.prepare(
        'SELECT message_count FROM activity WHERE guild_id = ? AND user_id = ? AND day = ?'
      ).get(i.guild.id, user.id, todayKey);
      const weekRow = db.prepare(`
        SELECT COALESCE(SUM(message_count), 0) AS total
        FROM activity
        WHERE guild_id = ? AND user_id = ? AND day >= ?
      `).get(i.guild.id, user.id, weekStart);

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`💬 Aktivite — ${user.tag}`)
            .setThumbnail(user.displayAvatarURL())
            .addFields(
              { name: 'Bugün', value: `${todayRow?.message_count || 0} mesaj`, inline: true },
              { name: 'Son 7 gün', value: `${weekRow?.total || 0} mesaj`, inline: true }
            )
            .setTimestamp(),
        ],
      });
    },
  },

  // ============ /sohbet-top ============
  {
    data: new SlashCommandBuilder()
      .setName('sohbet-top')
      .setDescription('Son 7 günün en aktif sohbet kullanıcılarını sıralar.')
      .setDMPermission(false),
    async execute(i) {
      const weekAgo = new Date();
      weekAgo.setUTCDate(weekAgo.getUTCDate() - 6);
      const weekStart = weekAgo.toISOString().slice(0, 10);

      const rows = db.prepare(`
        SELECT user_id, SUM(message_count) AS total
        FROM activity
        WHERE guild_id = ? AND day >= ?
        GROUP BY user_id
        ORDER BY total DESC
        LIMIT 10
      `).all(i.guild.id, weekStart);

      if (!rows.length) {
        return i.reply({ content: 'Henüz aktivite verisi yok.', flags: MessageFlags.Ephemeral });
      }

      const medals = ['🥇', '🥈', '🥉'];
      const list = await Promise.all(rows.map(async (row, index) => {
        const member = await i.guild.members.fetch(row.user_id).catch(() => null);
        const name = member?.user.tag || row.user_id;
        return `${medals[index] || `**${index + 1}.**`} ${name} — **${row.total}** mesaj`;
      }));

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle('🏆 Sohbet Liderleri — Son 7 Gün')
            .setDescription(list.join('\n'))
            .setTimestamp(),
        ],
      });
    },
  },

  // ============ /dogumgunu ============
  {
    data: new SlashCommandBuilder()
      .setName('dogumgunu')
      .setDescription('Doğum günü tarihini kaydeder.')
      .addIntegerOption((o) => o.setName('gun').setDescription('Gün').setRequired(true).setMinValue(1).setMaxValue(31))
      .addIntegerOption((o) => o.setName('ay').setDescription('Ay').setRequired(true).setMinValue(1).setMaxValue(12))
      .addIntegerOption((o) => o.setName('yil').setDescription('Doğum yılı')),
    async execute(i) {
      const day = i.options.getInteger('gun');
      const month = i.options.getInteger('ay');
      const year = i.options.getInteger('yil');
      const date = new Date(Date.UTC(year || 2000, month - 1, day));
      if (date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
        return i.reply({ content: 'Geçerli bir tarih gir.', flags: MessageFlags.Ephemeral });
      }

      db.prepare(`
        INSERT INTO birthdays (guild_id, user_id, day, month, year)
        VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(guild_id, user_id) DO UPDATE SET
          day = excluded.day,
          month = excluded.month,
          year = excluded.year
      `).run(i.guild.id, i.user.id, day, month, year || null);

      i.reply({ content: `🎂 Doğum günün **${day}/${month}** olarak kaydedildi.`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /dogumgunleri ============
  {
    data: new SlashCommandBuilder()
      .setName('dogumgunleri')
      .setDescription('Sunucuda kayıtlı doğum günü tarihlerini listeler.')
      .setDMPermission(false),
    async execute(i) {
      const rows = db.prepare(
        'SELECT * FROM birthdays WHERE guild_id = ? ORDER BY month, day'
      ).all(i.guild.id);
      if (!rows.length) {
        return i.reply({ content: 'Kayıtlı doğum günü yok.', flags: MessageFlags.Ephemeral });
      }

      const list = rows.slice(0, 30).map((row) => {
        const age = row.year ? ` • ${new Date().getFullYear() - row.year} yaş` : '';
        return `<@${row.user_id}> — **${row.day}/${row.month}**${age}`;
      }).join('\n');

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xfee75c)
            .setTitle(`🎂 Doğum Günleri (${rows.length})`)
            .setDescription(list)
            .setTimestamp(),
        ],
      });
    },
  },

  // ============ /say ============
  {
    data: new SlashCommandBuilder().setName('say').setDescription('Sunucu istatistikleri.'),
    async execute(i) {
      const members = i.guild.memberCount;
      const warns = db.prepare('SELECT COUNT(*) as c FROM warns WHERE guild_id = ?').get(i.guild.id).c;
      const tickets = db.prepare('SELECT COUNT(*) as c FROM tickets WHERE guild_id = ?').get(i.guild.id).c;
      i.reply(`👥 Üye: **${members}**\n⚠️ Uyarı: **${warns}**\n🎫 Ticket: **${tickets}**`);
    },
  },

  // ============ /cevir ============
  {
    data: new SlashCommandBuilder().setName('cevir').setDescription('Çeviri yapar (Google).')
      .addStringOption((o) => o.setName('metin').setDescription('Metin').setRequired(true))
      .addStringOption((o) => o.setName('dil').setDescription('Hedef dil kodu (en, de, fr...)').setRequired(true)),
    async execute(i) {
      const metin = i.options.getString('metin');
      const dil = i.options.getString('dil');
      await i.deferReply();
      try {
        const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${dil}&dt=t&q=${encodeURIComponent(metin)}`);
        const data = await res.json();
        const out = data[0].map((x) => x[0]).join('');
        i.editReply(`🌐 **${dil}**: ${out}`);
      } catch {
        i.editReply('Çeviri başarısız.');
      }
    },
  },

  // ============ /rolmenu ============
  {
    data: new SlashCommandBuilder().setName('rolmenu').setDescription('Butonlu rol menüsü.')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
      const entries = Object.entries(config.roleMenu || {});
      if (!entries.length) return i.reply({ content: '`config.js` roleMenu boş.', flags: MessageFlags.Ephemeral });
      const rows = []; let row = new ActionRowBuilder();
      for (const [name, id] of entries) {
        if (row.components.length >= 5) { rows.push(row); row = new ActionRowBuilder(); }
        row.addComponents(new ButtonBuilder().setCustomId(`role_${id}`).setLabel(name).setStyle(ButtonStyle.Primary));
      }
      rows.push(row);
      i.reply({
        embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle('🎭 Rol Menüsü').setDescription('Butonlardan rol al/bırak.')],
        components: rows,
      });
    },
  },
];