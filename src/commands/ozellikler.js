const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
  MessageFlags,
} = require('discord.js');
const db = require('../database');
const config = require('../config');

const ephem = (content) => ({ content, flags: MessageFlags.Ephemeral });

module.exports = [
  {
    data: new SlashCommandBuilder().setName('ses-at').setDescription('Üyeyi sesli kanaldan çıkarır.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      if (!member?.voice.channel) return i.reply(ephem('Üye sesli kanalda değil.'));
      await member.voice.disconnect('Sesden atma komutu');
      i.reply(ephem(`✅ ${member} sesli kanaldan çıkarıldı.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('kanal-kopyala').setDescription('Mevcut metin kanalının kopyasını oluşturur.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(i) {
      if (!i.channel.isTextBased()) return i.reply(ephem('Bu kanal metin kanalı değil.'));
      const clone = await i.guild.channels.create({
        name: `${i.channel.name}-kopya`,
        type: i.channel.type,
        parent: i.channel.parentId,
        topic: i.channel.topic,
        nsfw: i.channel.nsfw,
        reason: 'Kanal kopyalama komutu',
      });
      i.reply(ephem(`✅ Kanal kopyalandı: ${clone}`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('uyari-temizle').setDescription('Bir üyenin tüm uyarılarını temizler.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const result = db.prepare(
        'DELETE FROM warns WHERE guild_id = ? AND user_id = ?'
      ).run(i.guild.id, user.id);
      i.reply(ephem(`✅ ${user.tag} için **${result.changes}** uyarı silindi.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('role-ver').setDescription('Üyeye rol verir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addRoleOption((o) => o.setName('rol').setDescription('Verilecek rol').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      const role = i.options.getRole('rol');
      if (!member) return i.reply(ephem('Üye bulunamadı.'));
      if (role.managed || role.id === i.guild.id || i.guild.members.me.roles.highest.comparePositionTo(role) <= 0)
        return i.reply(ephem('Bu rol verilemez.'));
      await member.roles.add(role);
      i.reply(ephem(`✅ ${member} kullanıcısına ${role} rolü verildi.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('role-al').setDescription('Üyenin rolünü alır.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addRoleOption((o) => o.setName('rol').setDescription('Alınacak rol').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      const role = i.options.getRole('rol');
      if (!member) return i.reply(ephem('Üye bulunamadı.'));
      await member.roles.remove(role);
      i.reply(ephem(`✅ ${member} kullanıcısından ${role} rolü kaldırıldı.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('nickname').setDescription('Üyenin takma adını değiştirir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addStringOption((o) => o.setName('isim').setDescription('Yeni takma ad').setRequired(true).setMaxLength(32))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      if (!member) return i.reply(ephem('Üye bulunamadı.'));
      await member.setNickname(i.options.getString('isim'));
      i.reply(ephem(`✅ Takma ad değiştirildi: ${member}`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('nickname-sifirla').setDescription('Üyenin takma adını sıfırlar.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      if (!member) return i.reply(ephem('Üye bulunamadı.'));
      await member.setNickname(null);
      i.reply(ephem(`✅ ${member} takma adı sıfırlandı.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('ses-tasi').setDescription('Üyeyi başka bir ses kanalına taşır.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addChannelOption((o) => o.setName('kanal').setDescription('Hedef kanal').addChannelTypes(ChannelType.GuildVoice).setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      if (!member?.voice.channel) return i.reply(ephem('Üye sesli kanalda değil.'));
      await member.voice.setChannel(i.options.getChannel('kanal'));
      i.reply(ephem(`✅ ${member} başka kanala taşındı.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('ses-mute').setDescription('Üyeyi ses kanalında susturur.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      if (!member?.voice.channel) return i.reply(ephem('Üye sesli kanalda değil.'));
      await member.voice.setMute(true);
      i.reply(ephem(`✅ ${member} sesli kanalda susturuldu.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('ses-mute-ac').setDescription('Üyenin ses susturmasını kaldırır.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      if (!member?.voice.channel) return i.reply(ephem('Üye sesli kanalda değil.'));
      await member.voice.setMute(false);
      i.reply(ephem(`✅ ${member} sesli susturması kaldırıldı.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('kanal-bilgi').setDescription('Kanal ayrıntılarını gösterir.')
      .addChannelOption((o) => o.setName('kanal').setDescription('Kanal')),
    async execute(i) {
      const channel = i.options.getChannel('kanal') || i.channel;
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`📌 ${channel.name}`)
        .addFields({ name: 'ID', value: channel.id, inline: true }, { name: 'Tür', value: channel.type.toString(), inline: true }, { name: 'Kategori', value: channel.parent?.name || '-', inline: true })] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('emoji-ekle').setDescription('Bağlantıdan özel emoji ekler.')
      .addStringOption((o) => o.setName('ad').setDescription('Emoji adı').setRequired(true).setMaxLength(32))
      .addStringOption((o) => o.setName('link').setDescription('PNG/GIF bağlantısı').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions),
    async execute(i) {
      try {
        const emoji = await i.guild.emojis.create({ attachment: i.options.getString('link'), name: i.options.getString('ad') });
        i.reply(ephem(`✅ Emoji eklendi: ${emoji}`));
      } catch {
        i.reply(ephem('Emoji eklenemedi. Link ve yetkiyi kontrol et.'));
      }
    },
  },
  {
    data: new SlashCommandBuilder().setName('emoji-sil').setDescription('Özel emoji siler.')
      .addStringOption((o) => o.setName('emoji').setDescription('Emoji adı veya ID').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions),
    async execute(i) {
      const value = i.options.getString('emoji');
      const id = value.match(/\d{15,}/)?.[0] || i.guild.emojis.cache.find((e) => e.name === value)?.id;
      const emoji = id ? i.guild.emojis.cache.get(id) : null;
      if (!emoji) return i.reply(ephem('Emoji bulunamadı.'));
      await emoji.delete();
      i.reply(ephem('✅ Emoji silindi.'));
    },
  },
  {
    data: new SlashCommandBuilder().setName('ban-bilgi').setDescription('Bir kullanıcı ban kaydını sorgular.')
      .addStringOption((o) => o.setName('id').setDescription('Kullanıcı ID').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(i) {
      try {
        const ban = await i.guild.bans.fetch(i.options.getString('id'));
        i.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setTitle('🔨 Ban Bilgisi').addFields(
          { name: 'Kullanıcı', value: ban.user.tag, inline: true }, { name: 'Sebep', value: ban.reason || 'Belirtilmedi', inline: true })] });
      } catch { i.reply(ephem('Kullanıcı banlı değil.')); }
    },
  },
  {
    data: new SlashCommandBuilder().setName('uyelik-suresi').setDescription('Üyenin sunucuya katılma süresini gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye')),
    async execute(i) {
      const user = i.options.getUser('uye') || i.user;
      const member = await i.guild.members.fetch(user.id).catch(() => null);
      if (!member) return i.reply(ephem('Üye bulunamadı.'));
      i.reply(ephem(`<@${user.id}> <t:${Math.floor(member.joinedTimestamp / 1000)}:R> sunucuya katıldı.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('sunucu-ikon').setDescription('Sunucu ikonunu gösterir.')
      .setDMPermission(false),
    async execute(i) {
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(i.guild.name).setImage(i.guild.iconURL({ size: 1024 }) || null)] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('davetler').setDescription('Aktif davetleri listeler.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    async execute(i) {
      const invites = await i.guild.invites.fetch();
      if (!invites.size) return i.reply(ephem('Aktif davet yok.'));
      const list = invites.first(15).map((x) => `[\`${x.code}\`](${x.url}) — ${x.uses}/${x.maxUses || '∞'} • ${x.inviter?.tag || 'Bilinmiyor'}`).join('\n');
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`🔗 Aktif Davetler (${invites.size})`).setDescription(list)], flags: MessageFlags.Ephemeral });
    },
  },
  {
    data: new SlashCommandBuilder().setName('bot-bilgi').setDescription('Bot sürüm ve çalışma bilgisini gösterir.')
      .setDMPermission(false),
    async execute(i) {
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`🤖 ${i.client.user.tag}`)
        .addFields({ name: 'Sürüm', value: 'Discord.js 14', inline: true }, { name: 'Node.js', value: process.version, inline: true }, { name: 'Çalışma', value: `${Math.floor(process.uptime() / 60)} dakika`, inline: true })] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('kanal-listesi').setDescription('Sunucudaki kanalları listeler.')
      .setDMPermission(false),
    async execute(i) {
      const channels = i.guild.channels.cache.filter((c) => c.isTextBased()).map((c) => c).slice(0, 30);
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`📋 Kanal Listesi (${channels.length})`).setDescription(channels.join('\n'))], flags: MessageFlags.Ephemeral });
    },
  },
  {
    data: new SlashCommandBuilder().setName('rol-listesi').setDescription('Sunucudaki rolleri listeler.')
      .setDMPermission(false),
    async execute(i) {
      const roles = i.guild.roles.cache.filter((r) => r.id !== i.guild.id).sort((a, b) => b.position - a.position).first(30);
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`🎭 Roller (${roles.length})`).setDescription(roles.map((r) => r).join(' • '))] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('rastgele-sayi').setDescription('Belirtilen aralıkta rastgele sayı üretir.')
      .addIntegerOption((o) => o.setName('min').setDescription('Minimum').setRequired(true))
      .addIntegerOption((o) => o.setName('max').setDescription('Maksimum').setRequired(true)),
    async execute(i) {
      const min = i.options.getInteger('min');
      const max = i.options.getInteger('max');
      if (max < min) return i.reply(ephem('Maksimum değer minimumdan küçük olamaz.'));
      i.reply(`🎲 Rastgele sayı: **${Math.floor(Math.random() * (max - min + 1)) + min}**`);
    },
  },
  {
    data: new SlashCommandBuilder().setName('rastgele-uye').setDescription('Sunucudan rastgele bir üye seçer.')
      .setDMPermission(false),
    async execute(i) {
      const members = i.guild.members.cache.filter((m) => !m.user.bot);
      if (!members.size) return i.reply(ephem('Uygun üye bulunamadı.'));
      i.reply(`🎯 Seçilen üye: ${members.random()}`);
    },
  },
  {
    data: new SlashCommandBuilder().setName('sec').setDescription('Virgülle ayırarak rastgele seçenek seçer.')
      .addStringOption((o) => o.setName('secenekler').setDescription('Elma, armut, muz').setRequired(true).setMaxLength(500)),
    async execute(i) {
      const options = i.options.getString('secenekler').split(',').map((x) => x.trim()).filter(Boolean);
      if (!options.length) return i.reply(ephem('En az bir seçenek gir.'));
      i.reply(`✨ Seçilen: **${options[Math.floor(Math.random() * options.length)]}**`);
    },
  },
  {
    data: new SlashCommandBuilder().setName('ters-yaz').setDescription('Metni tersten yazar.')
      .addStringOption((o) => o.setName('metin').setDescription('Metin').setRequired(true).setMaxLength(500)),
    async execute(i) {
      i.reply(i.options.getString('metin').split('').reverse().join(''));
    },
  },
  {
    data: new SlashCommandBuilder().setName('buyuk-yaz').setDescription('Metni büyük harfe çevirir.')
      .addStringOption((o) => o.setName('metin').setDescription('Metin').setRequired(true).setMaxLength(500)),
    async execute(i) { i.reply(i.options.getString('metin').toLocaleUpperCase('tr-TR')); },
  },
  {
    data: new SlashCommandBuilder().setName('kucuk-yaz').setDescription('Metni küçük harfe çevirir.')
      .addStringOption((o) => o.setName('metin').setDescription('Metin').setRequired(true).setMaxLength(500)),
    async execute(i) { i.reply(i.options.getString('metin').toLocaleLowerCase('tr-TR')); },
  },
  {
    data: new SlashCommandBuilder().setName('karakter-say').setDescription('Metnin karakter sayısını hesaplar.')
      .addStringOption((o) => o.setName('metin').setDescription('Metin').setRequired(true).setMaxLength(1000)),
    async execute(i) {
      const text = i.options.getString('metin');
      i.reply(ephem(`🔢 **${text.length}** karakter, **${text.trim().split(/\s+/).filter(Boolean).length}** kelime.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('base64-sifrele').setDescription('Metni Base64 olarak şifreler.')
      .addStringOption((o) => o.setName('metin').setDescription('Metin').setRequired(true).setMaxLength(1000)),
    async execute(i) { i.reply(ephem(Buffer.from(i.options.getString('metin'), 'utf8').toString('base64'))); },
  },
  {
    data: new SlashCommandBuilder().setName('base64-coz').setDescription('Base64 metnini çözer.')
      .addStringOption((o) => o.setName('metin').setDescription('Base64 metni').setRequired(true).setMaxLength(1500)),
    async execute(i) {
      try { i.reply(ephem(Buffer.from(i.options.getString('metin'), 'base64').toString('utf8'))); }
      catch { i.reply(ephem('Geçerli Base64 metni gir.')); }
    },
  },
  {
    data: new SlashCommandBuilder().setName('kullanici-id').setDescription('Belirtilen kullanıcı ID ve hesap bilgilerini gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true)),
    async execute(i) {
      const user = i.options.getUser('uye');
      i.reply(ephem(`🆔 **${user.tag}:** \`${user.id}\``));
    },
  },
  {
    data: new SlashCommandBuilder().setName('timestamp').setDescription('Discord zaman biçimi oluşturur.')
      .addStringOption((o) => o.setName('tarih').setDescription('ISO tarih, örnek: 2026-12-31T20:00:00Z').setRequired(true)),
    async execute(i) {
      const time = new Date(i.options.getString('tarih')).getTime();
      if (!Number.isFinite(time)) return i.reply(ephem('Geçerli tarih gir.'));
      i.reply(ephem(`Discord: \`<t:${Math.floor(time / 1000)}:F>\`\nGörüntü: <t:${Math.floor(time / 1000)}:F>`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('kanal-aciklama').setDescription('Kanal açıklamasını değiştirir.')
      .addStringOption((o) => o.setName('aciklama').setDescription('Yeni kanal açıklaması').setRequired(true).setMaxLength(1024))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(i) {
      if (!i.channel.isTextBased()) return i.reply(ephem('Bu kanal metin kanalı değil.'));
      await i.channel.setTopic(i.options.getString('aciklama'));
      i.reply(ephem('✅ Kanal açıklaması güncellendi.'));
    },
  },
  {
    data: new SlashCommandBuilder().setName('kanal-yedekle').setDescription('Kanal adını, konusu ve yavaş modunu gösterir.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(i) {
      i.reply(ephem(`**Kanal:** ${i.channel.name}\n**ID:** ${i.channel.id}\n**Konusu:** ${i.channel.topic || '-'}\n**Slowmode:** ${i.channel.rateLimitPerUser || 0}sn`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('uye-sayisi').setDescription('Sunucu üye ve bot sayısını gösterir.')
      .setDMPermission(false),
    async execute(i) {
      const members = i.guild.members.cache;
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`👥 ${i.guild.name}`)
        .addFields({ name: 'Toplam', value: `${i.guild.memberCount}`, inline: true }, { name: 'Gerçek Üye', value: `${members.filter((m) => !m.user.bot).size}`, inline: true }, { name: 'Bot', value: `${members.filter((m) => m.user.bot).size}`, inline: true })] });
    },
  },
  {
    data: new SlashCommandBuilder().setName('cevrimici').setDescription('Çevrimiçi üyeleri sayar.')
      .setDMPermission(false),
    async execute(i) {
      const counts = i.guild.presences?.cache?.reduce((acc, p) => {
        if (p.status !== 'offline') acc++;
        return acc;
      }, 0) || 0;
      i.reply(`🟢 Şu anda **${counts}** üyenin çevrimiçi durumu görülüyor.`);
    },
  },
  {
    data: new SlashCommandBuilder().setName('gorevli-rolleri').setDescription('Yöneticisi veya yetkilisi olan kullanıcıları listeler.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    async execute(i) {
      const staff = i.guild.members.cache.filter((m) =>
        !m.user.bot && (m.permissions.has(PermissionFlagsBits.Administrator) || m.permissions.has(PermissionFlagsBits.ManageGuild))
      ).first(30);
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`🛡️ Yetkililer (${staff.size || staff.length})`)
        .setDescription(staff.map((m) => m).join('\n') || 'Yetkili bulunamadı.')], flags: MessageFlags.Ephemeral });
    },
  },
  {
    data: new SlashCommandBuilder().setName('sunucu-tarih').setDescription('Sunucunun kurulum tarihini gösterir.')
      .setDMPermission(false),
    async execute(i) {
      i.reply(`📅 **${i.guild.name}** <t:${Math.floor(i.guild.createdTimestamp / 1000)}:R> kuruldu.`);
    },
  },
  {
    data: new SlashCommandBuilder().setName('uyari-say').setDescription('Bir üyenin toplam uyarı sayısını gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true)),
    async execute(i) {
      const user = i.options.getUser('uye');
      const row = db.prepare('SELECT COUNT(*) AS c FROM warns WHERE guild_id = ? AND user_id = ?').get(i.guild.id, user.id);
      i.reply(ephem(`⚠️ ${user.tag} için **${row.c}** uyarı bulunuyor.`));
    },
  },
  {
    data: new SlashCommandBuilder().setName('uyelik-kontrol').setDescription('Üyenin sunucuda olup olmadığını kontrol eder.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true)),
    async execute(i) {
      const member = await i.guild.members.fetch(i.options.getUser('uye').id).catch(() => null);
      i.reply(ephem(member ? `✅ Üye sunucuda: ${member}` : '❌ Üye sunucuda değil.'));
    },
  },
  {
    data: new SlashCommandBuilder().setName('hesap-tarih').setDescription('Kullanıcının Discord hesap açılış tarihini gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true)),
    async execute(i) {
      const user = i.options.getUser('uye');
      i.reply(`📅 **${user.tag}** hesabı <t:${Math.floor(user.createdTimestamp / 1000)}:R> oluşturmuş.`);
    },
  },
  {
    data: new SlashCommandBuilder().setName('sunucu-ozet').setDescription('Sunucu kanallar, roller ve üyeler özetini verir.')
      .setDMPermission(false),
    async execute(i) {
      i.reply({ embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle(`📊 ${i.guild.name}`)
        .addFields({ name: 'Üye', value: `${i.guild.memberCount}`, inline: true }, { name: 'Kanal', value: `${i.guild.channels.cache.size}`, inline: true }, { name: 'Rol', value: `${i.guild.roles.cache.size}`, inline: true }, { name: 'Emoji', value: `${i.guild.emojis.cache.size}`, inline: true })] });
    },
  },
];
