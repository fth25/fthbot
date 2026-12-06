const {
  Events, MessageFlags, EmbedBuilder, ChannelType,
  PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  ModalBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuBuilder,
} = require('discord.js');
const db = require('../database');
const config = require('../config');
const settings = require('../utils/settings');

// Moderasyon komutları (mod_role ile kısıtlı)
const MOD_COMMANDS = [
  'ban', 'unban', 'banlist', 'kick', 'timeout', 'untimeout',
  'voicekick', 'purge', 'nuke', 'slowmode', 'lock', 'warn', 'modlog',
  'role-ver', 'role-al', 'nickname', 'nickname-sifirla', 'ses-tasi',
  'ses-mute', 'ses-mute-ac', 'emoji-ekle', 'emoji-sil', 'ban-bilgi',
  'davetler', 'kanal-aciklama', 'kanal-yedekle', 'gorevli-rolleri',
  'ses-at', 'kanal-kopyala', 'uyari-temizle',
];

// Çekiliş komutları (cekilis_role ile kısıtlı)
const GIVEAWAY_COMMANDS = ['cekilis'];

// Rol kontrolü yardımcı fonksiyonu
function checkRolePermission(interaction, roleId) {
  const isOwner = interaction.guild.ownerId === interaction.user.id;
  const isAdmin = interaction.member.permissions.has(PermissionFlagsBits.Administrator);
  const hasRole = interaction.member.roles.cache.has(roleId);
  return isOwner || isAdmin || hasRole;
}

