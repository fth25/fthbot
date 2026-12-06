const {
  SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder, MessageFlags,
} = require('discord.js');
const settings = require('../utils/settings');
const config = require('../config');

module.exports = [
  // ============ /kur ============
  {
    data: new SlashCommandBuilder()
      .setName('kur')
      .setDescription('Bot gerekli kanalları otomatik oluşturur.')
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      await i.deferReply();
      const guild = i.guild;

      let cat = guild.channels.cache.find(
        (c) => c.name === 'fth25' && c.type === ChannelType.GuildCategory
      );
      if (!cat) {
        cat = await guild.channels.create({
          name: 'fth25',
          type: ChannelType.GuildCategory,
        });
      }

      async function ensureChannel(name, topic) {
        let ch = guild.channels.cache.find(
          (c) => c.name === name && c.parentId === cat.id
        );
        if (!ch) {
          ch = await guild.channels.create({
            name,
            type: ChannelType.GuildText,
            parent: cat.id,
            topic,
          });
        }
        return ch;
      }

      const welcome = await ensureChannel('hoşgeldin', 'Yeni üyeler burada karşılanır');
      const goodbye = await ensureChannel('görüşürüz', 'Ayrılan üyeler');
      const log = await ensureChannel('log', 'Bot logları');
      const levelup = await ensureChannel('seviye', 'Seviye atlama bildirimleri');
      const register = await ensureChannel('kayıt', 'Kayıt olma kanalı');

      let ticketCat = guild.channels.cache.find(
        (c) => c.name === 'ticketlar' && c.type === ChannelType.GuildCategory
      );
      if (!ticketCat) {
        ticketCat = await guild.channels.create({
          name: 'ticketlar',
          type: ChannelType.GuildCategory,
        });
      }

      settings.set(guild.id, 'welcome_channel', welcome.id);
      settings.set(guild.id, 'goodbye_channel', goodbye.id);
      settings.set(guild.id, 'log_channel', log.id);
      settings.set(guild.id, 'levelup_channel', levelup.id);
      settings.set(guild.id, 'ticket_category', ticketCat.id);
      settings.set(guild.id, 'register_invite_channel', register.id);
      settings.set(guild.id, 'register_log_channel', log.id);

      i.editReply({
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle('✅ Kurulum tamamlandı')
            .setDescription('Kanallar oluşturuldu ve ayarlandı.')
            .addFields(
              { name: 'Ana Kategori', value: cat.name, inline: true },
              { name: 'Ticket Kategori', value: ticketCat.name, inline: true },
              {
                name: 'Kanallar',
                value: `${welcome} ${goodbye} ${log} ${levelup} ${register}`,
              }
            )
            .setTimestamp(),
        ],
      });
    },
  },

  // ============ /ayarla ============
  {
    data: new SlashCommandBuilder()
      .setName('ayarla')
      .setDescription('Bot ayarlarını manuel yap.')
      .addSubcommand((s) =>
        s.setName('hosgeldin').setDescription('Hoş geldin kanalı')
          .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('log').setDescription('Log kanalı')
          .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('seviye').setDescription('Seviye atlama kanalı')
          .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('dogumgunu-kanal').setDescription('Doğum günü kutlama kanalı')
          .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('otorol').setDescription('Otomatik verilecek rol')
          .addRoleOption((o) => o.setName('rol').setDescription('Rol').setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('ticketkategori').setDescription('Ticket kategorisi')
          .addChannelOption((o) => o.setName('kategori').setDescription('Kategori').addChannelTypes(ChannelType.GuildCategory).setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('kayit-kanal').setDescription('Yeni üyelerin kayıt isteme kanalı')
          .addChannelOption((o) => o.setName('kanal').setDescription('Kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('mod-rol').setDescription('Moderasyon komutlarını kullanabilecek rol')
          .addRoleOption((o) => o.setName('rol').setDescription('Rol').setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('cekilis-rol').setDescription('Çekiliş komutunu kullanabilecek rol')
          .addRoleOption((o) => o.setName('rol').setDescription('Rol').setRequired(true))
      )
      .addSubcommand((s) =>
        s.setName('goster').setDescription('Mevcut ayarları göster')
      )
      .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    async execute(i) {
      const sub = i.options.getSubcommand();
      const gid = i.guild.id;

      if (sub === 'hosgeldin') {
        const ch = i.options.getChannel('kanal');
        settings.set(gid, 'welcome_channel', ch.id);
        return i.reply({ content: `✅ Hoş geldin kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'log') {
        const ch = i.options.getChannel('kanal');
        settings.set(gid, 'log_channel', ch.id);
        return i.reply({ content: `✅ Log kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'seviye') {
        const ch = i.options.getChannel('kanal');
        settings.set(gid, 'levelup_channel', ch.id);
        return i.reply({ content: `✅ Seviye kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'dogumgunu-kanal') {
        const ch = i.options.getChannel('kanal');
        settings.set(gid, 'birthday_channel', ch.id);
        return i.reply({ content: `✅ Doğum günü kutlama kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'otorol') {
        const r = i.options.getRole('rol');
        settings.set(gid, 'auto_role', r.id);
        return i.reply({ content: `✅ Otorol: ${r}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'ticketkategori') {
        const ch = i.options.getChannel('kategori');
        settings.set(gid, 'ticket_category', ch.id);
        return i.reply({ content: `✅ Ticket kategorisi: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'kayit-kanal') {
        const ch = i.options.getChannel('kanal');
        settings.set(gid, 'register_invite_channel', ch.id);
        return i.reply({ content: `✅ Kayıt isteme kanalı: ${ch}`, flags: MessageFlags.Ephemeral });
      }
      if (sub === 'mod-rol') {
        const r = i.options.getRole('rol');
        settings.set(gid, 'mod_role', r.id);
        return i.reply({
          content: `✅ Moderasyon komutlarını artık sadece ${r} kullanabilir.`,
          flags: MessageFlags.Ephemeral,
        });
      }
      if (sub === 'cekilis-rol') {
        const r = i.options.getRole('rol');
        settings.set(gid, 'cekilis_role', r.id);
        return i.reply({
          content: `✅ Çekiliş komutlarını artık sadece ${r} kullanabilir.`,
          flags: MessageFlags.Ephemeral,
        });
      }
      if (sub === 'goster') {
        const all = settings.getAll(gid);
        if (!Object.keys(all).length) {
          return i.reply({ content: 'Hiç ayar yapılmamış. `/kur` çalıştır.', flags: MessageFlags.Ephemeral });
        }
        const fmt = (k, v) => {
          if (['auto_role', 'mod_role', 'cekilis_role', 'registered_role', 'unregistered_role', 'register_staff_role'].includes(k)) return `<@&${v}>`;
          if (k.includes('channel') || k.includes('category')) return `<#${v}>`;
          return v;
        };
        const lines = Object.entries(all).map(([k, v]) => `**${k}** → ${fmt(k, v)}`).join('\n');
        return i.reply({
          embeds: [new EmbedBuilder().setColor(config.embedColor).setTitle('⚙️ Ayarlar').setDescription(lines)],
          flags: MessageFlags.Ephemeral,
        });
      }
    },
  },
];