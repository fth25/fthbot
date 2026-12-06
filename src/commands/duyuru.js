const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType, MessageFlags } = require('discord.js');
const config = require('../config');

module.exports = [
  {
    data: new SlashCommandBuilder().setName('duyuru').setDescription('Duyuru gönderir.')
      .addChannelOption((o) => o.setName('kanal').setDescription('Hedef kanal').addChannelTypes(ChannelType.GuildText).setRequired(true))
      .addStringOption((o) => o.setName('baslik').setDescription('Başlık').setRequired(true))
      .addStringOption((o) => o.setName('mesaj').setDescription('İçerik').setRequired(true))
      .addRoleOption((o) => o.setName('etiket').setDescription('Etiketlenecek rol'))
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
    async execute(i) {
      const ch = i.options.getChannel('kanal');
      const b = i.options.getString('baslik');
      const m = i.options.getString('mesaj');
      const r = i.options.getRole('etiket');
      await ch.send({
        content: r ? `${r}` : undefined,
        embeds: [
          new EmbedBuilder()
            .setColor(config.embedColor)
            .setTitle(`📢 ${b}`)
            .setDescription(m)
            .setFooter({ text: `${i.user.tag}` })
            .setTimestamp(),
        ],
      });
      i.reply({ content: `✅ Duyuru ${ch} kanalına gönderildi.`, flags: MessageFlags.Ephemeral });
    },
  },
];