module.exports = {
  name: Events.InteractionCreate,
  async execute(interaction) {
    // ============ SLASH ============
    if (interaction.isChatInputCommand()) {
      const cmd = interaction.client.commands.get(interaction.commandName);
      if (!cmd) return;

      // ===== MOD ROL KONTROLÜ =====
      if (MOD_COMMANDS.includes(interaction.commandName) && interaction.guild) {
        const modRoleId = settings.get(interaction.guild.id, 'mod_role');
        if (modRoleId && !checkRolePermission(interaction, modRoleId)) {
          return interaction.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle('🚫 Yetkin Yok')
                .setDescription(
                  `Bu komutu kullanabilmek için <@&${modRoleId}> rolüne sahip olman gerekiyor.\n\n` +
                  `Herhangi bir sorun olduğunu düşünüyorsan yöneticilere ulaş.`
                )
                .setTimestamp(),
            ],
            flags: MessageFlags.Ephemeral,
          });
        }
      }

      // ===== ÇEKİLİŞ ROL KONTROLÜ =====
      if (GIVEAWAY_COMMANDS.includes(interaction.commandName) && interaction.guild) {
        const cekilisRoleId = settings.get(interaction.guild.id, 'cekilis_role');
        if (cekilisRoleId && !checkRolePermission(interaction, cekilisRoleId)) {
          return interaction.reply({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle('🚫 Yetkin Yok')
                .setDescription(
                  `Çekiliş komutlarını kullanabilmek için <@&${cekilisRoleId}> rolüne sahip olman gerekiyor.\n\n` +
                  `Herhangi bir sorun olduğunu düşünüyorsan yöneticilere ulaş.`
                )
                .setTimestamp(),
            ],
            flags: MessageFlags.Ephemeral,
          });
        }
      }

      try {
        await cmd.execute(interaction);
      } catch (err) {
        console.error(err);
        const p = { content: '❌ Bir hata oluştu.', flags: MessageFlags.Ephemeral };
        if (interaction.replied || interaction.deferred) interaction.followUp(p).catch(() => {});
        else interaction.reply(p).catch(() => {});
      }
      return;
    }

    // ============ MODAL ============
    if (interaction.isModalSubmit()) {
      if (interaction.customId === 'reg_modal') {
        const name = interaction.fields.getTextInputValue('reg_name').trim();
        const roblox = interaction.fields.getTextInputValue('reg_roblox').trim();
        const gid = interaction.guild.id;

        const existing = db.prepare(`
          SELECT * FROM registrations WHERE guild_id = ? AND user_id = ? AND status IN ('pending','approved')
          ORDER BY created_at DESC LIMIT 1
        `).get(gid, interaction.user.id);

        if (existing) {
          const label = existing.status === 'pending' ? 'bekleyen başvurun' : 'onaylı kaydın';
          return interaction.reply({
            content: `⚠️ Zaten bir ${label} var. Yeniden başvurmak için yetkililere ulaş.`,
            flags: MessageFlags.Ephemeral,
          });
        }

        const result = db.prepare(`
          INSERT INTO registrations (guild_id, user_id, name, roblox, created_at)
          VALUES (?, ?, ?, ?, ?)
        `).run(gid, interaction.user.id, name, roblox, Date.now());

        const regId = result.lastInsertRowid;

        await interaction.user.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0xfee75c)
              .setTitle('📥 Kayıt Talebiniz Alındı')
              .setDescription(
                `**Değerli oyuncumuz,** kayıt talebiniz alınmıştır. 🎉\n\n` +
                `Yetkililerimiz en kısa sürede başvurunuzu inceleyecek. ` +
                `Onay veya ret durumunda buradan bilgilendirileceksin.`
              )
              .addFields(
                { name: '👤 İsim', value: name, inline: true },
                { name: '🎮 Roblox', value: roblox, inline: true }
              )
              .setFooter({ text: interaction.guild.name })
              .setTimestamp(),
          ],
        }).catch(() => {});

        await interaction.reply({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle('✅ Başvurun Alındı')
              .setDescription('**Değerli oyuncumuz,** kayıt talebiniz alınmıştır. Yetkililer en kısa sürede ilgilenecek.')
              .setTimestamp(),
          ],
          flags: MessageFlags.Ephemeral,
        });

        const logId = settings.get(gid, 'register_log_channel') || settings.get(gid, 'log_channel');
        if (logId) {
          const log = interaction.guild.channels.cache.get(logId);
          if (log) {
            const row = new ActionRowBuilder().addComponents(
              new ButtonBuilder()
                .setCustomId(`reg_approve_${interaction.user.id}_${regId}`)
                .setLabel('Onayla')
                .setStyle(ButtonStyle.Success)
                .setEmoji('✅'),
              new ButtonBuilder()
                .setCustomId(`reg_reject_${interaction.user.id}_${regId}`)
                .setLabel('Reddet')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('❌'),
            );

            const staffRole = settings.get(gid, 'register_staff_role');
            await log.send({
              content: staffRole ? `<@&${staffRole}>` : undefined,
              embeds: [
                new EmbedBuilder()
                  .setColor(0xfee75c)
                  .setTitle('📥 Yeni Kayıt Başvurusu')
                  .setDescription(`${interaction.user} (\`${interaction.user.tag}\`)`)
                  .addFields(
                    { name: '👤 İsim', value: name, inline: true },
                    { name: '🎮 Roblox', value: roblox, inline: true },
                    { name: '🆔 Başvuru', value: `#${regId}`, inline: true },
                    { name: '📅 Tarih', value: `<t:${Math.floor(Date.now() / 1000)}:R>`, inline: false }
                  )
                  .setThumbnail(interaction.user.displayAvatarURL())
                  .setTimestamp(),
              ],
              components: [row],
            }).catch(() => {});
          }
        }
        return;
      }

      if (interaction.customId.startsWith('reg_rejectmodal_')) {
        const parts = interaction.customId.split('_');
        const targetId = parts[2];
        const regId = parts[3];
        const reason = interaction.fields.getTextInputValue('reject_reason').trim();
        const gid = interaction.guild.id;

        const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(regId);
        if (!reg) return interaction.reply({ content: 'Başvuru bulunamadı.', flags: MessageFlags.Ephemeral });

        db.prepare(`
          UPDATE registrations SET status = 'rejected', reviewed_by = ?, reject_reason = ?, reviewed_at = ?
          WHERE id = ?
        `).run(interaction.user.id, reason, Date.now(), regId);

        const user = await interaction.client.users.fetch(targetId).catch(() => null);

        if (user) {
          await user.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xed4245)
                .setTitle('❌ Kaydınız Reddedildi')
                .setDescription(
                  `**${interaction.guild.name}** sunucusundaki kayıt başvurunuz reddedildi.\n\n` +
                  `📝 **Sebep:** ${reason}`
                )
                .setTimestamp(),
            ],
          }).catch(() => {});
        }

        const logId = settings.get(gid, 'register_log_channel') || settings.get(gid, 'log_channel');
        if (logId) {
          const log = interaction.guild.channels.cache.get(logId);
          if (log) {
            log.send({
              embeds: [
                new EmbedBuilder()
                  .setColor(0xed4245)
                  .setTitle('❌ Kayıt Reddedildi')
                  .addFields(
                    { name: 'Üye', value: `<@${targetId}>`, inline: true },
                    { name: 'Yetkili', value: `${interaction.user}`, inline: true },
                    { name: 'Sebep', value: reason, inline: false }
                  )
                  .setTimestamp(),
              ],
            }).catch(() => {});
          }
        }

        return interaction.reply({ content: '✅ Red işlemi kaydedildi.', flags: MessageFlags.Ephemeral });
      }
    }

    // ============ BUTONLAR ============
    if (interaction.isButton()) {
      const id = interaction.customId;

      if (id === 'reg_start') {
        const modal = new ModalBuilder()
          .setCustomId('reg_modal')
          .setTitle('Kayıt Formu');

        const nameInput = new TextInputBuilder()
          .setCustomId('reg_name')
          .setLabel('İsim')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('Örnek: Ahmet')
          .setRequired(true)
          .setMaxLength(32);

        const robloxInput = new TextInputBuilder()
          .setCustomId('reg_roblox')
          .setLabel('Roblox Adı')
          .setStyle(TextInputStyle.Short)
          .setPlaceholder('Örnek: AhmetRBX123')
          .setRequired(true)
          .setMaxLength(32);

        modal.addComponents(
          new ActionRowBuilder().addComponents(nameInput),
          new ActionRowBuilder().addComponents(robloxInput)
        );

        return interaction.showModal(modal);
      }

      if (id.startsWith('reg_approve_')) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
        }

        const parts = id.split('_');
        const targetId = parts[2];
        const regId = parts[3];
        const gid = interaction.guild.id;

        const reg = db.prepare('SELECT * FROM registrations WHERE id = ?').get(regId);
        if (!reg) return interaction.reply({ content: 'Başvuru bulunamadı.', flags: MessageFlags.Ephemeral });
        if (reg.status !== 'pending') return interaction.reply({ content: 'Bu başvuru zaten sonuçlanmış.', flags: MessageFlags.Ephemeral });

        const member = await interaction.guild.members.fetch(targetId).catch(() => null);
        if (!member) return interaction.reply({ content: 'Üye sunucuda değil.', flags: MessageFlags.Ephemeral });

        const registeredRole = settings.get(gid, 'registered_role');
        const unregisteredRole = settings.get(gid, 'unregistered_role');

        if (unregisteredRole && member.roles.cache.has(unregisteredRole)) {
          await member.roles.remove(unregisteredRole).catch(() => {});
        }
        if (registeredRole) {
          await member.roles.add(registeredRole).catch(() => {});
        }

        const format = settings.get(gid, 'register_format') || '{name}';
        const finalName = format.replace('{name}', reg.name).replace('{roblox}', reg.roblox);
        await member.setNickname(finalName.slice(0, 32), 'Kayıt onaylandı').catch(() => {});

        db.prepare(`
          UPDATE registrations SET status = 'approved', reviewed_by = ?, reviewed_at = ?
          WHERE id = ?
        `).run(interaction.user.id, Date.now(), regId);

        await member.user.send({
          embeds: [
            new EmbedBuilder()
              .setColor(0x57f287)
              .setTitle('✅ Kaydınız Onaylandı!')
              .setDescription(
                `**${interaction.guild.name}** sunucusundaki kaydınız onaylandı. 🎉\n\n` +
                `👤 İsim: **${reg.name}**\n` +
                `🎮 Roblox: **${reg.roblox}**\n` +
                `🛡️ Yetkili: **${interaction.user.tag}**`
              )
              .setTimestamp(),
          ],
        }).catch(() => {});

        await interaction.message.edit({
          content: '',
          embeds: [
            EmbedBuilder.from(interaction.message.embeds[0])
              .setColor(0x57f287)
              .setTitle('✅ Kayıt Onaylandı')
              .setFooter({ text: `Onaylayan: ${interaction.user.tag}` }),
          ],
          components: [],
        }).catch(() => {});

        return interaction.reply({ content: `✅ <@${targetId}> kaydı onaylandı.`, flags: MessageFlags.Ephemeral });
      }

      if (id.startsWith('reg_reject_')) {
        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
          return interaction.reply({ content: '❌ Yetkin yok.', flags: MessageFlags.Ephemeral });
        }

        const parts = id.split('_');
        const targetId = parts[2];
        const regId = parts[3];

        const modal = new ModalBuilder()
          .setCustomId(`reg_rejectmodal_${targetId}_${regId}`)
          .setTitle('Red Sebebi');

        const reasonInput = new TextInputBuilder()
          .setCustomId('reject_reason')
          .setLabel('Red Sebebi')
          .setStyle(TextInputStyle.Paragraph)
          .setPlaceholder('Örnek: İsim uygun değil')
          .setRequired(true)
          .setMaxLength(200);

        modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
        return interaction.showModal(modal);
      }

      if (id.startsWith('role_')) {
        const roleId = id.slice(5);
        const member = interaction.member;
        try {
          if (member.roles.cache.has(roleId)) {
            await member.roles.remove(roleId);
            return interaction.reply({ content: '✅ Rol kaldırıldı.', flags: MessageFlags.Ephemeral });
          }
          await member.roles.add(roleId);
          return interaction.reply({ content: '✅ Rol verildi.', flags: MessageFlags.Ephemeral });
        } catch {
          return interaction.reply({ content: '❌ Rol verilemedi.', flags: MessageFlags.Ephemeral });
        }
      }

      if (id.startsWith('ticket_open_')) {
        const category = id.slice('ticket_open_'.length);
        const existing = db.prepare(
          'SELECT * FROM tickets WHERE guild_id = ? AND user_id = ? AND status = ?'
        ).get(interaction.guild.id, interaction.user.id, 'open');

        if (existing) {
          return interaction.reply({
            content: `Zaten açık ticketin var: <#${existing.channel_id}>`,
            flags: MessageFlags.Ephemeral,
          });
        }

        const overwrites = [
          { id: interaction.guild.id, deny: [PermissionFlagsBits.ViewChannel] },
          {
            id: interaction.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
            ],
          },
        ];

        const parent = settings.get(interaction.guild.id, 'ticket_category') || null;
        const channel = await interaction.guild.channels.create({
          name: `ticket-${interaction.user.username}`.slice(0, 90),
          type: ChannelType.GuildText,
          parent,
          permissionOverwrites: overwrites,
        });

        db.prepare(
          'INSERT INTO tickets (guild_id, channel_id, user_id, category, created_at) VALUES (?, ?, ?, ?, ?)'
        ).run(interaction.guild.id, channel.id, interaction.user.id, category, Date.now());

        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder().setCustomId('ticket_close').setLabel('Kapat').setStyle(ButtonStyle.Danger),
          new ButtonBuilder().setCustomId('ticket_claim').setLabel('Ben ilgileniyorum').setStyle(ButtonStyle.Success)
        );

        await channel.send({
          content: `${interaction.user}`,
          embeds: [
            new EmbedBuilder()
              .setColor(config.embedColor)
              .setTitle(`🎫 Ticket — ${category}`)
              .setDescription('Yetkililer en kısa sürede ilgilenecek.')
              .setTimestamp(),
          ],
          components: [row],
        });

        return interaction.reply({ content: `✅ Ticket açıldı: ${channel}`, flags: MessageFlags.Ephemeral });
      }

      if (id === 'ticket_close') {
        const t = db.prepare('SELECT * FROM tickets WHERE channel_id = ? AND status = ?')
          .get(interaction.channel.id, 'open');
        if (!t) return interaction.reply({ content: 'Bu kanal aktif ticket değil.', flags: MessageFlags.Ephemeral });
        if (interaction.user.id !== t.user_id && !interaction.member.permissions.has(PermissionFlagsBits.ManageChannels)) {
          return interaction.reply({ content: 'Bu ticketi kapatamazsın.', flags: MessageFlags.Ephemeral });
        }
        db.prepare('UPDATE tickets SET status = ?, closed_at = ? WHERE id = ?').run('closed', Date.now(), t.id);
        await interaction.reply('🔒 Ticket 5 saniye içinde kapatılıyor...');
        setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
        return;
      }

      if (id === 'ticket_claim') {
        const t = db.prepare('SELECT * FROM tickets WHERE channel_id = ? AND status = ?')
          .get(interaction.channel.id, 'open');
        if (!t) return interaction.reply({ content: 'Bu kanal aktif ticket değil.', flags: MessageFlags.Ephemeral });
        db.prepare('UPDATE tickets SET claimed_by = ? WHERE id = ?').run(interaction.user.id, t.id);
        return interaction.reply({ content: `✅ ${interaction.user} bu ticketla ilgileniyor.` });
      }

      if (id === 'gw_join' || id === 'gw_leave' || id === 'gw_count') {
        const msgId = interaction.message.id;
        const gw = db.prepare('SELECT * FROM giveaways WHERE message_id = ?').get(msgId);
        if (!gw) return interaction.reply({ content: 'Çekiliş bulunamadı.', flags: MessageFlags.Ephemeral });
        if (gw.ended) return interaction.reply({ content: 'Çekiliş bitti.', flags: MessageFlags.Ephemeral });

        if (id === 'gw_join') {
          const exists = db.prepare('SELECT 1 FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?').get(gw.id, interaction.user.id);
          if (exists) return interaction.reply({ content: 'Zaten katıldın.', flags: MessageFlags.Ephemeral });
          db.prepare('INSERT INTO giveaway_entries (giveaway_id, user_id) VALUES (?, ?)').run(gw.id, interaction.user.id);
          return interaction.reply({ content: '🎉 Katıldın! Bol şans.', flags: MessageFlags.Ephemeral });
        }
        if (id === 'gw_leave') {
          const r = db.prepare('DELETE FROM giveaway_entries WHERE giveaway_id = ? AND user_id = ?').run(gw.id, interaction.user.id);
          return interaction.reply({ content: r.changes ? 'Ayrıldın.' : 'Zaten katılmamışsın.', flags: MessageFlags.Ephemeral });
        }
        if (id === 'gw_count') {
          const c = db.prepare('SELECT COUNT(*) as c FROM giveaway_entries WHERE giveaway_id = ?').get(gw.id).c;
          return interaction.reply({ content: `👥 **${c}** katılımcı var.`, flags: MessageFlags.Ephemeral });
        }
      }
    }

    // ============ YARDIM MENÜSÜ ============
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'help_menu') {
        const categoryMap = {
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
        const labels = {
          genel: '📌 Genel', araclar: '🧰 Araçlar', sunucu: '🏠 Sunucu',
          moderasyon: '🛡️ Moderasyon', seviye: '📊 Seviye',
          ticket: '🎫 Ticket', topluluk: '🎉 Topluluk', kayit: '📝 Kayıt',
          ayarlar: '⚙️ Ayarlar',
        };
        const selected = interaction.values[0];
        const lines = [];
        for (const c of interaction.client.commands.values()) {
          if ((categoryMap[c.data.name] || 'genel') === selected) {
            lines.push(`\`/${c.data.name}\` — ${c.data.description}`);
          }
        }
        const embed = new EmbedBuilder()
          .setColor(config.embedColor)
          .setTitle(labels[selected])
          .setDescription(lines.join('\n') || '*Bu kategoride komut yok.*')
          .setFooter({ text: `${config.botName} • Kategori seçmek için menüyü kullanın` })
          .setTimestamp();
        const menu = new StringSelectMenuBuilder()
          .setCustomId('help_menu')
          .setPlaceholder('Kategori seç...')
          .addOptions(
            Object.entries(labels).map(([key, label]) => ({
              label: label.replace(/^[^\s]+\s/, ''),
              value: key,
              description: `${[...interaction.client.commands.values()].filter(
                (c) => (categoryMap[c.data.name] || 'genel') === key
              ).length} komut`,
            }))
          );
        return interaction.update({
          embeds: [embed],
          components: [new ActionRowBuilder().addComponents(menu)],
        });
      }
    }
  },
};