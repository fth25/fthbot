const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType, MessageFlags } = require('discord.js');
const db = require('../database');

// ============ MUTE ROL YARDIMCISI ============
async function getOrCreateMuteRole(guild) {
  let role = guild.roles.cache.find((r) => r.name === 'Muted');
  if (!role) {
    role = await guild.roles.create({
      name: 'Muted',
      color: 0x808080,
      permissions: [],
      reason: 'Mute sistemi için otomatik oluşturuldu',
    });

    // Tüm kanallarda yazma iznini kaldır
    for (const channel of guild.channels.cache.values()) {
      try {
        await channel.permissionOverwrites.edit(role, {
          SendMessages: false,
          SendMessagesInThreads: false,
          CreatePublicThreads: false,
          CreatePrivateThreads: false,
          AddReactions: false,
          Speak: false,
          Stream: false,
          Connect: false,
        });
      } catch {}
    }
  }
  return role;
}

module.exports = [
  // ============ /mute ============
  {
    data: new SlashCommandBuilder()
      .setName('mute')
      .setDescription('Bir üyeyi geçici olarak susturur (rol ile, sunucu geneli).')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addIntegerOption((o) =>
        o.setName('sure').setDescription('Süre (dakika) - 0 = süresiz').setRequired(true).setMinValue(0)
      )
      .addStringOption((o) => o.setName('sebep').setDescription('Sebep'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const minutes = i.options.getInteger('sure');
      const reason = i.options.getString('sebep') || 'Belirtilmedi';

      const member = await i.guild.members.fetch(user.id).catch(() => null);
      if (!member) return i.reply({ content: 'Üye bulunamadı.', flags: MessageFlags.Ephemeral });
      if (!member.moderatable) return i.reply({ content: 'Bu üyeyi susturamam (rolü çok yüksek).', flags: MessageFlags.Ephemeral });

      await i.deferReply();

      const muteRole = await getOrCreateMuteRole(i.guild);
      await member.roles.add(muteRole, `Mute: ${reason}`).catch(() => {});

      const expiresAt = minutes > 0 ? Date.now() + minutes * 60 * 1000 : null;

      // Aynı kullanıcının eski mute kayıtlarını sil
      db.prepare('DELETE FROM mutes WHERE guild_id = ? AND user_id = ?').run(i.guild.id, user.id);

      db.prepare(`
        INSERT INTO mutes (guild_id, user_id, mod_id, reason, role_id, created_at, expires_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(i.guild.id, user.id, i.user.id, reason, muteRole.id, Date.now(), expiresAt);

      // Kullanıcıya DM
      await user.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('🔇 Susturuldunuz')
            .setDescription(
              `**${i.guild.name}** sunucusunda susturuldunuz.\n\n` +
              `📝 **Sebep:** ${reason}\n` +
              `⏰ **Süre:** ${minutes > 0 ? `${minutes} dakika` : 'Süresiz'}\n` +
              `🛡️ **Yetkili:** ${i.user.tag}`
            )
            .setTimestamp(),
        ],
      }).catch(() => {});

      // Log
      const settings = require('../utils/settings');
      const logId = settings.get(i.guild.id, 'log_channel');
      if (logId) {
        const log = i.guild.channels.cache.get(logId);
        if (log) {
          log.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle('🔇 Üye Susturuldu')
                .setDescription(`${user} (\`${user.tag}\`)`)
                .addFields(
                  { name: 'Süre', value: minutes > 0 ? `${minutes} dk` : 'Süresiz', inline: true },
                  { name: 'Sebep', value: reason, inline: true },
                  { name: 'Yetkili', value: `${i.user}`, inline: true }
                )
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp(),
            ],
          }).catch(() => {});
        }
      }

      return i.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setDescription(
              `🔇 **${user.tag}** susturuldu.\n` +
              `**Süre:** ${minutes > 0 ? `${minutes} dakika` : 'Süresiz'}\n` +
              `**Sebep:** ${reason}`
            ),
        ],
      });
    },
  },

  // ============ /unmute ============
  {
    data: new SlashCommandBuilder()
      .setName('unmute')
      .setDescription('Bir üyenin susturmasını kaldırır.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const mute = db.prepare('SELECT * FROM mutes WHERE guild_id = ? AND user_id = ?').get(i.guild.id, user.id);

      if (!mute) return i.reply({ content: 'Bu üye susturulmamış.', flags: MessageFlags.Ephemeral });

      const member = await i.guild.members.fetch(user.id).catch(() => null);
      if (!member) return i.reply({ content: 'Üye sunucuda değil.', flags: MessageFlags.Ephemeral });

      await member.roles.remove(mute.role_id, 'Unmute').catch(() => {});
      db.prepare('DELETE FROM mutes WHERE id = ?').run(mute.id);

      await user.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle('🔊 Susturmanız Kaldırıldı')
            .setDescription(`**${i.guild.name}** sunucusundaki susturmanız kaldırıldı.`)
            .setTimestamp(),
        ],
      }).catch(() => {});

      const settings = require('../utils/settings');
      const logId = settings.get(i.guild.id, 'log_channel');
      if (logId) {
        const log = i.guild.channels.cache.get(logId);
        if (log) {
          log.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle('🔊 Susturma Kaldırıldı')
                .setDescription(`${user} (\`${user.tag}\`)`)
                .addFields({ name: 'Yetkili', value: `${i.user}`, inline: true })
                .setTimestamp(),
            ],
          }).catch(() => {});
        }
      }

      return i.reply({ content: `🔊 **${user.tag}** susturması kaldırıldı.` });
    },
  },

  // ============ /mutelist ============
  {
    data: new SlashCommandBuilder()
      .setName('mutelist')
      .setDescription('Susturulmuş üyeleri listeler.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const rows = db.prepare('SELECT * FROM mutes WHERE guild_id = ? ORDER BY created_at DESC').all(i.guild.id);
      if (!rows.length) return i.reply({ content: 'Susturulmuş üye yok.', flags: MessageFlags.Ephemeral });

      const list = rows.map((r, x) => {
        const time = r.expires_at
          ? `<t:${Math.floor(r.expires_at / 1000)}:R>`
          : 'Süresiz';
        return `**${x + 1}.** <@${r.user_id}> — ${time}\n> Sebep: ${r.reason}`;
      }).join('\n');

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle(`🔇 Susturulmuş Üyeler (${rows.length})`)
            .setDescription(list),
        ],
        flags: MessageFlags.Ephemeral,
      });
    },
  },

  // ============ /ban ============
  {
    data: new SlashCommandBuilder().setName('ban').setDescription('Bir üyeyi yasaklar.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Sebep'))
      .addIntegerOption((o) => o.setName('mesajsil').setDescription('Kaç günlük mesajı sil? (0-7)').setMinValue(0).setMaxValue(7))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const reason = i.options.getString('sebep') || 'Belirtilmedi';
      const days = i.options.getInteger('mesajsil') || 0;
      const m = await i.guild.members.fetch(user.id).catch(() => null);
      if (!m) return i.reply({ content: 'Üye bulunamadı.', flags: MessageFlags.Ephemeral });
      if (!m.bannable) return i.reply({ content: 'Banlayamam.', flags: MessageFlags.Ephemeral });
      await m.ban({ reason, deleteMessageSeconds: days * 86400 });
      i.reply({ embeds: [new EmbedBuilder().setColor(0xed4245).setDescription(`🔨 **${user.tag}** yasaklandı.\n**Sebep:** ${reason}${days ? `\n**Son ${days} günlük mesajı silindi.**` : ''}`)] });
    },
  },

  // ============ /unban ============
  {
    data: new SlashCommandBuilder().setName('unban').setDescription('Ban kaldırır.')
      .addStringOption((o) => o.setName('id').setDescription('Kullanıcı ID').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Sebep'))
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(i) {
      const id = i.options.getString('id');
      const reason = i.options.getString('sebep') || 'Belirtilmedi';
      try { await i.guild.members.unban(id, reason); i.reply(`✅ \`${id}\` banı kaldırıldı.`); }
      catch { i.reply({ content: 'Ban bulunamadı.', flags: MessageFlags.Ephemeral }); }
    },
  },

  // ============ /banlist ============
  {
    data: new SlashCommandBuilder().setName('banlist').setDescription('Yasaklı üyeleri listeler.')
      .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    async execute(i) {
      const bans = await i.guild.bans.fetch();
      if (!bans.size) return i.reply({ content: 'Yasaklı üye yok.', flags: MessageFlags.Ephemeral });
      const list = bans.first(20).map((b, x) => `**${x + 1}.** \`${b.user.tag}\` (${b.user.id})\n> ${b.reason || 'Sebep yok'}`).join('\n');
      i.reply({
        embeds: [new EmbedBuilder().setColor(0xed4245).setTitle(`🔨 Yasaklı Üyeler (${bans.size})`).setDescription(list.slice(0, 4000))],
        flags: MessageFlags.Ephemeral,
      });
    },
  },

  // ============ /kick ============
  {
    data: new SlashCommandBuilder().setName('kick').setDescription('Bir üyeyi atar.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Sebep'))
      .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const reason = i.options.getString('sebep') || 'Belirtilmedi';
      const m = await i.guild.members.fetch(user.id).catch(() => null);
      if (!m) return i.reply({ content: 'Üye bulunamadı.', flags: MessageFlags.Ephemeral });
      if (!m.kickable) return i.reply({ content: 'Atamam.', flags: MessageFlags.Ephemeral });
      await m.kick(reason);
      i.reply({ embeds: [new EmbedBuilder().setColor(0xffa500).setDescription(`👢 **${user.tag}** atıldı.\n**Sebep:** ${reason}`)] });
    },
  },

  // ============ /timeout ============
  {
    data: new SlashCommandBuilder().setName('timeout').setDescription('Bir üyeyi Discord timeout ile susturur.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addIntegerOption((o) => o.setName('dakika').setDescription('Kaç dk? (1-10080)').setRequired(true).setMinValue(1).setMaxValue(10080))
      .addStringOption((o) => o.setName('sebep').setDescription('Sebep'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const dk = i.options.getInteger('dakika');
      const reason = i.options.getString('sebep') || 'Belirtilmedi';
      const m = await i.guild.members.fetch(user.id).catch(() => null);
      if (!m) return i.reply({ content: 'Üye bulunamadı.', flags: MessageFlags.Ephemeral });
      if (!m.moderatable) return i.reply({ content: 'Susturamam.', flags: MessageFlags.Ephemeral });
      await m.timeout(dk * 60 * 1000, reason);
      i.reply({ embeds: [new EmbedBuilder().setColor(0xfee75c).setDescription(`🔇 **${user.tag}** ${dk} dk timeout aldı.\n**Sebep:** ${reason}`)] });
    },
  },

  // ============ /untimeout ============
  {
    data: new SlashCommandBuilder().setName('untimeout').setDescription('Timeout kaldırır.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const m = await i.guild.members.fetch(user.id).catch(() => null);
      if (!m) return i.reply({ content: 'Üye bulunamadı.', flags: MessageFlags.Ephemeral });
      await m.timeout(null);
      i.reply(`✅ **${user.tag}** timeout kaldırıldı.`);
    },
  },

  // ============ /voicekick ============
  {
    data: new SlashCommandBuilder().setName('voicekick').setDescription('Üyeyi sesli kanaldan atar.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.MoveMembers),
    async execute(i) {
      const user = i.options.getUser('uye');
      const m = await i.guild.members.fetch(user.id).catch(() => null);
      if (!m) return i.reply({ content: 'Üye bulunamadı.', flags: MessageFlags.Ephemeral });
      if (!m.voice.channel) return i.reply({ content: 'Üye sesli kanalda değil.', flags: MessageFlags.Ephemeral });
      await m.voice.disconnect('Voice kick');
      i.reply(`🔊 **${user.tag}** sesli kanaldan atıldı.`);
    },
  },

  // ============ /purge ============
  {
    data: new SlashCommandBuilder().setName('purge').setDescription('Toplu mesaj siler.')
      .addIntegerOption((o) => o.setName('adet').setDescription('1-100').setRequired(true).setMinValue(1).setMaxValue(100))
      .addUserOption((o) => o.setName('kullanici').setDescription('Sadece bu kullanıcının mesajları'))
      .addBooleanOption((o) => o.setName('bot').setDescription('Sadece bot mesajları'))
      .addBooleanOption((o) => o.setName('link').setDescription('Sadece link içerenler'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    async execute(i) {
      const n = i.options.getInteger('adet');
      const u = i.options.getUser('kullanici');
      const onlyBot = i.options.getBoolean('bot');
      const onlyLink = i.options.getBoolean('link');
      await i.deferReply({ flags: MessageFlags.Ephemeral });

      const msgs = await i.channel.messages.fetch({ limit: 100 });
      let filtered = [...msgs.values()].slice(0, n);

      if (u) filtered = filtered.filter((m) => m.author.id === u.id);
      if (onlyBot) filtered = filtered.filter((m) => m.author.bot);
      if (onlyLink) filtered = filtered.filter((m) => /(https?:\/\/[^\s]+)/i.test(m.content));

      filtered = filtered.slice(0, n);

      if (!filtered.length) return i.editReply('Silinecek mesaj bulunamadı.');

      const deleted = await i.channel.bulkDelete(filtered, true).catch(() => null);
      i.editReply(`🗑️ **${deleted?.size || 0}** mesaj silindi.`);
    },
  },

  // ============ /nuke ============
  {
    data: new SlashCommandBuilder().setName('nuke').setDescription('Kanalı sıfırlar.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(i) {
      const pos = i.channel.position;
      const clone = await i.channel.clone();
      await i.channel.delete().catch(() => {});
      await clone.setPosition(pos).catch(() => {});
      clone.send('💥 **Kanal sıfırlandı.**').catch(() => {});
    },
  },

  // ============ /slowmode ============
  {
    data: new SlashCommandBuilder().setName('slowmode').setDescription('Yavaşlatma.')
      .addIntegerOption((o) => o.setName('saniye').setDescription('0 = kapat').setRequired(true).setMinValue(0).setMaxValue(21600))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(i) {
      const s = i.options.getInteger('saniye');
      await i.channel.setRateLimitPerUser(s);
      i.reply(s === 0 ? '✅ Slowmode kapatıldı.' : `✅ Slowmode: **${s}sn**`);
    },
  },

  // ============ /lock ============
  {
    data: new SlashCommandBuilder().setName('lock').setDescription('Kanalı kilitler/açar.')
      .addStringOption((o) => o.setName('durum').setDescription('lock/unlock').setRequired(true)
        .addChoices({ name: 'Kilit', value: 'lock' }, { name: 'Aç', value: 'unlock' }))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
    async execute(i) {
      const d = i.options.getString('durum');
      await i.channel.permissionOverwrites.edit(i.guild.roles.everyone, {
        SendMessages: d === 'lock' ? false : null,
      });
      i.reply(d === 'lock' ? '🔒 Kanal kilitlendi.' : '🔓 Kanal açıldı.');
    },
  },

  // ============ /warn ============
  {
    data: new SlashCommandBuilder().setName('warn').setDescription('Uyarı sistemi.')
      .addSubcommand((s) => s.setName('ver').setDescription('Uyarı verir.')
        .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
        .addStringOption((o) => o.setName('sebep').setDescription('Sebep').setRequired(true)))
      .addSubcommand((s) => s.setName('liste').setDescription('Uyarıları listeler.')
        .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true)))
      .addSubcommand((s) => s.setName('sil').setDescription('Tek uyarı siler.')
        .addIntegerOption((o) => o.setName('id').setDescription('Uyarı ID').setRequired(true)))
      .addSubcommand((s) => s.setName('temizle').setDescription('Tüm uyarıları siler.')
        .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true)))
      .addSubcommand((s) => s.setName('ayarla').setDescription('X uyarı = Y ceza kuralı ekle.')
        .addIntegerOption((o) => o.setName('sayi').setDescription('Uyarı sayısı').setRequired(true).setMinValue(1))
        .addStringOption((o) => o.setName('ceza').setDescription('Ceza türü').setRequired(true)
          .addChoices(
            { name: 'Timeout', value: 'timeout' },
            { name: 'Kick', value: 'kick' },
            { name: 'Ban', value: 'ban' }
          ))
        .addIntegerOption((o) => o.setName('sure').setDescription('Timeout için dakika')))
      .addSubcommand((s) => s.setName('kurallar').setDescription('Ceza kurallarını listeler.'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    async execute(i) {
      const sub = i.options.getSubcommand();
      const gid = i.guild.id;

      if (sub === 'ver') {
        const user = i.options.getUser('uye');
        const reason = i.options.getString('sebep');
        db.prepare('INSERT INTO warns (guild_id, user_id, mod_id, reason, created_at) VALUES (?, ?, ?, ?, ?)')
          .run(gid, user.id, i.user.id, reason, Date.now());

        const count = db.prepare('SELECT COUNT(*) as c FROM warns WHERE guild_id = ? AND user_id = ?').get(gid, user.id).c;
        const rule = db.prepare('SELECT * FROM warn_actions WHERE guild_id = ? AND warn_count = ?').get(gid, count);
        let punishment = '';
        const m = await i.guild.members.fetch(user.id).catch(() => null);

        if (rule && m) {
          try {
            if (rule.action === 'timeout' && m.moderatable) {
              const mins = rule.duration_minutes || 60;
              await m.timeout(mins * 60 * 1000, `Otomatik ceza: ${count} uyarı`);
              punishment = `\n🔇 **Otomatik ceza:** ${mins} dk timeout`;
            } else if (rule.action === 'kick' && m.kickable) {
              await m.kick(`Otomatik ceza: ${count} uyarı`);
              punishment = `\n👢 **Otomatik ceza:** Kick`;
            } else if (rule.action === 'ban' && m.bannable) {
              await m.ban({ reason: `Otomatik ceza: ${count} uyarı` });
              punishment = `\n🔨 **Otomatik ceza:** Ban`;
            }
          } catch {}
        }

        return i.reply({
          embeds: [new EmbedBuilder()
            .setColor(0xfee75c)
            .setDescription(`⚠️ **${user.tag}** uyarıldı.\n**Sebep:** ${reason}\n**Toplam:** ${count}${punishment}`)],
        });
      }

      if (sub === 'liste') {
        const user = i.options.getUser('uye');
        const rows = db.prepare('SELECT * FROM warns WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC').all(gid, user.id);
        if (!rows.length) return i.reply({ content: `${user.tag} için uyarı yok.`, flags: MessageFlags.Ephemeral });
        const list = rows.map((r) => `**#${r.id}** — ${r.reason} — <@${r.mod_id}> • <t:${Math.floor(r.created_at / 1000)}:R>`).join('\n').slice(0, 4000);
        return i.reply({
          embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle(`⚠️ ${user.tag} — Uyarılar (${rows.length})`).setDescription(list)],
        });
      }

      if (sub === 'sil') {
        const id = i.options.getInteger('id');
        const r = db.prepare('DELETE FROM warns WHERE id = ? AND guild_id = ?').run(id, gid);
        return i.reply({ content: r.changes ? `✅ Uyarı #${id} silindi.` : '⚠️ Uyarı bulunamadı.', flags: MessageFlags.Ephemeral });
      }

      if (sub === 'temizle') {
        const user = i.options.getUser('uye');
        const r = db.prepare('DELETE FROM warns WHERE guild_id = ? AND user_id = ?').run(gid, user.id);
        return i.reply({ content: `✅ **${user.tag}** için **${r.changes}** uyarı silindi.`, flags: MessageFlags.Ephemeral });
      }

      if (sub === 'ayarla') {
        const count = i.options.getInteger('sayi');
        const action = i.options.getString('ceza');
        const duration = i.options.getInteger('sure');
        db.prepare(`
          INSERT INTO warn_actions (guild_id, warn_count, action, duration_minutes) VALUES (?, ?, ?, ?)
          ON CONFLICT(guild_id, warn_count) DO UPDATE SET action = excluded.action, duration_minutes = excluded.duration_minutes
        `).run(gid, count, action, duration || null);
        return i.reply({ content: `✅ **${count}** uyarı → **${action}**${duration ? ` (${duration}dk)` : ''}`, flags: MessageFlags.Ephemeral });
      }

      if (sub === 'kurallar') {
        const rows = db.prepare('SELECT * FROM warn_actions WHERE guild_id = ? ORDER BY warn_count ASC').all(gid);
        if (!rows.length) return i.reply({ content: 'Hiç kural yok.', flags: MessageFlags.Ephemeral });
        const list = rows.map((r) => `**${r.warn_count}** uyarı → **${r.action}**${r.duration_minutes ? ` (${r.duration_minutes}dk)` : ''}`).join('\n');
        return i.reply({
          embeds: [new EmbedBuilder().setColor(0xfee75c).setTitle('⚙️ Otomatik Ceza Kuralları').setDescription(list)],
          flags: MessageFlags.Ephemeral,
        });
      }
    },
  },

  // ============ /modlog ============
  {
    data: new SlashCommandBuilder().setName('modlog').setDescription('Mod-log kanalını ayarlar.')
      .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const ch = i.options.getChannel('kanal');
      const settings = require('../utils/settings');
      settings.set(i.guild.id, 'modlog_channel', ch.id);
      i.reply({ content: `✅ Mod-log kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
    },
  },
];