const {
  SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags,
} = require('discord.js');
const db = require('../database');
const settings = require('../utils/settings');
const config = require('../config');

module.exports = [
  // ============ /kayit-panel ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-panel')
      .setDescription('Kayıt panelini gönderir.')
      .addChannelOption((o) => o.setName('kanal').setDescription('Panelin gönderileceği kanal').addChannelTypes(ChannelType.GuildText))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const ch = i.options.getChannel('kanal') || i.channel;

      const embed = new EmbedBuilder()
        .setColor(config.embedColor)
        .setTitle('📝 Kayıt Sistemi')
        .setDescription(
          `**Değerli oyuncumuz,**\n\n` +
          `Sunucumuza hoş geldin! Kayıt olmak için aşağıdaki **"Kayıt Ol"** butonuna bas ` +
          `ve formu eksiksiz doldur.\n\n` +
          `📋 İstenecek bilgiler:\n` +
          `> **•** İsim\n` +
          `> **•** Roblox adı\n\n` +
          `⏳ Başvurun yetkililer tarafından incelenecek.`
        )
        .setFooter({ text: config.botName })
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('reg_start')
          .setLabel('Kayıt Ol')
          .setStyle(ButtonStyle.Success)
          .setEmoji('📝')
      );

      await ch.send({ embeds: [embed], components: [row] });
      i.reply({ content: `✅ Panel ${ch} kanalına gönderildi.`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /kayit-onayla ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-onayla')
      .setDescription('Bekleyen başvuruyu onaylar.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addStringOption((o) => o.setName('isim').setDescription('İsmi değiştir (boş bırak = forma göre)'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(i) {
      const user = i.options.getUser('uye');
      const customName = i.options.getString('isim');
      const gid = i.guild.id;

      const reg = db.prepare(`
        SELECT * FROM registrations WHERE guild_id = ? AND user_id = ? AND status = 'pending'
        ORDER BY created_at DESC LIMIT 1
      `).get(gid, user.id);

      if (!reg) return i.reply({ content: '❌ Bu üyenin bekleyen başvurusu yok.', flags: MessageFlags.Ephemeral });

      const member = await i.guild.members.fetch(user.id).catch(() => null);
      if (!member) return i.reply({ content: '❌ Üye sunucuda değil.', flags: MessageFlags.Ephemeral });

      // Rolleri uygula
      const registeredRole = settings.get(gid, 'registered_role');
      const unregisteredRole = settings.get(gid, 'unregistered_role');

      if (unregisteredRole && member.roles.cache.has(unregisteredRole)) {
        await member.roles.remove(unregisteredRole).catch(() => {});
      }
      if (registeredRole) {
        await member.roles.add(registeredRole).catch(() => {});
      }

      // İsmi değiştir
      const format = settings.get(gid, 'register_format') || '{name}';
      const finalName = customName || format
        .replace('{name}', reg.name)
        .replace('{roblox}', reg.roblox);
      await member.setNickname(finalName.slice(0, 32), 'Kayıt onaylandı').catch(() => {});

      // DB güncelle
      db.prepare(`
        UPDATE registrations SET status = 'approved', reviewed_by = ?, reviewed_at = ?
        WHERE id = ?
      `).run(i.user.id, Date.now(), reg.id);

      // Kullanıcıya DM
      await user.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x57f287)
            .setTitle('✅ Kaydınız Onaylandı!')
            .setDescription(
              `**${i.guild.name}** sunucusundaki kaydınız onaylandı.\n\n` +
              `👤 İsim: **${reg.name}**\n` +
              `🎮 Roblox: **${reg.roblox}**\n` +
              `🛡️ Yetkili: **${i.user.tag}**`
            )
            .setTimestamp(),
        ],
      }).catch(() => {});

      // Log
      const logId = settings.get(gid, 'register_log_channel');
      if (logId) {
        const log = i.guild.channels.cache.get(logId);
        if (log) {
          log.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0x57f287)
                .setTitle('✅ Kayıt Onaylandı')
                .setDescription(`${user} (\`${user.tag}\`)`)
                .addFields(
                  { name: 'İsim', value: reg.name, inline: true },
                  { name: 'Roblox', value: reg.roblox, inline: true },
                  { name: 'Yetkili', value: `${i.user}`, inline: true }
                )
                .setThumbnail(user.displayAvatarURL())
                .setTimestamp(),
            ],
          }).catch(() => {});
        }
      }

      i.reply({ content: `✅ **${user.tag}** kaydı onaylandı.`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /kayit-reddet ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-reddet')
      .setDescription('Bekleyen başvuruyu reddeder.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .addStringOption((o) => o.setName('sebep').setDescription('Red sebebi').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(i) {
      const user = i.options.getUser('uye');
      const reason = i.options.getString('sebep');
      const gid = i.guild.id;

      const reg = db.prepare(`
        SELECT * FROM registrations WHERE guild_id = ? AND user_id = ? AND status = 'pending'
        ORDER BY created_at DESC LIMIT 1
      `).get(gid, user.id);

      if (!reg) return i.reply({ content: '❌ Bu üyenin bekleyen başvurusu yok.', flags: MessageFlags.Ephemeral });

      db.prepare(`
        UPDATE registrations SET status = 'rejected', reviewed_by = ?, reject_reason = ?, reviewed_at = ?
        WHERE id = ?
      `).run(i.user.id, reason, Date.now(), reg.id);

      await user.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0xed4245)
            .setTitle('❌ Kaydınız Reddedildi')
            .setDescription(
              `**${i.guild.name}** sunucusundaki kayıt başvurunuz reddedildi.\n\n` +
              `📝 **Sebep:** ${reason}\n\n` +
              `Tekrar başvurabilirsin.`
            )
            .setTimestamp(),
        ],
      }).catch(() => {});

      const logId = settings.get(gid, 'register_log_channel');
      if (logId) {
        const log = i.guild.channels.cache.get(logId);
        if (log) {
          log.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle('❌ Kayıt Reddedildi')
                .setDescription(`${user} (\`${user.tag}\`)`)
                .addFields(
                  { name: 'İsim', value: reg.name, inline: true },
                  { name: 'Roblox', value: reg.roblox, inline: true },
                  { name: 'Sebep', value: reason, inline: false }
                )
                .setTimestamp(),
            ],
          }).catch(() => {});
        }
      }

      i.reply({ content: `✅ **${user.tag}** kaydı reddedildi.`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /kayit-bekleyen ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-bekleyen')
      .setDescription('Bekleyen başvuruları listeler.')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(i) {
      const rows = db.prepare(`
        SELECT * FROM registrations WHERE guild_id = ? AND status = 'pending'
        ORDER BY created_at ASC LIMIT 30
      `).all(i.guild.id);

      if (!rows.length) return i.reply({ content: 'Bekleyen başvuru yok.', flags: MessageFlags.Ephemeral });

      const list = rows.map((r, x) =>
        `**${x + 1}.** <@${r.user_id}> — **${r.name}** (Roblox: \`${r.roblox}\`)\n> <t:${Math.floor(r.created_at / 1000)}:R>`
      ).join('\n');

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0xfee75c)
            .setTitle(`⏳ Bekleyen Başvurular (${rows.length})`)
            .setDescription(list)
            .setFooter({ text: 'Onaylamak için: /kayit-onayla @üye' }),
        ],
        flags: MessageFlags.Ephemeral,
      });
    },
  },

  // ============ /kayit-bilgi ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-bilgi')
      .setDescription('Bir üyenin kayıt bilgilerini gösterir.')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    async execute(i) {
      const user = i.options.getUser('uye');
      const rows = db.prepare(`
        SELECT * FROM registrations WHERE guild_id = ? AND user_id = ?
        ORDER BY created_at DESC LIMIT 5
      `).all(i.guild.id, user.id);

      if (!rows.length) return i.reply({ content: 'Bu üye hiç kayıt olmamış.', flags: MessageFlags.Ephemeral });

      const statusEmoji = { pending: '⏳', approved: '✅', rejected: '❌' };
      const list = rows.map((r) => {
        const emoji = statusEmoji[r.status] || '❓';
        let line = `${emoji} **${r.name}** (Roblox: \`${r.roblox}\`)`;
        if (r.reviewed_by) line += ` — <@${r.reviewed_by}>`;
        if (r.reject_reason) line += `\n> Sebep: ${r.reject_reason}`;
        line += `\n> <t:${Math.floor(r.created_at / 1000)}:R>`;
        return line;
      }).join('\n\n');

      i.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`📋 ${user.tag} — Kayıt Geçmişi`)
            .setDescription(list)
            .setThumbnail(user.displayAvatarURL()),
        ],
      });
    },
  },

  // ============ /kayit-sil ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-sil')
      .setDescription('Üyenin kaydını sıfırlar (tekrar başvurabilir).')
      .addUserOption((o) => o.setName('uye').setDescription('Üye').setRequired(true))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const user = i.options.getUser('uye');
      const r = db.prepare('DELETE FROM registrations WHERE guild_id = ? AND user_id = ?')
        .run(i.guild.id, user.id);

      const registeredRole = settings.get(i.guild.id, 'registered_role');
      const unregisteredRole = settings.get(i.guild.id, 'unregistered_role');
      const member = await i.guild.members.fetch(user.id).catch(() => null);
      if (member) {
        if (registeredRole && member.roles.cache.has(registeredRole)) {
          await member.roles.remove(registeredRole).catch(() => {});
        }
        if (unregisteredRole) {
          await member.roles.add(unregisteredRole).catch(() => {});
        }
      }

      i.reply({ content: `✅ **${user.tag}** için **${r.changes}** kayıt silindi.`, flags: MessageFlags.Ephemeral });
    },
  },

  // ============ /kayit-ayarla ============
  {
    data: new SlashCommandBuilder()
      .setName('kayit-ayarla')
      .setDescription('Kayıt sistemi ayarları.')
      .addSubcommand((s) => s.setName('kayitli-rol').setDescription('Kayıtlı rolünü ayarla.')
        .addRoleOption((o) => o.setName('rol').setDescription('Rol').setRequired(true)))
      .addSubcommand((s) => s.setName('kayitsiz-rol').setDescription('Kayıtsız rolünü ayarla.')
        .addRoleOption((o) => o.setName('rol').setDescription('Rol').setRequired(true)))
      .addSubcommand((s) => s.setName('yetkili-rol').setDescription('Kayıt yetkilisi rolünü ayarla.')
        .addRoleOption((o) => o.setName('rol').setDescription('Rol').setRequired(true)))
      .addSubcommand((s) => s.setName('log').setDescription('Kayıt log kanalını ayarla.')
        .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').addChannelTypes(ChannelType.GuildText).setRequired(true)))
      .addSubcommand((s) => s.setName('format').setDescription('İsim formatı ayarla.')
        .addStringOption((o) => o.setName('format').setDescription('Örnek: {name} | {roblox}').setRequired(true)))
      .addSubcommand((s) => s.setName('goster').setDescription('Mevcut kayıt ayarlarını göster.'))
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const sub = i.options.getSubcommand();
      const gid = i.guild.id;

      if (sub === 'kayitli-rol') {
        const r = i.options.getRole('rol');
        settings.set(gid, 'registered_role', r.id);
        return i.reply({ content: `✅ Kayıtlı rolü: ${r}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'kayitsiz-rol') {
        const r = i.options.getRole('rol');
        settings.set(gid, 'unregistered_role', r.id);
        return i.reply({ content: `✅ Kayıtsız rolü: ${r}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'yetkili-rol') {
        const r = i.options.getRole('rol');
        settings.set(gid, 'register_staff_role', r.id);
        return i.reply({ content: `✅ Kayıt yetkilisi rolü: ${r}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'log') {
        const ch = i.options.getChannel('kanal');
        settings.set(gid, 'register_log_channel', ch.id);
        return i.reply({ content: `✅ Kayıt log kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'format') {
        const f = i.options.getString('format');
        settings.set(gid, 'register_format', f);
        const example = f.replace('{name}', 'Ahmet').replace('{roblox}', 'AhmetRBX');
        return i.reply({ content: `✅ Format kaydedildi.\n**Örnek:** \`${example}\``, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'goster') {
        const rows = [
          ['Kayıtlı Rol', settings.get(gid, 'registered_role')],
          ['Kayıtsız Rol', settings.get(gid, 'unregistered_role')],
          ['Yetkili Rol', settings.get(gid, 'register_staff_role')],
          ['Log Kanalı', settings.get(gid, 'register_log_channel')],
          ['İsim Formatı', settings.get(gid, 'register_format') || '{name}'],
        ];
        const list = rows.map(([k, v]) => {
          if (!v) return `**${k}:** ❌ ayarlanmadı`;
          if (k.includes('Rol')) return `**${k}:** <@&${v}>`;
          if (k.includes('Kanal')) return `**${k}:** <#${v}>`;
          return `**${k}:** \`${v}\``;
        }).join('\n');

        return i.reply({
          embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle('⚙️ Kayıt Ayarları').setDescription(list)],
          flags: MessageFlags.Ephemeral,
        });
      }
    },
  },
];